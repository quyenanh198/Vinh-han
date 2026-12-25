# three looping/one-shot actions (runs inside mage.py). Angles in degrees about armature axes:
# X+ tips a hanging limb backward / leans the torso forward, Y turns sideways, Z yaws. Character faces -Y.
REST = {n: rig.data.bones[n].matrix_local.to_quaternion() for n in B}
sc.render.fps = 30; sn, cs = math.sin, math.cos
def rot(*steps):
    q = Quaternion()
    for ax, d in steps: q = Quaternion({'X': (1, 0, 0), 'Y': (0, 1, 0), 'Z': (0, 0, 1)}[ax], math.radians(d)) @ q
    return q
def action(name, frames, pose):
    act = bpy.data.actions.new(name); rig.animation_data_create(); rig.animation_data.action = act; act.use_fake_user = True
    prev = {}
    for f in range(frames+1):
        rots, hip, *sc_ = pose(f/frames); grow = sc_[0] if sc_ else {}
        for n in B:
            pb = rig.pose.bones[n]; pb.rotation_mode = 'QUATERNION'; q = REST[n].inverted() @ rots.get(n, Quaternion()) @ REST[n]
            if n in prev and prev[n].dot(q) < 0: q.negate()
            prev[n] = q.copy(); pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f)
            if frames == 36: pb.scale = (grow.get(n, 1),)*3; pb.keyframe_insert('scale', frame=f)
            else: pb.scale = (1, 1, 1)
        hb = rig.pose.bones['hips']; hb.location = REST['hips'].inverted() @ Vector(hip); hb.keyframe_insert('location', frame=f)
        sc.frame_set(f); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh()   # never let a boot sink into the floor
        co = np.empty(len(m.vertices)*3, np.float32); m.vertices.foreach_get('co', co); low = float(co[2::3].min()); e.to_mesh_clear()
        if low < 0: hb.location = REST['hips'].inverted() @ (Vector(hip)+Vector((0, 0, -low))); hb.keyframe_insert('location', frame=f)
    return act
def legs(R, a, foot=None):
    """a: {side: (thigh forward deg, knee bend deg, foot pitch deg)}; returns hip height that keeps the lower foot on the floor"""
    drop = []
    for S, (t, b, p) in a.items():
        R['thigh'+S] = rot(('X', -t)); R['shin'+S] = rot(('X', b)); R['foot'+S] = rot(('X', t-b+p))
        drop.append(.23*cs(math.radians(t))+.24*cs(math.radians(t-b))+.10*abs(sn(math.radians(p))))
    return max(drop)-.47
def idle(t):
    w = 2*pi*t; br = sn(w); R = {}
    R['spine'] = rot(('X', 1.2*br)); R['chest'] = rot(('X', 1.5*br), ('Z', 1.5*sn(w))); R['head'] = rot(('X', -2.2*sn(w-.5)), ('Y', 2.0*sn(w-.9)))
    for S, s in (('L', 1), ('R', -1)):
        R['arm'+S] = rot(('Y', s*(-4-3.5*br))); R['fore'+S] = rot(('X', -14-4*sn(w-.6)), ('Y', s*-3)); R['hand'+S] = rot(('X', -8-6*sn(w-1.1)))
        R['sleeve'+S] = rot(('X', 5*sn(w-1.3)+8), ('Y', s*3*sn(w-1))); R['skirtS'+S] = rot(('Y', s*(-1.5-1.5*sn(w-.8)))); R['skirtF'+S] = rot(('X', -1.5*sn(w-1)))
    R['skirtB'] = rot(('X', 2*sn(w-1)+1))
    b = 3+2.2*br; h = legs(R, {'L': (b, 2*b, 0), 'R': (b, 2*b, 0)}); return R, (0, 0, h)
def run(t):
    w = 2*pi*t; R = {}; L = {}
    for S, ph in (('L', 0), ('R', pi)):
        a = w+ph; L[S] = (8+44*sn(a), 14+62*max(0, cs(a+.25))**1.3+6*max(0, -cs(a)), -16*max(0, sn(a-.2))+34*max(0, -sn(a-.35))**2)
    h = legs(R, L); tw = sn(w)
    R['hips'] = rot(('Z', -7*tw), ('X', 7), ('Y', 2*tw)); R['spine'] = rot(('X', 6), ('Z', 6*tw)); R['chest'] = rot(('X', 5), ('Z', 9*tw))
    R['head'] = rot(('X', -13+2.5*cs(2*w+.6)), ('Z', -7*tw), ('Y', 2.5*sn(w-.6)))
    for S, s, ph in (('L', 1, pi), ('R', -1, 0)):
        a = w+ph; R['arm'+S] = rot(('Y', s*10), ('X', 14-30*sn(a))); R['fore'+S] = rot(('X', -32-14*sn(a-.3))); R['hand'+S] = rot(('X', 8*sn(a-.9)))
        R['sleeve'+S] = rot(('X', 34-14*sn(a-1.0)), ('Y', s*4*cs(2*w)))
        th = L[S][0]; R['skirtF'+S] = rot(('X', -max(2, .80*th+4)+4*sn(2*w-.6))); R['skirtS'+S] = rot(('X', 11+7*sn(a-.4)), ('Y', s*(-5-4*sn(2*w-.8))))
    R['skirtB'] = rot(('X', 22+7*sn(2*w-.8)))
    return R, (0, -.02, h+.040*abs(cs(w+.15)))
def key(t, *ks):       # eased keyframes (time, value)
    for (a, x), (b, y) in zip(ks, ks[1:]):
        if t <= b: return x+(y-x)*float(smooth(t, a, b))
    return ks[-1][1]
def cast(t):
    # gather (0-.35), throw (.35-.48), hold, settle back to idle's first pose
    R = {}; g = key(t, (0, 0), (.30, 1), (.36, 1), (.46, 0)); f = key(t, (.36, 0), (.45, 1.12), (.52, 1), (.68, .94), (1, 0)); r0 = key(t, (0, 1), (.2, 0), (.75, 0), (1, 1))
    sh = sn(t*90)*.8*g
    base, _ = idle(0)
    R['hips'] = rot(('Z', 14*g-12*f), ('X', -3*g+6*f)); R['spine'] = rot(('X', -7*g+9*f), ('Z', 10*g-10*f)); R['chest'] = rot(('X', -8*g+4*f), ('Z', 12*g-14*f))
    R['head'] = rot(('X', 7*g-12*f), ('Z', -26*g+28*f))
    # right arm: drawn back and up, then thrown forward; left arm opens for balance
    R['armR'] = rot(('Y', 58*g+60*f), ('X', 24*g), ('Z', -22*g+78*f)); R['foreR'] = rot(('Y', 52*g), ('Z', 10*f), ('X', -14*r0+sh)); R['handR'] = rot(('X', -8*r0-34*f), ('Y', 30*g))
    R['armL'] = rot(('Y', -4*r0-46*g-16*f), ('X', 26*f), ('Z', -20*g)); R['foreL'] = rot(('X', -14*r0-20*g+6*f), ('Y', -34*g-3*r0)); R['handL'] = rot(('X', -8*r0), ('Y', -24*g))
    late = lambda d: key(t, (.34+d, 0), (.48+d, 1), (.62+d, -.35), (.80+d*.5, .12), (1, 0))
    for S, s in (('L', 1), ('R', -1)):
        R['sleeve'+S] = rot(('X', 8*r0+34*late(.03)), ('Y', s*(22*g+10*f)-0*r0)) if S == 'R' else rot(('X', 8*r0+16*late(.03)), ('Y', 26*g))
        R['skirtS'+S] = rot(('Y', s*(-1.5*r0-9*g*.6-9*late(.02))), ('X', 12*late(.04))); R['skirtF'+S] = rot(('X', -6*g+12*late(.03)-5*f))
    R['skirtB'] = rot(('X', r0+26*late(.04)+5*g))
    st = f; b = 3+0*r0; h = legs(R, {'L': (b+6*g+34*st, 2*b+20*g+30*st, 0), 'R': (b+4*g-30*st, 2*b+18*g+6*st, 18*st)})
    return R, (0, .05*g-.17*f, h), {'armR': 1+.10*g+.20*f, 'foreR': 1+.05*g+.10*f}
exec(open(HERE+'/attacks.py').read()) if 'KIND' in globals() else None      # the other champions swing, shoot and punch
ACT = {n: action(n, fr, fn) for n, fr, fn in (('Idle', 90, idle), ('Run', 20, run), ('Cast', 36, cast))}
if 'anim' in ARGS:
    ONLY = [a[5:] for a in ARGS if a.startswith('only=')]
