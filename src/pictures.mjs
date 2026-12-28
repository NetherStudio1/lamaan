// Takes every picture the site needs from its own 3D car, once the pages have been built:
//   img/hero.jpg   shown while the 3D loads, and instead of it on phones without WebGL
//   img/share.jpg  the preview people see when the link is shared
//   the rest       before and after pairs, the six colours and the side views for the Work and About pages
import http from 'http';import fs from 'fs';import path from 'path';import {chromium} from 'playwright-core';
const dir=process.argv[2]||'public',only=process.argv[3]?.split(','),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2'},sv=http.createServer((q,r)=>{const f=path.join(dir,q.url.split('?')[0].replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(e?'':d)})}).listen(8123);
fs.mkdirSync(dir+'/img',{recursive:true});
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),want=n=>!only||only.includes(n);
const open=async(w,h)=>{const p=await b.newPage({viewport:{width:w,height:h}});p.setDefaultTimeout(180000);await p.goto('http://localhost:8123/?en',{waitUntil:'domcontentloaded'});await p.waitForFunction('window.__e');await p.evaluate('window.__e._t.lights()');return p};
const frames=(p,n)=>p.evaluate(n=>new Promise(r=>{const f=()=>n--?requestAnimationFrame(f):r();f()}),n);
// go to a section of the home page, optionally from another angle and in another colour
const at=async(p,s,k,c,n=5)=>{await p.evaluate(([s,k,c])=>{const e=window.__e,t=e._t,i=e.I[s];document.documentElement.style.scrollBehavior='auto';const q=document.querySelector('#'+s);scrollTo(0,q.offsetTop+q.offsetHeight/2-innerHeight/2);t.set(i);if(k){t.K[i].p.set(...k[0]);t.K[i].t.set(...k[1]);t.K[i].f=k[2];t.K[i].x=0;t.K[i].y=0}if(c){t.U.uC0.value.set(c);t.U.uC1.value.set(c)}},[s,k,c]);await frames(p,n)};
// shop names and colours change, so the stock pictures leave them out
const plain=p=>p.evaluate(()=>{const t=window.__e._t;t.sg.scale.setScalar(.0001);t.pl2.scale.setScalar(.0001);t.S.traverse(o=>{if(o.name==='plate')o.visible=false})});
const save=(p,n,q=80)=>p.screenshot({path:`${dir}/img/${n}.jpg`,type:'jpeg',quality:q,timeout:180000});
const bare='header,main,footer,body::before,#mn{visibility:hidden!important}';
let p;
if(want('hero')){p=await open(1120,630);await p.addStyleTag({content:bare});await plain(p);await frames(p,12);await save(p,'hero',66);await p.close()}
if(want('share')){p=await open(1200,630);await at(p,'wrap');await frames(p,8);await p.evaluate("document.querySelector('[data-c=\"1\"]').click()");await p.waitForFunction('window.__e._t.U.uSweep.value<-1.1',null,{polling:50});await save(p,'share',82);await p.close()}
if(want('seat')){p=await b.newPage();await p.addScriptTag({path:'src/stills.js'});for(const[n,d]of[['l-before',1],['l-after',0]])fs.writeFileSync(`${dir}/img/${n}.jpg`,Buffer.from(await p.evaluate(d=>window.seat(d),d),'base64'));await p.close()}
const BL='#050608',F=[[-4.6,1.05,6.3],[0,.55,.1],23],S=[[-8.4,.72,.15],[0,.62,.1],21],W=[[5.4,1,5.9],[0,.55,.1],23];
const set=async(w,h)=>{const p=await open(w,h);await p.addStyleTag({content:bare});await plain(p);await frames(p,12);return p};
if(want('set')){p=await set(1280,720);await at(p,'price',F,BL);await save(p,'f-clean');const C=[BL,'#7a0a10','#0b2a6b','#8d9196','#3d4427','#d9d6cd'];for(let i=0;i<6;i++){await at(p,'price',W,C[i],2);await save(p,'c'+i)}await at(p,'dust',F,BL,28);await save(p,'f-dust');await p.close()}
// the About page shows the side view across the whole screen, so it is larger
if(want('side')){p=await set(1920,1080);await at(p,'price',S,BL);await save(p,'s-clean');await at(p,'ceramic',S,BL);await save(p,'s-bead',72);await p.close()}
await b.close();sv.close();
