"""Mesh helpers: every part is a parametric grid, so UVs and skin weights come from its parameters."""
import numpy as np, math
K = .00308
def px(x, y): return np.array([(x-360)*K, (675-y)*K])      # reference picture pixel -> (X, Z)
def persp(X, Z, y):     # the picture was taken by a camera, so nearer parts look bigger: undo that
    q = (9+y)/9; return -.031+(X+.031)*q, 1+(Z-1)*q
def V(*a): return np.array(a, float)
def smooth(x, a=0., b=1.):
    t = np.clip((np.asarray(x, float)-a)/(b-a), 0, 1); return t*t*(3-2*t)
def lerp(a, b, t): return a+(b-a)*t
def spline(pts, n, closed=False):
    """Catmull-Rom through pts, resampled evenly by length."""
    P = np.array(pts, float); m = len(P)
    if m == 2: return P[0]+(P[1]-P[0])*np.linspace(0, 1, n)[:, None]
    if closed: Q = np.vstack([P[-1], P, P[0], P[1]]); segs = m
    else: Q = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]]); segs = m-1
    out = []
    for i in range(segs):
        a, b, c, d = Q[i:i+4]
        for t in np.linspace(0, 1, 24, endpoint=False):
            out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    out.append(P[0] if closed else P[-1]); out = np.array(out)
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(out, axis=0), axis=1))]
    s = np.linspace(0, L[-1], n, endpoint=not closed)
    return np.stack([np.interp(s, L, out[:, k]) for k in range(P.shape[1])], 1)
def unit(v): return v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

class Kit:
    def __init__(s): s.v=[]; s.f=[]; s.uv=[]; s.m=[]; s.w=[]; s.n=0; s.mats=[]
    def mat(s, name):
        if name not in s.mats: s.mats.append(name)
        return s.mats.index(name)
    def add(s, P, faces, uvs, mat, w):
        """P (n,3); faces index lists; uvs one (u,v) per vertex; w: bone name, or function (point, index) -> {bone: weight}"""
        for i, p in enumerate(P):
            s.v.append(tuple(p)); s.w.append({w: 1.} if isinstance(w, str) else w(p, i))
        k = s.mat(mat)
        for f in faces:
            s.f.append(tuple(s.n+i for i in f)); s.uv.append([tuple(uvs[i]) for i in f]); s.m.append(k)
        s.n += len(P)
    @staticmethod
    def normals(P, cu, cv):
        def d(A, ax, c):
            if c:
                B = np.take(A, range(A.shape[ax]-1), ax)
                g = np.roll(B, -1, ax)-np.roll(B, 1, ax)
                return np.concatenate([g, np.take(g, [0], ax)], ax)
            return np.gradient(A, axis=ax)
        n = np.cross(d(P, 0, cu), d(P, 1, cv)); l = np.linalg.norm(n, axis=-1)
        n = unit(n)
        bad = l < 1e-7
        if bad.any(): n[bad] = unit(n[~bad].mean(0))
        return n
    def grid(s, P, mat, w, uv=None, scale=4., cu=False, cv=False, center=None, thick=0., inner=None, offset=0.):
        """P (nu,nv,3). cu/cv: that direction closes (last row repeats the first). center: point the outside faces away from."""
        P = np.asarray(P, float); nu, nv = P.shape[:2]
        n = s.normals(P, cu, cv)
        c = P.reshape(-1, 3).mean(0) if center is None else center
        flip = (n*(P-c)).sum() < 0
        if flip: n = -n
        P = P+n*offset
        if uv is None:
            a = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2).max(1))]
            b = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2).max(0))]
            uv = np.stack(np.meshgrid(a, b, indexing='ij'), -1)*scale
        def faces(fl):
            o = []
            for i in range(nu-1):
                for j in range(nv-1):
                    a, b, c_, d = i*nv+j, (i+1)*nv+j, (i+1)*nv+j+1, i*nv+j+1
                    o.append((a, d, c_, b) if fl else (a, b, c_, d))
            return o
        W = w if isinstance(w, str) else (lambda p, i: w(p, divmod(i, nv)))
        UV = uv.reshape(-1, 2)
        s.add(P.reshape(-1, 3), faces(flip), UV, mat, W)
        if thick:
            In = P-n*thick
            s.add(In.reshape(-1, 3), faces(not flip), UV, inner or mat, W)
            def rim(ia, ja):
                idx = [(i, j) for i in ia for j in ja]; m = len(idx)
                R = np.array([P[i, j] for i, j in idx]+[In[i, j] for i, j in idx])
                base = [i*nv+j for i, j in idx]
                ww = w if isinstance(w, str) else (lambda p, k: w(p, divmod(base[k % m], nv)))
                a, b = R[0], R[1]; fn = np.cross(R[1]-R[0], R[m]-R[0])
                mid = P[len(P)//2, nv//2]
                fl = np.dot(fn, R[:m].mean(0)-mid) < 0
                F = [(k, k+m, k+m+1, k+1) if fl else (k, k+1, k+m+1, k+m) for k in range(m-1)]
                s.add(R, F, [UV[b_] for b_ in base]*2, mat, ww)
            if not cu: rim([0], range(nv)); rim([nu-1], range(nv))
            if not cv: rim(range(nu), [0]); rim(range(nu), [nv-1])
        return P, n
    def tube(s, path, r, mat, w, n=6, closed=False, flat=1., up=None):
        """Swept tube; r scalar or array along the path; flat squashes the section along the second axis."""
        P = np.asarray(path, float)
        if closed: P = np.vstack([P, P[:1]])
        m = len(P); r = np.broadcast_to(r, (m,)) if np.ndim(r) == 0 or len(r) == m else np.r_[r, r[0]]
        T = unit(np.gradient(P, axis=0))
        if closed: T[0] = T[-1] = unit(P[1]-P[-2])
        a = np.array(up if up is not None else (V(0, 0, 1) if abs(T[0][2]) < .9 else V(0, 1, 0)), float)
        G = np.zeros((m, n+1, 3)); ang = np.linspace(0, 2*math.pi, n+1)
        for i in range(m):
            a = unit(a-T[i]*np.dot(a, T[i])); b = np.cross(T[i], a)
            G[i] = P[i]+r[i]*(np.cos(ang)[:, None]*a*flat+np.sin(ang)[:, None]*b)
        ww = w if isinstance(w, str) else (lambda p, ij: w(p, ij))
        # outside faces: use path-centred normals
        N = s.normals(G, closed, True); fl = (N*(G-P[:, None])).sum() < 0
        U = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        uv = np.stack(np.meshgrid(U*4, ang/6.28, indexing='ij'), -1).reshape(-1, 2)
        k = n+1; F = []
        for i in range(m-1):
            for j in range(n):
                q = (i*k+j, (i+1)*k+j, (i+1)*k+j+1, i*k+j+1); F.append(q[::-1] if fl else q)
        s.add(G.reshape(-1, 3), F, uv, mat, ww if isinstance(ww, str) else (lambda p, i: ww(p, divmod(i, k))))
        if not closed:
            for i, e in ((0, 0), (m-1, 1)):
                if r[i] > .002:
                    q = list(range(n)); 
                    nn = np.cross(G[i, 1]-G[i, 0], G[i, 2]-G[i, 0]); want = T[i]*(1 if e else -1)
                    if np.dot(nn, want) < 0: q = q[::-1]
                    s.add(G[i, :n], [tuple(q)], [(0, 0)]*n, mat, w if isinstance(w, str) else (lambda p, j, i=i: w(p, (i, j))))
    def ball(s, c, r, mat, w, nu=16, nv=10, R=None, shape=None):
        r = np.broadcast_to(np.array(r, float), (3,))
        th = np.linspace(0, 2*math.pi, nu+1); ph = np.linspace(0, math.pi, nv+1)
        P = np.stack([np.outer(np.cos(th), np.sin(ph)), np.outer(np.sin(th), np.sin(ph)), np.outer(np.ones_like(th), np.cos(ph))], -1)
        if shape: P = shape(P)
        P = P*r
        if R is not None: P = P@np.array(R).T
        uv = np.stack(np.meshgrid(th/6.283, ph/3.1416, indexing='ij'), -1)
        s.grid(P+np.array(c), mat, w, uv=uv, cu=True, center=np.array(c, float))
    def lathe(s, prof, mat, w, c=(0, 0), nu=32, thick=0, inner=None, fold=None, scale=4., pts=20):
        """prof rows: z, rx, ry"""
        Q = spline(prof, pts) if len(prof) > 2 else np.array(prof, float)
        th = np.linspace(0, 2*math.pi, nu+1)
        P = np.zeros((nu+1, len(Q), 3))
        for j, (z, rx, ry) in enumerate(Q):
            k = 1 if fold is None else fold(th, j/(len(Q)-1))
            P[:, j] = np.stack([c[0]+rx*k*np.cos(th), c[1]+ry*k*np.sin(th), np.full_like(th, z)], 1)
        s.grid(P, mat, w, cu=True, center=np.array([c[0], c[1], Q[:, 0].mean()]), thick=thick, inner=inner, scale=scale)
        return P

class Surface:
    """Front-facing lookup on finished parts: curves and patches measured on the picture are laid onto the model."""
    def __init__(s, kit, f0, f1):
        from mathutils.bvhtree import BVHTree
        s.k = kit; ids = sorted({i for f in kit.f[f0:f1] for i in f}); s.map = ids; back = {g: l for l, g in enumerate(ids)}
        s.faces = [tuple(back[i] for i in f) for f in kit.f[f0:f1]]; s.t = BVHTree.FromPolygons([kit.v[i] for i in ids], s.faces)
    def hit(s, x, y, off=.004):
        """picture pixel -> (point just above the surface, blended skin weights)"""
        X0_, Z0_ = px(x, y); dep = -.25
        for _ in range(3):
            X, Z = persp(X0_, Z0_, dep); o, n, i, d = s.t.ray_cast((X, -3, Z), (0, 1, 0))
            if o is None: o, n, i, d = s.t.find_nearest((X, dep, Z))
            dep = o[1]
        n = np.array(n); n = -n if n[1] > 0 else n; p = np.array(o); W = {}
        for j in s.faces[i]:
            g = s.map[j]; q = 1/(np.linalg.norm(np.array(s.k.v[g])-p)+1e-4)
            for b, w in s.k.w[g].items(): W[b] = W.get(b, 0)+w*q
        return p+n*off, W
    def line(s, pts, r, mat, off=.003, n=None, curve=True, nside=5, flat=1.):
        P = np.array(pts, float); L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); n = n or max(6, int(L/2.5))
        if curve: Q = spline(P, n)
        else:
            c = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.unique(np.r_[np.linspace(0, c[-1], n), c]); Q = np.stack([np.interp(t, c, P[:, i]) for i in (0, 1)], 1)
        H = [s.hit(x, y, off) for x, y in Q]; r = r if np.ndim(r) == 0 else np.interp(np.linspace(0, 1, len(H)), np.linspace(0, 1, len(r)), r)
        s.k.tube([h[0] for h in H], r, mat, lambda p, ij: H[ij[0]][1], nside, flat=flat)
    def patch(s, outer, inner, mat, off=.004, na=40, nb=7):
        """picture area between two polylines with matching corners; texture coordinates are the picture's own"""
        o, i = np.array(outer, float), np.array(inner, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff((o+i)/2, axis=0), axis=1))]
        t = np.unique(np.r_[np.linspace(0, L[-1], na), L]); O = np.stack([np.interp(t, L, o[:, j]) for j in (0, 1)], 1); I = np.stack([np.interp(t, L, i[:, j]) for j in (0, 1)], 1)
        Q = np.array([[lerp(a, b, q) for q in np.linspace(0, 1, nb)] for a, b in zip(O, I)]); H = [[s.hit(x, y, off) for x, y in row] for row in Q]
        s.k.grid(np.array([[h[0] for h in r] for r in H]), mat, lambda p, ij: H[ij[0]][ij[1]][1], uv=np.stack([Q[..., 0]/700, 1-Q[..., 1]/700], -1), center=np.array([0, 1.5, H[0][0][0][2]]))
C0 = 359.
def flipx(pts): return [(2*C0-x, y) for x, y in pts]
