// Makes the studio's own files from the finished site: nether-studio.pdf (the profile) and mail/banner.jpg (the picture on top of our emails).
import http from 'http';import fs from 'fs';import path from 'path';import {chromium} from 'playwright-core';
const dir=process.argv[2]||'public',src=process.argv[3]||'src/mail',T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml'},m=dir+'/mail';
fs.mkdirSync(m,{recursive:true});for(const f of fs.readdirSync(src))fs.copyFileSync(`${src}/${f}`,`${m}/${f}`);
const sv=http.createServer((q,r)=>{const f=path.join(dir,q.url.split('?')[0].replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(e?'':d)})}).listen(8124);
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),U='http://localhost:8124/';
const open=async(u,w,h,s)=>{const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:s});p.setDefaultTimeout(240000);await p.goto(U+u,{waitUntil:'domcontentloaded'});return p};
const frames=(p,n)=>p.evaluate(n=>new Promise(r=>{const f=()=>n--?requestAnimationFrame(f):r();f()}),n);
const shot=(p,n,q,clip)=>p.screenshot({path:`${m}/${n}.jpg`,type:'jpeg',quality:q,clip,timeout:240000});
const home=async(q,w,h,s)=>{const p=await open('?'+q,w,h,s);await p.waitForFunction('window.__e');await p.evaluate('window.__e._t.lights()');await frames(p,14);return p};
const at=async(u,s)=>{const p=await open(u,390,800,1.1);await p.waitForTimeout(1500);await p.addStyleTag({content:'html{scroll-behavior:auto!important}'});await p.evaluate(s=>document.querySelector(s).scrollIntoView({block:'center'}),s);await p.waitForTimeout(1500);return p};
let p=await home('en&shop=Nether%20Studio',1440,900,1.1);await shot(p,'x-car',84,{x:693,y:267,width:747,height:406});await p.close();
p=await home('en',1440,900,.75);await shot(p,'x-home',80);await p.close();
p=await home('ar',390,800,1.1);await shot(p,'x-m2',78);await p.close();
p=await at('work.html?en','.seat');await shot(p,'x-m1',72);await p.close();
p=await at('contact.html?en','.ct');await shot(p,'x-m3',78);await p.close();
p=await open('mail/banner.html',600,200,2);await p.waitForTimeout(800);await shot(p,'banner',82);await p.close();
p=await open('mail/profile.html',800,1100,1);await p.waitForTimeout(800);await p.pdf({path:dir+'/nether-studio.pdf',preferCSSPageSize:true,printBackground:true});
// the same two files for flower shops
const still=p=>p.evaluate(()=>{const B=window.__b;for(let i=0;i<70;i++)B.step(1e12,1,true);window.requestAnimationFrame=()=>0;B.spin(.1);B.step(1e12,0)});
const fl=async(q,w,h,s,go)=>{const p=await open('flowers/?'+q,w,h,s);await p.waitForFunction('window.__b');if(go)await p.evaluate(go);await still(p);await p.waitForTimeout(1200);return p};
p=await fl('en',1440,900,.75);await shot(p,'x-fhome',82);
fs.writeFileSync(m+'/x-bouquet.png',Buffer.from(await p.evaluate(()=>{const B=window.__b;B.wrap('#f3c3cf','#ffffff','#b01c3c');const I=(k,c,n)=>Array(n).fill([k,c]);return B.snap([...I('rose','#d81f3a',10),...I('gyp','#ffffff',4),...I('euca','#8fb39a',4)],1000,1000,{spin:.2}).toDataURL('image/png').split(',')[1]}),'base64'));await p.close();
p=await fl('en',390,800,1.1);await shot(p,'x-f1',80);await p.close();
p=await fl('ar',390,800,1.1,"document.querySelector('#sets li:nth-child(2) button').click()");await shot(p,'x-f2',80);await p.close();
p=await fl('en',390,800,1.1);await p.evaluate("document.querySelector('#sets').scrollIntoView({block:'center'})");await p.waitForTimeout(800);await shot(p,'x-f3',80);await p.close();
p=await open('mail/banner-flowers.html',600,200,2);await p.waitForTimeout(900);await shot(p,'flowers',84);await p.close();
p=await open('mail/profile-flowers.html',800,1100,1);await p.waitForTimeout(900);await p.pdf({path:dir+'/nether-studio-flowers.pdf',preferCSSPageSize:true,printBackground:true});
await b.close();sv.close();for(const f of fs.readdirSync(m))if(!['banner.jpg','flowers.jpg','x-bouquet.png'].includes(f))fs.unlinkSync(`${m}/${f}`);
