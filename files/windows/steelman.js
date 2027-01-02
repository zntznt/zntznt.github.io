// Steelman's window: does this point hold up? it is written on a steel beam, and the
// doubts hang over it. a fair doubt cracks the beam where it is weak; the rest bounce off.
// most of them hold, as in the real one.
import { sharp, INK, clamp } from "./amber.js";

const DOUBTS = ["the person", "the crowd", "unproven", "a leap", "word trick", "bad steps"];
const OKAY = "No fallacy. You might just be skeptical, and that's okay.";
// [what they said, with the weak part in brackets; which doubt is fair, or -1; what to say; what to say to a tempting one]
const POINTS = [
  ["We can't trust her plan. [She failed a class in college.]", 0, "One thing to check: that's about her. What does the plan say?"],
  ["The store closes at nine and it's a 20 minute drive. It's 8:50 now, so we won't make it.", -1, OKAY, { 5: "8:50 and 20 minutes is past nine. It adds up." }],
  ["[My uncle smoked and lived to 90,] so it is fine.", 3, "One thing to check: that's one uncle. How did the others do?"],
  ["He lied to me about money twice, so I won't lend him any more.", -1, OKAY, { 0: "It's about him, but here he is the point." }],
  ["The sign says fine for parking here, so parking here is [fine.]", 4, "One thing to check: same word, two meanings."],
  ["She has fixed forty of these engines and she says it's the belt. Let's check the belt first.", -1, OKAY, { 1: "She isn't a crowd. She's forty engines." }],
  ["You should quit coffee. [Everyone is doing it.]", 1, "One thing to check: a crowd isn't a reason. What does quitting do?"],
  ["The bridge is rated for ten tons and the truck weighs twelve. Take the other road.", -1, OKAY, { 5: "Twelve is more than ten. It adds up." }],
  ["If it rained, the ground is wet. The ground is wet, [so it rained.]", 5, "One thing to check: somebody could have used a hose."],
  ["The milk was out all night and it smells sour, so I'm not drinking it.", -1, OKAY, { 3: "It smells sour. That's not a leap, that's a nose." }],
  ["[Why are you against helping people?] Just sign it.", 2, "One thing to check: nobody said they were. Would signing help?"],
  ["I've never lived in Japan, so I can't tell you what living there is like.", -1, OKAY, { 3: "It only claims what it knows." }]
];
const BOUNCED = ["It bounced right off.", "Still standing. That's not it.", "Clang. It holds."];
const P = 2, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], TONES = [0, 20, 44, 74, 110, 150, 200, 250].map((v) => INK[v]);
const css = (i) => "rgb(" + (INK[i] & 255) + "," + (INK[i] >> 8 & 255) + "," + (INK[i] >> 16 & 255) + ")";

export default function (holder, reduce) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d"), small = document.createElement("canvas"), s = small.getContext("2d");
  holder.append(canvas); const letters = sharp(canvas);
  let W, H, w, h, image, dots, beam, plate, button, words, font, weights, turn = 0, point, state, message, hit = null, broke = null, tries, sparks = [], raf = 0, last = 0;

  function dot(x, y, v) {   // v from 0 to 1, dithered
    x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return;
    v = clamp(v, 0, 1) * 7; dots[y * w + x] = TONES[Math.min(7, Math.floor(v) + (v % 1 > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? 1 : 0))];
  }
  function block(x, y, a, b, v) { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) dot(x + i, y + j, v); }
  function rivet(x, y, v) { block(x, y, 2, 2, v); dot(x, y, 1); dot(x + 2, y + 2, 0); dot(x + 1, y + 2, 0); dot(x + 2, y + 1, 0); }
  function sag(x, t) {
    let d = 0;
    if (broke) d += 9 * Math.min(1, (t - broke.at) / 90) * (x < broke.x ? x / broke.x : (w - x) / (w - broke.x));
    if (hit && !reduce) { const a = (t - hit.at) / 1000, f = x < hit.x ? x / hit.x : (w - x) / (w - hit.x); d += 5 * Math.exp(-4 * a) * Math.sin(26 * a) * Math.sin(f * Math.PI / 2); }
    return Math.round(d);
  }
  function measure() {
    const b = holder.getBoundingClientRect(), panel = holder.closest(".project"), at = (q) => panel.querySelector(q).getBoundingClientRect();
    const top = Math.round(at(".header-box").bottom - b.top), low = Math.round(at(".project-text").top - b.top), peek = at(".project-peek");
    W = canvas.width = Math.ceil(b.width); H = canvas.height = Math.ceil(b.height);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    w = small.width = Math.ceil(W / P); h = small.height = Math.ceil(H / P);
    image = s.createImageData(w, h); dots = new Uint32Array(image.data.buffer);
    const rows = W < 500 ? 2 : 1, each = 6 / rows, foot = low - Math.round(peek.height) - (rows === 1 ? 10 : 32), tall = 46, lane = W / each;
    weights = DOUBTS.map((name, i) => { const wide = Math.round(Math.min(104, lane - 10)); return { name, top, x: Math.round(lane * (i % each + 0.5) - wide / 2), y: top + 18 + Math.floor(i / each) * (tall + 10), w: wide, h: tall - 8 }; });
    const under = weights[5].y + tall + (rows === 1 ? 20 : 8);
    beam = { y: under, h: foot - under - (rows === 1 ? 12 : 6) };
    const left = Math.round(peek.right - b.left) + 8;
    plate = [left, foot + 4, W - left - 8, low - foot - 42]; button = [left, low - 34, W - left - 8, 27]; beam.low = low;
    set();
  }
  function set() {   // the words on the beam, as large as they fit
    const weak = []; let on = false;
    const list = point[0].split(" ").map((k, i) => { if (k.includes("[")) on = true; weak[i] = on; if (k.includes("]")) on = false; return k.replace(/[[\]]/g, ""); });
    for (font of [30, 26, 22, 19, 17, 15, 13]) {
      c.font = font + "px 'Departure Mono', monospace";
      const space = c.measureText(" ").width, lines = [[]]; let x = 0;
      list.forEach((k, i) => { const wide = c.measureText(k).width; if (x && x + wide > W - 52) { lines.push([]); x = 0; } lines[lines.length - 1].push({ k, x, wide, weak: weak[i] }); x += wide + space; });
      const step = font * 1.25; if (lines.length * step > beam.h - 42 && font > 13) continue;
      words = lines.flatMap((l, n) => { const end = l[l.length - 1], off = (W - end.x - end.wide) / 2; return l.map((o) => ({ ...o, x: o.x + off, y: beam.y + beam.h / 2 + (n - (lines.length - 1) / 2) * step })); });
      break;
    }
  }
  function next() {
    point = POINTS[turn++ % POINTS.length]; state = "open"; broke = hit = null; tries = 0; sparks = [];
    message = "What feels wrong about it, if anything? Drop a doubt on it.";
    if (weights) { weights.forEach((o) => { o.fall = o.gone = null; }); set(); }
  }
  function weakest() {   // the middle of the weak words
    const weak = words.filter((k) => k.weak), mid = weak[weak.length >> 1];
    return clamp((mid.x + mid.wide / 2) / P, 32, w - 32);
  }
  function land(o, i, t) {
    const x = i === point[1] ? weakest() : clamp((o.x + o.w / 2) / P, 12, w - 12);
    hit = { x, at: t }; tries++;
    for (let k = 0; k < 26 && !reduce; k++) sparks.push([x, beam.y / P, (Math.random() - 0.5) * 130, -30 - Math.random() * 90, t]);
    if (i === point[1]) {
      broke = { x, at: t, seed: Math.random() * 99 }; state = "done"; message = point[2]; o.gone = "stuck";
    } else {
      o.gone = { at: t, x: o.x, y: beam.y - o.h, vx: (x < w / 2 ? -1 : 1) * (150 + Math.random() * 160), vy: -230 - Math.random() * 80 };
      message = point[3] && point[3][i] || BOUNCED[(tries - 1) % 3];
      if (point[1] < 0 && tries > 2) { state = "done"; message = OKAY; }
    }
  }
  function holds() {
    if (state === "done") return next();
    state = "done"; message = point[2];
    if (point[1] >= 0) broke = { x: weakest(), at: performance.now(), seed: 7 };
  }
  function paint(t) {
    // the building behind: a lattice of struts, to the edges
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = (x + y) % 34, b = (x - y + 3400) % 34, strut = a < 4 || b < 4;
      dot(x, y, strut ? (a < 1 || b === 0 ? 0.3 : 0.17) * (y * P < beam.y ? 0.75 : 1) : 0.035);
      if (a === 2 && b === 2) { dot(x, y, 0.62); dot(x + 1, y, 0.5); }
    }
    for (const x of [7, w - 27]) for (let y = Math.round((beam.y + beam.h) / P); y < h; y++) for (let i = 0; i < 20; i++) dot(x + i, y, i < 4 || i > 15 ? 0.52 - i * 0.012 : 0.16 + ((y % 12 === 4 && (i === 8 || i === 11)) ? 0.6 : 0));
    // the beam
    const top = Math.round(beam.y / P), tall = Math.round(beam.h / P), lip = 8;
    for (let x = 2; x < w - 2; x++) {
      const d = sag(x, t);
      for (let y = 0; y < tall; y++) {
        const low = tall - 1 - y; let v;
        if (y < lip) v = y === 0 ? 1 : 0.8 - y * 0.05; else if (low < lip) v = low === 0 ? 0.2 : 0.3 + low * 0.055;
        else v = y < lip + 4 ? 0.02 : 0.1 + 0.05 * Math.sin(x * 0.05 + y * 0.11);
        if (broke) { const e = broke.x + 5 * Math.sin(y * 0.21 + broke.seed) + 2 * Math.sin(y * 0.6) - x, far = Math.abs(e), open = 1.5 + 4 * y / tall; if (far < open) v = 0; else if (far < open + 1.5) v = 1; }
        dot(x, top + y + d, v);
      }
      if (x % 11 === 6) { rivet(x, top + 3 + d, 0.95); rivet(x, top + tall - 5 + d, 0.8); }
    }
    // the doubts, on their chains; whatever moves goes in front
    for (const o of weights) for (let cx = Math.round((o.x + o.w / 2) / P), j = Math.floor(o.top / P); j < (o.fall || state === "done" ? o.y - 4 : o.y) / P; j++) { dot(cx - 1 + (j & 2 ? 1 : 0), j, 0.75); dot(cx + (j & 2 ? -1 : 1), j, 0.35); }
    const order = weights.filter((o) => !o.fall).concat(weights.filter((o) => o.fall));
    for (const o of order) {
      const i = weights.indexOf(o); let x = o.x, y = o.y;
      if (o.fall) {
        const a = reduce ? 9 : (t - o.fall) / 1000, far = beam.y - o.h - o.y; y = o.y + 900 * a * a;
        if (i === point[1]) x += (weakest() * P - o.w / 2 - o.x) * clamp((y - o.y) / far, 0, 1);
        if (y >= beam.y - o.h && !o.gone) land(o, i, t);
      }
      if (o.gone && o.gone !== "stuck") { const a = (t - o.gone.at) / 1000; if (reduce || a > 1.6) { o.out = true; continue; } x = o.gone.x + o.gone.vx * a; y = o.gone.y + o.gone.vy * a + 620 * a * a; }
      if (o.gone === "stuck") y = beam.y - o.h + sag(Math.round((x + o.w / 2) / P), t) * P;
      o.at = [x, y]; o.out = false;
      const bx = Math.round(x / P), by = Math.round(y / P), a = Math.round(o.w / P), b = Math.round(o.h / P), calm = state === "done" && o.gone !== "stuck";
      block(bx + a / 2 - 4, by - 3, 8, 3, 0.7);
      for (let j = 0; j < b; j++) for (let k = 0; k < a; k++) { const cut = j < 4 ? 4 - j : 0; if (k < cut || k >= a - cut) continue; const edge = k < cut + 1 || j < 1 ? 1 : k > a - cut - 2 || j > b - 2 ? 0.25 : 0; dot(bx + k, by + j, calm ? (edge ? 0.4 : 0.16) : edge || 0.8); }
      rivet(bx + 4, by + b - 5, 0.3); rivet(bx + a - 6, by + b - 5, 0.3);
    }
    order.forEach((o, n) => { o.under = order.slice(n + 1).some((k) => !k.out && Math.abs(k.at[0] - o.at[0]) < o.w && Math.abs(k.at[1] - o.at[1]) < o.h * 0.75); });
    sparks = sparks.filter((k) => t - k[4] < 600);
    for (const k of sparks) { const a = (t - k[4]) / 1000; block(k[0] + k[2] * a, k[1] + k[3] * a + 190 * a * a, a < 0.25 ? 2 : 1, 1, 1 - a); }
    // what it says back, and the way out of it
    const inside = ([x, y, a, b], v, rim) => { block(x / P, y / P, a / P, b / P, rim); block(x / P + 1, y / P + 1, a / P - 2, b / P - 2, v); };
    inside(plate, 0, 0.6); inside(button, 0.86, 1);
    s.putImageData(image, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(small, 0, 0, w * P, h * P);
    const d = letters(W, H);
    d.textBaseline = "middle"; d.textAlign = "left"; d.font = font + "px 'Departure Mono', monospace";
    for (const k of words) {
      const y = k.y + sag((k.x + k.wide / 2) / P, t) * P;
      if (broke && k.weak) { d.fillStyle = css(255); d.fillRect(k.x - 4, y - font * 0.6, k.wide + 8, font * 1.15); d.fillStyle = css(0); } else d.fillStyle = css(broke ? 130 : 225);
      d.fillText(k.k, k.x, y);
    }
    d.textAlign = "center"; d.font = "13px 'Departure Mono', monospace";
    for (const o of weights) if (!o.out && !o.under) { d.fillStyle = css(state === "done" && o.gone !== "stuck" ? 130 : 0); d.fillText(o.name, o.at[0] + o.w / 2, o.at[1] + o.h / 2); }
    d.fillStyle = css(0); d.fillText(state === "done" ? "next one >>" : "nothing, it holds", button[0] + button[2] / 2, button[1] + button[3] / 2);
    d.textAlign = "left"; d.fillStyle = css(200);
    let size = 25, lines;
    for (; size >= 11; size -= 2) { d.font = size + "px 'Departure Mono', monospace"; lines = [""]; for (const k of message.split(" ")) { const was = lines[lines.length - 1], more = was ? was + " " + k : k; if (d.measureText(more).width > plate[2] - 20 && was) lines.push(k); else lines[lines.length - 1] = more; } if (lines.length * size * 1.2 < plate[3] - 6) break; }
    lines.forEach((l, i) => d.fillText(l, plate[0] + 10, plate[1] + plate[3] / 2 + (i - (lines.length - 1) / 2) * Math.max(11, size) * 1.2));
  }
  canvas.addEventListener("click", (e) => {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, on = (a, t, r, q) => x >= a && y >= t && x < a + r && y < t + q;
    if (on(...button)) holds();
    else if (state === "done") { if (on(0, beam.y, W, beam.h)) next(); }
    else { const o = weights.find((k) => !k.fall && on(k.x - 4, k.y - 8, k.w + 8, k.h + 14)); if (o && !weights.some((k) => k.fall && !k.gone)) o.fall = performance.now(); }
    paint(performance.now());
  });
  function frame(t) { raf = requestAnimationFrame(frame); if (t - last < (reduce ? 200 : 32)) return; last = t; paint(performance.now()); }
  next(); measure(); paint(performance.now()); raf = requestAnimationFrame(frame);
  return {
    again() { next(); },
    windowResized() { measure(); if (broke) broke.x = weakest(); },
    remove() { cancelAnimationFrame(raf); letters.remove(); canvas.remove(); }
  };
}
