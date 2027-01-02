// copies the button walls of a few webrings, so the strip on the home page can
// show random ones. a browser may not read those pages from another site.
// run by hand to refresh:  node tools/bricks.mjs
// ponytail: by hand; a scheduled GitHub Action if the copy goes stale too often
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

// ring names are the data-ring of a slot in index.html
export const RINGS = {
  rootring: 'https://rootr.ing/brickwall',
  xxiivv: 'https://webring.xxiivv.com/',
  wired: 'https://wiredcollective.neocities.org/webring',
};
// left out on purpose: two open message boards, and a button that is only a gun
const SKIP = ['https://netherchan.org/', 'https://forum.agoraroad.com/', 'https://themaczone.neocities.org/'];

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const folder = path.join(root, 'images/bricks');
const list = path.join(folder, 'bricks.json');

const plain = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();

// a member is a link with a picture in it, or (xxiivv) a list item with a named link, then a picture
export function parse(html, wall) {
  const found = [];
  const add = (href, src, name) => {
    let url, img;
    try { url = new URL(plain(href)); img = new URL(plain(src), wall); } catch { return; }
    if (!/^https?:$/.test(url.protocol) || !/^https?:$/.test(img.protocol) || url.host === new URL(wall).host) return;
    if (!found.some(f => f.url === url.href)) found.push({ name: plain(name || '') || url.host, url: url.href, img: img.href });
  };
  for (const [, href, inside] of html.matchAll(/<a\s[^>]*?href="([^"]+)"[^>]*>((?:(?!<\/a>)[\s\S])*)<\/a>/g)) {
    const img = inside.match(/<img\s[^>]*>/)?.[0];
    const src = img?.match(/\ssrc="([^"]+)"/);
    if (src) add(href, src[1], img.match(/\salt="([^"]*)"/)?.[1]);
  }
  for (const [item] of html.matchAll(/<li\s(?:(?!<\/li>)[\s\S])*<\/li>/g)) {
    const m = item.match(/<a href="([^"]+)">([^<]+)<\/a>[\s\S]*<img\s[^>]*?\ssrc="([^"]+)"/) ||
      item.match(/<a href="([^"]+)">([^<]+)<\/a>[\s\S]*<img [^>]*?src="([^"]+)"/);
    if (m) add(m[1], m[3], m[2]);
  }
  return found;
}

// the same moving picture, every dot of it, in a smaller file where there is one. needs: brew install webp
export function squeeze(file) {
  const gif = path.join(folder, file), webp = gif.replace(/gif$/, 'webp');
  if (gif === webp) return file;
  execFileSync('gif2webp', ['-quiet', '-min_size', '-m', '6', '-q', '100', gif, '-o', webp]);
  const worse = fs.statSync(webp).size >= fs.statSync(gif).size;
  fs.unlinkSync(worse ? webp : gif);
  return path.basename(worse ? gif : webp);
}

// 'gif', 'png' or 'webp' for a real one, exactly 88x31 and light enough for a visit; else ''
export function kind(b) {
  if (b.length < 24 || b.length > 600_000) return '';
  if (b.toString('latin1', 0, 3) === 'GIF') return b.readUInt16LE(6) === 88 && b.readUInt16LE(8) === 31 ? 'gif' : '';
  if (b.toString('latin1', 1, 4) === 'PNG') return b.readUInt32BE(16) === 88 && b.readUInt32BE(20) === 31 ? 'png' : '';
  if (b.toString('latin1', 8, 16) === 'WEBPVP8X') return b.readUIntLE(24, 3) === 87 && b.readUIntLE(27, 3) === 30 ? 'webp' : '';
  if (b.toString('latin1', 8, 16) === 'WEBPVP8L') return (b.readUInt32LE(21) & 0xfffffff) === (30 << 14 | 87) ? 'webp' : '';
  return '';
}

const get = url => fetch(url, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'Mozilla/5.0' } });

async function copy(ring, { name, url, img }) {
  if (SKIP.includes(url)) return null;
  try {
    const [site, pic] = await Promise.all([get(url), get(img)]);
    const b = Buffer.from(await pic.arrayBuffer());
    const type = pic.ok && kind(b);
    if (!type || [404, 410].includes(site.status) || site.status >= 500) { console.log(`  no ${name}: site ${site.status}, picture ${pic.status} ${type || 'unusable'}`); return null; }
    const file = `${ring}-${createHash('sha1').update(b).digest('hex').slice(0, 12)}.${type}`;
    fs.writeFileSync(path.join(folder, file), b);
    return { name, url, file: squeeze(file) };
  } catch (e) { console.log(`  no ${name}: ${e.cause?.code || e.name}`); return null; }
}

async function main() {
  fs.mkdirSync(folder, { recursive: true });
  const all = fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, 'utf8')) : {};
  for (const [ring, wall] of Object.entries(RINGS)) {
    let found = [];
    try { const page = await get(wall); if (page.ok) found = parse(await page.text(), wall); } catch {}
    const kept = [];
    for (let i = 0; i < found.length; i += 20) kept.push(...await Promise.all(found.slice(i, i + 20).map(m => copy(ring, m))));
    const good = kept.filter(Boolean);
    // their page changed or is down: keep what we had
    if (good.length < 20) { console.log(`${ring}: only ${good.length} usable, left as it was`); continue; }
    all[ring] = good;
    console.log(`${ring}: ${good.length} of ${found.length}`);
  }
  fs.writeFileSync(list, JSON.stringify(all, null, 1) + '\n');
  const used = new Set(Object.values(all).flat().map(b => b.file));
  for (const f of fs.readdirSync(folder)) if (/\.(gif|png|webp)$/.test(f) && !used.has(f)) fs.unlinkSync(path.join(folder, f));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
