// Loads the packed models and draws whole crowds with one call per kind: every pose is baked into a texture.
import * as T from 'three';
const raw = (s, C) => new C(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
export const geo = m => {
  const g = new T.BufferGeometry(), p = raw(m.p, Int16Array), q = new Float32Array(p.length); for (let i = 0; i < p.length; i++) q[i] = p[i] / 32767 * m.s;
  g.setAttribute('position', new T.BufferAttribute(q, 3)); g.setAttribute('normal', new T.BufferAttribute(raw(m.nr, Int8Array), 3, true)); g.setAttribute('tone', new T.BufferAttribute(raw(m.c, Uint8Array), 4, true)); g.setIndex(new T.BufferAttribute(raw(m.i, Uint16Array), 1));
  if (m.b) g.setAttribute('bone', new T.BufferAttribute(raw(m.b, Uint8Array), 3)); return g;
};
// surface grain: shared tiling noise, sampled from three sides so no UVs are needed
export const grain = (() => {
  const n = 256, d = new Uint8Array(n * n * 4), lat = {}; let s = 91; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const oct = f => lat[f] ??= Array.from({ length: f * f }, rnd), vn = (x, y, f) => { const L = oct(f), X = x * f / n, Y = y * f / n, i = X | 0, j = Y | 0, u = X - i, v = Y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), g = (p, q) => L[(q % f) * f + p % f]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = vn(x, y, 4) * .4 + vn(x, y, 11) * .3 + vn(x, y, 31) * .3, b = vn(x, y, 64) * .55 + vn(x, y, 128) * .45, r = Math.abs(vn(x, y, 7) * .6 + vn(x, y, 19) * .4 - .5) * 2, k = (y * n + x) * 4; d[k] = a * 255; d[k + 1] = b * 255; d[k + 2] = Math.min(1, r * 3) * 255; d[k + 3] = 255; }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})();
export const hero = { value: new T.Vector3() };
// scenery between the camera and the player is thinned out, so the player never disappears
const HIDE = 'if(vW.y>.9){vec3 ax=hero-cameraPosition;float L=length(ax);ax/=L;vec3 q=vW-cameraPosition;float al=dot(q,ax);if(al<L-.6){float ds=length(q-ax*al);float k=smoothstep(1.0,2.3,ds);if(k<fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))))discard;}}';
const TRI = 'vec3 tri(vec3 p,vec3 n,float s){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;return texture2D(grain,p.zy*s).rgb*w.x+texture2D(grain,p.xz*s).rgb*w.y+texture2D(grain,p.xy*s).rgb*w.z;}';
export function material({ anim, glow = 1.6, rough = .82, metal = .05, sway = 0, uniforms = {} } = {}) {
  const m = new T.MeshStandardMaterial({ roughness: rough, metalness: metal });
  const hook = depth => s => {
    Object.assign(s.uniforms, { grain: { value: grain }, glowK: { value: glow }, hero }, uniforms, anim ? { poses: { value: anim } } : {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 tone;varying vec4 vTone;varying vec3 vW,vWn;varying vec4 vFx;
      ${anim ? `attribute vec3 bone;attribute vec4 clip;attribute vec4 look;uniform sampler2D poses;
      mat4 pose(float b,float r){int x=int(b+.5)*3,y=int(r+.5);vec4 a=texelFetch(poses,ivec2(x,y),0),c=texelFetch(poses,ivec2(x+1,y),0),d=texelFetch(poses,ivec2(x+2,y),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
      mat4 at(float r){float w=bone.z/255.;return pose(bone.x,r)*w+pose(bone.y,r)*(1.-w);}
      mat4 rowAt(float r){float f=floor(r);return at(f)*(1.-(r-f))+at(f+1.)*(r-f);}` : 'attribute vec4 look;'}`)
      .replace('#include <beginnormal_vertex>', anim ? 'mat4 sk=rowAt(clip.x);if(clip.z>.001)sk=sk*(1.-clip.z)+rowAt(clip.y)*clip.z;vec3 objectNormal=mat3(sk)*normal;' : '#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>', (anim ? (depth ? 'mat4 sk=rowAt(clip.x);if(clip.z>.001)sk=sk*(1.-clip.z)+rowAt(clip.y)*clip.z;' : '') + 'vec3 transformed=(sk*vec4(position,1.)).xyz;' : '#include <begin_vertex>') + `
      vTone=tone;vFx=look;${depth ? '' : 'vWn=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);'}${sway ? 'transformed.xz+=vec2(.05,.03)*position.y*position.y*sin(uT*1.7+instanceMatrix[3].x*2.);' : ''}vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`);
    if (sway) { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);'); s.vertexShader = 'uniform float uT;\n' + s.vertexShader; }
    if (depth) return;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vTone,vFx;varying vec3 vW,vWn;uniform sampler2D grain;uniform float glowK;uniform vec3 hero;${TRI}`)
      .replace('#include <color_fragment>', `${anim ? '' : HIDE}vec3 gr=tri(${anim ? 'vW*1.7' : 'vW'},normalize(vWn),.42);vec3 g2=tri(vW,normalize(vWn),1.9);float gl=vTone.a;
        diffuseColor.rgb=vTone.rgb*vTone.rgb*mix(vec3(1.),(.80+.40*gr.x)*vec3(.86+.28*g2.y),${anim ? '.55' : '1.'}*(1.-gl));
        diffuseColor.rgb*=1.-.85*gl;${anim ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.72,.95)*(.45+.6*gr.x),vFx.w*.72*(1.-gl));' : 'diffuseColor.rgb*=mix(1.,.72+.28*smoothstep(0.,.5,vW.y+gr.x*.3),.7);' + (sway ? 'diffuseColor.rgb=mix(max(diffuseColor.rgb*1.6,vec3(.13,.25,.05)),max(diffuseColor.rgb*1.6,vec3(.34,.52,.12)),clamp(vW.y*2.6,0.,1.));' : '')}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(roughness-.30*(1.-g2.z)${anim ? '-.45*vFx.w' : ''},.12,1.);`)
      .replace('#include <emissivemap_fragment>', anim ? `totalEmissiveRadiance+=vTone.rgb*vTone.rgb*gl*glowK;float rim=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),2.6);totalEmissiveRadiance+=max(vFx.rgb,0.)*(rim*1.5+.04)+vec3(.55,.8,1.)*max(0.,-vFx.r)*(.10+rim*.7);` : 'totalEmissiveRadiance+=vTone.rgb*vTone.rgb*gl*glowK*vFx.x;');
  };
  m.onBeforeCompile = hook(false); m.customProgramCacheKey = () => 'm' + !!anim + sway;
  m.depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.depth.onBeforeCompile = hook(true); m.depth.customProgramCacheKey = () => 'd' + !!anim + sway; return m;
}
export class Crowd {           // one kind of creature, many instances
  constructor(m, cap, scene) {
    const g = geo(m), a = new T.DataTexture(raw(m.a, Float32Array), m.bones * 3, m.rows, T.RGBAFormat, T.FloatType); a.needsUpdate = true;
    this.clips = m.clips; this.h = m.h; this.cap = cap; this.clip = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.look = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.clip.setUsage(T.DynamicDrawUsage); this.look.setUsage(T.DynamicDrawUsage);
    g.setAttribute('clip', this.clip); g.setAttribute('look', this.look); const mt = material({ anim: a, glow: 2.0, rough: .7 }); this.mesh = new T.InstancedMesh(g, mt, cap); this.mesh.customDepthMaterial = mt.depth; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.count = 0; scene.add(this.mesh); this.n = 0;
  }
  begin() { this.n = 0; }
  row(clip, t) { const [r, n, loop] = this.clips[clip]; return r + (loop ? (t % 1 + 1) % 1 * n : Math.min(.9999, Math.max(0, t)) * (n - 1.001)); }
  push(x, y, z, ang, s, rowA, rowB, mix, r, g, b, frost) {
    const i = this.n; if (i >= this.cap) return; this.n++; const e = this.mesh.instanceMatrix.array, o = i * 16, c = Math.cos(ang) * s, d = Math.sin(ang) * s;
    e[o] = c; e[o + 1] = 0; e[o + 2] = -d; e[o + 3] = 0; e[o + 4] = 0; e[o + 5] = s; e[o + 6] = 0; e[o + 7] = 0; e[o + 8] = d; e[o + 9] = 0; e[o + 10] = c; e[o + 11] = 0; e[o + 12] = x; e[o + 13] = y; e[o + 14] = z; e[o + 15] = 1;
    this.clip.setXYZW(i, rowA, rowB, mix, 0); this.look.setXYZW(i, r, g, b, frost);
  }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = this.clip.needsUpdate = this.look.needsUpdate = true; }
}
export function scatter(g, mt, list, shadow = true) {      // static props: list of [x, z, angle, scale, y, glow]
  const h = g.clone(), n = list.length, me = new T.InstancedMesh(h, mt, n), M = new T.Matrix4(), Q = new T.Quaternion(), U = new T.Vector3(0, 1, 0), lk = new Float32Array(n * 4);
  list.forEach(([x, z, a = 0, s = 1, y = 0, gl = 1], i) => { M.compose(new T.Vector3(x, y, z), Q.setFromAxisAngle(U, a), new T.Vector3(s, s, s)); me.setMatrixAt(i, M); lk[i * 4] = gl; }); h.setAttribute('look', new T.InstancedBufferAttribute(lk, 4)); me.customDepthMaterial = mt.depth; me.castShadow = shadow; me.receiveShadow = true; me.computeBoundingSphere(); return me;
}
