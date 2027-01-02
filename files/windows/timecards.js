// Timecards' window: a wall of cards, each with its own clock. tap one and its time runs,
// tap it again and it waits, tap another and that one takes over. the clocks are real, and
// keep going while the window is shut (until the page itself is).
import { sharp, INK } from "./amber.js";

const NAMES = ["writing", "cooking", "crochet", "studying", "guitar", "reading", "work", "painting", "walking", "naps", "gaming", "chores", "sewing", "drawing"];
const Q = 3, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], TAU = Math.PI * 2;
const wave = (a) => 0.5 + 0.5 * Math.sin(a), half = (a) => a - Math.floor(a) < 0.5 ? 1 : 0;
const BACKS = [   // the printed backs: u and v from the middle, t turns them
  (u, v, t) => half(Math.atan2(v, u) / TAU * 12 + t / 6),
  (u, v, t) => wave(Math.hypot(u, v) * 11 - t),
  (u, v, t) => half(u * 2 + t / 6) ^ half(v * 2),
  (u, v, t) => wave(v * 10 + Math.sin(u * 5 + t) * 1.8),
  (u, v, t) => wave(Math.atan2(v, u) * 3 + Math.hypot(u, v) * 9 - t),
  (u, v, t) => wave((Math.abs(u) + Math.abs(v)) * 9 - t),
  (u, v, t) => wave((u + v) * 10 + t),
  (u, v, t) => Math.hypot(u * 3 + t / 6 - Math.round(u * 3 + t / 6), v * 3 - Math.round(v * 3)) < 0.32 ? 1 : 0.15,
  (u, v, t) => wave((v + Math.abs(u * 2 + t / 8 - Math.round(u * 2 + t / 8))) * 14),
  (u, v, t) => 0.5 * half(u * 2.5 + t / 7) + 0.5 * half(v * 2.5),
  (u, v, t) => wave(u * 9 + t) * wave(v * 9),
  (u, v, t) => half(Math.hypot(u, v) * 2.5 - t / 7) ^ half(Math.atan2(v, u) / TAU * 8),
  (u, v, t) => wave(u * 12 + Math.sin(v * 9 - t) * 1.2),
  (u, v, t) => half(u * 3 + Math.floor(v * 3) / 2 + t / 7)
];
const SEGMENTS = ["1110111", "0010010", "1011101", "1011011", "0111010", "1101011", "1101111", "1010010", "1111111", "1111011"];   // top, left, right, middle, left, right, bottom

const spent = NAMES.map(() => 0);   // ms, per card
let runs = [], on = -1, since = 0;  // runs: what the day went to, [card, ms]
const now = (i) => spent[i] + (i === on ? Date.now() - since : 0);
function stop() { if (on < 0) return; const ms = Date.now() - since; spent[on] += ms; runs.push([on, ms]); on = -1; }
function tap(i) { const same = i === on; stop(); if (!same) { on = i; since = Date.now(); } }
const two = (n) => String(Math.floor(n)).padStart(2, "0");
function clock(ms, fine) {
  const s = ms / 1000;
  return s < 3600 ? two(s / 60) + ":" + two(s % 60) + (fine ? "." + two(ms % 1000 / 10) : "") : two(s / 3600) + ":" + two(s / 60 % 60) + (fine ? ":" + two(s % 60) : "");
}

export default function (holder, reduce) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d");
  holder.append(canvas); const letters = sharp(canvas);
  let W, H, image, dots, cards, face, last = -1, pressed = 0, raf = 0, drawn = 0;

  function measure() {
    const b = holder.getBoundingClientRect(), panel = holder.closest(".project"), at = (s) => panel.querySelector(s).getBoundingClientRect();
    const top = Math.round(at(".header-box").bottom - b.top) + 5, low = Math.round(at(".project-text").top - b.top) - 5, peek = at(".project-peek");
    W = canvas.width = Math.ceil(b.width); H = canvas.height = Math.ceil(b.height);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    image = c.createImageData(W, H); dots = new Uint32Array(image.data.buffer);
    const gap = 5, left = gap, right = W - gap, foot = Math.round(peek.height), shelf = low - foot - gap;   // the last row stands beside the picture
    const rows = W < 500 ? 2 : 1, tall = Math.round(Math.max(110, (shelf - top) * (rows === 2 ? 0.4 : 0.58)));
    face = [left, top, right - left, tall];
    cards = [];
    const row = (x, y, w, h) => { const n = Math.max(2, Math.round(w / 122)); for (let i = 0; i < n && cards.length < NAMES.length; i++) { const a = Math.round(x + (w + gap) * i / n), e = Math.round(x + (w + gap) * (i + 1) / n) - gap; cards.push([a, y, e - a, h]); } };
    const each = (shelf - top - tall - gap * rows) / rows;
    for (let r = 0; r < rows; r++) row(left, Math.round(top + tall + gap + r * (each + gap)), right - left, Math.round(each));
    row(Math.round(peek.right - b.left) + gap, shelf + gap, right - Math.round(peek.right - b.left) - gap, foot);
  }
  function box(x, y, w, h, ink) { x = Math.round(x); w = Math.round(w); for (let v = Math.max(0, Math.round(y)); v < Math.min(H, Math.round(y + h)); v++) dots.fill(ink, v * W + Math.max(0, x), v * W + Math.min(W, x + w)); }
  function back(i, x, y, w, h, t, inks, cx, cy, round) {   // dithered, in 3 px dots
    const f = BACKS[i];
    for (let b = 0; b < h; b += Q) for (let a = 0; a < w; a += Q) {
      if (round && Math.hypot(a - w / 2 + 1, b - h / 2 + 1) > w / 2) continue;
      const v = f((x + a - cx) / 46, (y + b - cy) / 46, t) * 2.99, n = Math.floor(v) + (v % 1 > (BAYER[(b / Q & 3) * 4 + (a / Q & 3)] + 0.5) / 16 ? 1 : 0);
      box(x + a, y + b, Math.min(Q, w - a), Math.min(Q, h - b), INK[inks[Math.min(3, n)]]);
    }
  }
  function figures(text, x, y, w, h) {   // as large as fits, over the ghosts of every segment
    const size = Array.from(text, (k) => k >= "0" && k <= "9" ? 1 : 0.42).reduce((a, v) => a + v, 0), u = Math.min(w / size, h * 1.05), tall = Math.min(h, u * 1.75), s = Math.max(3, Math.round(Math.min(u * 0.16, tall * 0.13)));
    x += (w - size * u) / 2; y += (h - tall) / 2;
    for (const k of text) {
      if (k >= "0" && k <= "9") {
        const a = x + u * 0.1, d = u * 0.8, m = tall / 2, lit = SEGMENTS[k];
        [[a + s, y, d - 2 * s, s], [a, y + s, s, m - 1.5 * s], [a + d - s, y + s, s, m - 1.5 * s], [a + s, y + m - s / 2, d - 2 * s, s], [a, y + m + s / 2, s, m - 1.5 * s], [a + d - s, y + m + s / 2, s, m - 1.5 * s], [a + s, y + tall - s, d - 2 * s, s]]
          .forEach((r, i) => box(...r, INK[lit[i] === "1" ? 0 : 148]));
        x += u;
      } else { if (k === ":") box(x + u * 0.21 - s / 2, y + tall * 0.28, s, s, INK[0]); box(x + u * 0.21 - s / 2, k === ":" ? y + tall * 0.66 : y + tall - s, s, s, INK[0]); x += u * 0.42; }
    }
  }
  function paint() {
    const t = reduce ? 0 : performance.now() / 260, words = [], say = (s, x, y, ink, align) => words.push([s, x, y, ink, align]);
    dots.fill(INK[0]);
    const all = NAMES.reduce((a, _, i) => a + now(i), 0), show = on >= 0 ? on : last;
    // the display
    const [fx, fy, fw, fh] = face, disc = W < 500 ? 0 : fh - 64;
    box(fx, fy, fw, fh, INK[200]); box(fx + 2, fy + 2, fw - 4, fh - 4, INK[0]); box(fx + 4, fy + 4, fw - 8, fh - 8, INK[166]);
    figures(clock(show < 0 ? 0 : now(show), true), fx + 12, fy + 27, fw - 24 - (disc ? disc + 18 : 0), fh - 64);
    say(show < 0 ? "no card" : NAMES[show], fx + 12, fy + 16, 0); say(on >= 0 ? "counting up" : show < 0 ? "tap a card" : "paused", fx + fw - 12, fy + 16, 0, "right");
    if (disc) {   // the card in the reader, and the minute going round it
      const x = fx + fw - disc - 14, y = fy + 27, r = disc / 2;
      box(x, y, disc, disc, INK[0]);
      if (show >= 0) back(show, x + 8, y + 8, disc - 16, disc - 16, on >= 0 ? t * 1.6 : 0, [20, 90, 160, 230], x + r, y + r, true);
      for (let i = 0; i < 60; i++) { const a = i / 60 * TAU - Math.PI / 2, gone = show >= 0 && now(show) / 1000 % 60 >= i; box(x + r + Math.cos(a) * (r - 3) - 1, y + r + Math.sin(a) * (r - 3) - 1, 2, 2, INK[gone ? 250 : 60]); }
    }
    // the day so far, each stretch in the back of its card
    const day = on >= 0 ? runs.concat([[on, Date.now() - since]]) : runs, full = Math.max(60000, all), wide = fw - 24;
    box(fx + 12, fy + fh - 32, wide, 9, INK[148]);
    let x = 0; for (const [i, ms] of day) { const w = ms / full * wide; if (w >= 1) back(i, Math.round(fx + 12 + x), fy + fh - 32, Math.round(w), 9, 0, [0, 0, 70, 110], fx + 12, fy + fh - 28); x += w; }
    say("today " + clock(all), fx + fw - 12, fy + fh - 13, 0, "right"); if (fw > 300) say("where it went", fx + 12, fy + fh - 13, 0);
    // the cards
    cards.forEach(([x, y, w, h], i) => {
      const live = i === on, used = now(i) > 0, ink = live ? 200 : used ? 130 : 96;
      box(x, y, w, h, INK[ink]); box(x + 2, y + 2, w - 4, h - 4, INK[0]);
      back(i, x + 4, y + 4, w - 8, h - 8, live ? t : i, live ? [30, 110, 180, 245] : used ? [8, 44, 78, 112] : [8, 34, 60, 88], x + w / 2, y + h / 2);
      box(x + 4, y + 4, w - 8, 18, INK[live ? 200 : 0]); box(x + 4, y + h - 22, w - 8, 18, INK[live ? 200 : 0]);
      say(NAMES[i], x + 9, y + 13, live ? 0 : used ? 200 : 160); say(clock(now(i)), x + w - 9, y + h - 13, live ? 0 : used ? 200 : 130, "right");
      if (used && !live) say("||", x + 9, y + h - 13, 120);
    });
    const since2 = performance.now() - pressed;   // the tap lands: one hot frame round the card
    if (!reduce && last >= 0 && since2 < 220 && cards[last]) { const [x, y, w, h] = cards[last], o = Math.round(since2 / 55) * 2; for (const r of [[x - o, y - o, w + 2 * o, 3], [x - o, y + h + o - 3, w + 2 * o, 3], [x - o, y - o, 3, h + 2 * o], [x + w + o - 3, y - o, 3, h + 2 * o]]) box(...r, INK[250]); }
    c.putImageData(image, 0, 0);
    const d = letters(W, H); d.font = "13px 'Departure Mono', monospace"; d.textBaseline = "middle";
    for (const [s, x, y, ink, align] of words) { const n = INK[ink]; d.fillStyle = "rgb(" + (n & 255) + "," + (n >> 8 & 255) + "," + (n >> 16 & 255) + ")"; d.textAlign = align || "left"; d.fillText(s, x, y); }
  }
  canvas.addEventListener("click", (e) => {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, hit = ([a, t, w, h]) => x >= a && y >= t && x < a + w && y < t + h;
    const i = cards.findIndex(hit);
    if (i >= 0) { last = i; pressed = performance.now(); tap(i); } else if (hit(face) && last >= 0) tap(last); else return;
    paint();
  });
  function frame(t) { raf = requestAnimationFrame(frame); if (t - drawn < (reduce ? 990 : 38)) return; drawn = t; paint(); }
  measure();
  if (on < 0 && !runs.length) tap(0);   // never a dead wall: writing starts by itself
  last = on >= 0 ? on : runs[runs.length - 1][0];
  paint(); raf = requestAnimationFrame(frame);
  return {
    again() { on = -1; runs = []; spent.fill(0); last = -1; paint(); },
    windowResized() { measure(); paint(); },
    remove() { cancelAnimationFrame(raf); letters.remove(); canvas.remove(); }
  };
}
