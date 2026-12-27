import {test} from 'node:test';
import assert from 'node:assert/strict';
import {combatDrill} from '../tools/combat-drill.mjs';
import * as D from '../game/data.js';

test('matched combat drill rewards mark consumption and well-timed shields',()=>{
  const original=D.champ;
  const rows=combatDrill();
  assert.equal(D.champ,original);
  assert.equal(rows.length,18);
  for(const seed of [17,42,91]){
    const [basic,nova]=rows.filter(r=>r.seed===seed && r.champ==='ice');
    assert.ok(nova.shatter>0 && nova.dps>basic.dps);
    const group=rows.filter(r=>r.seed===seed && r.champ==='warrior');
    const [none,early,timed,late]=[null,30,15,3].map(lead=>group.find(r=>r.lead===lead));
    assert.equal(timed.parry,3);
    assert.equal(timed.riposte,3);
    assert.equal(early.parry+late.parry,0);
    assert.ok(timed.taken<early.taken && early.taken<late.taken);
    assert.equal(late.taken,none.taken);
  }
});
