// copies the button wall of rootring (a webring of tabletop RPG blogs) so the
// home page can show a random one. their page can't be read from a browser.
// run by hand to refresh:  node tools/bricks.mjs
// ponytail: by hand; a scheduled GitHub Action if the copy goes stale too often
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WALL = 'https://rootr.ing/brickwall';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const folder = path.join(root, 'images/bricks');

const plain = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

export function parse(html) {
  const bricks = [];
  for (const [, href, inside] of html.matchAll(/<a\s[^>]*?href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const src = inside.match(/<img[^>]*?\ssrc="(\/media\/banners\/([\w-]+\.(?:gif|png)))"/);
    const alt = inside.match(/\salt="([^"]*)"/);
    const url = plain(href);
    if (src && alt && /^https?:\/\//.test(url)) bricks.push({ name: plain(alt[1]), url, src: src[1], file: src[2] });
  }
  return bricks;
}

// a real GIF or PNG, exactly 88x31, and light enough for one visit
export function good(b) {
  if (b.length < 24 || b.length > 600_000) return false;
  if (b.toString('latin1', 0, 3) === 'GIF') return b.readUInt16LE(6) === 88 && b.readUInt16LE(8) === 31;
  if (b.toString('latin1', 1, 4) === 'PNG') return b.readUInt32BE(16) === 88 && b.readUInt32BE(20) === 31;
  return false;
}

async function main() {
  const page = await fetch(WALL);
  const found = page.ok ? parse(await page.text()) : [];
  // their page changed or is down: keep what we have
  if (found.length < 20) throw new Error(`only ${found.length} buttons found at ${WALL} (${page.status}), nothing changed`);

  fs.mkdirSync(folder, { recursive: true });
  const kept = [];
  for (const { name, url, src, file } of found) {
    const to = path.join(folder, file);
    if (!fs.existsSync(to)) {
      const r = await fetch(new URL(src, WALL));
      const b = Buffer.from(await r.arrayBuffer());
      if (!r.ok || !good(b)) { console.log('skipped', name, b.length); continue; }
      fs.writeFileSync(to, b);
    }
    kept.push({ name, url, file });
  }
  const names = new Set(kept.map(k => k.file));
  for (const f of fs.readdirSync(folder)) if (/^member-.*\.(gif|png)$/.test(f) && !names.has(f)) fs.unlinkSync(path.join(folder, f));
  fs.writeFileSync(path.join(folder, 'bricks.json'), JSON.stringify(kept, null, 1) + '\n');
  console.log(kept.length, 'buttons saved');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
