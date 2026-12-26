import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {MeshBVH,acceleratedRaycast} from 'three-mesh-bvh';
T.Mesh.prototype.raycast=acceleratedRaycast;
const $=q=>document.querySelector(q),root=document.documentElement,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=matchMedia('(max-width:760px)').matches;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
export async function start(api){
 const cv=$('#gl'),R=new T.WebGLRenderer({canvas:cv,antialias:small,powerPreference:'high-performance'});
 let dpr=Math.min(devicePixelRatio,small?1.6:1.5);R.setPixelRatio(dpr);R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.setClearColor(0x050507);
 const S=new T.Scene();S.background=new T.Color(0x040405);S.fog=new T.Fog(0x040405,8,17);const cam=new T.PerspectiveCamera(30,1,.05,60);
 // studio: strip lights baked into the environment
 const E=new T.Scene(),strip=(x,y,z,w,h,d,i)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(i,i,i*1.03)}));m.position.set(x,y,z);E.add(m)};
 E.background=new T.Color(.012,.012,.015);for(const x of[-2.1,0,2.1])strip(x,4,0,.26,.04,11,26);strip(-7,1.7,0,.05,.5,9,7);strip(7,1.5,1,.05,.35,9,6);strip(0,1.6,9,7,.32,.05,8);strip(0,2.2,-9,6,.3,.05,7);
 const pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(E,.012,.1,40).texture;S.environmentIntensity=0;
 // dust lives in a small 3D grid around the car, so rubbing the paint cleans that spot
 const G=[40,20,64],N=G[0]*G[1]*G[2],data=new Uint8Array(N).fill(255),mask=new T.Data3DTexture(data,...G);mask.format=T.RedFormat;mask.minFilter=mask.magFilter=T.LinearFilter;mask.unpackAlignment=1;mask.needsUpdate=true;
 const lo=new T.Vector3(-1.45,-.05,-2.15),sz=new T.Vector3(2.9,1.45,4.8);
 const U={uMask:{value:mask},uLo:{value:lo},uSz:{value:sz},uDust:{value:0},uBead:{value:0},uC0:{value:new T.Color('#050608')},uC1:{value:new T.Color('#050608')},uSweep:{value:9}};
 const patch=(m,paint)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vN2;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vW.y=abs(vW.y);vN2=normalize(mat3(modelMatrix)*objectNormal);');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   precision highp sampler3D;varying vec3 vW;varying vec3 vN2;uniform sampler3D uMask;uniform vec3 uLo,uSz,uC0,uC1;uniform float uDust,uBead,uSweep;
   float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
   float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
   vec2 h22(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
   vec3 drop(vec2 p,float s,float k){vec2 g=p*s,i=floor(g);vec3 o=vec3(0);for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 c=i+vec2(a,b),r=h22(c);float rad=(.12+.33*r.x*r.x)*k;vec2 d=g-c-.25-.5*h22(c+7.);float l=length(d);if(l<rad&&r.y>.18)o=vec3(d/rad,1.);}return o;}
   float gD;`).replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
   {${paint?`float sw=smoothstep(uSweep-.012,uSweep+.012,vW.z+.12*sin(vW.x*2.+vW.y*3.));diffuseColor.rgb=mix(uC0,uC1,sw);`:''}
   float n=ns(vW*3.1)*.6+ns(vW*9.)*.28+ns(vW*70.)*.22;float m=texture(uMask,(vW-uLo)/uSz).r;m=smoothstep(.25,.75,m+(ns(vW*24.)-.5)*.25);
   gD=clamp(uDust*m*(.3+.38*max(vN2.y,0.)+.55*max(.5-vW.y,0.)+(n-.45)*.85),0.,.9);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.45,.36,.26)*(.62+.6*n),gD);diffuseColor.a=mix(diffuseColor.a,1.,gD);roughnessFactor=mix(roughnessFactor,1.,sqrt(gD));metalnessFactor*=1.-gD;}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance*=1.-gD*.8;${paint?'totalEmissiveRadiance+=vec3(1.3)*smoothstep(.03,0.,abs(vW.z+.12*sin(vW.x*2.+vW.y*3.)-uSweep));':''}`)
   .replace('#include <lights_physical_fragment>',`${paint?`if(uBead>.01){vec3 a=abs(vN2);vec2 q=a.y>a.x&&a.y>a.z?vW.xz:(a.x>a.z?vW.zy:vW.xy);vec3 d=drop(q,17.,uBead);if(d.z<.5)d=drop(q+3.7,42.,uBead);if(d.z>.5){vec3 w=a.y>a.x&&a.y>a.z?vec3(d.x,0.,d.y):(a.x>a.z?vec3(0.,d.y,d.x):vec3(d.x,d.y,0.));float e=dot(d.xy,d.xy);normal=normalize(normal+(viewMatrix*vec4(w,0.)).xyz*(.25+.75*e));roughnessFactor=.03;totalEmissiveRadiance+=vec3(1.5)*smoothstep(.3,.08,length(d.xy-vec2(-.3,.38)))+vec3(.10,.11,.12)*smoothstep(.45,1.,e)*(1.-smoothstep(.93,1.,e));
   #ifdef USE_CLEARCOAT
   clearcoatNormal=normal;
   #endif
   }}`:''}\n#include <lights_physical_fragment>
   #ifdef USE_CLEARCOAT
   material.clearcoat*=pow(1.-gD,3.);
   #endif`)};m.customProgramCacheKey=()=>'p'+!!paint};
 const L=new GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);
 const g=await L.loadAsync('car.glb',e=>api.load(e.loaded/(e.total||3e6))),car=g.scene;
 const hits=[],M={};car.updateMatrixWorld(true);const box=new T.Box3().setFromObject(car,true);car.position.y-=box.min.y;car.updateMatrixWorld(true);
 car.traverse(o=>{if(!o.isMesh)return;const n=o.material.name;if(!M[n]){let m=o.material;
   const P=(p)=>{const k=new T.MeshPhysicalMaterial({name:n,fog:false,normalMap:m.normalMap,aoMap:m.aoMap,...p});return k};
   if(n.startsWith('Paint'))m=P({roughness:.32,metalness:.25,clearcoat:1,clearcoatRoughness:.02});
   else if(n==='Glass')m=P({color:0x050607,roughness:.02,metalness:0,transparent:true,opacity:.62,clearcoat:1,clearcoatRoughness:0,depthWrite:false});
   else if(n==='Mirror')m=P({color:0xffffff,metalness:1,roughness:.02});
   else if(n==='Tireside'||n==='Tiretread')m=P({color:0x0b0b0c,roughness:.72});
   else if(n==='Rim1'||n==='Rim2')m=P({color:0x3a3b3e,metalness:1,roughness:.24});
   else if(n==='Brake')m=P({color:0xa3080c,roughness:.35,clearcoat:1});
   else if(n==='Disc')m=P({color:0x777777,metalness:1,roughness:.35});
   else if(n==='Headlight')m=P({color:0xffffff,emissive:0xeaf3ff,emissiveIntensity:4});
   else if(n==='Brakelight')m=P({color:0x500000,emissive:0xff0a0a,emissiveIntensity:1.2});
   else if(n==='Signallight')m=P({color:0x3a1500,emissive:0xff5a00,emissiveIntensity:.2});
   else if(n.startsWith('Interior 3'))m=P({color:0x8d1016,roughness:.6});
   else if(n==='Material_2')m=P({color:0x0a0a0b,roughness:.45});
   else m=P({color:m.color,roughness:m.roughness??.7,metalness:m.metalness??0});
   if(!/^Interior|Dash|Floormat|Panel/.test(n))patch(m,n.startsWith('Paint'));M[n]=m}
  o.material=M[n];if(n==='Glass')o.renderOrder=3;if(/^Paint|Glass|Material_2|Rim|Tire|Headlight/.test(n)){o.geometry.boundsTree=new MeshBVH(o.geometry);hits.push(o)}});
 S.add(car);const flip=new T.Group();if(!small){const k=car.clone();k.traverse(o=>{if(o.isMesh&&/Headlight|Glass/.test(o.material.name))o.visible=false});flip.add(k);flip.scale.y=-1;S.add(flip)}
 // surface cells, used for the "% clean" counter
 const surf=new Set(),v=new T.Vector3(),cell=p=>[0,1,2].map(i=>Math.floor((p.getComponent(i)-lo.getComponent(i))/sz.getComponent(i)*G[i]));
 for(const o of hits)if(/^Paint|Glass/.test(o.material.name)){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i+=2){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);const[c,d,e]=cell(v);if(c>=0&&d>=0&&e>=0&&c<G[0]&&d<G[1]&&e<G[2]&&v.y>.3)surf.add(c+G[0]*(d+G[1]*e))}}
 const wipe=(p,r)=>{const c=cell(p),k=sz.toArray().map((s,i)=>Math.ceil(r/s*G[i]));for(let z=Math.max(0,c[2]-k[2]);z<=Math.min(G[2]-1,c[2]+k[2]);z++)for(let y=Math.max(0,c[1]-k[1]);y<=Math.min(G[1]-1,c[1]+k[1]);y++)for(let x=Math.max(0,c[0]-k[0]);x<=Math.min(G[0]-1,c[0]+k[0]);x++){const d=Math.hypot((x-c[0])*sz.x/G[0],(y-c[1])*sz.y/G[1],(z-c[2])*sz.z/G[2])/r;if(d<1){const i=x+G[0]*(y+G[1]*z);data[i]=Math.min(data[i],255*ease(clamp((d-.55)/.45)))}}mask.needsUpdate=true;count()};
 let pct=0,rinse=-9;const count=()=>{let s=0;for(const i of surf)s+=data[i];pct=1-s/255/surf.size;api.clean(pct)};
 const redust=()=>{data.fill(255);mask.needsUpdate=true;rinse=-9;count()};
 // floor
 const fm=new T.MeshStandardMaterial({color:0x08080a,roughness:.34,metalness:.2,transparent:!small,opacity:.94,envMapIntensity:.35}),fl=new T.Mesh(new T.CircleGeometry(20,48),fm);fl.rotation.x=-Math.PI/2;fl.renderOrder=1;S.add(fl);
 {const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d');x.filter='blur(14px)';x.fillStyle='#000';x.beginPath();x.roundRect(26,26,76,204,26);x.fill();const t=new T.CanvasTexture(c),m=new T.Mesh(new T.PlaneGeometry(3.4,5.7),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(0,.004,.24);m.renderOrder=2;S.add(m)}
 const lamp=new T.SpotLight(0xdfeaff,0,9,.5,.8,1.4);lamp.position.set(0,.55,2.4);lamp.target.position.set(0,0,7);S.add(lamp,lamp.target);
 // blowing sand
 const pn=small?350:900,pp=new Float32Array(pn*3);for(let i=0;i<pn;i++){pp[i*3]=mix(-6,6,Math.random());pp[i*3+1]=Math.random()**2*2.6;pp[i*3+2]=mix(-5,6,Math.random())}
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));const pmz=new T.PointsMaterial({color:0xc79a63,size:.018,transparent:true,opacity:0,depthWrite:false,fog:false}),sand=new T.Points(pg,pmz);sand.frustumCulled=false;S.add(sand);
 // camera stops, one per section: position, target, lens, horizontal shift on wide screens, vertical shift on phones
 const K=[[[-5.6,.62,6.9],[0,.5,.2],29,.2,-.12],[[-7.6,1.5,4.2],[0,.45,.15],29,.2,-.1],[[-1.5,1.2,4.9],[.15,.62,1.75],24,.17,-.13],[[6.6,.95,5.8],[0,.48,.2],29,.2,-.1],[[-4.6,1.25,1.1],[0,.86,-.2],27,.2,-.13],[[-8.6,.75,.6],[0,.12,.2],29,0,.2],[[5.4,.9,-6.8],[0,.5,-.1],29,.2,-.1]].map(k=>({p:new T.Vector3(...k[0]),t:new T.Vector3(...k[1]),f:k[2],x:k[3],y:k[4]}));
 let W=1,H=1,comp=null,bloom;const size=()=>{W=innerWidth;H=small?Math.max(innerHeight,screen.height*.8|0):innerHeight;H=cv.clientHeight||H;R.setSize(W,H,false);cam.aspect=W/H;if(comp)comp.setSize(W,H)};
 if(!small){const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});comp=new EffectComposer(R,rt);comp.setPixelRatio(dpr);comp.addPass(new RenderPass(S,cam));bloom=new UnrealBloomPass(new T.Vector2(4,4),.32,.6,1.15);comp.addPass(bloom);comp.addPass(new OutputPass())}
 size();addEventListener('resize',size);
 const secs=[...document.querySelectorAll('main>section')];const stage=()=>{const m=scrollY+innerHeight/2;let i=0;const c=secs.map(s=>s.offsetTop+s.offsetHeight/2);if(m<=c[0])return 0;for(;i<c.length-1&&m>c[i+1];i++);return i>=c.length-1?c.length-1:i+clamp((m-c[i])/(c[i+1]-c[i]))};
 const hold=s=>{const i=Math.floor(s),f=s-i;return i+ease(clamp((f-.18)/.64))};
 let cur=hold(stage()),mx=0,my=0,px=0,py=0,t0=performance.now(),last=t0,on=0,slow=0,fr=0,tint=.62,tintTo=.62;const ray=new T.Raycaster(),nd=new T.Vector2();ray.firstHitOnly=true;let lastHit=null;
 addEventListener('pointermove',e=>{mx=e.clientX/W-.5;my=e.clientY/innerHeight-.5;if(e.target!==cv||U.uDust.value<.35||cur<.55||cur>1.5)return lastHit=null;nd.set(e.clientX/W*2-1,1-e.clientY/H*2);ray.setFromCamera(nd,cam);const h=ray.intersectObjects(hits,false)[0];if(!h)return lastHit=null;const r=small?.3:.23;if(lastHit&&lastHit.distanceTo(h.point)<1.2){const n=Math.ceil(lastHit.distanceTo(h.point)/.1);for(let i=1;i<=n;i++)wipe(lastHit.clone().lerp(h.point,i/n),r)}else wipe(h.point,r);lastHit=h.point.clone()},{passive:true});
 const pick=c=>{U.uC0.value.copy(U.uC1.value);U.uC1.value.set(c);U.uSweep.value=2.7};U.uSweep.value=-9;
 const A=new T.Vector3(),B=new T.Vector3();
 const tick=now=>{requestAnimationFrame(tick);if(document.hidden)return void(last=now);const dt=Math.min(.05,(now-last)/1000);last=now;const goal=hold(stage());cur=calm?goal:mix(cur,goal,1-Math.exp(-dt*5));
  on=Math.min(1,on+dt/1.9);const fl2=on<.55?(Math.sin(on*70)>.35?on*.9:.03):ease(clamp((on-.5)/.5));S.environmentIntensity=mix(.02,.92,calm?1:fl2);
  const i=Math.min(K.length-1,Math.floor(cur)),j=Math.min(K.length-1,i+1),f=cur-i,a=K[i],b=K[j];A.lerpVectors(a.t,b.t,f);const pa=B.copy(a.p).sub(a.t),pb=b.p.clone().sub(b.t),sa=new T.Spherical().setFromVector3(pa),sb=new T.Spherical().setFromVector3(pb);let d=sb.theta-sa.theta;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;
  px=mix(px,mx,1-Math.exp(-dt*3));py=mix(py,my,1-Math.exp(-dt*3));const asp=W/H,far=asp<1.5?mix(1,1.9,clamp((1.5-asp)/1.04)):1,cl=mix(i===2||i===4?.62:1,j===2||j===4?.62:1,f);
  const sp=new T.Spherical(mix(sa.radius,sb.radius,f)*mix(1,far,asp<1.5?cl:1),clamp(mix(sa.phi,sb.phi,f)-(calm?0:py*.07),.3,1.53),sa.theta+d*f-(calm?0:px*.16)+(on<1&&!calm?(1-ease(on))*.35:0));
  cam.position.setFromSpherical(sp).add(A);cam.lookAt(A);cam.fov=mix(a.f,b.f,f);const wide=asp>1.15,dir=root.dir==='rtl'?-1:1;cam.setViewOffset(W,H,wide?-mix(a.x,b.x,f)*W*dir:0,wide?0:mix(a.y,b.y,f)*H,W,H);cam.updateProjectionMatrix();
  const near=k=>ease(clamp(1-Math.abs(cur-k)*1.7));U.uDust.value=mix(U.uDust.value,clamp(1.35-Math.abs(cur-1)*2.1),1-Math.exp(-dt*4));U.uBead.value=near(2);
  if(rinse>-3){rinse-=dt*2.6;let ch=0;for(let q=0;q<N;q++){const z=lo.z+(Math.floor(q/(G[0]*G[1]))+.5)/G[2]*sz.z;if(z>rinse&&data[q]){data[q]=0;ch=1}}if(ch){mask.needsUpdate=true;count()}}
  if(U.uSweep.value>-3)U.uSweep.value-=dt*2.9;tint=mix(tint,near(4)>.05?tintTo:.62,1-Math.exp(-dt*6));if(M.Glass)M.Glass.opacity=tint;if(M.Brakelight)M.Brakelight.emissiveIntensity=mix(1.2,7,near(6));if(M.Headlight)M.Headlight.emissiveIntensity=(on>.7||calm?4:.15);lamp.intensity=on>.7?6*(1-near(6)):0;
  pmz.opacity=calm?0:.75*clamp(1-Math.abs(cur-.75)*2.2);if(pmz.opacity>.01){const p=pg.attributes.position.array;for(let q=0;q<pn;q++){p[q*3]+=dt*(2.4+(q%7)*.5);p[q*3+1]+=Math.sin(now*.002+q)*dt*.12;if(p[q*3]>6)p[q*3]=-6}pg.attributes.position.needsUpdate=true}
  sand.visible=pmz.opacity>.01;comp?comp.render():R.render(S,cam);api.stage(Math.round(cur));
  if(on>=1&&fr<90){fr++;slow+=dt;if(fr===45&&slow/45>.034){dpr=Math.max(.8,dpr*.66);R.setPixelRatio(dpr);comp&&comp.setPixelRatio(dpr);flip.visible=false;size()}}};
 count();requestAnimationFrame(tick);root.classList.add('live');
 return{pick,tint:v=>tintTo=v,rinse:()=>rinse=2.7,redust,_t:{U,set:c=>cur=c,wipe,lights:()=>{on=1}}};
}
