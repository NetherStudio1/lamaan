// Draws the before and after pictures of a quilted leather seat.
// Runs in the browser from pictures.mjs, one pixel at a time, so nothing here is a photo.
window.seat=(dirty,W=1200,H=900)=>{
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
 let seed=7;const R=()=>{seed=seed*16807%2147483647;return seed/2147483647},cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
 const G=new Float32Array(65536).map(()=>R()),n2=(u,v)=>{const i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,a=f*f*(3-2*f),b=g*g*(3-2*g),k=(p,q)=>G[((q&255)<<8)|(p&255)];return mix(mix(k(i,j),k(i+1,j),a),mix(k(i,j+1),k(i+1,j+1),a),b)},fb=(u,v)=>n2(u,v)*.5+n2(u*2.1,v*2.1)*.28+n2(u*4.3,v*4.3)*.15+n2(u*8.7,v*8.7)*.07;
 const S=W/5.2,ht=(X,Y)=>{const u=(X+Y*1.12)/S,v=(X-Y*1.12)/S,a=Math.abs(Math.sin(Math.PI*u)),b=Math.abs(Math.sin(Math.PI*v));return Math.pow(a*b,.42)*46+fb(X/5.5,Y/5.5)*1.5+n2(X/2.3,Y/2.3)*.5+fb(X/70,Y/60)*7};
  const im=x.createImageData(W,H),d=im.data,rows=[new Float32Array(W+1),new Float32Array(W+1)];const row=(r,y)=>{for(let i=0;i<=W;i++)r[i]=ht(i,y)};row(rows[0],0);
  for(let y=0;y<H;y++){row(rows[1],y+1);const[r0,r1]=rows;for(let i=0;i<W;i++){const h=r0[i],nx=-(r0[i+1]-h),ny=-(r1[i]-h),l=1/Math.hypot(nx,ny,1),a=nx*l,b=ny*l,c=l;
   const u=(i+y*1.12)/S,v=(i-y*1.12)/S,seam=Math.min(Math.abs(u-Math.round(u)),Math.abs(v-Math.round(v)))*S*.67,ao=ss(-6,34,seam)*.62+.38;
   const df=cl(a*-.42+b*-.62+c*.66),k=cl(a*-.24+b*-.42+c*.875),sp=Math.pow(k,46)*.62+Math.pow(k,9)*.13,fall=1.12-.62*Math.hypot(i/W-.36,(y/H-.3)*.8);
   let r=164,g=78,bl=34;let s=sp;const tone=.86+.28*fb(i/160,y/150);r*=tone;g*=tone;bl*=tone;
   if(dirty){const dust=cl(ss(26,2,seam)*.75+ss(.42,.7,fb(i/120+9,y/110))*.62+ss(.5,.74,fb(i/16,y/16))*.22)*.86;const st=ss(.56,.66,fb(i/210+31,y/190+12))*.55;r=mix(r*.72,150,dust);g=mix(g*.74,132,dust);bl=mix(bl*.8,106,dust);r*=1-st*.62;g*=1-st*.6;bl*=1-st*.5;const q=Math.hypot(i-W*.63,(y-H*.5)*1.06)+fb(i/40,y/40)*16,rg=Math.exp(-Math.pow((q-W*.095)/7,2))*.72+ss(W*.095,W*.07,q)*.24;r*=1-rg*.78;g*=1-rg*.8;bl*=1-rg*.76;s*=.13*(1-dust*.7)}
   const e=df*ao*1.12*fall+.09*ao,o=(y*W+i)*4;d[o]=cl(r*e+255*s*fall,0,255);d[o+1]=cl(g*e+236*s*fall,0,255);d[o+2]=cl(bl*e+208*s*fall,0,255);d[o+3]=255}rows.reverse()}
  x.putImageData(im,0,0);
  // stitches follow both directions of the quilt
  const th=dirty?['#7d6a52','#2a1a10']:['#f0d9b4','#3a1a0c'];x.lineCap='round';for(const q of[1,-1])for(let k=-14;k<16;k++){const L=(y,o)=>[k*S-q*y*1.12+o,y];for(let y=-10;y<H+10;y+=17){for(const o of[-6,6]){const[a,b]=L(y,o),[c,e]=L(y+9.5,o);if(a<-20||a>W+20)continue;x.strokeStyle=th[1]+'aa';x.lineWidth=5;x.beginPath();x.moveTo(a+1,b+2);x.lineTo(c+1,e+2);x.stroke();x.strokeStyle=th[0];x.lineWidth=2.8;x.beginPath();x.moveTo(a,b);x.lineTo(c,e);x.stroke()}}}
  if(dirty)for(let i=0;i<900;i++){const a=R()*W,b=R()*H,r=.8+R()*R()*3.4;x.fillStyle='#0007';x.beginPath();x.ellipse(a+1,b+1.6,r,r*.8,R()*3,0,7);x.fill();x.fillStyle=R()<.6?'#cdb48a':'#8f7a5c';x.beginPath();x.ellipse(a,b,r,r*.75,R()*3,0,7);x.fill()}
 return cv.toDataURL('image/jpeg',.74).split(',')[1]};
