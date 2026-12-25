"""The other four champions, built from the mage's own parts (mage.py) so that all five look like one set:
muted cloth, one glowing colour each, embroidered bands, dark leather. Only silhouette, armour and weapon differ.
blender -b --factory-startup -P champ.py -- fire|archer|warrior|brawler [render] [anim] [export] [lite]"""
import sys, os, math, re; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy, bmesh, numpy as np
from mathutils import Quaternion, Vector, Matrix
from kit import *; import textures as tx, ref as RF
ARGS = sys.argv[sys.argv.index('--')+1:]; KIND = NAME = ARGS[0]
OUT = os.path.join(HERE, '..', 'out'); TEX = os.path.join(OUT, 'tex', NAME); os.makedirs(TEX, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); pi = math.pi; k = Kit(); sides = ((1, 'L'), (-1, 'R')); C_ = np.linspace
FIRE, ARCHER, WAR, BRAWL = (KIND == n for n in ('fire', 'archer', 'warrior', 'brawler'))
mir = lambda A: np.vstack([A, (A*(-1, 1))[::-1][:-1]]); REF = RF.load(os.path.join(OUT, 'ref.webp')); MASK = RF.lines(REF); X0 = (C0-360)*K

MAGE = open(HERE+'/mage.py').read()
def part(name, a=None, b=None, *subs):
    """source of one section of mage.py, optionally from text a up to text b, with replacements; run it with exec"""
    t = re.search(r'# -{10} '+name+r'.*?(?=\n# -{10} |\Z)', MAGE, re.S).group(0)
    if a: t = t[t.index(a):]
    if b: t = t[:t.index(b)]
    for x, y in subs: assert x in t, x; t = t.replace(x, y)
    return t
def warp(n0, f):      # bends everything added since vertex n0
    for i in range(n0, len(k.v)): k.v[i] = tuple(f(np.array(k.v[i])))
def const(w): return lambda p, i: w
exec(part('skeleton')); exec(part('head'))

# ---------- shared trimmings ----------
def strip(G, w, h, edge=.0040, ends=False):
    """embroidered band: G (n, 5, 3) runs along the band; glowing cord on both sides"""
    G = np.asarray(G, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G[:, 2], axis=0), axis=1))]; n = len(G)
    k.grid(G, 'trim', w, uv=np.stack([np.repeat((L/(h*8))[:, None], 5, 1), np.repeat(C_(1, 0, 5)[None], n, 0)], -1), center=CEN, thick=.005)
    for j in (0, 4): k.tube(G[:, j], edge, 'glow', w if isinstance(w, str) else lambda p, ij, j=j: w(p, (ij[0], j)), 5)
    if ends:
        for i in (0, -1): k.tube(G[i], edge, 'glow', w if isinstance(w, str) else lambda p, ij, i=i: w(p, (i % n, ij[0])), 5)
CEN = V(0, 0, .6)
def hp_(az, el, lift=0.):      # a point on the head: az 0 is the front, 90 the left side; el 90 is the crown
    a, e = math.radians(az), math.radians(el); d = V(math.sin(a)*math.cos(e), -math.cos(a)*math.cos(e), math.sin(e)); return HC+d*HR+d*lift
def hlock(pts, w, d=.42, tip=1., root=.55, n=22, mat='hair'):
    P = spline([hp_(*q) for q in pts], n); t = C_(0, 1, n); r = w*.5*np.minimum(1, root+t*2.2)*(1-smooth(t, .50, 1.0)*.98*tip); N = unit(P-HC); T = unit(np.gradient(P, axis=0)); S = unit(np.cross(T, N)); N = np.cross(S, T); a = C_(0, 2*pi, 13)
    G = P[:, None]+r[:, None, None]*(np.sign(np.cos(a))*np.abs(np.cos(a))**.9)[None, :, None]*S[:, None]+r[:, None, None]*(np.sin(a)*d)[None, :, None]*N[:, None]
    k.grid(G, mat, 'head', uv=np.stack([np.repeat(t[:, None], 13, 1), np.repeat((.25+.20*np.cos(a))[None], n, 0)], -1), cv=True, center=P.mean(0))

# ---------- hair, hood, helm ----------
exec(part('hair', None, 'for pts, w, off in [') if BRAWL else part('hair', None, None, *([('215+x/2.667+1', '215+(768-x)/2.667+1')] if ARCHER else [])))
def sign():        # each champion's own mark in the ring on the back
    if FIRE: L = [[(0, -.085), (-.055, -.050), (-.050, .005), (-.018, .040), (-.012, .090), (.028, .050), (.022, .015), (.042, .030), (.056, -.015), (.045, -.060), (0, -.085)], [(0, -.060), (-.022, -.035), (0, .010), (.020, -.035), (0, -.060)]]
    elif ARCHER: L = [[(0, -.095), (0, .090)], [(0, .092), (-.028, .050)], [(0, .092), (.028, .050)], [(-.080, .010), (-.045, .040), (0, .050), (.045, .040), (.080, .010)], [(-.080, .010), (0, -.040), (.080, .010)], [(0, -.060), (-.022, -.090)], [(0, -.060), (.022, -.090)]]
    else: L = [[(-.055, .060), (0, .078), (.055, .060), (.052, -.010), (0, -.085), (-.052, -.010), (-.055, .060)], [(0, .050), (.024, .005), (0, -.045), (-.024, .005), (0, .050)]]
    for q in L: sew(spline(q, 24) if len(q) > 3 and not WAR else np.vstack([lerp(V(*a), V(*b), t) for a, b in zip(q, q[1:]) for t in C_(0, 1, 6)][:]), .0032)
n0 = len(k.v)
if FIRE or ARCHER: exec(part('hood', None, 'for j in range(6)')); sign()
if FIRE:           # the peak rises and leans back like a flame
    def f(p): q = float(smooth(p[2], 1.60, 2.0))**1.4; return V(p[0]*(1-.42*q), p[1]+.15*q, p[2]+.17*q)
    warp(n0, f)
if ARCHER:         # shorter in height, drawn out to a point behind
    def f(p): q = float(smooth(p[1], .02, .44)*smooth(p[2], 1.25, 1.75)); h = float(smooth(p[2], 1.45, 2.0)); return V(p[0]*(1-.40*q), p[1]+.22*q, p[2]-.055*h+.05*q)
    warp(n0, f)
    f0 = V(.345, .02, 1.60)
    for j in range(3):     # feathers with a glowing quill, tucked into the hood
        L_ = spline([f0+V(0, .03*j, -.02*j), f0+V(.05, .10+.03*j, .09-.02*j), f0+V(.075, .24+.03*j, .15-.05*j), f0+V(.055, .37, .15-.09*j)], 16)
        k.grid([[p+V(.004*v, 0, .034*v*math.sin(pi*min(1, u*1.02+.06))**.7) for v in (-1, -.3, .3, 1)] for u, p in zip(C_(0, 1, 16), L_)], ('embroid', 'blue', 'embroid')[j], 'head', thick=.004); k.tube(L_+V(.005, 0, 0), .0026, 'glow', 'head', 5)
    k.ball(f0+V(.008, 0, 0), (.014, .022, .022), 'glow', 'head', 12, 8)
if WAR:            # a helm with the hood's own outline
    exec(part('hood', None, 'for j in range(6)', ('.014*math.sin(ph*5+.8)+.045*un*math.sin(ph*9)', '0'), ("'felt', 'head', cv", "'steel', 'head', cv"))); sign()
    def f(p): return V(p[0]*.93, .03+(p[1]-.03)*.93, 1.30+(p[2]-1.30)*.95)
    warp(n0, f)
    top = [V(0, *q) for q in ((-.255, 1.905), (-.12, 1.965), (.05, 1.965), (.20, 1.90), (.33, 1.76), (.385, 1.58), (.375, 1.40))]; R = spline(top, 40); k.tube(R, .020, 'steel2', 'head', 8); 
    for s in (1, -1): k.tube(R+V(s*.021, 0, .004), .0036, 'glow', 'head', 5)
    Tn = unit(np.gradient(R, axis=0)); Nn = np.stack([0*Tn[:, 0], -Tn[:, 2], Tn[:, 1]], 1)
    for i in range(2, 38, 2):       # horsehair crest in soft overlapping locks
        q = math.sin(pi*(i+4)/46)**.8; b, n_, t_ = R[i], Nn[i], Tn[i]; k.tube(spline([b, b+n_*.075*q+t_*.010, b+n_*.135*q+t_*.055, b+n_*.150*q+t_*.120], 10), np.interp(C_(0, 1, 10), [0, .4, 1], [.020, .034, .003]), 'crest', 'head', 9, flat=1.0)
    for s in (1, -1):               # swept fin on each side
        o = V(s*.372, .06, 1.52); k.ball(o, (.018, .052, .052), 'steel2', 'head', 18, 10); k.tube([o+V(s*.012, .040*math.cos(t), .040*math.sin(t)) for t in C_(0, 2*pi, 22, endpoint=False)], .0036, 'glow', 'head', 5, closed=True); k.ball(o+V(s*.012, 0, 0), (.012, .020, .020), 'glow', 'head', 12, 8)
        for j in range(3):
            E = spline([o+V(s*.006, .02, .03-.03*j), o+V(s*.05, .11, .13-.055*j), o+V(s*.065, .23-.02*j, .25-.10*j)], 12); G = [[p+V(0, -.022*v*(1-u)**.7, .022*v*(1-u)**.7) for v in (-1, 0, 1)] for u, p in zip(C_(0, .98, 12), E)]
            k.grid(G, 'steel2', 'head', thick=.010); k.tube([g[2] for g in G], .0030, 'glow', 'head', 5)
if BRAWL:
    R_ = np.random.default_rng(3)      # thick locks thrown up and back
    for el, n, up, w in ((60, 5, .20, .22), (36, 8, .17, .20), (12, 8, .10, .18)):
        for i in range(n):
            a = (i+.5)*360/n-180
            if abs(a) < (30 if el > 30 else 70): continue
            j = R_.uniform(-7, 7); lean = .82; hlock([(a+j, el, .02), (a*.98+j, el+10, .070), (a*lean+j, el+24, .09+up*.6), (a*lean*.8+j+8, min(el+34, 86), .10+up*1.1)], w, .5, root=.75, n=18)
    for a, up, l in ((-62, .13, -26), (-38, .19, -14), (-14, .25, -10), (10, .22, 12), (34, .24, 16), (60, .15, 26)): hlock([(a, 36, .030), (a, 48, .10), (a*1.02+l*.3, 60, .13+up*.5), (a*.95+l, 70, .11+up)], .165, .5, root=.75, n=18)
    for pts, w in ((((-6, 36, .03), (-14, 24, .062), (-26, 12, .066), (-40, 3, .058)), .125), (((14, 36, .03), (12, 24, .064), (4, 13, .068), (-8, 6, .062)), .115), (((34, 36, .03), (36, 24, .062), (32, 12, .064), (22, 5, .058)), .115), (((-34, 36, .03), (-46, 22, .058), (-58, 6, .056), (-62, -8, .048)), .12), (((52, 36, .03), (58, 22, .058), (62, 6, .056), (60, -10, .048)), .12),
        (((-72, 34, .03), (-78, 12, .056), (-80, -12, .056), (-72, -36, .046)), .125), (((74, 34, .03), (80, 12, .056), (82, -14, .056), (74, -38, .046)), .125), (((-96, 30, .03), (-100, 6, .05), (-102, -18, .055), (-98, -40, .07)), .15), (((96, 30, .03), (100, 6, .05), (102, -18, .055), (98, -40, .07)), .15)): hlock(pts, w, .45)
    for a in (-160, -120, 120, 160, 180): hlock([(a, 20, .02), (a, -2, .050), (a*.97, -26, .060), (a*.95, -40, .10)], .16, .45)
    CEN = HC; strip([[hp_(a, e, .050+.034*(1-float(smooth(abs(a), 50, 95)))+.006*math.cos((e-30)/6)) for e in C_(37, 24, 5)] for a in C_(-180, 180, 73)], 'head', .055)
    for s, l in ((1, .34), (-1, .25)):
        E = spline([hp_(176, 30, .05), hp_(180, 22, .12)+V(s*.05, 0, 0), hp_(180, 2, .17)+V(s*.10, 0, 0), hp_(180, -20, .13+l*.3)+V(s*.13, 0, -.07)], 14); strip([[p+V(.024*v*s, 0, .012*v) for v in C_(-1, 1, 5)] for p in E], 'head', .055, .0028, True)
CEN = V(0, 0, .6)
if BRAWL: warp(0, lambda p: p-V(0, 0, .070))      # no deep hood here to hide the neck

# ---------- body ----------
exec(part('body', 'def spinew', 'TF ='))
if FIRE or ARCHER: exec(part('body', 'TF ='))
else:
    if BRAWL: 
        k.lathe([(.62, .172, .140), (.76, .172, .140), (.86, .182, .148), (.96, .184, .144), (1.03, .150, .120), (1.09, .098, .088)], 'skin', spinew, nu=44); k.lathe([(1.00, .10, .09), (1.12, .088, .082), (1.24, .085, .08)], 'skin', 'chest', pts=6, nu=20)
        for s in (1, -1):
            k.ball((s*.066, -.118, .965), (.068, .040, .046), 'skin', 'chest', 18, 12)
            for z in (.850, .895): k.ball((s*.032, -.140, z), (.031, .016, .021), 'skin', 'spine', 12, 8)
    else: exec(part('body', 'TF =', 'bodyS.patch'))
    exec(part('body', 'def flatring', None, ('k.tube([Z(x, y, -.196', '0 and k.tube([Z(x, y, -.196'), *([('gem(V(X0, -.214, px(0, 347)[1]), .042, \'chest\'); ', '')] if BRAWL else [])))

# ---------- coats, capes, plates ----------
def cskw(th, v, s):
    q = float(smooth(v, 0, .75)); c = [('skirtF'+s, -.90), ('skirtS'+s, .15), ('skirtB', pi/2)]; o = {'hips': 1-q}
    if th <= c[0][1]: o[c[0][0]] = q; return o
    for (a, x), (b, y) in zip(c, c[1:]):
        if x <= th <= y: f = float(smooth(th, x, y)); o[a] = q*(1-f); o[b] = q*f; return o
    o['skirtB'] = q; return o
def cpanel(s, phi, v, hem, flare=1., lift=0.):
    z = lerp(.69, hem, v); e = (.69-z)/.48; f = math.radians(phi); fold = 1+.050*smooth(e, .15, 1)*math.sin(f*7.5+.4)*smooth(phi, 78, 110); r = lerp(.198, .336, max(e, 0)**.9)*fold*flare+lift; return V(s*r*math.sin(f)+X0, -.90*r*math.cos(f), z)
hemf = lambda *pts: (lambda f: float(np.interp(f, *zip(*pts))))
def coat(a0, a1, hem, mat='cloth', flare=1., lift=.010, nu=34, inner='lining', band=.085, side=0., tassel=None, seams=()):
    """open coat: hem is a function of the angle; an embroidered band runs along the hem and, side degrees wide, up the front edge"""
    for s, S in sides:
        PH = C_(a0, a1, nu); VV = C_(0, 1, 14); w = lambda phi, v: cskw(math.radians(phi)-pi/2, (.69-cpanel(s, phi, v, hem(phi), flare)[2])/.44, S)
        k.grid([[cpanel(s, f, v, hem(f), flare, lift) for v in VV] for f in PH], mat, lambda p, ij: w(PH[ij[0]], VV[ij[1]]), center=V(0, 0, .45), thick=.012, inner=inner, scale=2.6)
        if band:
            bv = lambda f, q: 1-q*band/(.69-hem(f)); F2 = C_(a0, a1, nu*2); strip([[cpanel(s, f, bv(f, q), hem(f), flare, lift+.006) for q in C_(0, 1, 5)] for f in F2], lambda p, ij: w(F2[ij[0]], bv(F2[ij[0]], ij[1]/4)), band)
        if side:
            U2 = C_(.03, 1-band/(.69-hem(a0)), 16); strip([[cpanel(s, a0+side*q, v, hem(a0+side*q), flare, lift+.0075) for q in C_(0, 1, 5)] for v in U2], lambda p, ij: w(a0+side*ij[1]/4, U2[ij[0]]), band*.8)
        if tassel:
            r_ = np.random.default_rng(4)
            for f in C_(*tassel, 24):
                p = cpanel(s, f, .97, hem(f), flare, .002); o_ = w(f, 1); q = .050+.050*r_.random(); o = r_.uniform(-.012, .016); k.tube([p+V(0, 0, .012), p+V(s*(.012+o*.4), 0, -q*.45), p+V(s*(.020+o), -.004, -q)], np.array([.0075, .0095, .0008]), 'tassel', const(o_), 5, flat=.45)
        for f in seams: L_ = C_(.08, 1-(band or 0)/(.69-hem(f))-.02, 12); k.tube([cpanel(s, f, v, hem(f), flare, lift+.003) for v in L_], .0032, 'glow', lambda p, ij: w(f, L_[ij[0]]), 5)
def cape(top, x0, hem, mat, back=.16, flare=.17, h=.085):
    def pt(u, v, o=0.): return V((x0+flare*v)*u*(1-.06*v), back+.10*v+.055*(1-u*u)*(.4+v)+.018*math.sin(u*9+1)*v+o, lerp(top, hem+.05*u*u, v))
    global CEN; w = lambda p, ij=None: (lambda b: {'chest': 1-b, 'skirtB': b+.001})(float(smooth(top-p[2], .20, .85)))
    k.grid([[pt(u, v) for v in C_(0, 1, 16)] for u in C_(-1, 1, 25)], mat, w, center=V(0, -.6, .7), thick=.012, inner='lining', scale=2.2)
    CEN = V(0, -.6, .7); H = h/(top-hem); strip([[pt(u, 1-H*q, .008) for q in C_(0, 1, 5)] for u in C_(-1, 1, 41)], w, h)
    for s in (1, -1): k.tube([pt(s, v, .003) for v in C_(0, 1, 14)], .0045, 'glow', w, 5); k.tube([pt(s*.80, v, .006) for v in C_(.02, 1-H, 14)], .0030, 'glowdim', w, 5)
    CEN = V(0, 0, .6); return pt
def pauldron(s, S, r, mat, layers=2, x=.185, z=1.005):
    for l in range(layers):
        c = V(s*(x+.045*l), 0, z-.060*l); q = r*(1-.10*l); A = C_(0, 2*pi, 33); E = C_(0, .56, 9)*pi; tilt = math.radians(46+16*l)
        def at(a, e, o=0.): d = V(math.sin(e)*math.cos(a), math.sin(e)*math.sin(a)*1.08, math.cos(e)*.80); return c+(q+o)*V(s*(d[2]*math.sin(tilt)+d[0]*math.cos(tilt)), d[1], d[2]*math.cos(tilt)-d[0]*math.sin(tilt))
        w = {'arm'+S: .70, 'chest': .30}; k.grid([[at(a, e) for e in E] for a in A], mat, const(w), cu=True, center=c, thick=.014); k.tube([at(a, E[-1]) for a in A[:-1]], .0075, 'leather3', const(w), 7, closed=True); k.tube([at(a, E[-1]*.86, .003) for a in A[:-1]], .0036, 'glow', const(w), 5, closed=True)
        if l == 0:       # sign on the plate
            for u in (0, 1, 2): t0 = u*2*pi/3; k.tube([at(t0+.9*q_, .60+.55*q_, .004) for q_ in C_(0, 1, 9)], [.0040*(1-.7*q_) for q_ in C_(0, 1, 9)], 'glow', const(w), 5)
if FIRE:
    exec(part('skirt'))
    for s, S in sides:      # stole over the robe, ending in flame points
        P = spline([V(s*.118, -.205, 1.035), V(s*.112, -.198, .95), V(s*.100, -.196, .84), V(s*.104, -.206, .74), V(s*.128, -.262, .58), V(s*.146, -.300, .42)], 30)
        sw = lambda p, ij=None: (lambda a, b: {'chest': a, 'spine': (1-a)*(1-b), 'skirtF'+S: b*(1-a)+.001})(float(smooth(p[2], .80, .95)), float(smooth(.76-p[2], 0, .26)))
        strip([[p+V(.034*v, .010*abs(v)*0+s*v*.010, 0) for v in C_(-1, 1, 5)] for p in P], sw, .068)
        for j, (dx, l) in enumerate(((-.024, .055), (0, .095), (.024, .060))): e = P[-1]+V(dx, 0, 0); k.tube([e+V(0, 0, .008), e+V(.006, -.003, -l*.45), e+V(-.003, -.004, -l)], [.012, .015, .001], 'flame', sw, 8, flat=.5)
if ARCHER:
    coat(9, 180, hemf((9, .50), (40, .36), (80, .46), (120, .40), (180, .36)), side=8, tassel=(46, 100), seams=(60,)); coat(20, 180, hemf((20, .62), (60, .52), (120, .55), (180, .50)), 'leather', 1.04, .024, band=0, inner='leather3'); pt = cape(1.03, .15, .42, 'felt', .165, .11)
    # quiver low across the back
    a, b = V(.21, .335, .54), V(-.04, .345, .96); d = unit(b-a); k.tube([a, lerp(a, b, .08), lerp(a, b, .9), b], [.042, .056, .064, .064], 'leather', 'chest', 16)
    for q, r in ((.10, .062), (.80, .070), (.97, .070)): k.tube([lerp(a, b, q-.025), lerp(a, b, q+.025)], r, 'leather3', 'chest', 16)
    e1 = unit(np.cross(d, V(0, 1, 0))); e2 = np.cross(d, e1)
    for q in (.17, .73): k.tube([lerp(a, b, q)+(e1*math.cos(t)+e2*math.sin(t))*(.060+.005*q) for t in C_(0, 2*pi, 24, endpoint=False)], .0036, 'glow', 'chest', 5, closed=True)
    for i in range(6):
        o = e1*.034*math.cos(i*1.05)+e2*.034*math.sin(i*1.05); t_ = b+o+d*(.10+.025*(i % 2)); k.tube([b+o-d*.05, t_], .005, 'wood', 'chest', 5); k.tube([t_-d*.085, t_-d*.006], .0065, 'glow', 'chest', 5)
        for q in (0, 1): k.grid([[t_-d*(.080*u)+(e1 if q else e2)*.022*v*(1-.4*u) for v in (-1, 0, 1)] for u in (0, .5, 1)], 'embroid', 'chest', thick=.004)
    pauldron(-1, 'R', .118, 'leather', 2)
if WAR:
    coat(24, 180, hemf((24, .42), (60, .34), (110, .36), (180, .28)), 'cloth', .96, .006, tassel=(50, 100)); 
    # tabard
    TB = lambda u, v: (lambda f: cpanel(1 if u >= 0 else -1, f, v, .24+.07*abs(u), .99, .022))(abs(u)*25); tw = lambda p, ij=None: (lambda b: {'hips': 1-b, 'skirtFL': b*(.5+.5*float(np.clip(p[0]/.06, -1, 1)))+.0005, 'skirtFR': b*(.5-.5*float(np.clip(p[0]/.06, -1, 1)))+.0005})(float(smooth(.69-p[2], 0, .34)))
    U_ = C_(-1, 1, 21); k.grid([[TB(u, v) for v in C_(0, 1, 14)] for u in U_], 'blue', tw, center=V(0, 0, .45), thick=.010, inner='lining', scale=2.6)
    off = V(0, -.006, 0); strip([[TB(u, 1-q*.17)+off for q in C_(0, 1, 5)] for u in C_(-1, 1, 31)], tw, .075)
    for s in (1, -1): strip([[TB(s*(1-.30*q), v)+off for q in C_(0, 1, 5)] for v in C_(.03, .83, 16)], tw, .050)
    k.tube([TB(u, v)+off for u, v in ((0, .55), (.13, .62), (0, .71), (-.13, .62))], .0042, 'glow', tw, 6, closed=True); [k.tube([TB(u*.26, c_-.055*(1-abs(u)))+off for u in C_(-1, 1, 9)], .0042, 'glow', tw, 6) for c_ in (.40, .50)]
    for s, S in sides:       # plates over the thighs
        for a in (52, 88, 126):
            G = lambda u, v, o=0.: cpanel(s, a+(v-.5)*34*(1-.15*u), .04+u, .48+.05*(2*v-1)**2, 1.05, .030+o); w = cskw(math.radians(a)-pi/2, .8, S); k.grid([[G(u, v) for v in C_(0, 1, 9)] for u in C_(0, .92, 8)], 'steel', const(w), center=V(0, 0, .5), thick=.014)
            for g, m, r in ((0, 'leather3', .0065), (.14, 'glow', .0032)): k.tube([G(u, v, .002) for u, v in [(u, g) for u in C_(.02, .92-g*.7, 6)]+[(.92-g*.7, v) for v in C_(g+.08, .92-g, 7)]+[(u, 1-g) for u in C_(.92-g*.7, .02, 6)]], r, m, const(w), 6)
    def plate(u, v): t = lerp(-1.45, 1.45, u); z = lerp(.815, 1.045, v); r = np.interp(z, [.815, .90, .98, 1.045], [.180, .205, .205, .165]); return V(r*1.08*math.sin(t), -r*.92*math.cos(t)-.016*math.exp(-(t/.25)**2)*math.sin(pi*v), z)
    PF = len(k.f); k.grid([[plate(u, v) for v in C_(0, 1, 14)] for u in C_(0, 1, 33)], 'steel', spinew, center=V(0, 0, .92), thick=.014); plS = Surface(k, PF, len(k.f)); k.grid([[plate(u, v)*V(1, -1, 1) for v in C_(0, 1, 14)] for u in C_(0, 1, 33)], 'steel', spinew, center=V(0, 0, .92), thick=.014)
    for m in (lambda p: p, flipx):       # the mage's front bands, engraved
        plS.patch(m([(353.5, 352), (353, 376), (352, 398)]), m([(333, 352), (332, 376), (327, 398)]), 'picture', .004, 16, 6); plS.line(m([(352.5, 354), (352, 376), (351.5, 397)]), .0034, 'glow', .005); plS.line(m([(334, 354), (334.5, 376), (330, 397)]), .0034, 'glow', .005)
        plS.line(m([(322, 392), (316, 372), (302, 356), (292, 350)]), .0034, 'glow', .004); plS.line(m([(314, 394), (306, 378), (296, 368)]), .0026, 'glowdim', .004)
    k.tube([plate(u, 0)+V(0, 0, .003) for u in C_(0, 1, 33)], .0075, 'leather3', spinew, 7)
    for s, S in sides: pauldron(s, S, .140, 'steel', 2, .200, .990)
    cape(1.03, .17, .22, 'felt', .18, .15)
if BRAWL:
    coat(16, 180, hemf((16, .52), (45, .42), (90, .48), (180, .40)), side=9, tassel=(46, 104), seams=(70,))
    VG_ = lambda s, u, v, o=0.: V(s*(.198+.014*math.sin(pi*v)+o)*math.sin(lerp(.66, pi, u)), -(.160+.012*math.sin(pi*v)+o)*math.cos(lerp(.66, pi, u)), lerp(.75, 1.050-.02*abs(math.cos(lerp(.66, pi, u))), v))
    for s, S in sides:       # open waistcoat with an embroidered edge
        k.grid([[VG_(s, u, v) for v in C_(0, 1, 9)] for u in C_(0, 1, 19)], 'cloth', spinew, center=V(0, 0, .9), thick=.014, inner='lining', scale=2.6); strip([[VG_(s, .20*q, v, .006) for q in C_(0, 1, 5)] for v in C_(0, 1, 14)], spinew, .055); pauldron(s, S, .112, 'leather', 1, .180, 1.0)
    # cowl: a hood pushed back onto the shoulders
    def cowl(t, v): b = .5-.5*math.cos(t); a = v*pi*1.15-.25; r = lerp(.150, .185, b); h = lerp(.050, .085, b); return V((r+.05-h*math.cos(a))*math.sin(t)*1.02, -(r+.012*(1-b)-h*math.cos(a)*1.0)*math.cos(t)+.035*b, 1.075+.035*b+h*(.95*math.sin(a))-.045*(1-b)**2+.010*math.sin(t*5)*math.sin(a))
    CT = C_(0, 2*pi, 61); k.grid([[cowl(t, v) for v in C_(0, 1, 13)] for t in CT], 'felt', 'chest', cu=True, center=V(0, 0, .95), thick=.012, inner='lining', scale=2.6); k.tube([cowl(t, 1)+V(0, 0, 0) for t in CT[:-1]], .0050, 'glow', 'chest', 6, closed=True); k.tube([cowl(t, .62)*V(1.012, 1.012, 1.002) for t in CT[:-1]], .0032, 'glow', 'chest', 5, closed=True)

# ---------- legs and boots ----------
exec(part('legs'))
A_ = C_(0, 2*pi, 30, endpoint=False)
for s, S in sides:
    def legw(p, i=None):
        z = p[2]; a = smooth(z, .28, .38); f = 1-smooth(z, .07, .13); return {'thigh'+S: a, 'shin'+S: (1-a)*(1-f), 'foot'+S: (1-a)*f}
    x = s*.137+X0; rg = lambda z, r, t, m, tilt=0.: k.tube([V(x+r*math.cos(a), r*1.05*math.sin(a), z+tilt*math.sin(a)) for a in A_], t, m, legw, 6, closed=True)
    if ARCHER:
        k.lathe([(.185, .068, .072), (.24, .076, .079), (.30, .084, .087), (.325, .090, .092)], 'boot', legw, (x-s*.002, 0), 28, thick=.010, pts=10); rg(.325, .092, .0055, 'glow'); rg(.235, .080, .0070, 'leather3', .006); rg(.285, .086, .0070, 'leather3', -.006)
    if WAR:
        k.lathe([(.135, .066, .072), (.20, .074, .080), (.28, .086, .090), (.335, .088, .092)], 'steel', legw, (x-s*.002, -.002), 28, thick=.012, pts=12); rg(.335, .090, .0050, 'glow'); k.ball((x, -.074, .355), (.052, .034, .046), 'steel2', 'shin'+S, 18, 12); k.ball((x, -.104, .355), (.013, .010, .013), 'glow', 'shin'+S, 10, 8)
        for e in (-1, 1): k.tube([V(x+e*.028, -.070, .150), V(x+e*.030, -.084, .22), V(x+e*.012, -.092, .305)], .0034, 'glow', legw, 5)
        k.ball((x, -.075, .070), (.060, .086, .050), 'steel', 'foot'+S, 24, 14, shape=lambda P: np.where(np.arange(3) == 2, np.maximum(P, -.3), P))
    if BRAWL:
        k.lathe([(.225, .070, .072), (.25, .094, .096), (.32, .106, .108), (.45, .108, .108), (.60, .098, .100)], 'pants', legw, (x-s*.006, 0), 30, pts=22, fold=lambda th, t: 1+.030*np.sin(th*6+t*5)*(1-t)*smooth(t, 0, .2), scale=2.6); rg(.222, .076, .0050, 'glow')
        for j in range(4): rg(.105+.026*j, .064+.003*j, .0125, 'wrap', .006*(-1)**j)

# ---------- arms and hands ----------
D = unit(V(.62, -.10, -.76))
def grip_hand(s, S, at, hand):
    a = C_(0, 2*pi, 17); prof = [(-.006, .024, .022), (.020, .026, .022), (.040, .033, .024), (.060, .036, .025), (.078, .034, .022), (.090, .029, .016), (.095, .001, .001)]; k.grid([[at(d, y*math.cos(t), n*math.sin(t)) for t in a] for d, y, n in prof], hand, 'hand'+S, cv=True, center=at(.045, 0, 0))
    for y, L in ((-.024, .062), (-.008, .068), (.008, .066), (.023, .056)):       # fingers closed around a grip
        P_ = [V(.074, y, .001)]; g_ = .25
        for l in (.42, .33, .25): P_.append(P_[-1]+L*l*V(math.cos(g_), 0, math.sin(g_))); g_ += .95
        k.tube(spline([at(*p) for p in P_], 9), np.array([.0125, .0130, .0128, .0124, .0122, .0118, .0112, .0100, .0060]), hand, 'hand'+S, 9)
    k.tube(spline([at(.026, -.018, .008), at(.046, -.036, .022), at(.066, -.034, .036), at(.080, -.020, .044)], 8), np.array([.0140, .0144, .0140, .0132, .0126, .0116, .0096, .0050]), hand, 'hand'+S, 9)
if FIRE: exec(part('arms', None, None, ("    a = np.linspace(0, 2*pi, 17); prof", "    if S == 'R': grip_hand(s, S, at, 'skin'); continue\n    a = np.linspace(0, 2*pi, 17); prof")))
for s, S in sides:
    M = V(s, 1, 1); C = spline([V(.130, 0, 1.005), V(.200, -.005, .925), V(.290, -.022, .845), V(.370, -.040, .775), V(.440, -.058, .715)], 26); q_ = C_(0, 1, 26); w = 'hand'+S; fw = 'fore'+S
    N_ = unit(np.cross(D, V(0, 1, 0))); N_ = N_ if N_[0] < 0 else -N_; Y_ = unit(np.cross(N_, D)); Y_ = Y_ if Y_[1] > 0 else -Y_; w0 = V(.436, -.060, .722); at = lambda d, y, n: (w0+D*d+Y_*y+N_*n)*M; grip = at(.090, 0, .024)
    if not FIRE:
        def armw(p, ij): q = q_[ij[0]]; c = 1-smooth(q, 0, .18); e = smooth(q, .42, .60); return {'chest': float(c*.6), 'arm'+S: float((1-c*.6)*(1-e)), 'fore'+S: float((1-c*.6)*e)}
        fdir = unit(C[-1]-C[-6]); u1 = unit(np.cross(fdir, V(0, 1, 0))); u2 = np.cross(fdir, u1); T_ = unit(np.gradient(C, axis=0)); cir = lambda c, r, a: (c+(u1*math.cos(a)+u2*math.sin(a))*r)*M
        ring = lambda c, r, m, t=.008, w=fw, n=7: k.tube([cir(c, r, a) for a in C_(0, 2*pi, 26, endpoint=False)], t, m, w, n, closed=True)
        rr = dict(archer=[.058, .064, .056, .044, .040], warrior=[.064, .070, .058, .050, .046], brawler=[.066, .074, .060, .062, .050])[KIND]; k.tube(C*M, np.interp(q_, [0, .25, .5, .75, 1], rr), 'skin' if BRAWL else 'cloth', armw, 18)
        CEN = C[17]*M
        def cuff(i0, i1, r0, r1, h):      # embroidered band around the arm
            strip([[cir(lerp(C[i0], C[i1], q), lerp(r0, r1, q), a) for q in C_(0, 1, 5)] for a in C_(0, 2*pi, 33)], fw, h, .0036)
        if ARCHER:       # flared half sleeve over a leather bracer
            fl = C_(0, 1, 9); mid = C[8:17]; k.grid([[(mid[j]+(u1*math.cos(a)+u2*math.sin(a)*1.05)*lerp(.060, .094, q**1.4)+V(0, 0, -.020*q*q))*M for j, q in enumerate(fl)] for a in C_(0, 2*pi, 33)], 'cloth', lambda p, ij: armw(p, (8+ij[1],)), cu=True, center=C[12]*M, thick=.010, inner='lining', scale=2.6)
            strip([[(mid[8-j]+(u1*math.cos(a)+u2*math.sin(a)*1.05)*(lerp(.060, .094, fl[8-j]**1.4)+.005)+V(0, 0, -.020*fl[8-j]**2))*M for j in (0, .75, 1.5, 2.25, 3) for j in [int(round(j))]] for a in C_(0, 2*pi, 33)], fw, .055, .0036)
            k.tube([p*M for p in C[15:26]], C_(.056, .048, 11), 'leather', fw, 18); ring(C[25], .049, 'glow', .0045); ring(C[21], .052, 'leather3', .006)
        if WAR:
            k.tube([p*M for p in C[13:26]], np.interp(C_(0, 1, 13), [0, .25, 1], [.070, .074, .056]), 'steel', fw, 20); ring(C[13], .073, 'leather3', .0075); cuff(16, 21, .0755, .069, .055); ring(C[25], .058, 'glow', .0045)
        if BRAWL:
            for j in range(6): ring(C[11+j], .066-.002*j, 'wrap', .0115)
            for t0 in (0, pi):       # glowing marks winding down the upper arm
                E = [(C[i]+(u1*math.cos(t0+i*.42)+u2*math.sin(t0+i*.42))*(np.interp(q_[i], [0, .25, .5], rr[:3])+.001))*M for i in range(3, 11)]; k.tube(spline(E, 24), np.interp(C_(0, 1, 24), [0, .3, 1], [.0012, .0042, .0012]), 'glow', lambda p, ij: armw(p, (3+int(ij[0]/23*7),)), 5)
            # rune gauntlets
            c = at(.085, 0, 0); Rm_ = np.array([Y_*M, N_*M, D*M]).T; k.tube([at(-.085, 0, 0), at(-.045, 0, 0), at(.0, 0, 0), at(.045, 0, 0)], [.078, .092, .088, .078], 'steel', w, 20); CEN = at(-.03, 0, 0)
            strip([[at(lerp(-.072, -.012, q), .0955*math.cos(a), .0955*math.sin(a)) for q in C_(0, 1, 5)] for a in C_(0, 2*pi, 33)], w, .055); k.ball(c, (.108, .096, .092), 'steel', w, 26, 18, R=Rm_, shape=lambda P: np.sign(P)*np.abs(P)**.80)
            for j in range(4):
                y = (j-1.5)*.050; k.ball(at(.158, y, -.010), (.027, .040, .034), 'steel2', w, 14, 10, R=Rm_); k.ball(at(.186, y, -.010), (.014, .024, .012), 'glow', w, 10, 7, R=Rm_)
            k.ball(at(.085, -.075, .070), (.036, .034, .062), 'steel2', w, 16, 12, R=Rm_); gc = at(.070, 0, -.093); k.ball(gc, (.034, .012, .034), 'glow', w, 14, 9, R=np.array([Y_*M, N_*M, D*M]).T); continue
        grip_hand(s, S, at, 'glove')
    vring = lambda z, r, t, m: k.tube([grip+V(r*math.cos(a), .0+r*math.sin(a), z) for a in C_(0, 2*pi, 18, endpoint=False)], t, m, w, 6, closed=True)
    if FIRE and S == 'R':      # staff: dark wood with a caged ember
        k.tube(spline([grip+V(0, .01, -.385), grip+V(0, 0, -.20), grip, grip+V(.004, 0, .40), grip+V(0, .01, .74)], 26), np.interp(C_(0, 1, 26), [0, .2, .6, 1], [.013, .018, .017, .021]), 'wood', w, 10)
        for z, r in ((-.09, .021), (.10, .021), (.62, .025)): vring(z, r, .0070, 'leather3'); vring(z+.016, r, .0032, 'glow')
        E = [grip+V(.0205*math.cos(t*9), .0205*math.sin(t*9), lerp(.13, .60, t)) for t in C_(0, 1, 60)]; k.tube(E, .0030, 'glow', w, 5); o = grip+V(0, .01, .885); k.ball(o, .062, 'ember', w, 18, 12)
        for j in range(5):
            t = j*2*pi/5+.4; q = V(math.cos(t), math.sin(t), 0); E = spline([o+V(0, 0, -.16)+q*.014, o+V(0, 0, -.09)+q*.080, o+q*.110+V(0, 0, .01), o+q*.072+V(0, 0, .105), o+q*.050+V(0, 0, .19)], 16); k.tube(E, np.interp(C_(0, 1, 16), [0, .4, 1], [.015, .018, .002]), 'metal', w, 8); k.tube(E[2:-3]+q*.016, .0030, 'glow', w, 5)
    if ARCHER and S == 'L':        # recurve bow, string towards the archer
        L_ = spline([V(0, .205, .66), V(0, .115, .60), V(0, .010, .42), V(0, -.050, .20), V(0, -.026, 0), V(0, -.050, -.20), V(0, .010, -.42), V(0, .115, -.60), V(0, .205, -.66)], 48)+V(0, .012, 0); t = C_(-1, 1, 48); k.tube(grip+L_, .011+.014*(1-np.abs(t))**.6, 'wood', w, 10, flat=1.25); Tt = unit(np.gradient(L_, axis=0)); Nn = np.stack([0*t, -Tt[:, 2], Tt[:, 1]], 1); Nn = Nn*np.sign(-Nn[:, 1:2])
        for x_ in (1, -1):
            for i0, i1 in ((3, 20), (28, 45)): k.tube([grip+L_[i]+V(x_*(.012+.014*(1-abs(t[i]))**.6)*1.02, 0, 0) for i in range(i0, i1)], .0032, 'glow', w, 5)
        for z in (.16, -.16, .47, -.47): j = int(np.argmin(np.abs(L_[:, 2]-z))); k.tube([grip+L_[j]+V(.023*math.cos(a_), .023*math.sin(a_), 0) for a_ in C_(0, 2*pi, 16, endpoint=False)], .0080, 'metal', w, 6, closed=True)
        for e in (1, -1): k.tube(spline([grip+V(0, -.028, .24*e), grip+V(0, -.090, .32*e), grip+V(0, -.082, .44*e)], 10), np.interp(C_(0, 1, 10), [0, .3, 1], [.014, .016, .001]), 'metal', w, 7, flat=.5)
        k.tube([grip+V(0, .125, .585), grip+V(0, .128, 0), grip+V(0, .125, -.585)], .0040, 'glow', w, 5); k.tube([grip+V(0, -.014, -.075), grip+V(0, -.014, .075)], .026, 'leather3', w, 10)
    if WAR and S == 'R':       # rune sword pointing ahead
        f = unit(V(0, -1, .10)); up = V(0, .10, 1); sd = V(1, 0, 0); k.tube([grip-f*.12, grip+f*.055], .0165, 'leather3', w, 10); k.ball(grip-f*.145, .028, 'metal', w, 14, 10); k.ball(grip-f*.168, .014, 'glow', w, 10, 8)
        k.tube(spline([grip+f*.105+up*.150, grip+f*.070+up*.06, grip+f*.070-up*.06, grip+f*.105-up*.150], 14), np.interp(C_(-1, 1, 14), [-1, 0, 1], [.012, .024, .012]), 'metal', w, 10); k.ball(grip+f*.075, (.030, .030, .032), 'glow', w, 14, 10)
        T_ = C_(0, 1, 18); hw = np.interp(T_, [0, .12, .75, .90, 1], [.058, .052, .062, .046, .001]); k.grid([[grip+f*(.09+.86*t_)+up*h*c_+sd*e_ for c_, e_ in ((1, 0), (.42, .013), (0, .008), (-.42, .013), (-1, 0), (-.42, -.013), (0, -.008), (.42, -.013), (1, 0))] for t_, h in zip(T_, hw)], 'blade', w, cv=True, center=grip+f*.5)
        for e_ in (1, -1):
            k.tube([grip+f*.14+sd*.0125*e_, grip+f*.80+sd*.0125*e_], [.0070, .0020], 'glow', w, 6)
            for j in range(5): b = grip+f*(.22+.105*j)+sd*.0125*e_; k.tube([b+up*.026-f*.018, b, b-up*.026-f*.018], .0032, 'glow', w, 5)
    if WAR and S == 'L':        # shield with an embroidered ring, facing out
        c = C[19]+V(.075, -.060, .010); n_ = unit(V(.80, -.60, .05)); r1 = unit(np.cross(V(0, 0, 1), n_)); r2 = np.cross(n_, r1); sh = lambda a_, q, o=0.: (lambda x_, y_: c+r1*x_+r2*y_+n_*(.055*(1-q*q)+o))(.215*q*math.cos(a_), q*(.235*math.sin(a_) if math.sin(a_) > 0 else .330*math.sin(a_)*(1-.10*math.cos(a_)**2)))
        A2 = C_(0, 2*pi, 49); k.grid([[sh(a_, q) for q in C_(.001, 1, 12)] for a_ in A2], 'steel', fw, cu=True, center=c-n_*.2, thick=.022, inner='wood'); k.tube([sh(a_, 1) for a_ in A2[:-1]], .0150, 'metal', fw, 8, closed=True); CEN = c-n_*.2; strip([[sh(a_, q, .005) for q in C_(.93, .66, 5)] for a_ in A2], fw, .075)
        for a_ in C_(0, 2*pi, 6, endpoint=False)+pi/2: k.tube([sh(a_, .24, .004), sh(a_+.10, .40, .006), sh(a_, .58, .004)], [.003, .008, .001], 'glow', fw, 6)
        k.ball(c+n_*.055, (.044, .044, .044), 'metal', fw, 18, 12); k.ball(c+n_*.088, (.026, .026, .026), 'glow', fw, 14, 10)
if BRAWL:      # marks on chest and belly
    for s in (1, -1):
        for L_ in ([(.012, 1.005), (.050, .985), (.096, .975)], [(.010, .935), (.044, .925), (.085, .915), (.100, .940)], [(.008, .870), (.040, .872), (.070, .885)]):
            P_ = spline([V(s*x, 0, z) for x, z in L_], 14); T3 = []
            for p in P_: T3.append(V(p[0], -max(.146*math.sqrt(max(0, 1-(p[0]/.186)**2)), .118+.040*math.sqrt(max(0, 1-((abs(p[0])-.066)/.068)**2-((p[2]-.965)/.046)**2)), .140+.016*math.sqrt(max(0, 1-((abs(p[0])-.032)/.031)**2-min(((p[2]-.895)/.021)**2, ((p[2]-.850)/.021)**2)))if abs(abs(p[0])-.032) < .031 else 0)-.001, p[2]))
            k.tube(T3, np.interp(C_(0, 1, 14), [0, .3, 1], [.0014, .0042, .0012]), 'glow', spinew, 5)

# ---------- materials: the mage's, with the cyan turned into each champion's own colour ----------
Q = dict(   # glow in texture space, glow as light, cloth, hood, lining, dark layer, inlay, tassel, hair dark/light, skin, steel tint
  fire=((1., .50, .10), (1., .24, .02), (.74, .55, .49), (.94, .66, .56), (.30, .075, .035), (.045, .014, .012), (.62, .13, .03), (.150, .045, .030), (.40, .11, .08), (.98, .66, .46), (1.04, .92, .88), (.80, .66, .66)),
  archer=((.42, 1., .34), (.16, .95, .12), (.57, .64, .50), (.63, .77, .57), (.045, .19, .075), (.012, .032, .018), (.10, .38, .12), (.045, .110, .055), (.34, .29, .18), (.92, .85, .64), (1.02, .98, .92), (.88, 1., .90)),
  warrior=((1., .80, .34), (1., .55, .08), (.61, .63, .72), (.58, .63, .77), (.075, .095, .24), (.014, .019, .046), (.105, .145, .32), (.055, .068, .150), (.24, .19, .22), (.74, .62, .56), (1., .93, .87), (.94, .95, 1.)),
  brawler=((1., .27, .25), (1., .055, .060), (.68, .58, .63), (.84, .70, .75), (.24, .035, .075), (.034, .012, .026), (.50, .045, .080), (.120, .035, .060), (.18, .09, .15), (.66, .45, .50), (.96, .84, .77), (1., .90, .94)))[KIND]
GT, GL, CLO, FEL, LIN, NAV, INL, TAS, H0, H1, SKN, STE = (np.array(q) for q in Q); T3 = tuple
turn = lambda a, k_=.55: np.clip(GT*a[..., 1:2]+a[..., :1]*k_, 0, 1)      # cyan light to own colour, its white core stays bright
tone, nrm = tx.cloth(); clothN = tx.save('cloth_n', nrm, TEX+'/cloth_n.png', True); tint = lambda n, c: tx.save(n, tone[..., None]*c, TEX+f'/{n}.png')
big = np.clip(np.stack([RF.up(REF[..., c], 2) for c in range(3)], -1), 0, 1); gray = big.mean(-1, keepdims=True); pictC = tx.save('pict_c', (gray*.55*(INL/INL.max()*.55+.45))[::-1], TEX+'/pict_c.png')
M3 = MASK[..., None]; soft = np.clip(RF.blur(MASK, 4.), 0, 1)[..., None]; lvl3 = RF.up(np.clip((REF[..., 1]+REF[..., 2])/2-.30*REF[..., 0]-.40, 0, 1), 3)[..., None]; g3 = np.clip(RF.up(REF[..., 1]-.55*REF[..., 0], 3), 0, 1); crown = np.clip((g3-.36)/.24, 0, 1)[..., None]**1.4*(np.arange(2100) < 460)[:, None, None]
pictE = tx.save('pict_e', turn(np.clip(M3*np.array((.22, .90, 1.))+soft*np.array((.0, .16, .28))+lvl3*np.array((.06, .32, .44))+crown*np.array((.22, .75, .90)), 0, 1))[::-1], TEX+'/pict_e.png')
rec = RF.rectify(MASK, [(352, 470), (346.5, 543), (289, 607.5), (250, 562)], [(337, 470), (323, 524), (293, 562), (262, 540)], 3)[..., None]
trimC = tx.save('trim_c', (.12+INL*.40+rec*GT*.4)[::-1], TEX+'/trim_c.png'); trimE = tx.save('trim_e', turn(rec*np.array((.22, .90, 1.)))[::-1], TEX+'/trim_e.png')
gemE = tx.save('gem_e', turn(tx.gem2()), TEX+'/gem_e.png'); eyeE = tx.save('eye_e', turn(tx.eye(), .42), TEX+'/eye_e.png'); ht = np.clip((tx.hair()[..., :1]-.17)/.67, 0, 1.1); hairC = tx.save('hair_c', H0*(1-ht)+H1*ht, TEX+'/hair_c.png')
fc = tx.face(); fg = fc.mean(-1, keepdims=True); faceC = tx.save('face_c', (fc*.72+fg*.28)*SKN, TEX+'/face_c.png'); flameC = tx.save('flame_c', (lambda t: GT*(1-t)+np.array((.50, .05, .02))*t)(C_(0, 1, 128)[None, :, None]*np.ones((8, 1, 1))), TEX+'/flame_c.png')
exec(part('materials', 'def material', 'MT = dict'))
g = float(GT.mean()); MT = dict(cloth=dict(img=tint('cloth_c', CLO), nimg=clothN, rough=.92, ns=.8), felt=dict(img=tint('felt_c', FEL), nimg=clothN, rough=.95, ns=.9), lining=dict(img=tint('lining_c', LIN), rough=.95), navy=dict(col=T3(NAV), rough=.8), blue=dict(col=T3(INL), nimg=clothN, ns=.4, rough=.8), pants=dict(col=T3(NAV*2.0+.012), nimg=clothN, ns=.6, rough=.9),
  leather=dict(col=T3(.024+NAV*.45), rough=.72), leather3=dict(col=T3(.070+NAV*.55), rough=.65), seam=dict(col=T3(.035+NAV*.4), rough=.8), embroid=dict(col=T3(.30+INL*.06), rough=.7), tassel=dict(col=T3(TAS), rough=.85), wood=dict(col=(.085, .048, .040), rough=.55),
  boot=dict(col=T3(.014+NAV*.25), rough=.30), metal=dict(col=T3(np.array((.34, .36, .44))*STE), rough=.35, metal=.8), steel=dict(col=T3(np.array((.27, .285, .35))*STE), rough=.48, metal=.45), steel2=dict(col=T3(np.array((.40, .42, .50))*STE), rough=.42, metal=.55), blade=dict(col=(.42, .45, .55), rough=.28, metal=.75), bone=dict(col=(.72, .70, .74), rough=.45), wrap=dict(col=(.42, .38, .39), rough=.9), glove=dict(col=T3(.030+NAV*.4), rough=.6),
  skin=dict(col=T3(np.array((.72, .46, .42))*SKN), rough=.6), face=dict(img=faceC, rough=.72), hair=dict(img=hairC, rough=.42), crest=dict(img=tint('crest_c', np.array((.62, .68, .86))), rough=.6), hairdark=dict(col=T3(H0**2.2*1.3), rough=.7), lash=dict(col=T3(NAV*.9), rough=.8),
  picture=dict(img=pictC, eimg=pictE, es=1.25, rough=.7), trim=dict(img=trimC, eimg=trimE, es=1.0, rough=.7), gem=dict(col=T3(GL*.12), eimg=gemE, es=1.4, rough=.3), eye=dict(col=T3(GL*.08), eimg=eyeE, es=1.35, rough=.35),
  glow=dict(col=T3(GL*.12), em=T3(GL), es=1.35, rough=.5), glowdim=dict(col=T3(GL*.10+.01), em=T3(GL*.45), es=.6, rough=.6), ember=dict(col=T3(GL*.3), em=T3(GL*.8+.18), es=2.2, rough=.4), flame=dict(col=T3(GL*.2), eimg=flameC, es=.9, rough=.6))

exec(part('materials', "me = bpy.data.meshes.new('Mage')").replace("'Mage'", 'NAME'))
exec(part('baked')); exec(part('armature'))
