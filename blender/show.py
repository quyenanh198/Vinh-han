"""Contact sheet of packed models (mobs.json, props.json) with Cycles:
python blender/show.py game/mobs.json digger,queen out/x.png [clip:t,clip:t ...]"""
import bpy, sys, json, base64, math, numpy as np
from mathutils import Vector
f, names, out, *shots = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
D = json.load(open(f)); raw = lambda s, t: np.frombuffer(base64.b64decode(s), t); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
shots = shots[0].split(',') if shots else ['', '@35', '@180']; names = names.split(','); step = max(D[n]['s'] for n in names)*1.45
mt = bpy.data.materials.new('m'); mt.use_nodes = True; nt = mt.node_tree; B = nt.nodes['Principled BSDF']; B.inputs['Roughness'].default_value = .7
at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'c'; nt.links.new(at.outputs[0], B.inputs['Base Color']); gl = nt.nodes.new('ShaderNodeVertexColor'); gl.layer_name = 'g'; nt.links.new(gl.outputs[0], B.inputs['Emission Color']); B.inputs['Emission Strength'].default_value = 1.6
for r, n in enumerate(names):
    m = D[n]; P = raw(m['p'], np.int16).reshape(-1, 3)/32767*m['s']; N = raw(m['nr'], np.int8).reshape(-1, 3)/127.; C = (raw(m['c'], np.uint8).reshape(-1, 4)/255.); I = raw(m['i'], np.uint16).reshape(-1, 3)
    for c, sh in enumerate(shots):
        Q, NN, yaw = P, N, 20
        if '@' in sh: sh, y = sh.split('@'); yaw = float(y)
        if ':' in sh:
            cl, t = sh.split(':'); r0, k, loop = m['clips'][cl]; A = raw(m['a'], np.float32).reshape(m['rows'], m['bones'], 3, 4)[int(r0+float(t)*(k-(0 if loop else 1)))]; b = raw(m['b'], np.uint8).reshape(-1, 4 if len(raw(m['b'], np.uint8)) == 4*len(P) else 3); w = b[:, 2:3]/255.; h = np.c_[P, np.ones(len(P))]
            M = A[b[:, 0]]*w[:, :, None]+A[b[:, 1]]*(1-w)[:, :, None]; Q = np.einsum('nij,nj->ni', M, h); NN = np.einsum('nij,nj->ni', M[:, :, :3], N)
        a = math.radians(yaw); R = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); Q = Q@R.T; NN = NN@R.T; z = lambda q: np.c_[q[:, 0], -q[:, 2], q[:, 1]]
        me = bpy.data.meshes.new(n); me.from_pydata((z(Q)+[c*step, 0, -r*step*1.0]).tolist(), [], I.tolist()); me.update(); me.materials.append(mt)
        me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.normals_split_custom_set_from_vertices((z(NN)/np.maximum(1e-6, np.linalg.norm(NN, axis=1))[:, None]).tolist())
        for nm, col in (('c', np.c_[C[:, :3]**2*(1-.85*C[:, 3:]), np.ones(len(C))]), ('g', np.c_[C[:, :3]**2*C[:, 3:], np.ones(len(C))])): v = me.color_attributes.new(nm, 'FLOAT_COLOR', 'POINT'); v.data.foreach_set('color', col.astype(np.float32).ravel())
        sc.collection.objects.link(bpy.data.objects.new(n, me))
W, H = len(shots)*step, len(names)*step*1.0; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(W, H); sc.collection.objects.link(cam); sc.camera = cam
ctr = Vector((W/2-step/2, 0, step*.36-(len(names)-1)*step*.5)); cam.location = ctr+Vector((0, -20, 6)); cam.rotation_euler = (ctr-cam.location).to_track_quat('-Z', 'Y').to_euler()
for e, l, c in ((3.2, (-3, -5, 6), (1, .95, .87)), (1.4, (5, 2, 4), (.6, .75, 1))): s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); s.data.energy = e; s.data.color = c; s.data.angle = .1; s.rotation_euler = (-Vector(l)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(s)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .5, .62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Standard'; q = 1500/max(W, H); sc.render.resolution_x = int(W*q); sc.render.resolution_y = int(H*q); sc.render.filepath = out; bpy.ops.render.render(write_still=True)
