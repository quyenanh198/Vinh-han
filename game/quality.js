// Presentation only. Never scale hitboxes, simulation rate or warning lifetimes.
export function quality(key, touch, dpr, legacy, calm=false) {
  const modes=['low','medium','high'];
  const mode=modes.includes(key)?key:'auto';
  const tier=mode==='auto'?(touch?'medium':'high'):mode;
  const cap={low:1,medium:1.25,high:1.6}[tier];
  const density={low:.35,medium:.65,high:1}[tier];
  const ratio=mode==='auto' && Number(legacy)>0 && Number(legacy)<=2 ?
    Number(legacy) : Math.min(dpr,cap);
  return {mode,ratio,bloom:tier!=='low',trails:tier!=='low'&&!calm,
    density:calm?Math.min(.35,density):density};
}
