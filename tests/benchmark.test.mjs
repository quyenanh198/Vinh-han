import {test} from 'node:test';
import assert from 'node:assert/strict';
import {benchmark} from '../tools/benchmark.mjs';
import * as D from '../game/data.js';

const prior=D.champ;
const report=benchmark();
test('controlled dummy compares 300 real basic casts with and without Echo for all champions',()=>{
  assert.equal(D.champ,prior);
  assert.deepEqual(report.rows.map(r=>r.champ).sort(),['archer','brawler','fire','ice','warrior']);
  for(const row of report.rows){
    assert.deepEqual(row.dummy.map(d=>d.echo),[false,true]);
    for(const d of row.dummy){
      assert.equal(d.casts,300);
      assert.equal(d.hits,d.casts*(d.echo?2:1));
      assert.ok(d.crits>0&&d.crits<d.hits);
      assert.ok(d.expected>0&&Math.abs(d.damage/d.expected-1)<.05,JSON.stringify({champ:row.champ,...d}));
      assert.ok(d.measuredDps>0&&d.estimatedDps>0);
    }
  }
});
test('duels distinguish non-kills from elapsed TTK and report finite resources and rewards',()=>{
  for(const row of report.rows){
    assert.ok(Number.isFinite(row.physicalEhp)&&row.physicalEhp>0);
    assert.ok(row.nova30s.casts>0&&row.nova30s.endMana>=0);
    assert.ok(row.nova30s.affordablePct>0&&row.nova30s.affordablePct<=100);
    assert.equal(row.normal.outcome,'kill');
    for(const fight of [row.normal,row.elite,row.boss]){
      assert.ok(['kill','death','timeout'].includes(fight.outcome));
      assert.equal(fight.deaths,Number(fight.outcome==='death'));
      assert.equal(fight.ttkSeconds,fight.outcome==='kill'?fight.elapsedSeconds:null);
      assert.ok(fight.elapsedSeconds>0&&fight.elapsedSeconds<=90);
      assert.ok(Number.isFinite(fight.essencePerMinute));
      assert.equal(fight.essencePerMinute>0,fight.outcome==='kill');
    }
  }
});
