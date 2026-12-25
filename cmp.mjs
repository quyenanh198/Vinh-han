// model from the reference picture's own framing, next to the picture: cmp.png (full) and crops
import {createRequire} from 'node:module';import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {readFileSync} from 'node:fs';import {extname} from 'node:path';
const {chromium}=createRequire(process.env.HOME+'/macmini-hub/apps/ntvv/package.json')('playwright'),W=process.env.HOME+'/arpg/';
const mt={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.png':'image/png'};
const sv=createServer(async(q,a)=>{try{const u=q.url.split('?')[0],f=u=='/'?'web/index.html':u=='/mage.glb'?'out/mage.glb':'web'+u;a.setHeader('content-type',mt[extname(f)]||'');a.end(await readFile(W+f))}catch{a.statusCode=404;a.end()}}).listen(0);
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']});const p=await b.newPage({viewport:{width:700,height:700},deviceScaleFactor:2});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:'+sv.address().port);await p.waitForFunction('window.ready',null,{timeout:40000});await p.addStyleTag({content:'header,nav,#fps{display:none!important}'});
await p.evaluate(()=>{window.hold=1;for(let i=0;i<60;i++)dbg.step(1/60);const c=dbg.cam,d=9;c.fov=2*Math.atan(2.156/2/d)*180/Math.PI;c.updateProjectionMatrix();dbg.orbit.maxDistance=50;c.position.set(-.031,1.02,d);dbg.orbit.target.set(-.031,1.0,0);dbg.orbit.enableDamping=false;for(let i=0;i<3;i++)dbg.step(1/600);dbg.comp.render()});
await p.screenshot({path:W+'out/mine.png'});
const R='data:image/webp;base64,'+readFileSync(W+'out/ref.webp').toString('base64'),M='data:image/png;base64,'+readFileSync(W+'out/mine.png').toString('base64');
const q=await b.newPage({viewport:{width:1600,height:800}});
const pair=async(n,x,y,s)=>{const z=800/s,c=u=>`<div style="width:800px;height:800px;overflow:hidden;position:relative"><img src="${u}" style="position:absolute;width:${700*z}px;left:${-x*z}px;top:${-y*z}px"></div>`;await q.setContent(`<body style="margin:0;display:flex">${c(R)}${c(M)}`);await q.screenshot({path:W+`out/cmp_${n}.jpg`,type:'jpeg',quality:88})};
for(const a of (process.argv[2]?JSON.parse(process.argv[2]):[['full',0,0,700],['face',215,20,300],['torso',255,280,220],['arm',140,320,200],['skirt',225,430,260]]))await pair(...a);
await b.close();sv.close();
