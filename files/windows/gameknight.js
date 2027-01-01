// Gameknight's window: the real shelf, all of it. answer a question and the games that do not
// fit tonight slide back into it; then let it pick one.
import { clamp } from "./amber.js";
import { stage, hash, pick } from "./stage.js";
import GAMES from "./gameknight.data.js";

const ASK = [["2 of us", "n", 2], ["4 of us", "n", 4], ["6 of us", "n", 6], ["under an hour", "t", 60], ["together", "s", 1], ["against each other", "s", 2], ["thinky", "m", 4], ["loud", "m", 8], ["a fight", "m", 16]];
const BACK = [   // the printed sides of the boxes
  (a, b, h) => 0.5 + 0.28 * (b % (6 + (h * 9 | 0)) < 2), (a, b, h) => 0.34 + 0.4 * ((a + b) % 12 < 4), (a, b, h) => 0.72 - 0.4 * (b < 14 || b % 40 < 3),
  (a, b, h) => 0.4 + 0.35 * ((a >> 2) + (b >> 2) & 1), (a, b, h) => 0.3 + 0.5 * (b / 90), (a, b, h) => 0.8 - 0.5 * (b / 90), (a, b, h) => 0.62, (a, b, h) => 0.45 + 0.3 * Math.sin(b / 4 + h * 9), (a, b, h) => 0.55 - 0.35 * (a < 3)
];

export default function (holder, reduce) {
  let want = {}, boxes, rows, high, chosen = null, when = 0, looked = null, turn = 0, next = 0, alone = false;
  const fits = ([, from, to, time,, tags]) => (!want.n || from <= want.n && to >= want.n) && (!want.t || time <= want.t) && (!want.s || tags & want.s) && (!want.m || tags & want.m);
  const choose = () => { const ok = boxes.filter((b) => fits(b.g)); chosen = ok.length ? pick(ok) : null; looked = null; when = performance.now(); };
  return stage(holder, reduce, {
    lay(s) {
      const space = s.py - s.top - 2; rows = Math.max(2, Math.round(space / (s.small ? 50 : 80))); high = Math.floor(space / rows);
      const sum = GAMES.reduce((a, g) => a + 9 + g[4] * 2.6, 0), each = sum / rows; let r = 0, used = 0; boxes = [];
      const lines = Array.from({ length: rows }, () => []);
      for (const g of GAMES) { const w = 9 + g[4] * 2.6; if (used + w / 2 > each * (r + 1) && r < rows - 1) r++; used += w; lines[r].push([g, w]); }
      lines.forEach((l, j) => { const k = (s.W - 10) / l.reduce((a, b) => a + b[1], 0); let x = 5; for (const [g, w] of l) { const a = Math.round(x), e = Math.round(x + w * k); boxes.push({ g, x: a, w: e - a, r: j, i: boxes.length, tall: high - 8 - Math.round(hash(boxes.length, 3) * high * 0.16), out: 1 }); x += w * k; } });
    },
    again() { want = {}; alone = false; chosen = looked = null; },
    tap(s, x, y) { looked = boxes.find((b) => x >= b.x && x < b.x + b.w && y >= s.top + b.r * high && y < s.top + (b.r + 1) * high) || null; chosen = null; },
    paint(s, t) {
      if (!reduce && t - s.touched > 9000 && t > next) {   // it asks itself, when nobody does
        alone = true; next = t + (turn % 3 === 2 ? 4200 : 1500); if (turn % 3 === 0) { want = {}; chosen = looked = null; }
        if (turn % 3 < 2) { const a = pick(ASK); want[a[1]] = a[2]; if (!boxes.some((b) => fits(b.g))) delete want[a[1]]; } else choose(); turn++;
      }
      s.tone(0, 0, s.W, s.H, (x, y) => 0.1 + 0.05 * Math.sin(y / 7 + Math.sin(x / 90) * 3));
      for (let r = 0; r < rows; r++) { const y = s.top + r * high; s.box(0, y, s.W, high, 6); s.box(0, y + high - 7, s.W, 7, 120); s.box(0, y + high - 7, s.W, 2, 215); s.box(0, y + high - 1, s.W, 1, 20); }
      let left = 0;
      for (const b of boxes) {
        const ok = fits(b.g), mine = b === chosen || b === looked; left += ok ? 1 : 0; b.out += ((ok || mine ? 1 : 0) - b.out) * (reduce ? 1 : 0.16);
        const up = b === chosen && !reduce ? Math.min(12, (t - when) / 25) : b === looked ? 6 : 0, tall = Math.round(b.tall * (0.72 + 0.28 * b.out)), y = s.top + (b.r + 1) * high - 7 - tall - up, h = hash(b.i), glow = b === chosen && (reduce || (t - when) % 500 < 300);
        const f = BACK[b.i * 7 % BACK.length];
        if (mine) s.box(b.x, y, b.w, tall + up, glow || b === looked ? 255 : 200); else s.tone(b.x, y, b.w, tall, (a, c) => f(a, c, h) * (0.26 + 0.64 * b.out));
        s.box(b.x, y, 1, tall + up, 0); s.box(b.x + 1, y, b.w - 1, 1, mine ? 255 : 30 + 180 * b.out | 0);
        if (b.w > 12) {   // its name up the side
          let name = b.g[0].replace(/^(The|A) /, ""); const fit = Math.floor((tall - 8) / 6.6); if (name.length > fit) name = name.slice(0, fit);
          const w = s.wide(name, 11); if (!mine && b.out > 0.5) s.box(b.x + b.w / 2 - 6, y + tall - 5 - w, 12, w + 2, 0);
          s.say(name, b.x + b.w / 2 + 1, y + tall - 4, mine ? 0 : b.out > 0.5 ? 215 : 105, "left", 11, -Math.PI / 2);
        }
      }
      const x = s.px, w = s.W - x - 9, who = chosen || looked, chips = ASK.filter((a) => !s.small || !["a fight", "under an hour"].includes(a[0])).map(([words, k, v]) => [s.small && v === 2 && k === "s" ? "against" : words, want[k] === v, () => { if (alone) want = {}; alone = false; chosen = looked = null; if (want[k] === v) delete want[k]; else want[k] = v; }]);
      const deep = s.chips(chips, x, s.py + 5, w, s.small ? Math.min(19, Math.floor((s.low - s.py - 29) / 3 - 3)) : 21, s.small ? 3 : 4), y = s.py + 5 + deep + 4, tall = s.low - y; s.box(x, y, w, tall, 0); s.frame(x, y, w, tall, 110);
      const bw = s.small ? 62 : 110; s.button(s.small ? "pick" : "pick a game", x + w - bw - 3, y + 3, bw, tall - 6, true, choose);
      const space = w - bw - 14, lines = who ? [who.g[0], (who.g[1] === who.g[2] ? who.g[1] : who.g[1] + " to " + who.g[2]) + (s.small ? "p, " : " players, ") + who.g[3] + " min"] : [left + " of " + GAMES.length + (s.small ? " fit" : " games fit")];
      if (!who && tall > 40) lines.push(s.small ? "tonight" : "answer, or tap a box");
      let size = 21; while (size > 11 && s.wide(lines[0], size) > space) size -= 2; if (s.wide(lines[0], size) > space) for (lines[0] += ".."; s.wide(lines[0], size) > space;) lines[0] = lines[0].slice(0, -3).trim() + "..";
      s.say(lines[0], x + 8, y + (tall > 30 && lines[1] ? tall * 0.33 : tall / 2), 255, "left", size); if (tall > 30 && lines[1]) s.say(lines[1], x + 8, y + tall * 0.73, 170, "left", s.small ? 11 : 13);
    }
  });
}
