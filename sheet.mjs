// contact sheet: node sheet.mjs out.jpg cols width a.png b.png ...
import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';
const {chromium}=createRequire(process.env.HOME+'/macmini-hub/apps/ntvv/package.json')('playwright');const [o,c,w,...f]=process.argv.slice(2);
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:+w,height:300}});
await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${c},1fr)">`+f.map(x=>`<img style="width:100%" src="data:image/png;base64,${readFileSync(x).toString('base64')}">`).join(''));
await p.screenshot({path:o,fullPage:true,type:'jpeg',quality:88});await b.close();
