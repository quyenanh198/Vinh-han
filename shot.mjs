// serves web/, drives the page with a fixed clock, saves frames
import {createRequire} from 'node:module';import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {extname} from 'node:path';
const {chromium}=createRequire(process.env.HOME+'/macmini-hub/apps/ntvv/package.json')('playwright'),W=process.env.HOME+'/arpg/';
const mt={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.png':'image/png'};
const sv=createServer(async(q,a)=>{try{const u=q.url.split('?')[0],f=u=='/'?'web/index.html':u=='/mage.glb'?'out/mage.glb':'web'+u;a.setHeader('content-type',mt[extname(f)]||'');a.end(await readFile(W+f))}catch{a.statusCode=404;a.end()}}).listen(0);
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']});
const mk=async(w,h,mob)=>{const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:mob?2:1});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>['error','warning'].includes(m.type())&&console.log(m.type(),m.text().slice(0,300)));await p.goto('http://localhost:'+sv.address().port);await p.waitForFunction('window.ready',null,{timeout:40000});return p};
const adv=(p,s)=>p.evaluate(s=>{window.hold=1;for(let i=0;i<s*60;i++)dbg.step(1/60);dbg.comp.render()},s);
const O=W+'out/w_';
await Promise.all([(async()=>{const p=await mk(1000,1000);await p.waitForTimeout(2500);console.log('fps',await p.textContent('#fps'));await adv(p,1);await p.screenshot({path:O+'1idle.png'});
 await p.evaluate(()=>{dbg.cam.position.set(.35,1.45,2.6);dbg.orbit.target.set(0,1.35,0)});await adv(p,.1);await p.screenshot({path:O+'2face.png'});
 await p.evaluate(()=>{dbg.cam.position.set(-3,1.5,-4.6);dbg.orbit.target.set(0,.95,0)});await adv(p,.1);await p.screenshot({path:O+'3back.png'});await p.evaluate(()=>{dbg.cam.position.set(1.5,1.0,1.5);dbg.orbit.target.set(.5,.62,.05)});await adv(p,.1);await p.screenshot({path:O+'6hand.png'})})(),
(async()=>{const p=await mk(1000,1000);await p.evaluate(()=>dbg.view('game',true));await adv(p,1);await p.evaluate(()=>dbg.cast());let i=0;for(const s of [.42,.15,.2,.25]){await adv(p,s);await p.screenshot({path:O+'5cast'+i+++'.png'})}
 await p.evaluate(()=>{dbg.cam.position.set(6,1.6,2.2);dbg.orbit.target.set(0,.9,1)});await adv(p,2);await p.evaluate(()=>dbg.cast());await adv(p,.62);await p.screenshot({path:O+'5cast9.png'})})(),
(async()=>{const p=await mk(1000,1000);await p.evaluate(()=>{dbg.setBase('run');dbg.cam.position.set(5.6,1.3,1.8);dbg.orbit.target.set(0,.9,0)});await adv(p,1.5);for(let i=0;i<4;i++){await adv(p,.1667);await p.screenshot({path:O+'4run'+i+'.png'})}})(),
(async()=>{const p=await mk(390,844,1);await adv(p,1);await p.screenshot({path:O+'9phone.png'});console.log('overflow',await p.evaluate('document.documentElement.scrollWidth'))})()]);
await b.close();sv.close();
