// node DUALITY.peel.test.mjs <page.html>     does a sticker peel the way a hand expects? real mouse and touch, needs Google Chrome.
import { open } from './DUALITY.polish.test.mjs';
const nap = ms => new Promise(r => setTimeout(r, ms)), rows = [];
const check = (name, ok, got) => { rows.push(ok); console.log(`${ok ? 'pass' : 'FAIL'}  ${name.padEnd(66)} ${got}`); };
for (const [tag, o] of [['mouse', { w: 1440, h: 900 }], ['touch', { w: 390, h: 844, touch: true }]]) {
  const p = await open(o); await nap(900); await p.ev(`PUT(0);for(const t of ['pointerdown','pointermove'])addEventListener(t,e=>window.AT=[e.clientX,e.clientY],true)`);
  const down = c => o.touch ? p.fingers('touchStart', c) : p.mouse('mousePressed', ...c, 'left', 1), move = (c, held = 1) => o.touch ? p.fingers('touchMove', c) : p.mouse('mouseMoved', ...c, held ? 'left' : 'none', held), up = c => o.touch ? p.fingers('touchEnd') : p.mouse('mouseReleased', ...c, 'left', 0);
  const drag = async (a, b, ms) => { const t = Date.now(); for (let k = 0; k < 1;) { k = Math.min(1, (Date.now() - t) / ms); await move([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); await nap(6); } };
  const corner = async () => { let c; for (let i = 0; i < (o.touch ? 1 : 5); i++) { c = JSON.parse(await p.ev(`JSON.stringify((()=>{const k=H/zoom/2,a=hw-.07,b=hh-.07;let X=a*k+W/2,Y=b*k+H/2;for(let i=0;i<200;i++){const u=under_(X,Y);X-=(u[0]-a)*k*.5;Y+=(u[1]+b)*k*.5}return[X,Y]})())`)); if (!o.touch) { await move(c, 0); await nap(300); } } return c; };
  const unit = await p.ev('H/zoom/2'), R = await p.ev('reach(CORNER)*H/zoom/2'), along = (c, d) => [c[0] - .783 * d, c[1] - .622 * d];
  // how far the loose corner is, on the glass, from where the finger is
  const miss = () => p.ev(`(()=>{const f=under_(...AT,2*Math.min(.15,.012+peel.pull*peel.pull*.42)),c=Math.cos(peel.turn),s=Math.sin(peel.turn),m=peel.pull-.063;return Math.round(Math.hypot(hw-.075-.075*c+c*m-f[0],.075-hh-.075*s+s*m-f[1])*H/zoom/2)})()`);
  const fresh = async () => { await nap(1500); await p.ev('N=0'); return corner(); };

  let c = await fresh(); await down(c); await drag(c, along(c, unit * .8), 350); await p.ev('new Promise(requestAnimationFrame)'); const moving = await miss(); await nap(500); const held = await miss(); await up(along(c, unit * .8));
  check(`${tag}: the corner stays under the finger`, moving < 30 && held < 20, `${moving}px moving, ${held}px held`);
  c = await fresh(); let n = 0; for (let i = 0; i < 5; i++) { await p.ev('N=0'); await down(c); await drag(c, along(c, 160), 80); await up(along(c, 160)); await nap(1100); n += await p.ev('N'); if (!o.touch) c = await corner(); } check(`${tag}: a quick flick peels`, n === 5, `${n} of 5`);
  c = await fresh(); await down(c); await drag(c, along(c, R), 400); await drag(along(c, R), along(c, R * .62), 110); await up(along(c, R * .62)); await nap(1300); check(`${tag}: pull it in, flick it back, and it stays`, await p.ev('N') === 0, `peeled ${await p.ev('N')}`);
  c = await fresh(); const out = along(c, -Math.min(o.w - c[0] - 4, 150) / .783); await down(c); await drag(c, out, 250); await nap(300); const pulled = await p.ev('peel.pull'); await up(out); await nap(1200); check(`${tag}: pulling outward doesn't lift the far side`, pulled < .5 && await p.ev('N') === 0, `pull ${pulled.toFixed(2)}`);
  c = await fresh(); const side = [Math.min(o.w - 3, c[0] + .3 * unit), c[1] - .4 * unit]; await down(c); await drag(c, side, 400); await nap(300);
  check(`${tag}: a short pull up the side leaves the far corner stuck`, await p.ev('(()=>{const [c,s,fold]=peeling(0);return -hw*c-(hh-.075)*s>fold-.03})()') && await p.ev('!!peel.grab'), `pull ${(await p.ev('peel.pull')).toFixed(2)}`); await drag(side, c, 150); await up(c);
  c = await fresh(); await down(c); await drag(c, along(c, unit * .4), 250); await nap(200); await p.ev('lastMove-=60000'); await nap(1500); check(`${tag}: hold still for a minute and it's still yours`, await p.ev('!!peel.grab && !peel.off && drift === 0') && await p.ev('N') === 0, `drift ${await p.ev('drift')}`); await up(along(c, unit * .4));
  if (!o.touch) { c = await fresh(); await down(c); await drag(c, along(c, unit * .4), 250); await move(along(c, unit * .5), 0); await nap(700); check(`${tag}: a release that got lost lets go anyway`, await p.ev('!peel.grab') && await p.ev('N') === 0, `pull ${(await p.ev('peel.pull')).toFixed(2)}`); await up(c); }
  { c = await fresh(); await p.ev(`N=0;const slow_=requestAnimationFrame;window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),125)`); await nap(300); await down(c); await drag(c, along(c, 160), 80); await up(along(c, 160)); await nap(1800); check(`${tag}: a quick flick at 8 frames a second still peels`, await p.ev('N') === 1, await p.ev('N')); }
  check(`${tag}: no script errors`, !p.errors.length, p.errors[0] || '-'); await p.close();
}
console.log(`${rows.filter(Boolean).length} of ${rows.length} passed`); process.exit(rows.every(Boolean) ? 0 : 1);
