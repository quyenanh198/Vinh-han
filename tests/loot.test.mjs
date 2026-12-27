import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../game/data.js';
import {Game,fresh,silent} from './harness.mjs';

const heroes=Object.keys(D.CHAMPS);
// Item ids come from a global counter, so they are compared separately from content.
const strip=({id,...rest})=>rest;
function roll(hero,ui,seed,force){
  D.use(ui);
  const R=D.rng(seed);
  const items=Array.from({length:60},(_,i)=>strip(D.rollItem(R,1+i,120,force,hero)));
  return {items,state:R.state()};
}

test('loot of a profile is the same for all 25 pairs of profile and selected champion',()=>{
  const initial=D.champ;
  try{
    for(const hero of heroes)for(const force of [-1,0,2,3]){
      const expected=roll(hero,hero,9,force);
      for(const ui of heroes)assert.deepEqual(roll(hero,ui,9,force),expected,`${hero} seen from ${ui}, force ${force}`);
    }
  }finally{D.use(initial);}
});

test('champions share stats and random draws, only weapon names and lore differ',()=>{
  const plain=it=>it.slot==='weapon'?{...it,n:0,base:0,d:0}:it;
  const ice=roll('ice','ice',5,-1);
  for(const hero of heroes){
    const other=roll(hero,'ice',5,-1);
    assert.deepEqual(other.items.map(plain),ice.items.map(plain));
    assert.equal(other.state,ice.state);
    const names=new Set(D.gearOf(hero).weapon.b.map(b=>b[0]));
    for(const it of other.items)if(it.slot==='weapon'&&it.rar<3)assert.ok(names.has(it.base),it.base);
  }
});

test('monster, boss, endless and siege rewards all use the class of the profile',()=>{
  const initial=D.champ;
  try{
    for(const hero of heroes){
      const G=new Game(silent(),null,fresh(hero),{seed:3});
      const seen=[];
      const real=G.rollGear;
      G.rollGear=function(...a){const it=real.apply(this,a);seen.push(it);return it;};
      D.use(heroes[(heroes.indexOf(hero)+1)%heroes.length]);
      G.enter('grave');
      for(let i=0;i<30;i++)G.kill(G.spawn('warrior',1,1,{rar:3,boss:1}));
      G.enter('endless');Object.assign(G.wave,{n:4,on:true,q:[]});G.waves(1/60);
      G.enter('defend');Object.assign(G.wave,{n:4,on:true,q:[]});G.siege(1/60);
      const names=new Set([...D.gearOf(hero).weapon.b.map(b=>b[0]),D.uniquesOf(hero)[0].n]);
      const weapons=seen.filter(it=>it.slot==='weapon');
      assert.ok(weapons.length>5);
      for(const it of weapons)assert.ok(names.has(it.rar===3?it.n:it.base),`${hero}: ${it.n}`);
    }
  }finally{D.use(initial);}
});

test('saved item names are never rewritten and gear books are immutable',()=>{
  const P=fresh('warrior');
  P.bag.push({id:1,t:'gear',slot:'weapon',rar:0,ilvl:1,n:'Gậy Sồi',base:'Gậy Sồi',imp:{dmg:12},mods:[],c:1});
  const G=new Game(silent(),null,P);G.recalc();
  assert.equal(P.bag[0].n,'Gậy Sồi');
  assert.throws(()=>{D.gearOf('fire').weapon.n='x';},TypeError);
  assert.throws(()=>{D.uniquesOf('fire')[0].m.dmg=1;},TypeError);
});
