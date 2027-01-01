// TermDecks' window: the terminal asks, the cards on the table hold the commands. tap the one
// that answers: it is typed, it turns over, and a new card is dealt. real cards, its own deck.
import { clamp } from "./amber.js";
import { stage, hash, pick } from "./stage.js";
import DECK from "./termdecks.data.js";

export default function (holder, reduce) {
  let slots, band, pile = [], asked = null, since = 0, log = [], knew = 0, tries = 0, typed = null, auto = 0;
  const deal = () => { if (!pile.length) pile = DECK.map((_, i) => i).sort(() => Math.random() - 0.5); const on = slots.map((k) => k.card); let i = pile.findIndex((k) => !on.includes(k)); if (i < 0) { pile = []; return deal(); } return pile.splice(i, 1)[0]; };
  const recall = () => { log = pile.slice(-8).flatMap((i) => ["$ " + DECK[i][0], DECK[i][1]]); };   // the terminal has been in use
  function ask() { const was = asked; do asked = pick(slots).card; while (asked === was && slots.length > 1); since = performance.now(); typed = null; }
  function answer(k) {
    if (typed || k.turned) return; const now = performance.now(), [cmd, does] = DECK[k.card]; tries++;
    if (k.card === asked) { knew++; typed = now; k.turned = now; log.push("$ " + cmd, does); } else { k.shook = now; log.push("$ " + cmd, "no, that is: " + does); }
    log = log.slice(-24);
  }
  return stage(holder, reduce, {
    lay(s) {
      const g = 5, n = s.small ? 3 : 6, space = s.py - s.top; band = Math.round(space * (s.small ? 0.36 : 0.47));
      const spots = [], row = (x, y, w, h, many) => { for (let i = 0; i < many; i++) { const a = Math.round(x + (w + g) * i / many), e = Math.round(x + (w + g) * (i + 1) / many) - g; spots.push([a, y, e - a, h]); } };
      const deep = space - band - g, r = s.small ? 2 : 1, h = Math.floor((deep - g * (r - 1)) / r);
      for (let j = 0; j < r; j++) row(6, s.top + band + g + j * (h + g), s.W - 12, h, n);
      row(s.px, s.py + 5, s.W - s.px - 6, s.low - s.py - 5, s.small ? 2 : 4);
      const was = slots || []; slots = []; spots.forEach((p, i) => { slots.push({ p, card: was[i] ? was[i].card : 0 }); if (!was[i]) slots[i].card = deal(); slots[i].dealt = performance.now() + i * 70; });
      if (!log.length) recall(); ask();
    },
    again() { recall(); knew = tries = 0; pile = []; slots.forEach((k, i) => { k.card = deal(); k.turned = 0; k.dealt = performance.now() + i * 70; }); ask(); },
    paint(s, t) {
      if (typed && t - typed > 2100) { const k = slots.find((q) => q.card === asked); k.card = deal(); k.turned = 0; k.dealt = t; ask(); auto = 0; }
      if (!reduce && !typed && t - s.touched > 11000 && t - since > 14000) { const k = slots.find((q) => q.card === asked); answer(k); auto = 1; tries--; knew--; }
      // the table, and the terminal at its head
      s.tone(0, 0, s.W, s.H, (x, y) => (x + y) % 12 < 2 || (x - y + 9600) % 12 < 2 ? 0.2 : 0.09);
      const x = 6, y = s.top, w = s.W - 12, size = s.small ? 15 : 19, [cmd, , q] = DECK[asked];
      s.box(x, y, w, band, 0); s.frame(x, y, w, band, 200); s.box(x, y, w, 16, 200); s.say("zsh", x + 7, y + 9, 0, "left", 11); s.say(tries > 0 ? "knew " + knew + " of " + tries : s.small ? "tap the card" : "tap the card that answers", x + w - 7, y + 9, 0, "right", 11);
      const lines = s.wrap(q, w - 24, size), low = y + band - 12; let v = low - size * 1.3;
      const word = typed ? cmd.slice(0, reduce ? 99 : Math.floor((t - typed) / 45)) : ""; s.say("$ " + word, x + 12, low - 3, 255, "left", size); if (reduce || t % 900 < 500) s.box(x + 14 + s.wide("$ " + word, size), low - 3 - size / 2, size * 0.5, size, 230);
      for (const l of [...lines].reverse()) { s.say(l, x + 12, v - 2, 225, "left", size); v -= size * 1.25; }
      for (const l of (typed ? log.slice(0, -2) : log).slice().reverse()) { if (v < y + 26) break; s.say(l, x + 12, v, l[0] === "$" ? 130 : 96); v -= 16; }
      for (const k of slots) {
        const [a, b, cw, ch] = k.p, [name, does] = DECK[k.card], age = t - k.dealt; if (!reduce && age < 0) continue;
        const come = reduce ? 1 : clamp(age / 260, 0, 1), flip = k.turned ? reduce ? 1 : clamp((t - k.turned - 300) / 360, 0, 1) : 0, narrow = reduce ? 1 : Math.abs(Math.cos(flip * Math.PI)), shake = k.shook && t - k.shook < 420 && !reduce ? Math.round(Math.sin((t - k.shook) / 22) * 5) : 0;
        const W = Math.max(3, Math.round(cw * narrow)), X = Math.round(a + (cw - W) / 2) + shake, Y = Math.round(b - (1 - come) * 26), open = flip > 0.5, no = k.shook && t - k.shook < 2600;
        s.box(X + 3, Y + 4, W, ch, 0); s.box(X, Y, W, ch, open ? 255 : 205); s.box(X + 2, Y + 2, W - 4, ch - 4, open ? 255 : 0);
        if (!open) { const f = (i, j) => { const m = [i + 6 - (cw >> 1), j + 6 - (ch >> 1)], r = hash(k.card) * 4 | 0; return 0.1 + 0.16 * ((r === 0 ? Math.hypot(...m) : r === 1 ? m[0] + m[1] + 999 : r === 2 ? Math.abs(m[0]) + Math.abs(m[1]) : Math.max(Math.abs(m[0]), Math.abs(m[1]))) % 14 < 4); }; s.tone(X + 4, Y + 4, W - 8, ch - 8, f); }
        if (narrow < 0.75 || come < 1) continue;
        const big = open ? 13 : s.wide(name, 17) < cw - 20 ? 17 : s.wide(name, 15) < cw - 16 ? 15 : 13, text = s.wrap(open || no ? does : name, cw - 14, big), mid = Y + ch / 2;
        const wide = Math.max(...text.map((l) => s.wide(l, big))); if (!open) { s.box(X + (W - wide) / 2 - 6, mid - text.length * big * 0.62 - 5, wide + 12, text.length * big * 1.24 + 9, 0); s.frame(X + (W - wide) / 2 - 6, mid - text.length * big * 0.62 - 5, wide + 12, text.length * big * 1.24 + 9, no ? 90 : 160); }
        text.forEach((l, i) => s.say(l, X + W / 2, mid + (i - (text.length - 1) / 2) * big * 1.24, open ? 0 : no ? 120 : 245, "center", big));
        s.hit(a, b, cw, ch, () => answer(k));
      }
    }
  });
}
