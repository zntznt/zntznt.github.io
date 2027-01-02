// Vaultcrawl's window: six notes on squared paper and the small book that walks. tap a note
// and the book goes there, and the walk links the note it left to the one it reached. the
// land is cut anew from the links, by the game's own four plans: notes one after another
// make a road, many round one a town, each to all a maze, and a note nobody linked stands
// on a plain. the book and the creatures are the game's; they move when you do.
import { sharp, INK, clamp } from "./amber.js";

const NAMES = ["model ships", "paint shelf", "clock repair", "tin robot", "lighthouse", "old piano"];
const T = 16, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const SHEET = 0, GROUND = 1, PATH = 2, FLOOR = 3;
const noise = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
const rough = (x, y) => Math.sin(x * 0.9 + y * 0.35) * 0.6 + Math.sin(y * 1.1 - x * 0.4) * 0.5 + (noise(x, y) - 0.5) * 0.7;
const sprites = new Promise((done) => {
  const img = new Image(); img.onerror = () => done(null);
  img.onload = () => { const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); c.canvas.width = img.width; c.canvas.height = img.height; c.drawImage(img, 0, 0); done({ w: img.width, px: c.getImageData(0, 0, img.width, img.height).data }); };
  img.src = new URL("./vaultcrawl.png", import.meta.url);
});

export default function (holder, reduce) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d");
  holder.append(canvas); const letters = sharp(canvas);
  let W, H, cols, rows, free, image, dots, specks, art = null, notes, links, then, kind, was, since, lit, beasts, book, goal, way, step, still, turns, touched, seed = 0, raf = 0, last = 0;
  sprites.then((a) => { art = a; });

  function measure() {
    const b = holder.getBoundingClientRect(), panel = holder.closest(".project"), at = (q) => panel.querySelector(q).getBoundingClientRect(), peek = at(".project-peek");
    W = canvas.width = Math.ceil(b.width); H = canvas.height = Math.ceil(b.height);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    image = c.createImageData(W, H); dots = new Uint32Array(image.data.buffer);
    cols = Math.ceil(W / T); rows = Math.ceil(H / T);
    specks = Uint8Array.from({ length: cols * rows * 64 }, (_, i) => noise(i % (cols * 8), i / (cols * 8) | 0) > 0.94);   // once, not for every frame
    free = { top: at(".header-box").bottom - b.top, low: at(".project-text").top - b.top, px: peek.right - b.left, py: peek.top - b.top };
  }
  function fresh() {
    // six places, as far from each other as they will go, clear of the picture and the edges
    const spots = []; notes = [];
    for (let y = Math.ceil((free.top + 74) / T); y * T < free.low - 34; y++) for (let x = 3; x < cols - 5; x++) if (!((x - 3) * T < free.px && (y + 2) * T > free.py)) spots.push([x, y]);
    const far = ([x, y]) => Math.min(...notes.map((n) => Math.hypot((n.x - x) * 0.8, (n.y - y) * 1.5)));
    NAMES.forEach((name, i) => { const some = Array.from({ length: 70 }, () => spots[Math.random() * spots.length | 0]), best = i ? some.reduce((a, s) => far(s) > far(a) ? s : a) : some[0]; notes.push({ name, x: best[0], y: best[1], seen: false }); });
    links = []; way = []; then = []; goal = null; seed = Math.random() * 99; step = 0; turns = 0; still = performance.now() + 1500;
    const n = notes[0]; n.seen = true; book = { x: n.x + 2, y: n.y, fx: n.x + 2, fy: n.y, row: 1, flip: false, foot: 0, note: 0 };
    kind = new Uint8Array(cols * rows); was = new Uint8Array(cols * rows); since = new Float64Array(cols * rows); lit = new Float32Array(cols * rows);
    cut(); since.fill(-1e6);
    beasts = Array.from({ length: W < 500 ? 3 : 5 }, (_, i) => { let s, k = 0; do s = spots[Math.random() * spots.length | 0]; while (k++ < 60 && notes.some((m) => Math.abs(m.x - s[0]) < 4 && Math.abs(m.y - s[1]) < 3)); return { x: s[0], y: s[1], fx: s[0], fy: s[1], sort: i, at: 0, flip: i % 2 > 0 }; });
  }
  function plans() {   // the linked groups, and which plan each one makes
    const near = notes.map(() => new Set()); for (const [a, b] of links) { near[a].add(b); near[b].add(a); }
    const done = new Set(), out = [];
    notes.forEach((_, i) => {
      if (done.has(i)) return; const all = [i]; done.add(i); for (const a of all) for (const b of near[a]) if (!done.has(b)) { done.add(b); all.push(b); }
      const hub = all.reduce((a, b) => near[b].size > near[a].size ? b : a), ties = links.filter(([a]) => all.includes(a));
      out.push({ all, hub, ties, form: all.length === 1 ? "plain" : ties.length > all.length ? "maze" : near[hub].size > 2 ? "town" : "road" });
    });
    return out;
  }
  function cut() {   // the land, square by square
    const next = new Uint8Array(cols * rows), put = (x, y, k) => { if (x >= 0 && y >= 0 && x < cols && y < rows) { const i = y * cols + x; if (k > next[i]) next[i] = k; } }, groups = plans();
    const seg = (x, y, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), bend = Math.sin(t * Math.PI) * Math.sin(a.x + b.y) * 2.2, l = Math.hypot(dx, dy) || 1; return Math.hypot(x - a.x - dx * t + dy / l * bend, y - a.y - dy * t - dx / l * bend); };
    for (const g of groups) {
      const hub = notes[g.hub], R = g.form === "town" ? Math.max(...g.all.map((i) => Math.hypot(notes[i].x - hub.x, (notes[i].y - hub.y) * 1.3))) * 0.8 + 2 : 0;
      for (const i of g.all) notes[i].form = g.form, notes[i].hub = i === g.hub;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const r = rough(x, y);
        if (g.form === "town" && Math.hypot(x - hub.x, (y - hub.y) * 1.3) + r < R) put(x, y, GROUND);
        for (const i of g.all) {
          const dx = Math.abs(x - notes[i].x), dy = Math.abs(y - notes[i].y), d = Math.hypot(dx, dy * 1.2);
          if (g.form === "maze") { if (dx < 4 && dy < 3) put(x, y, FLOOR); }
          else { if (d + r * 0.7 < (g.form === "plain" ? links.length ? 5 : 99 : 3.6)) put(x, y, GROUND); if (d < (g.form === "town" && i === g.hub ? 3.3 : 2.1)) put(x, y, FLOOR); }
        }
        if (g.form !== "maze") for (const [a, b] of g.ties) { const d = seg(x, y, notes[a], notes[b]); if (d + r * 0.6 < 2.1) put(x, y, GROUND); if (d < 0.62) put(x, y, PATH); }
      }
      if (g.form === "maze") for (const [a, b] of g.ties) {   // halls, one corner each
        const p = notes[a], q = notes[b], [u, v] = (a + b) % 2 ? [q.x, p.y] : [p.x, q.y];
        for (let x = Math.min(p.x, q.x); x <= Math.max(p.x, q.x); x++) { put(x, v, PATH); put(x, v + 1, PATH); }
        for (let y = Math.min(p.y, q.y); y <= Math.max(p.y, q.y); y++) { put(u, y, PATH); put(u + 1, y, PATH); }
      }
    }
    const now = performance.now();   // it spreads from the book, a square at a time
    for (let i = 0; i < next.length; i++) if (next[i] !== kind[i]) { was[i] = kind[i]; kind[i] = next[i]; since[i] = reduce ? -1e6 : now + Math.hypot(i % cols - book.x, (i / cols | 0) - book.y) * 34 + noise(i, 1) * 90; }
  }
  function route(tx, ty) {   // the shortest way, and rather over land than over the sheet
    const cost = new Float32Array(cols * rows).fill(1e9), from = new Int32Array(cols * rows).fill(-1), start = book.y * cols + book.x, lanes = [[start]]; cost[start] = 0;
    for (let d = 0; d < lanes.length; d++) for (const i of lanes[d] || []) {
      if (cost[i] < d) continue; const x = i % cols, y = i / cols | 0;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const u = x + a, v = y + b, j = v * cols + u; if (u < 1 || v < 1 || u >= cols - 1 || v >= rows - 1 || v * T < free.top + 24 || (v + 1) * T > free.low + 8) continue;
        const e = d + (kind[j] === SHEET ? 4 : kind[j] === GROUND ? 2 : 1); if (e < cost[j]) { cost[j] = e; from[j] = i; (lanes[e] ||= []).push(j); }
      }
    }
    const out = []; for (let i = ty * cols + tx; i !== start && i >= 0; i = from[i]) out.unshift([i % cols, i / cols | 0]);
    return out;
  }
  function go(x, y, note) { goal = note; way = route(x, y); if (!way.length) book.moving = true; if (reduce && way.length) { [book.x, book.y] = way.pop(); way = []; book.fx = book.x; book.fy = book.y; arrive(); } }
  function arrive() {
    still = performance.now();
    if (goal === null) return;
    const a = book.note, b = goal; goal = null; notes[b].seen = true; book.note = b; book.row = 1;
    if (a !== b && !links.some((l) => l.includes(a) && l.includes(b))) { links.push([a, b]); cut(); }
    if (then.length) { const n = then.shift(); go(notes[n].x + 2, notes[n].y, n); }
  }
  function others() {   // the creatures take their turn
    for (const o of beasts) {
      o.fx = o.x; o.fy = o.y; o.at = performance.now();
      const shy = Math.hypot(o.x - book.x, o.y - book.y) < 4; if (!shy && noise(turns, o.sort) < 0.55) continue;
      let best = null, top = -1e9;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]]) {
        const x = o.x + a, y = o.y + b; if (x < 2 || x > cols - 3 || y * T < free.top + 50 || (y + 1) * T > free.low) continue;
        const score = (kind[y * cols + x] ? 3 : 0) + Math.min(5, Math.hypot(x - book.x, y - book.y)) * 1.5 - 6 * notes.filter((n) => Math.abs(n.x - x) < 3 && Math.abs(n.y - y) < 3).length
          - 3 * beasts.filter((k) => k !== o && Math.abs(k.x - x) < 3 && Math.abs(k.y - y) < 3).length + Math.random() * 2;
        if (score > top) { top = score; best = [x, y]; }
      }
      if (best) { if (best[0] !== o.x) o.flip = best[0] > o.x; [o.x, o.y] = best; }
    }
  }
  function walk(t) {
    const PACE = 105;
    if (t - step >= PACE) {
      book.fx = book.x; book.fy = book.y;
      if (way.length) {
        const [x, y] = way.shift(); book.row = x !== book.x ? 2 : y > book.y ? 1 : 3; if (x !== book.x) book.flip = x < book.x;
        book.x = x; book.y = y; book.foot ^= 4; step = t; turns++; others(); book.moving = true;
      } else if (book.moving) { book.moving = false; arrive(); }
    }
    if (!reduce && !book.moving && t - still > (touched ? 9000 : 1400)) {   // nobody there: it goes on by itself
      if (links.length > 9) { touched = false; return fresh(); }
      const ready = notes.map((_, i) => i).filter((i) => i !== book.note && !links.some((l) => l.includes(i) && l.includes(book.note)));
      if (!ready.length) return fresh(); ready.sort((a, b) => notes[a].seen - notes[b].seen || Math.random() - 0.5);
      go(notes[ready[0]].x + 2, notes[ready[0]].y, ready[0]);
    }
    return clamp((t - step) / PACE, 0, 1);
  }
  function put(sx, sy, w, h, x, y, flip, glow) {   // one of the game's own drawings, in amber
    if (!art) return; x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < h; j++) { const v = y + j; if (v < 0 || v >= H) continue; for (let i = 0; i < w; i++) {
      const u = x + i; if (u < 0 || u >= W) continue; const k = ((sy + j) * art.w + sx + (flip ? w - 1 - i : i)) * 4; if (art.px[k + 3] < 128) continue;
      dots[v * W + u] = INK[Math.min(255, art.px[k] * glow + 4 | 0)];
    } }
  }
  function box(x, y, w, h, ink) { x = Math.round(x); y = Math.round(y); for (let v = Math.max(0, y); v < Math.min(H, y + h); v++) dots.fill(INK[ink], v * W + clamp(x, 0, W), v * W + clamp(x + w, 0, W)); }
  function paint(t) {
    const k = walk(t) ?? 1, bx = book.fx + (book.x - book.fx) * k, by = book.fy + (book.y - book.fy) * k;
    const is = (x, y) => { x = clamp(x, 0, cols - 1); y = clamp(y, 0, rows - 1); const i = y * cols + x; return t < since[i] ? was[i] : kind[i]; };
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x, here = is(x, y), up = is(x, y - 1), left = is(x - 1, y), right = is(x + 1, y), down = is(x, y + 1), turn = clamp((t - since[i]) / 260, 0, 1);
      const flap = turn < 1 && t >= since[i] && !was[i] !== !kind[i] ? (kind[i] ? 1 - turn : turn) * 8 : here ? 0 : 8;   // the square of paper, cut out or laid back
      const r = noise(x, y), lamp = Math.hypot(x - bx, y - by), glow = 0.8 + 2.1 * Math.exp(-lamp * lamp / 13) + (here === FLOOR ? 0.1 : 0) * 3;
      for (let b = 0; b < 8; b++) for (let a = 0; a < 8; a++) {
        let v;
        if (flap > 0 && Math.abs(a - 3.5) < flap / 2 && Math.abs(b - 3.5) < flap / 2) {   // squared paper
          v = a === 0 || b === 0 ? 0.4 : 0.64 + (noise(x * 8 + a, y * 8 + b) > 0.985 ? -0.2 : 0);
          if (Math.sin(x * 0.31 + seed) + Math.sin(y * 0.47 - x * 0.12 + seed) > -0.1 && y % 2 && noise((x * 8 + a) / 11 | 0, y) > 0.2 && (x * 8 + a) % 11 < 9 && b === 4 + Math.round(1.6 * Math.sin((x * 8 + a) * 1.05 + noise((x * 8 + a) / 11 | 0, y) * 6))) v = 0.24;   // somebody's handwriting
          if (flap === 8 && (down && b > 6 || right && a > 6 || left && a < 1)) v = 0.98;
        } else {
          const X = x * 8 + a, Y = y * 8 + b; v = 0.1 + r * 0.05;
          if (here === GROUND) {
            if (r > 0.9) { if (b < 4 && Math.abs(a - 3.5) < 1.6 + b) v = b === 3 ? 0.3 : (a + b) % 4 ? 0.5 : 0.85; else if (b > 3 && Math.abs(a - 3.5) < 1) v = 0.4; }   // a mushroom
            else if (r > 0.34) { const q = (a * 5 + (r * 37 | 0)) % 8, tall = 2 + (r * 91 | 0) % 5; if (q < 2 && b >= 7 - tall) v = 0.22 + (7 - b) * 0.06; }   // weeds
            else if (specks[Y * cols * 8 + X]) v = 0.32;
          }
          else if (here === PATH) v = 0.25 + (noise(X >> 1, Y >> 1) > 0.8 ? 0.1 : 0) - (b === 7 || (a === 7 && y % 2) ? 0.08 : 0);
          else if (here === FLOOR) v = (x + y & 1 ? 0.3 : 0.15) + (a === 0 || b === 0 ? -0.05 : 0);
          v *= glow;
          if (!up) v = b === 0 ? 0.3 : b === 1 ? 0.75 : b === 2 ? 0.16 : b === 3 ? 0.45 : b < 6 ? v * 0.3 : v;   // the sheets below, where the hole shows them
          if (!left) v = a === 0 ? 0.5 : a === 1 ? 0.1 : v; if (!right) v = a === 7 ? 0.5 : a === 6 ? 0.1 : v;
        }
        const s = clamp(v, 0, 1) * 7, n = Math.min(7, Math.floor(s) + (s % 1 > (BAYER[(b & 3) * 4 + (a & 3)] + 0.5) / 16 ? 1 : 0)), ink = INK[[0, 24, 52, 84, 118, 152, 186, 214][n]];
        const u = x * T + a * 2, w = y * T + b * 2; if (w + 1 >= H || u >= W) continue;
        const o = w * W + u; dots[o] = dots[o + W] = ink; if (u + 1 < W) dots[o + 1] = dots[o + W + 1] = ink;
      }
    }
    const mid = (n) => [n.x * T + 8, n.y * T + 2], walking = goal !== null ? [[mid(notes[book.note]), [bx * T + 8, by * T + 10]]] : [];
    for (const [[x, y], [u, v], shine = 250] of links.map(([a, b], i) => [mid(notes[a]), mid(notes[b]), i === links.length - 1 ? 250 : 190]).concat(walking)) {   // the thread from note to note
      const l = Math.hypot(u - x, v - y); for (let d = 0; d < l; d += 2) if (d % 14 < 8) { box(x + (u - x) * d / l, y + (v - y) * d / l + 2, 2, 2, 0); box(x + (u - x) * d / l, y + (v - y) * d / l, 2, 2, shine); }
    }
    const all = [];
    notes.forEach((n, i) => all.push([n.y * T + 12, () => {
      const x = n.x * T + 8, y = n.y * T + 10, want = goal === i && t % 400 < 200;
      if (n.form === "town" && !n.hub) for (let j = 0; j < 15; j++) { box(x - 5 - j * 1.5, y - 44 + j, 10 + j * 3, 1, j < 1 ? 0 : j % 4 === 3 ? 120 : 215); if (j === 14) { box(x - 21, y - 29, 42, 31, 0); box(x - 19, y - 29, 38, 29, 90); } }   // a house round it
      box(x - 11, y - 25, 24, 30, 0); box(x - 11, y - 27, 22, 30, want ? 255 : n.seen ? 245 : 185);
      for (let j = 0; j < 5; j++) box(x - 8, y - 22 + j * 5, j === 4 ? 8 : 16, 2, n.seen ? 110 : 80);
    }]));
    for (const o of beasts) { const q = reduce ? 1 : clamp((t - o.at) / 105, 0, 1), x = o.fx + (o.x - o.fx) * q, y = o.fy + (o.y - o.fy) * q; all.push([y * T + 14, () => put((reduce ? 0 : (t / 158 + o.sort * 3 | 0) % 12) * 64, 208 + o.sort * 64, 64, 64, x * T - 24, y * T - 48 - Math.sin(q * Math.PI) * 5, o.flip, 0.95)]); }
    all.push([by * T + 15, () => { const row = book.moving ? book.row : 0, f = book.moving ? book.foot + Math.min(3, k * 4 | 0) : t % 4100 > 3980 ? 1 : 0; put(f * 48, row * 52, 48, 52, bx * T - 16, by * T - 36, book.flip && row === 2, 1.45); }]);
    all.sort((a, b) => a[0] - b[0]).forEach((o) => o[1]());
    c.font = "13px 'Departure Mono', monospace"; c.textBaseline = "middle"; c.textAlign = "center";
    const words = notes.map((n) => { const w = Math.ceil(c.measureText(n.name).width) + 10, x = clamp(n.x * T + 8 - w / 2, 7, W - w - 7), y = n.y * T + 17; box(x, y, w, 17, n.seen ? 210 : 0); if (!n.seen) { box(x, y, w, 1, 130); box(x, y + 16, w, 1, 130); } return [n.name, x + w / 2, y + 9, n.seen ? 0 : 200]; });
    const forms = [...new Set(plans().map((g) => g.form))].sort((a, b) => "maze town road plain".indexOf(a) - "maze town road plain".indexOf(b));
    const says = !links.length ? "tap a note to link it" : links.length + (links.length > 1 ? " links: " : " link: ") + forms.map((f) => "a " + f).join(", "), w = Math.ceil(c.measureText(says).width) + 14;
    box(W - w - 10, free.top + 6, w, 19, 0); words.push([says, W - 10 - w / 2, free.top + 16, 200]);
    c.putImageData(image, 0, 0); const d = letters(W, H); d.font = c.font; d.textBaseline = "middle"; d.textAlign = "center";
    for (const [s, x, y, ink] of words) { const n = INK[ink]; d.fillStyle = "rgb(" + (n & 255) + "," + (n >> 8 & 255) + "," + (n >> 16 & 255) + ")"; d.fillText(s, x, y); }
  }
  canvas.addEventListener("click", (e) => {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; touched = true; still = performance.now();
    let i = -1, near = 46; notes.forEach((n, k) => { const d = Math.hypot((n.x * T + 8 - x) * 0.8, n.y * T + 6 - y); if (d < near) { near = d; i = k; } });
    if (i >= 0 && goal !== null) { if (i !== (then.length ? then[then.length - 1] : goal)) then.push(i); return; }   // one after another
    then = []; if (i >= 0) go(notes[i].x + 2, notes[i].y, i); else go(clamp(x / T | 0, 1, cols - 2), clamp(y / T | 0, 1, rows - 2), null);
  });
  function frame(t) { raf = requestAnimationFrame(frame); if (t - last < (reduce ? 200 : 32)) return; last = t; paint(performance.now()); }
  measure(); fresh(); paint(performance.now()); raf = requestAnimationFrame(frame);
  return {
    again() { touched = true; fresh(); },
    windowResized() { measure(); fresh(); },
    remove() { cancelAnimationFrame(raf); letters.remove(); canvas.remove(); }
  };
}
