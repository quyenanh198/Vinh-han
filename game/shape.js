// Modelling in code: soft shapes, surfaces over a grid, painted atlas, one skinned mesh at the end.
// Authoring space: x to the character's left, y to the back, z up (the character looks along -y). finish() turns it into three.js space.
import * as T from 'three';
export const PI = Math.PI, rad = d => d * PI / 180;
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(...a), unit = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, t) => add(a, sub(b, a), t), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const smooth = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const random = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// a smooth curve through points of any size, t from 0 to 1
export const curve = P => t => { const n = P.length - 1, f = clamp(t) * n, i = Math.min(n - 1, f | 0), u = f - i, at = k => P[Math.max(0, Math.min(n, k))], a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); return b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u * u * u)); };
export const ramp = (v, t) => { const f = clamp(t) * (v.length - 1), i = Math.min(v.length - 2, f | 0); return lerp(v[i], v[i + 1], f - i); };
export const hex = h => { const c = new T.Color('#' + h); return [c.r, c.g, c.b]; };

// ---- soft shapes: distance functions that melt into each other ----
export class Soft {
  constructor(k = .03) { this.k = k; this.p = []; this.cuts = []; }
  put(f, lo, hi, w, k = this.k) { this.p.push({ f, lo, hi, w, k }); return this; }
  ball(c, r, w, k) { r = typeof r === 'number' ? [r, r, r] : r; return this.put(p => { const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], a = Math.hypot(x / r[0], y / r[1], z / r[2]), b = Math.hypot(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2); return a * (a - 1) / Math.max(b, 1e-9); }, sub(c, r), add(c, r), w, k); }
  cap(a, b, ra, rb, w, k) { const d = sub(b, a), L = dot(d, d) || 1e-9, m = Math.max(ra, rb); return this.put(p => { const q = sub(p, a), t = clamp(dot(q, d) / L); return Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t) - ra - (rb - ra) * t; }, a.map((v, i) => Math.min(v, b[i]) - m), a.map((v, i) => Math.max(v, b[i]) + m), w, k); }
  path(P, R, w, k, n = 7) { const c = curve(P), S = new Soft(); for (let i = 0; i < n; i++) S.cap(c(i / n), c((i + 1) / n), ramp(R, i / n), ramp(R, (i + 1) / n)); const fs = S.p.map(q => q.f); return this.put(p => { let d = 9; for (const f of fs) d = Math.min(d, f(p)); return d; }, [0, 1, 2].map(i => Math.min(...S.p.map(q => q.lo[i]))), [0, 1, 2].map(i => Math.max(...S.p.map(q => q.hi[i]))), w, k); }
  cut(f) { this.cuts.push(f); return this; }
  d(p) { let o = 9; for (let i = 0; i < this.p.length; i++) { const { f, k } = this.p[i], q = f(p); if (!i) o = q; else if (k > 0) { const h = clamp(.5 + .5 * (o - q) / k); o = lerp(o, q, h) - k * h * (1 - h); } else o = Math.min(o, q); } for (const c of this.cuts) o = Math.max(o, -c(p)); return o; }
  grad(p) { const e = 1e-3, g = [0, 0, 0]; for (let i = 0; i < 3; i++) { const a = [...p], b = [...p]; a[i] += e; b[i] -= e; g[i] = this.d(a) - this.d(b); } return unit(g); }
  snap(p, off = 0) { for (let i = 0; i < 6; i++) p = add(p, this.grad(p), -this.d(p) * .95); return off ? add(p, this.grad(p), off) : p; }
  weigh(p, soft) { let m = 9; const D = this.p.map(q => { const d = q.f(p); m = Math.min(m, d); return d; }), o = {}; this.p.forEach((q, i) => { const x = Math.exp(-(D[i] - m) / soft); if (x < .02) return; const w = typeof q.w === 'string' ? { [q.w]: 1 } : typeof q.w === 'function' ? q.w(p) : q.w; for (const b in w) o[b] = (o[b] || 0) + x * w[b]; }); return o; }
}

// ---- the model under construction ----
export class Model {
  constructor(atlas) { this.at = atlas; this.P = []; this.N = []; this.U = []; this.C = []; this.W = []; this.I = {}; this.tag = []; }
  vert(p, n, uv, c, w, tag) { this.P.push(p); this.N.push(n); this.U.push(uv); this.C.push(c); this.W.push(w); this.tag.push(tag); return this.P.length - 1; }
  tri(m, ...i) { (this.I[m] ??= []).push(...i); }
  // f(u, v) gives a point; the outside is the side away from o.from (a point, or a function of the point)
  grid(f, nu, nv, o) {
    const { region = 'white', mat = 0, w, close = false, color = () => [1, 1, 1], thick = 0, inner = 'white', innerColor = () => [.02, .025, .05], tag } = o, R = this.at.uv(region), R2 = this.at.uv(inner), col = typeof color === 'function' ? color : () => color, G = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) G.push(f(i / nu, j / nv));
    const id = (i, j) => i * (nv + 1) + j, ci = i => close ? (i + nu) % nu : clamp(i, 0, nu), N = G.map(() => [0, 0, 0]);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { let n = cross(sub(G[id(ci(i + 1), j)], G[id(ci(i - 1), j)]), sub(G[id(i, Math.min(nv, j + 1))], G[id(i, Math.max(0, j - 1))])); if (len(n) < 1e-9) n = cross(sub(G[id(ci(i + 1), clamp(j, 1, nv - 1))], G[id(ci(i - 1), clamp(j, 1, nv - 1))]), sub(G[id(i, Math.min(nv, j + 1))], G[id(i, Math.max(0, j - 1))])); N[id(i, j)] = unit(n); }
    let s = 0; G.forEach((p, k) => { const c = typeof o.from === 'function' ? o.from(p, (k / (nv + 1) | 0) / nu, k % (nv + 1) / nv) : o.from; s += dot(sub(p, c), N[k]); }); const flip = s < 0;
    const layer = (off, back, rg, cf) => { const b = this.P.length; G.forEach((p, k) => { const i = k / (nv + 1) | 0, j = k % (nv + 1), n = flip !== back ? mul(N[k], -1) : N[k]; this.vert(off ? add(p, flip ? mul(N[k], -1) : N[k], -off) : p, n, rg(i / nu, j / nv), cf(p, i / nu, j / nv), w(p, i / nu, j / nv), tag); }); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = b + id(i, j), c = b + id(i + 1, j), d = c + 1, e = a + 1; flip !== back ? this.tri(mat, a, d, c, a, e, d) : this.tri(mat, a, c, d, a, d, e); } return b; };
    const a = layer(0, false, R, col); if (!thick) return G;
    const b = layer(thick, true, R2, typeof innerColor === 'function' ? innerColor : () => innerColor), edge = (x, y) => { const k = this.P.length; for (const q of [a + x, a + y, b + y, b + x]) this.vert(this.P[q], this.N[a + x], this.U[q], this.C[a + x], this.W[q], tag); this.tri(mat, k, k + 1, k + 2, k, k + 2, k + 3, k, k + 2, k + 1, k, k + 3, k + 2); };
    for (let i = 0; i < nu; i++) { edge(id(i, nv), id(i + 1, nv)); if (o.top) edge(id(i, 0), id(i + 1, 0)); } if (!close) for (let j = 0; j < nv; j++) { edge(id(0, j), id(0, j + 1)); edge(id(nu, j), id(nu, j + 1)); } return G;
  }
  // a tube along a path; flat squashes it towards `up(p)`; n sides, m steps
  tube(P, R, o) {
    const n = o.n || 7, m = o.m || P.length * 3, c = P.length > 2 ? curve(o.close ? [...P, P[0]] : P) : t => mix(P[0], P[1], t), flat = o.flat || 1, r = typeof R === 'number' ? [R, R] : R; let a0 = null; const F = []; for (let j = 0; j <= m; j++) { const t = j / m, d = unit(sub(c(Math.min(1, t + .01)), c(Math.max(0, t - .01)))); let a = o.up ? o.up(c(t), t) : a0 || (Math.abs(d[2]) < .9 ? [0, 0, 1] : [0, 1, 0]); a = unit(sub(a, mul(d, dot(a, d)))); a0 = a; F.push([c(t), a, cross(d, a), Math.max(1e-4, ramp(r, t))]); }
    return this.grid((u, v) => { const [p, a, b, q] = F[Math.round(v * m)], t = u * 2 * PI; return add(add(p, a, Math.cos(t) * q * flat), b, Math.sin(t) * q); }, n, m, { ...o, close: true, from: (p, u, v) => F[Math.round(v * m)][0] });
  }
  // cells of a grid that the surface crosses, one point each, pulled onto the surface
  soft(S, step, o) {
    const pad = step * 2, lo = [0, 1, 2].map(i => Math.min(...S.p.map(q => q.lo[i])) - pad), hi = [0, 1, 2].map(i => Math.max(...S.p.map(q => q.hi[i])) + pad), n = lo.map((v, i) => Math.ceil((hi[i] - v) / step) + 1), at = (i, j, k) => (i * n[1] + j) * n[2] + k, D = new Float32Array(n[0] * n[1] * n[2]).fill(9);
    const B = 4; for (let i = 0; i < n[0]; i += B) for (let j = 0; j < n[1]; j += B) for (let k = 0; k < n[2]; k += B) { const mid = S.d([lo[0] + (i + B / 2) * step, lo[1] + (j + B / 2) * step, lo[2] + (k + B / 2) * step]), far = Math.abs(mid) > step * B * 1.5; for (let a = i; a < Math.min(n[0], i + B); a++) for (let b = j; b < Math.min(n[1], j + B); b++) for (let c = k; c < Math.min(n[2], k + B); c++) D[at(a, b, c)] = far ? mid : S.d([lo[0] + a * step, lo[1] + b * step, lo[2] + c * step]); }
    const id = new Map(), R = this.at.uv(o.region || 'white'), col = typeof o.color === 'function' ? o.color : () => o.color || [1, 1, 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let i = 0; i < n[0] - 1; i++) for (let j = 0; j < n[1] - 1; j++) for (let k = 0; k < n[2] - 1; k++) {
      const q = []; let neg = 0; for (let c = 0; c < 8; c++) { const v = D[at(i + (c >> 2), j + (c >> 1 & 1), k + (c & 1))]; q.push(v); if (v < 0) neg++; } if (!neg || neg === 8) continue;
      let p = [0, 0, 0], m = 0; for (const [a, b] of E) if (q[a] < 0 !== q[b] < 0) { const t = q[a] / (q[a] - q[b]); p[0] += lerp(a >> 2, b >> 2, t); p[1] += lerp(a >> 1 & 1, b >> 1 & 1, t); p[2] += lerp(a & 1, b & 1, t); m++; }
      p = [lo[0] + (i + p[0] / m) * step, lo[1] + (j + p[1] / m) * step, lo[2] + (k + p[2] / m) * step]; for (let t = 0; t < 2; t++) p = add(p, S.grad(p), -clamp(S.d(p), -step, step) * .9);
      const uv = o.uv ? o.uv(p) : [.5, .5]; id.set(at(i, j, k), this.vert(p, S.grad(p), R(...uv), col(p), S.weigh(p, o.blend || .02), o.tag));
    }
    const ax = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; for (let i = 1; i < n[0] - 1; i++) for (let j = 1; j < n[1] - 1; j++) for (let k = 1; k < n[2] - 1; k++) for (let a = 0; a < 3; a++) { const s = D[at(i, j, k)] < 0, [x, y, z] = ax[a]; if (s === D[at(i + x, j + y, k + z)] < 0) continue; const u = ax[(a + 1) % 3], v = ax[(a + 2) % 3], g = (p, q) => id.get(at(i - u[0] * p - v[0] * q, j - u[1] * p - v[1] * q, k - u[2] * p - v[2] * q)), Q = [g(1, 1), g(0, 1), g(0, 0), g(1, 0)]; if (Q.includes(undefined)) continue; s ? this.tri(o.mat || 0, Q[0], Q[1], Q[2], Q[0], Q[2], Q[3]) : this.tri(o.mat || 0, Q[0], Q[2], Q[1], Q[0], Q[3], Q[2]); }
  }
  // a solid with flat faces: cut stones, buckles. rings: lists of points, the last may be one point
  facets(rings, o) { const c = o.from, face = (...p) => { let n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))); if (len(n) < .5) return; const m = mul(p.reduce((a, b) => add(a, b)), 1 / p.length); if (dot(n, sub(m, c)) < 0) { p.reverse(); n = mul(n, -1); } const k = this.P.length, q = this.at.uv('white')(.5, .5), col = typeof o.color === 'function' ? o.color(m, n) : o.color || [1, 1, 1]; p.forEach(v => this.vert(v, n, q, col, typeof o.w === 'string' ? { [o.w]: 1 } : o.w(v), o.tag)); for (let i = 1; i < p.length - 1; i++) this.tri(o.mat || 0, k, k + i, k + i + 1); }; for (let r = 0; r < rings.length - 1; r++) { const A = rings[r], B = rings[r + 1], n = Math.max(A.length, B.length); for (let i = 0; i < n; i++) { const j = (i + 1) % n; B.length === 1 ? face(A[i], A[j], B[0]) : A.length === 1 ? face(A[0], B[j], B[i]) : face(A[i], A[j], B[j], B[i]); } } const L = rings.at(-1); if (L.length > 2) face(...L); }
  // shade(p, n): how much light reaches a point, multiplied into the colours
  finish(bones, mats, shade) {
    const names = bones.map(b => b.name), n = this.P.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const p = this.P[i], m = this.N[i], a = shade(p, m, this.tag[i]); pos.set([p[0], p[2], -p[1]], i * 3); nor.set([m[0], m[2], -m[1]], i * 3); uv.set(this.U[i], i * 2); col.set(this.C[i].map(c => c * a), i * 3); const W = Object.entries(this.W[i]).sort((a, b) => b[1] - a[1]).slice(0, 4), s = W.reduce((a, b) => a + b[1], 0); W.forEach(([b, v], k) => { const x = names.indexOf(b); if (x < 0) throw Error('no bone ' + b); si[i * 4 + k] = x; sw[i * 4 + k] = v / s; }); }
    const g = new T.BufferGeometry(), I = []; for (const m in this.I) { g.addGroup(I.length, this.I[m].length, +m); for (const k of this.I[m]) I.push(k); } g.setIndex(I); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3], ['skinWeight', sw, 4]]) g.setAttribute(k, new T.BufferAttribute(a, s)); g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); return new T.SkinnedMesh(g, mats);
  }
}

// ---- pictures painted in code, all on one sheet ----
export class Atlas {
  constructor(w, h) { this.w = w; this.h = h; this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.x = this.c.getContext('2d'); this.r = {}; }
  paint(name, x, y, w, h, f) { const g = this.x; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(g, w, h); g.restore(); this.r[name] = [x + 1.5, y + 1.5, w - 3, h - 3]; }
  uv(name) { const [x, y, w, h] = this.r[name]; return (u, v) => [(x + clamp(u) * w) / this.w, (y + clamp(v) * h) / this.h]; }
  texture() { const t = new T.CanvasTexture(this.c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
}
