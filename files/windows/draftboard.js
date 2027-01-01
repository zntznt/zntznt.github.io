// Draftboard's window: its ready card game on the table. tap a card to build it, a number on a card to
// change it on every copy, a style to see the whole game in it. the cards are drawn by draftboard's engine.
import { INK } from "./amber.js";
import { stage, hash, pick } from "./stage.js";
import { CARDS, ICONS, STYLES } from "./draftboard.data.js";

const HOME = "https://zntznt.com/draftboard/fonts/", MM = 44, TALL = 1.5, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const PILE = -1, fonts = {}, art = {}, name = (k) => CARDS[k][0], kind = (k) => k >> 2;   // food, trade, town: four cards each
const font = (file) => fonts[file] ||= (async () => {   // from where draftboard keeps them: as they are, or packed in a script
  let from = HOME + file; if (file.endsWith("js")) { await import(from); from = "data:font/ttf;base64," + window.RW_FONTFILES[file.slice(0, -3).replace(/_/g, " ").replace("-", "|")]; }
  document.fonts.add(await new FontFace(file, `url(${from})`).load());
})().catch(() => {});
function drawing(i, k) {   // one card of one style, without its words
  const [,,, set, ink,,, [mid], back, face] = STYLES[i], [[x, y, d], ...icons] = ICONS[set], top = STYLES[i][6][1] + 3, low = mid - 14.5, size = Math.min(low - top - 1, 15), img = new Image();
  const icon = (n, v, z) => `<g transform='translate(22 ${v}) scale(${z / d}) translate(${-x} ${-y})'>${icons[n].replaceAll("C'", ink + "'")}</g>`;
  img.src = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='264' height='396' viewBox='0 0 44 66'>${back}${k === PILE ? icon(11, 33, 20) : face + icon(k, (top + low) / 2, size)}</svg>`);
  return img.decode().then(() => img);
}
const ready = (i) => art[i] ||= Promise.all([...CARDS.keys(), PILE].map((k) => drawing(i, k))).then((all) => { const p = all.pop(); all[PILE] = p; return all; });

export default function (holder, reduce) {
  let now, deck, hand, town, out, want = pick([1, 2, 4, 9]), look = null, pictures, made = new Map(), lots, seats, pile, many, told = null, when = 0, flash = [], next = 0, turn = 0;
  const mix = (l) => { for (let i = l.length; i > 1;) { const j = Math.random() * i-- | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const say = (long, short = long) => { told = [long, short]; when = performance.now(); };
  async function dress(i) {
    want = i; const [,,,,, a, b, c] = STYLES[i], all = await ready(i), type = Promise.all([font(a[4]), font(b[4]), font(c[3])]);
    await Promise.race([type, new Promise((r) => setTimeout(r, 700))]); if (want !== i) return;
    look = i; pictures = all; made.clear(); type.then(() => { if (look === i) made.clear(); });
  }
  const draw = () => { while (hand.length < many) { if (!deck.length) { deck = mix(out); out = []; } const c = deck.pop(); c.wait = reduce ? 0 : performance.now() + 90 * (many - hand.length); hand.push(c); } };
  function deal() {
    const all = CARDS.flatMap((c, k) => Array.from({ length: c[4] }, () => ({ k, x: pile[0], y: pile[1], wait: 0 })));
    deck = mix(all); told = null; town = deck.splice(0, 4); out = deck.splice(0, 4); hand = []; draw();
  }
  const worth = (c) => now[c.k][1] + (name(c.k) === "Orchard" ? town.filter((q) => name(q.k) === "Farm").length : name(c.k) === "Guild hall" ? new Set(town.map((q) => kind(q.k))).size : 0);
  const points = () => town.reduce((a, c) => a + worth(c), 0);
  function build(c) {
    if (town.length === 7) return performance.now() - when > 600 && deal();
    const cost = Math.max(0, now[c.k][0] - town.filter((q) => name(q.k) === "Workshop").length); hand.splice(hand.indexOf(c), 1);
    const paid = [...hand].sort((a, b) => now[a.k][1] - now[b.k][1]).slice(0, cost); hand = hand.filter((q) => !paid.includes(q)); out.push(...paid); for (let i = paid.length; i < cost && deck.length; i++) out.push(deck.pop());
    town.push(c); draw(); say(name(c.k) + " for " + (cost || "no") + (cost === 1 ? " card" : " cards"), name(c.k) + " for " + cost);
  }
  function change(k, what) { const n = now[k]; n[what] = (n[what] + 1) % (what ? 10 : 7); flash = [k, what, performance.now()]; say(name(k) + (what ? " is worth " : " costs ") + n[what] + ", on " + (CARDS[k][4] === 2 ? "both" : "all " + CARDS[k][4]) + " of them", name(k) + (what ? " gives " : " costs ") + n[what]); }
  function card(k, w, words) {   // its dots, kept until something changes
    const [cost, worth] = now[k] || [], key = [k, w, cost, worth, words].join(); if (made.has(key)) return made.get(key);
    const h = Math.round(w * TALL), z = w / MM, [,, upper,,, A, B, C] = STYLES[look], face = (f) => `'${f}', 'Departure Mono', monospace`;
    const sheet = () => { const e = document.createElement("canvas"); e.width = w; e.height = h; const c = e.getContext("2d", { willReadFrequently: true }); c.scale(z, z); c.textAlign = "center"; return c; }, under = sheet(), c = sheet(); let low = 0, wide = 0;
    under.drawImage(pictures[k], 0, 0, MM, MM * TALL);
    if (k !== PILE) {
      const put = (t, x, y, size, ink, f) => { c.font = size + "px " + face(f); c.fillStyle = ink; c.fillText(t, x, y); }, long = (t, size, f) => { c.font = size + "px " + face(f); return c.measureText(t).width; };
      put(cost, ...A); const t = upper ? name(k).toUpperCase() : name(k), room = 2 * (B[0] - A[0] - 6.3), fits = B[2] * room / long(t, B[2], B[4]), two = t.split(" ");
      if (two[1] && fits < B[2] * 0.8) { const q = Math.min(B[2] * 0.76, ...two.map((v) => B[2] * room / long(v, B[2], B[4]))); put(two[0], B[0], B[1] - q * 0.56, q, B[3], B[4]); put(two[1], B[0], B[1] + q * 0.36, q, B[3], B[4]); }
      else put(t, B[0], B[1], Math.min(B[2], fits), B[3], B[4]);
      const [mid, size, ink, f, span] = C; let q = size * 1.08, lines; do { q *= 0.96; lines = ["Points: " + worth]; if (CARDS[k][3]) { lines.push(""); for (const v of CARDS[k][3].split(" ")) { const was = lines.at(-1); if (was && long(was + " " + v, q, f) > span) lines.push(v); else lines[lines.length - 1] = was ? was + " " + v : v; } } } while (lines.length * q * 1.1 > 27);
      if (words) lines.forEach((t, i) => put(t, 22, mid + (i - (lines.length - 1) / 2) * q * 1.1 + (i || !lines[1] ? 0.35 : -0.1) * q, q, ink, f)); low = mid - (lines.length - 1) / 2 * q * 1.1 - (lines[1] ? q * 0.4 : 0); wide = long(lines[0], q, f);
    }
    const lit = k !== PILE && parseInt(B[3].slice(1, 3), 16) > 127, a = under.getImageData(0, 0, w, h).data, b = c.getImageData(0, 0, w, h).data, dots = new Int16Array(w * h), lum = (d, i) => (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
    for (let i = 0; i < w * h; i++) { const j = i * 4; if (a[j + 3] < 128) { dots[i] = -1; continue; } let v = Math.min(1, lum(a, j) / 0.94); const x = i % w / z, y = i / w / z, named = k !== PILE && v > 0.16 && v < 0.9 && x > A[0] + 4 && Math.abs(y - B[1] + 2) < 6.5; if (named) v = lit ? v * 0.55 : 0.55 + v * 0.3;   // the title's band, kept apart from its letters
      const g = v * 6, n = named ? 8 : BAYER[(i / w >> 1 & 3) * 4 + (i % w >> 1 & 3)], e = b[j + 3] / 255; dots[i] = (Math.min(6, Math.floor(g) + (g % 1 > (n + 0.5) / 16 ? 1 : 0)) / 6) * (1 - e) * 200 + e * lum(b, j) * 210 + 4; }
    const done = { dots, w, h, low: low * z, wide: wide * z }; made.set(key, done); return done;
  }
  return stage(holder, reduce, {
    lay(s) {
      const g = 4, space = s.py - s.top, cols = s.small ? 3 : 6, w = Math.floor((s.W - g * (cols + 1)) / cols), h = Math.round(w * TALL), per = s.small ? 4 : 7, rows = s.small ? 2 : 1, lw = Math.floor((s.W - g * (per + 1)) / per), lh = (space - h - g * rows) / rows;
      const at = (i, n, v) => Math.round(g + i * (s.W - 2 * g - v) / (n - 1)); seats = Array.from({ length: cols }, (_, i) => [at(i, cols, w), s.py - h, w, 9999]);
      lots = Array.from({ length: per * rows }, (_, i) => { const y = Math.round(s.top + (i / per | 0) * (lh + g)); return [at(i % per, per, lw), y, lw, Math.round(y + lh)]; }); pile = s.small ? lots.pop() : seats.pop();
      const first = many !== seats.length; many = seats.length; if (!now) { now = CARDS.map((c) => [c[1], c[2]]); deal(); dress(want); } else if (first) { out.push(...hand.splice(many)); draw(); }
      for (const c of [...town, ...hand]) c.x = null;
    },
    again() { now = CARDS.map((c) => [c[1], c[2]]); deal(); },
    paint(s, t) {
      if (!reduce && look !== null && t - s.touched > 9000 && t > next) {   // somebody else plays, when nobody does
        next = t + 2400; turn++; if (turn % 4 === 0) dress((want + 1) % STYLES.length); else if (turn % 4 === 2) change(pick(hand).k, turn >> 2 & 1); else build(pick(hand));
      }
      s.tone(0, 0, s.W, s.H, (x, y) => 0.12 + ((x >> 3) + (y >> 3) & 1) * 0.07 + hash(x >> 1, y >> 1) * 0.07);
      lots.forEach(([x, y, w, low], i) => { if (i < town.length - 1) return; s.tone(x, y, w, low - y, 0.3); if (i >= town.length) s.say(i + 1, x + w / 2, (y + low) / 2, 150, "center", 21); for (const v of [y, low - 2]) s.line(x, v + 1, x + w, v + 1, 150, 2, 12); for (const v of [x, x + w - 2]) s.line(v + 1, y, v + 1, low, 150, 2, 12); });
      if (look === null) return;
      const lay = (c, [x, y, w, low], back, words) => {
        if (c.x == null || reduce) { c.x = x; c.y = y; } else if (t > c.wait) { c.x += (x - c.x) * 0.24; c.y += (y - c.y) * 0.24; }
        const far = Math.abs(c.x - x) + Math.abs(c.y - y), still = far < 2, d = card(back || t < c.wait ? PILE : c.k, w, words), X = Math.round(still ? x : c.x), Y = Math.round(still ? y : c.y), end = Math.min(s.H, still ? low : 9999, Y + d.h);
        if (Y + 3 < end) s.box(X + 2, Y + 3, w, end - Y - 3, 0);
        for (let v = Math.max(0, Y); v < end; v++) for (let u = Math.max(0, -X), o = (v - Y) * d.w, q = v * s.W + X; u < d.w && X + u < s.W; u++) { const n = d.dots[o + u]; if (n >= 0) s.dots[q + u] = INK[n]; }
        return [X, Y, d, still];
      };
      for (const c of out) if (c.x == null || Math.abs(c.x - pile[0]) + Math.abs(c.y - pile[1]) > 2) lay(c, pile);
      for (const c of deck) { c.x = pile[0]; c.y = pile[1]; } lay({ x: null }, pile, true);
      const over = town.length === 7, hint = !told || t - when > 5000, cue = hint && !over && (reduce || t % 3600 > 2400);   // now and then the numbers say that they can be tapped
      const ring = (c, what, x, y, w, h) => { const on = flash[0] === c.k && flash[1] === what && t - flash[2] < 900; if (on || cue) s.frame(Math.round(x), Math.round(y), Math.round(w), h, on ? 0 : 20, on ? 3 : 1); };
      const list = [...town.map((c, i) => [c, lots[i]]), ...hand.map((c, i) => [c, seats[i], true])].sort((a, b) => (a[0].x === a[1][0]) < (b[0].x === b[1][0]) ? 1 : -1);
      for (const [c, seat, mine] of list) {
        const [X, Y, d, still] = lay(c, seat, false, mine), z = d.w / MM; if (!still) continue;
        if (mine) {
          s.hit(X, Y, d.w, d.h, () => build(c)); const [cx, cy] = STYLES[look][5], r = 6.2 * z;
          s.hit(X, Y, (cx + 7) * z, (cy + 5) * z, () => change(c.k, 0)); s.hit(X, Y + d.low - 13, d.w, 26, () => change(c.k, 1));
          ring(c, 0, X + cx * z - r, Y + (cy - 2.3) * z - r, 2 * r, Math.round(2 * r)); ring(c, 1, X + d.w / 2 - d.wide / 2 - 4, Y + d.low - 7, d.wide + 8, 14);
        } else { const v = String(worth(c)), w = s.wide(v) + 12, [x, , q, low] = seat; s.box(x + q - w - 4, low - 23, w, 19, 255); s.box(x + q - w - 3, low - 22, w - 2, 17, 0); s.say(v, x + q - w / 2 - 4, low - 12, 255, "center"); }
      }
      if (!s.small) s.plate("deck " + deck.length, pile[0] + 4, pile[1] + 4); const end = Math.min(pile[3], pile[1] + pile[2] * TALL); s.plate("new hand", pile[0] + 4, s.small ? pile[1] + 4 : end - 23); s.hit(pile[0], pile[1], pile[2], end - pile[1], () => { if (over) return deal(); out.push(...hand); hand = []; draw(); say(many + " new cards"); });
      const x = s.px, w = s.W - x - 7, all = STYLES.map((q, i) => [w < 460 && q[1] || q[0], want === i, () => dress(i)]).filter((q, i) => !s.small || ![3, 8, 10, 11, 12, w < 200 ? 13 : 3].includes(i));
      const deep = s.chips(all, x, s.py + 5, w, s.small ? Math.min(19, Math.floor((s.low - s.py - 29) / 3 - 3)) : s.W > 800 ? 29 : 21, s.small ? 3 : 4), y = s.py + 5 + deep + 4, tall = s.low - y; s.box(x, y, w, tall, 0); s.frame(x, y, w, tall, 110);
      const [long, short] = over ? ["7 buildings: the game is over, tap to play again", "7 built: play again"] : hint ? ["tap a card to build it, or a number to change it", !reduce && t % 7200 > 3600 ? "tap its numbers too" : "tap a card to build"] : told;
      const sum = points() + (s.small ? " pts" : " points"), size = s.small ? 15 : tall > 60 ? 32 : 21, lines = s.small ? [short] : s.wide(long) + s.wide(sum, size) + 30 > w ? long.split(/(?<=,) /) : [long];
      s.say(sum, x + 8, y + tall / 2 + 1, 255, "left", size); lines.forEach((l, i) => s.say(l, x + w - 8, y + tall / 2 + 1 + (i - (lines.length - 1) / 2) * 15, 200, "right", s.small ? 11 : 13));
    }
  });
}
