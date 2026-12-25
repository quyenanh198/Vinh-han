// Builds one zone: walkable grid, scenery, ground shader, lights, and where things spawn.
import * as T from 'three';
import { geo, material, scatter, grain } from './mesh.js';
import { rng } from './data.js';
const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export class Grid {
  constructor(n) { this.n = n; this.a = new Uint8Array(n * n).fill(1); }                 // 0 free, 1 wall, 2 low obstacle (shots pass)
  i(x, z) { const n = this.n, a = x | 0, b = z | 0; return a < 0 || b < 0 || a >= n || b >= n ? -1 : b * n + a; }
  at(x, z) { const i = this.i(x, z); return i < 0 ? 1 : this.a[i]; }
  free(x, z, r = .38) { return !this.at(x - r, z - r) && !this.at(x + r, z - r) && !this.at(x - r, z + r) && !this.at(x + r, z + r); }
  put(x, z, r, v) { for (let b = Math.floor(z - r); b <= z + r; b++) for (let a = Math.floor(x - r); a <= x + r; a++) if (Math.hypot(a + .5 - x, b + .5 - z) < r + .35) { const i = this.i(a, b); if (i >= 0 && this.a[i] !== 1) this.a[i] = v; } }
  slide(o, dx, dz, r = .38) { if (this.free(o.x + dx, o.z, r)) o.x += dx; if (this.free(o.x, o.z + dz, r)) o.z += dz; }
  sight(x0, z0, x1, z1, walls = 1, r = 0) { const d = Math.hypot(x1 - x0, z1 - z0), k = Math.ceil(d * (r ? 2.5 : 10)); for (let i = 1; i <= k; i++) { const x = x0 + (x1 - x0) * i / k, z = z0 + (z1 - z0) * i / k; if (r ? !this.free(x, z, r) : walls ? this.at(x, z) === 1 : this.at(x, z)) return false; } return true; }
  field(x, z, max = 60, out) {                                                          // walking distance from a point to everywhere near it
    const n = this.n, F = out || new Float32Array(n * n); F.fill(1e9); const s = this.i(x, z); if (s < 0) return F; let q = [s]; F[s] = 0;
    while (q.length) { const nx = []; for (const c of q) { const cx = c % n, cz = c / n | 0, d = F[c]; if (d > max) continue; for (let k = 0; k < 8; k++) { const [a, b] = D8[k], X = cx + a, Z = cz + b; if (X < 0 || Z < 0 || X >= n || Z >= n) continue; const j = Z * n + X; if (this.a[j] && j !== s) continue; if (k > 3 && (this.a[cz * n + X] || this.a[Z * n + cx])) continue; const e = d + (k > 3 ? 1.414 : 1); if (e < F[j] - .01) { F[j] = e; nx.push(j); } } } q = nx; } return F;
  }
  down(F, x, z) { const n = this.n, c = this.i(x, z); if (c < 0) return null; const cx = c % n, cz = c / n | 0; let best = F[c], o = null; for (let k = 0; k < 8; k++) { const [a, b] = D8[k], X = cx + a, Z = cz + b; if (X < 0 || Z < 0 || X >= n || Z >= n) continue; const j = Z * n + X; if (k > 3 && (this.a[cz * n + X] || this.a[Z * n + cx])) continue; if (F[j] < best) { best = F[j]; o = [X + .5 - x, Z + .5 - z]; } } if (o) { const l = Math.hypot(...o) || 1; o[0] /= l; o[1] /= l; } return o; }
  near(x, z) { if (this.free(x, z)) return [x, z]; for (let r = .5; r < 9; r += .5) for (let a = 0; a < 6.28; a += .5) { const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (this.free(X, Z)) return [X, Z]; } return [x, z]; }
}
let P, G, mat, matSway; const uT = { value: 0 };
export async function loadProps() { P = await (await fetch('props.json')).json(); G = {}; for (const k in P) G[k] = geo(P[k]); mat = material({ glow: .95 }); matSway = material({ sway: 1, uniforms: { uT } }); }
export const propMesh = (k, list) => scatter(G[k], mat, list), propGeo = k => G[k], propMat = () => mat;

const noise2 = seed => { const R = rng(seed), n = 64, L = Float32Array.from({ length: n * n }, () => R()); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), g = (p, q) => L[((q % n + n) % n) * n + (p % n + n) % n]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; }; };
function layout(z, seed) {
  const R = rng(seed), W = { props: {}, lights: [], packs: [], chests: [], mask: null, z }, add = (k, x, zz, a = 0, s = 1, y = 0, gl = 1) => (W.props[k] ??= []).push([x, zz, a, s, y, gl]);
  const lamp = (x, y, c, i, r, fl = 1) => W.lights.push({ x: x[0], z: x[1], y, c, i, r, fl }); let g, N, path; const nz = noise2(seed + 9);
  const block = (x, zz, r, v = 2) => g.put(x, zz, r, v);
  if (z.kind === 'open' || z.kind === 'camp' || z.kind === 'endless') {
    N = z.kind === 'camp' ? 64 : 120; g = new Grid(N); path = new Float32Array(N * N); const c = N / 2, snow = z.id === 'frost', pts = [];
    if (z.kind === 'open') { const n = 6; for (let i = 0; i < n; i++) pts.push([15 + (N - 30) * i / (n - 1), i % 2 ? R.r(18, 46) : R.r(N - 46, N - 18)]); pts.push([N - 15, pts[n - 1][1] > c ? pts[n - 1][1] - 16 : pts[n - 1][1] + 16]); }
    const curve = [], cat = (p0, p1, p2, p3, t) => [0, 1].map(k => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3));
    for (let i = 0; i < pts.length - 1; i++) for (let t = 0; t < 1; t += .03) curve.push(cat(pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1], t));
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
      const x = a + .5, y = b + .5, k = b * N + a; let d = 1e9;
      if (z.kind === 'open') { for (let q = 0; q < curve.length; q += 2) d = Math.min(d, Math.hypot(curve[q][0] - x, curve[q][1] - y)); const w = 9.5 + 10 * nz(x * .07, y * .07); path[k] = Math.max(0, 1 - d / 2.6); g.a[k] = d < w && Math.min(x, y, N - x, N - y) > 4 ? 0 : 1; }
      else { d = Math.hypot(x - c, y - c); const an = Math.atan2(y - c, x - c), big = z.kind === 'endless', w = big ? 42 + 13 * nz(5 + Math.cos(an) * 2.6, 5 + Math.sin(an) * 2.6) : 13.5 + 2.4 * nz(5 + Math.cos(an) * 2, 5 + Math.sin(an) * 2); g.a[k] = d < w ? 0 : 1; path[k] = !big ? Math.max(0, 1 - Math.abs(d - 4) / 4) : Math.max(0, 1 - Math.abs(d - 25 - 5 * Math.sin(an * 3)) / 2.4, ...[0, 1, 2].map(i => { const q = -Math.PI / 2 + i * 2.094 + .35 * Math.sin(d * .13 + i), pr = (x - c) * Math.cos(q) + (y - c) * Math.sin(q); return pr > 0 ? 1 - Math.abs((x - c) * -Math.sin(q) + (y - c) * Math.cos(q)) / 2.4 : 0; })); }
    }
    const free = (x, y, r, pmax = .15) => { for (let a = 0; a < 6.28; a += .7) if (g.at(x + Math.cos(a) * r, y + Math.sin(a) * r)) return false; const i = g.i(x, y); return i >= 0 && !g.a[i] && path[i] <= pmax; };
    // the edge of the world: rocks, trees and broken walls
    for (let b = 1; b < N - 1; b++) for (let a = 1; a < N - 1; a++) { const k = b * N + a; if (!g.a[k]) continue; let e = 9; for (let q = -3; q <= 3; q++) for (let w = -3; w <= 3; w++) { const j = g.i(a + q, b + w); if (j >= 0 && !g.a[j]) e = Math.min(e, Math.hypot(q, w)); } if (e > 3.2) continue; const r = R(), x = a + .5, y = b + .5;
      if (e < 1.5) { if (r < .34) add(snow && R() < .4 ? 'icerock' : 'rock1', x, y, R() * 6.28, R.r(.9, 1.5), -.1); else if (r < .48) add('rock2', x, y, R() * 6.28, R.r(.8, 1.3), -.15); else if (r < .56 && z.kind !== 'camp') add('fence', x, y, R() * 3.14); } else if (r < .13) add(snow ? (R() < .75 ? 'pines' : 'pine') : R.pick(['oak1', 'oak2', 'pine', 'oak1', 'tree1']), x, y, R() * 6.28, R.r(.95, 1.5)); else if (r < .20 && !snow) add('bush', x, y, R() * 6.28, R.r(.9, 1.6)); else if (r < .30) add('rock2', x, y, R() * 6.28, R.r(1, 1.9), -.2); }
    const start = z.kind === 'open' ? pts[0] : [c + (z.kind === 'camp' ? 1.5 : 0), c + 5], end = z.kind === 'open' ? pts[pts.length - 1] : null; W.start = start; W.end = end;
    if (z.kind === 'open') {
      for (let t = 0; t < 44; t++) {      // clearings: grave rows, ruins, groves
        const q = curve[(R() * curve.length) | 0], a = R() * 6.28, d = R.r(5, 13), x = q[0] + Math.cos(a) * d, y = q[1] + Math.sin(a) * d; if (Math.hypot(x - start[0], y - start[1]) < 9 || Math.hypot(x - end[0], y - end[1]) < 10) continue; const rot = R.i(0, 3) * Math.PI / 2, ty = R();
        if (ty < .5 && !snow || ty < .2) { const co = Math.cos(rot), si = Math.sin(rot); for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) { const X = x + co * i * 1.9 - si * j * 2.5, Y = y + si * i * 1.9 + co * j * 2.5; if (R() < .82 && free(X, Y, 1)) { const k = R(); add(k < .42 ? 'tomb1' : k < .74 ? 'tomb2' : k < .92 ? 'tomb3' : 'coffin', X, Y, -rot + R.r(-.16, .16), R.r(.9, 1.15)); block(X, Y, k < .92 ? .35 : .85); } } if (R() < .4 && free(x + 3, y + 3, 1)) { add('candles', x + 3, y + 3); lamp([x + 3, y + 3], .7, 0xffa050, 5, 5); } }
        else if (ty < .75) { const w = R.i(2, 4), h = R.i(2, 3); for (let i = -w; i <= w; i++) for (let j = -h; j <= h; j++) { if (Math.abs(i) !== w && Math.abs(j) !== h) continue; if (i === 0 || R() < .28) continue; const X = x + i * 2, Y = y + j * 2, cn = Math.abs(i) === w && Math.abs(j) === h; if (!free(X, Y, 1.2)) continue; const v = Math.abs(j) === h; if (cn) { add('corner', X, Y, 0, .9); block(X, Y, .5, 1); } else { const br = R() < .55; add(br ? 'wallb' : 'wall', X, Y, v ? 0 : Math.PI / 2); for (let o = -.8; o <= .8; o += .4) block(X + (v ? o : 0), Y + (v ? 0 : o), .1, br ? 2 : 1); } } if (free(x, y, 1)) { add(R() < .5 ? 'statue' : 'pillarb', x, y, R.r(-.6, 1.8)); block(x, y, .6); } }
        else for (let i = 0; i < 6; i++) { const X = x + R.r(-5, 5), Y = y + R.r(-5, 5); if (free(X, Y, 1.1)) { if (snow && R() < .7) { add('icerock', X, Y, R() * 6.28, R.r(.8, 1.7)); block(X, Y, .5); if (i < 1) lamp([X, Y], 1, 0x4fb8ff, 7, 7, 0); } else { add(snow ? 'pines' : R.pick(['oak1', 'oak2', 'tree2', 'pine']), X, Y, R() * 6.28, R.r(.8, 1.1)); block(X, Y, .35); } } }
      }
      for (let q = 6; q < curve.length - 4; q += 13) { const [x, y] = curve[q], [x2, y2] = curve[q + 2], l = Math.hypot(x2 - x, y2 - y) || 1, s = q / 13 % 2 < 1 ? 1 : -1, X = x - (y2 - y) / l * 2.9 * s, Y = y + (x2 - x) / l * 2.9 * s; if (Math.hypot(X - end[0], Y - end[1]) > 9 && Math.hypot(X - start[0], Y - start[1]) > 3 && free(X, Y, .5, 1)) { if (snow) { add('icerock', X, Y, R() * 6, .8); lamp([X, Y], 1.2, 0x58c0ff, 9, 8, 0); } else { add('torch', X, Y, R() * 6); lamp([X, Y], 2.1, 0xff8a38, 15, 9); } block(X, Y, .2); } }
      add('portal', end[0], end[1] - 6 > 5 && !g.at(end[0], end[1] - 6) ? end[1] - 6 : end[1], 0, 1); for (const s of [-1, 1]) { const X = end[0] + s * 4; if (!g.at(X, end[1])) { add('brazier', X, end[1]); block(X, end[1], .45); lamp([X, end[1]], 1.6, 0xff7a30, 18, 10); } } W.exit = W.props.portal[0]; add('waypoint', start[0], start[1]); W.way = start; lamp(start, 1.4, 0x5cc8ff, 9, 8, 0);
      for (let i = 0, t = 0; i < 22 && t < 900; t++) { const q = curve[(R.r(.10, .93) * curve.length) | 0], x = q[0] + R.r(-9, 9), y = q[1] + R.r(-9, 9); if (g.free(x, y, .8) && Math.hypot(x - start[0], y - start[1]) > 14 && Math.hypot(x - end[0], y - end[1]) > 11 && W.packs.every(p => Math.hypot(p[0] - x, p[1] - y) > 7)) { W.packs.push([x, y]); i++; } }
    }
    if (z.kind === 'camp') {
      add('campfire', c, c); block(c, c, .9); lamp([c, c], 1.2, 0xff8a3a, 30, 14); W.fire = [c, c];
      for (const [x, y, a, s] of [[-7.5, -4, 1.0, 1.25], [-3, -8.5, .3, 1.2], [6.8, -6.2, -.8, 1.3]]) { add('tent', c + x, c + y, a, s); block(c + x, c + y, 1.5); } add('cart', c + 8.5, c + 3, .7); block(c + 8.5, c + 3, 1); add('statue', c - 8.6, c + 4.5, .9, 1.1); block(c - 8.6, c + 4.5, .8);
      for (const [k, x, y, a] of [['crate', 5, -8.6, .3], ['crate', 5.8, -8.1, .9], ['barrel', 4.2, -8.2, 0], ['barrel', -8.8, -1, 0], ['crate', -9.2, -1.9, .2], ['barrel', 9.4, .8, 0], ['banner', -5.4, -7.6, .4], ['banner', 3.0, -9.6, 0], ['stump', 2.2, -1.6, 0], ['stump', -2.1, -1.4, 0], ['stump', -1.2, 2.2, 0]]) { add(k, c + x, c + y, a); block(c + x, c + y, .3); }
      add('waypoint', c + 6, c + 6.5); W.way = [c + 6, c + 6.5]; lamp(W.way, 1.5, 0x5cc8ff, 12, 9, 0); add('chest', c - 4.4, c + 5.6, .6, 1.15); W.stash = [c - 4.4, c + 5.6]; block(...W.stash, .5); for (const [x, y] of [[9.5, 9], [-10, 0], [0, -11.5]]) { add('torch', c + x, c + y); lamp([c + x, c + y], 2.1, 0xff8a38, 12, 9); }
      const F = g.field(c, c + 3); for (let i = 0; i < 0; i++) F; W.packs = [];
    }
    if (z.kind === 'endless') {      // one wide field: small groves, ruins and graves to run around, nothing that closes a way off
      W.start = [c, c]; const spots = []; for (let t = 0; t < 900 && spots.length < 54; t++) {
        const a = R() * 6.28, d = R.r(9, 50), x = c + Math.cos(a) * d, y = c + Math.sin(a) * d; if (!free(x, y, 3.4, .1) || spots.some(q => Math.hypot(q[0] - x, q[1] - y) < 8.5)) continue; spots.push([x, y]); const ty = R();
        if (ty < .36) for (let i = 0; i < 4; i++) { const X = x + R.r(-2.6, 2.6), Y = y + R.r(-2.6, 2.6); if (!free(X, Y, 1)) continue; if (R() < .7) { add(R.pick(['oak1', 'oak2', 'pine', 'tree2']), X, Y, R() * 6.28, R.r(.85, 1.15)); block(X, Y, .35); } else add('bush', X, Y, R() * 6.28, R.r(.8, 1.3)); }
        else if (ty < .58) { const rot = R.i(0, 1); for (const o of [-2, 0, 2]) { if (R() < .3) continue; const X = x + (rot ? o : 0), Y = y + (rot ? 0 : o); add('wallb', X, Y, rot ? 0 : Math.PI / 2); for (let e = -.8; e <= .8; e += .4) block(X + (rot ? e : 0), Y + (rot ? 0 : e), .1, 2); } if (R() < .6) { add('pillarb', x + 1.6, y + 1.8, R() * 6); block(x + 1.6, y + 1.8, .5); } }
        else if (ty < .80) for (let i = -1; i <= 1; i++) { if (R() < .2) continue; const X = x + i * 1.9; add(R.pick(['tomb1', 'tomb2', 'tomb3']), X, y, R.r(-.16, .16), R.r(.9, 1.15)); block(X, y, .35); }
        else { add(R() < .5 ? 'statue' : 'rock1', x, y, R() * 6.28, 1.05); block(x, y, .75); }
      }
      for (let i = 0; i < 24; i++) { const a = i * .7854 + (i >> 3) * .26, d = [11, 25, 38][i >> 3], x = c + Math.cos(a) * d, y = c + Math.sin(a) * d; if (!free(x, y, .8, 1)) continue; add('torch', x, y, R() * 6); block(x, y, .2); lamp([x, y], 2.1, 0xff8a38, 15, 10); }
    }
    const snow_ = snow; for (let i = 0; i < N * N * (snow_ ? .025 : .17); i++) { const x = R.r(3, N - 3), y = R.r(3, N - 3), k = g.i(x, y); if (g.a[k] === 1 && R() > .3 || path[k] > .7) continue; const r = R(); add(!snow && r < .74 ? 'grass' : !snow && r < .87 ? 'flowers' : r < .955 ? 'rubble' : 'bones', x, y, R() * 6.28, R.r(.7, 1.4)); }
  } else {      // rooms joined by corridors, on 2 m tiles
    const M = 44; N = M * 2; g = new Grid(N); path = new Float32Array(N * N); const t = new Uint8Array(M * M), rooms = []; let x = 7, y = M - 9;
    const dig = (a, b, w, h) => { for (let q = b; q < b + h; q++) for (let p = a; p < a + w; p++) if (p > 1 && q > 1 && p < M - 2 && q < M - 2) t[q * M + p] = 1; };
    for (let i = 0, tr = 0; i < 11 && tr < 400; tr++) { const w = R.i(4, 7), h = R.i(4, 7), a = R.i(2, M - w - 3), b = R.i(2, M - h - 3); if (rooms.some(r => a < r.x + r.w + 2 && r.x < a + w + 2 && b < r.y + r.h + 2 && r.y < b + h + 2)) continue; rooms.push({ x: a, y: b, w, h, c: [a + w / 2, b + h / 2] }); dig(a, b, w, h); i++; }
    rooms.sort((a, b) => (a.c[0] - a.c[1]) - (b.c[0] - b.c[1])); const last = rooms[rooms.length - 1]; dig(last.x - 1, last.y - 1, last.w + 2, last.h + 2); const cor = (a, b) => { let [p, q] = a.c.map(Math.floor), [u, v] = b.c.map(Math.floor); while (p !== u) { dig(p, q, 2, 2); p += Math.sign(u - p); } while (q !== v) { dig(p, q, 2, 2); q += Math.sign(v - q); } dig(p, q, 2, 2); };
    for (let i = 1; i < rooms.length; i++) { const nr = rooms.slice(0, i).sort((a, b) => Math.hypot(a.c[0] - rooms[i].c[0], a.c[1] - rooms[i].c[1]) - Math.hypot(b.c[0] - rooms[i].c[0], b.c[1] - rooms[i].c[1])); cor(nr[0], rooms[i]); if (nr[1] && R() < .3) cor(nr[1], rooms[i]); }
    const T_ = (a, b) => a >= 0 && b >= 0 && a < M && b < M && t[b * M + a]; for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) { if (!T_(a, b)) continue; for (let q = 0; q < 2; q++) for (let p = 0; p < 2; p++) { g.a[(b * 2 + q) * N + a * 2 + p] = 0; path[(b * 2 + q) * N + a * 2 + p] = 1; }
      const X = a * 2 + 1, Y = b * 2 + 1, lit = R() < .16; if (!T_(a, b - 1)) { add('wall', X, Y - 1.3, 0); if (lit) { add('torch', X, Y - .72, 0, .95); g.put(X, Y - .8, .1, 2); lamp([X, Y - .3], 2, 0xff8a38, 14, 9); } } if (!T_(a - 1, b)) { add('wall', X - 1.3, Y, Math.PI / 2); if (lit && T_(a, b - 1)) { add('torch', X - .72, Y, 0, .95); g.put(X - .8, Y, .1, 2); lamp([X - .3, Y], 2, 0xff8a38, 14, 9); } } if (!T_(a, b + 1)) add('wall', X, Y + 1.3, 0, 1, -1.75); if (!T_(a + 1, b)) add('wall', X + 1.3, Y, Math.PI / 2, 1, -1.75);
      for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (!T_(a + p, b) && !T_(a, b + q) || T_(a + p, b) && T_(a, b + q) && !T_(a + p, b + q)) add('corner', X + p * 1.3, Y + q * 1.3, 0, .86, p > 0 || q > 0 ? -1.75 : 0); }
    const F = rooms[0], c2 = r => [r.c[0] * 2, r.c[1] * 2]; W.start = c2(F); W.end = c2(last); W.way = W.start; add('waypoint', ...W.start); lamp(W.start, 1.4, 0x5cc8ff, 9, 8, 0); W.exit = [W.end[0], W.end[1] - last.h + 1.2, 0, 1]; add('portal', ...W.exit);
    rooms.forEach((r, i) => { const [X, Y] = c2(r); if (i && r !== last) { W.packs.push([X + R.r(-1.5, 1.5), Y + R.r(-1.5, 1.5)]); if (r.w * r.h > 26) W.packs.push([X + r.w * .55, Y - r.h * .5]); }
      if (r !== F) for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (r.w > 4 && r.h > 4 && (r === last || R() < .6)) { const A = X + p * (r.w - 2.4), B = Y + q * (r.h - 2.4); add(R() < .65 || r === last ? 'pillar' : 'pillarb', A, B); block(A, B, .5, 1); }
      for (let k = 0; k < 4; k++) { const A = X + R.r(-r.w + 1.2, r.w - 1.2), B = Y + R.r(-r.h + 1.2, r.h - 1.2); if (Math.hypot(A - X, B - Y) < 2.4 || !g.free(A, B, .9)) continue; const q = R(); add(q < .3 ? 'coffin' : q < .5 ? 'barrel' : q < .7 ? 'crate' : 'candles', A, B, R.i(0, 3) * 1.571 + R.r(-.2, .2)); if (q < .7) block(A, B, q < .3 ? .8 : .3); else lamp([A, B], .7, 0xffa050, 5, 5); } });
    for (const s of [-1, 1]) { add('brazier', W.end[0] + s * 4, W.end[1]); block(W.end[0] + s * 4, W.end[1], .4); lamp([W.end[0] + s * 4, W.end[1]], 1.6, 0xff6a28, 19, 10); add('banner', W.end[0] + s * 2.6, W.end[1] - last.h + .9); }
    for (let i = 0; i < 260; i++) { const A = R.r(2, N - 2), B = R.r(2, N - 2); if (g.free(A, B, .5)) add(R() < .6 ? 'rubble' : 'bones', A, B, R() * 6.28, R.r(.5, 1)); }
  }
  // keep only what can be reached, then hide chests in quiet corners
  const F = g.field(...W.start, 900); W.packs = W.packs.map(p => g.near(...p)).filter(p => F[g.i(...p)] < 1e8 && F[g.i(...p)] > 10); if (z.kind === 'open' || z.kind === 'dungeon') for (let i = 0, k = 0; i < 500 && k < 6; i++) { const x = R.r(4, N - 4), y = R.r(4, N - 4), j = g.i(x, y); if (F[j] < 1e8 && F[j] > 16 && !path[j] | z.kind === 'dungeon' && g.free(x, y, .9) && W.chests.every(q => Math.hypot(q.x - x, q.z - y) > 14)) { W.chests.push({ x, z: y, a: R.r(-.8, .8) }); g.put(x, y, .3, 2); k++; } }
  if (W.end) { W.end = g.near(...W.end); W.reach = F[g.i(...W.end)] < 1e8; } W.grid = g; W.N = N; W.path = path; return W;
}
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
  let W; for (let i = 0; i < 12; i++) { W = layout(z, seed + i * 977); if (W.reach !== false) break; } const s = new T.Group(); s.add(ground(W), mist(W)); const N = W.N, C = 24;
  for (const k in W.props) { const cells = {}; for (const p of W.props[k]) (cells[(p[0] / C | 0) + '_' + (p[1] / C | 0)] ??= []).push(p); for (const c in cells) s.add(scatter(G[k], k === 'grass' || k === 'flowers' ? matSway : mat, cells[c], !['grass', 'flowers', 'rubble', 'bones', 'candles'].includes(k))); }     // in 24 m blocks, so far ones are skipped
  W.group = s; return W;
}
export const sway = t => { uT.value = t; };
export const drop = W => { W.group.traverse(o => { if (o.isInstancedMesh) { o.geometry.dispose(); o.dispose(); } else if (o.userData.mask) { o.userData.mask.dispose(); o.geometry.dispose(); o.material.dispose(); } }); };
