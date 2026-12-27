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
test('capture pairs the last 600 ticks with populations and isolates crowded samples',()=>{
  const m=frameMeter();
  const context={champ:'ice',zone:'grave',preset:'low',width:390,height:844,ratio:1,zoom:23,P:{private:'secret'}};
  assert.equal(m.capture(context),null);
  m.frame(0);
  for(let i=1;i<=601;i++){
    m.frame(i*16);
    m.tick(i,i===1?200:i===600?100:i===601?101:99);
  }
  m.tick(NaN,130);m.tick(1,-1);
  const report=m.capture(context);
  assert.equal(report.tickMs.length,600);
  assert.equal(report.tickMs[0],2);
  assert.deepEqual(report.liveMobs.slice(-3),[99,100,101]);
  assert.equal(report.frameMs.length,600);
  assert.equal(report.ticksWith100PlusMobs.count,2);
  assert.equal(report.ticksWith100PlusMobs.p95,601);
  assert.equal(JSON.stringify(report).includes('secret'),false);
  m.reset();
  assert.equal(m.capture(context),null);
  assert.equal(report.tickMs[599],601);
});
test('empty crowded subset has no p95 even if frame and tick sample counts differ',()=>{
  const m=frameMeter();
  m.frame(100);m.frame(110);m.frame(120);m.tick(3,1);
  const r=m.capture({});
  assert.equal(r.ticksWith100PlusMobs.p95,null);
  assert.equal(r.summary.frame.count,2);
  assert.equal(r.summary.tick.count,1);
});

test('queue delay follows one accepted request and excludes replaced or paused presses',()=>{
  const m=frameMeter(),a={slot:'q'},b={slot:'q'};
  m.queued(a,0);m.queued(b,30);m.started(a,32);
  m.started(b,42);m.started(b,45);
  m.queued(a,50);m.pause();m.started(a,5000);
  m.queued(b,60);m.started(b,59);
  m.frame(0);m.frame(16);m.tick(2);
  const trace=m.capture({});
  assert.deepEqual(trace.queueToCastMs,[12]);
  assert.equal(trace.summary.queueToCast.p95,12);
  m.queued(b,70);m.reset();m.started(b,100);
  assert.equal(m.report().queueToCast.p95,null);
});
