// Ghostwriter's window: say what you want per second and the factory is written, first as a
// ghost, then part by part, and it runs. these are five real blueprints from its library.
import { clamp } from "./amber.js";
import { stage, hash } from "./stage.js";
import PLANS from "./ghostwriter.data.js";

const SIZE = { a: 3, c: 3 }, NAME = { a: "assembling machine", c: "chemical plant", b: "belt", s: "splitter", u: "belt going under", v: "belt coming up", i: "inserter", l: "long inserter", p: "power pole", o: "pipe", g: "pipe going under" };
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export default function (holder, reduce) {
  let now = 3, parts, bw, bh, T, room, cam, aim = null, born, cost = 0, told = null;
  function write(s, n) {   // turned on its side where the window is wide, so it fills it
    now = n; told = null; born = performance.now(); aim = null;
    const wide = s.W > 500;
    parts = PLANS[n].parts.split(" ").map((p) => {
      let x = parseInt(p.slice(1, 3), 36) / 2, y = parseInt(p.slice(3, 5), 36) / 2, d = +p[5]; if (wide) { [x, y] = [-y, x]; d = (d + 1) % 4; }
      return { k: p[0], x, y, d, makes: p[6] ? PLANS[n].makes[+p[6]] : "", size: SIZE[p[0]] || 1 };
    });
    const x0 = Math.min(...parts.map((p) => p.x - p.size / 2)) - 0.5, y0 = Math.min(...parts.map((p) => p.y - p.size / 2)) - 0.5;
    for (const p of parts) { p.x -= x0; p.y -= y0; }
    bw = Math.max(...parts.map((p) => p.x + p.size / 2)) + 0.5; bh = Math.max(...parts.map((p) => p.y + p.size / 2)) + 0.5;
    parts.sort((a, b) => wide ? a.x - b.x : b.y - a.y);   // written the way the goods travel
    cost = reduce ? 0 : 2600 + parts.length * 2.2; parts.forEach((p, i) => { p.at = born + 500 + cost * i / parts.length; });
    T = clamp(2 * Math.ceil(Math.max(s.W / bw, (s.low - s.top) / bh) / 2), 12, 26);
    room = [Math.max(0, bw * T - s.W), Math.max(0, bh * T - (s.low - s.top) + (s.small ? 105 : 80))]; cam = [0, 0];
    ends = parts.filter((p) => "bv".includes(p.k)).reduce((a, p) => (wide ? p.x > a.x : p.y < a.y) ? p : a);
  }
  let ends;
  return stage(holder, reduce, {
    lay(s) { write(s, now); },
    again(s) { write(s, (now + 1) % PLANS.length); },
    tap(s, x, y) {
      const u = (x + cam[0]) / T, v = (y - s.top + cam[1]) / T, p = parts.find((q) => Math.abs(q.x - u) <= q.size / 2 && Math.abs(q.y - v) <= q.size / 2);
      told = p || null; aim = [clamp(u * T - s.W / 2, 0, room[0]), clamp(v * T - (s.low - s.top) / 2, 0, room[1])];
    },
    paint(s, t) {
      const done = t - born - 500 > cost, far = clamp((t - born - 500) / Math.max(1, cost), 0, 1), wide = s.W > 500;
      // the eye follows the writing, then wanders; or goes where you tapped
      const sway = 0.5 - 0.5 * Math.cos((t - born - cost) / 9000), to = aim || (done ? [room[0] * (1 - sway), wide ? room[1] * (0.5 + 0.5 * Math.sin((t - born) / 7000)) : room[1] * sway] : [wide ? clamp(bw * T * far - s.W * 0.6, 0, room[0]) : room[0] / 2, wide ? room[1] / 2 : clamp(bh * T * (1 - far) - s.H * 0.25, 0, room[1])]);
      cam = cam.map((v, i) => reduce ? to[i] : v + (to[i] - v) * 0.09);
      const ox = -Math.round(cam[0]), oy = s.top - Math.round(cam[1]);
      // squared ground
      const gx = ((ox % T) + T) % T, gy = ((oy % T) + T) % T;
      s.tone(0, 0, s.W, s.H, 0.06); for (let x = gx - T; x < s.W; x += T) s.box(x, 0, 1, s.H, 34); for (let y = gy - T; y < s.H; y += T) s.box(0, y, s.W, 1, 34);
      const move = reduce ? 0 : t / 1000, lane = Math.max(3, T >> 2);
      const later = [];
      for (const p of parts) {
        const S = p.size * T, x = Math.round(ox + p.x * T - S / 2), y = Math.round(oy + p.y * T - S / 2), [dx, dy] = STEP[p.d], mx = x + S / 2, my = y + S / 2;
        if (x > s.W || y > s.H || x + S < 0 || y + S < 0) continue;
        const age = t - p.at;
        if (age < 0) { s.frame(x + 1, y + 1, S - 2, S - 2, 66); continue; }   // a ghost
        if (age < 130) { s.box(x + 1, y + 1, S - 2, S - 2, 255); continue; }
        if (p.k === "b" || p.k === "v" || p.k === "u" || p.k === "s") {
          const side = dx ? [0, 1] : [1, 0], thick = p.k === "s" ? T : 0;
          s.box(x - side[0] * thick / 2, y - side[1] * thick / 2, T + side[0] * thick, T + side[1] * thick, 44);
          s.box(x - side[0] * thick / 2, y - side[1] * thick / 2, dx ? T : 1, dx ? 1 : T, 110); s.box(x + side[0] * (T - 1 + thick / 2), y + side[1] * (T - 1 + thick / 2), dx ? T : 1, dx ? 1 : T, 110);
          const go = (move * 2.2 * T) % T; for (let k = -2; k <= 2; k++) { const a = go - T / 2, b = Math.abs(k) * 2; s.box(mx + dx * (a - b) + side[0] * k * 2 - 1, my + dy * (a - b) + side[1] * k * 2 - 1, 2, 2, 92); }
          if (p.k === "u" || p.k === "v") { const f = p.k === "u" ? 1 : -1; s.box(dx ? (dx * f > 0 ? mx : x) : x, dy ? (dy * f > 0 ? my : y) : y, dx ? T / 2 : T, dy ? T / 2 : T, 150); s.frame(x, y, T, T, 150); }
          else for (const q of [-1, 1]) for (const h of [0, 0.5]) {   // what it carries
            const i = Math.floor(move * 2.2 + h) * 7 + (q + 1) * 3; if (hash(Math.round(p.x * (dx ? 0 : 1)), Math.round(p.y * (dy ? 0 : 1)) + q) < 0.18 && i) continue;
            const a = (((move * 2.2 + h) % 1) - 0.5) * T; later.push([mx + dx * a + side[0] * q * T * 0.24 - lane / 2, my + dy * a + side[1] * q * T * 0.24 - lane / 2, lane, lane, q > 0 ? 235 : 185]);
          }
        } else if (p.size === 3) {
          const beat = (move * 1.1 + hash(p.x, p.y)) % 1, same = told && told.makes === p.makes;
          s.tone(x + 2, y + 2, S - 4, S - 4, same ? 0.62 : 0.3); s.frame(x + 2, y + 2, S - 4, S - 4, same ? 255 : 200, 2);
          for (const [a, b] of [[5, 5], [S - 8, 5], [5, S - 8], [S - 8, S - 8]]) s.box(x + a, y + b, 3, 3, 0);
          const R = S * 0.3, spin = move * 1.7 + p.x; s.box(mx - R * 0.72, my - R * 0.72, R * 1.44, R * 1.44, 0);
          if (p.k === "c") { const f = R * 1.3 * (0.5 + 0.4 * Math.sin(move * 2 + p.y)); s.box(mx - R * 0.6, my + R * 0.65 - f, R * 1.2, f, 190); }
          else for (let k = 0; k < 6; k++) { const a = spin + k * Math.PI / 3; s.line(mx, my, mx + Math.cos(a) * R, my + Math.sin(a) * R, same ? 255 : 200, 3); }
          s.box(x + 6, y + S - 5, (S - 12) * beat, 2, 250);
        } else if (p.k === "i" || p.k === "l") {   // picks up where it faces, puts down behind it
          const long = p.k === "l" ? 1.7 : 0.95, a = reduce ? 0 : Math.sin(move * (p.k === "l" ? 3 : 5) + p.x * 2 + p.y), turn = (a + 1) / 2 * Math.PI, ca = Math.cos(turn), sa = Math.sin(turn);
          const hx = (dx * ca - dy * sa) * T * long, hy = (dy * ca + dx * sa) * T * long;
          s.box(mx - T * 0.24, my - T * 0.24, T * 0.48, T * 0.48, 130); later.push([mx, my, mx + hx, my + hy, 215, 2], [mx + hx - 2, my + hy - 2, 5, 5, 255]);
        } else if (p.k === "p") { s.box(mx - 2, my - 2, 5, 5, 250); s.line(mx - T * 0.4, my, mx + T * 0.4, my, 160, 1); s.line(mx, my - T * 0.4, mx, my + T * 0.4, 160, 1); }
        else { const e = T * 0.24; s.box(p.k === "o" || dx ? x : mx - e, p.k === "o" || dy ? my - e : my - e, p.k === "o" || dx ? T : e * 2, e * 2, 120); s.box(mx - e, p.k === "o" || dy ? y : my - e, e * 2, p.k === "o" || dy ? T : e * 2, 120); s.box(mx - 1, my - 1, 3, 3, 30); }
      }
      for (const a of later) if (a.length === 6) s.line(...a); else s.box(...a);
      if (told) s.frame(ox + (told.x - told.size / 2) * T - 1, oy + (told.y - told.size / 2) * T - 1, told.size * T + 2, told.size * T + 2, 255, 2);
      const p = PLANS[now], laid = parts.filter((q) => t >= q.at).length, made = Math.floor(Math.max(0, t - born - 500 - cost) / 1000 * p.rate);
      s.plate(done ? p.rate + " a second, " + made + " made" : "writing part " + laid + " of " + parts.length, s.W - 9, s.top + 4, "right");
      if (told) s.plate(told.makes ? (s.small ? "" : NAME[told.k] + ": ") + told.makes : NAME[told.k], 9, s.top + 4);
      else if (done) s.plate(s.small ? "tap a machine" : "tap a machine to ask what it makes", 9, s.top + 4);
      const rows = s.small ? 3 : 2, h = rows * 25 - 4; s.box(s.px, s.low - h - 27, s.W - s.px - 9, h + 27, 0);
      s.say(s.small ? "i want, a second:" : "i want this every second:", s.px + 4, s.low - h - 14, 200);
      s.chips(PLANS.map((q, i) => [(s.small ? q.name.replace("science", "sci").replace("circuits", "circ") : q.rate + " " + q.name), i === now, () => { s.touched = t; write(s, i); }]), s.px, s.low - h, s.W - s.px - 9);
      if (!reduce && done && t - s.touched > 20000 && t - born - cost > 16000) write(s, (now + 1) % PLANS.length);
    }
  });
}
