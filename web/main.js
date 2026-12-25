import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ICE = new T.Color(.12, .62, 1), V = (x, y, z) => new T.Vector3(x, y, z);
const R = new T.WebGLRenderer({ powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.0; document.body.prepend(R.domElement);
R.domElement.tabIndex = 0; R.domElement.setAttribute('aria-label', 'Nhân vật 3D, kéo để xoay');
const scene = new T.Scene(); scene.fog = new T.Fog(0x1b1e2e, 9, 20);
scene.environment = new T.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .20;
const cam = new T.PerspectiveCamera(30, 1, .1, 60), orbit = new OrbitControls(cam, R.domElement);
Object.assign(orbit, { enableDamping: true, enablePan: false, minDistance: 1.6, maxDistance: 11, maxPolarAngle: 1.56 });

// lights: soft warm key, cold rims, glow from the pools
const key = new T.DirectionalLight(0xfff1e8, 2.0); key.position.set(-1.6, 4.4, 5.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2.6, bottom: -1 }); key.shadow.bias = -.0004; key.shadow.normalBias = .015; key.shadow.radius = 6; scene.add(key);
for (const [x, y, z, i] of [[2.6, 2.2, -2.2, 4.2], [-2.6, 2.2, -2.2, 4.2]]) { const l = new T.DirectionalLight(0xa9c4ff, i); l.position.set(x, y, z); scene.add(l); }
scene.add(new T.HemisphereLight(0xc4c6e0, 0x2747c8, .45));
const faceLight = new T.PointLight(0xffd9c4, .50, 1.6, 1.5); faceLight.position.set(0, 1.22, .95); scene.add(faceLight);
const spill = new T.PointLight(0x2f9cff, .7, 3); spill.position.set(0, .55, .75); scene.add(spill);

const canvasTex = (n, draw, rep) => { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); } return t; };
// floor: worn stone slabs, scrolled while he runs on the spot
const stone = canvasTex(1024, (g, n) => {
  g.fillStyle = '#23252f'; g.fillRect(0, 0, n, n); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, q = n / 8;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const X = (x * 2 + y % 2) * q, l = 42 + r() * 26 | 0; for (const o of [0, -n]) { g.fillStyle = `rgb(${l},${l + 2},${l + 13})`; g.beginPath(); g.roundRect(X + o + 3, y * q + 3, q * 2 - 6, q - 6, 9); g.fill(); } }
  for (let i = 0; i < 9000; i++) { const l = r() > .5 ? 255 : 0; g.fillStyle = `rgba(${l},${l},${l},${r() * .045})`; g.fillRect(r() * n, r() * n, 1 + r() * 5, 1 + r() * 4); }
}, 12);
// studio backdrop for the close view, stone floor for the in-game view
const studio = canvasTex(512, (g, n) => { const b = g.createLinearGradient(0, 0, 0, n); for (const [k, c] of [[0, '#4a4d5a'], [.5, '#50526b'], [.76, '#63637c'], [.94, '#838299'], [1, '#77778f']]) b.addColorStop(k, c); g.fillStyle = b; g.fillRect(0, 0, n, n); });
const stoneMat = new T.MeshStandardMaterial({ map: stone, roughness: .88, color: 0xa4a6bc }), clearMat = new T.ShadowMaterial({ color: 0x0b0d1c, opacity: .38 }), night = new T.Color(0x1b1e2e);
const floor = new T.Mesh(new T.CircleGeometry(20, 48), clearMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

// ---------- magic ----------
const time = { value: 0 }, additive = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false };
const uvShader = (frag, u = {}) => new T.ShaderMaterial({ ...additive, uniforms: { t: time, a: { value: 1 }, ...u }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float t,a;' + frag });
const poolMat = () => uvShader(`void main(){vec2 p=(v-.5)*2.;float r=length(p),an=atan(p.y,p.x);float k=0.;
 for(int i=0;i<4;i++){float f=float(i);float rr=.92-f*.21+.035*sin(an*(2.+f)+t*(1.3-f*.5)+f*2.);k+=smoothstep(.060,.0,abs(r-rr))*(.55+.45*sin(an+t*(1.+f*.4)*(mod(f,2.)<.5?1.:-1.)+f*1.7));}
 k+=exp(-r*2.2)*.40+.16*smoothstep(1.,.2,r);k*=smoothstep(1.,.95,r);gl_FragColor=vec4(vec3(.05,.62,.95)*k*1.9,k*a);}`);
const bubTex = canvasTex(64, (g, n) => { const c = n / 2; g.fillStyle = '#1fa6d0'; g.beginPath(); g.arc(c, c, 24, 0, 7); g.fill(); g.strokeStyle = '#86f2ff'; g.lineWidth = 5; g.stroke(); g.beginPath(); g.arc(c, c, 9, 0, 5); g.stroke(); });
const loader = new T.TextureLoader(), lit = (f, w, h) => { const t = loader.load(f); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({ ...additive, uniforms: { t: time, a: { value: 1 }, map: { value: t }, w: { value: 0 }, o: { value: 0 } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec2 v;uniform float t,a,w,o;uniform sampler2D map;void main(){vec2 q=v;q.x+=sin(q.y*9.-t*2.2+o)*w*(1.-q.y);q.y+=sin(q.x*8.+t*1.6+o)*w*.35;vec3 c=texture2D(map,q).rgb;gl_FragColor=vec4(c*(1.05+.35*sin(q.y*14.-t*4.+o)),a);}' })); return m; };
const hands = ['L', 'R'].map((S, i) => {
  const g = new T.Group(), rb = [lit('ribbon.png', .388, 1)]; rb[0].position.set(0, .5, 0); rb[0].scale.x = i ? 1 : -1; rb[0].material.uniforms.w.value = .022; rb[0].material.uniforms.o.value = i * 2;
  const pool = new T.Mesh(new T.PlaneGeometry(.52, .52), poolMat()); pool.rotation.x = -Math.PI / 2; pool.position.y = .012;
  const orb = lit('orb.png', .240, .357); orb.scale.x = i ? 1 : -1; orb.material.uniforms.w.value = .010; orb.material.uniforms.o.value = i * 3;
  g.add(...rb); scene.add(g, pool, orb); return { S, g, rb, pool, orb, at: V(i ? -.5 : .5, .6, 0), power: 1 };
});
const motes = Array.from({ length: 36 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: bubTex, ...additive, color: new T.Color(.9, 1.2, 1.3) })); s.scale.setScalar(.012 + (i * .37 % 1) * .016); s.userData = { h: i % 2, k: i * .618 % 1, a: i * 2.4 }; scene.add(s); return s; });
const N = 26, seeds = Array.from({ length: N }, (_, i) => ({ s: i % 2 ? 1 : -1, x: .42 + (i * .618 % 1) * .42, z: (i * .37 % 1 - .5) * .6, y: i * .273 % 1, v: .05 + (i * .71 % 1) * .07, r: .018 + (i * .43 % 1) ** 3 * .055 }));
const bubbles = seeds.map(b => { const s = new T.Sprite(new T.SpriteMaterial({ map: bubTex, ...additive, color: new T.Color(1.3, 1.45, 1.5) })); s.scale.setScalar(b.r * 1.5); scene.add(s); return s; });

// ice bolt: shard flies, bursts, spikes grow out of the floor
const iceMat = new T.MeshStandardMaterial({ color: 0x9fdcff, emissive: ICE, emissiveIntensity: .38, roughness: .12, metalness: .1, flatShading: true, transparent: true, opacity: .92 });
const bolt = new T.Mesh(new T.OctahedronGeometry(.10), iceMat); bolt.scale.set(1, 1, 3.2); bolt.visible = false; scene.add(bolt);
const boltLight = new T.PointLight(0x5fcaff, 0, 4); scene.add(boltLight);
const SP = 84, sparks = new T.InstancedMesh(new T.OctahedronGeometry(.028), iceMat, SP); sparks.frustumCulled = false; scene.add(sparks); const sp = Array.from({ length: SP }, () => ({ p: V(), v: V(), l: 0, r: 0 })); let spi = 0;
const spikes = Array.from({ length: 13 }, (_, i) => { const h = .35 + (i * .618 % 1) * .6, m = new T.Mesh(new T.ConeGeometry(.085 + h * .06, h, 5).translate(0, h / 2, 0), iceMat); const a = i * 2.4, r = i ? .12 + .16 * Math.sqrt(i) : 0; m.userData = { x: Math.cos(a) * r, z: Math.sin(a) * r, d: r * .16 }; m.rotation.set(Math.sin(a) * r * .75, a, -Math.cos(a) * r * .75); m.castShadow = true; m.visible = false; scene.add(m); return m; });
const ring = new T.Mesh(new T.PlaneGeometry(3, 3), uvShader('uniform float p;void main(){float r=length(v-.5)*2.;float k=smoothstep(.12,0.,abs(r-p))*(1.-p)+exp(-r*4.)*(1.-p)*.5;gl_FragColor=vec4(vec3(.06,.50,1.)*1.6*k,k*a);}', { p: { value: 1 } })); ring.rotation.x = -Math.PI / 2; ring.position.y = .02; scene.add(ring);
const spark = (p, v, l) => { const s = sp[spi++ % SP]; s.p.copy(p); s.v.copy(v); s.l = l; s.r = Math.random() * 6; }, rnd = k => (Math.random() - .5) * k;
let shot = null, hit = null; const HIT = V(0, .25, 2.7);

// ---------- character ----------
let mix, act = {}, now, bones = {}, casting = false, fired = false, base = 'idle', run = 0;
const setBase = b => { base = b; for (const n of ['idle', 'run']) $(n).setAttribute('aria-pressed', n === b); if (!casting) fade(act[b === 'run' ? 'Run' : 'Idle'], .22); };
const fade = (a, d) => { if (!a || a === now) return; a.reset().setEffectiveWeight(1).fadeIn(d).play(); now?.fadeOut(d); now = a; };
const cast = () => { if (casting || !mix) return; casting = true; fired = false; fade(act.Cast, .10); };
const load = async () => {
  const g = await new GLTFLoader().loadAsync('mage.glb', e => { $('load').textContent = `Đang tải nhân vật… ${(e.loaded / 1048576).toFixed(1)} MB`; });
  const m = g.scene; m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; for (const k of ['map', 'emissiveMap', 'normalMap']) if (o.material[k]) o.material[k].anisotropy = 8; } if (o.isBone) bones[o.name] = o; });
  scene.add(m); mix = new T.AnimationMixer(m); for (const c of g.animations) act[c.name] = mix.clipAction(c);
  act.Cast.setLoop(T.LoopOnce); act.Cast.clampWhenFinished = true; mix.addEventListener('finished', () => { casting = false; fade(act[base === 'run' ? 'Run' : 'Idle'], .18); });
  now = act.Idle; now.play(); $('load').remove(); window.ready = true;
};

// ---------- camera ----------
const views = { near: [V(.8, 1.3, 5.2), V(0, .93, 0)], game: [V(3.4, 6.2, 6.6), V(0, .4, 1.15)] }; let fly = null;
const view = (n, snap) => { for (const b of ['near', 'game']) $(b).setAttribute('aria-pressed', b === n); floor.material = n === 'game' ? stoneMat : clearMat; scene.background = n === 'game' ? night : studio; const [p, t] = views[n], q = p.clone(), wide = innerWidth / innerHeight; if (wide < .8) q.sub(t).multiplyScalar(n === 'near' ? 1.42 : 1.2).add(t); if (snap || calm) { cam.position.copy(q); orbit.target.copy(t); fly = null; } else fly = { q, t, k: 0, a: cam.position.clone(), b: orbit.target.clone() }; };
R.domElement.addEventListener('pointerdown', () => { fly = null; });
$('idle').onclick = () => setBase('idle'); $('run').onclick = () => setBase('run'); $('cast').onclick = cast; $('near').onclick = () => view('near'); $('game').onclick = () => view('game');

const comp = new EffectComposer(R, new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 })); const bloom = new UnrealBloomPass(new T.Vector2(256, 256), .24, .50, .70); bloom.bloomTintColors.forEach(c => c.set(.16, .62, 1.05));
comp.addPass(new RenderPass(scene, cam)); comp.addPass(bloom); comp.addPass(new OutputPass());
const size = () => { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); comp.setPixelRatio(R.getPixelRatio()); comp.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size(); view('near', true);

const tmp = V(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S1 = V(); let last = performance.now(), fc = 0, ft = last;
function step(dt) {
  time.value += calm ? dt * .3 : dt; const t = time.value; mix?.update(dt);
  run += ((base === 'run' && !casting ? 1 : 0) - run) * Math.min(1, dt * 7); stone.offset.y += run * dt * 2.55 / (40 / 12);
  hands.forEach((h, i) => {
    const s = i ? -1 : 1, b = bones['hand' + h.S]; if (b) { b.getWorldPosition(tmp); b.localToWorld(tmp.set(0, .125, 0)); h.at.lerp(tmp, 1 - Math.exp(-dt * 22)); }
    const want = run > .3 ? 0 : casting ? .25 : 1; h.power += (want - h.power) * Math.min(1, dt * 6);
    h.g.position.set(h.at.x - s * .045, .035, h.at.z); h.g.scale.set(1, Math.max(.1, h.at.y - .02), 1); h.g.rotation.y = h.orb.rotation.y = Math.atan2(cam.position.x - h.at.x, cam.position.z - h.at.z); for (const r of h.rb) r.material.uniforms.a.value = h.power;
    h.pool.position.x = h.at.x - s * .02; h.pool.position.z = h.at.z; h.pool.material.uniforms.a.value = h.power;
    h.orb.position.set(s * (.572 + .012 * Math.sin(t * .9 + i)), .884 + .022 * Math.sin(t * 1.4 + i * 2), .02 - run * .35);
  });
  spill.intensity = .25 + .45 * hands[0].power;
  seeds.forEach((b, i) => { b.y = (b.y + b.v * dt * (1 + run * 2)) % 1; const f = Math.sin(b.y * Math.PI); bubbles[i].position.set(b.s * b.x + .03 * Math.sin(t + i), .15 + b.y * 1.75, b.z - run * .5 * b.y); bubbles[i].material.opacity = f; });
  for (const m of motes) { const u = m.userData, h = hands[u.h]; u.k = (u.k + dt * .33) % 1; const r = .05 + .22 * (1 - u.k), a = u.a + u.k * 5; m.position.set(h.at.x + Math.cos(a) * r, .03 + u.k * h.at.y, h.at.z + Math.sin(a) * r); m.material.opacity = h.power * Math.sin(u.k * Math.PI); }
  // cast timeline: gather ice at the right hand, release at .46 of the clip
  if (casting) { const p = act.Cast.time / act.Cast.getClip().duration, h = hands[1].at;
    if (p < .44 && Math.random() < dt * 60) { const o = V(rnd(1), rnd(1), rnd(1)).normalize().multiplyScalar(.45); spark(tmp.copy(h).add(o), o.multiplyScalar(-2.4), .19); }
    if (!fired) { bolt.visible = p > .06; bolt.position.copy(h).y += .05; bolt.scale.set(1, 1, 1.6).multiplyScalar(Math.min(1.25, p * 3)); bolt.rotation.set(0, 0, t * 9); boltLight.position.copy(bolt.position); boltLight.intensity = p * 3; }
    if (p >= .45 && !fired) { fired = true; shot = { a: bolt.position.clone(), k: 0 }; } }
  if (shot) { shot.k += dt / .26; const k = Math.min(1, shot.k); bolt.position.lerpVectors(shot.a, HIT, k); bolt.scale.set(1.2, 1.2, 4); bolt.rotation.set(0, 0, 0); bolt.lookAt(HIT); boltLight.position.copy(bolt.position); boltLight.intensity = 2.5; for (let i = 0; i < 2; i++) spark(bolt.position, V(rnd(.8), rnd(.8), -.6), .3);
    if (k >= 1) { shot = null; bolt.visible = false; hit = { t: 0 }; for (let i = 0; i < 42; i++) { const a = Math.random() * 6.283, v = 1 + Math.random() * 2.4; spark(HIT, V(Math.cos(a) * v, 1.2 + Math.random() * 2.6, Math.sin(a) * v), .5 + Math.random() * .45); } } }
  if (hit) { hit.t += dt; const h = hit.t; ring.position.set(HIT.x, .02, HIT.z); ring.material.uniforms.p.value = Math.min(1, h / .55); boltLight.intensity = 5 * Math.max(0, 1 - h / 1.5);
    for (const m of spikes) { const u = m.userData, g = Math.min(1, Math.max(0, (h - u.d) / .10)), o = Math.max(0, 1 - Math.max(0, h - 1.15) / .35), e = g * (1 + .22 * Math.sin(Math.min(1, g) * 3.14)) * o; m.visible = e > .01; m.position.set(HIT.x + u.x, 0, HIT.z + u.z); m.scale.set(o * g, e, o * g); }
    if (h > 1.6) { hit = null; boltLight.intensity = 0; } }
  sp.forEach((s, i) => { s.l -= dt; s.v.y -= 5 * dt * (s.v.length() > 1.3 ? 1 : 0); s.p.addScaledVector(s.v, dt); const k = Math.max(0, Math.min(1, s.l * 5)); M.compose(s.p, Q.setFromEuler(E.set(s.r + t * 5, s.r, t * 4)), S1.setScalar(k)); sparks.setMatrixAt(i, M); }); sparks.instanceMatrix.needsUpdate = true;
  if (fly) { fly.k = Math.min(1, fly.k + dt / .8); const e = fly.k * fly.k * (3 - 2 * fly.k); cam.position.lerpVectors(fly.a, fly.q, e); orbit.target.lerpVectors(fly.b, fly.t, e); if (fly.k === 1) fly = null; } orbit.update();
}
function frame(t) { const dt = Math.min(.05, (t - last) / 1000); last = t; if (!window.hold) { step(dt); comp.render(); } fc++; if (t - ft > 1000) { $('fps').textContent = Math.round(fc * 1000 / (t - ft)) + ' khung/giây'; fc = 0; ft = t; } requestAnimationFrame(frame); }
requestAnimationFrame(frame); load().catch(e => { $('load').textContent = 'Không tải được nhân vật. Hãy tải lại trang.'; console.error(e); });
window.dbg = { step, comp, cam, orbit, R, view, cast, setBase };
