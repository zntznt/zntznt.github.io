// lockstep oracle: after every frame of <page> in reduced motion, force a fresh paint with fresh touch map and compare with what is on screen
// node DUALITY.fuzz.test.mjs DUALITY.html [seed] ['[19,21]']      the page name is required. uses open() from DUALITY.polish.test.mjs, needs Chrome.
import {open} from './DUALITY.polish.test.mjs'; const page=process.argv[2];
const CLOCK=`window.Q=[];window.realRAF=requestAnimationFrame.bind(window);window.realNow=performance.now.bind(performance);window.VT=1000;performance.now=()=>VT;window.requestAnimationFrame=f=>{Q.push(f);return Q.length};window.STEP=(ms=33)=>{VT+=ms;const q=Q;Q=[];for(const f of q)f(VT)};`;
const TOOLS=`window.sync=()=>{const p=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p)};
window.ALL=()=>{const p=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,p);return p};
window.HASH=p=>{let h=2166136261;for(let i=0;i<p.length;i++){h^=p[i];h=Math.imul(h,16777619)}return (h>>>0).toString(16)};
window.PIN=s=>{bar=1e9;slow=0;tried=[];scale=s;size()};0`;
const p=await open({w:320,h:568,touch:true,before:CLOCK}); await p.ev(TOOLS);
console.log(await p.ev(`(()=>{window.calm=true;Object.defineProperty(CALM,'matches',{get:()=>calm});canvas.setPointerCapture=()=>{};
 PIN(.91);
 const u1=gl.uniform1f.bind(gl);gl.uniform1f=(l,v)=>u1(l,l===U.time?0:v);
 let up=null,drawn=0;const ti=gl.texImage2D.bind(gl);gl.texImage2D=(...a)=>{if(a[2]===gl.RGBA16F)up=[a[3],a[4],a[8].slice()];ti(...a)};
 const da=gl.drawArrays.bind(gl);gl.drawArrays=(...a)=>{drawn++;da(...a)};
 const raw=(w,h,d)=>{gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,touch);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);ti(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.FLOAT,d)};
 let s=${process.argv[3]||99};const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff};
 const ptr=(t,x,y,o={})=>(t==='pointermove'?canvas:canvas).dispatchEvent(new PointerEvent(t,{bubbles:true,isPrimary:true,pointerId:1,pointerType:'mouse',clientX:x,clientY:y,...o}));
 const key=k=>canvas.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
 const by={};let shownPix=null,skipped=0,steps=0,worst=0,bad=[],idle={};let mx=160,my=284,last='';
 const step=(ms)=>{drawn=0;STEP(ms);steps++;if(drawn||!shownPix||shownPix.length!==canvas.width*canvas.height*4){if(!drawn){bad.push(['no paint, no picture',last]);} shownPix=ALL();}else skipped++;
   const keep=up;raw(FW,FH,skin);da(gl.TRIANGLES,0,3);const q=ALL();if(keep)raw(keep[0],keep[1],keep[2]);let m=0;for(let i=0;i<q.length;i++){const d=Math.abs(q[i]-shownPix[i]);if(d>m)m=d}if(m>worst)worst=m;{const k=sheets[0].foil[0];if([15,19,21].includes(k)){by[k]??=[0,0,0];by[k][0]=Math.max(by[k][0],m);by[k][1]++;by[k][2]+=!drawn}}if(m>1)bad.push([steps,sheets[0].foil[0],m,last])};
 for(const f of ${process.argv[4]||'[...Array(24).keys()]'}){PUT(f);last='put '+f;for(let i=0;i<4;i++)step(33);
  for(let a=0;a<9;a++){const r=a<6?a:(rnd()*8|0);
   if(r===0){last='move';for(let i=0;i<5;i++){mx=40+rnd()*240;my=80+rnd()*400;ptr('pointermove',mx,my);step(33)}}
   if(r===1){last='rest';for(let i=0;i<14;i++)step(100)}
   if(r===2){last='keys';for(let i=0;i<5;i++){key(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'][rnd()*4|0]);step(33)}}
   if(r===3){last='drag';ptr('pointerdown',270,470);for(let i=0;i<5;i++){ptr('pointermove',270-20*i,470-18*i);step(33)}ptr('pointerup',190,398);for(let i=0;i<5;i++)step(33)}
   if(r===4){last='toggle';calm=false;for(let i=0;i<3;i++)step(33);calm=true;for(let i=0;i<4;i++)step(33)}
   if(r===5){last='rescale';scale=scale>.9?.7:.91;size();step(33);step(33)}
   if(r===6){last='next';key('Enter');for(let i=0;i<4;i++)step(33)}
   if(r===1&&[15,19,21].includes(sheets[0].foil[0])){last='long rest, pointer on it';for(let i=0;i<150;i++)step(14+rnd()*40)}
   if(r===7){last='leave';mouse.x=null;for(let i=0;i<10;i++)step(200)}
  }
  mouse.x=null;for(let i=0;i<25;i++)step(200);let n=0;for(let i=0;i<10;i++){step(33);n+=drawn>0}idle[f+'/'+sheets[0].foil[0]]=n;}
 return JSON.stringify({by,steps,skipped,worst,bad:bad.length,first:bad.slice(0,12),stillPaintingWhenIdle:Object.entries(idle).filter(x=>x[1])})})()`)); console.log('errors',p.errors); await p.close(); process.exit(0);
