// Simulations' window: a small village as a diagram, running. people sow, the mill turns, bread
// feeds people, and more people sow and eat more, so it swells and starves. tap any piece.
import { clamp } from "./amber.js";
import { stage } from "./stage.js";

const STEP = 620, KEEP = 150;
const WIRE = [["field", "grain"], ["grain", "mill"], ["mill", "bread"], ["bread", "supper"], ["births", "people"], ["people", "leaving"]];   // what flows
const TELL = [["people", "field"], ["people", "supper"], ["bread", "births"], ["bread", "leaving"]];   // what only tells
const KIND = { field: "source", births: "source", grain: "pool", bread: "pool", people: "pool", mill: "converter", supper: "drain", leaving: "drain" };

export function village() {   // one step at a time, all of it at once, as in the real one
  const o = { grain: 20, bread: 12, people: 12, soil: 1, field: 2, mill: 2, supper: 1, births: 1, leaving: 1, n: 0, flow: {}, says: "" };
  o.step = () => {
    const sun = Math.max(0, Math.sin(o.n / 48 * Math.PI * 2) + 0.75), sown = Math.round((o.field * o.people * 0.62 * o.soil + (o.field ? 1 : 0)) * sun), ground = Math.min(o.grain, o.mill * 14), baked = Math.floor(ground / 2), need = Math.ceil(o.people * 0.22 * o.supper), eaten = Math.min(o.bread, need), hungry = need - eaten;
    const born = o.births && !hungry && o.bread > need * 2 ? Math.ceil(o.people * 0.06) * o.births : 0, gone = Math.min(o.people - 4, o.leaving && hungry ? Math.ceil(hungry * 0.4) : 0);
    o.soil = Math.max(0.04, Math.min(1, o.soil + 0.035 * (1 - o.soil) - sown * 0.0011));   // overworked land gives less, and rests slowly
    o.flow = { field: sown, grain: ground, mill: baked, bread: eaten, births: born, people: gone };
    o.grain = Math.min(400, o.grain + sown - ground); o.bread = Math.min(400, o.bread + baked - eaten); o.people = Math.min(200, o.people + born - gone); o.n++;
    o.says = (sun ? "" : "winter, ") + (hungry ? "not enough bread" : born ? "the village grows" : sun && o.soil < 0.25 ? "the soil is tired" : "all fed"); return o;
  };
  return o;
}

export default function (holder, reduce) {
  let o, past, at, beat, R, hot = {};
  const fresh = () => { o = village(); past = []; for (let i = 0; i < KEEP; i++) { o.step(); past.push([o.grain, o.bread, o.people]); } beat = performance.now(); };
  const DO = { field: () => { o.field = (o.field + 1) % 5; }, mill: () => { o.mill = o.mill % 4 + 1; }, supper: () => { o.supper = o.supper % 3 + 1; }, births: () => { o.births = (o.births + 1) % 3; }, leaving: () => { o.leaving = 1 - o.leaving; }, grain: () => { o.grain += 20; }, bread: () => { o.bread += 20; }, people: () => { o.people += 10; } };
  fresh();
  return stage(holder, reduce, {
    lay(s) {
      const w = s.W, h = s.low - s.top, P = s.small ? { field: [0.15, 0.17], grain: [0.5, 0.17], mill: [0.85, 0.17], bread: [0.85, 0.47], supper: [0.5, 0.47], births: [0.15, 0.47], people: [0.55, 0.83], leaving: [0.87, 0.83] }
        : { field: [0.09, 0.3], grain: [0.29, 0.2], mill: [0.49, 0.3], bread: [0.69, 0.2], supper: [0.91, 0.3], births: [0.42, 0.76], people: [0.65, 0.68], leaving: [0.91, 0.76] };
      at = {}; for (const k in P) at[k] = [P[k][0] * w, s.top + P[k][1] * h]; R = s.small ? 23 : 29;
    },
    again() { fresh(); },
    paint(s, t) {
      if (t - beat >= STEP) { beat = t - beat > STEP * 3 ? t : beat + STEP; o.step(); past.push([o.grain, o.bread, o.people]); if (past.length > KEEP) past.shift(); }
      const k = reduce ? 0.5 : clamp((t - beat) / STEP, 0, 1), shift = reduce ? 0 : k;
      // the chart fills the back: people in front, then bread, then grain
      const top = Math.max(60, ...past.flat()) * 1.12, deep = s.low - s.top, each = s.W / (KEEP - 2), high = [0, 1, 2].map(() => new Float32Array(s.W + 2));
      for (let x = 0; x < s.W + 2; x++) { const u = past.length - 1 + shift - (s.W - x) / each, i = Math.floor(u), f = u - i, a = past[clamp(i, 0, past.length - 1)], b = past[clamp(i + 1, 0, past.length - 1)]; for (let j = 0; j < 3; j++) high[j][x] = u < 0 ? -9 : s.low - (a[j] + (b[j] - a[j]) * f) / top * deep; }
      s.tone(0, 0, s.W, s.H, (x, y) => { const X = Math.min(x, s.W), Y = y; return Y > high[2][X] ? 0.36 : Y > high[1][X] ? 0.25 : Y > high[0][X] ? 0.16 : (x + (o.n * 2)) % 48 < 2 || (y - s.top + 480) % 48 < 2 ? 0.13 : 0.05; });
      for (let j = 0; j < 3; j++) for (let x = 0; x < s.W; x++) { const y = high[j][x]; if (y > 0) s.box(x, y, 1, 2 + Math.abs(high[j][x + 1] - y), [110, 155, 230][j]); }
      const edge = (a, b) => { const [x, y] = at[a], [u, v] = at[b], l = Math.hypot(u - x, v - y), e = R + 5; return [x + (u - x) * e / l, y + (v - y) * e / l, u - (u - x) * e / l, v - (v - y) * e / l]; };
      for (const [a, b] of TELL) { const [x, y, u, v] = edge(a, b); s.line(x, y, u, v, 0, 4); s.line(x, y, u, v, 150, 2, 12, reduce ? 0 : -t / 60 % 12 + 12); }
      for (const [a, b] of WIRE) {
        const [x, y, u, v] = edge(a, b), n = o.flow[a] || 0, turn = Math.atan2(v - y, u - x); s.line(x, y, u, v, 0, 7); s.line(x, y, u, v, n ? 215 : 100, 3);
        for (const q of [2.6, -2.6]) s.line(u, v, u + Math.cos(turn + q) * 10, v + Math.sin(turn + q) * 10, n ? 215 : 100, 3);
        const many = Math.min(7, Math.ceil(n / 2)); for (let i = 0; i < many; i++) { const g = (k + i / many) % 1, X = x + (u - x) * g, Y = y + (v - y) * g; s.box(X - 5, Y - 5, 10, 10, 0); s.box(X - 3, Y - 3, 7, 7, 255); }
        if (n) { const w = s.wide(n) + 6; s.box((x + u) / 2 - w / 2, (y + v) / 2 - 23, w, 15, 0); s.say(n, (x + u) / 2, (y + v) / 2 - 15, 200, "center"); }
      }
      for (const name in at) {
        const [x, y] = at[name], kind = KIND[name], lit = hot[name] && t - hot[name] < 260, ink = lit ? 255 : 210, level = kind === "pool" ? clamp(o[name] / top, 0, 1) : 0, off = o[name] === 0;
        const inside = (a, b) => kind === "pool" ? Math.hypot(a, b) < R : kind === "converter" ? Math.abs(a) < R * 0.86 && Math.abs(b) < R * 0.86 : kind === "source" ? b < R * 0.8 && b > -R && Math.abs(a) < (b + R) * 0.62 : b > -R * 0.8 && b < R && Math.abs(a) < (R - b) * 0.62;
        for (let b = -R - 1; b <= R; b++) { let a = -R - 1; while (a <= R && !inside(a, b)) a++; if (a > R) continue; const w = -2 * a + 1, full = kind === "pool" ? b > R - 2 * R * level : !off && kind !== "pool"; s.box(x + a - 4, y + b, w + 8, 1, 0); s.box(x + a, y + b, w, 1, ink); const rim = inside(a, b - 3) && inside(a, b + 3); if (rim) s.box(x + a + 3, y + b, w - 6, 1, full ? (kind === "pool" ? 130 : 84) : 0); }
        const says = kind === "pool" ? o[name] : name === "leaving" ? (o.leaving ? "on" : "off") : off ? "off" : "x" + o[name], dy = kind === "source" ? R * 0.28 : kind === "drain" ? -R * 0.28 : 0, size = kind === "pool" ? (s.small ? 17 : 21) : 13, w = s.wide(says, size);
        s.box(x - w / 2 - 2, y + dy - size / 2 - 1, w + 4, size + 1, 0); s.say(says, x, y + dy + 1, 255, "center", size);
        const wide = s.wide(name) + 10; s.box(x - wide / 2, y + R + 5, wide, 17, 200); s.say(name, x, y + R + 14, 0, "center");
        s.hit(x - R - 8, y - R - 6, 2 * R + 16, 2 * R + 32, () => { DO[name](); hot[name] = performance.now(); });
      }
      const hint = !s.small || s.touched < 0; s.plate((s.small && hint ? "" : "step " + o.n + ": ") + o.says, s.W - 9, s.top + 2, "right"); if (hint) s.plate(s.small ? "tap a shape" : "tap a shape to change it", 9, s.top + 2);
    }
  });
}
