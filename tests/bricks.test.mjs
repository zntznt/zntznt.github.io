import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { parse, good } from '../tools/bricks.mjs';

test('reads name, address and picture from the wall', () => {
  const html = `<a href="/directory">Directory</a>
    <a href="https://a.example/?x=1&amp;y=2" title="A"><img
      src="/media/banners/member-1.gif" alt="A Lagomorph&#39;s &amp; Co" width="88"></a>
    <a href="javascript:alert(1)"><img src="/media/banners/member-2.gif" alt="bad"></a>
    <a href="https://b.example/"><img src="/media/banners/../../x.gif" alt="bad"></a>`;
  assert.deepEqual(parse(html), [{ name: "A Lagomorph's & Co", url: 'https://a.example/?x=1&y=2', src: '/media/banners/member-1.gif', file: 'member-1.gif' }]);
});

test('every saved button exists and is a real 88x31 picture', () => {
  const list = JSON.parse(fs.readFileSync('images/bricks/bricks.json', 'utf8'));
  assert.ok(list.length >= 20);
  for (const b of list) assert.ok(good(fs.readFileSync('images/bricks/' + b.file)), b.name);
  assert.ok(!good(Buffer.from('<html>not a picture at all</html>')));
});
