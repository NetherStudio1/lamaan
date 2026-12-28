// Turns the original 911 model into the one the site uses: badges, lettering and plates off, materials named the way main.js expects.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {prune,weld,simplify} from '@gltf-transform/functions';import {MeshoptSimplifier} from 'meshoptimizer';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),d=await io.read(process.argv[2]||'car-src.glb'),r=d.getRoot();
for(const n of r.listNodes())if(/^(Plane|Plane\.00[23456]|boot\.007|boot\.011)(_\d+)*$/.test(n.getName().replace(/\.(\d)/,'.$1')))n.dispose();
const mk=r.listMaterials().find(m=>m.getName()==='tex_shiny').clone().setName('Signallight').setBaseColorFactor([1,.4,.1,1]);for(const n of r.listNodes())if(/^bumper_front\.009/.test(n.getName())&&n.getMesh())for(const p of n.getMesh().listPrimitives())p.setMaterial(mk);
const N={paint:'Paint',window:'Glass',plastic:'Trim',full_black:'Under',silver:'Rim1',rubber:'Tireside','Material.001':'Brake',lights:'Headlight',glass:'Lens',tex_shiny:'Brakelight'};
for(const m of r.listMaterials()){m.setAlphaMode('OPAQUE');const n=N[m.getName()];if(n)m.setName(n);m.setBaseColorTexture(null).setEmissiveTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null);if(n!=='Tireside')m.setNormalTexture(null)}
await MeshoptSimplifier.ready;await d.transform(prune(),weld(),simplify({simplifier:MeshoptSimplifier,ratio:.5,error:.0004}),prune());await io.write('slim.glb',d);
