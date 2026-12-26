import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeClock} from '../game/clock.js';

function run(fps){
  const clock=makeClock(), trajectory=[];
  let x=0,v=0;
  for(let frame=0;frame<fps*10;frame++){
    const count=clock.advance(1/fps,dt=>{
      assert.equal(dt,1/60);
      v+=(trajectory.length<250?4:-1)*dt;
      x+=v*dt;
      trajectory.push(x);
    });
    if(fps===30)assert.equal(count,2);
    if(fps===60)assert.equal(count,1);
    if(fps===120)assert.equal(count,frame%2);
  }
  assert.equal(trajectory.length,600);
  return trajectory;
}
test('simulation trajectory is identical at 30, 60, 120 and 144 render FPS',()=>{
  const baseline=run(60);
  for(const fps of [30,120,144])assert.deepEqual(run(fps),baseline);
});
test('a stalled frame runs at most six ticks and drops excess debt',()=>{
  const clock=makeClock();let calls=0;
  const step=()=>calls++;
  assert.equal(clock.advance(20,step),6);
  assert.equal(clock.advance(0,step),0);
  assert.equal(clock.advance(1/60,step),1);
  assert.equal(calls,7);
});
test('pause reset discards partial ticks and invalid deltas cannot poison the clock',()=>{
  const clock=makeClock(),step=()=>{};
  clock.advance(1/120,step);
  clock.reset();
  for(const seconds of [0,-1,NaN,Infinity])assert.equal(clock.advance(seconds,step),0);
  assert.equal(clock.advance(1/120,step),0);
  assert.equal(clock.advance(1/120,step),1);
});
test('travel during catch-up aborts pending ticks and clears the old remainder',()=>{
  const clock=makeClock();let calls=0;
  const step=()=>++calls!==2;
  assert.equal(clock.advance(3.5/60,step),2);
  assert.equal(calls,2);
  assert.equal(clock.advance(.5/60,step),0);
  assert.equal(clock.advance(.5/60,step),1);
});
