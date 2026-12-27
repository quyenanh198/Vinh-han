// Persistence layer, independent of DOM, game loop, and browser globals.
// v7 envelope is stored under a NEW key; legacy v1–v6 keys remain untouched.
import * as D from './data.js';
import { validMast } from './mastery.js';
import { validLoads } from './loadout.js';
import { validMods } from './encounter.js';
export const SAVE_SCHEMA = 7, MAX_SAVE_CHARS = 2_000_000;
const own = (o, k) => Object.hasOwn(o, k);
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const integer = (v, min = 0) => Number.isSafeInteger(v) && v >= min;
const number = v => Number.isFinite(v);
const nonnegative = v => number(v) && v >= 0;
const safeText = v => typeof v === 'string' && v.length <= 512 && !/[<>&"']/u.test(v);
const assert = (ok, field) => { if (!ok) throw new Error('Invalid save: ' + field); };
const zones = ['grave', 'crypt', 'frost'];
const fields = ['rank','soul','kinds','gems','bar','eq','up','st','cur','done'];
const intFields = ['lv','pts','tier','at','best','def','kills','deaths'];
const noUnsafeKeys = (v, depth = 0) => {
  assert(depth <= 32, 'nesting');
  if (typeof v === 'number') assert(number(v), 'non-finite number');
  if (object(v) || Array.isArray(v)) for (const [k,x] of Object.entries(v)) {
    assert(!['__proto__','constructor','prototype'].includes(k), 'unsafe key');
    noUnsafeKeys(x, depth + 1);
  }
};
function parse(raw) {
  assert(typeof raw === 'string' && raw.length <= MAX_SAVE_CHARS, 'size');
  const v = JSON.parse(raw); noUnsafeKeys(v); assert(object(v), 'root'); return v;
}
// Preflight before older migration (which assumes arrays/objects and loops over ranks).
function preflight(P, champ) {
  assert(integer(P.v, 1) && P.v <= 6, 'version');
  assert(!own(P, 'champ') || P.champ === champ, 'champion mismatch');
  for (const k of ['lv','eq','bag',...(P.v>=5?['pts','rank','gems']:[])]) assert(own(P,k), 'missing '+k);
  for (const k of fields) if (own(P,k)) assert(object(P[k]), k);
  for (const k of intFields) if (own(P,k)) assert(integer(P[k], k === 'lv' ? 1 : 0) || (P.v===1 && k==='tier' && object(P[k]) && Object.keys(P[k]).length===0), k);
  for (const k of ['xp','ess']) if (own(P,k)) assert(nonnegative(P[k]), k);
  if (own(P,'rank')) for (const [k,r] of Object.entries(P.rank)) assert(safeText(k) && integer(r) && r <= 100000, 'rank.'+k);
  if (own(P,'bag')) assert(Array.isArray(P.bag), 'bag');
  for (const [k,g] of Object.entries(P.gems || {})) assert(object(g) && Array.isArray(g.sup), 'gems.'+k);
  for (const it of [...(P.bag || []), ...Object.values(P.eq || {}).filter(Boolean), ...Object.values(P.gems || {}).flatMap(g=>g.sup.filter(Boolean))]) {
    assert(object(it) && (it.t === 'gear' || it.t === 'gem'), 'item shape');
    if (it.t === 'gear') assert(object(it.imp) && Array.isArray(it.mods) && it.mods.every(m=>Array.isArray(m) && m.length===3), 'gear shape');
  }
}
export function validatePayload(P, champ) {
  preflight(P, champ);
  assert(P.v === 6 && P.champ === champ && own(D.CHAMPS, champ), 'payload version/champion');
  for (const k of fields) assert(object(P[k]), k);
  for (const k of intFields) assert(integer(P[k], k === 'lv' ? 1 : 0), k);
  for (const k of ['xp','ess']) assert(nonnegative(P[k]), k);
  assert(P.at <= P.tier && typeof P.auto === 'boolean', 'tier/auto');
  assert(integer(P.rank.basic, 1), 'basic rank');
  for (const [id,r] of Object.entries(P.rank)) assert(own(D.TREE,id) && r <= D.TREE[id].max, 'rank.'+id);
  for (const id of Object.keys(D.ATTR)) assert(nonnegative(P.soul[id]), 'soul.'+id);
  for (const [k,v] of Object.entries(P.kinds)) assert(own(D.MOBS,k) && integer(v), 'kills.'+k);
  for (const [k,v] of Object.entries(P.st)) assert(own(D.BOARD,k) && integer(v), 'board.'+k);
  for (const [k,v] of Object.entries(P.up)) assert(safeText(k) && integer(v), 'upgrade.'+k);
  for (const id of Object.keys(D.CUR)) assert(integer(P.cur[id]), 'currency.'+id);
  for (const [z,v] of Object.entries(P.done)) assert(zones.includes(z) && integer(v) && v <= P.tier + 1, 'done.'+z);
  assert(P.bar.lmb === 'basic', 'basic binding');
  for (const [slot,id] of Object.entries(P.bar)) assert(D.SLOTS.some(s=>s[0]===slot) && (id===null || own(D.SKILLS,id) && P.rank[id]>0), 'binding.'+slot);
  assert(Array.isArray(P.bag) && object(P.gems.basic), 'inventory/basic skill');
  const ids = new Set();
  const item = (it, type) => {
    assert(object(it) && integer(it.id,1) && !ids.has(it.id), 'item ID'); ids.add(it.id);
    assert((it.c===undefined || integer(it.c,1)) && integer(it.rar) && it.rar<=3 && safeText(it.n), 'item metadata');
    if (type) assert(it.t===type, 'item type');
    if (it.t==='gem') assert(own(D.SUP,it.k) && it.rar===0, 'support gem');
    else {
      assert(it.t==='gear' && own(D.GEAR,it.slot) && integer(it.ilvl,1) && safeText(it.base) && (it.d===undefined || safeText(it.d)), 'gear metadata');
      for (const [k,v] of Object.entries(it.imp)) assert(own(D.STAT,k) && number(v), 'implicit');
      for (const [k,v,side] of it.mods) assert(own(D.STAT,k) && number(v) && (side===0 || side===1), 'modifier');
    }
  };
  for (const it of P.bag) item(it);
  for (const [slot,it] of Object.entries(P.eq)) {
    assert(D.EQ.includes(slot), 'equip slot');
    if (it!==null) { item(it,'gear'); assert(D.slotOf(slot)===it.slot, 'equipped type'); }
  }
  for (const [id,g] of Object.entries(P.gems)) {
    assert(own(D.SKILLS,id) && P.rank[id]>0 && g.sup.length<=D.socketCount(P,id), 'skill gems.'+id);
    for (const it of g.sup) if (it!==null) item(it,'gem');
  }
  for (const [id,r] of Object.entries(P.rank)) if (r && own(D.SKILLS,id)) assert(object(P.gems[id]), 'missing learned skill');
  // Optional fields added after schema 7 was fixed. Older builds ignore them, so the schema number stays.
  assert(validMast(P.mast, champ, P.lv), 'mastery');
  assert(P.mods === undefined || validMods(P.mods), 'map modifiers');
  assert(P.runs === undefined || object(P.runs) && Object.entries(P.runs).every(([k,n]) => ['endless','defend'].includes(k) && integer(n)), 'run records');
  assert(P.pity === undefined || object(P.pity) && Object.entries(P.pity).every(([z,n]) => zones.includes(z) && integer(n)), 'pity');
  assert(P.filt === undefined || integer(P.filt) && P.filt <= 2, 'filter');
  assert(P.fav === undefined || Array.isArray(P.fav) && P.fav.length <= 500 && P.fav.every(safeText), 'favourites'); assert(validLoads(P.loads, champ, P.lv), 'loadouts');
  if (P.tierPoints !== undefined) {
    const L=P.tierPoints;
    assert(object(L) && Number.isSafeInteger(L.legacyPoints) && integer(L.remaining) && integer(L.grants) && object(L.max) && object(L.clears), 'tier ledger');
    let cleared=0, known=0, unknown=0, unknownCleared=0;
    for (const z of zones) {
      const max=L.max[z], a=L.clears[z]; assert(integer(max) && max<=(P.done[z]||0) && Array.isArray(a), 'tier ledger.'+z);
      let last=-1, hasMax=false;
      for (const range of a) {
        assert(Array.isArray(range) && range.length===2 && integer(range[0],1) && integer(range[1],range[0]) && range[0]>last+1 && range[1]<=(P.done[z]||0), 'clear interval');
        const [lo,hi]=range; cleared+=hi-lo+1; last=hi;
        if (lo<=max && hi>=max) hasMax=true;
        unknownCleared+=Math.max(0,Math.min(hi,max-1)-lo+1);
      }
      assert((last===-1 ? 0 : last)===(P.done[z]||0) && (!max || hasMax), 'clear high-water');
      known+=max>0?1:0; unknown+=Math.max(0,max-1);
    }
    const reserve=Math.min(unknown,Math.max(0,Math.floor(L.legacyPoints/2)-known));
    assert(L.remaining<=reserve && reserve-L.remaining<=unknownCleared && L.grants===cleared-known-(reserve-L.remaining), 'tier ledger totals');
    assert(D.earned(P)===P.pts+D.paid(P), 'point budget');
  }
  return P;
}
// Normalize through the existing, characterized game migration without touching storage.
export function prepareLegacy(P, champ, {fresh,migrate}) {
  const F=fresh(champ), merged={...F,...P,champ};
  // The repository's original v1 browser fixture uses an empty tier object and
  // minimal support-gem records. These are well-defined omissions, not guessed clears.
  if(P.v===1 && object(P.tier) && Object.keys(P.tier).length===0) merged.tier=0;
  if(P.v<=2) for(const it of [...merged.bag,...Object.values(merged.gems).flatMap(g=>g.sup.filter(Boolean))]) {
    if(it.t==='gem' && own(D.SUP,it.k)) { if(it.n===undefined)it.n='Ngọc '+D.SUP[it.k].n; if(it.rar===undefined)it.rar=0; }
  }
  for (const k of ['soul','cur','bar']) merged[k]={...F[k],...(P[k]||{})};
  // v1 intentionally has its historical tree conversion; do not invent a pre-v1 rank layout.
  const old=P.v<6?migrate(merged):merged;
  D.returnLockedGems(old); D.initTierPoints(old);
  return old;
}
// Non-cryptographic corruption check, never an anti-cheat mechanism.
export function checksum(s) {
  let h=0x811c9dc5;
  for (let i=0;i<s.length;i++) h=Math.imul(h^s.charCodeAt(i),0x01000193);
  return (h>>>0).toString(16).padStart(8,'0');
}
export function encode(P, champ, revision, savedAt) {
  assert(integer(revision,1) && integer(savedAt), 'revision/time');
  noUnsafeKeys(P);
  const payload=JSON.stringify(P);
  const copy=parse(payload); validatePayload(copy,champ);
  const body=JSON.stringify({schema:SAVE_SCHEMA,champ,revision,savedAt,payload});
  const raw=JSON.stringify({schema:SAVE_SCHEMA,champ,revision,savedAt,payload,checksum:checksum(body)});
  assert(raw.length<=MAX_SAVE_CHARS, 'envelope size'); return raw;
}
// Snapshot primitives before the old in-place stack and socket conversions.
// Missing historical fields remain distinguishable from zero-valued records.
function migrationSummary(P) {
  const items={gear:0,gems:0,bag:0,equipped:0,socketed:0};
  function add(it,location) {
    if (!it) return;
    const copies=P.v<3 || !integer(it.c,1) ? 1 : it.c;
    items[location]+=copies;
    items[it.t==='gem'?'gems':'gear']+=copies;
  }
  for(const it of P.bag)add(it,'bag');
  for(const it of Object.values(P.eq))add(it,'equipped');
  for(const g of Object.values(P.gems||{}))for(const it of g.sup)add(it,'socketed');
  const numericMap=map=>Object.fromEntries(Object.entries(map||{}).filter(([,v])=>number(v)));
  return {
    version:P.v,level:P.lv,xp:P.xp??null,points:P.pts??null,essence:P.ess??null,
    tier:integer(P.tier)?P.tier:null,activeTier:P.at??null,best:P.best??null,
    siegeBest:P.def??null,clears:numericMap(P.done),currencies:numericMap(P.cur),
    upgrades:numericMap(P.up),items
  };
}
export function inspect(raw, champ, prepare) {
  if (raw===null) return {status:'missing'};
  try {
    assert(own(D.CHAMPS,champ), 'champion');
    const doc=parse(raw);
    if (doc.schema>SAVE_SCHEMA || doc.v>6) return {status:'future',raw};
    if (own(doc,'schema')) {
      assert(doc.schema===SAVE_SCHEMA && doc.champ===champ && integer(doc.revision,1) && integer(doc.savedAt) && typeof doc.payload==='string', 'envelope');
      const {schema,revision,savedAt,payload}=doc;
      assert(doc.checksum===checksum(JSON.stringify({schema,champ,revision,savedAt,payload})), 'checksum');
      const P=parse(payload); if (P.v>6) return {status:'future',raw};
      validatePayload(P,champ);
      return {status:'ok',raw,profile:P,revision,savedAt};
    }
    preflight(doc,champ);
    const before=migrationSummary(doc);
    const P=prepare(doc,champ); validatePayload(P,champ);
    return {status:'legacy',raw,profile:P,revision:0,savedAt:null,
      migration:{before,after:migrationSummary(P)}};
  } catch (e) { return {status:'invalid',raw,error:String(e.message||e)}; }
}
export const saveKeys = champ => ({
  legacy:'vinhhan.save'+(champ==='ice'?'':'.'+champ),
  primary:'vinhhan.save.v7.'+champ,
  backup:'vinhhan.save.v7.'+champ+'.previous',
  quarantine:'vinhhan.save.v7.'+champ+'.quarantine'
});
// For a new save, preserve the original legacy key. For each later write, copy
// the last verified primary to previous before replacing primary. A failed write
// cannot delete both. Stale snapshots (another tab) fail closed.
export function createSaveStore(storage, prepare, clock=Date.now) {
  const valid = q => q.status==='ok' || q.status==='legacy';
  const read = champ => {
    try {
      const k=saveKeys(champ), primary=storage.getItem(k.primary), legacy=storage.getItem(k.legacy), previous=storage.getItem(k.backup), quarantine=storage.getItem(k.quarantine);
      const snapshot={primary,legacy,previous,quarantine};
      let result=inspect(primary!==null?primary:legacy,champ,prepare);
      if (primary!==null && result.status==='legacy') result={status:'invalid',raw:primary,error:'Missing v7 envelope'};
      const backup=inspect(previous,champ,prepare);
      if (backup.status==='future') result={...result,status:'future',error:'Future backup version'};
      else if (primary===null && previous!==null && result.status!=='future') result={...result,status:'recovery',error:'Primary missing; backup exists'};
      return {...result,snapshot,backup};
    } catch (e) { return {status:'unavailable',error:String(e.message||e)}; }
  };
  const same = (a,b) => a && b && ['primary','legacy','previous','quarantine'].every(k=>a[k]===b[k]);
  const commit = (champ,P,snapshot,replace=false) => {
    let retrySnapshot;
    try {
      const k=saveKeys(champ), now=read(champ), cur=now.snapshot;
      if (!['missing','legacy','ok',...(replace?['invalid','recovery']:[])].includes(now.status)) return {status:'blocked',reason:now.status};
      if (!same(cur,snapshot)) return {status:'conflict'};
      retrySnapshot={...cur};
      const revision=Math.max(now.revision||0,now.backup.revision||0)+1, raw=encode(P,champ,revision,clock());
      if (now.status==='ok' && JSON.stringify(now.profile)===JSON.stringify(P)) return {status:'ok',snapshot:cur,revision:now.revision,unchanged:true};
      let previous=cur.previous, quarantine=cur.quarantine;
      if (cur.primary!==null) {
        if (now.status==='ok') { storage.setItem(k.backup,cur.primary); previous=cur.primary; retrySnapshot.previous=previous; }
        else {
          // Preserve the corrupt primary verbatim. Never overwrite an earlier quarantine.
          if (quarantine!==null && quarantine!==cur.primary) return {status:'blocked',reason:'quarantine-exists'};
          if (quarantine===null) { storage.setItem(k.quarantine,cur.primary); quarantine=cur.primary; retrySnapshot.quarantine=quarantine; }
        }
      }
      storage.setItem(k.primary,raw);
      return {status:'ok',snapshot:{primary:raw,legacy:cur.legacy,previous,quarantine},revision};
    } catch(e) { return {status:'failed',snapshot:retrySnapshot,error:String(e.message||e)}; }
  };
  const write=(champ,P,snapshot)=>commit(champ,P,snapshot);
  // Call only after showing both candidate and destination and explicit user confirmation.
  const replace=(champ,raw,snapshot)=>{
    const candidate=inspect(raw,champ,prepare);
    if (!valid(candidate)) return {status:'blocked',reason:candidate.status};
    return commit(champ,candidate.profile,snapshot,true);
  };
  return {read,write,replace};
}
