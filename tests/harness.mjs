// Shared setup: the real Game with browser-only sound and scenery replaced.
import {registerHooks} from 'node:module';
import {Grid,buildLayout} from '../game/layout.js';
const gameURL=new URL('../game/game.js',import.meta.url).href;
const hooks=registerHooks({resolve(specifier,context,next){
  if(context.parentURL===gameURL&&['./sfx.js','./world.js'].includes(specifier))
    return {url:'data:text/javascript,export const play=()=>{};export const build=()=>{}',shortCircuit:true};
  return next(specifier,context);
}});
const mod=await import(gameURL);
hooks.deregister();
export const {fresh,migrate}=mod;
export const silent=()=>new Proxy({},{get:()=>()=>{}});
// An empty walled field, large enough for every encounter helper.
export function field(z){
  const N=48,grid=new Grid(N);
  for(let i=1;i<N-1;i++)grid.a.fill(0,i*N+1,i*N+N-1);
  const W={z,N,grid,start:[24,24],packs:[],chests:[],path:new Float32Array(N*N)};
  if(z?.kind==='defend')Object.assign(W,{core:[24,24],gates:[[6,6],[42,6],[24,42]],pads:[[18,18],[30,18],[24,32],[20,24]],cf:grid.field(24,24,3000)});
  if(z?.boss){W.end=[38,38];W.exit=[40,40];}
  return W;
}
export class Game extends mod.Game{
  constructor(fx,ui,P,o={}){super(fx||silent(),ui,P,{worldFactory:field,...o});}
}
export {buildLayout};
export function run(G,seconds,each){
  for(let i=0;i<Math.round(seconds*60);i++){if(each?.(i)===false)return;G.tick(1/60);}
}
