// LaserStorm's window: four units of your own. tap a stat to change it, the points follow by the
// app's own sum, and the unit goes straight into a fight with an army worth the same.
import { clamp } from "./amber.js";
import { stage, hash, pick } from "./stage.js";

const KIND = { inf: [6, 1, 6, 1, 1], scout: [4, 1, 6, 1, 2], afv: [3, 2, 10, 2, 2], beh: [1, 4, 24, 4, 2] };   // stands, multiplier, dearest save, save dice, price of aim
const MINE = [["grave diggers", "inf", 5, 5, 1, 1], ["wasp bikes", "scout", 4, 5, 2, 0], ["brick tanks", "afv", 4, 5, 1, 4], ["big aunt", "beh", 4, 10, 3, 3]], THEIRS = { inf: ["tin choir", "moss men"], scout: ["night post"], afv: ["slow ovens"], beh: ["the landlord"] };
const STATS = ["aim", "save", "shots", "impact"], ART = [
  ["..##..", ".####.", "..##..", ".#####", "######", ".###..", ".#.#..", "##.##."], ["...##...", "..####..", ".#######", "########", "##.##.##", "#..##..#"], ["....###...", "...######.", "..########", "##########", "#.##..##.#", "##########", ".########."],
  ["....####....", "...######...", "...#.##.#...", "...######...", ".##########.", "############", "##.######.##", "##.######.##", "#..######..#", "...##..##...", "...##..##...", "..###..###..", ".####..####."]
];
export function points([, kind, aim, save, shots, impact]) {   // the app's sum, for a unit with one weapon and nothing odd
  const [size, mult, base, , dear] = KIND[kind], stand = Math.max(1, Math.ceil(Math.max(0, 5 - aim) * dear + base - save + 2)), gun = 5 + impact * 2 + (impact > 6 ? 2 : 0);
  const weapon = Math.ceil((gun + (shots - 1) * gun / 2) * 1.5); return Math.ceil((stand + weapon) * mult * size / 5) * 5;
}
const die = () => 1 + Math.random() * 6 | 0, sum = (army) => army.reduce((a, u) => a + points(u), 0);

export default function (holder, reduce) {
  let mine = MINE.map((u) => [...u]), foe, men, beams, bits, next, over, wins = 0, losses = 0, field, cards, changed = 0;
  const better = (u, i) => { const lo = [2, KIND[u[1]][3], 1, 0][i], hi = [6, u[1] === "beh" ? 20 : u[1] === "afv" ? 9 : 6, 5, 8][i]; u[2 + i] += i < 2 ? -1 : 1; if (u[2 + i] < lo) u[2 + i] = hi; if (u[2 + i] > hi) u[2 + i] = lo; };
  function enlist() {   // an army worth as much as yours
    const want = sum(mine); let best = null;
    for (let k = 0; k < 400; k++) { const a = ["inf", "scout", "afv", "beh"].map((q) => [pick(THEIRS[q]), q, 2 + die() * 0.7 | 0 || 2, 0, 1 + Math.random() * 4 | 0, Math.random() * 6 | 0]); for (const u of a) { u[2] = clamp(u[2], 2, 6); u[3] = u[1] === "beh" ? 6 + die() * 2 : u[1] === "afv" ? 2 + die() : 2 + Math.random() * 5 | 0; } if (!best || Math.abs(sum(a) - want) < Math.abs(sum(best) - want)) best = a; }
    foe = best; muster();
  }
  function muster() {
    men = []; beams = []; bits = []; over = 0; next = performance.now() + 900;
    [mine, foe].forEach((army, side) => army.forEach((u, lane) => { const n = KIND[u[1]][0]; for (let i = 0; i < n; i++) men.push({ u, side, lane, i, n, up: true }); }));
  }
  function place(m, t) {
    const [x, top, w, high] = field, y = top + 18, h = high - 18, each = h / 4, px = m.lane === 3 ? (each > 52 ? 4 : 3) : m.lane === 2 ? 3 : 2, a = ART[m.lane], W = a[0].length * px, tall = a.length * px, wide = w * (w < 500 ? 0.36 : 0.33), col = m.lane === 0 ? m.i % 3 : m.i, row = m.lane === 0 ? m.i / 3 | 0 : 0, cols = m.lane === 0 ? 3 : m.n;
    const X = x + 10 + (wide - W) * (cols > 1 ? col / (cols - 1) : 0.55) - (row ? 7 : 0), Y = y + each * (m.lane + 1) - 6 - tall - (m.lane === 0 ? (1 - row) * Math.min(18, each - tall - 8) : 0) - (reduce ? 0 : Math.abs(Math.sin(t / 260 + m.i + m.lane)) * 2);
    return [m.side ? 2 * x + w - X - W : X, Y, px, W, tall];
  }
  function shoot(t) {
    const alive = men.filter((m) => m.up), a = pick(alive), foes = alive.filter((m) => m.side !== a.side); if (!foes.length) return;
    for (let k = 0; k < a.u[4]; k++) {
      const b = pick(foes.filter((m) => m.up)); if (!b) break; const [x, y, , w, h] = place(a, t), [u, v, , W, H] = place(b, t), hit = die() >= a.u[2]; let save = 0; for (let i = 0; i < KIND[b.u[1]][3]; i++) save += die();
      const falls = hit && save < b.u[3] + a.u[5]; beams.push({ t: t + k * 70, x: a.side ? x : x + w, y: y + h * 0.4, u: hit ? u + W / 2 : a.side ? field[0] : field[0] + field[2], v: hit ? v + H / 2 : v + H * (hash(t, k) * 2 - 1), strong: a.u[5] });
      if (falls && (b.hurt = (b.hurt || 0) + 1) >= (b.u[1] === "beh" ? 4 : 1)) { b.up = false; for (let i = 0; i < 22; i++) bits.push([u + W / 2, v + H / 2, (Math.random() - 0.5) * 170, -Math.random() * 130, t + k * 70]); }
    }
    for (const side of [0, 1]) if (!men.some((m) => m.side === side && m.up)) { over = t; if (side) wins++; else losses++; }
  }
  return stage(holder, reduce, {
    lay(s) {
      const g = 5; cards = [];
      if (s.small) { const h = 122, y = s.py - h; field = [5, s.top, s.W - 10, y - s.top - g]; for (let i = 0; i < 4; i++) cards.push([Math.round(5 + (s.W - 5) * i / 4), y, Math.round((s.W - 5) / 4) - g, h]); }
      else { field = [5, s.top, s.W - 10, s.py - s.top]; const w = s.W - s.px; for (let i = 0; i < 4; i++) cards.push([Math.round(s.px + w * i / 4), s.py + g, Math.round(w / 4) - g, s.low - s.py - g]); }
      if (!foe) enlist(); else muster();
    },
    again() { wins = losses = 0; enlist(); },
    paint(s, t) {
      if (!reduce) { if (over) { if (t - over > 2600) enlist(); } else if (t > next) { next = t + 115; shoot(t); } }
      const [x, y, w, h] = field, each = (h - 18) / 4;
      s.tone(0, 0, s.W, s.H, 0.08);
      s.tone(x, y, w, h, (a, b) => { if (b < 18) return hash(a, b) > 0.985 ? 0.5 : 0.05; const lane = (b - 18) / each, k = lane % 1, c = hash((a + (lane | 0) * 97) / 46 | 0, lane | 0); return k > 0.88 ? 0.34 - (k - 0.88) * 1.4 : 0.05 + 0.13 * k + (c > 0.72 && k > 0.93 - (c - 0.72) * 1.5 * Math.sin(((a + (lane | 0) * 97) % 46) / 46 * Math.PI) ? 0.2 : 0) + (hash(a, b) > 0.992 ? 0.5 : 0); });
      for (const m of men) {
        if (!m.up) { const [a, b, px, W, H] = place(m, 0); s.box(a + W * 0.2, b + H - px, W * 0.6, px, 84); s.box(a + W * 0.35, b + H - 2 * px, W * 0.25, px, 60); continue; }
        const [a, b, px, W] = place(m, t), art = ART[m.lane], hot = !m.side && t - changed < 500 && mine[m.lane] === m.u && m.u.hot;
        art.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === "#") { const X = m.side ? W / px - 1 - i : i; s.box(a + X * px - 1, b + j * px - 1, px + 2, px + 2, 0); } });
        art.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === "#") { const X = m.side ? W / px - 1 - i : i; s.box(a + X * px, b + j * px, px, px, hot ? 255 : m.side ? 92 + (j < 2 ? 50 : 0) : j < 2 ? 245 : 185); } });
      }
      beams = beams.filter((b) => t - b.t < 150); for (const b of beams) if (t >= b.t) { s.line(b.x, b.y, b.u, b.v, 150, 4 + Math.min(4, b.strong)); s.line(b.x, b.y, b.u, b.v, 255, 2); s.box(b.u - 4, b.v - 4, 9, 9, 255); }
      bits = bits.filter((b) => t - b[4] < 650); for (const b of bits) { const a = Math.max(0, t - b[4]) / 1000; s.box(b[0] + b[2] * a, b[1] + b[3] * a + 260 * a * a, 3, 3, 255 - a * 250 | 0); }
      const ours = sum(mine), count = (k) => men.filter((m) => m.side === k && m.up).length;
      s.plate("" + ours + " points, " + count(0) + " left", x + 4, y + 2); s.plate(sum(foe) + (s.small ? ", " : " points, ") + count(1) + " left", x + w - 4, y + 2, "right", 150);
      if (over) { const text = count(0) ? "you win" : "they win", a = s.wide(text, 33) + 30; s.box(x + w / 2 - a / 2, y + h / 2 - 27, a, 54, 200); s.box(x + w / 2 - a / 2 + 2, y + h / 2 - 25, a - 4, 50, 0); s.say(text, x + w / 2, y + h / 2 + 2, 255, "center", 33); }
      cards.forEach(([a, b, W, H], i) => {
        const u = mine[i], head = s.small ? 34 : 38, row = (H - head - 3) / 4, f = s.small ? 11 : 13; s.box(a, b, W, H, 200); s.box(a + 2, b + head, W - 4, H - head - 2, 0);
        s.say(s.small ? u[0].split(" ")[1] : u[0], a + W / 2, b + 11, 0, "center", f); s.say(points(u) + " pts", a + W / 2, b + head - 10, 0, "center", f);
        STATS.forEach((n, j) => {
          const Y = b + head + 1 + row * j, v = u[2 + j], lo = [2, KIND[u[1]][3], 1, 0][j], hi = [6, u[1] === "beh" ? 20 : u[1] === "afv" ? 9 : 6, 5, 8][j], good = j < 2 ? (hi - v) / (hi - lo) : (v - lo) / (hi - lo);
          s.tone(a + 3, Y + 1, W - 6, row - 2, 0.08); s.tone(a + 3, Y + 1, (W - 6) * (0.08 + 0.92 * good), row - 2, 0.38); s.say(n, a + 7, Y + row / 2 + 1, 215, "left", f); s.say(j < 2 ? v + "+" : v, a + W - 7, Y + row / 2 + 1, 255, "right", f);
          s.hit(a, Y, W, row, () => { better(u, j); mine.forEach((k) => { k.hot = k === u; }); changed = performance.now(); enlist(); });
        });
      });
      if (s.small) { const X = s.px, W = s.W - X - 5, Y = s.py + 5, H = s.low - Y; s.box(X, Y, W, H, 0); s.frame(X, Y, W, H, 110); s.say("tap a stat", X + W / 2, Y + H * 0.24, 255, "center", 15); s.say("the points follow,", X + W / 2, Y + H * 0.5, 190, "center"); s.say(wins + " won, " + losses + " lost", X + W / 2, Y + H * 0.76, 190, "center"); }
      else if (!over) { const text = "tap a stat: " + wins + " won, " + losses + " lost", a = s.wide(text) + 14; s.box(x + w / 2 - a / 2, y + 2, a, 19, 0); s.say(text, x + w / 2, y + 12, 200, "center"); }
    }
  });
}
