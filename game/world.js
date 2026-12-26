// Builds one zone: walkable grid, scenery, ground shader, lights, and where things spawn.
import * as T from 'three';
import { geo, material, scatter, grain } from './mesh.js';
import { rng } from './data.js';
import {buildLayout,noise2} from './layout.js';
export {Grid,buildLayout} from './layout.js';
let P, G, mat, matSway; const uT = { value: 0 };
export async function loadProps() { P = await (await fetch('props.json')).json(); G = {}; for (const k in P) G[k] = geo(P[k]); mat = material({ glow: .95 }); matSway = material({ sway: 1, uniforms: { uT } }); }
export const propMesh = (k, list) => scatter(G[k], mat, list), propGeo = k => G[k], propMat = () => mat;

const cobble = (() => {     // paving stones: rg height and shade, b crack
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), R = rng(77); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); const q = n / 8;
  for (let y = 0; y < 8; y++) { let x = (y % 2) * q * .5; const end = x + n; while (x < end - 1) { let w = Math.min(q * R.r(.8, 1.6), end - x); if (end - x - w < q * .6) w = end - x; for (const o of [0, -n]) { const h = 110 + R() * 0 | 0, s = 90 + ((x * 7 + y * 131) % 97) | 0; const X = x + o + 3, Y = y * q + 3, gr = g.createLinearGradient(0, Y, 0, Y + q); gr.addColorStop(0, `rgb(${h + 70},${s},0)`); gr.addColorStop(1, `rgb(${h + 40},${s},0)`); g.fillStyle = gr; g.strokeStyle = `rgb(${h - 30},${s * .7 | 0},0)`; g.lineWidth = 5; g.beginPath(); g.roundRect(X, Y, w - 6, q - 6, 10); g.fill(); g.stroke(); } x += w; } }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
})();
function ground(W) {
  const N = W.N, d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { d[i * 4] = Math.min(255, W.path[i] * 255); d[i * 4 + 1] = W.grid.a[i] === 1 ? 255 : 0; d[i * 4 + 3] = 255; } const mask = new T.DataTexture(d, N, N); mask.magFilter = mask.minFilter = T.LinearFilter; mask.needsUpdate = true;
  const m = new T.MeshStandardMaterial({ roughness: .95 }), kind = W.z.look?.ground ?? 0; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { mask: { value: mask }, cob: { value: cobble }, grain: { value: grain }, N: { value: N }, kind: { value: kind } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform sampler2D mask,cob,grain;uniform float N,kind;float gH,gW;`).replace('#include <color_fragment>', `
      vec2 p=vW.xz;vec3 a=texture2D(grain,p*.031).rgb,b=texture2D(grain,p*.17).rgb,c=texture2D(grain,p*.71).rgb;vec4 mk=texture2D(mask,p/N);vec3 cb=texture2D(cob,p*(kind==1.?.11:.135)).rgb;
      float pv=smoothstep(.30,.62,mk.r*1.1+(b.r-.5)*.9+(a.r-.5)*.7);if(kind==1.)pv=smoothstep(.1,.35,1.-(a.r*b.r)*1.6+.1);
      vec3 mud=mix(vec3(.36,.26,.15),vec3(.55,.42,.26),b.r)*(.85+.3*c.g),grass=mix(vec3(.17,.32,.07),vec3(.36,.52,.13),b.r*.6+c.r*.4)*(.82+.36*b.g),snow=mix(vec3(.62,.74,.88),vec3(.90,.94,.98),b.r)*(.92+.12*c.g);
      vec3 soil=mix(mud,grass,smoothstep(.30,.42,a.r*.6+b.r*.5));if(kind==2.)soil=mix(mix(mud,vec3(.42,.62,.76),.75),snow,smoothstep(.24,.44,a.r*.6+b.r*.45));if(kind==1.)soil=mud*1.1;
      vec3 st=mix(vec3(.42,.39,.35),vec3(.68,.64,.57),cb.g)*(.82+.34*b.r)*(.88+.2*c.g);if(kind==1.)st*=vec3(1.05,.96,.82);if(kind==2.)st*=vec3(.90,.98,1.08);st=mix(st,vec3(.28,.42,.12),smoothstep(.62,.8,a.g*.3+b.r*.75)*(kind==0.?.6:.15));float cr=smoothstep(.12,.42,cb.r);st*=.55+.45*cr;
      vec3 g=mix(soil,st,pv);gH=mix(b.r*.3+c.g*.2,cb.r*.9+c.g*.18,pv);gW=smoothstep(.635,.665,a.b*.3+a.r*.55-.05)*(1.-cr*pv*.7)*step(kind,1.5);g=mix(g,vec3(.16,.44,.60),.72*gW);g*=1.-.18*mk.g;diffuseColor.rgb=g;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.93-.15*pv,.30,gW);').replace('#include <normal_fragment_maps>', `vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float hx=dFdx(gH),hy=dFdy(gH);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);vec3 gr=sign(det)*(hx*r1+hy*r2);normal=normalize(mix(normalize(abs(det)*normal-gr*.11),normal,gW*.85));`);
  }; m.customProgramCacheKey = () => 'ground';
  const f = new T.Mesh(new T.PlaneGeometry(N + 60, N + 60).rotateX(-Math.PI / 2), m); f.position.set(N / 2, 0, N / 2); f.receiveShadow = true; f.userData.mask = mask; return f;
}
// Everything past the walkable ground lies under drifting mist: flat layers of it, thicker the farther out they are.
function mist(W) {
  const N = W.N, n2 = N * N, d = W.far = new Float32Array(n2), a = W.grid.a; for (let i = 0; i < n2; i++) d[i] = a[i] === 1 ? 99 : 0;
  const lo = (i, x, z, c) => { if (x >= 0 && z >= 0 && x < N && z < N) d[i] = Math.min(d[i], d[z * N + x] + c); }; for (let z = 0, i = 0; z < N; z++) for (let x = 0; x < N; x++, i++) { lo(i, x - 1, z, 1); lo(i, x, z - 1, 1); lo(i, x - 1, z - 1, 1.41); lo(i, x + 1, z - 1, 1.41); } for (let z = N - 1, i = n2 - 1; z >= 0; z--) for (let x = N - 1; x >= 0; x--, i--) { lo(i, x + 1, z, 1); lo(i, x, z + 1, 1); lo(i, x + 1, z + 1, 1.41); lo(i, x - 1, z + 1, 1.41); }
  const px = new Uint8Array(n2 * 4), nz = noise2(5), cl = W.cloud = new Float32Array(n2); for (let i = 0; i < n2; i++) { px[i * 4] = Math.min(255, d[i] * 16); px[i * 4 + 3] = 255; const x = i % N, z = i / N | 0; cl[i] = nz(x * .13, z * .13) * .65 + nz(x * .37, z * .37) * .35; }
  const t = new T.DataTexture(px, N, N); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; const S = N + 150, H = [.45, 1.2, 2.1, 3.2, 4.6], v = [], h = [], ix = []; H.forEach((y, i) => { for (const [x, z] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { v.push((x - .5) * S, y, (z - .5) * S); h.push(i); } const o = i * 4; ix.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('ly', new T.Float32BufferAttribute(h, 1)); g.setIndex(ix); const c = new T.Color(W.z.look?.fog ?? 0xdcebe0);
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { far: { value: t }, grain: { value: grain }, N: { value: N }, uT, col: { value: c.clone().lerp(new T.Color(1, 1, 1), .30) }, dark: { value: c.clone().multiplyScalar(.80) } }, vertexShader: 'attribute float ly;varying vec3 w;varying float l;void main(){l=ly;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: 'varying vec3 w;varying float l;uniform sampler2D far,grain;uniform float N,uT;uniform vec3 col,dark;void main(){vec2 p=w.xz,q=clamp(p,vec2(.5),vec2(N-.5));float d=texture2D(far,q/N).r*15.94+length(p-q);vec2 o=vec2(l*.37,l*.71);float a=texture2D(grain,p*.021+o+uT*vec2(.0045,.0022)).r,b=texture2D(grain,p*.058-o+uT*vec2(-.006,.004)).r,n=a*.62+b*.38,s=.7+w.y*.95,k=smoothstep(s,s+3.4,d+(n-.5)*5.);if(k<.004)discard;gl_FragColor=vec4(mix(dark,col,smoothstep(.28,.68,n)),k*.64);}' }));
  m.position.set(N / 2, 0, N / 2); m.frustumCulled = false; m.renderOrder = 4; m.userData.mask = t; return m;
}
export function build(z, seed) {
  const W=buildLayout(z,seed); const s = new T.Group(); s.add(ground(W), mist(W)); const N = W.N, C = 24;
  for (const k in W.props) { const cells = {}; for (const p of W.props[k]) (cells[(p[0] / C | 0) + '_' + (p[1] / C | 0)] ??= []).push(p); for (const c in cells) s.add(scatter(G[k], k === 'grass' || k === 'flowers' ? matSway : mat, cells[c], !['grass', 'flowers', 'rubble', 'bones', 'candles'].includes(k))); }     // in 24 m blocks, so far ones are skipped
  W.group = s; return W;
}
export const sway = t => { uT.value = t; };
export const drop = W => { W.group.traverse(o => { if (o.isInstancedMesh) { o.geometry.dispose(); o.dispose(); } else if (o.userData.mask) { o.userData.mask.dispose(); o.geometry.dispose(); o.material.dispose(); } }); };
