// the candle story format: what it understands of twine/harlowe, and that format.js is up to date
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const dir = path.join(__dirname, '..', 'twine'), page = fs.readFileSync(path.join(dir, 'candle.html'), 'utf8');
const read = new Function(page.match(/\/\* <reader> \*\/([\s\S]*?)\/\* <\/reader> \*\//)[1] + '; return read;')();
const find = n => ({ Cave: 'cave', 'a b': 'a-b' })[n] || '';
const is = (src, html) => assert.equal(read(src, find), html);

test('links', () => {
  is('go [[Cave]]', 'go <a href="#cave">Cave</a>');
  is('[[in->Cave]] [[Cave<-in]]', '<a href="#cave">in</a> <a href="#cave">in</a>');
  is('[[nowhere]]', 'nowhere');
  is('(link: "in")[(goto: "Cave")] (link-goto: "in", "a b")', '<a href="#cave">in</a> <a href="#a-b">in</a>');
  is("(link: 'Return.')[(goto: (history:)'s last)]", '<a href="#" data-back>Return.</a>');
});
test('timing', () => {
  is('|2>[]\n(live: 2s)[(replace: ?2)+(t8n:"dissolve")[see [[Cave]]]]', '<span data-at="2">see <a href="#cave">Cave</a></span>');
  is('(after: 500ms)[a(after: 1s)[b]]', '<span data-at="0.5">a<span data-at="1.5">b</span></span>');
  is('(alert:"stop")\n(t8n: "flicker") + (transition-time: 2s)[[[in\n->Cave]]]', '<span data-flash>stop</span>\n<a href="#cave">in</a>');
});
test('text', () => {
  is("''b'' //i// http://x a < b & (aside)", '<b>b</b> <i>i</i> http://x a &lt; b &amp; (aside)');
  is('a\n==>\nb', 'a\n\nb');
  is('[[<img src=x onerror=y>->Cave]]', '<a href="#cave">&lt;img src=x onerror=y&gt;</a>');
});
test('macros it does not know stay visible', () => is('(if: $x is "a)")[hi [[Cave]]]', '(if: $x is &quot;a)&quot;)[hi <a href="#cave">Cave</a>]'));
test('format.js matches candle.html', () => {
  let got; new Function('window', fs.readFileSync(path.join(dir, 'format.js'), 'utf8'))({ storyFormat: f => { got = f; } });
  assert.equal(got.source, page, 'run: node twine/build.mjs');
  assert.equal(got.source.split('{{STORY_DATA}}').length, 2);
});
