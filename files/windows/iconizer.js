// Iconizer's window: one of the site's 32 x 32 pictures, every pixel of it a copy of one
// tiny icon, tinted and sized by how bright that pixel is. the icon is yours to draw.
import { INK, clamp } from "./amber.js";

const CELL = 11, SIDE = 32, KEY = 18, PICTURES = 2304;   // KEY: one square of the drawing pad
const ICONS = [
  ".#.#.#####.###...#.......", ".###.#.#.######.###..#.#.", "..#...#.#.#...#.#.#...#..", "#.#.#.#.#.#.#.#.#.#.#.#.#",
  "..#....#..#####.###..#.#.", "#...#.#.#...#...#.#.#...#", ".#.#..#.#.....#.###......", "..##...#.#..#..###..##...",
  ".###.#...##.#.##...#.###.", "#####....#.####....#####.", "..#...###.#####..#...##..", "#.#.######.###.#####.#.#."
].map((s) => Array.from(s, (c) => c === "#"));

export default function (holder, reduce) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d"), says = document.createElement("p"), hint = document.createElement("p");
  says.className = "project-says"; hint.className = "project-says project-hint"; hint.textContent = "draw the icon";
  holder.append(canvas, says, hint);
  let W, H, cols, rows, left, up, pad, image, dots, icon = ICONS[Math.floor(Math.random() * ICONS.length)].slice(), mine = false;
  let old = null, now = null, from = [0, 0], since = 0, raf = 0, last = 0, asked = 0, gone = false, pen = null;

  function load() {   // as many pictures side by side as fit, as numbers from 0 to 1
    const turn = ++asked, many = Math.ceil(cols / SIDE) * Math.ceil(rows / SIDE), first = 1 + Math.floor(Math.random() * PICTURES);
    return Promise.all(Array.from({ length: many }, (_, i) => new Promise((done) => {
      const n = i ? 1 + Math.floor(Math.random() * PICTURES) : first, img = new Image();
      img.onerror = () => done(new Float32Array(SIDE * SIDE));
      img.onload = () => {
        const s = document.createElement("canvas"); s.width = s.height = SIDE;
        const x = s.getContext("2d", { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, SIDE, SIDE);
        const d = x.getImageData(0, 0, SIDE, SIDE).data, v = new Float32Array(SIDE * SIDE);
        for (let k = 0; k < v.length; k++) v[k] = (0.3 * d[4 * k] + 0.59 * d[4 * k + 1] + 0.11 * d[4 * k + 2]) / 255 * d[4 * k + 3] / 255;
        // a picture has a handful of colours: spread them evenly from dark to bright
        const steps = []; let run = -1;
        for (const g of Array.from(v).sort((a, b) => a - b)) if (run < 0 || g - run > 0.06) { steps.push(g); run = g; }
        done(v.map((g) => { let i = steps.length - 1; while (i && steps[i] > g + 1e-6) i--; return steps.length > 1 ? i / (steps.length - 1) : g; }));
      };
      img.src = "images/bg/" + n + ".png";
    }))).then((tiles) => {
      if (gone || turn !== asked) return;
      old = now; now = tiles; since = performance.now(); says.textContent = "picture " + first + " of " + PICTURES;
      if (reduce) { old = null; paint(1e9); }
    });
  }
  function tone(tiles, x, y) {
    if (!tiles) return 0;
    x = clamp(x, 0, cols - 1); y = Math.max(0, y);   // the edge pixels run on to the frame
    const t = tiles[Math.floor(y / SIDE) * Math.ceil(cols / SIDE) + Math.floor(x / SIDE)];
    return t ? t[(y % SIDE) * SIDE + x % SIDE] : 0;
  }
  function stamp(x, y, size, ink) {   // the icon, its squares 1 or 2 px wide
    const o = size === 2 ? 0 : 2;
    for (let i = 0; i < 25; i++) if (icon[i]) {
      const a = x + o + (i % 5) * size, b = y + o + Math.floor(i / 5) * size;
      for (let v = b; v < b + size; v++) for (let u = a; u < a + size; u++) if (u >= 0 && v >= 0 && u < W && v < H) dots[v * W + u] = ink;
    }
  }
  function box(x, y, w, h, ink) { for (let v = Math.max(0, y); v < Math.min(H, y + h); v++) dots.fill(ink, v * W + x, v * W + x + w); }
  function paint(t) {
    dots.fill(INK[0]);
    const front = (t - since) / 1000 * 46;   // cells a second
    for (let y = -Math.ceil(up / CELL); y < rows; y++) for (let x = -Math.ceil(left / CELL); left + x * CELL < W; x++) {
      const d = Math.hypot(x - from[0], y - from[1]) - front;
      let v = tone(d < 0 ? now : old, x, y);
      if (!reduce) v += v * 0.07 * Math.sin(t / 420 - (x + y) * 0.32);   // the motion
      const level = d < 0 && d > -2.2 ? 250 : Math.round(clamp(v < 0.5 ? 14 + 150 * v : 215 * v, 0, 240));
      stamp(left + x * CELL, up + y * CELL, v > 0.45 || level === 250 ? 2 : 1, INK[level]);
    }
    const [x, y] = pad, n = 5 * KEY;
    box(x - 6, y - 6, n + 11, n + 11, INK[200]); box(x - 4, y - 4, n + 7, n + 7, INK[0]);
    for (let i = 0; i < 25; i++) box(x + (i % 5) * KEY, y + Math.floor(i / 5) * KEY, KEY - 1, KEY - 1, INK[icon[i] ? 200 : 26]);
    c.putImageData(image, 0, 0);
  }
  function measure() {
    const b = holder.getBoundingClientRect(), panel = holder.closest(".project");
    const top = panel.querySelector(".header-box").getBoundingClientRect().bottom - b.top, low = panel.querySelector(".project-text").getBoundingClientRect().top - b.top;
    W = canvas.width = Math.ceil(b.width); H = canvas.height = Math.ceil(b.height);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    image = c.createImageData(W, H); dots = new Uint32Array(image.data.buffer);
    const wide = Math.max(1, Math.floor(W / (SIDE * CELL)));   // whole pictures, in the middle
    left = Math.round((W - wide * SIDE * CELL) / 2); up = Math.round(top);
    cols = wide * SIDE; rows = Math.ceil((H - up) / CELL);
    pad = [W - 5 * KEY - 16, Math.round(low) - 5 * KEY - 16];
    hint.style.top = pad[1] - 34 + "px"; hint.style.right = "10px";
  }
  function again(e) {
    from = e ? e : [cols / 2, SIDE / 2];
    if (!mine) icon = ICONS[Math.floor(Math.random() * ICONS.length)].slice();
    load();
  }
  function where(e) { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
  function key(p) { const x = Math.floor((p[0] - pad[0]) / KEY), y = Math.floor((p[1] - pad[1]) / KEY); return x >= 0 && y >= 0 && x < 5 && y < 5 ? y * 5 + x : -1; }
  function ink(k) { if (icon[k] !== pen) { icon[k] = pen; mine = true; hint.textContent = "your icon"; if (reduce) paint(1e9); } }
  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", (e) => { const k = key(where(e)); if (k >= 0) { pen = !icon[k]; ink(k); canvas.setPointerCapture(e.pointerId); e.stopPropagation(); } });
  canvas.addEventListener("pointermove", (e) => { if (pen !== null) { const k = key(where(e)); if (k >= 0) ink(k); } });
  canvas.addEventListener("pointercancel", () => { pen = null; });
  canvas.addEventListener("click", (e) => {
    if (pen !== null) { pen = null; return; }
    const p = where(e); if (key(p) < 0) again([(p[0] - left) / CELL, (p[1] - up) / CELL]);
  });
  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (t - last < 40) return;
    last = t; paint(t);
    if (now && t - since > 9000 && pen === null) { since = t; again(); }   // another one now and then
  }
  measure(); again();
  if (!reduce) raf = requestAnimationFrame(frame);
  return {
    again: () => again(),
    windowResized() { measure(); old = now = null; load(); },
    remove() { gone = true; cancelAnimationFrame(raf); canvas.remove(); says.remove(); hint.remove(); }
  };
}
