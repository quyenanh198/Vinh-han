// Runs before a deploy: writes game/version.json, the exact list of files that go out, so a live site can be compared with a commit.
import {readdirSync,readFileSync,writeFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
export function manifest(root=new URL('../game/',import.meta.url).pathname){
  const files={},walk=d=>{for(const f of readdirSync(root+d).sort()){const p=d+f;if(p==='version.json'||f.startsWith('.'))continue;if(statSync(root+p).isDirectory())walk(p+'/');else files[p]=createHash('sha256').update(readFileSync(root+p)).digest('hex').slice(0,16);}};walk('');
  return {id:createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0,12),files};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const git=(...a)=>{try{return execFileSync('git',a,{encoding:'utf8'}).trim();}catch{return '';}};
  const m={...manifest(),commit:git('rev-parse','HEAD'),clean:!git('status','--porcelain'),built:new Date().toISOString()};
  if(process.argv[2]!=='print')writeFileSync(new URL('../game/version.json',import.meta.url),JSON.stringify(m,null,1)+'\n');
  console.log(m.id,m.commit.slice(0,9),m.clean?'':'(uncommitted changes)',Object.keys(m.files).length+' files');
}
