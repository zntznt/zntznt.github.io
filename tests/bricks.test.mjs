import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { parse, kind, RINGS } from '../tools/bricks.mjs';

test('reads name, address and picture from both sorts of wall', () => {
  const html = `<a href="/directory">Directory</a>
    <a href="https://a.example/?x=1&amp;y=2" title="A"><img
      src="/pics/1.gif" alt="A Lagomorph&#39;s &amp; Co" width="88"></a>
    <a href="javascript:alert(1)"><img src="/pics/2.gif" alt="bad"></a>
    <a href="https://ring.example/self"><img src="/pics/3.gif" alt="the ring itself"></a>
    <li data-lang="en" id="b"> <a href="https://b.example">bee</a> <a href="https://b.example/feed" class="rss">rss</a>
      <img loading="lazy" src="https://b.example/b.gif" width="88" height="31"> </li>
    <li data-lang="en" id="c"> <a href="https://c.example">no picture</a> </li>`;
  assert.deepEqual(parse(html, 'https://ring.example/wall'), [
    { name: "A Lagomorph's & Co", url: 'https://a.example/?x=1&y=2', img: 'https://ring.example/pics/1.gif' },
    { name: 'bee', url: 'https://b.example/', img: 'https://b.example/b.gif' },
  ]);
});

test('every saved button is a real 88x31 picture, and every ring has a slot', () => {
  const all = JSON.parse(fs.readFileSync('images/bricks/bricks.json', 'utf8')), page = fs.readFileSync('index.html', 'utf8');
  assert.deepEqual(Object.keys(all).sort(), Object.keys(RINGS).sort());
  for (const [ring, bricks] of Object.entries(all)) {
    assert.ok(bricks.length >= 20, ring);
    assert.ok(page.includes(`data-ring="${ring}"`), ring);
    for (const b of bricks) assert.ok(kind(fs.readFileSync('images/bricks/' + b.file)), b.name);
  }
  assert.equal(kind(Buffer.from('<html>not a picture at all</html>')), '');
});
