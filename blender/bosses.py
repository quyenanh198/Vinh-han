# The three bosses after art/A-06 (runs inside mobs.py). Bodies are Soft shapes, cloth is built from tapering ribbons.
from sdf import Soft
def mixc(a, b, t): t = float(np.clip(t, 0, 1)); return tuple(x+(y-x)*t for x, y in zip(a, b))
FIRE = (1., .36, .05)
MT |= dict(dig=((.31, .29, .32), 0, .45), dig2=((.20, .19, .22), 0, .30), dighorn=(lambda p: mixc((.17, .15, .17), (.36, .32, .32), (p[2]-.95)*4), 0, .2), lava=(FIRE, 1), moss=((.22, .33, .05), 0, .6), haft=((.27, .19, .14), 0, .3),
    ivory=((.90, .83, .66), 0, .18), plate=((.42, .37, .38), 0, .25), kgold=((1., .66, .14), 0, .2), violet=(lambda p: mixc((.34, .13, .46), (.22, .07, .33), (p[2]-.1)*1.3), 0, .25), kblade=((.46, .34, .66), 0, .15), kedge=((.80, .80, .88), 0, .1), vglow=((.62, .16, 1.), 1), void=((.03, .02, .05), 0),
    qrobe=(lambda p: mixc((.60, .82, 1.), (.17, .22, .48), (p[2]-.02)*1.9), 0, .18), qrobe2=(lambda p: mixc((.42, .62, .92), (.12, .16, .38), (p[2]-.05)*1.9), 0, .18), qhair=(lambda p: mixc((.62, .84, 1.), (.94, .96, 1.), (p[2]-.75)*2.2), 0, .10), qmetal=((.52, .66, .90), 0, .2), qice=((.62, .92, 1.), .45, .1), qeye=((.25, .95, 1.), 1), qskin=((.10, .12, .24), 0, .1))
def ribbon(k, pts, wd, mat, w, side=None, n=12, m=5, belly=.25, thick=.010, curl=0.):
    """a strip of cloth along pts; wd is its width along the way, belly bends it across so that it never looks like paper"""
    P = spline(pts, n) if len(pts) > 2 else np.array([lerp(np.array(pts[0], float), np.array(pts[1], float), t) for t in np.linspace(0, 1, n)]); T = unit(np.gradient(P, axis=0)); t = np.linspace(0, 1, n); wd = np.interp(t, np.linspace(0, 1, len(wd)), wd)
    G = np.zeros((n, m, 3)); s0 = np.array(side if side is not None else (1, 0, 0), float)
    for i in range(n):
        s_ = unit(s0-T[i]*(s0@T[i])); o = np.cross(T[i], s_); a = curl*t[i]; s1, o1 = s_*math.cos(a)+o*math.sin(a), o*math.cos(a)-s_*math.sin(a)
        for q in range(m): u = q/(m-1)*2-1; G[i, q] = P[i]+s1*wd[i]*u+o1*wd[i]*belly*(1-u*u)
    k.grid(G, mat, w, thick=thick, center=P.mean(0)-np.cross(T[n//2], s0)*.4)
def stitch(k, S, pts, r, mat, w, n=10, off=.0, soft=.03):
    """a line laid on a Soft body, carrying the body's own bone weights"""
    P = spline(pts, n)
    for _ in range(6): P = P-S.d(P)[:, None]*S.grad(P)*.9
    P = P+S.grad(P)*off; W = S.weights(P, soft) if w is None else None
    k.tube(P, r, mat, (lambda p, ij: W[ij[0]]) if w is None else w, 5)
def crystalf(k, c, d, h, r, mat, w, n=6):
    """faceted spike from c along d"""
    d = unit(np.array(d, float)); a = unit(np.cross(d, (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0))); b = np.cross(d, a); c = np.array(c, float); R = [[c+d*h*z+(a*math.cos(t)+b*math.sin(t))*r*q for t in np.arange(n)*2*pi/n] for z, q in ((0, .7), (.28, 1), (.62, .62))]; tip = c+d*h; F = []
    for l in range(2):
        for i in range(n): j = (i+1) % n; F.append([R[l][i], R[l][j], R[l+1][j], R[l+1][i]])
    for i in range(n): F.append([R[2][i], R[2][(i+1) % n], tip])
    P = [p for f in F for p in f]; at = np.r_[0, np.cumsum([len(f) for f in F])]; k.add(np.array(P), [tuple(range(x, y)) for x, y in zip(at, at[1:])], [(0, 0)]*len(P), mat, w)

def digger():
    k = Kit(); j = J(1.0, 1.9, .40, .22); j['chest'] = V(0, 0, .52); j['head'] = V(0, -.20, .84); j['armL'] = V(.42, -.04, .86); j['armR'] = V(-.42, -.04, .86); j['foreL'] = V(.58, -.10, .50); j['foreR'] = V(-.58, -.10, .50)
    rough = lambda a, s: (lambda P: np.array([a*n3(p, 5., s) for p in P]))
    B_ = Soft(.09); B_.ell((0, .01, .44), (.27, .23, .16), 'hips').ell((0, .03, .66), (.35, .29, .24), 'chest').ell((0, .09, .88), (.42, .27, .23), 'chest').ell((0, .16, 1.02), (.27, .18, .13), 'chest')
    for S, s in SD:
        a, e = j['arm'+S], j['fore'+S]; h = e+V(s*.02, -.12, -.25); j['h'+S] = h
        B_.cap(a, e, .145, .105, 'arm'+S).cap(e, h+V(0, 0, .03), .115, .125, 'fore'+S, k=.03); l, n = j['leg'+S], j['shin'+S]; B_.cap(l, n+V(s*.02, -.03, 0), .155, .125, 'leg'+S, k=.05).cap(n+V(s*.02, -.03, 0), V(n[0]+s*.03, -.01, .08), .125, .115, 'shin'+S, k=.03)
    B_.fx = rough(.075, 3); B_.mesh(k, 'dig', .034, 1150, .05, flat=True)
    Q = Soft(.012)      # boulders on top: shoulders, forearms, fists, knees, boots, spine
    for S, s in SD:
        a, e, h = j['arm'+S], j['fore'+S], j['h'+S]; Q.box(a+V(s*.07, .02, .07), (.20, .19, .145), 'arm'+S, rot(('Y', s*28), ('Z', s*12)), .05, taper=.72).box(a+V(s*.15, .0, -.09), (.115, .14, .10), 'arm'+S, rot(('Y', s*16)), .04)
        Q.box(lerp(e, h, .40)+V(s*.015, -.01, 0), (.135, .14, .115), 'fore'+S, rot(('X', 22), ('Y', -s*6)), .035, taper=1.14).box(h+V(0, -.03, -.045), (.115, .125, .095), 'fore'+S, rot(('X', 14)), .035)
        n = j['shin'+S]; Q.box(V(n[0]+s*.025, -.10, n[2]+.02), (.095, .06, .085), 'shin'+S, None, .03).box(V(n[0]+s*.035, -.07, .055), (.125, .185, .065), 'shin'+S, None, .03, taper=.8)
    for i, (y, z, r) in enumerate(((.33, .70, .10), (.36, .86, .12), (.30, 1.02, .13), (.17, 1.12, .12))): Q.box((.03*(-1)**i, y, z), (r*1.3, r*.8, r), 'chest', rot(('X', -25+25*i), ('Z', 9*(-1)**i)), .03, taper=.6)
    Q.box((0, -.25, .72), (.20, .06, .13), 'chest', rot(('X', -8)), .03, taper=1.3); Q.fx = rough(.065, 9); Q.mesh(k, 'dig', .030, 1650, .012, flat=True)
    c = j['head']+V(0, -.10, .08); H = Soft(.02); H.box(c+V(0, .03, .03), (.135, .14, .135), 'head', rot(('X', 12)), .04, taper=.85).box(c+V(0, -.105, .068), (.125, .045, .032), 'head', rot(('X', 18)), .015).box(c+V(0, -.12, -.005), (.034, .035, .055), 'head', None, .012, taper=.6).box(c+V(0, -.05, -.10), (.105, .10, .05), 'head', None, .025)
    for x, z, l in ((0, -.19, .085), (.062, -.165, .07), (-.062, -.165, .07), (.11, -.12, .055), (-.11, -.12, .055)): H.box(c+V(x, -.105+abs(x)*.5, z), (.036, .032, l), 'head', rot(('X', -8)), .010, taper=1.9)
    H.fx = rough(.022, 5); H.mesh(k, 'dig', .017, 620, .02, flat=True)
    for s in (-1, 1):
        k.ball(c+V(s*.058, -.140, .030), (.040, .022, .021), 'lava', 'head', 10, 6, R=rot(('Y', s*16)))
        Soft().path([c+V(s*.09, .02, .10), c+V(s*.24, .03, .10), c+V(s*.35, -.03, .20), c+V(s*.36, -.10, .34), c+V(s*.29, -.13, .45)], [.070, .072, .056, .034, .004], 'head', 14).mesh(k, 'dighorn', .017, 330)
        for t in (.12, .17): k.tube([c+V(s*t, .02, .10)+V(0, math.cos(a)*.074, math.sin(a)*.074) for a in np.linspace(0, 2*pi, 11)[:-1]], .012, 'dig2', 'head', 5, closed=True)
    A_ = Soft(.01); A_.p = B_.p+Q.p; A_.fx = None     # cracks follow the outermost rock
    for pts, r in ((((-.26, -.35, .70), (-.10, -.35, .60), (.0, -.35, .56), (.12, -.35, .50), (.18, -.35, .40)), .015), (((.26, -.35, .72), (.09, -.35, .62), (0, -.35, .56), (-.09, -.35, .47), (-.17, -.3, .38)), .015), (((0, -.35, .56), (.02, -.35, .46), (-.01, -.3, .36)), .012)): stitch(k, A_, pts, np.r_[.003, r*1.3, r*1.9, r*1.3, .004] if len(pts) == 5 else [.022, .015, .002], 'lava', 'chest', len(pts), .006)
    for S, s in SD:
        a, e, h = j['arm'+S], j['fore'+S], j['h'+S]; f = lerp(e, h, .4); stitch(k, A_, [f+V(s*-.05, -.3, .10), f+V(s*.02, -.3, .02), f+V(s*-.01, -.3, -.04), f+V(s*.07, -.3, -.10)], [.004, .018, .018, .003], 'lava', 'fore'+S, 4, .006); stitch(k, A_, [f+V(s*.02, -.3, .02), f+V(s*.10, -.24, .05)], [.012, .003], 'lava', 'fore'+S, 2, .006)
        stitch(k, A_, [a+V(s*.02, -.32, .14), a+V(s*.09, -.32, .06), a+V(s*.06, -.32, -.02), a+V(s*.13, -.3, -.10)], [.004, .018, .018, .003], 'lava', 'arm'+S, 4, .006); n = j['shin'+S]; stitch(k, A_, [V(n[0]-s*.04, -.4, .15), V(n[0]+s*.03, -.4, .09), V(n[0]+s*.02, -.4, .03)], [.002, .010, .002], 'lava', 'shin'+S, 3, .005)
    M_ = Soft(.05).ell(j['armL']+V(.02, .06, .20), (.17, .15, .055), 'armL').ell((.06, .20, 1.17), (.20, .13, .05), 'chest').ell((-.12, .30, 1.05), (.12, .08, .06), 'chest'); M_.fx = rough(.05, 21); M_.mesh(k, 'moss', .026, 260, .03, flat=True)
    h = j['hR']+V(0, -.04, -.04); d = unit(V(.10, -1, .16)); k.tube([h-d*.24, h+d*.2, h+d*.44], [.040, .044, .055], 'haft', 'foreR', 8); [k.tube([h+d*t+(V(0, 0, 1)*math.sin(a)+V(1, .1, 0)*math.cos(a))*.055 for a in np.linspace(0, 2*pi, 11)[:-1]], .014, 'dig2', 'foreR', 5, closed=True) for t in (-.20, .30)]
    C_ = Soft(.02); R = rot(('X', 100), ('Z', 6)); C_.box(h+d*.66, (.165, .165, .24), 'foreR', R, .06, taper=1.18)
    for i in range(7): a = i*2*pi/7; q = V(math.cos(a), 0, math.sin(a)); C_.box(h+d*(.60+.13*(i % 2))+q*.155, (.055, .055, .055), 'foreR', rot(('Y', -math.degrees(a)), ('X', 40)), .015)
    C_.fx = rough(.04, 31); C_.mesh(k, 'dig', .026, 520, flat=True)
    for i in range(4): a = i*pi/2+.4; q = V(math.cos(a), 0, math.sin(a)); u = V(-math.sin(a), 0, math.cos(a)); g = h+d*.66+q*.4; stitch(k, C_, [g-d*.20-u*.05, g-d*.05+u*.02, g+d*.04-u*.03, g+d*.20+u*.05], [.004, .022, .022, .004], 'lava', 'foreR', 4, .006); stitch(k, C_, [g-d*.05+u*.02, g-d*.02+u*.13], [.012, .003], 'lava', 'foreR', 2, .006)
    return k, j

def ivory_bones(k, j, r, fr=.024):
    """a skeleton whose bones have real joints: one Soft shape"""
    c = j['chest']; S_ = Soft(.022); S_.path([j['hips'], c+V(0, .06, .05), c+V(0, .07, .20), j['head']+V(0, .01, .02)], [.036, .030, .030, .030], 'chest', 8).ell(j['hips']+V(0, .0, .02), (.13, .085, .05), 'hips').cap(j['hips']+V(-.08, 0, .05), j['hips']+V(.08, 0, .05), .045, .045, 'hips')
    for i in range(5):
        z = .05+.052*i; q = r*(.72+.30*math.sin((i+1.2)/5*pi*.8))
        for s in (-1, 1): S_.path([c+V(0, .07, z+.03), c+V(s*q*.8, .06, z+.03), c+V(s*q, -.01, z+.01), c+V(s*q*.75, -.10, z-.02), c+V(s*.02, -.125, z-.03)], [.016, .019, .019, .017, .012], 'chest', 9, k=.010)
    S_.cap(c+V(0, -.125, .02), c+V(0, -.13, .27), .017, .027, 'chest')
    for S, s in SD:
        a, e, l, n = j['arm'+S], j['fore'+S], j['leg'+S], j['shin'+S]; h = e+V(s*.03, -.05, -.21); j['h'+S] = h; f = V(n[0]+s*.01, .01, .075); S_.cap(c+V(0, -.09, .28), a, .020, .024, 'chest')
        for p, q, w, w2 in ((a, e, 'arm'+S, 'fore'+S), (l, n, 'leg'+S, 'shin'+S)): S_.cap(p, q, fr*.85, fr*.80, w).ell(p, fr*1.7, w).ell(q, (fr*1.75, fr*1.55, fr*1.5), {w: .5, w2: .5})
        for o in (-.016, .016): S_.cap(e+V(o, 0, 0), h+V(o, 0, .03), fr*.60, fr*.55, 'fore'+S, k=.008)
        S_.cap(n, f, fr*.85, fr*.75, 'shin'+S); S_.ell(f, fr*1.5, 'shin'+S)
        for i in (-1, 0, 1): S_.path([f+V(i*.012, -.01, -.02), f+V(i*.045, -.09, -.025), f+V(i*.065, -.17, -.055)], [.024, .021, .008], 'shin'+S, 6, k=.012)
        S_.box(h, (.030, .032, .034), 'fore'+S, None, .014)
        for i in range(4): x = (i-1.5)*.021; S_.path([h+V(x, -.02, -.02), h+V(x*1.2, -.055, -.045), h+V(x*1.1, -.035, -.085)] if S == 'R' else [h+V(x, -.01, -.02), h+V(x*1.9, -.045, -.065), h+V(x*2.3, -.085, -.10)], [.014, .013, .008], 'fore'+S, 6, k=.006)
    return S_
def king():
    k = Kit(); j = J(1.08, 1.35, .47, .22); j['head'] = j['head']+V(0, -.05, -.01); ivory_bones(k, j, .20, .030).mesh(k, 'ivory', .0125, 2300, .018); c = j['head']+V(0, -.01, .19); r = .200
    H = Soft(.05).ell(c+V(0, .015, .03), (r*1.0, r*1.02, r*.92), 'head').box(c+V(0, -.10, -.10), (.105, .075, .07), 'head', None, .035).cap(c+V(-.12, -.10, -.045), c+V(.12, -.10, -.045), .042, .042, 'head').cap(c+V(-.09, -.165, .055), c+V(.09, -.165, .055), .026, .026, 'head', k=.03)
    for s in (-1, 1): H.cut(lambda P, s=s: Soft().ell(c+V(s*.074, -.20, .000), (.052, .075, .046), R=rot(('Y', s*14))).d(P))
    H.cut(lambda P: Soft().cap(c+V(0, -.21, -.045), c+V(0, -.21, -.082), .010, .024).d(P)); H.mesh(k, 'ivory', .013, 850)
    k.ball(c+V(0, -.075, .0), (.135, .07, .06), 'void', 'head', 12, 7); Soft(.02).path([c+V(-.12, -.05, -.10), c+V(-.095, -.13, -.19), c+V(0, -.17, -.205), c+V(.095, -.13, -.19), c+V(.12, -.05, -.10)], .030, 'head', 12).mesh(k, 'ivory', .013, 240)
    for i in range(6):
        x = (i-2.5)*.032; y = -.178+abs(x)*.35
        for z0, z1 in ((-.135, -.168), (-.196, -.168)): k.tube([c+V(x, y, z0), c+V(x, y-.004, z1)], [.015, .010], 'ivory', 'head', 5)
    for s in (-1, 1): k.ball(c+V(s*.072, -.150, .000), (.027, .018, .024), 'vglow', 'head', 10, 6)
    for z, q in ((.105, .021), (.175, .012)): k.tube([c+V(math.cos(a)*.204, .012+math.sin(a)*.210, z) for a in np.linspace(0, 2*pi, 21)[:-1]], q, 'kgold', 'head', 4, closed=True)
    th = np.linspace(0, 2*pi, 25); k.grid(np.array([[c+V(math.cos(a)*q, .012+math.sin(a)*q*1.03, z) for q, z in ((.200, .10), (.204, .18))] for a in th]), 'kgold', 'head', cu=True, center=c+V(0, 0, .1), thick=.012)
    for i in range(8): a = -pi/2+i*pi/4; q = V(math.cos(a), math.sin(a), 0); L = .185 if i % 2 == 0 else .125; Soft().path([c+q*.205+V(0, .012, .165), c+q*.222+V(0, .012, .165+L*.5), c+q*.232+V(0, .012, .165+L)], [.034, .024, .002], 'head', 6, flat=(q, .45)).mesh(k, 'kgold', .012, 70); k.ball(c+q*.214+V(0, .012, .14), (.020, .020, .024), 'vglow' if i % 2 == 0 else 'violet', 'head', 8, 5)
    for S, s in SD:      # layered shoulder plates, bracers, greaves
        a, e, n = j['arm'+S], j['fore'+S], j['shin'+S]
        for q, (dx, dz, w_) in enumerate(((.02, .045, .165), (.055, -.015, .135), (.075, -.07, .105))):
            C2 = a+V(s*dx, .0, dz); th2 = np.linspace(-.15*pi, 1.15*pi, 10); G = np.array([[C2+V(s*w_*1.05*math.sin(f)*1., -w_*1.02*math.cos(t)*(math.sin(f)*.35+.65), w_*.72*math.sin(t)*math.cos(f*.75)+.012) for f in np.linspace(-.5, 1.25, 5)] for t in th2]); k.grid(G, 'plate', 'arm'+S, center=C2-V(0, 0, .08), thick=.014); k.tube(G[:, -1], .011, 'kgold', 'arm'+S, 4)
        for t in (-.6, 0, .6): Soft().path([a+V(s*.10, t*.10, .12), a+V(s*.17, t*.17, .20), a+V(s*.21, t*.21, .30-.05*abs(t))], [.034, .023, .002], 'arm'+S, 6).mesh(k, 'ivory', .014, 60)
        Soft(.01).cap(e+V(0, -.012, -.035), e+V(s*.02, -.035, -.155), .062, .052, 'fore'+S).mesh(k, 'plate', .018, 160); Soft(.01).cap(V(n[0], .0, .235), V(n[0]+s*.008, .0, .10), .062, .054, 'shin'+S).ell(n+V(0, -.03, .02), (.055, .05, .06), 'shin'+S).mesh(k, 'plate', .018, 230)
        for z in (-.035, -.150): k.tube([e+V(s*.012+math.cos(q)*.062, -.02+z*.12+math.sin(q)*.062, z) for q in np.linspace(0, 2*pi, 11)[:-1]], .010, 'kgold', 'fore'+S, 4, closed=True)
        k.tube([V(n[0]+math.cos(q)*.062, math.sin(q)*.062, .115) for q in np.linspace(0, 2*pi, 11)[:-1]], .010, 'kgold', 'shin'+S, 4, closed=True)
    hp = j['hips']; k.lathe([(hp[2]-.02, .165, .130), (hp[2]+.03, .172, .135), (hp[2]+.085, .160, .125)], 'plate', 'hips', nu=22, pts=5, thick=.014); [k.tube([V(math.cos(a)*.172, math.sin(a)*.135, hp[2]+z) for a in np.linspace(0, 2*pi, 17)[:-1]], .012, 'kgold', 'hips', 4, closed=True) for z in (-.02, .085)]; k.ball(hp+V(0, -.135, .03), (.050, .024, .056), 'kgold', 'hips', 10, 6); k.ball(hp+V(0, -.156, .03), (.025, .014, .030), 'vglow', 'hips', 8, 5)
    ribbon(k, [hp+V(0, -.142, .0), hp+V(0, -.175, -.14), hp+V(0, -.165, -.33)], [.070, .078, .080, .004], 'violet', 'hips', n=7, m=4); [k.tube(spline([hp+V(s*.070, -.142, .0), hp+V(s*.079, -.176, -.14), hp+V(s*.078, -.166, -.255), hp+V(0, -.165, -.335)], 9), .008, 'kgold', 'hips', 4) for s in (-1, 1)]
    for a, L in ((.35, .26), (.85, .30), (2.3, .30), (2.8, .26), (3.6, .24), (4.3, .28), (5.1, .28), (5.8, .24)): q = V(math.cos(a+pi), math.sin(a+pi), 0); ribbon(k, [hp+V(q[0]*.165, q[1]*.13, 0), hp+V(q[0]*.215, q[1]*.18, -L*.5), hp+V(q[0]*.235, q[1]*.20, -L)], [.055, .056, .040, .003], 'plate' if L < .28 else 'violet', 'hips', side=(-q[1], q[0], 0), n=6, m=3)
    # fur collar and the torn cape: five overlapping panels, each ending in two points
    ch = j['chest']; 
    for i in range(13): a = -.18*pi+i*1.36*pi/12; q = V(math.cos(a), math.sin(a), 0); p = ch+V(q[0]*.17, .02+q[1]*.13, .32); Soft().path([p, p+q*.05+V(0, 0, .055), p+q*.115+V(0, 0, .035+.03*(i % 2))], [.040, .034, .003], 'chest', 5).mesh(k, 'violet', .018, 34)
    rs = np.random.RandomState(5); W2 = lambda p: (lambda t: {'chest': 1-t, 'cape': t+1e-4})(float(smooth(p[2], .90, .55)))
    for i in range(7):
        u = (i-3)/3; x = u*.24; L = .80-.10*abs(u)+.05*rs.rand(); y = .15-.05*u*u
        ribbon(k, [V(x, y, ch[2]+.33), V(x*1.35, y+.10, ch[2]+.10), V(x*1.85, y+.15+.05*(i % 2), ch[2]-.18), V(x*2.35, y+.24+.05*(i % 2), ch[2]+.36-L-.10)], [.062, .085, .110, .120, .085, .004], 'violet', lambda p, ij: W2(p), n=10, m=4, belly=-.22, thick=.012, curl=.25*u)
        ribbon(k, [V(x*1.75+.05, y+.13, ch[2]-.10), V(x*2.2+.09, y+.21, ch[2]+.36-L), V(x*2.5+.12, y+.29, ch[2]+.27-L)], [.055, .055, .003], 'violet', lambda p, ij: W2(p), n=6, m=3, belly=-.2)
    g = j['hR']+V(0, -.035, -.035); d = unit(V(.02, -1, .10)); u = unit(V(0, .10, 1)); sd = V(1, 0, 0); k.tube([g-d*.16, g+d*.12], .021, 'haft', 'foreR', 8); k.ball(g-d*.18, (.038,)*3, 'kgold', 'foreR', 10, 7); Soft(.02).path([g+d*.20+u*.21, g+d*.14+u*.10, g+d*.125, g+d*.14-u*.10, g+d*.20-u*.21], [.008, .026, .036, .026, .008], 'foreR', 13).mesh(k, 'kgold', .013, 260); k.ball(g+d*.13, (.045, .036, .045), 'vglow', 'foreR', 10, 6)
    T_ = np.array([0, .06, .5, .80, 1.]); hw = np.array([.080, .092, .100, .118, .002]); mk = lambda s_, o, t0=0, t1=1.: np.array([[g+d*(.15+.98*(t0+(t1-t0)*t))+u*h*s_*a+sd*b*o for a, b in ((1, 0), (0, 1), (-1, 0), (0, -1), (1, 0))] for t, h in zip(T_, hw)]); k.grid(mk(1, .016), 'kedge', 'foreR', cv=True, center=g+d*.6); k.grid(mk(.58, .026, .02, .86), 'kblade', 'foreR', cv=True, center=g+d*.6); k.tube([g+d*.22+sd*.028, g+d*.80+sd*.020], [.009, .002], 'vglow', 'foreR', 5); k.tube([g+d*.22-sd*.028, g+d*.80-sd*.020], [.009, .002], 'vglow', 'foreR', 5)
    return k, j

def queen():
    k = Kit(); j = J(1.08, .95, .54, .17); hd = j['head']+V(0, -.01, .15); ch = j['chest']; hp = j['hips']
    T_ = Soft(.05).ell(ch+V(0, 0, .22), (.135, .095, .12), 'chest').ell(ch+V(0, 0, .06), (.095, .080, .12), 'chest').ell(hp+V(0, 0, .02), (.13, .105, .09), 'hips').cap(ch+V(0, 0, .28), hd-V(0, 0, .08), .045, .040, 'chest').ell(ch+V(.055, -.055, .22), (.062, .058, .058), 'chest').ell(ch+V(-.055, -.055, .22), (.062, .058, .058), 'chest'); T_.mesh(k, 'qrobe2', .017, 640, .03)
    Soft(.03).ell(hd+V(0, .005, .02), (.118, .122, .135), 'head').ell(hd+V(0, -.045, -.075), (.062, .062, .062), 'head').mesh(k, 'qskin', .015, 420)
    for s in (-1, 1): k.ball(hd+V(s*.046, -.112, .012), (.027, .014, .013), 'qeye', 'head', 10, 6, R=rot(('Y', s*20))); Soft().path([ch+V(s*.03, -.115, .12), ch+V(s*.10, -.10, .30), ch+V(s*.19, .01, .38)], [.010, .028, .004], 'chest', 8, flat=((0, 1, 0), .5)).mesh(k, 'qhair', .012, 110)
    # hair: a cap and long locks blown back
    Soft(.02).ell(hd+V(0, .035, .05), (.148, .145, .135), 'head').cut(lambda P: Soft().ell(hd+V(0, -.17, -.05), (.115, .13, .17)).d(P)).mesh(k, 'qhair', .016, 420)
    for s in (-1, 1):
        for i, (y, L, o, w_) in enumerate(((-.075, .42, .10, .036), (-.02, .56, .17, .046), (.05, .64, .22, .050), (.11, .62, .16, .052))):
            p = hd+V(s*(.125-.012*i), y, .02); W3 = lambda p_, ij: {'head': 1-.75*float(smooth(ij[0], 2, 11)), 'cape': .75*float(smooth(ij[0], 2, 11))+1e-4}; Pt = spline([p, p+V(s*.05, .05, -L*.30), p+V(s*(.03+o*.5), .11, -L*.62), p+V(s*(.12+o), .20+.04*i, -L*.80), p+V(s*(.16+o*1.5), .30+.04*i, -L*.74-.03*i)], 14); k.tube(Pt, np.interp(np.linspace(0, 1, 14), [0, .25, .6, 1], [w_*.8, w_*1.2, w_, .002]), 'qhair', W3, 6, flat=.62)
    k.tube(spline([hd+V(0, .14, .05), hd+V(0, .22, -.2), hd+V(0, .27, -.48), hd+V(.03, .38, -.62)], 12), np.interp(np.linspace(0, 1, 12), [0, .4, 1], [.07, .10, .004]), 'qhair', lambda p, ij: {'head': 1-.75*float(smooth(ij[0], 1, 9)), 'cape': .75*float(smooth(ij[0], 1, 9))+1e-4}, 9, flat=.6)
    k.tube([hd+V(math.cos(a)*.142, .015+math.sin(a)*.145, .095) for a in np.linspace(0, 2*pi, 25)[:-1]], .015, 'qmetal', 'head', 6, closed=True)
    for a, L, r in ((-90, .32, .034), (-28, .24, .029), (208, .24, .029), (35, .15, .022), (145, .15, .022), (90, .17, .022), (-60, .12, .018), (240, .12, .018)): q = V(math.cos(math.radians(a)), math.sin(math.radians(a)), 0); crystalf(k, hd+q*.140+V(0, .015, .085), q*.10+V(0, 0, 1), L, r, 'qice', 'head', 5)
    crystalf(k, hd+V(0, -.142, .075), (0, -.05, 1), .06, .020, 'qeye', 'head', 6)
    # gown: a folded skirt under two rounds of long torn petals
    k.lathe([(hp[2]+.05, .115, .095), (hp[2]-.06, .165, .145), (hp[2]-.22, .225, .205), (hp[2]-.38, .270, .250)], 'qrobe2', lambda p, ij: (lambda t: {'hips': 1-.6*t, 'cape': .6*t+1e-4})(float(smooth(p[2], hp[2]-.05, hp[2]-.38))), nu=28, pts=6, fold=lambda th, t: 1+.10*t*np.cos(th*9)); rs = np.random.RandomState(4)
    for ring_, (cnt, L0, fl, m_, z0, w0) in enumerate(((11, .56, .24, 'qrobe', -.02, .078), (9, .40, .33, 'qrobe', .035, .072))):
        for i in range(cnt):
            a = 2*pi*(i+.5*ring_)/cnt+.1; q = V(math.cos(a), math.sin(a), 0); L = L0*(.80+.38*rs.rand()); sw = .10*rs.randn(); s_ = V(-q[1], q[0], 0); b = hp+V(q[0]*.118, q[1]*.10, z0); W4 = lambda p, ij: {'hips': 1-.7*float(smooth(ij[0], 1.3, 7.5)), 'cape': .7*float(smooth(ij[0], 1.3, 7.5))+1e-4}
            ribbon(k, [b, b+q*(.05+fl*.25)-V(0, 0, L*.36), b+q*(.09+fl*.75)+s_*sw*.4-V(0, 0, L*.74), b+q*(.13+fl*1.45)+s_*sw-V(0, 0, L*(.98-.10*ring_))], [.040, w0, w0*1.15, w0*.8, .003], m_, W4, side=s_, n=9, m=4, belly=.30, curl=.35*rs.randn())
    k.tube([hp+V(math.cos(a)*.122, math.sin(a)*.102, .045) for a in np.linspace(0, 2*pi, 23)[:-1]], .015, 'qmetal', 'hips', 6, closed=True); crystalf(k, hp+V(0, -.118, -.02), (0, -.1, 1), .12, .030, 'qeye', 'hips', 6)
    for S, s in SD:      # wide sleeves with torn hems, slim dark hands
        a, e = j['arm'+S], j['fore'+S]; e[0] += s*.03; h = e+V(s*.02, -.09, -.16); j['h'+S] = h; Soft(.03).cap(a, e, .058, .050, 'arm'+S).cap(e, lerp(e, h, .5), .054, .062, 'fore'+S).mesh(k, 'qrobe2', .015, 240, .03); Soft(.012).cap(lerp(e, h, .4), h, .026, .020, 'fore'+S).ell(h, (.026, .024, .032), 'fore'+S).mesh(k, 'qskin', .011, 150)
        for i in range(4): x = (i-1.5)*.017; k.tube([h+V(x, 0, -.015), h+V(x*1.4, -.035, -.04), h+V(x*(1 if S == 'R' else 1.9), -.030 if S == 'R' else -.075, -.075)], [.011, .009, .003], 'qskin', 'fore'+S, 5)
        for i in range(6): t = i*pi/3+.3; q = V(math.cos(t), math.sin(t), 0); b = lerp(e, h, .25)+q*.045; ribbon(k, [b, b+q*.030+V(0, .01, -.09), b+q*.055+V(s*.02, .05, -.20-.05*(i % 2))], [.030, .042, .034, .003], 'qrobe', 'fore'+S, side=(-q[1], q[0], 0), n=6, m=3)
        Soft().path([a+V(-s*.02, 0, .03), a+V(s*.06, .02, .075), a+V(s*.15, .05, .085)], [.045, .036, .003], 'arm'+S, 7, flat=((0, 0, 1), .6)).mesh(k, 'qmetal', .015, 90)
    g = j['hR']+V(0, -.034, -.05); up = unit(V(-.05, -.04, 1)); k.tube([g-up*.62, g, g+up*.62], [.010, .017, .019], 'qmetal', 'foreR', 8); top = g+up*.60
    for z in (-.05, 0): k.tube([top+up*z+V(math.cos(a), math.sin(a), 0)*.026 for a in np.linspace(0, 2*pi, 11)[:-1]], .010, 'qhair', 'foreR', 5, closed=True)
    for s in (-1, 1): Soft().path([top, top+V(s*.075, 0, .02), top+V(s*.120, 0, .10), top+V(s*.105, 0, .16)], [.020, .024, .022, .018], 'foreR', 9).mesh(k, 'qmetal', .011, 120); crystalf(k, top+V(s*.108, 0, .13), (-s*.10, 0, 1), .17, .028, 'qice', 'foreR', 5)
    crystalf(k, top+V(0, 0, -.01), up, .36, .040, 'qice', 'foreR', 6); j['cape'] = hp+V(0, .02, .03); return k, j
