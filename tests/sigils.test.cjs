const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html', 'utf8');

const scenes = fs.readFileSync('files/windows/cards.js', 'utf8');

test('every project card has its scene, its window and its destination', () => {
  const cards = [...html.matchAll(/data-sketch="(\w+)" href="https:\/\/zntznt\.com\/([\w-]+)\/"/g)];
  assert.equal(cards.length, 12);
  for (const [, name] of cards) {
    assert.match(scenes, new RegExp(`^  ${name}\\(t\\)`, 'm'));
    const file = html.match(new RegExp(`\\b${name}: \\["([\\w-]+)", "`))[1];
    assert.ok(fs.existsSync(`files/windows/${file}.js`) && fs.existsSync(`files/windows/${file}.jpg`), file);
  }
});

test('visible canvases resume only while the document is visible', () => {
  const start = html.indexOf('      function syncLoop(pr) {');
  const end = html.indexOf('      if (strip) {', start);
  assert.ok(start !== -1 && end !== -1);
  const handlers = {};
  const instances = [0, 1].map(() => ({ running: false, loop() { this.running = true; }, noLoop() { this.running = false; } }));
  const pairs = instances.map(inst => ({ inst, holder: {}, visible: false }));
  const document = { hidden: false, addEventListener(name, cb) { handlers[name] = cb; } };
  let observer;
  function IntersectionObserver(cb) { observer = { cb, observe() {} }; return observer; }
  vm.runInNewContext(html.slice(start, end), { pairs, document, observeVisibility: true, IntersectionObserver });
  observer.cb([{ target: pairs[0].holder, isIntersecting: true, intersectionRatio: 1 },
               { target: pairs[1].holder, isIntersecting: false, intersectionRatio: 0 }]);
  assert.deepEqual(instances.map(x => x.running), [true, false]);
  document.hidden = true; handlers.visibilitychange();
  assert.deepEqual(instances.map(x => x.running), [false, false]);
  observer.cb([{ target: pairs[1].holder, isIntersecting: true, intersectionRatio: 1 }]);
  assert.deepEqual(instances.map(x => x.running), [false, false]);
  document.hidden = false; handlers.visibilitychange();
  assert.deepEqual(instances.map(x => x.running), [true, true]);
  observer.cb([{ target: pairs[0].holder, isIntersecting: true, intersectionRatio: 0.01 }]);
  assert.deepEqual(instances.map(x => x.running), [false, true]);
});
