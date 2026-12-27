"""Soft shapes: a part is a distance function, parts melt into each other with a smooth union, and the surface is meshed once.
No tubes poking through each other, and the bone weights come from the same distances, so joints bend softly.
Method after github.com/fogleman/sdf and "Naive Surface Nets"; written here with numpy only."""
import numpy as np, bpy, bmesh, math
from kit import V, unit, spline
def _rot(R): return np.eye(3) if R is None else np.array(R, float)
class Soft:
    """One material. k: how far neighbours melt into each other, in metres."""
    def __init__(s, k=.03): s.k = k; s.p = []; s.cuts = []; s.fx = None
    def _add(s, f, lo, hi, w, k): s.p.append((f, np.array(lo, float), np.array(hi, float), w, s.k if k is None else k)); return s
    def ell(s, c, r, w='root', R=None, k=None):
        c = np.array(c, float); r = np.broadcast_to(np.array(r, float), (3,)); M = _rot(R)
        def f(P): q = (P-c)@M; a = np.linalg.norm(q/r, axis=-1); b = np.linalg.norm(q/r**2, axis=-1); return a*(a-1)/np.maximum(b, 1e-9)
        m = r.max(); return s._add(f, c-m, c+m, w, k)
    def cap(s, a, b, ra, rb, w='root', k=None, flat=None):
        """round cone; flat=(axis, factor) squashes it along one direction"""
        a, b = np.array(a, float), np.array(b, float); d = b-a; L = max(d@d, 1e-12); ax = None if flat is None else (unit(np.array(flat[0], float)), 1/flat[1])
        def f(P):
            q = P-a
            if ax is not None: h = (q-np.outer(q@d/L, d) if q.ndim == 2 else q); q = q+np.outer(h@ax[0]*(ax[1]-1), ax[0])
            t = np.clip(q@d/L, 0, 1); e = np.linalg.norm(q-t[:, None]*d, axis=-1)-(ra+(rb-ra)*t); return e if ax is None else e/ax[1]**.5
        m = max(ra, rb); return s._add(f, np.minimum(a, b)-m, np.maximum(a, b)+m, w, k)
    def path(s, pts, r, w='root', n=10, k=None, flat=None):
        """a chain of round cones along a curve; one shape, so it has no seams"""
        Q = spline(pts, n) if len(pts) > 2 else np.array(pts, float); r = np.interp(np.linspace(0, 1, len(Q)), np.linspace(0, 1, np.size(r)), np.ravel(r)); T = Soft()
        for i in range(len(Q)-1): T.cap(Q[i], Q[i+1], r[i], r[i+1], flat=flat)
        fs = [p[0] for p in T.p]; m = r.max(); return s._add(lambda P: np.min([f(P) for f in fs], 0), Q.min(0)-m, Q.max(0)+m, w, k)
    def box(s, c, h, w='root', R=None, r=.01, k=None, taper=1.):
        """rounded box, h = half sizes; taper scales the top"""
        c = np.array(c, float); h = np.array(h, float); M = _rot(R)
        def f(P): q = (P-c)@M; g = 1+(taper-1)*np.clip(q[:, 2]/h[2]*.5+.5, 0, 1); q = np.abs(np.c_[q[:, 0]/g, q[:, 1]/g, q[:, 2]])-h+r; return np.linalg.norm(np.maximum(q, 0), axis=-1)+np.minimum(q.max(-1), 0)-r
        m = np.linalg.norm(h); return s._add(f, c-m, c+m, w, k)
    def cut(s, f): s.cuts.append(f); return s
    def d(s, P):
        out = None
        for f, lo, hi, w, k in s.p:
            q = f(P)
            if out is None: out = q
            elif k <= 0: out = np.minimum(out, q)
            else: h = np.clip(.5+.5*(out-q)/k, 0, 1); out = out*(1-h)+q*h-k*h*(1-h)
        if s.fx: out = out+s.fx(P)
        for c in s.cuts: out = np.maximum(out, -c(P))
        return out
    def grad(s, P, e=1e-3): return unit(np.stack([s.d(P+np.eye(3)[i]*e)-s.d(P-np.eye(3)[i]*e) for i in range(3)], -1))
    def weights(s, P, soft):
        D = np.stack([p[0](P) for p in s.p], 1); W = np.exp(-np.clip(D-D.min(1, keepdims=True), 0, 1)/soft)
        out = []
        for i, p in enumerate(P):
            q = {}
            for (f, lo, hi, w, k), x in zip(s.p, W[i]):
                if x < .02: continue
                for b, y in (((w, 1.),) if isinstance(w, str) else (w(p) if callable(w) else w).items()): q[b] = q.get(b, 0)+x*float(y)
            out.append(q)
        return out
    def mesh(s, kit, mat, step, tris=None, soft=.02, flat=False):
        """step: cell size; tris: how many triangles to keep; flat: cut stone, every face on its own"""
        lo = np.min([p[1] for p in s.p], 0)-step*2.5-max(p[4] for p in s.p)*.3; hi = np.max([p[2] for p in s.p], 0)+step*2.5+max(p[4] for p in s.p)*.3; n = np.ceil((hi-lo)/step).astype(int)+1
        G = np.stack(np.meshgrid(*[lo[i]+step*np.arange(n[i]) for i in range(3)], indexing='ij'), -1); D = np.concatenate([s.d(q) for q in np.array_split(G.reshape(-1, 3), max(1, n.prod()//200000))]).reshape(n)
        In = D < 0; c = n-1; cnt = np.zeros(c, int); acc = np.zeros((*c, 3))
        for ax in range(3):                               # crossing points of every grid edge, averaged per cell
            a = [slice(None)]*3; b = [slice(None)]*3; a[ax] = slice(None, -1); b[ax] = slice(1, None); da, db = D[tuple(a)], D[tuple(b)]; x = In[tuple(a)] != In[tuple(b)]
            t = np.where(x, da/np.where(x, da-db, 1), 0); e = G[tuple(a)].copy(); e[..., ax] += t*step; o = [i for i in range(3) if i != ax]
            for u in (0, 1):
                for v in (0, 1): sl = [slice(None)]*3; sl[o[0]] = slice(u, n[o[0]]-1+u); sl[o[1]] = slice(v, n[o[1]]-1+v); m = x[tuple(sl)]; cnt += m; acc += e[tuple(sl)]*m[..., None]
        act = cnt > 0; idx = np.full(c, -1); idx[act] = np.arange(act.sum()); P = acc[act]/cnt[act][:, None]; F = []
        for ax in range(3):
            o = [(ax+1) % 3, (ax+2) % 3]; a = [slice(1, -1)]*3; b = list(a); a[ax] = slice(0, -1); b[ax] = slice(1, None); ia, ib = In[tuple(a)], In[tuple(b)]; W = np.argwhere(ia != ib)+np.array([0 if i == ax else 1 for i in range(3)])
            if not len(W): continue
            s_ = ia[tuple((W-np.array([0 if i == ax else 1 for i in range(3)])).T)]; cell = lambda u, v: idx[tuple((W-u*np.eye(3, dtype=int)[o[0]]-v*np.eye(3, dtype=int)[o[1]]).T)]
            q = np.stack([cell(1, 1), cell(0, 1), cell(0, 0), cell(1, 0)], 1); q[~s_] = q[~s_][:, ::-1]; F.append(q)
        F = np.concatenate(F)
        for _ in range(3): P = P-np.clip(s.d(P), -step, step)[:, None]*s.grad(P)*.9
        me = bpy.data.meshes.new('soft'); me.from_pydata(P.tolist(), [], F.tolist()); me.update(); ob = bpy.data.objects.new('soft', me); bpy.context.scene.collection.objects.link(ob); total = len(F)*2
        if tris and total > tris:
            md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = tris/total; e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.array([v.co[:] for v in e.vertices]); F = [tuple(f.vertices) for f in e.polygons]
        else: F = [tuple(f) for f in F]
        bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); W = s.weights(P, soft)
        if flat:
            ids = [i for f in F for i in f]; at = np.r_[0, np.cumsum([len(f) for f in F])].tolist(); W = [W[i] for i in ids]; P = P[ids]; F = [tuple(range(a, b)) for a, b in zip(at, at[1:])]
        kit.add(P, F, [(0, 0)]*len(P), mat, lambda p, i: W[i]); return len(F)
