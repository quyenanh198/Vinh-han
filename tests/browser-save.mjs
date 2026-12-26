// Real browser persistence smoke. Assertions fail CI; no game services are deployed.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium, serve } from '../gshot.mjs';
const primary='vinhhan.save.v7.ice', legacy='vinhhan.save', previous=primary+'.previous', quarantine=primary+'.quarantine';
const fixture={v:1,lv:9,xp:5,pts:3,tree:[0,1,2],gems:{bolt:{lv:7,xp:3,sup:[{id:5,t:'gem',k:'multi'}]},nova:{lv:2,xp:0,sup:[]}},bar:{lmb:'bolt',rmb:'nova'},eq:{},bag:[],cur:{},done:{grave:1},tier:{},best:4,kills:77,deaths:1};
const original=JSON.stringify(fixture);
const server=await serve(); let browser;
try {
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const context=await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:true});
  const page=await context.newPage(), errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)});
  page.on('console',m=>{if(m.type()==='error')console.error('BROWSER',m.text().slice(0,300))});
  await page.addInitScript(({legacy,original})=>{if(!localStorage.getItem(legacy))localStorage.setItem(legacy,original)},{legacy,original});
  const ready=()=>page.waitForSelector('body.ready #pick:not([hidden])',{timeout:120000});
  const read=key=>page.evaluate(k=>localStorage.getItem(k),key);
  const readPayload=async()=>JSON.parse(JSON.parse(await read(primary)).payload);
  const choose=async()=>{await page.click('#play');await page.waitForFunction(()=>!window.dbg.lobby(),null,{timeout:120000});};
  await page.goto('http://localhost:'+server.address().port+'/index.html',{timeout:120000});
  await ready(); assert.match(await page.locator('#save-info').innerText(),/Save cũ/);
  await choose(); assert.equal(await page.evaluate(()=>game.P.lv),9);
  assert.equal(await read(legacy),original);
  await page.waitForFunction(k=>!!localStorage.getItem(k),primary);
  assert.equal((await readPayload()).bag[0].k,'multi');
  const first=await read(primary);
  await page.evaluate(()=>{game.P.cur.shift++;game.save();});
  await page.waitForFunction(({k,raw})=>localStorage.getItem(k)!==raw,{k:primary,raw:first});
  assert.equal(await read(previous),first);
  const before=await read(primary);
  // Force a primary write failure: old save remains, status visible, retry succeeds.
  await page.evaluate(k=>{
    window.realSet=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){if(key===k)throw new DOMException('quota','QuotaExceededError');return window.realSet.call(this,key,value);};
    game.P.cur.shift++;game.save();
  },primary);
  await page.waitForFunction(()=>document.querySelector('#save-state').classList.contains('save-error'));
  assert.equal(await read(primary),before);
  await page.evaluate(()=>{Storage.prototype.setItem=window.realSet;game.save();});
  await page.waitForFunction(({k,raw})=>localStorage.getItem(k)!==raw,{k:primary,raw:before});
  await page.reload({timeout:120000}); await ready(); await choose();
  assert.equal(await page.evaluate(()=>game.P.cur.shift),(await readPayload()).cur.shift);
  // Return to lobby using the actual UI and corrupt current save while no live session is writable.
  await page.evaluate(()=>dbg.ui.toLobby()); await ready();
  await page.evaluate(k=>localStorage.setItem(k,'{"schema":99}'),primary);
  await page.reload({timeout:120000}); await ready();
  assert.equal(await page.isDisabled('#play'),true);
  assert.equal(await page.isDisabled('#save-import'),true);
  assert.equal(await read(primary),'{"schema":99}');
  const dl=page.waitForEvent('download'); await page.click('#save-export'); assert.match((await dl).suggestedFilename(),/current\.json$/);
  await page.evaluate(k=>localStorage.setItem(k,'{broken'),primary);
  await page.reload({timeout:120000}); await ready(); assert.equal(await page.isDisabled('#play'),true);
  const backup=await read(previous); assert.ok(backup);
  page.once('dialog',d=>d.accept()); await page.click('#save-restore');
  assert.equal(await read(quarantine),'{broken');
  assert.equal(await read(previous),backup);
  assert.equal(await page.isDisabled('#play'),false);
  const saved=await read(primary);
  const exported=page.waitForEvent('download');
  await page.click('#save-export');
  const bytes=await readFile(await (await exported).path());
  assert.equal(bytes.toString('utf8'),saved);
  // Import a different legacy profile, with explicit preview and confirmation.
  const candidate={...fixture,lv:10};
  let preview='';
  page.once('dialog',d=>{preview=d.message();return d.accept()});
  await page.locator('#save-file').setInputFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(candidate))});
  await page.waitForFunction(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload).lv===10,primary);
  assert.equal(await read(legacy),original);
  assert.match(preview,/Chuyển save v1 sang v7/);
  assert.match(preview,/Ngọc 1 → 1/);
  page.once('dialog',d=>d.accept());
  await page.locator('#save-file').setInputFiles({name:'roundtrip.json',mimeType:'application/json',buffer:bytes});
  await page.waitForFunction(({k,payload})=>JSON.parse(localStorage.getItem(k)).payload===payload,{k:primary,payload:JSON.parse(saved).payload});
  assert.equal(JSON.parse(await read(primary)).payload,JSON.parse(saved).payload);
  assert.equal(await read(legacy),original);
  await choose(); assert.equal(await page.evaluate(()=>game.P.lv),9);
  // Instance changes must clear stale target and action state in the actual game.
  const oldInstance=await page.evaluate(()=>{
    window.hold=true; game.lv=1;
    const old=game.spawn('warrior',game.p.x+1,game.p.z); old.awake=true;
    game.focus=old;game.hand={x:old.x,z:old.z,m:old};game.input.want=()=>{throw Error('old callback');};
    game.input.go={x:5,z:5};game.p.cast={id:'nova'};
    game.enter('camp');
    if(game.focus||game.hand||game.input.want||game.input.go||game.p.cast||game.cast('basic',{x:old.x,z:old.z,m:old}))throw Error('stale instance action');
    const id=game.instance;dbg.travel('grave');dbg.travel('camp');return id;
  });
  await page.waitForFunction(id=>game.instance>id,oldInstance);
  await page.waitForTimeout(600);
  assert.equal(await page.evaluate(()=>game.z.id),'camp');
  assert.equal(await page.evaluate(()=>game.instance),oldInstance+1);
  await page.evaluate(()=>{
    game.lv=1; const m=game.spawn('brute',game.p.x+1,game.p.z), action=game.action(m);
    const a=game.tele(m.x,m.z,2,1,10,0,undefined,action);
    if(!a.visual.m.visible)throw Error('telegraph not visible');
    game.interrupt(m);
    if(a.visual.m.visible||game.areas.includes(a))throw Error('interrupted telegraph still visible');
    const ring=dbg.fx.ring(m.x,m.z,1,1,[1,0,0]), token=ring.token;
    dbg.fx.cancelRing(ring,token-1);
    if(!ring.m.visible)throw Error('stale pool token cancelled live ring');
    dbg.fx.cancelRing(ring,token); if(ring.m.visible)throw Error('ring not cancelled');
    window.hold=false;
  });
  await page.evaluate(async()=>{
    const {Grid,buildLayout}=await import('/world.js');
    const {layoutDigest}=await import('/replay.js');
    if(layoutDigest(game.W)!==layoutDigest(buildLayout(game.z,game.worldSeed)))throw Error('renderer and pure layout diverge');
    const {wallTime,movementEnd}=await import('/collision.js');
    const grid=new Grid(12);grid.a.fill(0);grid.a[4+12*2]=1;
    if(grid.at(-.2,2.5)!==1)throw Error('negative grid bounds');
    if(wallTime(grid,.5,2.5,8.5,2.5)!==3.5/8)throw Error('swept wall mismatch');
    if(movementEnd(grid,.5,2.5,8,0,true)[0]>=4)throw Error('blink crosses solid wall');
    const old={g:game.g,shots:game.shots,mobs:game.mobs,hit:game.hit,splash:game.splash};
    window.hold=true;
    try {
      game.g=grid;game.shots=[];game.mobs=[];
      const target=game.spawn('warrior',6,2.5);let hits=0;
      game.hit=()=>hits++;game.splash=()=>{};
      game.shoot(.5,2.5,Math.PI/2,20,{id:'basic',pierce:0,l:1});game.fly(.4);
      if(hits||game.shots.length)throw Error('shot crossed wall');
      grid.a[4+12*2]=2;
      game.shoot(.5,2.5,Math.PI/2,20,{id:'basic',pierce:0,l:1});game.fly(.4);
      if(hits!==1||game.shots.length)throw Error('shot failed through low prop');
    } finally {Object.assign(game,old);window.hold=false;}
  });
  assert.deepEqual(errors,[]);
  console.log('PASS: real browser legacy migration, backup, quota/retry, reload, future guard, export, recovery, import, instance transition, telegraph cancellation, swept collision and layout parity');
  await context.close();
} finally {
  if(browser)await browser.close(); await new Promise(resolve=>server.close(resolve));
}
