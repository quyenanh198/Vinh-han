import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as D from '../game/data.js';
import {Game,fresh} from './harness.mjs';
const mobs=JSON.parse(readFileSync(new URL('../game/mobs.json',import.meta.url)));
const start=zone=>{D.use('ice');const G=new Game(null,null,fresh('ice'),{seed:5});G.enter(zone);return G;};
test('a zone boss may look different, but its rules come from its kind',()=>{
  for(const [zone,k,body] of [['grave','brute','digger'],['crypt','king','king'],['frost','wraith','queen']]){
    const m=start(zone).boss;
    assert.equal(m.k,k);assert.equal(m.body,body);assert.ok(mobs[body],body);
    assert.equal(m.r,D.MOBS[k].r*Math.sqrt(D.ZONES.find(z=>z.id===zone).boss.s));
  }
});
test('ordinary monsters and saved wave entries keep the body of their kind',()=>{
  const G=start('grave');
  for(const k of Object.keys(D.MOBS)){assert.equal(G.spawn(k,20,20).body,k);assert.ok(mobs[k],k);}
  assert.equal(G.spawn('brute',20,20,{body:'digger',boss:1,rar:3}).body,'digger');
});
