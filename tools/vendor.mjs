// node tools/vendor.mjs <path to node_modules/three> : copies the parts of three.js the game uses, and nothing else, into game/vendor.
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {dirname,join,posix} from 'node:path';
import {createHash} from 'node:crypto';
const from=process.argv[2];if(!from)throw Error('Give the path of an installed three package');
const root=new URL('../game/',import.meta.url).pathname,version=JSON.parse(readFileSync(join(from,'package.json'))).version;
if(version!=='0.188.0')throw Error('Expected three 0.188.0, found '+version);
const jobs=new Map(),want=(src,to)=>jobs.has(to)||jobs.set(to,src),imports=s=>[...s.matchAll(/(?:from|import)\s*['"]([^'"]+)['"]/g)].map(m=>m[1]);
for(const f of readdirSync(root))if(/\.(js|html)$/.test(f))for(const i of imports(readFileSync(join(root,f),'utf8')))if(i.startsWith('three/addons/'))want('examples/jsm/'+i.slice(13),'addons/'+i.slice(13));
want('build/three.module.js','build/three.module.js');want('LICENSE','LICENSE');
const files={};
for(const [to,src] of jobs){      // a Map can grow while it is walked, so imports of imports are followed too
  const s=readFileSync(join(from,src),'utf8'),out=join(root,'vendor/three',to);mkdirSync(dirname(out),{recursive:true});writeFileSync(out,s);
  files[to]={bytes:Buffer.byteLength(s),sha256:createHash('sha256').update(s).digest('hex')};
  if(src!=='LICENSE')for(const i of imports(s))if(i.startsWith('.'))want(posix.join(posix.dirname(src),i),posix.join(posix.dirname(to),i));
}
writeFileSync(join(root,'vendor/three/manifest.json'),JSON.stringify({package:'three',version,files},null,1)+'\n');
console.log(version,Object.keys(files).length+' files',Object.values(files).reduce((n,f)=>n+f.bytes,0)+' bytes');
