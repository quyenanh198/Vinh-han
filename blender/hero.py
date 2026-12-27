"""The five champions after art/A-00/v01/heroes.png: soft bodies, vertex colours, no pictures.
python blender/hero.py -- mage|fire|archer|warrior|brawler [check] ; writes game/<name>.glb"""
import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import *
from sdf import Soft
from mathutils import Quaternion
HERE = os.path.dirname(os.path.abspath(__file__)); ARGS = sys.argv[sys.argv.index('--')+1:]; NAME = ARGS[0]; HERO = NAME
if NAME != 'mage': KIND = NAME
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
k = Kit(); SD = (('L', 1), ('R', -1)); sn, cs = math.sin, math.cos
hx = lambda h: tuple(((int(h[i:i+2], 16)/255+.055)/1.055)**2.4 if int(h[i:i+2], 16) > 10 else int(h[i:i+2], 16)/255/12.92 for i in (0, 2, 4))
def ramp(a, b, z0, z1): a, b = np.array(hx(a)), np.array(hx(b)); return lambda p: a+(b-a)*float(smooth(p[2], z0, z1))
# ---- skeleton: the same bones as before, so clips and effects keep working ----
B = dict(root=(None, (0, 0, 0), (0, 0, .2)), hips=('root', (0, 0, .62), (0, 0, .74)), spine=('hips', (0, 0, .74), (0, 0, .9)), chest=('spine', (0, 0, .9), (0, 0, 1.1)), head=('chest', (0, .02, 1.12), (0, .02, 1.6)), skirtB=('hips', (0, .16, .66), (0, .29, .22)))
for S, s in SD: B |= {'arm'+S: ('chest', (s*.14, 0, 1.0), (s*.29, -.02, .85)), 'fore'+S: ('arm'+S, (s*.29, -.02, .85), (s*.44, -.05, .715)), 'hand'+S: ('fore'+S, (s*.44, -.05, .715), (s*.53, -.07, .61)), 'sleeve'+S: ('fore'+S, (s*.38, -.03, .72), (s*.38, -.03, .42)),
    'thigh'+S: ('hips', (s*.11, 0, .56), (s*.125, 0, .33)), 'shin'+S: ('thigh'+S, (s*.125, 0, .33), (s*.137, .01, .09)), 'foot'+S: ('shin'+S, (s*.137, .01, .09), (s*.14, -.13, .03)), 'skirtF'+S: ('hips', (s*.10, -.15, .66), (s*.20, -.24, .22)), 'skirtS'+S: ('hips', (s*.18, .02, .66), (s*.33, .04, .30))}
at = lambda b, t=0.: lerp(np.array(B[b][1], float), np.array(B[b][2], float), t)
# ---- palette ----
GLOW = dict(mage='28d8ff', fire='ff7a12', archer='62f03a', warrior='ffb52e', brawler='ff3a1c')[NAME]
MT = dict(skin=(ramp('f3bd96', 'ffd9bb', 1.15, 1.5), 0, .03), lash=(hx('2a1a1c'), 0, 0), white=(hx('ffffff'), 0, 0), pupil=(hx('120c14'), 0, 0), mouth=(hx('a5533f'), 0, 0), blush=(hx('f6a98a'), 0, 0),
    leather=(hx('5a3b2a'), 0, .14), leather2=(hx('3d2a22'), 0, .12), boot=(hx('4a352b'), 0, .14), sole=(hx('2b2324'), 0, .1), silver=(hx('c9d0dc'), 1, .08), steel=(hx('98a1b2'), 1, .10), steel2=(hx('6d7688'), 1, .10), gold=(hx('e0ae52'), 1, .10), glow=(hx(GLOW), 2), glow2=(hx('ffe37a'), 3))
def M(**q): MT.update({n: (v if callable(v) else hx(v), 0, .07) if not isinstance(v, tuple) else v for n, v in q.items()})
# ---- tools ----
SK = (('skirtFL', 32), ('skirtSL', 98), ('skirtB', 180), ('skirtSR', -98), ('skirtFR', -32))
def hang(top, bot, base='hips'):
    """cloth: held by `base` at the top, by the swinging skirt bones below"""
    def f(p, ij=None):
        t = float(smooth(p[2], top, bot)); a = math.degrees(math.atan2(p[0], -p[1])); w = {b: math.exp(-(((a-c+180) % 360-180)/34)**2)+1e-6 for b, c in SK}; q = sum(w.values()); r = {b: x/q*t for b, x in w.items()}; r[base] = r.get(base, 0)+1-t+1e-6; return r
    return f
def cloth(rows, mat, w, gap=(0, 0), n=40, fold=.0, nf=9, hem=None, trim=None, inner=None, thick=.010, m=9, tr=.013, side=0):
    """a coat, skirt or cape: rows (z, rx, ry[, y]) from top to bottom, open at the front by gap degrees either side"""
    Q = spline([(*r, 0)[:4] for r in rows], m-1) if len(rows) > 2 else np.array([(*r, 0)[:4] for r in rows], float); m = len(Q); G = np.zeros((n+1, m, 3)); full = gap[0] == gap[1] == 0
    for i in range(n+1):
        for j, (z, rx, ry, y) in enumerate(Q):
            t = j/(m-1); g = math.radians(gap[0]+(gap[1]-gap[0])*t); a = g+(2*pi-2*g)*i/n; f = 1+fold*t*cs(a*nf)+fold*.4*t*cs(a*(nf*2-3)+1); d = (hem(a)*t**2 if hem else 0); G[i, j] = (rx*f*sn(a), y-ry*f*cs(a), z+d)
    c = G.reshape(-1, 3).mean(0)
    k.grid(G, mat, w, cu=full, center=c, thick=thick, inner=inner)
    if trim:
        k.tube(G[:-1, -1] if full else G[:, -1], tr, trim, w, 5, closed=full)
        if not full: k.tube(G[0], tr, trim, w, 5); k.tube(G[-1], tr, trim, w, 5)
    return G
def lay(S, pts, r, mat, w=None, n=14, off=.0, flat=1.):
    """a line drawn on the surface of S (seams, embroidery, straps)"""
    P = spline(pts, n) if len(pts) > 2 else np.array([lerp(np.array(pts[0], float), np.array(pts[1], float), t) for t in np.linspace(0, 1, n)])
    for _ in range(6): P = P-S.d(P)[:, None]*S.grad(P)*.95
    r = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, np.size(r)), np.ravel(r)); P = P+S.grad(P)*off; W = None if w else S.weights(P, .02); k.tube(P, r, mat, w or (lambda p, ij: W[ij[0]]), 5, flat=flat)
def dot(S, x, z, rx, rz, mat, off, w='head', tilt=0, n=16, shape=None):
    """a flat patch laid on the front of S"""
    P = []; F = []; c, s = cs(math.radians(tilt)), sn(math.radians(tilt))
    for q in (0, .55, 1):
        for i in range(n if q else 1): a = 2*pi*i/n; u, v = rx*q*cs(a), rz*q*sn(a); v = shape(u/rx, v/rz)*rz if shape else v; P.append((x+u*c-v*s, -.6, z+u*s+v*c))
    P = np.array(P)
    for _ in range(40): P[:, 1] += np.clip(S.d(P), -.1, .1)*.9
    P[:, 1] -= off; F = [(0, 1+(i+1) % n, 1+i) for i in range(n)]+[(1+i, 1+(i+1) % n, 1+n+(i+1) % n, 1+n+i) for i in range(n)]
    k.add(P, [f[::-1] for f in F], [(0, 0)]*len(P), mat, w)
def edge(R, r, mat, w='head', n=6): k.tube(R[0], r, mat, w, n, closed=R[1])
def rim(S, c, r, n=36):
    """the edge where an opening (ellipsoid c, r) cuts S"""
    out = []
    for i in range(n):
        a = 2*pi*i/n; u = np.linspace(.02, pi*.62, 260); P = np.stack([c[0]+r[0]*np.sin(u)*cs(a), c[1]-r[1]*np.cos(u), c[2]+r[2]*np.sin(u)*sn(a)], 1); d = S(P); j = np.argmax(d < 0); (d[j] < 0 and j > 0) and out.append(P[j])
    out = np.array(out)
    if len(out) == n: return out, True
    g = np.linalg.norm(np.diff(np.vstack([out, out[:1]]), axis=0), axis=1); return np.roll(out, -int(np.argmax(g))-1, 0), False      # the opening runs out at the bottom
def lock(S, pts, r, w='head', n=9, flat=None): S.path(pts, r, w, n, flat=flat)
def curl(S, c, s, q, mat, off=.004, w=None, r=.007):      # a small embroidered scroll around c on the front or side of a body
    c = np.array(c, float); lay(S, [c+V(*(np.array(p)*q*[s, 1, 1])) for p in ((-.5, 0, -.45), (-.1, 0, -.2), (.25, 0, .15), (.10, 0, .45), (-.18, 0, .30), (-.05, 0, .12))], [r*.4, r, r, r, r*.8, r*.4], mat, w, 14, off)
GEMN = 6
def gem(c, r, mat='glow', w='chest', d=(0, -1, 0), h=.6):
    d = unit(np.array(d, float)); a = unit(np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (0, 1, 0))); b = np.cross(d, a); c = np.array(c, float); R = [c+(a*sn(t)+b*cs(t)*1.25)*r for t in np.arange(GEMN)*2*pi/GEMN]; R2 = [c+d*r*h+(a*sn(t)+b*cs(t)*1.25)*r*.55 for t in np.arange(GEMN)*2*pi/GEMN]; P = []; F = []
    for i in range(GEMN): j = (i+1) % GEMN; F.append((len(P), len(P)+1, len(P)+2, len(P)+3)); P += [R[i], R[j], R2[j], R2[i]]
    F.append(tuple(range(len(P), len(P)+GEMN))); P += R2; k.add(np.array(P), F, [(0, 0)]*len(P), mat, w); k.add(np.array(P), [f[::-1] for f in F], [(0, 0)]*len(P), mat, w)
def buckle(c, r, w='hips', mat='gold', g=True): k.ball(c, (r*1.25, .018, r), mat, w, 14, 7); g and gem(np.array(c)+V(0, -.014, 0), r*.62, w=w)
def leaf(P0, d, side, L, wd, mat, w, quill=None):
    d = unit(np.array(d, float)); side = unit(np.array(side, float)); n = np.cross(d, side); t = np.linspace(0, 1, 9); W = np.interp(t, [0, .15, .5, .8, 1], [.12, .6, 1, .75, .02])*wd; C = np.array([P0+d*L*x-n*L*.16*x*x for x in t]); k.grid(np.array([[C[i]+side*W[i]*u+n*(.012*(1-u*u)) for u in (-1, -.5, 0, .5, 1)] for i in range(9)]), mat, w, thick=.006)
    if quill: k.tube(C+n*.012, [.006]*8+[.002], quill, w, 5)
# ---- shared body ----
HC = V(0, 0, 1.435)
FACE = Soft(.05).ell(HC, (.256, .250, .240), 'head').ell(HC+V(0, -.055, -.115), (.165, .160, .115), 'head').ell(HC+V(.105, -.09, -.075), (.105, .105, .095), 'head').ell(HC+V(-.105, -.09, -.075), (.105, .105, .095), 'head')
def head(iris, iris2, brow, ears=True, lashes=0, stern=1.):
    H = Soft(.05); H.p = list(FACE.p); H.ell(HC+V(0, -.262, -.062), (.017, .020, .015), 'head', k=.02)
    if ears: [H.ell(HC+V(s*.262, .02, -.045), (.024, .046, .056), 'head', k=.015) for s in (-1, 1)]
    H.mesh(k, 'skin', .021, 1500); MT['iris'] = (ramp(iris2, iris, 1.35, 1.44), 0, 0)
    for s in (-1, 1):
        x, z = s*.098, 1.402; top = lambda u, v, s=s: min(v, .80-.26*stern*(-u*s*.8+.2))      # the upper lid slopes down towards the nose
        dot(FACE, x, z, .050, .066, 'lash', .003, shape=top); dot(FACE, x+s*.002, z-.004, .044, .056, 'white', .005, shape=top); dot(FACE, x-s*.004, z-.002, .031, .050, 'iris', .007, shape=top); dot(FACE, x-s*.004, z+.004, .015, .026, 'pupil', .009, shape=top); dot(FACE, x+.010, z+.018, .010, .013, 'white', .011, n=8); dot(FACE, x-.012, z-.026, .006, .007, 'white', .011, n=8)
        lay(FACE, [(x-s*.052, -.3, z+.036), (x-s*.01, -.3, z+.058), (x+s*.040, -.3, z+.052), (x+s*.062, -.3, z+.020+.02*lashes)], [.004, .009, .010, .002], 'lash', 'head', 10, .004); lay(FACE, [(x-s*.055, -.3, z+.072), (x+s*.0, -.3, z+.100), (x+s*.058, -.3, z+.098)], [.008, .011, .003], brow, 'head', 9, .006); dot(FACE, s*.150, 1.322, .032, .018, 'blush', .002)
    lay(FACE, [(-.026, -.3, 1.292), (0, -.3, 1.288), (.026, -.3, 1.293)], [.002, .0055, .002], 'mouth', 'head', 8, .001)
def torso(mat, w=1., tris=900):
    T = Soft(.05).ell((0, .0, 1.0), (.150*w, .105*w, .105), 'chest').ell((0, .005, .88), (.128*w, .098*w, .10), 'spine').ell((0, .01, .70), (.142*w, .115*w, .10), 'hips').cap((0, .01, 1.02), (0, .015, 1.17), .062, .058, {'chest': .6, 'head': .4}); T.mesh(k, mat, .020, tris, .035); return T
def arm(S, s, up, lo, ru=.058, rl=.050, cuff=None, bare=False):
    Soft(.03).cap(at('arm'+S), at('arm'+S, 1), ru*1.12, ru, 'arm'+S).cap(at('arm'+S, 1), at('fore'+S, .86), ru*.98, rl, 'fore'+S).mesh(k, up, .016, 420, .025)
def hand(S, s, mat='skin', grip=None, open_=False, r=1.):
    """palm, thumb and four soft fingers; grip: the hand closes around an axis"""
    a, D = at('hand'+S), unit(at('hand'+S, 1)-at('hand'+S)); n = unit(V(-s*.55, -.62, -.40)); side = unit(np.cross(D, n)); H = Soft(.014); H.cap(a-D*.03, a+D*.02, .036*r, .038*r, 'hand'+S).ell(a+D*.055, .046*r, 'hand'+S)
    for i in range(4):
        q = side*(i-1.5)*.0225*r; b = a+D*.082*r+q
        H.path([b, b+D*.030*r+n*.014, b+D*(.012 if grip else .058 if not open_ else .070)*r+n*(.046 if grip else .024 if not open_ else .006)] if not open_ else [b, b+D*.036+q*.25, b+D*.074+q*.6], [.0165*r, .0160*r, .0135*r], 'hand'+S, 6)
    H.path([a+D*.020+V(0, -.028, .012), a+D*.045+V(-s*.01, -.058, .012), a+D*(.070 if not grip else .078)+V(-s*.022, -.070 if not grip else -.062, .012 if not grip else -.004)], [.018*r, .0165*r, .013*r], 'hand'+S, 6); H.mesh(k, mat, .0095, 640, .012); return H
GRIP = lambda s: V(s*.4926, -.069, .6526)+unit(V(-s*.55, -.62, -.40))*.022
def boots(leg, mat='boot', cuff=None, fluff=False, steel=False):
    for S, s in SD:
        L = Soft(.03).cap(at('thigh'+S)+V(0, 0, .04), at('thigh'+S, 1), .082, .068, 'thigh'+S).cap(at('shin'+S), at('shin'+S, .8), .068, .058, 'shin'+S); L.mesh(k, leg, .021, 360, .03); an = at('foot'+S)
        F = Soft(.03).cap(at('shin'+S, .42), an+V(0, .005, .0), .072, .064, 'shin'+S).cap(an+V(0, .015, -.030), an+V(s*.006, -.105, -.034), .062, .062, 'foot'+S, flat=((0, 0, 1), .85)).ell(an+V(s*.008, -.125, -.030), (.066, .062, .050), 'foot'+S); F.cut(lambda P: P[:, 2]-.010); F.mesh(k, mat, .017, 640, .025)
        if cuff: Q = at('shin'+S, .42); Soft(.02).cap(Q+V(0, 0, .022), Q-V(0, 0, .018), .086, .078, 'shin'+S).mesh(k, cuff, .017, 260)
        for z in (.55, .85): c = at('shin'+S, z); k.tube([c+V(cs(a)*.071, sn(a)*.071, 0) for a in np.linspace(0, 2*pi, 17)[:-1]], .009, 'leather2' if not steel else 'gold', 'shin'+S, 5, closed=True)
        k.tube([(an[0]+s*.006+cs(a)*(.050+.004*sn(a)), an[1]-.054+sn(a)*.116, .014) for a in np.linspace(0, 2*pi, 23)[:-1]], .013, 'sole', 'foot'+S, 5, closed=True)
def belt(z, rx, ry, mat='leather', h=.028, w='hips'): k.lathe([(z+h, rx*.99, ry*.99), (z, rx*1.03, ry*1.03), (z-h, rx, ry)], mat, w, nu=30, pts=5, thick=.010)
exec(open(HERE+'/champions.py').read()); globals()[NAME]()
FACEC = ('skin', 'white', 'iris', 'pupil', 'blush', 'mouth')
# ---- mesh with vertex colours; materials: 0 matte 1 metal 2 glow 3 bright glow ----
names = list(k.mats); me = bpy.data.meshes.new(NAME); me.from_pydata(k.v, [], k.f); a_ = me.attributes.new('kind', 'INT', 'FACE'); a_.data.foreach_set('value', k.m); me.validate(); me.update(); kind = [a.value for a in me.attributes['kind'].data]; me.attributes.remove(me.attributes['kind'])
me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(52)); co = np.array([v.co[:] for v in me.vertices]); vn = np.array([v.normal[:] for v in me.vertices]); bvh = BVHTree.FromPolygons(k.v, k.f); D_ = unit(np.random.RandomState(3).normal(size=(20, 3))); AO = np.ones(len(co))
for i, (p, n) in enumerate(zip(co, vn)):
    h = 0
    for d in D_:
        r = bvh.ray_cast(Vector(p+n*.012), Vector(unit(d+n*1.02)), .45)
        if r[0] is not None: h += 1-r[3]/.45*.8
    AO[i] = max(.22, 1-h/20)**1.05
col = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); C = np.ones((len(me.loops), 4), np.float32); mi = np.zeros(len(me.polygons), int)
for q, f in enumerate(me.polygons):
    c, g, *amt = MT[names[kind[q]]]; mi[q] = g; amt = amt[0] if amt else 0
    for li in f.loop_indices: v = me.loops[li].vertex_index; p = co[v]; C[li, :3] = np.clip(np.array(c(p) if callable(c) else c)*(1+amt*(n3(p, 5, 3)+.7*n3(p, 13, 8)))*((.45+.55*AO[v] if names[kind[q]] in FACEC else AO[v]) if g < 2 else 1), 0, 1)
col.data.foreach_set('color', C.ravel()); me.polygons.foreach_set('material_index', mi); me.color_attributes.active_color = col; me.color_attributes.render_color_index = 0
for n, r, m, e, s in (('matte', .82, 0, None, 0), ('metal', .36, .35, None, 0), ('glow', .5, 0, MT['glow'][0], 1.5), ('bright', .5, 0, MT['glow2'][0], 1.7)):
    mt = bpy.data.materials.new(n); mt.use_nodes = True; nt = mt.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m; me.materials.append(mt); ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Color'; nt.links.new(ca.outputs[0], b.inputs['Base Color'])
    if e: b.inputs['Emission Color'].default_value = (*e, 1); b.inputs['Emission Strength'].default_value = s
ob = bpy.data.objects.new(NAME, me); sc.collection.objects.link(ob); arm_ = bpy.data.armatures.new('Rig'); rig = bpy.data.objects.new('Rig', arm_); sc.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
for n, (p, h, t) in B.items(): e = arm_.edit_bones.new(n); e.head, e.tail = h, t; e.parent = arm_.edit_bones[p] if p else None
bpy.ops.object.mode_set(mode='OBJECT'); vg = {n: ob.vertex_groups.new(name=n) for n in B}
for i, w in enumerate(k.w):
    ws = sorted(w.items(), key=lambda x: -x[1])[:4]; q = sum(x[1] for x in ws)
    for b, x in ws: x/q > .01 and vg[b].add([i], x/q, 'REPLACE')
ob.modifiers.new('a', 'ARMATURE').object = rig; ob.parent = rig; me.calc_loop_triangles(); print('HERO', NAME, len(me.loop_triangles), 'tris', len(co), 'verts', 'height %.2f' % co[:, 2].max())
exec(open(HERE+'/anim.py').read()); exec(open(HERE+'/check.py').read()) if 'check' in ARGS else None
if 'show' not in ARGS:
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); rig.select_set(True); OUT_GLB = os.path.join(HERE, '..', 'game', NAME+'.glb')
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='ACTIONS', export_vertex_color='MATERIAL', export_texcoords=False, export_yup=True, export_skins=True, export_def_bones=False, export_optimize_animation_size=True); print('GLB', os.path.getsize(OUT_GLB)//1024, 'KB')
if any(a.startswith('png=') for a in ARGS):
    P = next(a[4:] for a in ARGS if a.startswith('png=')); sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x = sc.render.resolution_y = 520
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .5, .62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .85
    for e, l, c in ((3., (-3, -5, 6), (1, .95, .87)), (1.4, (5, 2, 4), (.6, .75, 1))): s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); s.data.energy = e; s.data.color = c; s.data.angle = .1; s.rotation_euler = (-Vector(l)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(s)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.35; sc.collection.objects.link(cam); sc.camera = cam
    for i, (cl, f, yaw) in enumerate((('Idle', 0, 12), ('Idle', 0, 180), ('Run', 4, 40), ('Cast', dict(archer=15).get(NAME, 16), 40))):
        rig.animation_data.action = ACT[cl]; sc.frame_set(f); a = math.radians(yaw); o = Vector((sn(a)*6, -cs(a)*6, 2.4)); cam.location = o+Vector((0, 0, .98)); cam.rotation_euler = (-o).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{P}_{i}.png'; bpy.ops.render.render(write_still=True)
