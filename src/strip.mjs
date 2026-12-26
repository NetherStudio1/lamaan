import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {prune} from '@gltf-transform/functions';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),d=await io.read('car-src.glb'),r=d.getRoot();
for(const m of r.listMeshes())for(const p of m.listPrimitives())p.setExtension('KHR_materials_variants',null);
for(const e of r.listExtensionsUsed())if(/variants|iridescence|transmission/.test(e.extensionName))e.dispose();
for(const n of r.listNodes())if(/License|SteeringEmblem/.test(n.getName()))n.dispose();
for(const m of r.listMaterials()){m.setBaseColorTexture(null).setEmissiveTexture(null);if(!/Tire|Interior|Mechanical/.test(m.getName()))m.setNormalTexture(null)}
await d.transform(prune());await io.write('slim.glb',d);
