// Headless production Game, isolated from browser graphics/audio and player saves.
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import * as D from '../game/data.js';
import {Grid} from '../game/layout.js';
const gameURL=new URL('../game/game.js',import.meta.url).href;
const hook=registerHooks({resolve(specifier,context,next){
  if(context.parentURL===gameURL&&['./sfx.js','./world.js'].includes(specifier))
    return {url:'data:text/javascript,export const play=()=>{}',shortCircuit:true};
  return next(specifier,context);
}});
const {Game,fresh}=await import(gameURL).finally(()=>hook.deregister());
const hz=60,casts=300;
const round=n=>Number(n.toFixed(5));
export function arena(champ,seed){
  D.use(champ);
  const g=new Game(new Proxy({},{get:()=>()=>{}}),null,fresh(champ),{seed,cosmeticSeed:1});
  g.g=new Grid(16);g.g.a.fill(0);g.p.x=g.p.z=8;
  g.z=D.ZONES.find(z=>z.id==='grave');g.lv=1;g.zoneTier=0;
  g.pf=new Float32Array(256);g.pfT=0;g.W={start:[8,8]};
  return g;
}
function measure(champ,seed,echo){
  const g=arena(champ,seed);
  if(echo){
    const gem={id:1,t:'gem',k:'echo',n:D.SUP.echo.n,rar:0,c:1};
    g.P.bag.push(gem);g.socket('basic',0,gem);
    if(g.sk.basic.echo!==1)throw Error('Echo setup failed');
  }
  const target=g.spawn('warrior',8,9.5);
  target.hp=target.max=1e6;target.awake=true;target.frz=1000;
  let hits=0,crits=0,ticks=0;
  const hit=g.hit.bind(g);
  g.hit=(...args)=>{hit(...args);hits++;if(g.texts.at(-1)?.t.endsWith('!'))crits++};
  while((g.shoots||0)<casts||g.later.length||g.shots.length||target.dot>0||target.dt2>0){
    if(++ticks>hz*600)throw Error('Timeout '+champ);
    // Neutral target is immune to stacking armour break, excluded by nominal DPS.
    target.brk=0;
    g.P.auto=(g.shoots||0)<casts;
    g.tick(1/hz);
  }
  const nominalSeconds=casts*g.sk.basic.cast;
  const damage=target.max-target.hp,expected=D.dps(g.P,g.s,'basic')*nominalSeconds;
  return {echo,casts,hits,crits,castSeconds:g.sk.basic.cast,cooldownSeconds:g.sk.basic.cd,
    damage:round(damage),expected:round(expected),errorPct:round(100*Math.abs(damage/expected-1)),
    elapsedSeconds:round(ticks/hz),measuredDps:round(damage*hz/ticks),estimatedDps:round(expected/nominalSeconds)};
}
function encounter(champ,seed,rar){
  const g=arena(champ,seed),boss=rar===3;
  const enemy=g.spawn(boss?'brute':'warrior',8,9.5,boss?{rar,boss:true,hp:g.z.boss.hp,dmg:g.z.boss.dmg,s:g.z.boss.s}:{rar});
  enemy.awake=true;
  let ticks=0,ready=0;
  while(ticks<90*hz&&!enemy.dead&&!g.p.dead){
    if(g.p.mana>=g.sk.basic.cost)ready++;
    g.tick(1/hz);ticks++;
  }
  return {outcome:enemy.dead?'kill':g.p.dead?'death':'timeout',ttkSeconds:enemy.dead?round(ticks/hz):null,
    elapsedSeconds:round(ticks/hz),deaths:g.P.deaths,essencePerMinute:round(g.P.ess*60*hz/ticks),
    basicAffordablePct:round(100*ready/ticks),lifeRemaining:round(g.p.life)};
}
function novaDrill(champ,seed){
  const g=arena(champ,seed);
  g.P.auto=false;g.learn('nova');
  let affordable=0,casts=0;
  for(let tick=0;tick<30*hz;tick++){
    if(g.p.mana>=g.sk.nova.cost)affordable++;
    if(g.cast('nova',{x:8,z:9.5}))casts++;
    g.tick(1/hz);
  }
  return {casts,affordablePct:round(100*affordable/(30*hz)),endMana:round(g.p.mana),cost:g.sk.nova.cost};
}
export function benchmark(seed=42){
  const original=D.champ;
  try{
    const rows=Object.keys(D.CHAMPS).map(champ=>{
      const g=arena(champ,seed),pool=g.p.life+g.p.es;
      g.hurt(10,false);
      return {champ,nova30s:novaDrill(champ,seed),physicalEhp:round(pool*10/(pool-g.p.life-g.p.es)),
        dummy:[measure(champ,seed,false),measure(champ,seed,true)],
        normal:encounter(champ,seed,0),elite:encounter(champ,seed,2),boss:encounter(champ,seed,3)};
    });
    return {schema:1,seed,hz,level:1,worldTier:1,gearBudget:0,
      conditions:'Fresh champions. Stationary auto basic at 1.5 units. Dummy has no mitigation, retaliation or armour break. Compare totals for equal casts including drained DoT and projectiles. Measured DPS includes scheduling and flight. Physical EHP uses a raw hit of 10 without regen. Each separate duel uses a level 1 warrior, rare warrior without affixes or grave brute boss stats, live AI and no flasks. Null TTK means no kill within 90s. Essence rate excludes travel and boss clear bonus. Basic is free. Separate 30 s nova drill uses rank 1, full initial mana, natural regeneration and continuous cast requests without targets. Affordability ignores cooldown.',rows};
  }finally{D.use(original)}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify(benchmark(),null,2));
