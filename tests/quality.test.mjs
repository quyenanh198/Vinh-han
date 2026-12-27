import {test} from 'node:test';
import assert from 'node:assert/strict';
import {quality} from '../game/quality.js';
test('low disables postprocess and trails, manual modes ignore legacy scale',()=>{
  const low=quality('low',false,3,'1.6');
  assert.equal(low.ratio,1);assert.equal(low.bloom,false);assert.equal(low.trails,false);
  assert.ok(low.density<quality('medium',true,2).density);
  assert.equal(quality('high',true,2).ratio,1.6);
});
test('auto respects legacy scale, handles bad storage and reduced motion',()=>{
  assert.equal(quality('auto',false,2,'0.85').ratio,.85);
  assert.equal(quality('invalid',true,2,'Infinity').ratio,1.25);
  assert.equal(quality('high',false,2,null,true).trails,false);
});
