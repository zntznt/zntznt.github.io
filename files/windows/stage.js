// the canvas under a project window's toy: where there is room, dithered amber, words, taps.
// a toy gives lay(s) for a new size, paint(s, t), tap(s, x, y) and again().
import { INK, clamp, sharp } from "./amber.js";

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], TONES = [0, 24, 52, 84, 118, 152, 186, 214].map((i) => INK[i]);
const shade = (v, i) => { const g = clamp(v, 0, 1) * 7; return TONES[Math.min(7, Math.floor(g) + (g % 1 > (BAYER[i] + 0.5) / 16 ? 1 : 0))]; };
const css = (i) => { const n = INK[i]; return "rgb(" + (n & 255) + "," + (n >> 8 & 255) + "," + (n >> 16 & 255) + ")"; };
export const hash = (a, b = 0) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
export const pick = (list) => list[Math.random() * list.length | 0];

export function stage(holder, reduce, toy) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d");
  holder.append(canvas); const top = sharp(canvas);
  let image, under, words = [], hits = [], raf = 0, last = 0;
  const s = {
    reduce,
    box(x, y, w, h, ink) {
      x = Math.round(x); y = Math.round(y); const a = Math.max(0, x), e = Math.min(s.W, Math.round(x + w)), low = Math.min(s.H, Math.round(y + h));
      if (e > a) for (let v = Math.max(0, y); v < low; v++) s.dots.fill(INK[ink], v * s.W + a, v * s.W + e);
    },
    frame(x, y, w, h, ink, size = 1) { s.box(x, y, w, size, ink); s.box(x, y + h - size, w, size, ink); s.box(x, y, size, h, ink); s.box(x + w - size, y, size, h, ink); },
    tone(x, y, w, h, v) {   // v from 0 to 1, or a function of x and y, in 2 px dots
      const flat = typeof v === "function" ? null : BAYER.map((_, i) => shade(v, i)); x = Math.round(x) & ~1; y = Math.round(y) & ~1;
      for (let b = Math.max(0, y); b < Math.min(s.H - 1, y + h); b += 2) for (let a = Math.max(0, x); a < Math.min(s.W, x + w); a += 2) {
        const o = b * s.W + a, i = (b >> 1 & 3) * 4 + (a >> 1 & 3), ink = flat ? flat[i] : shade(v(a - x, b - y), i);
        s.dots[o] = s.dots[o + s.W] = ink; if (a + 1 < s.W) s.dots[o + 1] = s.dots[o + s.W + 1] = ink;
      }
    },
    ground(v) { if (under) s.dots.set(under); else { s.tone(0, 0, s.W, s.H, v); under = s.dots.slice(); } },   // one that never changes: worked out once per size
    line(x, y, u, v, ink, size = 2, dash = 0, shift = 0) { const l = Math.hypot(u - x, v - y) || 1; for (let d = 0; d <= l; d += size) if (!dash || (d + shift) % dash < dash / 2) s.box(x + (u - x) * d / l - size / 2, y + (v - y) * d / l - size / 2, size, size, ink); },
    say(text, x, y, ink, align = "left", size = 13, turn = 0) { words.push([String(text), x, y, ink, align, size, turn]); },
    wide(text, size = 13) { c.font = size + "px 'Departure Mono', monospace"; return c.measureText(text).width; },
    wrap(text, width, size = 13) { const out = [""]; for (const k of text.split(" ")) { const was = out[out.length - 1], more = was ? was + " " + k : k; if (was && s.wide(more, size) > width) out.push(k); else out[out.length - 1] = more; } return out; },
    plate(text, x, y, align = "left", ink = 200) { const w = Math.ceil(s.wide(text)) + 14; if (align === "right") x -= w; s.box(x, y, w, 19, 0); s.say(text, x + 7, y + 10, ink); return w; },
    hit(x, y, w, h, act) { hits.push([x, y, w, h, act]); },
    button(text, x, y, w, h, on, act) { s.box(x, y, w, h, on ? 200 : 110); if (!on) s.box(x + 1, y + 1, w - 2, h - 2, 0); s.say(text, x + w / 2, y + h / 2 + 1, on ? 0 : 200, "center"); s.hit(x, y, w, h, act); },
    chips(list, x, y, width, h = 21, gap = 4) {   // [words, on, act], in rows that fill the width; gives the height
      const rows = [[]]; let used = 0;
      for (const k of list) { const w = Math.ceil(s.wide(k[0])) + 12; if (used && used + w > width) { rows.push([]); used = 0; } rows[rows.length - 1].push([k, w]); used += w + gap; }
      rows.forEach((r, j) => { const more = (width - r.reduce((a, k) => a + k[1], 0) - gap * (r.length - 1)) / r.length; let u = x; for (const [k, w] of r) { s.button(k[0], Math.round(u), y + j * (h + gap), Math.round(u + w + more) - Math.round(u), h, k[1], k[2]); u += w + more + gap; } });
      return rows.length * (h + gap) - gap;
    }
  };
  function measure() {
    const b = holder.getBoundingClientRect(), panel = holder.closest(".project"), at = (q) => panel.querySelector(q).getBoundingClientRect(), peek = at(".project-peek");
    s.W = canvas.width = Math.ceil(b.width); s.H = canvas.height = Math.ceil(b.height);
    canvas.style.width = s.W + "px"; canvas.style.height = s.H + "px";
    image = c.createImageData(s.W, s.H); s.dots = new Uint32Array(image.data.buffer); under = null;
    s.top = Math.round(at(".header-box").bottom - b.top) + 5; s.low = Math.round(at(".project-text").top - b.top) - 5;   // the free part, and the picture in its corner
    s.px = Math.round(peek.right - b.left) + 5; s.py = Math.round(peek.top - b.top) - 5; s.small = s.W < 500;
    toy.lay(s);
  }
  function paint() {
    words = []; hits = []; toy.paint(s, performance.now()); c.putImageData(image, 0, 0); const d = top(s.W, s.H); d.textBaseline = "middle";
    for (const [text, x, y, ink, align, size, turn] of words) {
      d.font = size + "px 'Departure Mono', monospace"; d.fillStyle = css(ink); d.textAlign = align;
      if (turn) { d.save(); d.translate(x, y); d.rotate(turn); d.fillText(text, 0, 0); d.restore(); } else d.fillText(text, x, y);
    }
  }
  canvas.addEventListener("click", (e) => {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, h = hits.findLast(([a, t, w, q]) => x >= a && y >= t && x < a + w && y < t + q);
    s.touched = performance.now(); if (h) h[4](x, y); else if (toy.tap) toy.tap(s, x, y); paint();
  });
  function frame(t) { raf = requestAnimationFrame(frame); if (t - last < (reduce ? 200 : 32)) return; last = t; paint(); }
  s.touched = -1e9; measure(); paint(); raf = requestAnimationFrame(frame);
  return {
    again() { s.touched = performance.now(); toy.again(s); paint(); },
    windowResized: measure,
    remove() { cancelAnimationFrame(raf); top.remove(); canvas.remove(); }
  };
}
