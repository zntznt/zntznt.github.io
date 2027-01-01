// Hinterland's window: a small land that lives from 1700 to 1912, one square per 3px.
// rain carves it (stream power erosion), towns settle where water and flat ground meet,
// roads take the cheapest way to the capital, and money walks along them. how much the
// capital takes and gives back is drawn anew for every land, so the gap can go either way.
import { INK, clamp } from "./amber.js";

const PX = 3, FROM = 1700, TO = 1912, YEARS = 3.5;   // years a second
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function heap() {   // smallest first
  const k = [], v = [];
  return {
    get size() { return k.length; },
    push(key, val) {
      let i = k.length;
      while (i) { const up = (i - 1) >> 1; if (k[up] <= key) break; k[i] = k[up]; v[i] = v[up]; i = up; }
      k[i] = key; v[i] = val;
    },
    pop() {
      const out = v[0], key = k.pop(), val = v.pop(), n = k.length;
      if (n) {
        let i = 0;
        for (let c = 1; c < n; c = 2 * i + 1) { if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= key) break; k[i] = k[c]; v[i] = v[c]; i = c; }
        k[i] = key; v[i] = val;
      }
      return out;
    }
  };
}

export function land(W, H, view, random = Math.random) {   // view: the rows nothing covers
  const N = W * H, h = new Float32Array(N), rec = new Int32Array(N), area = new Float32Array(N), order = new Int32Array(N);
  const salt = Math.floor(random() * 1e9), turn = random() * Math.PI * 2;
  const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + salt | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y) => {
    const a = Math.floor(x), b = Math.floor(y), s = (t) => t * t * (3 - 2 * t), u = s(x - a), v = s(y - b);
    return (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v) + (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v;
  };
  const near = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  const around = (c, f) => { const x = c % W, y = c / W | 0; for (const [a, b, d] of near) { const p = x + a, q = y + b; if (p >= 0 && q >= 0 && p < W && q < H) f(q * W + p, d); } };
  const mid = (view[0] + view[1]) / 2, half = Math.min(W, view[1] - view[0]) / 2;
  for (let c = 0; c < N; c++) {
    const x = c % W, y = c / W | 0;
    let f = 0, r = 0, amp = 0.5;
    for (let s = 1 / 46, o = 0; o < 5; o++, s *= 2.03, amp /= 2) { f += amp * noise(x * s, y * s + o * 57); r += amp * (1 - Math.abs(2 * noise(x * s * 0.8 + 311, y * s * 0.8 + o * 91) - 1)); }
    const inland = ((x - W / 2) * Math.cos(turn) + (y - mid) * Math.sin(turn)) / half;
    h[c] = 0.42 * inland + 1.5 * f + 0.75 * clamp(inland + 0.45, 0, 1.2) * r * r;
  }
  // the sea takes a third of what shows
  const seen = Array.from(h.subarray(view[0] * W, view[1] * W)).sort((a, b) => a - b), sea = seen[Math.floor(seen.length * (0.26 + random() * 0.16))];
  for (let c = 0; c < N; c++) h[c] -= sea;
  const wet = Uint8Array.from(h, (v) => v <= 0 ? 1 : 0);

  function rain(k) {   // fill the hollows from the sea up, gather the water, cut the valleys
    const q = heap(), done = new Uint8Array(N); let n = 0;
    for (let c = 0; c < N; c++) { const x = c % W, y = c / W | 0; if (wet[c] || !x || !y || x === W - 1 || y === H - 1) { done[c] = 1; rec[c] = c; q.push(h[c], c); } }
    while (q.size) { const c = q.pop(); order[n++] = c; around(c, (o) => { if (!done[o]) { done[o] = 1; rec[o] = c; if (h[o] <= h[c]) h[o] = h[c] + 1e-5; q.push(h[o], o); } }); }
    area.fill(1);
    for (let i = N - 1; i >= 0; i--) { const c = order[i]; if (rec[c] !== c && !wet[c]) area[rec[c]] += area[c]; }
    if (k) for (let i = 0; i < N; i++) { const c = order[i]; if (rec[c] !== c && !wet[c]) { const f = k * Math.sqrt(area[c]); h[c] = (h[c] + f * h[rec[c]]) / (1 + f); } }
  }
  return { W, H, N, h, wet, area, rec, around, rain, hash, view, random };
}

// depths, as on an old sea chart: 3 x 5 numbers
const DIGITS = ["111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001",
  "111100111001111", "111100111101111", "111001001001001", "111101111101111", "111101111001111"];
function soundings(L, far, out) {
  const { W, H, h, wet, hash } = L;
  for (let b = 0; b < H; b += 11) for (let a = 0; a < W; a += 15) {
    const x = a + Math.floor(hash(a, b + 7919) * 6), y = b + Math.floor(hash(a + 7919, b) * 5), m = (y + 2) * W + x + 3;
    if (y + 5 >= H || x + 8 >= W) continue;
    const text = String(Math.max(1, Math.round(-h[m] * 90))).slice(0, 2), wide = text.length * 4 - 1;
    let clear = true;
    for (let v = -1; v < 6 && clear; v++) for (let u = -1; u <= wide; u++) { const c = (y + v) * W + x + u; if (!wet[c] || far[c] < 4) { clear = false; break; } }
    if (!clear) continue;
    for (let v = -1; v < 6; v++) for (let u = -1; u <= wide; u++) out[(y + v) * W + x + u] = 0;
    Array.from(text, (n, k) => { for (let i = 0; i < 15; i++) if (DIGITS[n][i] === "1") out[(y + Math.floor(i / 3)) * W + x + k * 4 + i % 3] = 78; });
  }
}

function draw(L, out) {   // relief lit from the north-west, in dots
  const { W, H, N, h, wet, area, around } = L, far = new Uint8Array(N).fill(99);
  let edge = [];
  for (let c = 0; c < N; c++) if (!wet[c]) { let shore = false; around(c, (o) => { if (wet[o]) shore = true; }); if (shore) { edge.push(c); far[c] = 0; } }
  for (let d = 1; d < 98 && edge.length; d++) { const next = []; for (const c of edge) around(c, (o, s) => { if (s === 1 && wet[o] && far[o] === 99) { far[o] = d; next.push(o); } }); edge = next; }
  for (let c = 0; c < N; c++) {
    const x = c % W, y = c / W | 0, dot = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
    if (wet[c]) { const d = far[c]; out[c] = d === 3 ? 62 : d === 7 && x % 3 ? 40 : d > 11 && d % 9 === 3 && (x + y) % 4 < 2 ? 30 : (x + 2 * y) % 8 === 0 && y % 2 ? 22 : 0; continue; }
    if (far[c] === 0) { out[c] = 128; continue; }
    const w = h[c - (x ? 1 : 0)], e = h[c + (x < W - 1 ? 1 : 0)], n = h[c - (y ? W : 0)], s = h[c + (y < H - 1 ? W : 0)];
    const lit = 0.17 + 0.16 * clamp(h[c], 0, 1.4) + 5.2 * ((e - w) + (s - n)) / 2;
    const v = clamp(lit, 0.04, 0.98) * 3, step = Math.floor(v) + (v % 1 > dot ? 1 : 0);
    out[c] = [10, 34, 66, 104][Math.min(3, step)];
    if (area[c] > 90) out[c] = Math.min(112, 74 + Math.log2(area[c] / 90) * 9);   // rivers stay dimmer than roads
  }
  soundings(L, far, out);
}

export function realm(L) {   // the people
  const { W, H, N, h, wet, area, around, view, random } = L;
  const towns = [], next = new Int32Array(N).fill(-1);   // next: along the road, toward the capital
  const steep = (c) => { let m = 0; around(c, (o) => { m = Math.max(m, Math.abs(h[o] - h[c])); }); return m; };
  const worth = new Float32Array(N);
  for (let c = 0; c < N; c++) {
    const x = c % W, y = c / W | 0;
    if (wet[c] || x < 6 || x > W - 7 || y < view[0] + 5 || y > view[1] - 6) { worth[c] = -1; continue; }
    let coast = 0, water = 0; around(c, (o) => { if (wet[o]) coast = 1; water = Math.max(water, area[o]); });
    worth[c] = Math.log2(1 + water) / 9 + coast * 0.35 - steep(c) * 9 - h[c] * 0.35 + random() * 0.12;
  }
  // everybody lives on the biggest piece of land: there are no ships
  const piece = new Int32Array(N); let main = 0, most = 0;
  for (let c = 0, id = 0; c < N; c++) if (!wet[c] && !piece[c]) {
    const todo = [c]; let n = 0; piece[c] = ++id;
    while (todo.length) { const o = todo.pop(); if (worth[o] > -1) n++; around(o, (b) => { if (!wet[b] && !piece[b]) { piece[b] = id; todo.push(b); } }); }
    if (n > most) { most = n; main = id; }
  }
  for (let c = 0; c < N; c++) if (piece[c] !== main) worth[c] = -1;
  function road(from) {   // cheapest way to any road or town there is
    const cost = new Float32Array(N).fill(Infinity), back = new Int32Array(N).fill(-1), q = heap();
    cost[from] = 0; q.push(0, from);
    while (q.size) {
      const c = q.pop();
      if (c !== from && (next[c] >= 0 || c === towns[0].at)) { for (let b = c; b !== from; b = back[b]) next[back[b]] = b; return true; }
      around(c, (o, d) => { if (wet[o]) return; const t = cost[c] + d * (1 + 90 * Math.abs(h[o] - h[c])) + (area[o] > 90 ? 3 : 0); if (t < cost[o]) { cost[o] = t; back[o] = c; q.push(t, o); } });
    }
    return false;
  }
  function found(at) {
    if (towns.length && !(next[at] >= 0) && !road(at)) return null;
    const way = [at]; while (next[way[way.length - 1]] >= 0) way.push(next[way[way.length - 1]]);
    const x = at % W, y = at / W | 0, plots = [];
    for (let b = -10; b <= 10; b++) for (let a = -10; a <= 10; a++) {
      const p = x + a, q = y + b, c = q * W + p;
      if (p < 0 || q < 0 || p >= W || q >= H || wet[c] || (p * 2 + q) % 5 === 0) continue;
      plots.push([Math.hypot(a, b) + random() * 2.4 + steep(c) * 60 - (next[c] >= 0 ? 1.5 : 0), c]);
    }
    const t = { at, way, plots: plots.sort((a, b) => a[0] - b[0]).map((p) => p[1]), folk: 1, coin: 1, craft: 1, soil: 0.7 + clamp(0.5 - h[at] * 0.4, 0, 0.5) + random() * 0.2, ore: h[at] > 0.35 ? 30 + random() * 60 : 0 };
    towns.push(t); return t;
  }
  function settle() {   // the best ground left, not on top of anybody
    let best = -1, top = -0.5;
    for (let c = 0; c < N; c++) if (worth[c] > top) {
      const x = c % W, y = c / W | 0;
      if (towns.every((t) => Math.hypot(t.at % W - x, (t.at / W | 0) - y) > 24)) { best = c; top = worth[c]; }
    }
    return best >= 0 ? found(best) : null;
  }
  // toll: what the capital takes. share: what it gives back. chase: whether that goes to
  // everybody (0) or to whoever is doing well (2). learn and move belong to the land.
  let toll, share, chase;
  const learn = random() * 0.02, move = 0.004 + random() * 0.026;
  function rules() { toll = 0.08 + random() * 0.42; share = random(); chase = random() * 2; }
  function year() {
    let pot = 0, folk = 0, coin = 0;
    for (const t of towns) {
      const dug = Math.min(t.ore, 1.4), made = t.soil * t.craft * Math.pow(t.folk, 0.8) + dug; t.ore -= dug;
      const paid = t === towns[0] ? 0 : made * toll;
      t.coin += made - paid - 0.12 * t.coin; pot += paid; folk += t.folk;
    }
    towns[0].coin += pot * (1 - share);
    const pull = towns.map((t) => t.folk * Math.pow(t.coin / t.folk, chase)), all = pull.reduce((a, v) => a + v, 0);
    towns.forEach((t, i) => { t.coin += pot * share * pull[i] / all; coin += t.coin; });
    for (const t of towns) {
      const luck = t.coin / t.folk / (coin / folk) - 1;   // against the average head
      t.craft = Math.max(0.5, t.craft * (1 + learn * clamp(luck, -1, 1)));   // skill grows where the money is
      t.folk = Math.max(0.6, t.folk * (1.011 + clamp(move * luck, -0.03, 0.03)));   // and people follow it
    }
  }
  function gap() {   // gini, by head
    const s = towns.map((t) => [t.coin / t.folk, t.folk]).sort((a, b) => a[0] - b[0]), F = s.reduce((a, t) => a + t[1], 0), C = s.reduce((a, t) => a + t[0] * t[1], 0);
    let g = 0, run = 0; for (const [r, f] of s) { g += f / F * (2 * run + r * f) / C; run += r * f; }
    return 1 - g;
  }
  rules();
  return { towns, next, found, settle, year, gap, rules, get flow() { return [toll, share]; } };
}

export default function (holder, reduce) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d"), says = document.createElement("p");
  let pressed = false;
  says.className = "project-says"; holder.append(canvas, says);
  let L, R, W, H, base, image, dots, carts, tick, date, start, was, raf = 0, last = 0;
  const CUTS = 14;
  function begin() {
    const box = holder.getBoundingClientRect(), panel = holder.closest(".project");
    const top = panel.querySelector(".header-box").getBoundingClientRect().bottom, low = panel.querySelector(".project-text").getBoundingClientRect().top;
    W = Math.ceil(box.width / PX); H = Math.ceil(box.height / PX);
    canvas.width = W; canvas.height = H; canvas.style.width = W * PX + "px"; canvas.style.height = H * PX + "px";
    image = c.createImageData(W, H); dots = new Uint32Array(image.data.buffer); base = new Uint8Array(W * H);
    L = land(W, H, [clamp(Math.round((top - box.top) / PX), 0, H - 40), clamp(Math.round((low - box.top) / PX), 40, H)]);
    R = null; carts = []; tick = 0; date = FROM; start = was = null;
    L.rain(0); draw(L, base);
    if (reduce) { for (let i = 0; i < CUTS; i++) L.rain(0.035); settled(); while (date < TO) turn(); paint(); }
  }
  function settled() { L.rain(0); draw(L, base); R = realm(L); R.settle(); }
  function turn() {   // one year
    date++; R.year();
    if ((date - FROM) % 11 === 0 && R.towns.length < Math.max(6, W * H / 5200)) R.settle();
    if ((date - FROM) % 70 === 0) R.rules();   // a new government
    if (start === null && R.towns.length > 4) start = R.gap();
    const g = R.gap(); if ((date - FROM) % 6 === 0) { says.dataset.way = was === null || Math.abs(g - was) < 0.004 ? "steady" : g > was ? "widening" : "closing"; was = g; }
    if (!reduce) R.towns.forEach((t, i) => { if (i && carts.length < 260) { const [toll, share] = R.flow; if (L.random() < toll * 1.6) carts.push([t.way, 0, 1]); if (L.random() < toll * share * 1.6) carts.push([t.way, t.way.length - 1, -1]); } });
  }
  function paint() {
    const lit = new Uint8Array(base);
    if (R) {
      for (let i = 0; i < R.next.length; i++) if (R.next[i] >= 0) lit[i] = 172;
      const rich = R.towns.reduce((a, t) => a + t.coin, 0) / R.towns.reduce((a, t) => a + t.folk, 0);
      for (const t of R.towns) {
        const v = clamp(95 + 95 * t.coin / t.folk / rich, 110, 235), n = Math.min(t.plots.length, Math.round(5 + 6 * t.folk));
        for (let i = 0; i < n; i++) lit[t.plots[i]] = v;
        lit[t.at] = 255;
      }
      for (const k of carts) lit[k[0][Math.round(k[1])]] = 250;
      const end = date >= TO && start !== null ? R.gap() - start : null;
      says.textContent = date + "  " + R.towns.length + (R.towns.length === 1 ? " town " : " towns  ") + (R.towns.length < 5 ? "\u2026" : end === null ? "gap " + (says.dataset.way || "steady") : Math.abs(end) < 0.015 ? "the gap held" : end > 0 ? "the gap widened" : "the gap closed") + (pressed ? "" : "\ntap to found a town");
    } else says.textContent = "rain";
    for (let i = 0; i < lit.length; i++) dots[i] = INK[lit[i]];
    c.putImageData(image, 0, 0);
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < 30) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now; tick++;
    if (!R) { if (tick % 3 === 0) { if (tick / 3 <= CUTS) { L.rain(0.035); draw(L, base); } else settled(); } }
    else {
      const before = Math.floor(clock); clock += dt * YEARS;
      if (date < TO) { for (let y = Math.floor(clock) - before; y > 0; y--) turn(); }
      else if (clock > TO - FROM + YEARS * 12) { again(); return; }   // twelve seconds to look, then another land
      for (const k of carts) k[1] += k[2] * dt * 22;
      carts = carts.filter((k) => k[1] >= 0 && k[1] < k[0].length - 0.5);
    }
    paint();
  }
  let clock = 0;
  function again() { clock = 0; begin(); }
  function press(e) {   // a new town where you point, or on the nearest shore
    if (!R) return; pressed = true;
    const b = canvas.getBoundingClientRect(), x = (e.clientX - b.left) / PX, y = (e.clientY - b.top) / PX;
    let at = -1, best = 26;
    for (let i = 0; i < L.N; i++) if (!L.wet[i]) { const d = Math.hypot(i % W + 0.5 - x, (i / W | 0) + 0.5 - y); if (d < best) { best = d; at = i; } }
    if (at >= 0 && R.towns.length < 40 && R.towns.every((t) => t.at !== at)) { R.found(at); paint(); }
  }
  canvas.addEventListener("click", press);
  begin();
  if (!reduce) raf = requestAnimationFrame(frame);
  return { again, windowResized: again, remove() { cancelAnimationFrame(raf); canvas.remove(); says.remove(); }, get state() { return { date, towns: R ? R.towns.length : 0, says: says.textContent }; } };
}
