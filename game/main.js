import {sampleCast} from './cast-timing.js';
import {quality} from './quality.js';
import {makeClock} from './clock.js';
import {frameMeter} from './frame-meter.js';
const meter=frameMeter();
const clock=makeClock();
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Crowd, hero as HERO } from './mesh.js';
import * as World from './world.js';
import * as D from './data.js';
import { Fx } from './fx.js';
import { Game, fresh, migrate, tint } from './game.js';
import { UI } from './ui.js';
import * as S from './save.js';
import { wake, play, sound, setVolume } from './sfx.js';
import { cleanPrefs, isCalm } from './prefs.js';

const $ = i => document.getElementById(i), V = (x, y, z) => new T.Vector3(x, y, z), motionQuery = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer: coarse)').matches;
const R = new T.WebGLRenderer({ canvas: $('view'), powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1;
const scene = new T.Scene(); scene.fog = new T.Fog(0xcfe6ee, 26, 60); scene.background = new T.Color(0x07070b); const cam = new T.PerspectiveCamera(31, 1, 1, 170);
const hemi = new T.HemisphereLight(0x5f74a8, 0x1c1713, .7), moon = new T.DirectionalLight(0x9db4e8, 1.5); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .03; scene.add(hemi, moon, moon.target);
const lamp = new T.PointLight(0xffecd4, 1.5, 12, 1.5); scene.add(lamp); const spell = new T.PointLight(0x58c8ff, 0, 11, 1.5); scene.add(spell); const pool = Array.from({ length: touch ? 4 : 7 }, () => { const l = new T.PointLight(0xff8a38, 0, 10, 1.6); scene.add(l); return l; });
const warm = new T.Color(0xffc890), fx = new Fx(scene); let G, W, crowds = {}, chests = [], swirls = [];
const comp = new EffectComposer(R, new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: touch ? 0 : 4 })), bloom = new UnrealBloomPass(new T.Vector2(256, 256), .38, .5, 1.0);
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, hurt: { value: 0 }, low: { value: 0 }, dead: { value: 0 }, c: { value: new T.Vector2(.5, .5) }, asp: { value: 1.7 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse;uniform float hurt,low,dead,asp;uniform vec2 c;
  void main(){vec3 k=texture2D(tDiffuse,v).rgb;float g=dot(k,vec3(.3,.6,.1));k=mix(vec3(g),k,1.10-dead);k=mix(k,k*k*(3.-2.*k),.16);vec2 d=(v-c)*vec2(asp,1.);float r=length(d);k*=mix(vec3(1.),vec3(.80,.86,.94),smoothstep(.45,1.1,r));k=mix(k,k*vec3(1.05,.42,.38)+vec3(.10,0.,0.),smoothstep(.28,.95,r)*clamp(hurt+low,0.,1.));gl_FragColor=vec4(k*(1.-dead*.35),1.);}` });
comp.addPass(new RenderPass(scene, cam)); comp.addPass(bloom); comp.addPass(new OutputPass()); comp.addPass(grade);
let prefs = cleanPrefs(localStorageGet('prefs')), calm = isCalm(prefs, motionQuery.matches);
const ov = $('over'), O = ov.getContext('2d'); let w = 1, h = 1, pr = 1, qual = 1;
function localStorageGet(k) { try { return localStorage.getItem('vinhhan.' + k); } catch { return null; } } const put = (k, v) => { try { localStorage.setItem('vinhhan.' + k, v); return true; } catch { return false; } };
const size = () => { meter.reset(); w = innerWidth; h = innerHeight; R.setPixelRatio(qual); R.setSize(w, h, false); comp.setPixelRatio(qual); comp.setSize(w, h); pr = Math.min(2, devicePixelRatio); ov.width = w * pr; ov.height = h * pr; cam.aspect = w / h; cam.updateProjectionMatrix(); grade.uniforms.asp.value = w / h; fx.pm.uniforms.px.value = h * qual / (2 * Math.tan(cam.fov * Math.PI / 360)); }; addEventListener('resize', size);

const qualitySelect=$('quality');
function applyQuality(key) {
  meter.reset();
  const settings=quality(key,touch,devicePixelRatio,localStorageGet('qual'),calm);
  qualitySelect.value=settings.mode;
  fx.quality=settings;
  bloom.enabled=settings.bloom;
  qual=settings.ratio;
  size();
}
qualitySelect.onchange=()=>{
  applyQuality(qualitySelect.value);
  put('quality',qualitySelect.value);
};
applyQuality(localStorageGet('quality'));
function applyPrefs() {
  const was=calm; calm=isCalm(prefs,motionQuery.matches);
  document.body.classList.toggle('calm',calm); document.body.classList.toggle('bigtext',prefs.big); document.body.classList.toggle('contrast',prefs.contrast);
  setVolume(prefs.volume); if(was!==calm)applyQuality(qualitySelect.value);
}
const setPref=(k,v)=>{ prefs=cleanPrefs({...prefs,[k]:v}); if(ui)ui.prefs=prefs; put('prefs',JSON.stringify(prefs)); applyPrefs(); };
motionQuery.addEventListener('change',applyPrefs);

// ---- hero ----
// one model for each champion; the same class moves the hero, the allies of the siege and the five in the choosing screen
class Actor {
  constructor(id, gl) { this.id = id; this.act = {}; this.bones = {}; this.n = 0; const o3 = this.root = gl.scene; o3.scale.setScalar(.95); o3.visible = false; o3.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (o.material.emissiveIntensity) o.material.emissiveIntensity *= .8; } if (o.isBone) this.bones[o.name] = o; }); scene.add(o3); this.mix = new T.AnimationMixer(o3); for (const c of gl.animations) this.act[c.name] = this.mix.clipAction(c); this.act.Cast.setLoop(T.LoopOnce); this.act.Cast.clampWhenFinished = true; this.cur = this.act.Idle; this.cur.play(); }
  fade(a, d) { if (!a || a === this.cur) return; a.reset().setEffectiveWeight(1).fadeIn(d).play(); this.cur?.fadeOut(d); this.cur = a; }
  strike(d) { const { act } = this; act.Cast.stop(); if (this.cur === act.Cast) this.cur = null; act.Cast.timeScale = act.Cast.getClip().duration / Math.max(.25, d); this.fade(act.Cast, .06); }
  pose(o, dt) {
    const { act, root } = this; root.visible = !o.dead; root.position.set(o.x, 0, o.z); const a = ((o.ang - root.rotation.y + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI; root.rotation.y += a * Math.min(1, dt * 16);
    if (o.cast) {
      if (this.activeCast!==o.cast) {
        this.activeCast=o.cast;
        this.n=o.castN;
        this.strike(o.cast.d);
      }
      sampleCast(act.Cast,o.cast);
    } else {
      this.activeCast=null;
      const swinging=o.sw>0 && o.move<.5;
      if (swinging && o.castN!==this.n) {
        this.n=o.castN;
        this.strike(o.swd*1.3*1.15);
      } else if (!swinging) {
        if (o.move>.5) {
          act.Run.timeScale=o.move/3.7;
          this.fade(act.Run,.12);
        } else this.fade(act.Idle,.2);
      }
    }
    this.mix.update(dt);
  }
}
const actors = {}, models = {}, model = id => models[id] ??= (id === 'ice' ? import('./ice-hero.js').then(m => m.iceHero()) : new GLTFLoader().loadAsync(D.CHAMPS[id].file)).then(gl => actors[id] = new Actor(id, gl), e => { delete models[id]; throw e; }); const only = ids => { for (const k in actors) if (!ids.includes(k)) actors[k].root.visible = false; };
const bubble = new T.Mesh(new T.IcosahedronGeometry(1.15, 3), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, a: { value: 0 }, c: { value: new T.Color(.18, .65, 1.1) } }, vertexShader: 'varying vec3 n,p,q;void main(){n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);p=normalize(-m.xyz);q=position;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 n,p,q;uniform float t,a;uniform vec3 c;void main(){float f=pow(1.-abs(dot(n,p)),2.2);float k=f+.12*smoothstep(.9,1.,sin(q.x*9.+t)*sin(q.y*9.-t)*sin(q.z*9.)+.6);gl_FragColor=vec4(c*k*a,k*a);}' })); scene.add(bubble);
// The hero faces +Z. The guard arc shares the 60 degree half-angle used by Game.block.
const guardArc=new T.Mesh(
  new T.RingGeometry(1.1,1.22,40,1,-5*Math.PI/6,2*Math.PI/3).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({color:0xffc64b,transparent:true,depthWrite:false,opacity:.8})
);
scene.add(guardArc);
const circle = new T.Mesh(new T.RingGeometry(.42, .52, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55, depthWrite: false })); circle.position.y = .04; scene.add(circle); const mark = new T.Mesh(new T.RingGeometry(.8, 1, 36).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xff4a2a, transparent: true, opacity: .75, depthWrite: false })); mark.visible = false; scene.add(mark);
const swirlMat = c => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new T.Color(...c) } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float t;uniform vec3 c;void main(){float r=length(v*vec2(1.,.95)),a=atan(v.y,v.x);float k=.5+.5*sin(a*3.+r*9.-t*3.2);k=k*k*(.35+r)+.6*smoothstep(.16,0.,abs(r-.82+.04*sin(a*7.+t*3.)));k*=smoothstep(1.,.9,r);gl_FragColor=vec4(c*(k*1.3+.18*smoothstep(1.,.3,r)),1.);}' });
const swirl = (x, z, a, c) => { const m = new T.Mesh(new T.CircleGeometry(1, 40).scale(1.05, 1.72, 1), swirlMat(c)); m.position.set(x, 1.95, z); m.rotation.y = a; scene.add(m); swirls.push(m); return m; };

// ---- zone changes ----
const onLeave = () => { cancelTravel(); clearControls(); if (W) { scene.remove(W.group); World.drop(W); } for (const c of chests) scene.remove(c.m); for (const s of swirls) { scene.remove(s); s.material.dispose(); s.geometry.dispose(); } chests = []; swirls = []; mark.visible = false; };
const onEnter = w2 => { W = w2; scene.add(W.group); const L = W.z.look || { fog: 0xdcebe0, hemi: [0xe4f1ff, 0xb5b070, 1.45], moon: [0xffe6b8, 2.8] }; scene.fog.color.set(L.fog); scene.background.set(L.fog); hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2] * 1; moon.color.set(L.moon[0]); moon.intensity = L.moon[1]; lt = 0;
  chests = W.chests.map(c => { const m = World.propMesh('chest', [[c.x, c.z, c.a, 1.05]]); scene.add(m); return { ...c, m }; }); W.sw = W.exit ? swirl(W.exit[0], W.exit[1], W.exit[2] || 0, [.2, .75, 1.5]) : null; if (W.sw) W.sw.visible = false; view.x = G.p.x; view.z = G.p.z; only([G.P.champ, ...G.team.map(a => a.champ)]); for (const a of G.team) model(a.champ).catch(() => {}); ui.siegeInit(G); };

// ---- input ----
const mouse = { x: 0, y: 0, on: false, L: false, Rb: false, mode: '' }, keys = {}, ray = new T.Raycaster(), plane = new T.Plane(V(0, 1, 0), 0), aim = V(), ndc = new T.Vector2(); let hover = null, hoverL = null, zoom = +localStorageGet('zoom') || 23, shE = 17, view = { x: 0, z: 0 }; const YAW = Math.PI / 4;
const things = () => { const o = []; if (!W) return o; if (W.way) o.push({ n: 'Bản đồ thế giới', x: W.way[0], z: W.way[1], f: () => ui.open('map'), r: 1.9 }); if (G.out) o.push({ n: G.z.id === 'camp' ? 'Cổng' : 'Về trại', x: G.out[0], z: G.out[1], f: () => travel('camp'), r: 1.6 }); for (const c of chests) if (!c.open) o.push({ n: 'Rương', x: c.x, z: c.z, f: () => openChest(c), r: 1.5 }); return o; };
const openChest = c => { if (c.open || !chests.includes(c)) return; c.open = true; const source=G.rewardTag('chest',{chest:chests.indexOf(c)}); scene.remove(c.m); c.m = World.propMesh('chesto', [[c.x, c.z, c.a, 1.05]]); scene.add(c.m); play('rare'); const n = 2 + (G.random.loot() * 3 | 0); for (let i = 0; i < n; i++) G.drop(G.rollGear(G.lv, 90 + G.s.mf), c.x, c.z,source); if (G.random.loot() < .45) G.drop(D.rollGem(G.R), c.x, c.z,source); if (G.random.loot() < .6) G.drop({ t: 'cur', k: 'shift', n: D.CUR.shift.n }, c.x, c.z,source); fx.burst(c.x, .6, c.z, 30, 3, .8, .35, [1.4, .9, .3]); };
const goTo = (x, z, near, f) => { const generation=G.instance; G.input.go = { x, z, near }; G.input.want = ()=>{if(G.instance===generation)f?.();}; };
const down = e => {
  wake(); if (e.target !== $('view') && e.target !== ov) return; if (lobby) { const q = spots().map(([id, x, z]) => [id, Math.abs(scr(x, 1, z)[0] - e.clientX)]).sort((a, b) => a[1] - b[1])[0]; if (q && q[1] < 110) ui.pick(q[0]); return; } ui.closeAll(); mouse.x = e.clientX; mouse.y = e.clientY; pick(); if (e.button === 2) { mouse.Rb = true; use('rmb'); return; } if (e.button) return; if (ui.place) { G.post(ui.place, aim.x, aim.z); ui.placing(null); mouse.mode = 'none'; return; } mouse.L = true; mouse.mode = 'move'; const b = lab.find(q => mouse.x > q[0] && mouse.x < q[0] + q[2] && mouse.y > q[1] && mouse.y < q[1] + q[3]);
  if (b) { mouse.mode = 'none'; const t = b[4]; if (t.f) goTo(...stand(t), t.r, t.f); else goTo(t.x, t.z, 1.1, () => G.take(t)); } else if (keys.shift || hover) mouse.mode = 'cast'; else { const t = things().find(q => Math.hypot(q.x - aim.x, q.z - aim.z) < (q.y ? 1.6 : 1)); if (t) { mouse.mode = 'none'; goTo(...stand(t), t.r, t.f); } else { G.input.want = null; order(true); } }
};
const stand = t => { const [x, z] = G.g.near(t.x, t.z); return Math.hypot(x - t.x, z - t.z) < t.r ? [x, z] : (() => { for (let r = 1; r < 4; r += .3) for (let a = 0; a < 6.28; a += .4) { const X = t.x + Math.cos(a) * r, Z = t.z + Math.sin(a) * r; if (G.g.free(X, Z)) return [X, Z]; } return [t.x, t.z]; })(); };
let ord = 0; const order = f => { if (!f && (ord -= 1) > 0) return; ord = 9; const [x, z] = G.g.near(aim.x, aim.z); G.input.go = { x, z }; if (f) fx.ring(x, z, .5, .35, [.4, .7, 1], 3); };
addEventListener('pointerdown', down); addEventListener('pointerup', e => { if (e.button === 2) mouse.Rb = false; else { mouse.L = false; mouse.mode = ''; } }); addEventListener('pointercancel', () => { mouse.L = mouse.Rb = false; mouse.mode = ''; }); addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = e.target === $('view') || e.target === ov; }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', clearControls);
const setZoom = z => { meter.reset(); zoom = Math.max(11, Math.min(36, z)); put('zoom', zoom.toFixed(1)); }; addEventListener('wheel', e => { if (e.target === $('view') || e.target === ov) setZoom(zoom + Math.sign(e.deltaY) * 1.4); }, { passive: true }); $('mn').onclick = () => $('mn').setAttribute('aria-expanded', $('tr').classList.toggle('open')); $('menu').addEventListener('click', () => { $('tr').classList.remove('open'); $('mn').setAttribute('aria-expanded', false); }); $('zin').onclick = e => { setZoom(zoom - 3); e.currentTarget.blur(); }; $('zout').onclick = e => { setZoom(zoom + 3); e.currentTarget.blur(); };
const pts = new Map(); let gap = 0; const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };      // two fingers on the ground: pinch to zoom
addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || e.target !== $('view')) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { gap = spread(); mouse.L = false; mouse.mode = ''; G.input.go = G.input.want = null; } }); addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2 && gap) { const q = spread(); setZoom(zoom * gap / Math.max(20, q)); gap = q; } }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { pts.delete(e.pointerId); gap = 0; });
const KM = { q: 'q', e: 'e', r: 'r', ' ': 'space' }; addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(); if (lobby) { const i = ui.ids.indexOf(ui.pk); if (k === 'arrowright' || k === 'arrowleft') ui.pick(ui.ids[(i + (k === 'arrowright' ? 1 : 4)) % 5]); if (k === 'enter' && !e.target.closest?.('button')) $('play').click(); return; } if (e.target.closest?.('button,[tabindex]') && (k === ' ' || k === 'enter') && ui.on) return; wake(); if (k === ' ') e.preventDefault(); if (e.repeat) return; keys[k] = true; if (Object.hasOwn(KM,k) && !ui.on) { pick(); use(KM[k]); } if (k === '1') G.flask(0); if (k === '2') G.flask(1); if (k === 't') ui.autoT(); if (k === 'g') G.rush(); if (k === '-') setZoom(zoom + 3); if (k === '=' || k === '+') setZoom(zoom - 3); if (k === 'f') { const l = G.loot.filter(q => Math.hypot(q.x - G.p.x, q.z - G.p.z) < 9).sort((a, b) => Math.hypot(a.x - G.p.x, a.z - G.p.z) - Math.hypot(b.x - G.p.x, b.z - G.p.z))[0]; if (l) goTo(l.x, l.z, 1.1, () => G.take(l)); } const pn = { i: 'bag', k: 'tree', p: 'tree', c: 'stat', b: 'mast', m: 'map', h: 'help' }[k]; if (pn) ui.toggle(pn); if (k === 'escape') ui.on ? ui.closeAll() : ui.open('help'); });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
const proj = V(), scr = (x, y, z) => { proj.set(x, y, z).project(cam); return [(proj.x + 1) / 2 * w, (1 - proj.y) / 2 * h, proj.z]; };
function pick() { ndc.set(mouse.x / w * 2 - 1, 1 - mouse.y / h * 2); ray.setFromCamera(ndc, cam); ray.ray.intersectPlane(plane, aim); hover = null; let b = 34; for (const m of G.mobs) { if (m.dead || !m.awake && Math.hypot(m.x - G.p.x, m.z - G.p.z) > 14) continue; const [x, y] = scr(m.x, .65 * m.s, m.z), d = Math.hypot(x - mouse.x, y - mouse.y) - 14 * m.s; if (d < b) { b = d; hover = m; } } }
const nearest = () => { let b = 13, r = null; for (const m of G.mobs) if (!m.dead) { const d = Math.hypot(m.x - G.p.x, m.z - G.p.z); if (d < b && G.g.sight(G.p.x, G.p.z, m.x, m.z)) { b = d; r = m; } } return r; };
const use = (slot,touch=false) => { if(lobby||ui.on||travelTimer!==null||document.hidden||G.p.dead)return; const id = G.P.bar[slot]; if (!id) return; const t = touch ? nearest() || { x: G.p.x + Math.sin(G.p.ang) * 6, z: G.p.z + Math.cos(G.p.ang) * 6 } : hover && !hover.dead && id !== 'blink' ? hover : aim; if(id!=='basic'){
    const queued=G.queueSkill(slot,t);
    if(queued && ui.fps)meter.queued(G.input.pending,performance.now());
    return queued;
  } G.cast(id, t.hp > 0 ? { x: t.x, z: t.z, m: t } : t); };
function control() {
  const i = G.input; let x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), y = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0); const c = Math.cos(YAW), s = Math.sin(YAW); i.dx = x * c + y * s; i.dz = -x * s + y * c; if (ui.pad) { i.dx = ui.pad[0] * c + ui.pad[1] * s; i.dz = -ui.pad[0] * s + ui.pad[1] * c; }
  if (mouse.on || mouse.L) pick(); if (mouse.L && mouse.mode === 'move') order(); if (mouse.L && mouse.mode === 'cast') use('lmb'); if (mouse.Rb && G.P.bar.rmb==='basic') use('rmb'); document.body.style.cursor = hover || mouse.mode === 'cast' ? 'crosshair' : '';
}

// ---- drawing ----
let lab = [], lt = 0, last = performance.now(), slow = 0, fast = 0, stop = 0; const font = (n, b = 500) => `${b} ${n}px "Baloo 2", system-ui, sans-serif`;
const LOOT = ['#ffffff', '#9fd0ff', '#ffe36b', '#ffa25c'];
const label = (x, y, t, c, o, bare) => { O.font = font(17); const W2 = O.measureText(t).width + 18, H = 25; let X = x - W2 / 2, Y = y - H; for (let k = 0; k < 14; k++) { const q = lab.find(l => X < l[0] + l[2] && X + W2 > l[0] && Y < l[1] + l[3] && Y + H > l[1]); if (!q) break; Y = q[1] - H - 2; } const hv = mouse.x > X && mouse.x < X + W2 && mouse.y > Y && mouse.y < Y + H; if (bare) { O.textAlign = 'left'; O.lineWidth = 4; O.strokeStyle = hv ? '#1f7fd6' : '#17304c'; O.strokeText(t, X + 9, Y + 18); O.lineWidth = 1; O.fillStyle = c; O.fillText(t, X + 9, Y + 18); lab.push([X, Y, W2, H, o]); return; } O.fillStyle = hv ? '#dff0ff' : '#fffffff0'; O.fillRect(X, Y, W2, H); O.strokeStyle = c; O.globalAlpha = hv ? 1 : .55; O.strokeRect(X + .5, Y + .5, W2 - 1, H - 1); O.globalAlpha = 1; O.fillStyle = c; O.textAlign = 'left'; O.fillText(t, X + 9, Y + 18); lab.push([X, Y, W2, H, o]); };
// Floating words stay on the screen and off the panels. The boxes are measured a few times a second, not every frame.
let boxes = [], boxT = 0;
const clear = (x, y, half, tall) => { if (performance.now() - boxT > 400) { boxT = performance.now(); boxes = ['deck', 'tr', 'boss'].map(i => $(i).getBoundingClientRect()).filter(b => b.width && b.height); } x = w > half * 2 ? Math.max(half, Math.min(w - half, x)) : w / 2; for (const b of boxes) if (x + half > b.left && x - half < b.right && y > b.top && y - tall < b.bottom) y = b.top > h / 2 ? b.top - 6 : b.bottom + tall + 4; return [x, y]; };
function overlay() {
  O.setTransform(pr, 0, 0, pr, 0, 0); O.clearRect(0, 0, w, h); lab = []; const p = G.p; O.lineWidth = 1;
  for (const t of things()) { const d = Math.hypot(t.x - p.x, t.z - p.z); if (d > 13 * wide()) continue; const [x, y, z] = scr(t.x, t.y || 1.5, t.z); if (z < 1) label(x, y, t.n, '#1668b8', t); } for (const l of [...G.loot].sort((a, b) => a.z + a.x - b.z - b.x)) { if (Math.hypot(l.x - p.x, l.z - p.z) > 16 * wide()) continue; const [x, y] = scr(l.x, .3, l.z); label(x, y, l.it.n, l.it.t === 'gem' ? '#7df2dc' : l.it.t === 'cur' ? '#ffd58a' : LOOT[l.it.rar || 0], l, 1); }
  for (const a of [...G.team, ...(G.core && !G.core.dead ? [G.core] : [])]) { if (a.dead) continue; const [x, y] = scr(a.x, a === G.core ? 2.9 : 2.05, a.z), b = a === G.core ? 92 : 50; O.fillStyle = '#17304cd0'; O.fillRect(x - b / 2 - 1, y - 1, b + 2, 7); O.fillStyle = a === G.core ? '#ff9a2e' : '#3ecb6c'; O.fillRect(x - b / 2, y, b * Math.max(0, a.life / a.max), 5); if (ui.place === a) { O.strokeStyle = '#ffe36b'; O.lineWidth = 3; O.strokeRect(x - b / 2 - 3, y - 3, b + 6, 11); O.lineWidth = 1; } }
  for (const m of G.mobs) { if (m.dead || !m.awake || m.boss || m.hp >= m.max && m !== hover) continue; const [x, y] = scr(m.x, m.s * (m.k === 'brute' ? 1.45 : 1.55), m.z), b = m.rar ? 54 : 38; if (x < -50 || x > w + 50) continue; O.fillStyle = '#17304cd0'; O.fillRect(x - b / 2 - 1, y - 1, b + 2, 6); O.fillStyle = m.frz > 0 ? '#8fe4ff' : '#f0503c'; O.fillRect(x - b / 2, y, b * Math.max(0, m.hp / m.max), 4); if (m.rar === 2) { O.font = font(15); O.textAlign = 'center'; O.fillStyle = '#ffe36b'; O.strokeStyle = '#17304c'; O.lineWidth = 3.5; O.strokeText(m.name, x, y - 6); O.fillText(m.name, x, y - 6); O.lineWidth = 1; } }
  // Warnings must be readable without colour and on every quality level.
  if (prefs.contrast) for (const a of G.areas) if (a.k === 'tele' && a.dmg > 0 && !a.cancelled) { O.beginPath(); for (let i = 0; i <= 28; i++) { const q = i / 28 * 6.2832, [x, y] = scr(a.x + Math.sin(q) * a.r, .06, a.z + Math.cos(q) * a.r); i ? O.lineTo(x, y) : O.moveTo(x, y); } O.lineWidth = 5; O.strokeStyle = '#1d1010'; O.stroke(); O.lineWidth = 2.5; O.strokeStyle = '#fff'; O.setLineDash([9, 6]); O.stroke(); O.setLineDash([]); O.lineWidth = 1; }
  O.textAlign = 'center'; for (const t of [...G.texts].sort((a, b) => a.s - b.s)) { const k = t.l / t.f, [x, y] = scr(t.x, t.y + (1 - k) * 1.1, t.z); O.globalAlpha = Math.min(1, k * 2.4); O.font = font(20 * t.s * (1 + .35 * Math.max(0, k - .8) * 5), 700); const [X, Y] = clear(x, y, O.measureText(t.t).width / 2 + 6, 20 * t.s); O.lineWidth = 4; O.strokeStyle = t.c[0] === '#' && t.f > 1 ? '#ffffff' : '#17304c'; O.strokeText(t.t, X, Y); O.fillStyle = t.c; O.fillText(t.t, X, Y); } O.globalAlpha = 1; O.lineWidth = 1; ui.map2d(G);
}
const sd = { x: 0, z: 0 }, dist = () => zoom * (w / h < .8 ? 1.25 : 1), wide = () => Math.max(1, dist() / 21);      // how much more ground is in view than at the usual distance
function draw(dt) {
  const p = G.p, t = fx.t, me = actors[G.P.champ], bones = me?.bones || {}; if (!lobby) { me?.pose(p, dt); for (const a of G.team) actors[a.champ]?.pose(a, dt); }
  guardArc.visible=!lobby && !p.dead && G.P.champ==='warrior' && p.shield>0;
  if (guardArc.visible) {
    const perfect=p.parryUntil>G.time;
    const ready=p.guardMeter>=(perfect?15:25);
    guardArc.position.set(p.x,.075,p.z);
    guardArc.rotation.y=p.ang;
    guardArc.material.color.setHex(!ready?0x92999e:perfect?0xfff7be:0xffae32);
    guardArc.material.opacity=ready ? .92 : .32;
    guardArc.scale.setScalar(perfect && !calm?1.12:1);
  }
  bubble.position.set(p.x, .95, p.z); bubble.material.uniforms.t.value = t * 2; const ba = bubble.material.uniforms.a; ba.value += ((p.shield > 0 ? 1.1 : 0) - ba.value) * Math.min(1, dt * 8); bubble.visible = ba.value > .02; circle.position.x = p.x; circle.position.z = p.z; circle.visible = !p.dead && !lobby; mark.visible = !!hover && !hover.dead; if (mark.visible) { mark.position.set(hover.x, .05, hover.z); mark.scale.setScalar(hover.r * 1.5); }
  if (!lobby && p.cast && !p.cast.fired && dt>0 && bones.handR) { const v = bones.handR.getWorldPosition(proj); fx.p(v.x, v.y, v.z, 0, .4, 0, .25, .5, ...D.CH.c); }
  if (!lobby && dt>0 && p.cast?.fired && me && me.lastRelease!==p.cast.castId) {
    me.lastRelease=p.cast.castId;
    const v=bones.handR?.getWorldPosition(proj) ?? proj.set(p.x,1,p.z);
    fx.burst(v.x,v.y,v.z,8,2,.18,.2,D.CH.c);
  }
  for (const k in crowds) crowds[k].begin(); for (const m of G.mobs) { if (m.gone || Math.abs(m.x - p.x) + Math.abs(m.z - p.z) > 46 * wide()) continue; const c = crowds[m.body], die = m.dead ? Math.min(1, m.dead / .7) : 0, fl = m.flash > 0 ? -1 : m.col[0], sink = m.dead > 7 ? (m.dead - 7) * .35 : 0, jit = m.frz > 0 && m.frz < .4 ? Math.sin(t * 90) * .03 : 0; const g = m.dead ? .15 : 1, x = m.k === 'wraith' ? .16 * (1 - die) : 0; c.push(m.x + jit, (m.y || 0) + x - sink, m.z, m.ang, m.s, c.row(m.clip, m.dead ? die : m.ct), c.row(m.pc, m.pt), m.mix, fl < 0 ? fl : m.col[0] * g, m.col[1] * g, m.col[2] * g, m.frz > 0 ? 1 : m.chill > 0 && !m.dead ? .38 : 0); } for (const k in crowds) crowds[k].end();
  fx.shots(G.shots); fx.orbit(G, dt); fx.loot(G.loot); World.sway(t); 
  if (W.sw) W.sw.visible = !!G.out; for (const s of swirls) s.material.uniforms.t.value = t;
  // lights near the camera get the few real lamps
  if ((lt -= dt) <= 0) { lt = .25; const near = W.lights.map(l => [Math.hypot(l.x - p.x, l.z - p.z), l]).filter(q => q[0] < 24).sort((a, b) => a[0] - b[0]); W.near = near.map(q => q[1]); const want = W.near.slice(0, pool.length); for (const l of pool) if (!want.includes(l.o)) l.o = null; for (const o of want) if (!pool.some(l => l.o === o)) { const l = pool.find(q => !q.o); l.o = o; l.color.set(o.c); if (o.fl) l.color.lerp(warm, .55); l.distance = o.r * 1.25; l.position.set(o.x, o.y + (o.fl ? .95 : .25), o.z); l.intensity = 0; } }
  for (const l of pool) { const o = l.o, v = o ? .28 * o.i * (o.fl ? .85 + .15 * Math.sin(t * 11 + o.x) + .10 * Math.sin(t * 23 + o.z) : .9 + .1 * Math.sin(t * 1.5 + o.x)) : 0; l.intensity += (v - l.intensity) * Math.min(1, dt * 5); } for (const o of W.near || []) if (o.fl) fx.flame(o.x, o.y - .12, o.z, dt, W.fire && o.x === W.fire[0] ? lobby ? .7 : 1.6 : o.i > 16 ? .9 : o.i < 8 ? 0 : .3, [1.1, .42, .10]);
  let e = 0, sx = p.x, sz = p.z; for (const s of G.shots) if (!s.foe && !s.own && (s.kind === 'ice' || s.kind === 'fire') && Math.hypot(s.x - p.x, s.z - p.z) < 6) { e = s.kind === 'ice' ? 9 : 5; sx = s.x; sz = s.z; break; } const ar = G.areas.find(q => q.k === 'storm'); if (ar) { e = 14; sx = ar.x; sz = ar.z; } if (p.cast) { e = 12; if (!ar) { sx = p.x; sz = p.z; } } spell.intensity += (e - spell.intensity) * Math.min(1, dt * 12); spell.position.set(sx, 1.4, sz); lamp.position.set(p.x + 1.7, 2.6, p.z + 1.7);
  const am = W.z.id === 'frost' ? 34 : 9; for (let i = Math.random() < dt * am ? 1 : 0; i--;) W.z.id === 'frost' ? fx.p(p.x + (Math.random() - .5) * 26, 7, p.z + (Math.random() - .5) * 26, -1.2, -1.6, .5, 4, .13, 1, 1, 1, 1) : fx.p(p.x + (Math.random() - .5) * 24, .3, p.z + (Math.random() - .5) * 24, .25, .05, .1, 6, 4.5, 1, 1, 1, -.10); for (const l of G.loot) if (l.beam && Math.random() < dt * 4) fx.p(l.x, .2, l.z, 0, 1, 0, .9, .16, 1, .8, .4, .6);
  HERO.value.set(p.x, .9, p.z); const k = 1 - Math.exp(-dt * 9), lead = p.move ? .6 : 0; view.x += (p.x + Math.sin(p.ang) * lead - view.x) * k; view.z += (p.z + Math.cos(p.ang) * lead - view.z) * k; const q = calm ? 0 : fx.shake * .22, jx = (Math.random() - .5) * q, jz = (Math.random() - .5) * q, zz = dist(); scene.fog.near = zz * 1.35; scene.fog.far = zz * (W.z.kind === 'dungeon' ? 2.8 : 3.2); const E = Math.round(17 * wide()); if (E !== shE) { shE = E; const c = moon.shadow.camera; c.left = c.bottom = -E; c.right = c.top = E; c.far = 40 + E; c.updateProjectionMatrix(); moon.shadow.normalBias = .03 * E / 17; } cam.position.set(view.x + jx + zz * .70 * Math.SQRT1_2, zz * .72, view.z + jz + zz * .70 * Math.SQRT1_2); cam.lookAt(view.x + jx, .9, view.z + jz); cam.updateMatrixWorld();
  if (Math.hypot(p.x - sd.x, p.z - sd.z) > 2.5) { sd.x = Math.round(p.x * 2) / 2; sd.z = Math.round(p.z * 2) / 2; } moon.target.position.set(sd.x, 0, sd.z); moon.position.set(sd.x - 11, 22, sd.z + 5); const u = grade.uniforms; u.hurt.value = p.hurt * 1.6; u.low.value = p.dead ? 0 : Math.max(0, .35 - p.life / G.s.maxLife) * 2; u.dead.value += ((p.dead ? .85 : 0) - u.dead.value) * Math.min(1, dt * 3);
}
// ---- choosing a champion: the five stand in front of the camp fire ----
let lobby = false, activeSnapshot = null, saveTimer = null;
const prepare = (P,id) => S.prepareLegacy(P,id,{fresh,migrate});
const saves = S.createSaveStore({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},prepare);
const validSave = q => q.status==='ok' || q.status==='legacy';
const playableSave = q => validSave(q) || q.status==='missing';
const load = id => { const q=saves.read(id); return validSave(q)?q.profile:null; };
const levels = () => Object.fromEntries(Object.keys(D.CHAMPS).map(id => [id, load(id)?.lv || 0]));
const saveMessage = q => ({missing:'Nhân vật mới, chưa có dữ liệu lưu.',legacy:'Save cũ: sẽ giữ nguyên bản gốc khi nâng cấp.',ok:'Save hợp lệ.',invalid:'Save bị lỗi. Không ghi đè; hãy xuất dữ liệu hoặc phục hồi.',future:'Save phiên bản mới hơn. Chỉ có thể xuất dữ liệu.',recovery:'Thiếu bản chính; hãy chọn bản sao hoặc nhập file.',unavailable:'Không truy cập được bộ nhớ trình duyệt.'})[q.status] || 'Không thể lưu dữ liệu.';
const summary = q => q.profile ? 'Cấp '+q.profile.lv+', bậc thế giới '+(q.profile.tier+1)+', revision '+(q.revision||0)+(q.savedAt===null||q.savedAt===undefined?'':' · '+new Date(q.savedAt).toLocaleString('vi')) : saveMessage(q);
function downloadSave(raw,id,suffix) {
  if (typeof raw!=='string') return;
  const url=URL.createObjectURL(new Blob([raw],{type:'application/json'})), a=document.createElement('a');
  a.href=url; a.download='vinh-han-'+id+'-'+suffix+'.json'; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const saveNotice = (message, error=false) => { const e=$('save-state'); if(e.textContent!==message)e.textContent=message; e.classList.toggle('save-error',error); };
const pickSave = id => {
  const q=saves.read(id), snap=q.snapshot;
  $('save-info').textContent=saveMessage(q)+(validSave(q)?' '+summary(q):'')+(validSave(q.backup||{})?' Bản sao: '+summary(q.backup):'');
  $('save-export').disabled=typeof(snap?.primary??snap?.legacy)!=='string';
  $('save-backup').disabled=typeof snap?.previous!=='string';
  $('save-legacy').hidden=typeof snap?.legacy!=='string'||snap.primary===null;
  $('save-quarantine').hidden=typeof snap?.quarantine!=='string';
  $('save-restore').disabled=!validSave(q.backup||{}) || ['future','unavailable'].includes(q.status);
  $('save-import').disabled=['future','unavailable'].includes(q.status);
  $('play').disabled=!playableSave(q) || !!ui.pickBusy;
  const card=$('pcs').querySelector('[data-c="'+id+'"] small'); if(card) card.textContent=validSave(q)?'Cấp '+q.profile.lv:q.status==='missing'?'Chưa chơi':'Cần kiểm tra';
};
function migrationPreview(q) {
  if(!q.migration)return '';
  const {before,after}=q.migration;
  const pair=(name,a,b)=>name+' '+(a??'—')+' → '+(b??'—');
  const fields=[pair('Trang bị',before.items.gear,after.items.gear),pair('Ngọc',before.items.gems,after.items.gems),
    pair('Kinh nghiệm',before.xp,after.xp),pair('Điểm',before.points,after.points),pair('Tinh hoa',before.essence,after.essence)];
  return '\nChuyển save v'+before.version+' sang v7\n'+fields.join(' · ');
}
function replaceSave(id,raw,original) {
  if (!lobby || ui.pk!==id || ui.pickBusy) return;
  const candidate=S.inspect(raw,id,prepare);
  if (!validSave(candidate)) { $('save-info').textContent='Không thể nhập: '+saveMessage(candidate); return; }
  if (!confirm('Nhân vật '+D.CHAMPS[id].n+'\nHiện tại: '+summary(original)+'\nThay bằng: '+summary(candidate)+migrationPreview(candidate)+'\n\nBản hiện tại sẽ được giữ dưới dạng backup hoặc quarantine. Xác nhận thay thế?')) return;
  const result=saves.replace(id,raw,original.snapshot);
  ui.pickOpen(id,levels());
  if(result.status!=='ok') $('save-info').textContent='Không thay thế được save ('+(result.reason||result.status)+'). Dữ liệu gốc được giữ nguyên.';
  else $('save-info').textContent='Đã phục hồi/nhập save. '+summary(saves.read(id));
}
$('perf-export').onclick=()=>{
  const report=ui.fps && measuredInstance===G.instance && meter.capture({
    champ:G.P.champ,zone:G.z.id,preset:fx.quality.mode,width:w,height:h,ratio:qual,zoom
  });
  if(!report){
    $('perf-note').textContent='Bật tốc độ khung rồi quay lại chơi trước khi xuất.';
    return;
  }
  downloadSave(JSON.stringify(report),G.P.champ,'performance');
  $('perf-note').textContent='Đã tạo báo cáo '+report.summary.frame.count+' khung hình.';
};
$('perf-reset').onclick=()=>{
  meter.reset();
  nextReport=0;
  $('fps').textContent='';
  $('perf-note').textContent='Đã xóa mẫu đo. Dữ liệu nhân vật được giữ nguyên.';
};
function bindSaveUI() {
  const selected=()=>saves.read(ui.pk);
  $('save-export').onclick=()=>{const q=selected();downloadSave(q.snapshot?.primary??q.snapshot?.legacy,ui.pk,'current');};
  $('save-backup').onclick=()=>downloadSave(selected().snapshot?.previous,ui.pk,'backup');
  $('save-legacy').onclick=()=>downloadSave(selected().snapshot?.legacy,ui.pk,'legacy');
  $('save-quarantine').onclick=()=>downloadSave(selected().snapshot?.quarantine,ui.pk,'quarantine');
  $('save-restore').onclick=()=>{const q=selected();if(validSave(q.backup||{}))replaceSave(ui.pk,q.backup.raw,q);};
  $('save-import').onclick=()=>$('save-file').click();
  $('save-file').onchange=async e=>{
    const f=e.target.files[0],id=ui.pk,q=selected(); e.target.value='';
    if(!f)return;
    if(f.size>S.MAX_SAVE_CHARS*4){$('save-info').textContent='File quá lớn.';return;}
    try {const raw=await f.text();replaceSave(id,raw,q);}
    catch {if(lobby&&ui.pk===id)$('save-info').textContent='Không đọc được file.';}
  };
  $('save-live-export').onclick=()=>{
    if(!G||!activeSnapshot)return;
    try {downloadSave(S.encode(G.P,G.P.champ,1,Date.now()),G.P.champ,'in-memory');}
    catch {downloadSave(JSON.stringify(G.P),G.P.champ,'raw-in-memory');saveNotice('Đã xuất JSON thô; cần kiểm tra trước khi nhập.',true);}
  };
}
const spots = () => { const [x, z] = W.fire, n = w / h, ids = ui.ids, one = n < 1.05, gap = Math.min(1.75, n * .98); return ids.map((id, i) => { const on = id === ui.pk; return one && !on ? null : [id, x + .4 + (one ? 0 : (i - 2) * gap), z + 2.7 + (on ? .95 : 0) - (one ? 0 : Math.abs(i - 2) * -.18)]; }).filter(Boolean); };
function drawLobby(dt) {
  draw(dt); fx.orbs.count = 0; fx.arcs.geometry.setDrawRange(0, 0); const S = spots(), [fx0, fz] = W.fire, one = w / h < 1.05, D2 = one ? 11.6 : 11.2; for (const k in actors) actors[k].root.visible = false; for (const [id, x, z] of S) { const a = actors[id]; if (!a) continue; const q = a.root.position, fresh2 = a.lob !== lobby; a.lob = lobby; if (fresh2) { q.set(x, 0, z); a.root.rotation.y = 0; } q.x += (x - q.x) * Math.min(1, dt * 7); q.z += (z - q.z) * Math.min(1, dt * 7); a.root.visible = true; a.show = Math.max(0, (a.show || 0) - dt); if (id === ui.pk && a.pk !== ui.pk) { a.show = 1.1; a.strike(1.0); } a.pk = ui.pk; if (!a.show) a.fade(a.act.Idle, .25); a.root.rotation.y += (0 - a.root.rotation.y) * Math.min(1, dt * 8); a.mix.update(dt); if (id === ui.pk) { circle.visible = true; circle.position.set(q.x, .04, q.z); circle.scale.setScalar(1.35); lamp.position.set(q.x + .8, 2.4, q.z + 2.2); } }
  scene.fog.near = 15; scene.fog.far = 44; cam.position.set(fx0 + .4, 2.5, fz + 3.2 + D2); cam.lookAt(fx0 + .4, one ? -.55 : .25, fz + 3); cam.updateMatrixWorld(); }
const toLobby = () => { if(activeSnapshot && !flushSave()) { ui.warn('Chưa lưu được. Xuất dữ liệu hoặc thử lưu lại trước khi đổi nhân vật.'); return; } cancelTravel(); clearControls(); G.clearInput(); ui.closeAll(); activeSnapshot=null; lobby = {}; if (G.z.id !== 'camp') G.enter('camp'); document.body.classList.add('lob'); $('dead').hidden = true; ui.pickOpen(G.P.champ, levels()); O.setTransform(1, 0, 0, 1, 0, 0); O.clearRect(0, 0, ov.width, ov.height); };
// The other models come one by one after the first picture. A narrow screen shows one champion at a time, so it only loads what is picked.
async function loadRest() { if (w / h < 1.05 || navigator.connection?.saveData) return; for (const k in D.CHAMPS) { if (!lobby) return; try { await model(k); } catch (e) { delete models[k]; console.warn('model', k, e); } } }
const paint = () => { const c = D.CH.c; bubble.material.uniforms.c.value.setRGB(...c.map(v => v * .75)); spell.color.setRGB(...c.map(v => Math.min(1, v * .7))); };
const choose = async id => {
  if(!lobby || !playableSave(saves.read(id))) { pickSave(id); return; }
  await model(id);
  const q=saves.read(id); if(!playableSave(q)) {pickSave(id);return;}
  G.P=validSave(q)?q.profile:fresh(id);
  D.initTierPoints(G.P); G.P.seen=1;
  const ids=[...D.owned(G.P),...Object.values(G.P.gems).flatMap(g=>g.sup.filter(Boolean))];
  D.setUid(ids.reduce((n,it)=>Math.max(n,it.id+1),Date.now()));
  activeSnapshot=q.snapshot;
  D.use(id); tint(); paint(); put('last',id); G.p.shield=0; G.p.cast=null; G.p.cd={};
  G.recalc(true); ui.renew(); lobby=false; circle.scale.setScalar(1); document.body.classList.remove('lob'); $('pick').hidden=true; G.enter('camp');
  flushSave(); ui.first(q.status==='missing');
};
function onPick(id) { pickSave(id); model(id).catch(() => ui.warn('Không tải được hình nhân vật, bấm Vào chơi để thử lại')); }
let ui;
function flushSave() {
  clearTimeout(saveTimer); saveTimer=null;
  if(lobby || !activeSnapshot || !G?.P.seen)return true;
  const result=saves.write(G.P.champ,G.P,activeSnapshot);
  if(result.status==='ok') {activeSnapshot=result.snapshot;saveNotice('Đã lưu · '+result.revision);return true;}
  if(result.snapshot)activeSnapshot=result.snapshot;
  saveNotice('Chưa lưu được ('+(result.reason||result.status)+'). Xuất save trong Cách chơi.',true);
  return false;
}
const save=()=>{if(lobby||!activeSnapshot)return; if(saveTimer===null){saveNotice('Đang chờ lưu…');saveTimer=setTimeout(flushSave,500);}};
function resetProfile() {
  if(!activeSnapshot||lobby)return;
  // Retain unsaved progress before the user-confirmed reset.
  if(!flushSave())return;
  const P=fresh(G.P.champ);P.seen=1;D.initTierPoints(P);
  const result=saves.write(P.champ,P,activeSnapshot);
  if(result.status!=='ok'){if(result.snapshot)activeSnapshot=result.snapshot;saveNotice('Không thể đặt lại nhân vật; save cũ được giữ.',true);return;}
  activeSnapshot=result.snapshot;G.P=P;G.recalc(true);ui.renew();saveNotice('Đã lưu · '+result.revision);travel('camp');
}

let travelTimer=null, veilTimer=null;
function cancelTravel() { clearTimeout(travelTimer); clearTimeout(veilTimer); travelTimer=veilTimer=null; $('veil').classList.remove('on'); }
function clearControls() { clock.reset(); if(G)G.input.pending=null; hover=hoverL=null; mouse.L=mouse.Rb=false; mouse.mode=''; for(const k in keys)keys[k]=false; pts.clear(); gap=0; if(ui){ui.hold=ui.pad=ui.place=null;ui.tap=false;} }
const travel = id => {
  if(lobby || !D.ZONES.some(z=>z.id===id))return;
  cancelTravel(); clearControls(); G.clearInput(); ui.closeAll(); $('veil').classList.add('on');
  const generation=G.instance;
  travelTimer=setTimeout(()=>{
    travelTimer=null;
    if(lobby || G.instance!==generation) {cancelTravel();return;}
    G.enter(id); play('gate'); $('veil').classList.add('on');
    veilTimer=setTimeout(()=>{veilTimer=null;$('veil').classList.remove('on');},120);
  },260);
};
let nextReport=0, measuredInstance=-1;
function updateMeter(t) {
  if (!ui.fps) {
    if (measuredInstance!==-1) {
      meter.reset();
      measuredInstance=-1;
      $('fps').textContent='';
    }
    return;
  }
  if (G.instance!==measuredInstance) {
    meter.reset();
    measuredInstance=G.instance;
    nextReport=0;
  }
  meter.frame(t);
  if (t<nextReport) return;
  nextReport=t+500;
  const {fps,frame,tick}=meter.report();
  const ms=n=>n===null?'–':n.toFixed(1);
  $('fps').textContent=fps===null?'Đang đo…':
    Math.round(fps)+' FPS · '+frame.count+' khung · >250 ms ×'+frame.stalls+
    '\nP95 khung '+ms(frame.p95)+' ms · bước '+ms(tick.p95)+' ms';
  $('fps').style.whiteSpace='pre-line';
}
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000, dt = Math.min(.05, raw); last = t; if (window.hold) {meter.pause();clock.reset();return;} if (lobby) { meter.pause(); clock.reset(); fx.update(dt); drawLobby(dt); comp.render(); return; } const paused = ui.on || !$('won').hidden || document.hidden || travelTimer!==null; if (!paused) {
    updateMeter(t);
    const instance=G.instance;
    clock.advance(raw,step=>{
      control();
      const start=ui.fps?performance.now():0;
      G.tick(step);
      if(ui.fps){
        const elapsed=performance.now()-start;
        let live=0;
        for(const m of G.mobs)if(!m.dead)live++;
        meter.tick(elapsed,live);
      }
      return G.instance===instance&&!ui.on&&!lobby&&travelTimer===null;
    });
    fx.update(dt); draw(dt);
  } else { meter.pause(); clock.reset(); if(ui.on)draw(0); } comp.render(); overlay(); ui.hud(G, dt);
  if (fx.quality.mode==='auto' && raw < .25 && !paused) { if (raw > 1 / 45) slow++; else fast++; if (slow + fast > 150) { if (slow > 95 && qual > .75) { qual = Math.max(.7, qual - .2); size(); } slow = fast = 0; } }
}

(async () => {
  const say = t => { $('load').querySelector('p').textContent = t; }; say('Đang gọi người chết dậy…'); let last0 = localStorageGet('last'); if (!D.CHAMPS[last0]) last0 = 'ice'; const [mb] = await Promise.all([fetch('mobs.json').then(r => r.json()), model(last0), World.loadProps()]); for (const k in mb) crowds[k] = new Crowd(mb[k], ['king', 'digger', 'queen'].includes(k) ? 4 : k === 'brute' ? 40 : 130, scene);
  const P = load(last0) || fresh(last0); D.use(last0); tint(); paint();
  ui = new UI(); G = new Game(fx, ui, P);
  G.onQueuedCast=request=>{
    if(ui.fps)meter.started(request,performance.now());
  };
  ui.init(G, { chests: () => chests, travel, use, clearControls, save, mouse, toLobby, choose, onPick, reset:resetProfile, setPref }); ui.prefs=prefs; applyPrefs(); sound.caption=k=>ui.caption(k); bindSaveUI(); G.levels = levels; G.onEnter = onEnter; G.onLeave = onLeave; G.save = save; size(); G.enter('camp'); toLobby(); $('load').remove(); loadRest(); document.body.classList.add('ready'); setInterval(flushSave, 15000); addEventListener('pagehide', flushSave); document.addEventListener('visibilitychange',()=>{meter.pause();last=performance.now(); clearControls(); if(document.hidden)flushSave();}); window.game = G; Object.assign(window, { dbg: { model, meter, fx, scene, R, comp, cam, draw, overlay, ui, travel, actors, choose, load, setZoom, zoom: () => zoom, lobby: () => lobby } }); requestAnimationFrame(t => { last = t; frame(t); });
})().catch(e => { console.error(e); $('load').querySelector('p').textContent = 'Không tải được game. Hãy tải lại trang.'; });
