// Local rolling measurements. Frame times are raw RAF intervals, not capped game dt.
function samples() {
  const values=new Float64Array(600);
  let count=0,index=0;
  return {
    push(ms){
      if(!Number.isFinite(ms)||ms<0)return;
      values[index]=ms;
      index=(index+1)%values.length;
      count=Math.min(count+1,values.length);
    },
    reset(){count=index=0;},
    ordered(){
      return Array.from({length:count},(_,i)=>values[(index-count+i+values.length)%values.length]);
    },
    read(){
      const sorted=values.slice(0,count).sort();
      return {
        count,
        p95:sorted[Math.ceil(count*.95)-1]??null,
        max:sorted[count-1]??null,
        total:sorted.reduce((a,b)=>a+b,0),
        stalls:sorted.reduce((n,t)=>n+Number(t>250),0)
      };
    }
  };
}

export function frameMeter(){
  const frames=samples(),ticks=samples(),population=samples();
  const queueToCast=samples();
  let last=null,pending=null,queuedAt=0;
  function pause(){last=null;pending=null;}
  return {
    pause,
    reset(){pause();frames.reset();ticks.reset();population.reset();queueToCast.reset();},
    // Match by identity. A replacement in the same slot is still a new press.
    queued(request,now){
      pending=request;
      queuedAt=now;
    },
    started(request,now){
      if(!pending || request!==pending)return;
      pending=null;
      queueToCast.push(now-queuedAt);
    },
    frame(t){
      if(!Number.isFinite(t)){pause();return;}
      if(last!==null && t>last)frames.push(t-last);
      last=t;
    },
    tick(ms,live=0){
      if(!Number.isFinite(ms)||ms<0)return;
      if(!Number.isSafeInteger(live)||live<0)return;
      ticks.push(ms);
      population.push(live);
    },
    capture({champ,zone,preset,width,height,ratio,zoom}){
      const frameMs=frames.ordered(),tickMs=ticks.ordered(),liveMobs=population.ordered();
      if(!frameMs.length || !tickMs.length)return null;
      const crowded=samples();
      for(let i=0;i<tickMs.length;i++)if(liveMobs[i]>=100)crowded.push(tickMs[i]);
      return {
        format:'vinh-han-performance-v1',
        scenario:{champ,zone,preset,width,height,ratio,zoom},
        summary:this.report(),ticksWith100PlusMobs:crowded.read(),
        frameMs,tickMs,liveMobs,queueToCastMs:queueToCast.ordered()
      };
    },
    report(){
      const frame=frames.read(),tick=ticks.read();
      return {frame,tick,queueToCast:queueToCast.read(),fps:frame.total?1000*frame.count/frame.total:null};
    }
  };
}
