import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import *
OUT = os.path.join(os.path.dirname(__file__), '..', 'game', 'mobs.json')
B = ['root', 'hips', 'chest', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'legR', 'shinR', 'cape']
PAR = dict(hips='root', chest='hips', head='chest', armL='chest', foreL='armL', armR='chest', foreR='armR', legL='hips', shinL='legL', legR='hips', shinR='legR', cape='chest')
RED = (1., .13, .04)
MT = dict(bone=((.86, .81, .68), 0, .3), dark=((.16, .13, .17), 0), iron=((.40, .43, .50), 0, .5), rust=((.60, .36, .20), 0, .5), cloth=((.70, .15, .17), 0, .35), cloth2=((.27, .30, .50), 0, .35),
          flesh=((.55, .66, .42), 0, .35), wound=((.62, .16, .16), 0, .4), hide=((.52, .36, .28), 0, .4), horn=((.82, .70, .50), 0, .4), glow=(RED, 1), gold=((.92, .64, .16), 0, .4), wood=((.44, .27, .14), 0, .4),
          ghost=((.44, .52, .78), 0, .3), soul=((.25, .75, 1.), 1), rock=((.52, .50, .53), 0, .5), frost=((.70, .86, .96), 0, .2))
def J(h=1., wide=1., leg=.46, sh=.20):      # joints for a chibi biped facing -Y
    z = leg*h; return dict(root=V(0, 0, 0), hips=V(0, 0, z), chest=V(0, 0, z+.10*h), head=V(0, -.01, z+.42*h), armL=V(sh*wide, 0, z+.35*h), foreL=V((sh+.05)*wide, 0, z+.13*h), armR=V(-sh*wide, 0, z+.35*h), foreR=V(-(sh+.05)*wide, 0, z+.13*h),
        legL=V(.09*wide, 0, z), shinL=V(.10*wide, 0, z*.52), legR=V(-.09*wide, 0, z), shinR=V(-.10*wide, 0, z*.52), cape=V(0, .10, z+.38*h))
SD = (('L', 1), ('R', -1))
def bone(k, a, b, r, mat, w, knob=1.6, n=6): k.tube([a, lerp(a, b, .16), lerp(a, b, .5), lerp(a, b, .84), b], np.array([knob, 1, .82, 1, knob])*r, mat, w, n)
def skull(k, c, r, eye='glow', jaw=True, mat='bone'):
    def f(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]; q = P.copy(); low = smooth(-z, .05, .85)
        q[..., 0] = x*(1-.34*low); q[..., 1] = y*(1-.12*low)-.10*low
        for s in (-1, 1):
            d = np.exp(-(((x-s*.40)/.23)**2+((z+.10)/.22)**2))*(y < 0); q[..., 1] += .42*d
        q[..., 1] += .22*np.exp(-((x/.10)**2+((z+.44)/.12)**2))*(y < 0); return q
    k.ball(c, r, mat, 'head', 22, 14, shape=f)
    for s in (-1, 1): k.ball(c+V(s*.40*r, -.66*r, -.12*r), (r*.15, r*.10, r*.15), eye, 'head', 8, 5)
    if jaw:
        for i in range(6): x = (i-2.5)*.13*r; k.tube([c+V(x, -.80*r+abs(x)*.5, -.74*r), c+V(x, -.80*r+abs(x)*.5, -.92*r)], r*.052, mat, 'head', 4)
        k.tube([c+V(-.46*r, -.18*r, -.62*r), c+V(-.40*r, -.62*r, -.98*r), c+V(0, -.84*r, -1.04*r), c+V(.40*r, -.62*r, -.98*r), c+V(.46*r, -.18*r, -.62*r)], r*.095, mat, 'head', 6)
def ribs(k, j, r=.15, mat='bone'):
    c = j['chest']; k.tube([j['hips'], c+V(0, .06, .05), c+V(0, .07, .18), j['head']-V(0, 0, .06)], .026, mat, 'chest', 6)
    for i in range(5):
        z = .05+.052*i; q = r*(.72+.30*math.sin((i+1.2)/5*pi*.8))
        for s in (-1, 1): k.tube([c+V(0, .07, z+.03), c+V(s*q, .03, z+.02), c+V(s*q*.92, -.07, z-.015), c+V(s*.025, -.115, z-.03)], [.014, .016, .015, .010], mat, 'chest', 5)
    k.tube([c+V(0, -.115, .04), c+V(0, -.12, .26)], [.016, .024], mat, 'chest', 5)
    for s in (-1, 1): k.tube([c+V(0, -.09, .28), c+V(s*(j['armL'][0]), -.02, .26)], .017, mat, 'chest', 5)
    k.ball(j['hips']+V(0, 0, .02), (.115, .075, .055), mat, 'hips', 10, 6)
def rags(k, top, rx, ry, L, mat, w, a0=0, a1=2*pi, n=20, flare=1.35, tear=.35, seed=0, w2=None):
    """torn cloth hanging from a ring"""
    th = np.linspace(a0, a1, n+1); m = 6; P = np.zeros((n+1, m, 3)); rs = np.random.RandomState(seed); ln = L*(1-tear*rs.rand(n+1)); 
    if abs(a1-a0-2*pi) < .01: ln[-1] = ln[0]
    for i, a in enumerate(th):
        for q in range(m): t = q/(m-1); f = 1+(flare-1)*t+.05*math.sin(a*7)*t; P[i, q] = top+V(math.cos(a)*rx*f, math.sin(a)*ry*f, -ln[i]*t)
    k.grid(P, mat, w if w2 is None else (lambda p, ij: {w: 1-ij[1]/(m-1), w2: ij[1]/(m-1)+1e-4}), cu=abs(a1-a0-2*pi) < .01, center=top-V(0, 0, L/2), thick=.012)
def hood(k, c, r, mat, depth=1.0, w='head'):
    n, m = 21, 9; P = np.zeros((n, m, 3))
    for i, a in enumerate(np.linspace(-.42*pi, 1.42*pi, n)):
        for q, t in enumerate(np.linspace(0, 1, m)):
            f = math.cos(t*pi/2)**.6; y = -.72*r*depth+t*1.95*r
            P[i, q] = c+V(math.cos(a)*r*1.18*f, y, math.sin(a)*r*(1.30 if math.sin(a) > 0 else 1.15)*f+(.18*r*t if math.sin(a) > 0 else .1*r*t))
    k.grid(P, mat, w, center=c, thick=.02)
def sword(k, h, L, wd, mat='iron', w='foreR', d=V(0, -1, .12), glow=False):
    d = unit(np.array(d, float)); s = V(1, 0, 0); u = np.cross(d, s); pts = [(0, .8), (.12, 1), (.5, .92), (.82, .80), (1, .02)]; P = np.array([[h+d*(.10+L*t)+a*wd*q*u+b*.012*s for a, b in ((1, 0), (0, 1), (-1, 0), (0, -1), (1, 0))] for t, q in pts])
    k.grid(P, mat, w, cv=True, center=h+d*L*.5); k.tube([h-d*.12, h+d*.09], .017, 'wood', w, 6); k.tube([h+d*.095-u*wd*2.2, h+d*.095+u*wd*2.2], .017, 'rust', w, 6); k.ball(h-d*.13, .028, 'rust', w, 6, 4)
    if glow: k.tube([h+d*.18+s*.013, h+d*(.05+L*.86)+s*.011], .010, 'glow', w, 4); k.tube([h+d*.18-s*.013, h+d*(.05+L*.86)-s*.011], .010, 'glow', w, 4)
def limbs(k, j, r=.024, mat='bone', feet=True):
    for S, s in SD:
        bone(k, j['arm'+S], j['fore'+S], r, mat, 'arm'+S); h = j['fore'+S]+V(s*.01, -.03, -.20)
        for o in (-.012, .012): k.tube([j['fore'+S]+V(o, 0, 0), h+V(o, 0, 0)], r*.55, mat, 'fore'+S, 5)
        k.ball(h+V(0, -.01, -.03), (.034, .036, .042), mat, 'fore'+S, 8, 6); j['h'+S] = h+V(0, -.01, -.035)
        bone(k, j['leg'+S], j['shin'+S], r*1.1, mat, 'leg'+S); f = V(j['shin'+S][0], .01, .05); bone(k, j['shin'+S], f, r, mat, 'shin'+S)
        if feet: k.tube([f+V(0, .03, -.02), f+V(0, -.05, -.022), f+V(0, -.13, -.032)], [.034, .038, .020], mat, 'shin'+S, 6)
def pauld(k, j, s, S, r, mat):
    k.ball(j['arm'+S]+V(s*.03, 0, .03), (r, r*.95, r*.62), mat, 'arm'+S, 12, 7); k.tube([j['arm'+S]+V(s*(.03+r*.8), 0, .05), j['arm'+S]+V(s*(.05+r*1.35), 0, .05+r)], [.022, .002], mat, 'arm'+S, 5)
# ---- the creatures ----
def warrior():
    k = Kit(); j = J(); ribs(k, j); limbs(k, j); skull(k, j['head']+V(0, 0, .20), .215)
    k.lathe([(0, .205, .215), (.10, .20, .21), (.20, .13, .14), (.25, .01, .01)], 'rust', 'head', nu=16, pts=7) if 0 else None
    c = j['head']+V(0, .01, .26); th = np.linspace(0, 2*pi, 19); P = np.array([[c+V(math.cos(a)*.232*math.cos(e), math.sin(a)*.232*math.cos(e), .235*math.sin(e)) for e in np.linspace(.02, 1.5, 6)] for a in th]); k.grid(P, 'rust', 'head', cu=True, center=c, thick=.012)
    k.tube([c+V(math.cos(a)*.24, math.sin(a)*.24, .01) for a in th[:-1]], .020, 'iron', 'head', 5, closed=True); k.tube([c+V(0, -.24, 0), c+V(0, -.235, -.13)], .020, 'iron', 'head', 5)
    pauld(k, j, 1, 'L', .105, 'rust'); rags(k, j['hips']+V(0, 0, .06), .135, .10, .30, 'cloth', 'hips', n=22, seed=2); k.tube([j['hips']+V(math.cos(a)*.14, math.sin(a)*.105, .05) for a in th[:-1]], .022, 'wood', 'hips', 5, closed=True)
    sword(k, j['hR'], .62, .045); h = j['hL']+V(.05, -.04, .05); n, m = 15, 5; P = np.array([[h+V(.03-.035*(q/(m-1))**2, math.cos(a)*.19*q/(m-1), math.sin(a)*.19*q/(m-1)) for q in range(m)] for a in np.linspace(0, 2*pi, n)]); k.grid(P, 'wood', 'foreL', cu=True, center=h-V(.3, 0, 0), thick=.018)
    k.tube([h+V(0, math.cos(a)*.19, math.sin(a)*.19) for a in np.linspace(0, 2*pi, 15)[:-1]], .015, 'iron', 'foreL', 5, closed=True); k.ball(h+V(.03, 0, 0), .045, 'iron', 'foreL', 8, 5); return k, j
def archer():
    k = Kit(); j = J(1.0, .95); ribs(k, j, .14); limbs(k, j, .021); skull(k, j['head']+V(0, 0, .19), .20); hood(k, j['head']+V(0, .02, .20), .215, 'cloth2')
    rags(k, j['head']+V(0, .01, .02), .17, .14, .22, 'cloth2', 'chest', n=20, flare=1.5, seed=4); rags(k, j['hips']+V(0, 0, .07), .13, .10, .34, 'cloth2', 'hips', n=20, seed=5)
    h = j['hL']; k.tube(spline([h+V(0, .10, .40), h+V(0, -.02, .26), h+V(0, -.07, 0), h+V(0, -.02, -.26), h+V(0, .10, -.40)], 14), np.r_[np.linspace(.008, .020, 7), np.linspace(.020, .008, 7)], 'wood', 'foreL', 6); k.tube([h+V(0, .10, .40), h+V(0, .10, -.40)], .004, 'bone', 'foreL', 3)
    k.tube([j['chest']+V(-.10, .11, .02), j['chest']+V(.05, .13, .34)], .045, 'wood', 'chest', 8)
    for i in range(4): a = j['chest']+V(.05+.018*(i-1.5), .13+.012*(i % 2), .34); k.tube([a, a+V(.03, .01, .13)], .007, 'glow' if i == 1 else 'bone', 'chest', 4)
    return k, j
def ghoul():
    k = Kit(); j = J(.92, 1.05, .42, .17); 
    j['chest'] = V(0, -.03, .50); j['head'] = V(0, -.20, .74); j['armL'] = V(.19, -.10, .70); j['armR'] = V(-.19, -.10, .70); j['foreL'] = V(.27, -.16, .44); j['foreR'] = V(-.27, -.16, .44)
    k.tube(spline([V(0, .06, .38), V(0, .06, .52), V(0, -.02, .66), V(0, -.15, .74)], 9), [.08, .098, .105, .115, .13, .14, .135, .11, .07], 'flesh', lambda p, ij: {'hips': 1-float(smooth(ij[0], 1, 5)), 'chest': float(smooth(ij[0], 1, 5))+1e-4}, 12)
    for i in range(6): t = i/5; p = V(0, .165-.13*t, .47+.29*t); k.tube([p, p+V(0, .10-.02*i, .035+.012*i)], [.022, .002], 'horn', 'chest', 5)
    for i in range(3):
        for s in (-1, 1): k.tube([V(s*.02, .10-.05*i, .60+.045*i), V(s*.13, .0-.05*i, .58+.05*i), V(s*.07, -.13-.03*i, .55+.05*i)], .010, 'wound', 'chest', 4)
    c = j['head']+V(0, -.06, .10)
    def f(P):
        q = P.copy(); y = -P[..., 1]; q[..., 1] = -y*(1+.35*smooth(y, 0, 1)); q[..., 0] = P[..., 0]*(1-.25*smooth(y, .2, 1)); q[..., 2] = P[..., 2]*(1-.20*smooth(y, .2, 1))
        for s in (-1, 1): q[..., 1] += .28*np.exp(-(((P[..., 0]-s*.42)/.2)**2+((P[..., 2]-.12)/.18)**2))*(y > 0)
        return q
    k.ball(c, .17, 'flesh', 'head', 20, 12, shape=f)
    for s in (-1, 1):
        k.ball(c+V(s*.072, -.135, .022), (.027, .018, .022), 'glow', 'head', 8, 5); k.tube([c+V(s*.13, .02, .03), c+V(s*.24, .06, .12), c+V(s*.30, .10, .20)], [.045, .032, .003], 'flesh', 'head', 6)
        for i in range(3): x = s*(.02+.03*i); k.tube([c+V(x, -.21+i*.018, -.045), c+V(x, -.215+i*.018, -.10)], [.013, .001], 'bone', 'head', 4)
    k.tube([c+V(-.09, -.06, -.10), c+V(-.06, -.17, -.145), c+V(.06, -.17, -.145), c+V(.09, -.06, -.10)], .030, 'wound', 'head', 6)
    for S, s in SD:
        a, e = j['arm'+S], j['fore'+S]; h = e+V(s*.02, -.10, -.27); j['h'+S] = h; k.tube([a, lerp(a, e, .4), e], [.062, .052, .038], 'flesh', 'arm'+S, 8); k.tube([e, lerp(e, h, .4), h], [.040, .046, .034], 'flesh', 'fore'+S, 8); k.ball(h, .048, 'flesh', 'fore'+S, 8, 6)
        for i in range(3): q = h+V((i-1)*.032, -.02, -.02); k.tube([q, q+V((i-1)*.012, -.06, -.04), q+V((i-1)*.012, -.10, -.11)], [.016, .013, .001], 'horn', 'fore'+S, 5)
        l, n = j['leg'+S], j['shin'+S]; n[1] = -.07; k.tube([l, n], [.070, .048], 'flesh', 'leg'+S, 8); f = V(n[0], .03, .04); k.tube([n, f], [.048, .030], 'flesh', 'shin'+S, 7); k.tube([f+V(0, .02, 0), f+V(0, -.14, -.02)], [.036, .030], 'flesh', 'shin'+S, 6)
    rags(k, V(0, .03, .43), .11, .11, .20, 'hide', 'hips', n=16, seed=8); return k, j
def wraith():
    k = Kit(); j = J(1.05, 1.0, .50); c = j['head']+V(0, 0, .19); hood(k, c, .22, 'ghost', 1.15); k.ball(c+V(0, .03, -.01), .185, 'dark', 'head', 14, 9)
    for s in (-1, 1): k.ball(c+V(s*.072, -.155, -.005), (.036, .02, .024), 'soul', 'head', 8, 5)
    k.lathe([(.98, .06, .06), (.90, .17, .13), (.72, .15, .12), (.60, .13, .11), (.42, .19, .17)], 'ghost', lambda p, ij: {'chest': 1}, nu=20, pts=9)
    rags(k, V(0, 0, .46), .18, .16, .46, 'ghost', 'hips', n=26, flare=1.5, tear=.55, seed=3, w2='cape'); rags(k, V(0, 0, .58), .15, .13, .40, 'cloth2', 'hips', n=22, flare=1.7, tear=.6, seed=7)
    for S, s in SD:
        a, e = j['arm'+S], j['fore'+S]; k.tube([a, e], [.065, .060], 'ghost', 'arm'+S, 8); h = e+V(0, -.06, -.17); j['h'+S] = h
        k.lathe([(e[2]+.03, .06, .06), (e[2]-.06, .075, .08), (e[2]-.17, .115, .12)], 'ghost', 'fore'+S, c=(e[0], e[1]-.02), nu=12, pts=5, thick=.01)
        for i in range(4): q = h+V((i-1.5)*.022, 0, 0); k.tube([q, q+V((i-1.5)*.02, -.05, -.05), q+V((i-1.5)*.02, -.06, -.12)], [.011, .009, .002], 'bone', 'fore'+S, 4)
    k.tube([V(math.cos(a)*.16, math.sin(a)*.14, .60) for a in np.linspace(0, 2*pi, 17)[:-1]], .016, 'gold', 'hips', 5, closed=True); k.ball(V(0, -.15, .60), .034, 'soul', 'hips', 8, 5); return k, j
def brute():
    k = Kit(); j = J(1.0, 1.9, .40, .22); j['head'] = V(0, -.16, .86); j['armL'] = V(.40, -.02, .86); j['armR'] = V(-.40, -.02, .86); j['foreL'] = V(.52, -.06, .50); j['foreR'] = V(-.52, -.06, .50); j['chest'] = V(0, 0, .54)
    k.lathe([(.36, .16, .15), (.44, .27, .25), (.60, .33, .30), (.80, .42, .29), (.96, .34, .24), (1.06, .10, .10)], 'hide', lambda p, ij: {'hips': 1-float(smooth(p[2], .42, .62)), 'chest': float(smooth(p[2], .42, .62))+1e-4}, nu=22, pts=14)
    c = j['head']+V(0, -.08, .10); k.ball(c, (.150, .155, .150), 'hide', 'head', 16, 10)
    for s in (-1, 1): k.ball(c+V(s*.060, -.138, .028), (.024, .016, .018), 'glow', 'head', 8, 5); k.tube(spline([c+V(s*.10, -.02, .09), c+V(s*.24, -.01, .12), c+V(s*.31, -.10, .24), c+V(s*.27, -.20, .33)], 9), np.linspace(.050, .003, 9), 'horn', 'head', 7); k.tube([c+V(s*.055, -.13, -.075), c+V(s*.065, -.17, .0)], [.020, .002], 'bone', 'head', 5)
    k.ball(c+V(0, -.10, -.075), (.095, .08, .05), 'hide', 'head', 10, 6)
    for S, s in SD:
        a, e = j['arm'+S], j['fore'+S]; k.tube([a, lerp(a, e, .4), e], [.150, .140, .100], 'hide', 'arm'+S, 10); h = e+V(s*.02, -.10, -.26); j['h'+S] = h; k.tube([e, lerp(e, h, .5), h], [.105, .135, .11], 'hide', 'fore'+S, 10); k.ball(h+V(0, -.02, -.04), (.115, .115, .10), 'hide', 'fore'+S, 10, 7)
        k.tube([e+V(0, -.03, -.08), e+V(s*.01, -.07, -.20)], [.142, .150], 'iron', 'fore'+S, 10); l, n = j['leg'+S], j['shin'+S]; k.tube([l, n], [.155, .12], 'hide', 'leg'+S, 9); k.tube([n, V(n[0], 0, .06)], [.12, .10], 'hide', 'shin'+S, 9); k.ball(V(n[0], -.05, .055), (.11, .16, .06), 'iron', 'shin'+S, 10, 6)
    k.ball(j['armL']+V(.03, 0, .06), (.21, .20, .14), 'iron', 'armL', 14, 8)
    for i in range(3): p = j['armL']+V(.0+.075*i, -.02, .185-.045*i); k.tube([p, p+V(.05+.03*i, 0, .16-.03*i)], [.034, .002], 'horn', 'armL', 6)
    for i in range(5): q = V(.12*math.sin(i*2), .235, .60+.09*i); rock(k, q, (.07, .06, .07), 'rock', i, 'chest', 1)
    k.tube([V(math.cos(a)*.295, math.sin(a)*.275, .47) for a in np.linspace(0, 2*pi, 21)[:-1]], .040, 'wood', 'hips', 6, closed=True); k.ball(V(0, -.28, .47), (.07, .04, .07), 'iron', 'hips', 10, 6); rags(k, V(0, 0, .45), .28, .26, .30, 'cloth', 'hips', n=26, flare=1.15, seed=11)
    h = j['hR']; d = unit(V(0, -1, .25)); k.tube([h-d*.18, h+d*.22, h+d*.62], [.038, .046, .070], 'wood', 'foreR', 8); rock(k, h+d*.70, (.20, .20, .19), 'rock', 5, 'foreR', 2, .3)
    for i in range(6): a = i*pi/3; q = V(math.cos(a), 0, math.sin(a)); k.tube([h+d*.70+q*.14, h+d*.70+q*.28], [.034, .003], 'iron', 'foreR', 5)
    return k, j
def king():
    k = Kit(); j = J(1.05, 1.25, .48, .21); ribs(k, j, .19); limbs(k, j, .034); c = j['head']+V(0, 0, .20); skull(k, c, .215)
    for S, s in SD:
        pauld(k, j, s, S, .165, 'iron'); k.tube([j['fore'+S]+V(0, -.01, -.02), j['fore'+S]+V(0, -.02, -.15)], [.068, .058], 'iron', 'fore'+S, 8); k.tube([V(j['shin'+S][0], 0, .23), V(j['shin'+S][0], .0, .06)], [.066, .075], 'iron', 'shin'+S, 8); k.tube([V(j['shin'+S][0], .04, .035), V(j['shin'+S][0], -.16, .03)], [.055, .045], 'iron', 'shin'+S, 7)
        k.tube([j['arm'+S]+V(s*.02, 0, .13), j['arm'+S]+V(s*.06, .02, .34)], [.030, .002], 'horn', 'arm'+S, 6)
    th = np.linspace(0, 2*pi, 25); P = np.array([[c+V(math.cos(a)*r, math.sin(a)*r+.01, z) for r, z in ((.205, .07), (.222, .14), (.245, .20+(.15 if i % 3 == 0 else 0)))] for i, a in enumerate(th)]); k.grid(P, 'gold', 'head', cu=True, center=c+V(0, 0, .15), thick=.014)
    for i in range(0, 24, 3): a = th[i]; k.ball(c+V(math.cos(a)*.232, math.sin(a)*.232+.01, .13), .020, 'glow', 'head', 6, 4)
    k.lathe([(.50, .15, .12), (.60, .19, .15), (.76, .225, .165), (.86, .19, .14)], 'iron', 'chest', nu=20, pts=8, thick=.014); k.ball(V(0, -.165, .72), (.05, .03, .06), 'glow', 'chest', 8, 6)
    rags(k, j['hips']+V(0, 0, .08), .17, .14, .42, 'cloth', 'hips', n=26, seed=13); n, m = 13, 8; P = np.zeros((n, m, 3)); rs = np.random.RandomState(4)
    for i in range(n):
        for q in range(m): t = q/(m-1); x = (i/(n-1)-.5); P[i, q] = V(x*(.42+.42*t), .13+.16*t+.02*math.sin(i*2.1), .90-(.84-.18*rs.rand()*(q == m-1))*t)
    k.grid(P, 'cloth', lambda p, ij: {'chest': 1-ij[1]/(m-1), 'cape': ij[1]/(m-1)+1e-4}, center=V(0, 0, .5), thick=.014); sword(k, j['hR'], .98, .075, glow=True); return k, j
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bosses.py')).read())
# ---- movement ----
sn, cs = math.sin, math.cos
def key(t, *ks):
    for (a, x), (b, y) in zip(ks, ks[1:]):
        if t <= b: return x+(y-x)*float(smooth(t, a, b))
    return ks[-1][1]
def clips(kind, j):
    fl = kind in ('wraith', 'queen'); gh = kind == 'ghoul'; br = kind in ('brute', 'digger'); leg = j['hips'][2]
    def idle(t):
        w = 2*pi*t; R = dict(chest=rot(('X', 3+2*sn(w)), ('Z', 2*sn(w))), head=rot(('X', -3*sn(w-.6)), ('Z', 5*sn(w))), armL=rot(('Y', -8-3*sn(w)), ('X', -6)), armR=rot(('Y', 8+3*sn(w)), ('X', -6)), foreL=rot(('X', -28-4*sn(w))), foreR=rot(('X', -28-4*sn(w-.5))), cape=rot(('X', 6*sn(w))))
        if gh: R['armL'] = rot(('X', -10*sn(w))); R['armR'] = rot(('X', 10*sn(w)))
        return R, V(0, 0, (.10+.05*sn(w)) if fl else -.008-.008*sn(w))
    def run(t):
        w = 2*pi*t; A = 26 if br else 48 if gh else 38; R = dict(hips=rot(('X', 16 if gh else 8), ('Z', -8*sn(w)), ('Y', (7 if br else 2)*sn(w))), chest=rot(('X', 6), ('Z', 14*sn(w))), head=rot(('X', -12), ('Z', -6*sn(w))), cape=rot(('X', 26+6*sn(2*w))))
        lo = []
        for S, ph in (('L', 0), ('R', pi)):
            a = w+ph; th = 6+A*sn(a); kn = 12+58*max(0, cs(a+.2)); R['leg'+S] = rot(('X', -th)); R['shin'+S] = rot(('X', kn)); lo.append(leg*.5*(cs(math.radians(th))+cs(math.radians(th-kn))))
            R['arm'+S] = rot(('Y', (-1 if S == 'L' else 1)*10), ('X', (34 if gh else 26)*sn(a)-(20 if gh else 6))); R['fore'+S] = rot(('X', -38))
        if fl: return dict(hips=rot(('X', 20)), chest=rot(('X', 4)), head=rot(('X', -18)), armL=rot(('X', 30), ('Y', -16)), armR=rot(('X', 30), ('Y', 16)), foreL=rot(('X', -20)), foreR=rot(('X', -20)), cape=rot(('X', 34+8*sn(w)))), V(0, 0, .12+.04*sn(w))
        return R, V(0, 0, max(lo)-leg+.03*abs(cs(w)))
    def atk(t):     # hit lands at 45 %
        g = key(t, (0, 0), (.30, 1), (.38, 1), (.47, 0)); f = key(t, (.36, 0), (.47, 1.1), (.55, 1), (.70, .85), (1, 0))
        R = dict(hips=rot(('Z', 16*g-14*f), ('X', -4*g+10*f)), chest=rot(('X', -14*g+22*f), ('Z', 22*g-26*f)), head=rot(('X', 6*g-14*f), ('Z', -30*g+30*f)), legL=rot(('X', -24*f)), shinL=rot(('X', 22*f+8*g)), legR=rot(('X', 20*f)), shinR=rot(('X', 10*f)), cape=rot(('X', 20*f-10*g)))
        if kind in ('archer',): R.update(hips=rot(('Z', -50*max(g, f))), chest=rot(('Z', -20*max(g, f))), head=rot(('Z', 66*max(g, f))), armL=rot(('X', -30), ('Y', -84*max(g, f))), foreL=rot(('X', -14)), armR=rot(('Y', 70*max(g, f*.6)), ('Z', 60*g)), foreR=rot(('Z', -100*g))); return R, V(0, 0, -.01)
        if fl: q = max(g, f*.9); R = dict(chest=rot(('X', -16*g+16*f)), head=rot(('X', 10*g-10*f)), armL=rot(('X', -120*q), ('Y', -20)), armR=rot(('X', -120*q), ('Y', 20)), foreL=rot(('X', -30*g)), foreR=rot(('X', -30*g)), cape=rot(('X', 20*f))); R.update({'armR': rot(('Y', 58*q), ('X', -34*q)), 'foreR': rot(('Y', -34*q), ('X', -8*g+26*f))} if kind == 'queen' else {}); return R, V(0, 0, .12+.10*g)
        R['armR'] = rot(('X', -165*g-52*f), ('Y', 24*g-8*f)); R['foreR'] = rot(('X', -60*g-8*f)); R['armL'] = rot(('X', (-150 if br or gh else 24)*g-(50 if br or gh else 10)*f), ('Y', -18*g)); R['foreL'] = rot(('X', -44*g-20*f))
        return R, V(0, -.14*f+.05*g, -.05*f*leg/.46)
    def die(t):
        f = key(t, (0, 0), (.55, 1), (.68, .93), (.80, 1)); a = key(t, (0, 0), (.3, 1), (1, 1))
        if fl: return dict(chest=rot(('X', 40*f)), head=rot(('X', 40*f)), armL=rot(('Y', -60*a)), armR=rot(('Y', 60*a)), cape=rot(('X', 50*f))), V(0, 0, .12-(j['hips'][2]+.35)*f)
        R = dict(hips=rot(('X', -86*f), ('Z', 14*f)), chest=rot(('X', -8*f+16*a*(1-f)), ('Z', 18*f)), head=rot(('X', 18*a-26*f), ('Z', 34*f)), armL=rot(('Y', -70*f), ('X', -30*a)), armR=rot(('Y', 80*f), ('X', -20*a)), foreL=rot(('X', -30*f)), foreR=rot(('X', -14*f)), legL=rot(('X', -22*f), ('Y', -14*f)), legR=rot(('X', 10*f), ('Y', 16*f)), shinL=rot(('X', 46*f)), shinR=rot(('X', 20*f)), cape=rot(('X', 6*f)))
        return R, V(0, .10*f, -(leg-(.26 if br else .12))*f)
    return dict(idle=(24, idle, 1), run=(18, run, 1), atk=(20, atk, 0), die=(20, die, 0))
C = np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1.]])
def bake(cl, j):
    rows = []; info = {}
    for n, (fr, fn, loop) in cl.items():
        info[n] = [len(rows), fr, loop]
        for f in range(fr+(1 if loop else 0)):
            R, o = fn(f/(fr if loop else fr-1)); M = {}
            for b in B:
                q = np.eye(4); q[:3, :3] = R.get(b, np.eye(3)); q[:3, 3] = j[b]-q[:3, :3]@j[b]
                if b == 'root': q[:3, 3] += o
                M[b] = (M[PAR[b]]@q) if b in PAR else q
            rows.append(np.stack([(C@M[b]@C.T)[:3] for b in B]).reshape(-1))
    return base64.b64encode(np.array(rows, np.float32).tobytes()).decode(), info, len(rows)
ALL = dict(warrior=warrior, archer=archer, ghoul=ghoul, wraith=wraith, brute=brute, king=king, digger=digger, queen=queen); out = {}
for n, fn in ALL.items():
    k, j = fn(); m = finish(k, MT, B, sharp=50, ground=False, dist=.35); m['a'], m['clips'], m['rows'] = bake(clips(n, j), j); m['bones'] = len(B); m['h'] = max(v[2] for v in k.v); out[n] = m; print('MOB', n, m['t'], 'tris', m['n'], 'verts', round(m['h'], 2))
json.dump(out, open(OUT, 'w')); print('JSON', os.path.getsize(OUT)//1024, 'KB')
