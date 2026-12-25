# Attack clips and weapon-carrying arms for the other champions (runs inside anim.py; KIND names the champion).
IDQ = Quaternion()
def world(R, *chain):
    """how far a chain of bones is turned, parent first"""
    q = Quaternion()
    for n in chain: q = q @ R.get(n, IDQ)
    return q
ARM = lambda S: ('hips', 'spine', 'chest', 'arm'+S, 'fore'+S)
def level(R, S, want=IDQ):
    """turns a hand so that what it holds points where `want` says, whatever the arm does"""
    R['hand'+S] = world(R, *ARM(S)).inverted() @ want
idle0, run0, cast0 = idle, run, cast
def cloth_off(R):
    for n in ('sleeveL', 'sleeveR'): R.pop(n, None)
def carry(R, t, moving):
    """how each champion holds the weapon while standing or running"""
    w = 2*pi*t; cloth_off(R)
    if KIND == 'fire':
        if not moving: R['armR'] = rot(('Y', 8), ('X', -10-1.5*sn(w))); R['foreR'] = rot(('X', -34)); 
        level(R, 'R', rot(('X', 6 if not moving else 24)))
    if KIND == 'archer':
        if not moving: R['armL'] = rot(('Y', -4), ('X', -8+1.5*sn(w))); R['foreL'] = rot(('X', -30))
        level(R, 'L', rot(('X', 14 if not moving else 40), ('Z', 14)))
    if KIND == 'warrior':
        R['armL'] = rot(('Y', -2), ('X', -22+2*sn(w))); R['foreL'] = rot(('X', -44), ('Z', -26))
        if not moving: R['armR'] = rot(('Y', 12), ('X', 4+2*sn(w))); R['foreR'] = rot(('X', -26))
        level(R, 'R', rot(('X', -30 if not moving else 18), ('Z', 10)))
    if KIND == 'brawler':
        b = 3*sn(w*(2 if moving else 1))
        for S, s in (('L', 1), ('R', -1)):
            if not moving: R['arm'+S] = rot(('Y', s*14), ('X', -34+b)); R['fore'+S] = rot(('X', -86), ('Z', s*-26)); R['hand'+S] = rot(('X', -6))
def idle(t):
    R, h = idle0(t); carry(R, t, False); return R, h
def run(t):
    R, h = run0(t); carry(R, t, True); return R, h
def stance(R, f, g=0.):      # weight shifts forward onto the left leg by f, back by g
    b = 4; return legs(R, {'L': (b+34*f, 2*b+30*f+16*g, 0), 'R': (b-30*f, 2*b+6*f+20*g, 18*f)})
def shoot(t):       # draw, hold, loose
    R = {}; d = key(t, (0, 0), (.22, 1), (.46, 1), (.52, .92), (.80, .8), (1, 0)); q = key(t, (.10, 0), (.36, 1), (.44, 1), (.47, 0)); k = key(t, (.44, 0), (.48, 1), (.70, 0))
    R['hips'] = rot(('Z', -28*d)); R['spine'] = rot(('Z', -16*d), ('X', -3*q)); R['chest'] = rot(('Z', -18*d), ('X', 3*k)); R['head'] = rot(('Z', 58*d))
    turn = world(R, 'hips', 'spine', 'chest').inverted()       # the bow arm points straight at the enemy
    R['armL'] = (turn @ rot(('Y', -52*d), ('X', 0), ('Z', -88*d))) if d > .02 else rot(('Y', -4), ('X', -8))
    R['foreL'] = rot(('X', -30*(1-d)), ('Y', 8*d)); level(R, 'L', rot(('X', 14*(1-d)-4*k), ('Z', 14*(1-d))))
    R['armR'] = turn @ rot(('Y', 50*d), ('Z', (72-52*q)*d), ('X', 10*(1-d))); R['foreR'] = rot(('X', -14*(1-d)), ('Z', (20+96*q)*d)); R['handR'] = rot(('Y', 20*q))
    for S, s in (('L', 1), ('R', -1)): R['skirtS'+S] = rot(('Y', s*(-3*d-6*k)))
    R['skirtB'] = rot(('X', 6*d+16*k)); h = stance(R, -.35*d, .3*q); return R, (0, .04*q-.03*k, h)
def slash(t):       # wind up over the right shoulder, sweep across
    R = {}; g = key(t, (0, 0), (.26, 1), (.33, 1), (.46, 0)); f = key(t, (.33, 0), (.47, 1.1), (.56, 1), (.70, .9), (1, 0)); e = 1-max(g, min(1, f))
    R['hips'] = rot(('Z', -30*g+30*f), ('X', 5*f)); R['spine'] = rot(('Z', -20*g+22*f), ('X', -6*g+10*f)); R['chest'] = rot(('Z', -22*g+26*f), ('X', -4*g+6*f)); R['head'] = rot(('Z', 60*g-64*f), ('X', -10*f))
    turn = world(R, 'hips', 'spine', 'chest').inverted()
    R['armR'] = rot(('Y', 12*e+72*g+58*f), ('X', 4*e-20*g), ('Z', -40*g+118*f)); R['foreR'] = rot(('X', -26*e-50*g-8*f), ('Z', 14*f))
    level(R, 'R', rot(('X', -30*e+44*g-6*f), ('Z', 10*e-150*g+112*f)))
    R['armL'] = rot(('Y', -2-16*f), ('X', -22+10*g+22*f)); R['foreL'] = rot(('X', -44), ('Z', -26))
    l = key(t, (.36, 0), (.50, 1), (.64, -.3), (1, 0))
    for S, s in (('L', 1), ('R', -1)): R['skirtS'+S] = rot(('Y', s*(-4*g-10*l)), ('X', 8*l)); R['skirtF'+S] = rot(('X', -4*g+8*l))
    R['skirtB'] = rot(('X', 4*g+30*l)); h = stance(R, f, g); return R, (0, .06*g-.24*f, h), {'handR': 1+.10*f}
def punch(t):       # quick left, heavy right
    R = {}; a = key(t, (0, 0), (.10, .2), (.20, 1), (.26, 1), (.38, 0)); g = key(t, (.16, 0), (.34, 1), (.40, 1), (.50, 0)); f = key(t, (.40, 0), (.50, 1.1), (.60, 1), (.72, .85), (1, 0))
    R['hips'] = rot(('Z', -20*a-26*g+38*f), ('X', 4*a+8*f)); R['spine'] = rot(('Z', -12*a-14*g+22*f), ('X', 4*a+8*f)); R['chest'] = rot(('Z', -14*a-12*g+24*f)); R['head'] = rot(('Z', 40*a+46*g-74*f), ('X', -8*f-4*a))
    turn = world(R, 'hips', 'spine', 'chest').inverted()
    def arm(S, s, k, back):     # k: reach out, back: cocked behind
        guard = rot(('Y', s*14), ('X', -34)); out = turn @ rot(('Y', s*-52), ('Z', s*-84)); R['arm'+S] = guard.slerp(out, min(1, k)) if k > 0 else guard @ rot(('X', 46*back))
        R['fore'+S] = rot(('X', -86*(1-min(1, k))-10*back), ('Z', s*-26*(1-min(1, k)))); R['hand'+S] = rot(('X', -6))
    arm('L', 1, a, f*.5); arm('R', -1, f, g); l = key(t, (.42, 0), (.54, 1), (.68, -.3), (1, 0))
    for S, s in (('L', 1), ('R', -1)): R['skirtS'+S] = rot(('Y', s*-7*l)); R['skirtF'+S] = rot(('X', 6*l))
    R['skirtB'] = rot(('X', 24*l)); h = stance(R, max(.35*a, f), g*.6); return R, (0, -.05*a+.04*g-.26*f, h), {'handL': 1+.22*a, 'handR': 1+.12*g+.42*f}
def staffcast(t):   # the mage's throw, with the staff swung forward
    q = cast0(t); R = q[0]; cloth_off(R); g = key(t, (0, 0), (.30, 1), (.36, 1), (.46, 0)); f = key(t, (.36, 0), (.45, 1.12), (.52, 1), (.68, .94), (1, 0)); level(R, 'R', rot(('X', 6+6*g*0-34*g+48*f), ('Z', -20*g))); return (R, *q[1:])
cast = dict(fire=staffcast, archer=shoot, warrior=slash, brawler=punch)[KIND]
