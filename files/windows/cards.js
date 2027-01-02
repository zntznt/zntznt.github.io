// the cards on the home page: each is a few seconds of the window it opens, and says one true
// thing about the project. drawn from the time alone. white is only for what happens right now.
import { W, H, aim, GREEN, AMBER, BAYER, hash, mod, dot, box, frame, line, ceilish, disc, ring, haze, art, say } from "./kit.js";
const { floor, sin, cos, abs, min, max, hypot, round, sign, PI } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const over = (x, y, v) => v > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
const tone = (x, y, v) => { const g = clamp(v) * 3; dot(x, y, min(3, floor(g) + (over(x, y, g % 1) ? 1 : 0))); };   // 0 to 1 over four shades
const wide = (s) => String(s).length * 4 - 1;
const plate = (s, x, y, c = 3, back = 0) => { x = round(x); y = round(y); box(x - 1, y - 1, wide(s) + 6, 11, 0); box(x, y, wide(s) + 4, 9, c); if (back !== c) { box(x + 1, y + 1, wide(s) + 2, 7, back); say(s, x + 2, y + 2, c); } else say(s, x + 2, y + 2, 0); };   // words in a frame, or filled
const strip = (s, won) => { box(0, H - 11, W, 11, won ? 4 : 0); if (!won) frame(0, H - 11, W, 11, 2); say(s, won ? round((W - wide(s)) / 2) : 3, H - 8, won ? 0 : 3); };   // the line of words at the foot
const pointer = (x, y, down) => art("000....../0440...../04440..../044440.../0444440../04444440./04444000./0404440../000.0440./.....000.", x - 1, y - 1 + (down ? 1 : 0));
const soft = (x, y) => { const a = floor(x), b = floor(y), u = ease(x - a), v = ease(y - b); return (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v) + (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v; };
const kept = new Map(), once = (key, make) => { key += "/" + W; if (!kept.has(key)) { if (kept.size > 60) kept.clear(); kept.set(key, make()); } return kept.get(key); };   // worked out once for a size

const PICS = ["3..........3/33........33/323......323/333333333333/333333333333/330033330033/330033330033/333333333333/233330033332/.2333003332./..22333322../...222222...",
  "...222222.../..33333333../.3333333333./333333333333/330003300033/330003300033/333330033333/.3333003333./..33333333../..3.3333.3../..3.3..3.3../...333333...",
  "............/....3333..../..33333333../.3322222233./332200002233/322003300223/322003300223/332200002233/.3322222233./..33333333../....3333..../............"];
const GLYPH = ["..1../.111./11111/..1../..1..", ".1.1./11111/11111/.111./..1..", "..1../.111./11111/.111./..1.."];
const ICON = ["1..1..1/11.1.11/1111111/1111111/.11111./.......", "..111../.11111./1111111/.11111./...1.../..111..", "..111../..1.1../...1.../1..1..1/11.1.11/.11111.", "...1.../...1.../..111../.11111./.11111./..111..", "1.1.1.1/1111111/.11111./.11.11./.11.11./1111111", ".11111./1..1..1/1..1..1/1111111/.11111./.1.1.1.", "...1.../..111../1111111/.11111./.11111./.1...1."];
const PATTERN = [(x, y) => hypot(x, y) % 4 < 2, (x, y) => mod(x + y, 5) < 2, (x, y) => max(abs(x), abs(y)) % 4 < 2, (x, y) => mod(x - y, 5) < 2, (x, y) => (floor(x / 2) + floor(y / 2)) & 1, (x, y) => mod(x + abs(mod(y, 8) - 4), 5) < 2];
const SEG = ["1110111", "0010010", "1011101", "1011011", "0111010", "1101011", "1101111", "1010010", "1111111", "1111011"];

const PLAY = {
  // a land is made, and its people decide where the towns and the roads go
  hinter(t) {
    const SPAN = 14, n = floor(t / SPAN), u = t % SPAN, { map, deep, towns } = once("land" + n, () => {
      const s = n * 17 + 3, h = (x, y) => 0.6 * soft(x / 17 + s, y / 17) + 0.28 * soft(x / 8 + s, y / 8 + 9) + 0.14 * soft(x / 4, y / 4 + s) + 0.3 - 0.52 * (x / W * 0.75 + y / H * 0.45), SEA = 0.38, map = new Float32Array(W * H), deep = [], towns = [];
      for (let i = 0; i < W * H; i++) { const x = i % W, y = i / W | 0, v = h(x, y); map[i] = v < SEA ? -1 : h(x - 1, y) < SEA || h(x + 1, y) < SEA || h(x, y - 1) < SEA || h(x, y + 1) < SEA ? 2 : clamp(0.34 + (v - h(x + 1.5, y + 1.5)) * 7, 0.08, 0.8) * 0.56; }
      for (let y = 3; y < H - 5; y++) for (let x = 2; x < W - 8; x++) { let all = deep.every((q) => abs(q[0] - x) > 12 || abs(q[1] - y) > 8); for (let b = -2; b < 7 && all; b++) for (let a = -2; a < 9; a++) if (y + b < H && map[(y + b) * W + x + a] !== -1) all = false; if (all) deep.push([x, y, min(99, floor(9 + (SEA - h(x + 3, y + 2)) * 260))]); }
      const shore = (x, y) => { let d = 99; for (let b = -8; b <= 8; b += 2) for (let a = -8; a <= 8; a += 2) if (map[(y + b) * W + x + a] === -1) d = min(d, hypot(a, b)); return d; };
      for (let i = 0; i < 900 && towns.length < 5; i++) { const x = floor(8 + hash(i, s) * (W - 18)), y = floor(13 + hash(s, i) * (H - 22)), d = shore(x, y); if (map[y * W + x] > 0 && map[(y + 4) * W + x + 4] > 0 && map[(y + 4) * W + x - 4] > 0 && (towns.length || d < 8 || i > 500) && towns.every((q) => hypot(q[0] - x, q[1] - y) > 14)) towns.push([x, y]); }
      return { map, deep, towns };
    });
    const edge = u / 0.9 * (W + H), GAP = 1.7, done = u > 1 + towns.length * GAP;
    for (let i = 0; i < W * H; i++) { const x = i % W, y = i / W | 0, v = map[i], q = edge - x - y; if (q < 0) continue; if (q < 3) dot(x, y, 4); else if (v === 2) dot(x, y, 3); else if (v >= 0) tone(x, y, v); else if (y % 4 === 1 && (x + floor(t * 2) + (y >> 2) * 3) % 9 < 2) dot(x, y, 1); }
    for (const [x, y, m] of deep) if (edge > x + y + 9) { box(x - 1, y - 1, wide(m) + 2, 7, 0); say(m, x, y, 2); }
    const near = (i) => towns.slice(0, i).reduce((a, b) => hypot(a[0] - towns[i][0], a[1] - towns[i][1]) <= hypot(b[0] - towns[i][0], b[1] - towns[i][1]) ? a : b);
    towns.forEach(([x, y], i) => { const age = u - 1 - i * GAP; if (age > 0 && i) { const f = near(i), q = clamp(age / 0.9); line(f[0], f[1], f[0] + (x - f[0]) * q, f[1] + (y - f[1]) * q, q < 1 || done && floor(t * 4) % 2 ? 4 : 3, 2); } });
    towns.forEach(([x, y], i) => { const age = u - 1 - i * GAP - (i ? 0.9 : 0); if (age < 0) return; const big = min(6 - i % 3, 1 + floor(age * 1.1)); for (let k = 0; k < big; k++) { const a = x + [0, 4, -4, 0, 4, -4][k] - 1, b = y + [0, 1, 1, -4, -3, 4][k] - 1, c = age * 1.1 - k < 0.5 && k < 6 - i % 3 ? 4 : 3; box(a - 1, b - 1, 5, 5, 0); box(a, b, 3, 3, c); dot(a, b, 0); dot(a + 2, b, 0); dot(a + 1, b + 2, 0); } });
    if (u > 1) { const y = 1650 + n % 9 * 7 + floor(min(u - 1, towns.length * GAP) * 21); plate(y, 2, 2, done ? 4 : 3, done ? 4 : 0); }
  },
  // the links decide the land: one after another is a road, many round one a town, each to all a maze.
  // turn-based: nothing moves unless the book does
  vaultcrawl(t) {
    const T = 6, big = W > 60, foot = big ? 11 : 0, F = H - foot, cols = floor(W / T), rows = floor(F / T), LAPS = [11, 13, 17], all3 = t % 41, kind = all3 < 11 ? 0 : all3 < 24 ? 1 : 2, u = all3 - [0, 11, 24][kind], n = floor(t / 41) * 3 + kind, { notes, way, beasts, path, grown, PACE } = once("vault" + n, () => {
      const flip = n % 2, notes = [[0.16, 0.22], [0.82, 0.3], [0.76, 0.96], [0.14, 0.9], [0.48, 0.6]].map(([a, b]) => [floor((flip ? 1 - a : a) * cols), min(rows - 1, max(2, floor(b * rows)))]), order = [[0, 1, 2, 3, 4], [4, 0, 4, 1, 4, 2, 4, 3], [0, 1, 2, 3, 4, 0, 2, 4, 1, 3, 0]][kind], STOP = [0.45, 0.25, 0.2][kind];
      const steps = []; let [x, y] = notes[order[0]]; order.slice(1).forEach((to, i) => { const [a, b] = notes[to]; while (x !== a || y !== b) { if (x !== a && (i % 2 === 0 || y === b)) x += sign(a - x); else y += sign(b - y); steps.push([x, y, x === a && y === b ? to : -1]); } });
      const PACE = (LAPS[kind] - 3.4 - STOP * order.length) / steps.length, way = [[...notes[order[0]], 0, order[0]]]; let at = 0.6; for (const [a, b, to] of steps) { way.push([a, b, at, to]); at += PACE + (to < 0 ? 0 : STOP); }
      const path = new Set(way.map(([a, b]) => a + "," + b)), grown = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) if (!path.has(i + "," + j) && !notes.some(([a, b]) => a === i && b - j > 0 && b - j < 3) && kind && (kind === 2 || hash(i, j + n) > 0.42)) grown.push([i, j, hypot(i - notes[4][0], j - notes[4][1])]);
      const walks = [], beasts = [0, 1].map((k) => { let a = floor(cols * (k ? 0.12 : 0.5)), b = floor(rows * (k ? 0.6 : 0.32)); const at = []; way.forEach(([p, q], s) => { let best = [a, b], top = -9; for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = a + i, w = b + j; if (v < 1 || w < 2 || v > cols - 2 || w > rows - 1) continue; const mate = walks[0]?.[s], score = (mate && abs(mate[0] - v) + abs(mate[1] - w) < 3 ? -9 : 0) + min(3, hypot(v - p, w - q)) * 2 + hash(s * 5 + i, k * 9 + j) * 1.6 - notes.filter((m) => abs(m[0] - v) < 2 && abs(m[1] - w) < 2).length * 3; if (score > top) { top = score; best = [v, w]; } } at.push([a, b] = best); }); walks.push(at); return at; });
      return { notes, way, beasts, path, grown, PACE };
    });
    let s = 0; while (s < way.length - 1 && u >= way[s + 1][2]) s++; const go = s ? clamp((u - way[s][2]) / PACE) : 1, was = way[max(0, s - 1)], x = (was[0] + (way[s][0] - was[0]) * go) * T, y = (was[1] + (way[s][1] - was[1]) * go) * T, moving = go < 1, past = s === way.length - 1 ? u - way[s][2] - 0.4 : -1;
    haze(0, 0, W, F, (a, b) => (1.05 - hypot(a - x - 3, b - y - 2) / 27) * 0.6, 1);
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const v = hash(i + n * 7, j), a = i * T, b = j * T + 5, lit = hypot(a - x, b - y) < 21 ? 2 : 1; if (b > F) continue; if (v > 0.87) { box(a + 1, b - 3, 4, 1, lit + 1); box(a + 2, b - 4, 2, 1, lit + 1); box(a + 2, b - 2, 2, 2, lit); } else if (v > 0.35) for (const q of [0, 1]) { const h = 2 + floor(hash(i, j + q * 30) * 3); box(a + 1 + q * 3, b + 1 - h, 1, h, lit); } }
    const laid = new Set(way.slice(0, s + 1).map(([a, b]) => a + "," + b)); for (const k of laid) { const [a, b] = k.split(",").map(Number); box(a * T - 1, b * T - 1, T + 2, T + 2, 0); } for (const k of laid) { const [a, b] = k.split(",").map(Number), c = past > 0 && !kind && floor(t * 4) % 2 ? 3 : 2; for (let q = 0; q < T * T; q++) { const i = q % T, j = q / T | 0; if (i && j || (i + j) % 2) dot(a * T + i, b * T + j, (i + j * 2) % 5 ? c : 1); } }
    for (const [i, j, far] of grown) { const age = past - far * 0.09; if (age < 0) continue; const c = age < 0.16 ? 4 : 3, a = i * T, b = j * T; box(a, b, T, T, 0); if (kind === 1) art("..3../.333./33333/30303/33033".replace(/3/g, c), a, b); else { box(a, b, 2, 2, c); if (hash(i, j + n * 9) < 0.5) { box(a, b, T, 2, c); box(a, b + 2, T, 1, 1); } else box(a, b, 2, T, c); } }
    const things = notes.map(([a, b], i) => [b * T + 1, () => { const seen = way.some((w, k) => k <= s && w[3] === i && (k < s || go === 1)), fresh = way[s][3] === i && go === 1 && s && u - way[s][2] < PACE + 0.4; box(a * T - 2, b * T - 11, 10, 11, 0); box(a * T - 1, b * T - 10, 8, 9, fresh ? 4 : seen ? 3 : 2); for (let k = 0; k < 3; k++) box(a * T + 1, b * T - 8 + k * 2, k === 2 ? 2 : 4, 1, 0); }]);
    if (past < 0 || !kind) beasts.forEach((at, k) => { const p = at[max(0, s - 1)], q = at[s], a = (p[0] + (q[0] - p[0]) * go) * T, b = (p[1] + (q[1] - p[1]) * go) * T; things.push([b + 4, () => art(k ? "3.....3/33...33/.33333./.30303./.33333./..2.2.." : "..333../.33333./3303033/.33333./..232../..2.2..", a - 1, b - 1 - round(3 * sin(go * PI)), floor(a) % 2 > 0)]); });
    things.push([y + 5, () => art(moving && way[s][0] + way[s][1] & 1 ? "000000000/044444330/040440430/044444430/044444430/044444330/000400000/...00...." : "000000000/044444330/040440430/044444430/044444430/044444330/004000400/.0...0...", x - 1, y - 3 - (moving ? 1 : 0), way[s][0] < was[0])]); things.sort((a, b) => a[0] - b[0]).forEach((o) => o[1]());
    const links = way.filter((w, k) => k && k <= s && w[3] >= 0 && (k < s || go === 1)).length, name = ["A ROAD", "A TOWN", "A MAZE"][kind];
    if (big || past > 0) strip(past > 0 ? name : links + (links === 1 ? " LINK" : " LINKS"), past > 0);
  },
  // one number is changed, and the whole economy follows it. the hills are its past
  sim(t) {
    const LAP = 4, n = floor(t / LAP), u = t % LAP, MUL = [2, 4, 1, 3], goal = (k) => 0.14 + 0.19 * MUL[mod(k, 4)], grain = (q) => { const k = floor(q / LAP), v = q - k * LAP, a = goal(k - 1), b = goal(k); return b + (a - b) * Math.exp(-max(0, v - 0.5) * 1.5) + 0.02 * sin(q * 5); }, people = (q) => grain(q - 1.1) * 0.5 + grain(q - 2) * 0.5;
    for (let x = 0; x < W; x++) { const q = t - (W - 1 - x) * 0.11; [[grain, 0.62, 0.3, 1], [people, 0.34, 0.7, 2]].forEach(([f, k, v, c]) => { const y = round(H - H * k * f(q)); haze(x, y, 1, H - y, v, 1); dot(x, y, c); }); }
    const r = W > 60 ? 9 : 7, A = [W * 0.16, H * 0.17], B = [W * 0.5, H * 0.17], C = [W * 0.83, H * 0.17], D = [W * 0.75, H * 0.58], E = [W * 0.25, H * 0.58], mul = MUL[u < 0.5 ? mod(n - 1, 4) : n % 4], press = u > 0.4 && u < 0.75;
    for (const [a, b, f] of [[A, B, 1], [B, C, mul / 2], [C, D, mul / 2], [D, E, 0.8], [E, A, 0.5]]) { const l = hypot(b[0] - a[0], b[1] - a[1]); line(a[0], a[1], b[0], b[1], 1); line(a[0], a[1], b[0], b[1], 2, 2); for (let d = mod(t * 13 * (0.5 + f / 2), 9); d < l; d += 9) { const x = round(a[0] + (b[0] - a[0]) * d / l), y = round(a[1] + (b[1] - a[1]) * d / l); box(x - 1, y - 1, 4, 4, 0); box(x, y, 2, 2, 3); } }
    const wedge = ([x, y], up) => { const z = r - 1; for (let j = 0; j < z * 2; j++) { const w = floor((up ? j : z * 2 - 1 - j) / 2); box(round(x) - w - 1, round(y) - z + j, w * 2 + 3, 1, 0); box(round(x) - w, round(y) - z + j, w * 2 + 1, 1, 3); } };
    const pool = ([x, y], v, hot) => { x = round(x); y = round(y); const s = round(v * 99); disc(x, y, r + 1, 0); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * 0.5) dot(x + i, y + j, j > r - v * 2 * r ? 3 : 1); ring(x, y, r, 3); box(x - floor(wide(s) / 2) - 1, y - 3, wide(s) + 2, 7, 0); say(s, x - floor(wide(s) / 2), y - 2, hot ? 4 : 3); };
    wedge(A, true); pool(B, grain(t), u > 0.6 && u < 2); pool(D, people(t), u > 1.7 && u < 3.1); wedge(E, false);
    const [x, y] = C.map(round), z = r - 1; box(x - z - 1, y - z - 1, z * 2 + 2, z * 2 + 2, 0); box(x - z, y - z, z * 2, z * 2, press ? 4 : 3); box(x - 5, y - 4, 10, 8, 0); say("X" + mul, x - 3, y - 2, u > 0.5 && u < 1.3 ? 4 : 3);
    if (u < 1.1) pointer(x + 2 + 16 * (1 - ease(u / 0.4)) + 16 * ease((u - 0.8) / 0.3), y + 3 + 14 * (1 - ease(u / 0.4)) + 14 * ease((u - 0.8) / 0.3), press);
  },
  // a hand is played card by card. then the same cards, in another style
  draftboard(t) {
    const LAP = 1.7, n = floor(t / LAP), u = t % LAP / LAP, built = n % 5, turn = floor(n / 5), play = turn * 4 + built, cost = (k) => 1 + (k * 3 + floor(hash(k, 5) * 2)) % 5, slotOf = (k) => (k * 2 + 1) % 3, swap = built === 4 ? (u - 0.4) / 0.5 * (W + H) : -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x >> 2) + (y >> 2) & 1 && BAYER[(y & 3) * 4 + (x & 3)] < 7) dot(x, y, 1);
    const g = 2, sw = floor((W - g * 5) / 4), sh = round(sw * 1.35), bw = floor((W - g * 4) / 3), bh = H - sh - g * 3, top = sh + g * 2, left = floor((W - bw * 3 - g * 2) / 2);
    const card = (x, y, w, h, k, now) => {
      x = round(x); y = round(y); w = round(w); h = round(h); const d = swap - x - y, style = (turn + (d > 0 ? 1 : 0)) % 3; now = now || d > 0 && d < 16; const big = w > 14 && h > 26, paper = [3, 0, 3][style], pen = paper ? 0 : 3; box(x + 1, y + 2, w, h, 0); box(x, y, w, h, now ? 4 : 3); box(x + 1, y + 1, w - 2, h - 2, paper); if (style === 2) { frame(x + 1, y + 1, w - 2, h - 2, 0); haze(x + 2, y + (big ? 9 : 2), w - 4, h - (big ? 11 : 4), 0.25, 2); } for (const [a, b] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) dot(x + a, y + b, 0);
      if (big) { box(x + 2, y + 2, w - 4, 7, paper ? 0 : 3); say(cost(k), x + 4, y + 3, paper ? 3 : 0); box(x + 9, y + 5, w - 13, 1, paper ? 2 : 0); const l = h - 23; for (let j = 0; j < 3; j++) if (l > 11) box(x + 4, y + h - 9 + j * 2, w - 8 - j * 3, 1, paper ? 0 : 2); }
      const z = big && w > 17 ? 2 : 1; art(ICON[[0, 3, 5, 1, 6, 2, 4][k % 7]].replace(/1/g, pen), x + (w - 7 * z) / 2 + 0.5, big ? y + 11 + max(0, (h - 23 - 6 * z) / 2) : y + (h - 6) / 2, false, z);
    };
    for (let i = 0; i < 4; i++) { const x = left + i * (sw + g); if (i < built) card(x, g, sw, sh, play - built + i); else { box(x, g, sw, sh, 0); for (let d = 1; d < sw; d += 2) { dot(x + d, g, 2); dot(x + d, g + sh - 1, 2); } for (let d = 1; d < sh; d += 2) { dot(x, g + d, 2); dot(x + sw - 1, g + d, 2); } } }
    // seven cards are in sight at any time, and no two are alike
    for (let k = play; k < play + 3; k++) if (built === 4 || k > play) card(left + slotOf(k) * (bw + g), top, bw, bh, k);
    if (built === 4) { let s = 0; for (let i = 1; i < 5; i++) s += cost(play - i); if (u < 0.5) plate(s + " PTS", W / 2 - wide(s + " PTS") / 2 - 2, sh - 1, 4, floor(t * 4) % 2 ? 4 : 0); return; }
    const x = left + slotOf(play) * (bw + g), e = ease((u - 0.45) / 0.3), lift = round(3 * clamp(u * 7 - 1.2)); if (u > 0.7) card(x, top + (H - top) * (1 - ease((u - 0.7) / 0.25)), bw, bh, play + 3);
    card(x + (left + built * (sw + g) - x) * e, top - lift + (g - top + lift) * e, bw + (sw - bw) * e, bh + (sh - bh) * e, play, u > 0.17 && u < 0.85); if (u < 0.5) pointer(x + bw * 0.55, top + bh * 0.55 - lift + 8 * (1 - ease(u * 6)), u > 0.2);
  },
  // an army is put together from a list, unit by unit, until the points are spent. then it goes
  laser(t) {
    const LAP = 10.8, u = t % LAP, big = W > 60, F = H - 11, BUY = 1.5, LIST = [[big ? "GRAVE DIGGERS" : "DIGGERS", 85], [big ? "WASP BIKES" : "BIKES", 70], [big ? "BRICK TANKS" : "TANKS", 175], ["BIG AUNT", 205]], FIRE = BUY * 4 + 0.7, GO = FIRE + 2.3;
    const MAN = ".3./333/.3./3.3", ART = [MAN, "..33.../.3333../3333333/3.3.3.3/333.333", "...333..../..33333333/.33333..../3333333333/3.0.3.0.33", "..333../.33033./..333../3333333/3.333.3/3.333.3/..3.3../.33.33."], SIZE = [[3, 4, 4, 1, 5], [7, 5, 2, 1, 9], [10, 5, 2, 1, 12], [14, 16, 1, 2, 0]];
    const lane = (i) => floor(F * (big ? [0.33, 0.46, 0.6, 0.98] : [0.24, 0.37, 0.51, 0.98])[i]), horizon = lane(0) - 5;
    haze(0, 0, W, horizon, (x, y) => 0.5 - y / horizon * 0.4, 1); for (let i = 0; i < 14; i++) dot(hash(i, 3) * W, hash(i, 4) * horizon, (i + floor(t * 2)) % 7 ? 2 : 3); if (big) { disc(W * 0.72, horizon * 0.5, 4, 2); disc(W * 0.72 + 2, horizon * 0.5 - 1, 3, 0); }
    for (let x = 0; x < W; x++) { const h = round(5 * max(0, sin(x / 6 + 1) * sin(x / 17 + 2)) + 2 * hash(x >> 1)); box(x, lane(0) - h, 1, h, 1); dot(x, lane(0) - h, 2); } for (let i = 0; i < 4; i++) { const y = lane(i), h = (i < 3 ? lane(i + 1) : F) - y; haze(0, y, W, h, (x, q) => 0.42 - (q - y) / h * 0.34, 1); box(0, y, W, 1, i === 3 ? 2 : 1); for (let k = 0; k < 5; k++) dot(hash(k, i) * W, y + 2 + hash(i, k + 9) * (h - 3), 2); }
    const unit = (i, x, c, flip) => { const [w, h, , z] = SIZE[i], y = lane(i) - h + (i === 3 ? 1 : 0), pic = ART[i], dark = pic.replace(/3/g, "0"); for (const [a, b] of [[-1, 0], [1, 0], [0, -1]]) art(dark, x + a, y + b, flip, z); art(c === 3 ? pic : pic.replace(/3/g, c), x, y, flip, z); };
    for (let i = 0; i < 4; i++) {
      const [w, h, many, , gap] = SIZE[i], count = i && !big ? 1 : many, own = u - i * BUY - 0.35, off = max(0, u - GO - i * 0.12), hot = FIRE + 0.25 + i * 0.35, y = lane(i) - round(h * 0.55), long = (count - 1) * gap + w, home = i === 3 ? floor(W * 0.16) : 3 + i * 2, walk = own < 0.75 || off > 0;
      for (let k = 0; k < count; k++) { const ex = W - 3 - i * 2 - w - k * gap - (i === 3 ? floor(W * 0.06) : 0) + round(W * 0.5 * (1 - ease(u / 0.9))), dead = u - hot - k * 0.07; if (dead < 0) unit(i, ex, 2, true); else if (dead < 0.5) { const q = dead / 0.5; if (q < 0.35) disc(ex + w / 2, lane(i) - h / 2, round((1 + q * 2) * (i === 3 ? 6 : 2)), 4); for (let d = 0; d < 10; d++) dot(ex + w / 2 + cos(d * 2.4) * q * 14 * (0.4 + hash(d, i)), lane(i) - h / 2 - sin(d * 2.4) * q * 9 + q * q * 8, q < 0.5 ? 4 : 3); } }
      if (own > 0) for (let k = 0; k < count; k++) { const x = home + k * gap - round((1 - ease(own / 0.75)) * (long + 8)) + round(off * off * 60), bob = walk && floor(t * 9 + k) % 2 ? 1 : 0; unit(i, x, own < 0.85 && floor(t * 9) % 2 ? 4 : 3, false, bob); }
      if (u > hot - 0.12 && u < hot + 0.1) for (const d of i === 3 ? [0, 1] : [0]) line(home + long + 1, y + d, W - 6 - i * 2 - w, y + d, 4);
    }
    const i = min(3, floor(u / BUY)), sum = LIST.slice(0, i + 1).reduce((a, b) => a + b[1], 0); if (u > GO + 0.6) strip("A NEW LIST", false); else if (u > BUY * 4) strip(big ? "535 PTS, READY" : "535, READY", true); else if (u % BUY < 1) { strip(LIST[i][0].slice(0, ceilish(u % BUY * 30)), false); say(LIST[i][1], W - 3 - wide(LIST[i][1]), H - 8, 4); } else strip(sum + " OF 535", false);
  },
  // somebody draws a tiny icon, and the photo is made of it: every cell, the dark ones too
  icon(t) {
    const S = 6, n = ceilish(W / S), LAP = 4.6, k = floor(t / LAP), u = t % LAP, DRAW = 2.6, z = W > 60 ? 3 : 2, side = z * 5 + 4, X = W - side - 1, Y = H - side - 1, sweep = (u - 0.1) * 26, glyph = (i) => GLYPH[mod(i, 3)], old = glyph(k - 1), fresh = glyph(k), soon = glyph(k + 1);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = sweep - hypot(n - i, n - j) * 1.3, pic = PICS[mod(q > 0 ? k : k - 1, 3)].split("/"), v = pic[min(11, floor((j + 0.5) / n * 12))][min(11, floor((i + 0.5) / n * 12))]; if (v === "0") { if (q > 0 && q < 2.2) dot(i * S + 2, j * S + 2, 4); } else art((q > 0 ? fresh : old).replace(/1/g, q > 0 && q < 2.2 ? 4 : v === "." ? 1 : v), i * S, j * S); }
    box(X - 1, Y - 1, side + 2, side + 2, 0); const q = (u - DRAW) / 1.5, ready = q > 1; frame(X, Y, side, side, ready || u < 0.25 ? 4 : 3); let last = null; for (let i = 0; i < 25; i++) { const a = i % 5, b = i / 5 | 0, was = fresh.split("/")[b][a] === "1", will = soon.split("/")[b][a] === "1", turned = q > 0 && i < q * 25; if (turned) last = [a, b]; if (turned ? will : was) box(X + 2 + a * z, Y + 2 + b * z, z, z, turned ? 4 : 3); else dot(X + 2 + a * z + (z >> 1), Y + 2 + b * z + (z >> 1), 1); }
    if (last && !ready) pointer(X + 2 + last[0] * z + 1, Y + 2 + last[1] * z + 1, true);
  },
  // everybody says what they want, the shelf goes dark, and one game is left
  gameknight(t) {
    const LAP = 7, n = floor(t / LAP), u = t % LAP, foot = 11, rows = 3, h = (H - foot) / rows, { all, pick } = once("shelf" + n, () => { const all = []; for (let r = 0; r < rows; r++) for (let x = 1, i = 0; x < W - 3; i++) { const w = min(W - 1 - x, 4 + floor(hash(i, r + n * 3) * 4)); all.push([x, r, w, floor((h - 3) * (0.66 + 0.22 * hash(r + n, i))), i]); x += w + 1; } return { all, pick: floor(all.length * (0.15 + 0.7 * hash(n, 7))) }; });
    haze(0, 0, W, H, 0.2, 1); const won = u > 4.7;
    all.forEach(([x, r, w, tall, i], k) => {
      const turn = floor(hash(k, n) * 3), gone = 0.9 + turn * 1.2 + x / W * 0.45, out = k !== pick && u > gone, now = k !== pick && u > gone - 0.1 && u < gone + 0.06, it = k === pick && won, up = it ? min(3, floor((u - 4.7) * 18)) : 0, y = floor((r + 1) * h) - 3 - tall - up, c = it || now ? 4 : 3;
      if (out && !now) { box(x, y, w, tall, 1); frame(x, y, w, tall, 2); return; } box(x, y, w, tall + up, c); const m = floor(hash(i, r + 5) * 4); if (m === 0) { box(x, y + 2, w, 1, 0); box(x, y + tall - 3, w, 1, 0); } else if (m === 1) haze(x + 1, y + 1, w - 2, tall - 2, 0.45, 2); else if (m === 2) for (let v = 3; v < tall - 3; v += 2) dot(x + floor(w / 2), y + v, 0); else { box(x + 1, y + 2, w - 2, 4, 0); dot(x + floor(w / 2), y + 3, c); }
    });
    for (let r = 1; r <= rows; r++) { box(0, floor(r * h) - 3, W, 2, 2); box(0, floor(r * h) - 1, W, 1, 0); }
    const big = W > 60, s = won ? "THIS ONE" : u < 0.8 ? (big ? "WHAT TONIGHT?" : "TONIGHT?") : [["4 OF US", "6 OF US", "2 OF US"], ["UNDER 1H", "A LONG ONE", "TWO HOURS"], ["A FIGHT", "TOGETHER", "LOUD"]][min(2, floor((u - 0.8) / 1.2))][n % 3], told = won ? s : s.slice(0, ceilish((u < 0.8 ? u : (u - 0.8) % 1.2) * 26)); box(0, H - foot, W, foot, won ? 4 : 0); if (!won) frame(0, H - foot, W, foot, 2); say(told, won ? round((W - wide(s)) / 2) : 3, H - foot + 3, won ? 0 : 3);
  },
  // it builds the factory, runs it, and counts what really comes out
  ghostwriter(t) {
    const LAP = 9, n = floor(t / LAP), u = t % LAP, foot = 11, low = H - foot, run = max(0, u - 1.6), on = u > 1.6, rate = [45, 60, 30][n % 3], tested = u > 6.6; for (let y = 0; y < low; y++) for (let x = 0; x < W; x++) if ((x % 6 === 0 || y % 6 === 0) && (x + y) % 2) dot(x, y, 1);
    const SP = 11, ghost = (x, y, w, h) => { for (let d = 0; d < w; d++) if (d % 4 < 2) { dot(x + d, y, 2); dot(x + d, y + h - 1, 2); } for (let d = 0; d < h; d++) if (d % 4 < 2) { dot(x, y + d, 2); dot(x + w - 1, y + d, 2); } }, belt = (y, dir, from, good) => { const long = round(ease((u - from) / 0.4) * W), a = dir > 0 ? 0 : W - long, gone = floor(run * SP); ghost(0, y, W, 7); if (long < 1) return; box(a, y, long, 7, 1); box(a, y, long, 1, 2); box(a, y + 6, long, 1, 2); for (let x = floor(a); x < a + long; x++) if (mod(x - dir * gone, 6) < 2) { dot(x, y + 3, 2); dot(x - dir, y + 2, 2); dot(x - dir, y + 4, 2); } if (on) for (let i = -1; i < W / 9 + 1; i++) { const k = good ? 9 : 6, x = i * k + mod(dir * gone, k); if (good ? x > W - gone + 20 : x < gone) { box(x + 1, y + 1, 5, 5, 0); if (good) art(".3.3./33333/.303./33333/.3.3.", x + 1, y + 1); else box(x + 2, y + 2, 3, 3, 3); } } };
    const two = low - 8, S = min(21, floor(W / 2) - 7, two - 8 - (W > 60 ? 18 : 11)), y = floor((8 + two - S) / 2); belt(1, 1, 0, false); belt(two, -1, 1.2, true);
    for (let i = 0; i < 2; i++) {
      const a = (u - 0.35 - i * 0.35) / 0.25, x = floor(W * (0.27 + 0.46 * i) - S / 2); if (a < 0) { ghost(x, y, S, S); ring(x + S / 2 - 0.5, y + S / 2 - 0.5, floor(S / 2) - 3, 2); ghost(x + 3, y - 7, 4, 4); ghost(x + S - 7, y + S + 3, 4, 4); continue; } const cx = x + S / 2, cy = y + S / 2, p = (run * 0.6 + i * 0.5) % 1, done = on && run > 1 && p < 0.14; if (a < 1) { frame(x, y, S, S, 4); continue; }
      box(x - 1, y - 1, S + 2, S + 2, 0); haze(x, y, S, S, 0.5, 2); frame(x, y, S, S, done ? 4 : 3); disc(cx, cy, floor(S / 2) - 3, 0); ring(cx - 0.5, cy - 0.5, floor(S / 2) - 3, 2); for (let k = 0; k < 6; k++) { const q = run * 4 + k * PI / 3; line(cx, cy, cx + cos(q) * (S / 2 - 5), cy + sin(q) * (S / 2 - 5), k % 2 ? 2 : 3); } box(cx - 1, cy - 1, 2, 2, done ? 4 : 3); box(x + 1, y + S - 3, (S - 2) * p, 2, 3);
      for (const [by, ty, off] of [[5, y + 1, 0], [y + S - 2, two + 3, 0.5]]) { const q = on ? 0.5 - 0.5 * cos((p + off) * 2 * PI) : 0, px = off ? x + S - 6 : x + 4, my = floor(off ? (y + S + two) / 2 : (8 + y) / 2), g = PI * (q - 0.5), r = abs(ty - by) / 2, hx = px + 1 + (off ? 1 : -1) * cos(g) * r * 0.8, hy = my + sin(g) * r; for (const d of [0, 1]) line(px + d, my, hx + d, hy, 3); box(px - 1, my - 1, 4, 3, 2); if (on && (p + off) % 1 < 0.5) { box(hx - 2, hy - 2, 5, 5, 0); box(hx - 1, hy - 1, 3, 3, off ? 4 : 3); } }
    }
    const got = min(rate, floor(max(0, run - 1.2) * rate / 3.6)), big = W > 60, s = tested ? rate + (big ? "/MIN, TESTED" : " TESTED") : u < 1.6 ? (big ? "WANT " : "") + rate + "/MIN" : (big ? "RUNNING: " : "RUN: ") + got; box(0, low, W, foot, tested ? 4 : 0); if (!tested) { frame(0, low, W, foot, 2); } say(s, tested ? round((W - wide(s)) / 2) : 3, low + 3, tested ? 0 : 3);
  },
  // a number is pressed, and the lines that depend on it follow. behind each, what it was before
  outline(t) {
    const LAP = 2.8, n = floor(t / LAP), u = t % LAP, big = W > 60, NAMES = big ? ["GUESTS", "PIZZAS", "COST", "RAIN", "GAME"] : ["WHO", "PIZZA", "COST", "RAIN", "PLAY"], GAMES = big ? ["GO", "UNO", "CHESS", "RISK", "TAG"] : ["GO", "UNO", "TAG"], ROW = [0, 3, 0, 4], turn = ROW[n % 4];
    const pressed = (row, late) => { const r = ROW.reduce((a, b, i) => a + (b === row ? floor((n - i + 4) / 4) : 0), 0); return turn === row && u < late ? r - 1 : r; }, guests = (c) => 3 + mod(c * 7 + floor(hash(c, 3) * 3), 17), slices = (c) => ceilish(guests(c) * 3 / 8), rain = (c) => mod(c * 37 + 12, 100), rolling = u > 0.5 && u < 0.95;
    const count = [pressed(0, 0.95), pressed(0, 1.2), pressed(0, 1.45), pressed(3, 0.95), pressed(4, 0.95)], OF = [guests, slices, (c) => slices(c) * 13, rain, (c) => GAMES[mod(c, GAMES.length)]], TOP = [20, 8, 104, 100], step = H / 5, at = (k) => floor(k * step + (step - 5) / 2);
    for (let k = 0; k < 5; k++) { const y = floor(k * step), h = floor((k + 1) * step) - y - 1; if (k < 4) for (let i = 0; i < W / 4; i++) { const v = round((h - 1) * OF[k](count[k] - i) / TOP[k]), x = W - 4 - i * 4; haze(x, y + h - v, 3, v, 0.55, 1); box(x, y + h - v, 3, 1, 1); } else haze(0, y, W, h, 0.2, 1); box(0, y + h, W, 1, 0); }
    box(4, at(0) + 4, 1, at(2) - at(0), 2); if (turn === 0 && u > 0.95 && u < 1.5) { const y = at(0) + 4 + (at(2) - at(0)) * clamp((u - 0.95) / 0.5); box(3, y - 2, 3, 4, 4); }
    NAMES.forEach((s, k) => { const y = at(k), sub = k === 1 || k === 2, x = sub ? 11 : 8, hot = turn === k && u > 0.45 && u < 1.15 || turn === 0 && (k === 1 && u > 1.2 && u < 1.9 || k === 2 && u > 1.45 && u < 2.15), v = (k === turn && rolling ? OF[k](floor(t * 18)) : OF[k](count[k])) + (k === 3 && big ? "%" : ""); if (sub) box(5, y + 2, 4, 1, 2); box(sub ? 8 : 3, y + 1, sub ? 2 : 3, sub ? 2 : 3, hot ? 4 : 3); box(x - 1, y - 1, wide(s) + 2, 7, 0); say(s, x, y, hot ? 4 : 3); plate(v, W - wide(v) - 6, y - 2, hot ? 4 : 3, sub ? 0 : hot ? 4 : 3); });
    const go = ease(u / 0.4) - ease((u - 0.7) / 0.3); if (go > 0) pointer(W - 5 + 14 * (1 - go), at(turn) + 3 + 6 * (1 - go), u > 0.45 && u < 0.62);   // gone before the other numbers move
  },
  // the prompt asks, a card turns over, and it stays known. until all of them are
  deck(t) {
    const ASK = [["LIST FILES", "LS"], ["GO HOME", "CD"], ["WHAT RUNS", "TOP"], ["READ IT", "CAT"], ["FAR AWAY", "SSH"], ["WHO AM I", "ID"]], cols = W < 60 ? 2 : 3, many = cols * 2, LAP = 2.9, ROUND = LAP * many + 2.6, turn = floor(t / ROUND), v_ = t % ROUND, k_ = floor(v_ / LAP), won = k_ >= many, u = won ? v_ - LAP * many : v_ % LAP, order = (k) => (k * (many - 1) + turn) % many, pick = won ? -1 : order(k_), top = 21, YES = 1.35, [q, a] = won ? [many + " OF " + many, W < 60 ? "ALL KNOWN" : "YOU KNOW THEM"] : ASK[pick], fast = won ? 0.1 : YES + 0.35;
    const shown = q.slice(0, floor(u * (won ? 40 : 15))), typed = a.slice(0, floor(max(0, u - fast) * (won ? 20 : 12))); frame(0, 0, W, top - 1, 3); box(0, 0, W, 4, 3); box(W - 4, 1, 2, 2, 0); box(W - 8, 1, 2, 2, 0); say((won ? "" : "?") + shown, 3, 6, 3); say(">" + typed, 3, 13, typed ? 4 : 2); if (floor(t * 4) % 2) { const late = u > fast; box(3 + (late ? typed.length + 1 : shown.length + 1) * 4, late ? 13 : 6, 3, 5, late ? 4 : 3); }
    const g = 2, w = floor((W - g * (cols - 1)) / cols), h = floor((H - top - g) / 2), off = floor((W - w * cols - g * (cols - 1)) / 2), known = new Set([...Array(min(many, k_)).keys()].map(order));
    for (let i = 0; i < many; i++) {
      const c = i % cols, r = i / cols | 0, done = won ? clamp((u - 1.9 - i * 0.06) / 0.3) : 0, turned = i === pick ? clamp((u - YES) / 0.34) : 0, spin = turned || done, face = known.has(i) ? done < 0.5 : turned > 0.5, now = i === pick && u > YES || won && floor(u * 8) % many === i && u < 1.9, full = w * (spin && spin < 1 ? max(0.12, abs(cos(spin * PI))) : 1), x = off + c * (w + g) + (w - full) / 2, y = top + r * (h + g), cx = off + c * (w + g) + w / 2, cy = y + h / 2; box(x, y, full, h, face ? (now ? 4 : 3) : 0);
      if (!face) for (let v = 1; v < h - 1; v++) for (let k = 1; k < full - 1; k++) if (PATTERN[i](floor((k + 0.5 - full / 2) * w / full), floor(v + 0.5 - h / 2))) dot(x + k, y + v, now ? 3 : 1);
      frame(x, y, full, h, now ? 4 : face ? 3 : 2); if (spin && spin < 1) continue; const s = ASK[i][1], k = wide(s); if (!face) box(cx - k / 2 - 2, cy - 4, k + 4, 9, 0); say(s, round(cx - k / 2), round(cy - 2), face ? 0 : 3); if (face) { box(x + 2, y + 2, 3, 1, 2); box(x + full - 5, y + h - 3, 3, 1, 2); }
    }
  },
  // a card is laid down, and the clock goes on counting that
  timecards(t) {
    const LAP = 3.6, many = W < 60 ? 2 : 3, ORDER = many === 3 ? [0, 2, 1] : [0, 1], n = floor(t / LAP), u = t % LAP, slot = n % many, on = ORDER[slot], spent = (i) => { const s = ORDER.indexOf(i); return [754, 1871, 2466][i] + floor((floor(n / many) + (s < slot ? 1 : 0)) * LAP * 6 + (i === on ? max(0, u - 0.3) * 6 : 0)); }, sec = spent(on), digits = String(floor(sec / 60) % 100).padStart(2, "0") + String(sec % 60).padStart(2, "0"), h = floor(H * 0.44), flash = u > 0.25 && u < 0.4; box(0, 0, W, h, flash ? 4 : 3); frame(1, 1, W - 2, h - 2, 2);
    const dw = floor((W - 15) / 4), dh = h - 11; for (let i = 0; i < 4; i++) { const x = 3 + i * (dw + 2) + (i > 1 ? 4 : 0), y = 5, m = floor(dh / 2), s = SEG[digits[i]], seg = (k, a, b, w, v) => s[k] === "1" ? box(a, b, w, v, 0) : haze(a, b, w, v, 0.25, 2); seg(0, x + 1, y, dw - 2, 2); seg(1, x, y + 1, 2, m - 1); seg(2, x + dw - 2, y + 1, 2, m - 1); seg(3, x + 1, y + m, dw - 2, 2); seg(4, x, y + m + 1, 2, m - 1); seg(5, x + dw - 2, y + m + 1, 2, m - 1); seg(6, x + 1, y + 2 * m, dw - 2, 2); } const dots = 3 + 2 * (dw + 2); box(dots, 5 + round(dh * 0.25), 2, 2, 0); box(dots, 5 + round(dh * 0.65), 2, 2, 0);
    const g = 2, w = floor((W - g * (many - 1)) / many), y0 = h + 3, ch = H - y0; for (let i = 0; i < many; i++) {
      const x = floor((W - w * many - g * (many - 1)) / 2) + i * (w + g), live = i === on && u > 0.25, left = i === ORDER[(slot + many - 1) % many] && u < 0.25, y = y0 - (live ? 2 : 0), cx = x + w / 2, cy = y + 7 + (ch - 7) / 2, c = live ? 3 : 2; box(x, y, w, H - y, 0);
      for (let v = 8; v < H - y - 1; v++) for (let k = 1; k < w - 1; k++) { const a = x + k - cx + 0.5, b = y + v - cy, q = Math.atan2(b, a) * 7 + (live ? t * 4 : 0), hit = live ? sin(q) > 0 && hypot(a, b) > 1.5 : PATTERN[[4, 5, 0][i]](floor(a), floor(b)); if (hit) dot(x + k, y + v, live ? 3 : 1); }
      frame(x, y, w, H - y, flash && live ? 4 : c); box(x, y, w, 7, flash && live ? 4 : left ? 3 : c); const s = ["WORK", "COOK", "READ"][i]; say(s, x + round((w - wide(s)) / 2), y + 1, 0); const m = floor(spent(i) / 60) + "M"; box(cx - wide(m) / 2 - 2, H - 9, wide(m) + 3, 8, 0); say(m, round(cx - wide(m) / 2), H - 7, live ? 3 : 2);
    }
    if (u < 0.75) { const q = ease(u / 0.25), b = ease((u - 0.5) / 0.25), x = floor((W - w * many - g * (many - 1)) / 2) + on * (w + g) + w / 2; pointer(x - 1 + 8 * (1 - q) + 10 * b, y0 + ch / 2 + 12 * (1 - q) + 12 * b, u > 0.22 && u < 0.45); }
  },
  // doubts are dropped on a claim, one by one. it bends, and they end up on the floor
  steelman(t) {
    const LAP = 2, ROUND = 6, m = floor(t / LAP), turn = floor(m / ROUND), k = m % ROUND, u = t % LAP / LAP, WORDS = ["PERSON", "CROWD", "LEAP", "TRICK", "UNPROVEN"], CLAIM = [["HER PLAN", "CAN WORK"], ["WE CAN", "FIX THIS"], ["SHE MEANT", "IT KINDLY"]][turn % 3], won = k === 5, DEEP = 21, py = min(floor(H * 0.5), H - DEEP - 10), FALL = 0.3, a = won ? 9 : (u - FALL) * LAP, spring = a > 0 ? 6 * Math.exp(-4.2 * a) * cos(a * 17) : 0, slot = (i) => round(W * (i + 0.5) / 5), word = (i) => WORDS[(i + turn * 2) % 5];
    haze(0, 0, W, H, (x, y) => 0.3 - 0.28 * abs(y / H - 0.3), 1); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mod(x + y, 12) < 1 || mod(x - y, 12) < 1) dot(x, y, 1); box(0, 0, W, 3, 2); for (let x = 2; x < W; x += 5) dot(x, 1, 0);
    const tag = (x, y, c) => { x = round(x); y = round(y); box(x - 5, y - 1, 11, 8, 0); box(x - 4, y, 9, 6, c); box(x - 1, y - 2, 3, 2, c); dot(x, y - 1, 0); box(x - 3, y + 2, 7, 1, 0); }, floor_ = H - 7;
    for (let i = won ? 5 : k + 1; i < 5; i++) { const sway = i === k + 1 ? round(1.3 * sin(t * 3)) : 0; dot(slot(i), 4, 3); dot(slot(i) + (sway >> 1), 6, 3); tag(slot(i) + sway, 9, i === k + 1 ? 3 : 2); }
    const sag = (x) => round(spring * (1 - ((2 * x + 1) / W - 1) ** 2)), press = a > 0 && a < 0.16, flash = won && floor(t * 5) % 2;
    for (let i = 0; i < (won ? 5 : k); i++) tag(slot(i), floor_ + (i * 3 + turn) % 2, 2); if (!won && u > 0.78) tag(slot(k) + (k % 2 ? 1 : -1) * W * (1 - ease((u - 0.78) / 0.2)), floor_ + (k * 3 + turn) % 2, 3);
    for (let x = 0; x < W; x++) { const y = py + sag(x); box(x, y - 1, 1, DEEP + 3, 0); for (let j = 1; j < DEEP; j++) tone(x, y + j, won ? 0.8 : 0.42 + 0.24 * sin(x / 9 + 1) - j * 0.012); dot(x, y, press || won ? 4 : 3); dot(x, y + DEEP, 3); if (x % 8 === 3) { dot(x, y + 2, 0); dot(x, y + DEEP - 2, 0); } }
    CLAIM.forEach((s, i) => { const w = wide(s), y = py + 4 + i * 8 + sag(W / 2); box(W / 2 - w / 2 - 2, y - 1, w + 4, 7, flash ? 4 : 0); say(s, round(W / 2 - w / 2), y, flash ? 0 : won ? 4 : 3); });
    if (won) { const s = "IT HOLDS"; plate(s, W / 2 - wide(s) / 2 - 2, py / 2 - 4, 4, 4); return; }
    const s = word(k), w = wide(s) + 8, side = k % 2 ? 1 : -1, v = clamp((u - FALL) / 0.45), rest = a > 0 && a < 0.16, e = ease(u / (FALL * 0.7)), bx = round((u < FALL ? slot(k) + (W / 2 - slot(k)) * e : W / 2) - w / 2 + (rest ? 0 : side * max(0, v - 0.1) * (W * 0.5 + w))), by = round(u < FALL ? 8 + (py - 21) * (u / FALL) ** 2 : rest ? py - 13 + sag(W / 2) : py - 13 - 18 * sin(min(1, v * 1.15) * PI) + 60 * max(0, v - 0.7));
    if (v < 1) { box(bx - 1, by - 1, w + 2, 15, 0); box(bx, by, w, 13, rest ? 4 : 3); box(bx + w / 2 - 3, by - 3, 6, 3, 3); box(bx + w / 2 - 1, by - 2, 2, 1, 0); box(bx + 1, by + 11, w - 2, 1, 2); say(s, bx + 4, by + 4, 0); } if (a > 0 && a < 0.3) for (let i = 0; i < 14; i++) { const q = a / 0.3; dot(W / 2 + (i - 6.5) * (2.5 + 3 * q), py - 2 - 11 * sin(q * 2.4) * hash(i, k), 4); }
  }
};

export default function (holder, name, st, reduce) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d"); let image, mine, size = 0, raf = 0, last = 0, pace = 0, t = 1.5 + Math.random() * 6; holder.append(canvas);
  function draw() { aim(size, size, mine, st.lit ? AMBER : GREEN); mine.fill((st.lit ? AMBER : GREEN)[0]); PLAY[name](t); c.putImageData(image, 0, 0); }
  function fit() { const n = Math.ceil(holder.clientWidth / 2); if (!n || n === size) return; size = canvas.width = canvas.height = n; canvas.style.width = canvas.style.height = n * 2 + "px"; image = c.createImageData(n, n); mine = new Uint32Array(image.data.buffer); draw(); }
  function tick(now) { raf = requestAnimationFrame(tick); if (now - last < 45) return; pace += ((st.hover ? 0.9 : 0) - pace) * 0.15; t += Math.min(0.1, (now - last) / 1000) * (1 + pace); last = now; draw(); }
  if (reduce) t = 4; fit();
  return { draw() { if (size) draw(); }, windowResized: fit, loop() { if (!raf && !reduce) raf = requestAnimationFrame(tick); }, noLoop() { cancelAnimationFrame(raf); raf = 0; } };
}
