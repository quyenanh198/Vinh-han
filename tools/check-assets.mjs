// Offline asset gate: check actual tracked files without a browser or CDN.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {CHAMPS} from '../game/champs.js';
import {MOBS,ZONES} from '../game/data.js';
import {buildLayout} from '../game/layout.js';

// The copy of three.js in the repository must be exactly the published one.
export async function checkVendor(root=new URL('../game/vendor/three/',import.meta.url)){
  const m=JSON.parse(await readFile(new URL('manifest.json',root),'utf8'));
  for(const [f,q] of Object.entries(m.files))assert.equal(createHash('sha256').update(await readFile(new URL(f,root))).digest('hex'),q.sha256,'vendor file changed: '+f);
  return Object.keys(m.files).length;
}
export function validateGLB(buf,label='GLB'){
  assert.ok(buf.length>=20,label+': missing/truncated header');
  assert.equal(buf.toString('ascii',0,4),'glTF',label+': magic');
  assert.equal(buf.readUInt32LE(4),2,label+': version');
  assert.equal(buf.readUInt32LE(8),buf.length,label+': total length');
  const size=buf.readUInt32LE(12);
  assert.equal(buf.readUInt32LE(16),0x4e4f534a,label+': JSON chunk');
  assert.ok(size>0&&size%4===0&&20+size<=buf.length,label+': chunk length');
  const doc=JSON.parse(buf.toString('utf8',20,20+size));
  assert.equal(doc.asset?.version,'2.0',label+': asset version');
  assert.ok(Array.isArray(doc.meshes)&&doc.meshes.length,label+': meshes');
  assert.ok(Array.isArray(doc.animations)&&doc.animations.length,label+': animations');
  let offset=20+size;
  while(offset<buf.length){
    assert.ok(offset+8<=buf.length,label+': truncated chunk header');
    const len=buf.readUInt32LE(offset);
    assert.ok(len%4===0&&offset+8+len<=buf.length,label+': truncated chunk');
    offset+=8+len;
  }
  return doc;
}
export function validatePacked(obj,keys,label){
  assert.ok(obj&&typeof obj==='object'&&!Array.isArray(obj),label+': object');
  for(const k of keys){
    const m=obj[k];
    assert.ok(m&&Object.hasOwn(obj,k),label+': missing '+k);
    for(const field of ['p','nr','c','i'])assert.ok(typeof m[field]==='string'&&m[field].length>0,label+': '+k+'.'+field);
    assert.ok(Number.isFinite(m.s)&&m.s>0,label+': '+k+'.s');
  }
}
export function requiredProps(){
  // Direct mesh calls plus every prop vocabulary currently selected by the layout
  // generator. Also sample actual production layouts to catch newly emitted names.
  const keys=new Set('chest chesto icerock rock1 rock2 fence pines pine oak1 oak2 tree1 tree2 bush tomb1 tomb2 tomb3 coffin candles corner wallb wall statue pillarb pillar torch portal brazier waypoint campfire tent cart crate barrel banner stump grass flowers rubble bones'.split(' '));
  for(const zone of ZONES)for(const seed of [4,42,1234])for(const key of Object.keys(buildLayout(zone,seed).props))keys.add(key);
  return [...keys].sort();
}
export async function checkAssets(root=new URL('../game/',import.meta.url)){
  const file=name=>readFile(new URL(name,root));
  const json=async name=>JSON.parse(await file(name));
  const champions=Object.values(CHAMPS);
  for(const c of champions)validateGLB(await file(c.file),c.file);
  const mobs=await json('mobs.json'),props=await json('props.json'),keys=requiredProps();
  validatePacked(mobs,[...Object.keys(MOBS),...ZONES.map(z=>z.boss?.body).filter(Boolean)],'mobs.json');
  validatePacked(props,keys,'props.json');
  for(const name of ['art/fx.webp','art/ui.webp']){const b=await file(name);assert.ok(b.toString('latin1',0,4)==='RIFF'&&b.toString('latin1',8,12)==='WEBP'&&b.length<256*1024,name+': webp under 256 KB');}
  return {championModels:champions.length,mobTypes:Object.keys(MOBS).length,requiredProps:keys.length,vendorFiles:await checkVendor()};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log('Asset checks passed:',JSON.stringify(await checkAssets()));
