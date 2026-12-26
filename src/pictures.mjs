// Takes the loading picture and the link preview from the finished page.
import {chromium} from 'playwright-core';import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css'},sv=http.createServer((q,r)=>{const f=path.join('public',q.url.split('?')[0].replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(e?'':d)})}).listen(8123);
fs.mkdirSync('public/img',{recursive:true});
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const at=(p,s)=>p.evaluate(s=>{document.documentElement.style.scrollBehavior='auto';const c=document.querySelectorAll('main>section')[s];scrollTo(0,c.offsetTop+c.offsetHeight/2-innerHeight/2);window.__e._t.set(s)},s);
const open=async(w,h)=>{const p=await b.newPage({viewport:{width:w,height:h}});p.setDefaultTimeout(240000);await p.goto('http://localhost:8123/',{waitUntil:'domcontentloaded'});await p.waitForFunction('window.__e');return p};
const lit=async p=>{await p.waitForFunction('window.__e._t.lit()',null,{polling:300});await p.waitForTimeout(4000)};
let p=await open(1120,630);await p.addStyleTag({content:'header,main,footer,body::before{visibility:hidden!important}'});await lit(p);await p.screenshot({path:'public/img/hero.jpg',type:'jpeg',quality:66});await p.close();
p=await open(1200,630);await at(p,3);await lit(p);await p.click('[data-c="1"]');await p.waitForFunction('window.__e._t.U.uSweep.value<-.9',null,{polling:30});await p.screenshot({path:'public/img/share.jpg',type:'jpeg',quality:82});
await b.close();sv.close();
