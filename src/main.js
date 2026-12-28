import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {blur} from './swirl.js';
import {MeshBVH,acceleratedRaycast} from 'three-mesh-bvh';
T.Mesh.prototype.raycast=acceleratedRaycast;
const $=q=>document.querySelector(q),root=document.documentElement,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=matchMedia('(max-width:760px)').matches;
const PL=[[-.256,2.275,0,-.12],[-.13,-2.118,Math.PI,-.2]];
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
export async function start(api){
 const cv=$('#gl'),R=new T.WebGLRenderer({canvas:cv,antialias:small,powerPreference:'high-performance'});
 let dpr=Math.min(devicePixelRatio,small?1.6:1.5);R.setPixelRatio(dpr);
 const S=new T.Scene();S.background=new T.Color(0x040405);S.fog=new T.Fog(0x040405,8,17);const cam=new T.PerspectiveCamera(30,1,.05,60);
 // studio: strip lights baked into the environment
 const E=new T.Scene(),strip=(x,y,z,w,h,d,i)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(i,i,i*1.03)}));m.position.set(x,y,z);E.add(m)};
 E.background=new T.Color(.012,.012,.015);for(const x of[-2.1,0,2.1])strip(x,4,0,.26,.04,11,26);strip(-7,1.7,0,.05,.5,9,7);strip(7,1.5,1,.05,.35,9,6);strip(0,1.6,9,7,.32,.05,8);strip(0,2.2,-9,6,.3,.05,7);
 const pm=new T.PMREMGenerator(R);const envD=pm.fromScene(E,.012,.1,40).texture;
 // daylight studio for the light theme: bright room, a few dark flags so black paint still has edges
 const E2=new T.Scene();{const m=(x,y,z,w,h,d,i)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(i,i,i)}));b.position.set(x,y,z);E2.add(b)};E2.background=new T.Color(.3,.31,.33);m(-1.6,4.4,0,1.3,.05,11,11);m(1.9,4.4,0,.8,.05,11,11);m(-8.5,2.4,2,.05,1,10,5);m(8.5,2.2,2,.05,1,10,5);m(0,2.4,9.4,8,.6,.05,4);m(0,-1.2,0,30,.05,30,.5);for(const x of[-3.4,3.4])m(x,4.6,0,.5,.05,11,.02);m(-9,1.1,0,.05,.7,14,.05);m(9,1.1,0,.05,.7,14,.05);}
 const envL=pm.fromScene(E2,.02,.1,40).texture;let LT=api.light();S.environmentIntensity=0;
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
   if(n.startsWith('Paint'))m=P({side:T.DoubleSide,roughness:.32,metalness:.25,clearcoat:1,clearcoatRoughness:.02});
   else if(n==='Glass')m=P({color:0x050607,roughness:.02,metalness:0,transparent:true,opacity:.62,clearcoat:1,clearcoatRoughness:0,depthWrite:false});
   else if(n==='Mirror')m=P({color:0xffffff,metalness:1,roughness:.02});
   else if(n==='Lens')m=P({color:0x0a0b0d,roughness:.03,transparent:true,opacity:.28,clearcoat:1,clearcoatRoughness:0,depthWrite:false});
   else if(n==='Trim')m=P({color:0x0b0b0c,roughness:.42});
   else if(n==='Under')m=P({color:0x040404,roughness:.95});
   else if(n==='Tireside'||n==='Tiretread')m=P({color:0x0b0b0c,roughness:.72});
   else if(n==='Rim1'||n==='Rim2')m=P({color:0x55575b,metalness:1,roughness:.22});
   else if(n==='Brake')m=P({color:0xa3080c,roughness:.35,clearcoat:1});
   else if(n==='Disc')m=P({color:0x777777,metalness:1,roughness:.35});
   else if(n==='Headlight')m=P({color:0xffffff,emissive:0xeaf3ff,emissiveIntensity:4});
   else if(n==='Brakelight')m=P({color:0x500000,emissive:0xff0a0a,emissiveIntensity:1.2});
   else if(n==='Signallight')m=P({color:0x3a1500,emissive:0xff5a00,emissiveIntensity:.2});
   else if(n.startsWith('Interior 3'))m=P({color:0x8d1016,roughness:.6});
   else if(n==='Material_2')m=P({color:0x0a0a0b,roughness:.45});
   else m=P({color:m.color,roughness:m.roughness??.7,metalness:m.metalness??0});
   if(!/^Interior|Dash|Floormat|Panel/.test(n))patch(m,n.startsWith('Paint'));M[n]=m}
  o.material=M[n];if(n==='Glass'||n==='Lens')o.renderOrder=3;if(/^Paint|Glass|Trim|Lens|Rim|Tire|Headlight/.test(n)){o.geometry.boundsTree=new MeshBVH(o.geometry);hits.push(o)}});
 // number plates carry the shop's own name
 const pc=document.createElement('canvas');pc.width=512;pc.height=112;const pt=new T.CanvasTexture(pc);pt.colorSpace=T.SRGBColorSpace;pt.anisotropy=8;{const m=new T.MeshPhysicalMaterial({map:pt,roughness:.4,fog:false,clearcoat:.5}),q=new T.PlaneGeometry(.5,.11);patch(m,0);for(const[y,z,r,t]of PL){const p=new T.Mesh(q,m);p.name='plate';p.position.set(0,y,z);p.rotation.set(t,r,0,'YXZ');car.add(p)}}
 S.add(car);const flip=new T.Group();if(!small){const k=car.clone();k.traverse(o=>{if(o.isMesh&&/Headlight|Glass|Lens/.test(o.material.name))o.visible=false});flip.add(k);flip.scale.y=-1;S.add(flip)}
 // surface cells, used for the "% clean" counter
 const surf=new Set(),v=new T.Vector3(),cell=p=>[0,1,2].map(i=>Math.floor((p.getComponent(i)-lo.getComponent(i))/sz.getComponent(i)*G[i]));
 for(const o of hits)if(/^Paint|Glass/.test(o.material.name)){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i+=2){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);const[c,d,e]=cell(v);if(c>=0&&d>=0&&e>=0&&c<G[0]&&d<G[1]&&e<G[2]&&v.y>.3)surf.add(c+G[0]*(d+G[1]*e))}}
 const wipe=(p,r)=>{const c=cell(p),k=sz.toArray().map((s,i)=>Math.ceil(r/s*G[i]));for(let z=Math.max(0,c[2]-k[2]);z<=Math.min(G[2]-1,c[2]+k[2]);z++)for(let y=Math.max(0,c[1]-k[1]);y<=Math.min(G[1]-1,c[1]+k[1]);y++)for(let x=Math.max(0,c[0]-k[0]);x<=Math.min(G[0]-1,c[0]+k[0]);x++){const d=Math.hypot((x-c[0])*sz.x/G[0],(y-c[1])*sz.y/G[1],(z-c[2])*sz.z/G[2])/r;if(d<1){const i=x+G[0]*(y+G[1]*z);data[i]=Math.min(data[i],255*ease(clamp((d-.55)/.45)))}}mask.needsUpdate=true;count()};
 let pct=0,rinse=-9;const count=()=>{let s=0;for(const i of surf)s+=data[i];pct=1-s/255/surf.size;api.clean(pct)};
 const redust=()=>{data.fill(255);mask.needsUpdate=true;rinse=-9;count()};
 // floor
 const fm=new T.MeshStandardMaterial({color:0x08080a,roughness:.34,metalness:.2,transparent:!small,opacity:.94,envMapIntensity:.35}),fl=new T.Mesh(new T.CircleGeometry(20,48),fm);fl.rotation.x=-Math.PI/2;fl.renderOrder=1;S.add(fl);
 let shadow;{const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d');x.filter='blur(14px)';x.fillStyle='#000';x.beginPath();x.roundRect(26,26,76,204,26);x.fill();const t=new T.CanvasTexture(c),m=new T.Mesh(new T.PlaneGeometry(3.4,5.7),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(0,.004,.24);m.renderOrder=2;S.add(m);shadow=m}
 const lamp=new T.SpotLight(0xdfeaff,0,9,.5,.8,1.4);lamp.position.set(0,.55,2.4);lamp.target.position.set(0,0,7);S.add(lamp,lamp.target);
 // blowing sand
 const pn=small?350:900,pp=new Float32Array(pn*3);for(let i=0;i<pn;i++){pp[i*3]=mix(-6,6,Math.random());pp[i*3+1]=Math.random()**2*2.6;pp[i*3+2]=mix(-5,6,Math.random())}
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));const pmz=new T.PointsMaterial({color:0xc79a63,size:.018,transparent:true,opacity:0,depthWrite:false,fog:false}),sand=new T.Points(pg,pmz);sand.frustumCulled=false;S.add(sand);
 // the shop's sign: stacked cut-outs so it has real depth, redrawn when the name, colour or logo changes
 const sg=new T.Group(),sc=document.createElement('canvas'),sb=document.createElement('canvas'),sf=document.createElement('canvas');sc.width=sb.width=1024;sc.height=sb.height=320;sf.width=256;sf.height=80;const st=new T.CanvasTexture(sc),sbt=new T.CanvasTexture(sb),sft=new T.CanvasTexture(sf);for(const t of[st,sbt,sft])t.colorSpace=T.SRGBColorSpace;st.anisotropy=8;
 const sgeo=new T.PlaneGeometry(4.6,1.4375),edge=new T.MeshBasicMaterial({map:sbt,transparent:true,fog:false,depthWrite:false}),face=new T.MeshBasicMaterial({map:st,transparent:true,fog:false,depthWrite:false}),halo=new T.MeshBasicMaterial({map:sft,transparent:true,fog:false,depthWrite:false});
 {const h=new T.Mesh(new T.PlaneGeometry(6.9,2.15),halo);h.position.z=-.16;h.renderOrder=-3;sg.add(h);for(let i=0;i<7;i++){const m=new T.Mesh(sgeo,edge);m.position.z=-.13+i*.018;m.renderOrder=-2;sg.add(m)}const f=new T.Mesh(sgeo,face);f.renderOrder=-1;sg.add(f)}
 sg.position.set(3.1,2.35,-3.9);sg.lookAt(-5.6,1.1,6.9);S.add(sg);if(small){sg.scale.setScalar(.84);sg.position.x=2.75}
 const pl2=new T.Mesh(new T.PlaneGeometry(9,6),new T.MeshBasicMaterial({map:(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.4,'#fff5');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})(),transparent:true,depthWrite:false,fog:false,opacity:.3}));pl2.rotation.x=-Math.PI/2;pl2.position.set(2.2,.006,-2.6);pl2.renderOrder=2;S.add(pl2);
 const sign=()=>{{const x=pc.getContext('2d');api.sign(x,512,112,'#111','#111');x.globalCompositeOperation='destination-over';x.fillStyle='#f1f1ee';x.fillRect(0,0,512,112);x.globalCompositeOperation='source-over';x.strokeStyle='#111';x.lineWidth=5;x.strokeRect(5,5,502,102);pt.needsUpdate=true}const a=api.accent(),q=new T.Color(a),x=sc.getContext('2d'),y=sb.getContext('2d'),z=sf.getContext('2d');api.sign(x,1024,320,LT?a:'#fff',a);y.globalCompositeOperation='source-over';api.sign(y,1024,320,a,a);y.globalCompositeOperation='source-atop';y.fillStyle=LT?'#0007':'#0004';y.fillRect(0,0,1024,320);z.clearRect(0,0,256,80);z.globalAlpha=LT?.35:.95;const t=document.createElement('canvas');t.width=1024;t.height=320;const u=t.getContext('2d');api.sign(u,1024,320,LT?'#000':a,LT?'#000':a);z.drawImage(blur(t,5),43,13,170,53);z.globalAlpha=1;st.needsUpdate=sbt.needsUpdate=sft.needsUpdate=true;pl2.material.color.copy(q);names()};
 // paint layers, pulled apart, with stones hitting the film on top
 const FW=new T.Group();FW.visible=false;S.add(FW);const SX=2.5,SZ=1.7,rr=(w,d,r)=>{const s=new T.Shape(),a=w/2,b=d/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return s};
 const slab=h=>{const g=new T.ExtrudeGeometry(rr(SX,SZ,.16),{depth:h,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,curveSegments:8});g.rotateX(-Math.PI/2);return g},PM=o=>new T.MeshPhysicalMaterial({fog:false,...o});
 const HU={uH:{value:Array.from({length:6},()=>new T.Vector3(9,9,-9))},uT:{value:0}},film=PM({color:0xeaf4ff,roughness:.04,clearcoat:1,clearcoatRoughness:.02,transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false});
 film.onBeforeCompile=s=>{Object.assign(s.uniforms,HU);const f=`uniform vec3 uH[6];uniform float uT;float dent(vec2 p){float y=0.;for(int i=0;i<6;i++){float a=uT-uH[i].z;if(a<0.||a>2.6)continue;float d=distance(p,uH[i].xy);y-=.13*exp(-d*d*42.)*exp(-a*2.1)*(.65+.35*cos(a*24.));y+=.03*sin(d*26.-a*15.)*exp(-d*3.2)*exp(-a*3.4);}return y;}\n`;s.vertexShader=f+s.vertexShader.replace('#include <beginnormal_vertex>','vec2 e=vec2(.02,0.);float d0=dent(position.xz);vec3 objectNormal=normalize(vec3(d0-dent(position.xz+e.xy),.02,d0-dent(position.xz+e.yx)));').replace('#include <begin_vertex>','vec3 transformed=position+vec3(0.,d0,0.);')};
 const colr=PM({color:0x050608,roughness:.35,metalness:.3,clearcoat:.4,envMapIntensity:.4}),LAY=[[.07,PM({color:0x8b8e93,metalness:1,roughness:.38})],[.03,PM({color:0x9b9a94,roughness:.95})],[.03,colr],[.03,PM({color:0xffffff,roughness:.03,clearcoat:1,transparent:true,opacity:.16,depthWrite:false})]].map(([h,m])=>{const g=new T.Group(),b=new T.Mesh(slab(h),m);g.add(b);g.h=h;FW.add(g);return g});
 {const g=new T.Group(),q=new T.PlaneGeometry(SX,SZ,small?56:90,small?38:60);q.rotateX(-Math.PI/2);const P=q.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),ax=Math.abs(x)-SX/2+.16,az=Math.abs(z)-SZ/2+.16;if(ax>0&&az>0){const l=Math.hypot(ax,az);if(l>.16){const k=.16/l;P.setX(i,Math.sign(x)*(SX/2-.16+ax*k));P.setZ(i,Math.sign(z)*(SZ/2-.16+az*k))}}}g.add(new T.Mesh(q,film));const rim=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rr(SX,SZ,.16).getPoints(10).map(p=>new T.Vector3(p.x,0,p.y)),true,'catmullrom',.01),160,.008,6,true),PM({color:0xffffff,roughness:.1,emissive:0xffffff,emissiveIntensity:.25,transparent:true,opacity:.75}));g.add(rim);g.rim=rim;g.h=0;FW.add(g);LAY.push(g)}
 const NM=[['Steel','حديد'],['Primer','أساس'],['Colour','لون'],['Clear coat','ورنيش'],['PPF','فيلم الحماية']],INK=['#111','#111','#fff','#fff','#fff'];LAY.forEach((g,i)=>{const c=document.createElement('canvas');c.width=640;c.height=112;g.tx=new T.CanvasTexture(c);g.tx.colorSpace=T.SRGBColorSpace;g.tx.anisotropy=8;const m=new T.Mesh(new T.PlaneGeometry(1.6,.28),new T.MeshBasicMaterial({map:g.tx,transparent:true,depthWrite:false,fog:false}));m.rotation.x=-Math.PI/2;m.position.set(0,g.h+.022,SZ/2-.2);m.renderOrder=6;g.lab=m;g.add(m);g.traverse(o=>{if(o.isMesh&&o!==m)o.renderOrder=i>2?i:0})});
 const names=()=>LAY.forEach((g,i)=>{const c=g.tx.image,x=c.getContext('2d'),a=api.ar(),k=LT&&i>2?'#111':i===2&&colr.color.getHSL({}).l>.4?'#111':INK[i];x.clearRect(0,0,640,112);x.font=a?'600 62px Alexandria':'600 expanded 62px Archivo';x.direction=a?'rtl':'ltr';x.fillStyle=i===4?api.accent():k;x.textAlign=a?'right':'left';x.fillText(NM[i][a?1:0],a?630:10,76);g.tx.needsUpdate=true;g.lab.position.x=a?SX/2-.94:-SX/2+.94});
 const rocks=[];{const q=new T.DodecahedronGeometry(1,0),m=PM({color:0x8a8378,roughness:.95,flatShading:true});for(let i=0;i<9;i++){const o=new T.Mesh(q,m);o.visible=false;o.v=new T.Vector3();o.w=new T.Vector3();FW.add(o);rocks.push(o)}}
 let hi=0,ftop=1.8,nextRock=0;const toss=(x,z)=>{const o=rocks.find(o=>!o.visible)||rocks[0],r=mix(.055,.105,Math.random());o.scale.set(r,r*mix(.7,1,Math.random()),r*mix(.8,1.1,Math.random()));o.r=r;o.position.set(x+.9,ftop+2.3,z-.5);o.v.set(-1.55,-1.6,.86);o.w.set(Math.random()*9,Math.random()*9,Math.random()*9);o.n=0;o.visible=true};
 // camera stops, one per section: position, target, lens, horizontal shift on wide screens, vertical shift on phones
 const KS={top:[[-5.6,.62,6.9],[0,.5,.2],29,.2,-.12,1],dust:[[-7.6,1.5,4.2],[0,.45,.15],29,.2,-.1,1],swirl:[[-4.5,1.6,5],[0,.6,.8],27,.1,-.1,1],ceramic:[[-1.5,1.2,4.9],[.15,.62,1.75],24,.17,-.13,.62],film:[[-1.5,3.5,5.6],[0,.86,0],27,.2,-.13,.8],wrap:[[6.6,.95,5.8],[0,.48,.2],29,.2,-.02,1],tint:[[-4.6,1.25,1.1],[0,.86,-.2],29,.27,-.13,.62],price:[[-8.6,.75,.6],[0,.12,.2],29,0,.2,1],visit:[[5.4,.9,-6.8],[0,.5,-.1],29,.2,-.1,1],yours:[[-4.6,1.0,7.6],[1.5,1.35,-1.6],30,.2,-.12,1]};
 // phones get their own angles, closer to nose-on, so the car fills the height
 if(small)Object.assign(KS,{top:[[-3.5,.85,7.4],[.45,.95,-.2],31,0,-.17,.86],dust:[[-4.9,1.7,5.6],[0,.5,.1],30,0,-.15,1],film:[[-1,4,5.4],[0,.85,0],31,0,-.15,.95],wrap:[[4.6,1.3,6.6],[0,.5,.2],30,0,-.0,.84],visit:[[4,1.2,-7],[0,.5,-.1],30,0,-.16,.86],yours:[[-3.2,1.05,7.8],[1.75,1.6,-2],33,0,-.15,.9]});
 const I={},ids=[...document.querySelectorAll('main>section')].map((e,i)=>(I[e.id]=i,e.id)),K=ids.map(i=>KS[i]).map(k=>({p:new T.Vector3(...k[0]),t:new T.Vector3(...k[1]),f:k[2],x:k[3],y:k[4],m:k[5]}));
 let W=1,H=1,comp=null,bloom;const size=()=>{W=innerWidth;H=small?Math.max(innerHeight,screen.height*.8|0):innerHeight;H=cv.clientHeight||H;R.setSize(W,H,false);cam.aspect=W/H;if(comp)comp.setSize(W,H)};
 if(!small){const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});comp=new EffectComposer(R,rt);comp.setPixelRatio(dpr);comp.addPass(new RenderPass(S,cam));bloom=new UnrealBloomPass(new T.Vector2(4,4),.32,.6,1.15);comp.addPass(bloom);comp.addPass(new OutputPass())}
 size();addEventListener('resize',size);
 const secs=[...document.querySelectorAll('main>section')];const stage=()=>{const m=scrollY+innerHeight/2;let i=0;const c=secs.map(s=>s.offsetTop+s.offsetHeight/2);if(m<=c[0])return 0;for(;i<c.length-1&&m>c[i+1];i++);return i>=c.length-1?c.length-1:i+clamp((m-c[i])/(c[i+1]-c[i]))};
 const hold=s=>{const i=Math.floor(s),f=s-i;return i+ease(clamp((f-.18)/.64))};
 let cur=hold(stage()),mx=0,my=0,px=0,py=0,t0=performance.now(),last=t0,on=0,slow=0,fr=0,tint=.62,tintTo=.62;const ray=new T.Raycaster(),nd=new T.Vector2();ray.firstHitOnly=true;let lastHit=null;
 addEventListener('pointermove',e=>{mx=e.clientX/W-.5;my=e.clientY/innerHeight-.5;if(e.target!==cv||U.uDust.value<.35||cur<I.dust-.45||cur>I.dust+.5)return lastHit=null;nd.set(e.clientX/W*2-1,1-e.clientY/H*2);ray.setFromCamera(nd,cam);const h=ray.intersectObjects(hits,false)[0];if(!h)return lastHit=null;const r=small?.3:.23;if(lastHit&&lastHit.distanceTo(h.point)<1.2){const n=Math.ceil(lastHit.distanceTo(h.point)/.1);for(let i=1;i<=n;i++)wipe(lastHit.clone().lerp(h.point,i/n),r)}else wipe(h.point,r);lastHit=h.point.clone()},{passive:true});
 cv.addEventListener('pointerdown',e=>{if(!FW.visible)return;nd.set(e.clientX/W*2-1,1-e.clientY/H*2);ray.setFromCamera(nd,cam);const p=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-ftop),new T.Vector3());if(p&&Math.abs(p.x)<SX/2&&Math.abs(p.z)<SZ/2){toss(p.x,p.z);nextRock=performance.now()+1800}});
 const veil=$('#veil'),sun=$('#sun');
 const pick=c=>{U.uC0.value.copy(U.uC1.value);U.uC1.value.set(c);colr.color.set(c);names();U.uSweep.value=2.7};U.uSweep.value=-9;
 const A=new T.Vector3(),B=new T.Vector3();
 const tick=now=>{requestAnimationFrame(tick);step(now)},step=now=>{if(document.hidden)return void(last=now);const dt=Math.min(.05,(now-last)/1000);last=now;const goal=hold(stage());cur=calm?goal:mix(cur,goal,1-Math.exp(-dt*5));
  on=Math.min(1,on+dt/1.9);const fl2=on<.55?(Math.sin(on*70)>.35?on*.9:.03):ease(clamp((on-.5)/.5));S.environmentIntensity=mix(.02,LT?1.02:.92,calm||LT?1:fl2);const near=k=>ease(clamp(1-Math.abs(cur-k)*1.7));let sgv;const lit=calm||LT?1:fl2;const sv=clamp(near(I.top)*1.6);sgv=sv>.01;face.opacity=lit*sv;edge.opacity=sv;halo.opacity=lit*sv*(LT?.8:1);face.color.setScalar(LT?1:mix(.25,1.45,lit));pl2.material.opacity=(LT?.05:lit*.26)*(.35+.65*sv);
  const i=Math.min(K.length-1,Math.floor(cur)),j=Math.min(K.length-1,i+1),f=cur-i,a=K[i],b=K[j];A.lerpVectors(a.t,b.t,f);const pa=B.copy(a.p).sub(a.t),pb=b.p.clone().sub(b.t),sa=new T.Spherical().setFromVector3(pa),sb=new T.Spherical().setFromVector3(pb);let d=sb.theta-sa.theta;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;
  px=mix(px,mx,1-Math.exp(-dt*3));py=mix(py,my,1-Math.exp(-dt*3));const asp=W/H,far=asp<1.5?mix(1,1.9,clamp((1.5-asp)/1.04)):1,cl=mix(a.m,b.m,f);
  const sp=new T.Spherical(mix(sa.radius,sb.radius,f)*mix(1,far,asp<1.5?cl:1),clamp(mix(sa.phi,sb.phi,f)-(calm?0:py*.07),.3,1.53),sa.theta+d*f-(calm?0:px*.16)+(on<1&&!calm?(1-ease(on))*.35:0));
  cam.position.setFromSpherical(sp).add(A);cam.lookAt(A);cam.fov=mix(a.f,b.f,f);const wide=asp>1.15,dir=root.dir==='rtl'?-1:1;cam.setViewOffset(W,H,wide?-mix(a.x,b.x,f)*W*dir:0,wide?0:mix(a.y,b.y,f)*H,W,H);cam.updateProjectionMatrix();
  U.uDust.value=mix(U.uDust.value,clamp(1.35-Math.abs(cur-I.dust)*2.1),1-Math.exp(-dt*4));U.uBead.value=near(I.ceramic);
  const inF=Math.abs(cur-I.film)<.5;sg.visible=sgv&&!inF;const vq=ease(clamp(1-Math.min(Math.abs(cur-I.film+.5),Math.abs(cur-I.film-.5))/.17));veil.style.opacity=vq;if(FW.visible!==inF){FW.visible=inF;for(const o of[car,flip,fl,shadow,pl2])o.visible=!inF;if(inF)for(const o of rocks)o.visible=false}
  if(inF){const e=calm?1:ease(clamp((.5-Math.abs(cur-I.film))/.36)),bob=calm?0:Math.sin(now*.0011)*.012;LAY.forEach((g,i)=>g.position.y=i*mix(.045,[0,.42,.42,.42,.44][i],e)+(i?LAY[0].h:0)+bob*i);ftop=LAY[4].position.y;FW.rotation.y=calm?0:Math.sin(now*.00035)*.07;HU.uT.value=now/1000;
   if(!calm&&e>.7&&now>nextRock){nextRock=now+mix(500,1300,Math.random());toss(mix(-.95,.95,Math.random()),mix(-.6,.45,Math.random()))}
   for(const o of rocks)if(o.visible){o.v.y-=9.8*dt*.7;o.position.addScaledVector(o.v,dt);o.rotation.x+=o.w.x*dt;o.rotation.y+=o.w.y*dt;const p=o.position,top=Math.abs(p.x)<SX/2&&Math.abs(p.z)<SZ/2;if(top&&o.v.y<0&&p.y<ftop+o.r&&p.y>ftop-.35){HU.uH.value[hi++%6].set(p.x,p.z,now/1000);p.y=ftop+o.r;o.v.y*=-mix(.42,.6,Math.random());o.v.x=o.v.x*.8+mix(-.5,.5,Math.random());o.v.z=o.v.z*.7+mix(-.2,.7,Math.random());o.w.multiplyScalar(1.3);o.n++}if(p.y<-1.6||o.n>5)o.visible=false}}
  if(rinse>-3){rinse-=dt*2.6;let ch=0;for(let q=0;q<N;q++){const z=lo.z+(Math.floor(q/(G[0]*G[1]))+.5)/G[2]*sz.z;if(z>rinse&&data[q]){data[q]=0;ch=1}}if(ch){mask.needsUpdate=true;count()}}
  if(U.uSweep.value>-3)U.uSweep.value-=dt*2.9;tint=mix(tint,near(I.tint)>.05?tintTo:.62,1-Math.exp(-dt*6));if(M.Glass)M.Glass.opacity=tint;if(M.Brakelight)M.Brakelight.emissiveIntensity=mix(.6,2.6,near(I.visit));if(M.Headlight)M.Headlight.emissiveIntensity=(on>.7||calm?4:.15);lamp.intensity=on>.7&&!LT&&!inF?6*(1-near(I.visit)):0;const sq=near(I.tint);sun.style.opacity=sq*(1-clamp((tint-.1)/.87)*.8);
  pmz.opacity=calm?0:.75*clamp(1-Math.abs(cur-I.dust+.25)*2.2);if(pmz.opacity>.01){const p=pg.attributes.position.array;for(let q=0;q<pn;q++){p[q*3]+=dt*(2.4+(q%7)*.5);p[q*3+1]+=Math.sin(now*.002+q)*dt*.12;if(p[q*3]>6)p[q*3]=-6}pg.attributes.position.needsUpdate=true}
  sand.visible=pmz.opacity>.01;root.classList.toggle('dk',under());if(covered())return void api.stage(Math.round(cur));comp?comp.render():R.render(S,cam);api.stage(Math.round(cur));
  if(on>=1&&fr<90){fr++;slow+=dt;if(fr===45&&slow/45>.034){dpr=Math.max(.8,dpr*.66);R.setPixelRatio(dpr);comp&&comp.setPixelRatio(dpr);flip.visible=false;size()}}};
 // the 2D paint panel covers the whole screen, so skip the 3D while it does
 const swp=$('#swirl'),under=()=>{const b=swp.getBoundingClientRect();return b.top<34&&b.bottom>34},covered=()=>{const b=swp.getBoundingClientRect();return b.top<=0&&b.bottom>=innerHeight};
 const theme=()=>{LT=api.light();S.environment=LT?envL:envD;const c=LT?0xe7e6e2:0x040405;S.background.set(c);S.fog.color.set(c);S.fog.near=LT?7:8;S.fog.far=LT?15:17;R.toneMapping=LT?T.NeutralToneMapping:T.ACESFilmicToneMapping;R.toneMappingExposure=LT?1:1.05;R.setClearColor(c);fm.color.set(LT?0xc9c8c4:0x08080a);fm.roughness=LT?.5:.34;fm.metalness=LT?0:.2;fm.envMapIntensity=LT?1.25:.35;fm.opacity=LT?.9:.94;shadow.material.opacity=LT?.55:1;if(bloom)bloom.enabled=!LT;sign();step(performance.now())};
 count();theme();requestAnimationFrame(tick);root.classList.add('live');
 return{pick,brand:sign,theme,toss,I,tint:v=>tintTo=v,rinse:()=>rinse=2.7,redust,_t:{U,sg,pl2,K,R,S,rocks,HU,set:c=>cur=c,wipe,lights:()=>{on=1}}};
}
