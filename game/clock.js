// A page stall may advance at most 100 ms. Discard excess wall time so
// resuming play never has to drain a long queue of delayed attacks.
const HZ=60, MAX_STEPS=6, EPSILON=1e-10;
export function makeClock(){
  let ticks=0;
  function reset(){ticks=0;}
  function advance(seconds,stepCallback){
    if(!Number.isFinite(seconds)||seconds<=0)return 0;
    ticks+=Math.min(seconds*HZ,MAX_STEPS);
    let count=0;
    while(ticks+EPSILON>=1 && count<MAX_STEPS){
      ticks=Math.max(0,ticks-1);
      count++;
      if(stepCallback(1/HZ)===false){
        reset();
        break;
      }
    }
    return count;
  }
  return {advance,reset};
}
