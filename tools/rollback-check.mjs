// node tools/rollback-check.mjs <git ref> : can the older build at <ref> open saves written by this one, play on, and hand them back?
import {execFileSync} from 'node:child_process';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import * as D from '../game/data.js';
import * as S from '../game/save.js';
import {Game,fresh,migrate} from '../tests/harness.mjs';
import {progress} from './progress.mjs';
import {waysOf} from '../game/mastery.js';
const ref=process.argv[2]||'origin/main',dir=mkdtempSync(join(tmpdir(),'vh-old-'));
execFileSync('sh',['-c','git archive "$1" game | tar x -C "$2"','sh',ref,dir],{cwd:new URL('..',import.meta.url).pathname});
const O=await import(pathToFileURL(join(dir,'game/save.js')).href),OD=await import(pathToFileURL(join(dir,'game/data.js')).href);
for(const id of Object.keys(D.CHAMPS)){
  D.use(id);let P=migrate({...fresh(id),...progress(id,4,{seed:5,way:0})});P.tier=P.at=4;P.gems=Object.fromEntries(Object.keys(P.rank).filter(k=>P.rank[k]&&D.TREE[k].sk).map(k=>[k,{sup:[]}]));let uid=1;for(const it of D.owned(P))it.id=uid++;D.setUid(uid);
  const G=new Game(null,null,P,{seed:2});G.enter('camp');G.saveLoad(0,'Thử');P.mods=['lord'];P.runs={defend:1};P.pity={grave:3};P.filt=1;P.fav=[D.key(P.eq.weapon)];
  const now=S.encode(P,id,1,1000),prep=(q,c)=>S.prepareLegacy(q,c,{fresh,migrate}),old=O.inspect(now,id,prep);assert.equal(old.status,'ok',id+' '+old.reason);
  const Q=old.profile;OD.use(id);Q.kills++;const back=S.inspect(O.encode(Q,id,2,2000),id,prep),N=back.profile;assert.equal(back.status,'ok');
  assert.equal(N.kills,P.kills+1);assert.deepEqual(N.eq,P.eq);assert.deepEqual(N.mast,P.mast);assert.deepEqual(N.loads,P.loads);assert.equal(N.pts,P.pts);
  assert.ok(waysOf(id).some(w=>w.id===N.mast.pick));console.log(id,'opened by',ref,'and back without loss');
}
