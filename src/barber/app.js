import {make} from './head.js';
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],H=document.documentElement,Q=new URLSearchParams(location.search);
const NAME=(Q.get('shop')||'').trim().slice(0,40),HEX=/^[0-9a-f]{6}$/i.test(Q.get('c')||'')?'#'+Q.get('c'):'#e0a526';
const UK=Q.has('uk'),K=n=>UK?Math.max(1,Math.round(n*0.4)):n,CU=UK?'£':'AED ';let ar=Q.has('ar')||(!Q.has('en')&&(navigator.language||'').startsWith('ar'));
const t=(e,a)=>ar?a:e,shop=()=>NAME||t('Mashat','مشط'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const lum=[1,3,5].map(i=>parseInt(HEX.slice(i,i+2),16)/255).map(v=>v<.04?v/12.9:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);H.style.setProperty('--ac',HEX);H.style.setProperty('--on',lum>.2?'#121212':'#fff');
const STY=[['full','Overgrown','طويل'],['fade','Skin fade','فيد'],['taper','Taper','تدريج'],['crop','Crop','كروب'],['buzz','Buzz','قصير جداً']];
const SV=[['cut','Haircut','قص الشعر',50,30],['beard','Beard trim','تحديد اللحية',30,20],['shave','Hot towel shave','حلاقة بالمنشفة الساخنة',45,30],['kids',"Kids' haircut",'قص شعر الأطفال',35,25],['wash','Wash and style','غسيل وتصفيف',25,15],['face','Facial','تنظيف البشرة',90,40]];
if(UK){ar=false;$('#lg').hidden=true;$$('[data-e]').forEach(e=>{const v={'AED ':'£','AED 20':'£'+K(20),'Saturday to Thursday':'Monday to Saturday','Friday':'Sunday','2 pm to 11 pm':'11 am to 5 pm','2 pm to midnight':'11 am to 5 pm','9 am to 11 pm':'9 am to 6 pm','10 am to 11 pm':'9 am to 7 pm','Order by 4 pm, delivered tonight.':'Order by 1 pm, delivered today.'}[e.dataset.e];if(v)e.dataset.e=v})}
SV.forEach(s=>s[3]=K(s[3]));
const HR=['10:00','11:30','13:00','16:30','18:00','19:30','21:00','22:30'],S={sty:'full',own:false,sv:new Set(['cut']),day:0,hr:4};
const days=[...Array(6)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()+i);return d}),dn=(d,i)=>i===0?t('Today','اليوم'):i===1?t('Tomorrow','غداً'):d.toLocaleDateString(ar?'ar-AE':'en-GB',{weekday:'long'}),dt=d=>d.toLocaleDateString(ar?'ar-AE-u-nu-latn':'en-GB',{day:'numeric',month:'short'}),hh=h=>{const[a,b]=h.split(':').map(Number);return`${(a+11)%12+1}:${String(b).padStart(2,'0')} ${a<12?t('am','ص'):t('pm','م')}`};
let B;try{B=make($('#c'),{n:innerWidth<800?13000:20000,w:innerWidth<800?.02:.016,lite:innerWidth<800});B.accent(HEX)}catch(e){H.classList.add('flat')}
const sty=()=>S.own?t('My own cut','قصّتي الخاصة'):t(...STY.find(s=>s[0]===S.sty).slice(1));
const draw=()=>{$$('#st button').forEach((b,i)=>b.setAttribute('aria-pressed',!S.own&&i>0&&STY[i][0]===S.sty));$$('#sv input').forEach(i=>i.checked=S.sv.has(i.value));$$('#dy button').forEach((b,i)=>b.setAttribute('aria-pressed',i===S.day));$$('#hr button').forEach((b,i)=>b.setAttribute('aria-pressed',i===S.hr));
  const l=SV.filter(s=>S.sv.has(s[0])),p=l.reduce((a,s)=>a+s[3],0),m=l.reduce((a,s)=>a+s[4],0);$('#sum').textContent=p;$('#inf').textContent=l.length?`${dn(days[S.day],S.day)}${ar?'، ':', '}${hh(HR[S.hr])}${ar?'، ':', '}${m} ${t('min','دقيقة')}`:t('Pick a service first','اختر خدمة أولاً');
  const g=$('#go');g.classList.toggle('off',!l.length);g.href=l.length?'https://wa.me/?text='+encodeURIComponent(`${t(`Hi ${shop()}, I'd like to book:`,`مرحباً ${shop()}، أريد الحجز:`)}\n${l.map(s=>t(s[1],s[2])).join('\n')}\n${dn(days[S.day],S.day)} ${dt(days[S.day])}${ar?'، ':', '}${hh(HR[S.hr])}${S.own||S.sty!=='full'?`\n${t('Style: ','القصة: ')}${sty()}`:''}\n${t(CU+p,`${p} درهماً`)}`):'#book'};
const lang=()=>{H.lang=ar?'ar':'en';H.dir=ar?'rtl':'ltr';$$('[data-e]').forEach(e=>e.textContent=ar?e.dataset.a:e.dataset.e);$$('.nm').forEach(e=>e.textContent=shop());document.title=shop()+t(' | Book the chair',' | احجز كرسيك');$('#lg').textContent=ar?'English':'العربية';$('#lg').lang=ar?'en':'ar';
  $('#credit').textContent=t(`A sample made for ${shop()} by Nether Studio. It isn't their official site, and the prices are examples.`,`نموذج صمّمه Nether Studio لصالون ${shop()}. ليس موقعه الرسمي، والأسعار أمثلة.`);
  $('#st').innerHTML=STY.map(s=>`<button data-k="${s[0]}">${s[0]==='full'?t('Grow it back','أعد الشعر'):t(s[1],s[2])}</button>`).join('');
  $('#sv').innerHTML=SV.map(s=>`<label><input type="checkbox" value="${s[0]}"><i></i><b>${t(s[1],s[2])}</b><span>${s[4]} ${t('min','دقيقة')}</span><em>${t(CU+s[3],`${s[3]} درهماً`)}</em></label>`).join('');
  $('#dy').innerHTML=days.map((d,i)=>`<button data-i="${i}">${dn(d,i)}<small>${dt(d)}</small></button>`).join('');$('#hr').innerHTML=HR.map((h,i)=>`<button data-i="${i}">${hh(h)}</button>`).join('');draw()};
$('#lg').onclick=()=>{ar=!ar;const q=new URLSearchParams(location.search);q.delete('ar');q.delete('en');const r=q.toString();history.replaceState(0,'',`?${ar?'ar':'en'}${r?'&'+r:''}`);lang()};
$('#sv').onchange=e=>{e.target.checked?S.sv.add(e.target.value):S.sv.delete(e.target.value);draw()};$('#dy').onclick=e=>{const b=e.target.closest('button');if(b){S.day=+b.dataset.i;draw()}};$('#hr').onclick=e=>{const b=e.target.closest('button');if(b){S.hr=+b.dataset.i;draw()}};
let demo=!calm,DT=0;const stop=()=>{if(demo){demo=false;B&&B.hold(null)}};
$('#st').onclick=e=>{const b=e.target.closest('button');if(!b||!B)return;stop();S.sty=b.dataset.k;S.own=false;B.style(S.sty);draw()};
if(B){const c=$('#c'),gu=$('#gu');gu.oninput=()=>{stop();B.guard(+gu.value);$('#gn').textContent=gu.value};B.guard(1);
  let m=null,px=0,py=0;const go=(x,y)=>{const h=B.hit(x,y);B.hold(h);if(h)B.cut(h.l)};
  c.addEventListener('pointerdown',e=>{stop();c.setPointerCapture(e.pointerId);const h=B.hit(e.clientX,e.clientY);m=h?'cut':'turn';px=e.clientX;py=e.clientY;if(h){H.classList.add('used');go(px,py)}});
  c.addEventListener('pointermove',e=>{if(m==='turn'){B.push((e.clientX-px)*.0011);px=e.clientX}else if(m==='cut'){const d=Math.hypot(e.clientX-px,e.clientY-py),n=Math.max(1,Math.min(6,Math.ceil(d/14)));for(let i=1;i<=n;i++)go(px+(e.clientX-px)*i/n,py+(e.clientY-py)*i/n);px=e.clientX;py=e.clientY}});
  for(const n of['pointerup','pointercancel'])c.addEventListener(n,()=>{if(m==='cut'){B.hold(null);if(B.cuts>60&&!S.own){S.own=true;draw()}}m=null});
  $('#tl').onclick=()=>{stop();B.push(-.085)};$('#tr').onclick=()=>{stop();B.push(.085)};
  addEventListener('resize',B.size);let on=true,l=0;new IntersectionObserver(e=>on=e[0].isIntersecting).observe(c);
  const f=n=>{const d=Math.min(3,(n-l)/16.7||1);l=n;if(on){if(demo){DT+=d;const k=(DT-50)/95;if(k>0&&k<1){const b=c.getBoundingClientRect();const w=Math.min(b.width,b.height*.86);go(b.left+b.width/2-w*.085+Math.sin(k*3)*w*.02,b.top+b.height*(.36-.27*k))}else if(k>=1)stop()}B.step(d)}requestAnimationFrame(f)};requestAnimationFrame(f)}
lang();window.__b=B;window.__s=S;window.__stop=stop;
