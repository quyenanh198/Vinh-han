// Bounded desktop and emulated mobile integration checks, using actual game assets.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium, serve } from '../gshot.mjs';
const server=await serve(); let browser;
const url='http://localhost:'+server.address().port+'/index.html';
const key='vinhhan.save.v7.ice';
try {
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  for(const mobile of [false,true]){
    const context=await browser.newContext(mobile?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:800}});
    try{
      const page=await context.newPage(),errors=[];
      page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)});
      page.setDefaultTimeout(30000);
      const press=sel=>mobile?page.tap(sel):page.click(sel);
      const choose=async()=>{
        await page.waitForSelector('body.ready #pick:not([hidden])',{timeout:120000});
        await press('#play');
        await page.waitForFunction(()=>!dbg.lobby(),null,{timeout:120000});
        if(await page.isVisible('#p-help'))await press('#go');
      };
      await page.goto(url,{timeout:120000});
      await choose();
      // Relocate only the test hero to a clear 7x7 section of the real camp grid.
      const clearCamp=()=>page.evaluate(()=>{
        const {g,p}=game;
        for(let z=4;z<g.n-4;z++)for(let x=4;x<g.n-4;x++){
          let clear=true;
          for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++)if(g.at(x+dx,z+dz))clear=false;
          if(clear){p.x=x+.5;p.z=z+.5;game.input.go=null;return [p.x,p.z];}
        }
        throw Error('No clear camp fixture');
      });
      const moved=origin=>page.waitForFunction(([x,z])=>Math.hypot(game.p.x-x,game.p.z-z)>.6,origin);
      const released=()=>page.waitForFunction(()=>!dbg.ui.pad&&Math.hypot(game.input.dx,game.input.dz)<.001);
      const origin=await clearCamp();
      if(mobile){
        const stick=await page.locator('#stick').boundingBox();assert.ok(stick);
        const x=stick.x+stick.width/2,y=stick.y+stick.height/2;
        const cd=await context.newCDPSession(page);
        const touch=(type,touchPoints)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints});
        for(const end of ['touchEnd','touchCancel']){
          const pos=await clearCamp();
          await touch('touchStart',[{x,y,id:1}]);
          await touch('touchMove',[{x:x+stick.width*.35,y:y-5,id:1}]);
          await moved(pos);
          await touch(end,[]);
          await released();
        }
        const auto=await page.evaluate(()=>game.P.auto);
        await press('.sl[data-s=lmb]');
        assert.notEqual(await page.evaluate(()=>game.P.auto),auto);
      }else{
        await page.keyboard.down('w');
        try{await moved(origin)}finally{await page.keyboard.up('w')}
        await released();
        const item=await page.evaluate(async()=>{
          const D=await import('/data.js');
          const item=D.rollItem(D.rng(42),3,0,2);
          D.put(game.P,item);return {id:item.id,slot:item.slot};
        });
        await page.keyboard.press('i');
        await page.waitForSelector('#p-bag:visible');
        const time=await page.evaluate(()=>game.time);
        await page.waitForTimeout(300);
        assert.equal(await page.evaluate(()=>game.time),time);
        await press('#grid [data-b="'+item.id+'"]');
        await press('[data-a=on]');
        assert.equal(await page.evaluate(slot=>game.P.eq[slot]?.id,item.slot),item.id);
        await page.keyboard.press('Escape');
        assert.equal(await page.isVisible('#p-bag'),false);
      }
      await press('#menu [data-open=help]');
      await page.selectOption('#quality','low');
      assert.equal(await page.evaluate(()=>game.fx.quality.trails),false);
      await press('#fpsb');
      await press('#go');
      await page.waitForFunction(()=>dbg.meter.report().tick.count>0 &&
        document.querySelector('#fps').textContent.includes('P95'));
      await press('#menu [data-open=help]');
      const [file]=await Promise.all([page.waitForEvent('download'),press('#perf-export')]);
      assert.equal(file.suggestedFilename(),'vinh-han-ice-performance.json');
      const report=JSON.parse(await readFile(await file.path(),'utf8'));
      assert.equal(report.scenario.preset,'low');
      assert.equal(report.scenario.champ,'ice');
      assert.ok(report.frameMs.length && report.tickMs.length);
      assert.equal(report.liveMobs.length,report.tickMs.length);
      assert.equal(report.ticksWith100PlusMobs.count,0);
      await press('#perf-reset');
      assert.equal(await page.evaluate(()=>dbg.meter.report().tick.count),0);
      await press('#go');
      await page.waitForFunction(()=>dbg.meter.report().frame.count>0);
      const skill=mobile?'a_cs':'a_dmg';
      if(mobile)await press('#menu [data-open=tree]');else await page.keyboard.press('k');
      await page.waitForSelector('#p-tree:visible');
      await press('#p-tree [data-tab=stat]');
      await press('#practice [data-seconds="15"]');
      assert.match(await page.locator('#practice [role=status]').innerText(),/DPS/);
      await press('#p-stat [data-tab=tree]');
      const snapshot=await page.evaluate(()=>dbg.meter.report());
      assert.ok(snapshot.frame.count>0 && snapshot.frame.p95>0);
      console.log('Frame smoke (emulated, not device acceptance)',mobile,snapshot);
      const points=await page.evaluate(()=>game.P.pts);
      await press('[data-u='+skill+']');
      assert.equal(await page.evaluate(skill=>game.P.rank[skill],skill),1);
      assert.ok(await page.evaluate(()=>game.P.pts)<points);
      if(mobile)await press('#p-tree .x');else await page.keyboard.press('Escape');
      await page.waitForFunction(({key,skill})=>{
        const raw=localStorage.getItem(key);return raw&&JSON.parse(JSON.parse(raw).payload).rank[skill]===1;
      },{key,skill});
      if(mobile)assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await page.reload({timeout:120000});
      await choose();
      assert.equal(await page.evaluate(skill=>game.P.rank[skill],skill),1);
      assert.equal(await page.evaluate(()=>game.fx.quality.mode),'low');
      // Isolated context: exercise a short active press after checking the real saved build.
      await page.evaluate(()=>{dbg.ui.fps=true;dbg.meter.reset();});
      await page.waitForFunction(()=>dbg.meter.report().frame.count>0);
      const prior=await page.evaluate(()=>{
        game.learn('nova');game.p.mana=game.s.maxMana;game.p.cd.nova=0;
        return game.p.castN||0;
      });
      if(mobile)await page.tap('.sl[data-s=q]');
      else await page.keyboard.press('q');
      await page.waitForFunction(n=>game.p.castN===n+1,prior);
      await page.waitForFunction(()=>!game.p.cast);
      assert.equal(await page.evaluate(()=>game.p.castN),prior+1);
      const delay=await page.evaluate(()=>dbg.meter.report().queueToCast);
      assert.equal(delay.count,1);
      assert.ok(Number.isFinite(delay.p95) && delay.p95>=0);
      const heroes=['ice','warrior','archer','fire','brawler'];
      // Only the models that were shown are loaded by now.
      await page.evaluate(async ids=>{await Promise.all(ids.map(id=>dbg.model(id)));},heroes);
      await page.waitForFunction(ids=>ids.every(id=>dbg.actors[id]),heroes);
      const results=await page.evaluate(ids=>ids.map(id=>{
        const actor=dbg.actors[id],clip=actor.act.Cast;
        const fake={...game.p,castN:-99,cast:{t:.42,d:1}};
        const at=()=>clip.time/clip.getClip().duration;
        actor.pose(fake,.05);
        const first=at();
        actor.pose(fake,.05);
        const repeat=at();
        const hand=actor.bones.handR ?? actor.root;
        const anchor=hand?.getWorldPosition(hand.position.clone()).toArray();
        const validAnchor=anchor?.every(Number.isFinite);
        fake.cast.t=.83;
        actor.pose(fake,0);
        const later=at();
        actor.pose({...fake,cast:null,castN:-98,sw:.2,swd:.2,move:0},.016);
        const resumed=!clip.paused && at()>0 && at()<.2;
        if(id===game.P.champ)actor.pose(game.p,.016);
        else actor.root.visible=false;
        return {id,first,repeat,later,resumed,validAnchor};
      }),heroes);
      for(const {id,first,repeat,later,resumed,validAnchor} of results){
        assert.ok(resumed,id+' basic playback');
        assert.ok(validAnchor,id+' release anchor');
        assert.ok(Math.abs(first-.42)<1e-5 && first===repeat && Math.abs(later-.83)<1e-5,id);
      }
      // Isolated, temporary renderer probe. Do not mutate the saved skill rank.
      const counts=await page.evaluate(()=>{
        const before=game.sk.basic.orbs;
        try {
          game.sk.basic.orbs=5;
          game.orbit(0);
          game.fx.orbit(game,0);
          return [game.fx.orbs.count,game.fx.arcs.geometry.drawRange.count];
        } finally {
          game.sk.basic.orbs=before;
          game.fx.orbit(game,0);
        }
      });
      assert.deepEqual(counts,[5,0]);
      // In the isolated camp, saturate the real Three.js pool without dealing damage.
      const warnings=await page.evaluate(()=>{
        const fx=game.fx;
        fx.clear();
        const initial=fx.rings.length;
        const areas=Array.from({length:45},(_,i)=>game.tele(game.p.x+i%9,game.p.z+(i/9|0),1,1,0));
        for(let i=0;i<60;i++)fx.ring(0,0,1,.3,[0,1,1]);
        fx.update(.05);
        const intact=areas.every(a=>a.visual.token===a.visualToken && a.visual.m.visible &&
          a.visual.l===1 && a.visual.m.material.uniforms.kind.value===1);
        game.ground(.25);
        const synced=areas.every(a=>a.visual.m.material.uniforms.k.value===.25);
        const first=areas[0];
        game.cancelTele(first);
        const next=fx.ring(0,0,1,.3,[0,1,1]);
        fx.cancelRing(first.visual,first.visualToken);
        const reused=next===first.visual && next.m.visible && next.m.renderOrder===1;
        for(const area of areas.slice(1))game.cancelTele(area);
        game.ground(0);
        fx.clear();
        return {initial,intact,synced,reused,remaining:fx.rings.length};
      });
      assert.deepEqual(warnings,{initial:40,intact:true,synced:true,reused:true,remaining:40});
      assert.deepEqual(errors,[]);
      console.log('PASS: '+(mobile?'emulated mobile touch/end/cancel/auto/skill/reload/viewport':'desktop keyboard/inventory/equip/pause/skill/reload'));
    }finally{await context.close()}
  }
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
