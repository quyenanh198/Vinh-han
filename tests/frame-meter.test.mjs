import {test} from 'node:test';
import assert from 'node:assert/strict';
import {frameMeter} from '../game/frame-meter.js';

test('raw intervals include stalls, nearest rank p95 and independent simulation ticks',()=>{
  const m=frameMeter();
  m.frame(0);
  for(let i=1;i<=18;i++)m.frame(10*i);
  m.frame(430);m.frame(730);
  m.tick(0);m.tick(7);m.tick(NaN);
  const {frame,tick,fps}=m.report();
  assert.deepEqual(frame,{count:20,p95:250,max:300,total:730,stalls:1});
  assert.equal(fps,20000/730);
  assert.equal(tick.count,2);assert.equal(tick.p95,7);
});
test('pause skips the resume gap, reset drops old settings, windows evict stale samples',()=>{
  const m=frameMeter();
  m.frame(100);m.frame(500);m.tick(300);
  m.pause();m.frame(12000);
  assert.equal(m.report().frame.count,1);
  for(let i=1;i<=600;i++){m.frame(12000+i*16);m.tick(1);}
  assert.equal(m.report().frame.max,16);
  assert.equal(m.report().tick.max,1);
  m.reset();m.frame(45000);
  assert.equal(m.report().fps,null);
  assert.equal(m.report().tick.count,0);
});
