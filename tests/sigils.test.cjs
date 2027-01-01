const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html', 'utf8');

test('new project cards have their own sketches and destinations', () => {
  for (const name of ['gameknight', 'ghostwriter', 'vaultcrawl', 'draftboard']) {
    assert.match(html, new RegExp(`data-sketch="${name}" href="https://zntznt\\.com/${name}/"`));
    assert.match(html, new RegExp(`function ${name}\\(p, holder, st\\)`));
    assert.match(html, new RegExp(`${name}: ${name}`));
  }
});

test('canvas setup caps coarse-pointer density without changing the rhythm', () => {
  const source = html.match(/ {4}function makeCanvas\(p, w, h\) \{[\s\S]*?\n {4}\}/)[0];
  for (const coarsePointer of [true, false]) {
    const calls = [];
    const p = Object.fromEntries(['pixelDensity', 'createCanvas', 'frameRate'].map(name =>
      [name, (...args) => calls.push([name, ...args])]));
    vm.runInNewContext(source + '\nmakeCanvas(p, 120, 120);', { p, coarsePointer });
    assert.deepEqual(calls, [
      ...(coarsePointer ? [['pixelDensity', 1]] : []),
      ['createCanvas', 120, 120], ['frameRate', 30]
    ]);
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
