// node tests/browser-soak.mjs [siege minutes in game time] : twenty zone changes and a long siege in a real browser.
// GPU objects must not grow and frames must keep coming.
import assert from 'node:assert/strict';
import {chromium,serve} from '../gshot.mjs';
const minutes=+(process.argv[2]||20),server=await serve();let browser;
try{
  browser=await chromium.launch(process.env.CI?{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}:{channel:'chrome'});
  const page=await browser.newPage({viewport:{width:960,height:600}}),errors=[],outside=new Set();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(120000);
  page.on('request',q=>{const u=new URL(q.url());if(u.protocol==='http:'||u.protocol==='https:')if(u.hostname!=='localhost')outside.add(u.hostname);});
  await page.goto('http://localhost:'+server.address().port+'/index.html');await page.waitForSelector('body.ready #pick:not([hidden])');
  await page.click('#play');await page.waitForFunction(()=>!dbg.lobby());if(await page.isVisible('#p-help'))await page.click('#go');
  const look=()=>page.evaluate(()=>({...dbg.R.info.memory,programs:dbg.R.info.programs.length,children:dbg.scene.children.length,heap:Math.round((performance.memory?.usedJSHeapSize||0)/1e6)}));
  await page.evaluate(()=>{game.god=true;});
  const loop=['grave','crypt','frost','endless','defend'],seen=[];
  for(let i=0;i<20;i++){await page.evaluate(id=>game.enter(id),loop[i%5]);await page.waitForTimeout(350);if(i%5===4){await page.evaluate(()=>game.enter('camp'));await page.waitForTimeout(350);seen.push(await look());}}
  console.log('camp after 5, 10, 15, 20 zones',JSON.stringify(seen));
  assert.ok(seen[3].geometries<=seen[1].geometries+4,'geometries grow');assert.ok(seen[3].textures<=seen[1].textures+2,'textures grow');assert.ok(seen[3].children<=seen[1].children+1,'scene grows');
  await page.evaluate(()=>{game.enter('defend');game.wave.gold=1e5;for(const a of game.team)while(game.train(a));dbg.ui.fps=true;});
  // The rules run many times faster than the picture, so a long siege fits into minutes.
  const run=await page.evaluate(async minutes=>{const rows=[];let ticks=0,mark=0;while(ticks<minutes*3600){await new Promise(r=>requestAnimationFrame(r));for(let i=0;i<200;i++){if(game.draft)game.pickBoon(game.draft.ids[0]);if(game.wave.goal){document.getElementById('won-on').click();}game.core.life=game.core.max;game.tick(1/60);ticks++;}if(ticks>=mark){mark+=3600;rows.push([Math.round(ticks/3600),game.wave.n,game.mobs.length,game.later.length,game.shots.length,game.texts.length,game.loot.length,dbg.R.info.memory.geometries,dbg.R.info.memory.textures]);}}return {minutes:Math.round(ticks/3600),wave:game.wave.n,bad:game.mobs.some(m=>!Number.isFinite(m.x+m.z+m.hp)),gold:game.wave.gold,rows};},minutes);
  console.log('siege',JSON.stringify(run));console.log('hosts outside',[...outside].join(', ')||'none');
  // Models and effects arrive during the first minutes; after that the number must stay level.
  const G=run.rows.map(r=>r[7]),warm=Math.max(...G.slice(0,Math.ceil(G.length/2))),late=Math.max(...G.slice(Math.ceil(G.length/2)));assert.ok(G.length>=6,'too few samples');assert.ok(late<=warm+12,`geometries grow in the siege: ${warm} then ${late}`);assert.equal(run.bad,false);assert.ok(run.gold>=0);assert.ok(!run.rows.some(r=>r[2]>335));
  assert.deepEqual(errors,[]);
}finally{await browser?.close();server.close();}
