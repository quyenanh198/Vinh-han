"""Shared: turn Kit parts into one compact mesh (vertex colour, glow, ambient shadow, one or two bones) and save as JSON."""
import bpy, bmesh, sys, os, json, base64, math, random
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(__file__))
from kit import Kit, V, smooth, spline, lerp, unit
pi = math.pi
def n3(p, s=1., o=0.): return noise.noise(Vector((p[0]*s+o, p[1]*s-o, p[2]*s+o*.7)))
def Rm(ax, d):
    c, s = math.cos(math.radians(d)), math.sin(math.radians(d))
    return np.array({'X': [[1, 0, 0], [0, c, -s], [0, s, c]], 'Y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'Z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax], float)
def rot(*st):
    m = np.eye(3)
    for ax, d in st: m = Rm(ax, d)@m
    return m
def block(k, c, size, mat, w='root', bev=.03, wear=.012, R=None, taper=1., cuts=2, seed=0, top=None):
    """worn stone or metal block; taper scales the top, top(p) may move points"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x*size[0], v.co.y*size[1], v.co.z*size[2]))
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, min(size)*.45), segments=1, affect='EDGES')
    if cuts:
        long = [e for e in bm.edges if e.calc_length() > max(size)/(cuts+1.5)]
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=cuts, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.verts.ensure_lookup_table()
    P = np.array([v.co[:] for v in bm.verts]); t = P[:, 2]/size[2]+.5; q = 1+(taper-1)*t; P[:, 0] *= q; P[:, 1] *= q
    if top: P = np.array([top(p) for p in P])
    if wear: P = np.array([p+wear*np.array([n3(p, 5, seed+i*9) for i in range(3)]) for p in P])
    if R is not None: P = P@np.array(R).T
    k.add(P+np.array(c, float), [[v.index for v in f.verts] for f in bm.faces], [(0, 0)]*len(P), mat, w); bm.free()
def rock(k, c, r, mat, seed=0, w='root', sub=2, amp=.35):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); P = np.array([v.co[:] for v in bm.verts])
    P = np.array([p*(1+amp*n3(p, 1.3, seed)+amp*.4*n3(p, 3.1, seed+5)) for p in P])*np.array(r)
    k.add(P+np.array(c, float), [[v.index for v in f.verts] for f in bm.faces], [(0, 0)]*len(P), mat, w); bm.free()
def finish(k, MT, bones=None, sharp=38, ao=1.0, rays=20, dist=.9, ground=True):
    """returns dict of base64 arrays, y up, facing +z"""
    me = bpy.data.meshes.new('m'); me.from_pydata(k.v, [], k.f); at = me.attributes.new('kind', 'INT', 'FACE'); at.data.foreach_set('value', k.m); me.validate(); me.update()
    me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(sharp)); me.calc_loop_triangles()
    cn = np.zeros(len(me.loops)*3, np.float32); me.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3)
    co = np.array([v.co[:] for v in me.vertices]); bvh = BVHTree.FromPolygons(k.v, k.f)
    rnd = np.random.RandomState(3); D = unit(rnd.normal(size=(rays, 3)))
    vn = np.zeros(len(me.vertices)*3, np.float32); me.vertices.foreach_get('normal', vn); vn = vn.reshape(-1, 3); A = np.ones(len(co))
    for i, (p, n) in enumerate(zip(co, vn)):
        h = 0; o = Vector(p+n*.012)
        for d in D:
            q = unit(d+n*1.02); r = bvh.ray_cast(o, Vector(q), dist)
            if r[0] is not None: h += 1-r[3]/dist*.7
            elif ground and q[2] < 0 and p[2]+q[2]*dist < 0: h += .55
        A[i] = 1-h/rays
    A = np.clip(A, .12, 1)**(1.25*ao)
    names = [m for m in k.mats]; keys = {}; out = []; idx = []; pm = [a.value for a in me.attributes['kind'].data]      # validate() may drop an empty face, so the kinds travel with the faces
    BN = {b: i for i, b in enumerate(bones or ['root'])}
    for t in me.loop_triangles:
        m = pm[t.polygon_index]
        for li in t.loops:
            vi = me.loops[li].vertex_index; n = cn[li]; ky = (vi, m, tuple(np.round(n, 2)))
            if ky not in keys:
                col, glow = MT[names[m]][:2]; p = co[vi]; amt = MT[names[m]][2] if len(MT[names[m]]) > 2 else .16
                if callable(col): col = col(p)          # a colour that changes along the part
                g = 1+amt*(n3(p, 2.2, 3)+.7*n3(p, 7, 8)); c = np.clip(np.array(col)*g, 0, 1)
                c = c if glow > .5 else c*A[vi]
                ws = sorted(k.w[vi].items(), key=lambda x: -x[1])[:2]; s = sum(x[1] for x in ws); ws = [(BN[b], x/s) for b, x in ws]+[(0, 0.)]
                keys[ky] = len(out); out.append((p[0], p[2], -p[1], n[0], n[2], -n[1], *c, glow, ws[0][0], ws[1][0], ws[0][1]))
            idx.append(keys[ky])
    O = np.array(out); b = lambda a: base64.b64encode(a.tobytes()).decode()
    sc = float(np.abs(O[:, :3]).max()); r = dict(n=len(O), t=len(idx)//3, s=sc, p=b(np.round(O[:, :3]/sc*32767).astype(np.int16)), nr=b(np.round(O[:, 3:6]*127).astype(np.int8)),
        c=b(np.round(np.clip(np.c_[np.sqrt(O[:, 6:9]), O[:, 9]], 0, 1)*255).astype(np.uint8)), i=b(np.array(idx, np.uint16)))
    if bones: r['b'] = b(np.c_[O[:, 10:12], O[:, 12]*255].round().astype(np.uint8))
    assert len(O) < 65536
    return r
