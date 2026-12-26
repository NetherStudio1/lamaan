// Takes two pictures from the finished page once it has been built:
//   public/img/hero.jpg   shown while the 3D loads, and instead of it on phones without WebGL
//   public/img/share.jpg  the preview people see when the link is shared
// It opens the page in Chrome, turns the studio lights on, then waits for a clean frame.
import {chromium} from 'playwright-core';import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2'},sv=http.createServer((q,r)=>{const f=path.join('public',q.url.split('?')[0].replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(e?'':d)})}).listen(8123);
fs.mkdirSync('public/img',{recursive:true});
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const at=(p,s)=>p.evaluate(s=>{document.documentElement.style.scrollBehavior='auto';const c=document.querySelector('#'+s);scrollTo(0,c.offsetTop+c.offsetHeight/2-innerHeight/2);window.__e._t.set(window.__e.I[s])},s);
const open=async(w,h)=>{const p=await b.newPage({viewport:{width:w,height:h}});p.setDefaultTimeout(180000);await p.goto('http://localhost:8123/?en',{waitUntil:'domcontentloaded'});await p.waitForFunction('window.__e');await p.evaluate('window.__e._t.lights()');return p};
let p=await open(1120,630);await p.addStyleTag({content:'header,main,footer,body::before{visibility:hidden!important}'});await p.evaluate('window.__e._t.sg.scale.setScalar(.0001)');await p.waitForTimeout(30000);await p.screenshot({path:'public/img/hero.jpg',type:'jpeg',quality:66,timeout:180000});await p.close();
p=await open(1200,630);await at(p,'wrap');await p.waitForTimeout(30000);await p.evaluate("document.querySelector('[data-c=\"1\"]').click()");await p.waitForFunction('window.__e._t.U.uSweep.value<-1.1',null,{polling:50});await p.screenshot({path:'public/img/share.jpg',type:'jpeg',quality:82,timeout:180000});
await b.close();sv.close();
