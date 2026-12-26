import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateGLB,validatePacked,requiredProps} from '../tools/check-assets.mjs';
function model(){
  const data=JSON.stringify({asset:{version:'2.0'},meshes:[{}],animations:[{}]});
  const chunk=Buffer.from(data.padEnd(Math.ceil(data.length/4)*4,' ')),buf=Buffer.alloc(20+chunk.length);
  buf.write('glTF');buf.writeUInt32LE(2,4);buf.writeUInt32LE(buf.length,8);buf.writeUInt32LE(chunk.length,12);buf.writeUInt32LE(0x4e4f534a,16);chunk.copy(buf,20);
  return buf;
}
test('asset gate rejects invalid or truncated GLB rather than accepting filename alone',()=>{
  const good=model();assert.equal(validateGLB(good).asset.version,'2.0');
  assert.throws(()=>validateGLB(good.subarray(0,-4)),/total length/);
  const invalid=Buffer.from(good);invalid.write('xxxx');assert.throws(()=>validateGLB(invalid),/magic/);
});
test('asset gate rejects missing packed mesh key and empty geometry fields',()=>{
  const m={p:'AA==',nr:'AA==',c:'AA==',i:'AA==',s:1};
  validatePacked({rock:m},['rock'],'fixture');
  assert.throws(()=>validatePacked({},['rock'],'fixture'),/missing rock/);
  assert.throws(()=>validatePacked({rock:{...m,p:''}},['rock'],'fixture'),/rock.p/);
});
test('required props include direct chest variants and generated scenery',()=>{
  const keys=requiredProps();
  for(const k of ['chest','chesto','portal','campfire','tent','wall','icerock'])assert.ok(keys.includes(k),k);
  assert.equal(new Set(keys).size,keys.length);
});
