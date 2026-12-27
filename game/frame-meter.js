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
  let last=null;
  function pause(){last=null;}
  return {
    pause,
    reset(){pause();frames.reset();ticks.reset();population.reset();},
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
        frameMs,tickMs,liveMobs
      };
    },
    report(){
      const frame=frames.read(),tick=ticks.read();
      return {frame,tick,fps:frame.total?1000*frame.count/frame.total:null};
    }
  };
}
