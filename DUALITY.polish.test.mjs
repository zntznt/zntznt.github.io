// node DUALITY.polish.test.mjs <page.html> [ux|perf|all]     needs Google Chrome, nothing else.
// ux: does it behave. perf: frame times on THIS machine, plus software rendering and a throttled CPU as stand-ins for slow ones.
import { spawn } from 'node:child_process'; import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const PAGE = process.argv[2] || 'DUALITY.polish.html', WHAT = process.argv[3] || 'all', ROOT = import.meta.dirname, sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }); r.end(d); }); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${srv.address().port}/`;
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// same dice every time, a swap counter, and helpers
const HOOK = `(()=>{let s=7;Math.random=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff}})();window.T_cancel=0;addEventListener('pointercancel',()=>T_cancel++,true);`;
const HELP = `window.N=0;sheets.shift=function(){N++;return Array.prototype.shift.call(this)};
window.PUT=(f,o={})=>{Object.assign(sheets[0],{stamp:null,lens:f===18,slip:0,by:[],foil:f===18?[1,3]:[f,f],seed:[.3,.3],says:f===18?['DEATH METAL','A PEACEFUL LIFE']:['FRIED PLANTAINS'],way:[navy,amber,navy,amber]},o);since=9;press(0);wipe();announce()};
window.WORN=()=>{let n=0;for(let i=3;i<skin.length;i+=4)n+=skin[i]>.5;return +(n/(skin.length/4)).toFixed(3)};
window.READ=()=>{const c=document.createElement('canvas');c.width=FW;c.height=FH;const x=c.getContext('2d');x.drawImage(sheet,0,0,FW,FH);const d=x.getImageData(0,0,FW,FH).data;let a=0,b=0;for(let j=0;j<FH;j++)for(let i=0;i<FW;i++)if(j>FH*.3&&d[(j*FW+i)*4]>127){a++;b+=skin[((FH-1-j)*FW+i)*4+3]>.5}return Math.round(100*b/a)};
window.LIT=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const p=new Uint8Array(4*64);let t=0;for(let k=1;k<8;k++){gl.readPixels(canvas.width*k/8,canvas.height*.5,8,8,gl.RGBA,gl.UNSIGNED_BYTE,p);for(let i=0;i<p.length;i+=4)t+=p[i]+p[i+1]+p[i+2]}r(Math.round(t/64/21))})));0`;
async function open({ w = 1440, h = 900, touch = false, calm = false, soft = false, cpu = 1, before = '', args = [] } = {}) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'duality-')), ch = spawn(CHROME, ['--headless=new', '--mute-audio', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${prof}`, `--window-size=${w},${h}`, ...(soft ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : []), ...args, 'about:blank'], { stdio: 'ignore' });
  let port, t; for (let i = 0; i < 80 && !t; i++) { await sleep(150); try { port = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch {} }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let id = 0; const wait = {}, errors = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) wait[d.id]?.(d.result ?? d.error); else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description); };
  const cdp = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const ev = async e => { const r = await cdp('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) errors.push('eval ' + e.slice(0, 60) + ' ' + r.exceptionDetails.exception?.description); return r.result?.value; };
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: HOOK + before });
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: touch ? 3 : 1, mobile: touch });
  if (touch) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const media = v => cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: v ? 'reduce' : 'no-preference' }] }); await media(calm);
  await cdp('Page.navigate', { url: BASE + PAGE }); for (let i = 0; i < 100 && await ev('document.readyState') !== 'complete'; i++) await sleep(100); await sleep(700); await ev(HELP);
  if (cpu > 1) await cdp('Emulation.setCPUThrottlingRate', { rate: cpu });
  const mouse = (type, x, y, button = 'none', buttons = 0) => cdp('Input.dispatchMouseEvent', { type, x, y, button, buttons, clickCount: button === 'none' ? 0 : 1 });
  const KEYS = { ' ': ['Space', 32, ' '], Enter: ['Enter', 13, '\r'], Tab: ['Tab', 9], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39], ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40] };
  const down = (key, autoRepeat = false, modifiers = 0) => { const [code, n, text] = KEYS[key]; return cdp('Input.dispatchKeyEvent', { type: text && !modifiers ? 'keyDown' : 'rawKeyDown', key, code, windowsVirtualKeyCode: n, text: modifiers ? undefined : text, autoRepeat, modifiers }); };
  const up = key => cdp('Input.dispatchKeyEvent', { type: 'keyUp', key, code: KEYS[key][0], windowsVirtualKeyCode: KEYS[key][1] });
  const fingers = (type, ...p) => cdp('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], i) => ({ x, y, id: i })) });
  const pull = async (x, y, X, Y, ms = 200, hold) => { await mouse('mouseMoved', x, y); await mouse('mousePressed', x, y, 'left', 1); const n = Math.max(3, Math.round(ms / 16)); for (let i = 1; i <= n; i++) { await mouse('mouseMoved', x + (X - x) * i / n, y + (Y - y) * i / n, 'left', 1); await sleep(16); } if (!hold) await mouse('mouseReleased', X, Y, 'left', 0); };
  return { ev, cdp, media, mouse, down, up, press: async k => { await down(k); await up(k); }, fingers, pull, errors, shot: async f => fs.writeFileSync(f, Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64')), close: async () => { ws.close(); ch.kill(); await sleep(250); fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5 }); } };
}
export { open };
const rows = []; const check = (name, ok, got) => { rows.push(ok); console.log(`${ok ? 'pass' : 'FAIL'}  ${name.padEnd(62)} ${got}`); };
const run = async (o, f) => { const p = await open(o); try { await f(p); check('  no script errors', !p.errors.length, p.errors.slice(0, 2).join(' | ') || '-'); } finally { await p.close(); } };

const scribble = async p => { const go = async (k, n) => { for (let i = 0; i < n; i++) { await p.down(k, i > 0); await sleep(34); } await p.up(k); }; await go('ArrowLeft', 9); for (let i = 0; i < 14; i++) { await go(i % 2 ? 'ArrowLeft' : 'ArrowRight', 14); await go('ArrowDown', 1); } await sleep(200); };

async function ux() {
  console.log(`\n${PAGE}  behaviour\n`);
  await run({}, async p => {
    await p.press(' '); await sleep(1600); check('keyboard: one press, one peel', await p.ev('N') === 1, await p.ev('N'));
    await p.ev('N=0'); for (let i = 0; i < 5; i++) { await p.press('Enter'); await sleep(130); } await sleep(1600); check('keyboard: five quick presses, five peels', await p.ev('N') === 5, await p.ev('N'));
    await p.ev('N=0'); await p.down(' '); for (let i = 0; i < 60; i++) { await sleep(33); await p.down(' ', true); } await p.up(' '); await sleep(1600); check('keyboard: holding the key down for 2s is one peel', await p.ev('N') === 1, await p.ev('N'));
    await p.ev('N=0'); await p.down('Enter', false, 4); await p.up('Enter'); await p.ev('hand.x=.5'); await p.down('ArrowLeft', false, 1); await p.up('ArrowLeft'); await sleep(1300); check('keyboard: browser shortcuts are left alone', await p.ev('N') === 0 && await p.ev('hand.x') === .5, `peels ${await p.ev('N')}, tilt ${await p.ev('hand.x')}`);
    await p.ev('PUT(23)'); await scribble(p); check('keyboard: a scratch-off can be read', await p.ev('READ()') > 85, `${await p.ev('READ()')}% of the letters uncovered`);
    await p.ev('PUT(18);hold(.8,0)'); await sleep(900); const a = await p.ev('side'); for (let i = 0; i < 4; i++) { await p.press('ArrowLeft'); await sleep(60); } await sleep(900); const b = await p.ev('side'); check('keyboard: a lenticular can be flipped', a !== b, `${a} to ${b}`);
    await p.ev('document.activeElement.blur()'); const seen = []; for (let i = 0; i < 4; i++) { await p.press('Tab'); seen.push(await p.ev("document.activeElement===document.body?'body':document.activeElement.id||document.activeElement.textContent.trim()")); } check('assistive tech: the sticker is a control you can reach', seen.includes('card') && await p.ev("canvas.getAttribute('role')==='button'&&canvas.getAttribute('aria-hidden')!=='true'"), seen.join(' > '));
    await p.ev('N=0;canvas.click()'); await sleep(1600); check('assistive tech: activating it peels', await p.ev('N') === 1, await p.ev('N'));
  });
  await run({ calm: true }, async p => {
    await p.ev('lastMove=-1e9'); const a = await p.ev('[at.x,at.y,peel.pull].map(v=>v.toFixed(3)).join()'); await sleep(1500); await p.ev('lastMove=-1e9'); await sleep(16000); const b = await p.ev('[at.x,at.y,peel.pull].map(v=>v.toFixed(3)).join()'); check('reduced motion: 17s alone, nothing moves', a === b && await p.ev('N') === 0, `${a} / ${b}`);
    await p.ev(`window.swept=0;(function f(){if(peel.pull>.7)swept++;requestAnimationFrame(f)})()`); await p.press(' '); await sleep(1600); check('reduced motion: next sticker without the big sweep', await p.ev('N') === 1 && await p.ev('swept') <= 1, `${await p.ev('N')} peel, ${await p.ev('swept')} sweeping frames`);
    await p.ev('PUT(23)'); await scribble(p); check('reduced motion + keyboard: scratch-off is not a dead end', await p.ev('READ()') > 85, `${await p.ev('READ()')}% of the letters uncovered`);
  });
  await run({}, async p => { await p.media(true); await sleep(300); await p.ev('lastMove=-1e9'); await sleep(500); const a = await p.ev('at.x'); await sleep(2500); check('reduced motion: switching it on takes effect without a reload', Math.abs(a - await p.ev('at.x')) < .003, `moved ${(await p.ev('at.x') - a).toFixed(3)}`); });
  await run({ w: 390, h: 844, touch: true }, async p => {
    const slide = async (x, y, X, Y, end = 'touchEnd', n = 16) => { await p.fingers('touchStart', [x, y]); for (let i = 1; i <= n; i++) { await p.fingers('touchMove', [x + (X - x) * i / n, y + (Y - y) * i / n]); await sleep(16); } if (end) await p.fingers(end); };
    await slide(195, 420, 195, 120); await slide(195, 300, 195, 700); check('touch: dragging the middle never scrolls or gets taken away', await p.ev('scrollY+visualViewport.offsetTop+T_cancel') === 0 && await p.ev('N') === 0, `scroll ${await p.ev('scrollY')}, cancels ${await p.ev('T_cancel')}, peels ${await p.ev('N')}`);
    await p.ev('PUT(23)'); await slide(120, 420, 270, 430); await slide(260, 460, 130, 500); await sleep(200); check('touch: a scratch-off scratches from the middle', await p.ev('WORN()') > .03, `${await p.ev('WORN()*100')}% worn`);
    await slide(345, 640, 90, 330); await sleep(1500); check('touch: pulling the corner peels', await p.ev('N') === 1, await p.ev('N'));
    await p.ev('N=0'); await slide(345, 640, 60, 300, 'touchCancel'); await sleep(1600); check('cancelled touch: springs back, does not peel', await p.ev('N') === 0 && await p.ev('!peel.grab&&peel.pull<.6'), `${await p.ev('N')} peels`);
    await p.ev('N=0'); await slide(345, 640, 300, 590, null, 6); const was = await p.ev('peel.to.map(v=>v.toFixed(2)).join()'); await p.fingers('touchStart', [300, 590], [60, 200]); await p.fingers('touchMove', [300, 590], [70, 220]); await sleep(120); const now = await p.ev('peel.to?peel.to.map(v=>v.toFixed(2)).join():"let go"'); check('second finger: does not grab the flap', was === now, `${was} / ${now}`);
    await p.fingers('touchMove', [300, 590]); await sleep(60); check('second finger: lifting it does not let go for the first', await p.ev('!!peel.grab') && await p.ev('N') === 0, await p.ev('!!peel.grab')); await p.fingers('touchEnd'); await sleep(1300);
    await p.cdp('Input.synthesizePinchGesture', { x: 195, y: 420, scaleFactor: 2, relativeSpeed: 800, gestureSourceType: 'touch' }); await sleep(300); check('pinch zoom is not blocked', await p.ev('visualViewport.scale') > 1.5, `scale ${(await p.ev('visualViewport.scale')).toFixed(2)}`); check('pinching does not peel or leave it stuck', await p.ev('!peel.grab&&!peel.off'), await p.ev('JSON.stringify([!!peel.grab,peel.off,N])'));
  });
  await run({}, async p => {
    await p.mouse('mouseMoved', 1090, 720); await p.mouse('mousePressed', 1090, 720, 'right', 2); check('right click does not start a peel', !await p.ev('!!peel.grab'), await p.ev('!!peel.grab')); await p.mouse('mouseReleased', 1090, 720, 'right', 0); await p.ev('peel.grab=null'); await sleep(400);
    await p.ev('N=0'); await p.pull(1090, 720, 600, 350, 200, true); await p.ev('dispatchEvent(new Event("blur"))'); await sleep(900); check('window loses focus mid-drag: springs back', await p.ev('!peel.grab&&peel.pull<.6') && await p.ev('N') === 0, `held ${await p.ev('!!peel.grab')}, peels ${await p.ev('N')}`); await p.mouse('mouseReleased', 600, 350, 'left', 0); await p.ev('peel.grab=null'); await sleep(1500);
    await p.ev('N=0'); await p.pull(1090, 720, 700, 400, 200, true); await p.press(' '); await sleep(1500); await p.mouse('mouseReleased', 700, 400, 'left', 0); await sleep(1600); check('space bar mid-drag then release: one peel, not two', await p.ev('N') === 1, await p.ev('N'));
    await p.ev('N=0'); for (let i = 0; i < 8; i++) { await p.pull(1090, 720, 700, 400, 130); await sleep(100); } await sleep(1600); check('eight fast pulls, eight peels', await p.ev('N') === 8, await p.ev('N'));
    await p.ev('N=0'); for (let i = 0; i < 20; i++) { await p.mouse('mousePressed', 1090, 720, 'left', 1); await p.mouse('mouseReleased', 1090, 720, 'left', 0); } await sleep(900); check('twenty fast clicks: no accidental peels', await p.ev('N') === 0 && await p.ev('!peel.grab'), await p.ev('N'));
    const lit = await p.ev('LIT()'); await p.ev('window.X=gl.getExtension("WEBGL_lose_context");X.loseContext()'); await sleep(400); await p.ev('X.restoreContext()'); await sleep(900); const back = await p.ev('LIT()'); check('graphics reset (phones do this in the background): comes back', back > lit * .5, `brightness ${lit} to ${back}`);
  });
  await run({ before: 'HTMLCanvasElement.prototype.getContext=(g=>function(t,...a){return t==="webgl2"?null:g.call(this,t,...a)})(HTMLCanvasElement.prototype.getContext);' }, async p => { const a = await p.ev("$('said').textContent"); await p.press(' '); await sleep(1600); const b = await p.ev("$('said').textContent"); check('no WebGL: still readable, still moves on', a !== b && await p.ev("getComputedStyle($('said')).left") === '0px', `${a} > ${b}`); });
  for (const [w, h] of [[320, 568], [280, 653], [360, 640], [568, 320], [667, 375], [844, 390]]) await run({ w, h, touch: true }, async p => {
    const r = JSON.parse(await p.ev(`JSON.stringify((()=>{const k=H/zoom/2,b=[W/2-hw*k,H/2-hh*k,W/2+hw*k,H/2+hh*k];return{b:b.map(Math.round),n:[...document.querySelectorAll('nav>*')].filter(e=>e.offsetWidth).map(e=>{const q=e.getBoundingClientRect();return[q.left,q.top,q.right,q.bottom].map(Math.round)})}})())`));
    const hit = r.n.filter(q => q[0] < r.b[2] && q[2] > r.b[0] && q[1] < r.b[3] - 2 && q[3] > r.b[1]).length, cut = r.b[0] < 0 || r.b[1] < 0 || r.b[2] > w || r.b[3] > h, small = Math.min(...r.n.map(q => Math.min(q[2] - q[0], q[3] - q[1])));
    check(`${w}x${h}: card fits, buttons clear of it and 24px or more`, !hit && !cut && small >= 24, `card ${r.b}, overlapping buttons ${hit}${hit ? ' ' + JSON.stringify(r.n) : ''}, smallest target ${small}px`);
  });
}

const TIMES = ms => `new Promise(r=>{const d=[];let l=performance.now(),s=l;requestAnimationFrame(function f(n){d.push(n-l);l=n;if(n-s<${ms})requestAnimationFrame(f);else{d.shift();d.sort((a,b)=>a-b);r({fps:+(1000*d.length/d.reduce((a,b)=>a+b,0)).toFixed(1),mid:+d[d.length>>1].toFixed(1),p95:+d[d.length*.95|0].toFixed(1),worst:+d[d.length-1].toFixed(0),scale:+scale.toFixed(2),px:canvas.width+'x'+canvas.height})}})})`;
const stroke = async (p, w, h, ms, touch) => { const e = Date.now() + ms, t0 = Date.now(), at = () => { const k = (Date.now() - t0) / 1000; return [w * (.5 + .22 * Math.sin(k * 3.1)), h * (.5 + .18 * Math.sin(k * 2.3))]; }; if (touch) await p.fingers('touchStart', at()); while (Date.now() < e) { if (touch) await p.fingers('touchMove', at()); else await p.mouse('mouseMoved', ...at()); await sleep(16); } if (touch) await p.fingers('touchEnd'); };
async function perf() {
  console.log(`\n${PAGE}  speed on ${os.cpus()[0].model}. emulated sizes, not real phones\n`);
  const FIN = { 4: 'seal', 15: 'oil', 20: 'fuzzy', 21: 'crystal', 23: 'scratch', 9: 'relief', 14: 'hologram' };
  for (const [label, o] of [['gpu 1440x900', {}], ['gpu 3840x2160', { w: 3840, h: 2160 }], ['gpu 390x844 touch', { w: 390, h: 844, touch: true }], ['gpu 390x844, cpu 6x slower', { w: 390, h: 844, touch: true, cpu: 6 }]]) {
    const p = await open(o), w = o.w || 1440, h = o.h || 900; if (label === 'gpu 1440x900') console.log('renderer:', await p.ev(`gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)`));
    for (const f in FIN) { await p.ev(`PUT(${f})`); await sleep(200); const [r] = await Promise.all([p.ev(TIMES(2500)), stroke(p, w, h, 2600, o.touch)]);
      const cost = await p.ev(`(()=>{const q=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,q);const t=performance.now();for(let i=0;i<30;i++){gl.uniform1f(U.time,i/30);gl.drawArrays(gl.TRIANGLES,0,3)}gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,q);return+((performance.now()-t)/30).toFixed(2)})()`);
      const js = await p.ev(`(()=>{mouse.x=innerWidth*.4;mouse.y=innerHeight*.5;touching(.016);const t=performance.now();for(let i=0;i<30;i++){mouse.x+=2;touching(.016)}return+((performance.now()-t)/30).toFixed(2)})()`), swap = await p.ev(`(()=>{const t=performance.now();for(let i=0;i<5;i++)press(1);return+((performance.now()-t)/5).toFixed(1)})()`);
      console.log(label.padEnd(28), FIN[f].padEnd(9), JSON.stringify({ ...r, drawMs: cost, touchMs: js, swapMs: swap })); }
    if (p.errors.length) console.log('errors', p.errors); await p.close();
  }
  for (const [label, o] of [['software 390x844', { w: 390, h: 844, touch: true, soft: true }], ['software 320x568', { w: 320, h: 568, touch: true, soft: true }]]) {
    const p = await open(o); for (let i = 0; i < 5; i++) console.log(label.padEnd(28), `t=${i * 5}s`.padEnd(9), JSON.stringify(await p.ev(TIMES(5000)))); const t = Date.now(); await p.ev('N=0'); await p.press(' '); while (!await p.ev('N') && Date.now() - t < 15000) await sleep(20); console.log(label.padEnd(28), 'one peel takes', Date.now() - t, 'ms'); await p.close();
  }
  const cap = await open({ w: 390, h: 844, touch: true, before: 'const R=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>R(()=>R(f));' }); await sleep(9000); console.log('30fps cap (like low power mode)', JSON.stringify(await cap.ev(TIMES(2000)))); await cap.close();
}
if (import.meta.filename === fs.realpathSync(process.argv[1])) { if (WHAT !== 'perf') await ux(); if (WHAT !== 'ux') await perf(); if (rows.length) console.log(`\n${rows.filter(Boolean).length} of ${rows.length} passed`); srv.close(); process.exit(0); }
