// Pointliner's window: an outline where the braces are alive. tap a pill and it answers again,
// and everything that counts on it follows. tap the words and the line shows what was typed.
import { clamp } from "./amber.js";
import { stage, hash, pick } from "./stage.js";

const d = (n, k) => { let a = 0; while (n--) a += 1 + Math.random() * k | 0; return a; }, IDEAS = ["everybody draws the dog", "a film with no talking", "the long board game", "a walk, if it's dry"];
// [depth, words and pills]. a pill is [what was typed, how it answers, its name]; one that only counts has no dice
const PAGE = (v) => [
  [0, "pizza night, tap a pill"],
  [1, ["{2d6}", () => d(2, 6), "people"], " people are coming"],
  [1, "they bring ", ["{a cake | a dog | nothing}", () => pick(["a cake", "a dog", "nothing", "a cousin", "more people"]), "bring"]],
  [1, "a pizza costs ", ["{9 to 14}", () => 9 + Math.round((Math.random() + Math.random()) * 2.5), "price"]],
  [1, "that makes ", ["{= ceil(people * 3 / 8)}", null, "pizzas", () => Math.ceil(v.people * 3 / 8)], " pizzas"],
  [1, "all of it: ", ["{= pizzas * price}", null, "total", () => v.pizzas * v.price]],
  [1, "we have ", ["{budget := 60}", () => ({ 40: 60, 60: 80, 80: 40 })[v.budget] || 60, "budget"]],
  [1, "so we are ", ["{total <= budget}", null, "check", () => v.total <= v.budget ? "fine" : "over by " + (v.total - v.budget)]],
  [0, "no plan? ", ["{roll: #idea}", () => pick(IDEAS), "idea"]],
  ...IDEAS.map((t) => [1, t + " #idea"]),
  [0, "dishes: ", ["{shuffle: me | you | the dog}", () => { const left = (v.deck ||= []); if (!left.length) left.push(...["me", "you", "the dog"].sort(() => Math.random() - 0.5)); return left.pop(); }, "dishes"]],
  [1, "or roll for it: ", ["{3d6}", () => d(3, 6), "dice"]],
  [1, "first to ", ["{d20 + 10}", () => d(1, 20) + 10, "goal"]],
  [0, "home by ", ["{9 to 12}", () => 9 + d(2, 2) - 1, "home"], " or so"],
  [0, "rain: ", ["{d100}", () => d(1, 100), "rain"], "%"],
  [0, "next: ", ["{yours | mine | the park}", () => pick(["yours", "mine", "the park"]), "next"]]
];

export default function (holder, reduce) {
  let v, page, spots, rolled, tally, open = -1, until = 0;
  const pills = () => page.flatMap((l) => l.slice(1).filter(Array.isArray));
  function settle(t) { for (const [, , name, sum] of pills()) if (sum) { const a = sum(); if (a !== v[name]) { v[name] = a; rolled[name] = t; } if (typeof a === "number") (tally[name] ||= []).push(a); } }
  function roll(p, t) { v[p[2]] = p[1](); rolled[p[2]] = t; (tally[p[2]] ||= []).push(v[p[2]]); settle(t); }
  function fresh() { v = {}; rolled = {}; tally = {}; page = PAGE(v); open = -1; const t = performance.now(); pills().forEach((p, i) => { if (p[1]) { for (let k = 0; k < 24; k++) { v[p[2]] = p[1](); (tally[p[2]] ||= []).push(v[p[2]]); } rolled[p[2]] = t + i * 110; } }); for (let k = 0; k < 24; k++) { v.people = d(2, 6); v.price = 10 + k % 4; settle(t); } settle(t + 900); }
  fresh();
  return stage(holder, reduce, {
    lay(s) {   // one column down to the picture, the next beside it; on a phone it just flows
      spots = []; const put = (x, y, w, h, n) => { for (let i = 0; i < n; i++) spots.push([x, Math.round(y + h * i / n), w, Math.round(y + h * (i + 1) / n) - Math.round(y + h * i / n)]); };
      if (s.small) { const n = Math.round((s.py - s.top) / 25); put(5, s.top, s.W - 10, s.py - s.top, n); put(s.px, s.py + 5, s.W - s.px - 5, s.low - s.py - 5, 4); }
      else { const half = s.W * 0.53 | 0, n = Math.round((s.py - s.top) / 30); put(5, s.top, half - 8, s.py - s.top, n); put(half, s.top, s.W - half - 5, s.py - s.top, n); put(s.px, s.py + 5, s.W - s.px - 5, s.low - s.py - 5, 4); }
    },
    again() { fresh(); },
    paint(s, t) {
      if (!reduce && t - s.touched > 6000 && t > until) { until = t + 1500; roll(pick(pills().filter((p) => p[1])), t); }
      s.tone(0, 0, s.W, s.H, 0.07);
      // on the phone the four places beside the picture take the last, short lines
      const n = spots.length, short = page.length - 6;   // the dishes, and after it three more
      const lines = page.length <= n ? page : (n - 4 <= short ? page.slice(0, n - 4).concat([page[short]]) : page.slice(0, n - 3)).concat(page.slice(-3)), size = s.small ? 13 : 15;
      spots.forEach(([x, y, w, h], i) => {
        const l = lines[i]; s.tone(x, y + 1, w - 2, h - 2, i % 2 ? 0.1 : 0.15); if (!l) return;
        const own = l.slice(1).filter(Array.isArray), nums = own.map((p) => tally[p[2]]).find((a) => a && typeof a[0] === "number");
        if (nums) {   // every answer so far, as hills along the line
          const a = Math.min(...nums), b = Math.max(...nums), n = Math.min(30, b - a + 1), bins = Array(n).fill(0); for (const k of nums) bins[Math.min(n - 1, (k - a) / (b - a + 1) * n | 0)]++;
          const top = Math.max(...bins), from = x + w * 0.56, step = (w * 0.44 - 4) / n; bins.forEach((k, j) => { const tall = k / top * (h - 6); s.tone(from + j * step, y + h - 2 - tall, step - 1, tall, 0.34); });
        }
        const mid = y + h / 2 + 1, raw = open === i && t < until + 3000; let u = x + 9 + l[0] * 17;
        if (l[0]) { s.box(x + 11, y, 1, h, 90); s.box(x + 11, mid - 1, 9, 1, 90); }
        s.box(u, mid - 4, 7, 7, 200); if (l[0]) s.box(u + 2, mid - 2, 3, 3, 0); u += 15;
        s.hit(x, y, w, h, () => { open = open === i ? -1 : i; until = t; });
        for (const k of l.slice(1)) {
          if (typeof k === "string") { const [a, tag] = k.split("#"); if (k !== l[1] && u + s.wide(a, size) > x + w) break; s.say(a, u, mid, l[0] ? 200 : 250, "left", size); u += s.wide(a, size); if (tag && u + s.wide("#" + tag, size) < x + w - 4) { s.say("#" + tag, u, mid, 120, "left", size); u += s.wide("#" + tag, size); } continue; }
          const age = t - rolled[k[2]], src = !reduce && age < 260 || raw, spin = !reduce && !src && age < 620 && k[1]; let text = src ? k[0] : String(spin && typeof v[k[2]] === "number" ? 1 + (hash(t | 0, u) * Math.max(6, v[k[2]] * 1.4) | 0) : v[k[2]] ?? "..");
          const space = x + w - u - 14; while (text.length > 3 && s.wide(text, size) > space) text = text.slice(0, -3) + "..";
          const wide = Math.max(k[1] && !src ? 24 : 0, Math.ceil(s.wide(text, size)) + 12), hot = age < 900 && !reduce, tall = Math.min(h - 4, 23);
          s.box(u, mid - tall / 2 - 1, wide, tall, src ? 110 : hot ? 255 : k[1] ? 200 : 130); if (src || !k[1] && !hot) s.box(u + 1, mid - tall / 2, wide - 2, tall - 2, 0);
          s.say(text, u + wide / 2, mid, src || !k[1] && !hot ? 215 : 0, "center", size);
          if (k[1]) s.hit(u - 3, y, wide + 6, h, () => { open = -1; roll(k, t); }); u += wide + 1;
        }
      });
    }
  });
}
