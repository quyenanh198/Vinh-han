// Versioned seeded streams. Cosmetic draws must never change gameplay outcomes.
import {rng} from './data.js';
export const RNG_VERSION=1;
const mix=(x)=>{x^=x>>>16;x=Math.imul(x,0x21f0aaad);x^=x>>>15;x=Math.imul(x,0x735a2d97);return (x^(x>>>15))>>>0;};
export function randomSeed(){return (Date.now()^Math.floor(Math.random()*0x100000000))>>>0;}
export function makeStreams(seed,cosmeticSeed=seed) {
  const salts={world:0xa1b2c3d4,encounter:0x92c4a831,combat:0x15d87f29,loot:0x57a1db62,cosmetic:0xf1c3497e};
  return Object.fromEntries(Object.entries(salts).map(([key,salt])=>[key,rng(mix(((key==='cosmetic'?cosmeticSeed:seed)>>>0)^salt))]));
}
export function shuffled(values,R) {
  const out=[...values];
  for(let i=out.length-1;i>0;i--){const j=R.i(0,i);[out[i],out[j]]=[out[j],out[i]];}
  return out;
}
export const gameplayRngState=R=>Object.fromEntries(['world','encounter','combat','loot'].map(k=>[k,R[k].state()]));
