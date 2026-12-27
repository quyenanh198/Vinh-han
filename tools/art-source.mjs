// node tools/art-source.mjs : the source pictures of ticket C-08 for the artist, with everything needed to take them again.
import {mkdirSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {chromium,serve} from '../gshot.mjs';
const out=new URL('../art/source/C-08/',import.meta.url).pathname;if(existsSync(out))rmSync(out,{recursive:true});mkdirSync(out,{recursive:true});
const git=(...a)=>execFileSync('git',a,{encoding:'utf8'}).trim(),sha=git('rev-parse','HEAD'),dirty=git('status','--porcelain','game');if(dirty)throw Error('Commit the game first, so that the SHA is true');
const server=await serve(),browser=await chromium.launch({channel:'chrome'}),SEED=20,items=[],bones={};
const SIZES={p:[390,844],l:[844,390],d:[1440,900]};
const MAIN={
  'ice-1-orb':['ice',S=>S.orbs(0)],'ice-3-orbs':['ice',S=>S.orbs(10)],'ice-5-orbs':['ice',S=>S.orbs(20)],
  'ice-shatter-with-boss-ring':['ice',S=>S.shatter(2)],
  'warrior-guard-perfect':['warrior',S=>S.guard('perfect')],'warrior-guard-empty':['warrior',S=>S.guard('empty')],
  'brute-quake-x4':['ice',S=>S.brute(0)],'brute-phase-2-quake-x7-and-line':['ice',S=>S.brute(1)]};
const EXTRA={'ice-shatter-before':['ice',S=>S.shatter(0)],'ice-shatter-after':['ice',S=>S.shatter(14)],'warrior-guard-normal':['warrior',S=>S.guard('normal')],'warrior-riposte-ready':['warrior',S=>S.guard('riposte')],'warrior-hit-from-the-side':['warrior',S=>S.guard('side')]};
for(const id of ['ice','fire','archer','warrior','brawler']){for(const [n,t] of [['start',.08],['release-42',.42],['recovery',.8]])EXTRA[`cast-${id}-${n}`]=[id,new Function('S',`return S.cast(${t})`)];EXTRA[`silhouette-${id}-snow`]=[id,S=>S.stand('frost')];EXTRA[`silhouette-${id}-sand`]=[id,S=>S.stand('crypt')];}
const setup=async seed=>{      // runs in the page: the loop is held and every scene is stepped by hand
  const D=await import('./data.js'),R=await import('./random.js'),G=game,wait=n=>{for(let i=0;i<n;i++){G.tick(1/60);dbg.fx.update(1/60);dbg.draw(1/60);}};
  window.hold=true;dbg.ui.setPref('coach',99);
  const begin=(zone,boss)=>{G.time=0;G.random=R.makeStreams(seed,seed);G.R=G.random.loot;G.P.lv=30;G.P.auto=false;G.god=true;for(const id of ['nova','spikes','storm','shield','blink'])if(!G.P.gems[id])G.learn(id);G.enter(zone);G.recalc(true);G.mobs=[];G.boss=null;G.p.cd={};G.p.cast=null;G.p.shield=G.p.hurt=G.p.inv=G.p.riposteUntil=G.p.parryUntil=0;G.p.ang=Math.PI/4;
    let best=null;for(let z=8;z<G.g.n-8&&!best;z++)for(let x=8;x<G.g.n-8;x++){let ok=true;for(let b=-5;b<=5&&ok;b++)for(let a=-5;a<=5;a++)if(G.g.at(x+a,z+b)){ok=false;break;}if(ok){best=[x+.5,z+.5];break;}}if(best)[G.p.x,G.p.z]=best;
    if(boss){const m=G.spawn('brute',G.p.x+3.4,G.p.z+1.2,{rar:3,boss:1,hp:40,s:1.55,name:'Kẻ Đào Mộ'});m.awake=true;m.cd=99;m.ang=-Math.PI/2;G.boss=m;return m;}};
  const settle=()=>{for(let i=0;i<90;i++)dbg.draw(1/60);};
  window.S={
    orbs(rank){G.P.rank.basic=Math.max(1,rank);begin('grave');G.recalc(true);const m=G.spawn('warrior',G.p.x+4,G.p.z+2);m.awake=true;m.cd=99;m.sp=0;settle();wait(30);return 'cầu bay quanh, không đánh';},
    shatter(after){G.P.rank.basic=20;const m=begin('grave',1);m.frost=5;m.frostUntil=99;G.p.marked=m;settle();G.tele(G.p.x,G.p.z,2.4,1.2,1);wait(12);if(after){G.hit(m,'nova');wait(after);}return after?after+' bước (1/60 giây) sau khi phá băng':'ngay trước khi phá băng, đủ 5 dấu';},
    guard(k){const m=begin('grave',1);settle();G.p.ang=Math.atan2(m.x-G.p.x,m.z-G.p.z);G.p.guardMeter=k==='empty'?4:100;G.p.shield=2;G.p.parryUntil=k==='perfect'||k==='riposte'?G.time+.15:0;if(k==='riposte')G.god=false,G.hurt(5,0,m),G.god=true;if(k==='side')G.god=false,G.hurt(30,0,{x:G.p.x-3,z:G.p.z+3}),G.god=true;wait(k==='riposte'||k==='side'?4:2);for(let i=0;i<20;i++)dbg.draw(1/60);return 'khiên đang giơ: '+k;},
    brute(ph){const m=begin('grave',1);m.phase=ph;m.hp=m.max*(ph?.45:.9);m.bi=2;settle();G.p.inv=99;G.bossMove(m,3.4);wait(ph?70:52);return (ph?70:52)+' bước sau khi trùm bắt đầu địa chấn';},
    cast(t){begin('grave');const m=G.spawn('warrior',G.p.x+3,G.p.z+1);m.awake=true;m.cd=99;m.sp=0;settle();G.p.mana=G.s.maxMana;G.cast('nova',{x:m.x,z:m.z});let n=0;while(G.p.cast&&G.p.cast.t<t*G.p.cast.d&&n++<200)wait(1);return `chiêu ${D.SKILLS.nova.n}, ${Math.round(100*(G.p.cast?G.p.cast.t/G.p.cast.d:1))}% thời gian ra chiêu`;},
    stand(z){begin(z);settle();wait(20);return 'đứng yên';},
    show(hud){dbg.draw(0);dbg.comp.render();const o=document.getElementById('over');dbg.overlay();dbg.ui.hud(G,0);document.getElementById('big').classList.remove('on');document.getElementById('log').textContent='';document.getElementById('save-state').textContent='';document.getElementById('hud').style.visibility=hud?'':'hidden';o.style.visibility=hud?'':'hidden';},
  };
};
const conv=await browser.newPage();
const webp=async png=>Buffer.from((await conv.evaluate(async b=>{const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);return c.toDataURL('image/webp',.75);},png.toString('base64'))).split(',')[1],'base64');
async function shoot(champ,size,quality,scenes,huds){
  const [w,h]=SIZES[size],page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});page.on('pageerror',e=>{throw e;});
  await page.addInitScript(([q,c])=>{localStorage['vinhhan.quality']=q;localStorage['vinhhan.last']=c;localStorage['vinhhan.zoom']='17';},[quality,champ]);
  await page.goto('http://localhost:'+server.address().port+'/index.html');await page.waitForSelector('body.ready #pick:not([hidden])');await page.click('#play');await page.waitForFunction(()=>!dbg.lobby());if(await page.isVisible('#p-help'))await page.click('#go');
  await page.waitForTimeout(500);await page.evaluate(setup,SEED);bones[champ]=await page.evaluate(c=>!!dbg.actors[c].bones.handR,champ);
  for(const [name,f] of scenes){const moment=await page.evaluate(`(${f})(S)`);for(const hud of huds){await page.evaluate(b=>S.show(b),hud);const file=`${name}--${w}x${h}-${quality}-${hud?'hud':'clean'}.webp`;writeFileSync(out+file,await webp(await page.screenshot()));items.push({file,scene:name,champion:champ,moment,width:w,height:h,orientation:w>h?'ngang':'dọc',preset:quality,hud,zoom:17,pixelRatio:1,seed:SEED,sha});}}
  await page.close();
}
const by=(set,c)=>Object.entries(set).filter(([,v])=>v[0]===c).map(([k,v])=>[k,String(v[1])]),jobs=[];
for(const c of ['ice','warrior'])for(const s of Object.keys(SIZES))for(const q of ['low','high'])jobs.push(()=>shoot(c,s,q,by(MAIN,c),[false,true]));
for(const c of ['ice','fire','archer','warrior','brawler'])jobs.push(()=>shoot(c,'d','high',by(EXTRA,c),[false]));
await Promise.all(Array.from({length:4},async()=>{while(jobs.length)await jobs.shift()();}));
items.sort((a,b)=>a.file<b.file?-1:1);
writeFileSync(out+'manifest.json',JSON.stringify({ticket:'C-08',sha,device:'giả lập: Chrome trên máy Mac, không phải điện thoại thật',browser:browser.version(),reducedMotion:false,releasePoint:Object.fromEntries(Object.entries(bones).sort().map(([k,v])=>[k,v?'xương handR có thật':'dự phòng: giữa thân, cao 1 mét'])),items},null,1)+'\n');
console.log(items.length,'pictures',bones);await browser.close();server.close();
