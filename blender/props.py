import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import *
from sdf import Soft
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'props.json')
MT = dict(stone=((.62, .59, .55), 0, .30), stone2=((.40, .39, .43), 0, .30), pale=((.78, .75, .69), 0, .25), moss=((.36, .52, .10), 0, .45), wood=((.46, .28, .14), 0, .35), bark=((.30, .20, .13), 0, .4), bark2=((.36, .23, .14), 0, .35), iron=((.13, .14, .18), 0, .3), rust=((.55, .34, .20), 0, .35),
          leaf=((.27, .50, .12), 0, .30), leaf2=((.15, .36, .11), 0, .30), leafy=((.46, .62, .15), 0, .28), pine=((.10, .33, .20), 0, .30), snow=((.86, .92, .98), 0, .08), petal=((.95, .55, .70), 0, .1), petal2=((.98, .95, .90), 0, .1), petal3=((.45, .55, .95), 0, .1),
          cloth=((.72, .16, .15), 0, .2), canvas=((.82, .70, .50), 0, .25), bone=((.82, .77, .64), 0, .25), gold=((.90, .62, .16), 0, .25), fire=((1., .45, .10), 1), ember=((1., .20, .04), .7), ice=((.20, .72, 1.), 1), icedark=((.16, .74, .96), .50, .15), sand=((.70, .52, .36), 0, .28), sand2=((.55, .39, .28), 0, .28), basalt=((.26, .28, .42), 0, .35), teal=((.10, .95, .80), 1), violet=((.24, .07, .34), 0, .2), yellow=((1., .74, .08), 0, .1), rune=((.25, .72, 1.), .9), red=((1., .10, .04), 1), candle=((.90, .84, .68), 0, .1), dirt=((.42, .55, .16), 0, .4))
P = {}
def prop(f): k = Kit(); f(k); P[f.__name__] = k
def ring(k, z, r, n, size, mat, seed=0, gap=0):
    for i in range(n):
        if gap and (i*7+seed) % gap == 0: continue
        a = 2*pi*i/n; block(k, V(math.cos(a)*r, math.sin(a)*r, z), size, mat, R=rot(('Z', math.degrees(a))), seed=seed+i, cuts=1)
@prop
def coffin(k):
    block(k, (0, 0, .28), (1.0, 2.1, .56), 'stone2', seed=31, cuts=4, bev=.04); block(k, (.12, .05, .66), (1.12, 2.2, .18), 'stone', R=rot(('Z', 6)), seed=32, cuts=4, bev=.05); block(k, (.12, .05, .78), (.12, 1.5, .06), 'pale', R=rot(('Z', 6)), wear=.006); block(k, (.10, .42, .78), (.62, .12, .06), 'pale', R=rot(('Z', 6)), wear=.006)
def wallrows(k, W, H, gap, seed, top=None, th=.62):
    r = random.Random(seed); z = 0; row = 0
    while z < H-.05:
        h = .36 if row else .42; x = -W/2-(.35 if row % 2 else 0)
        while x < W/2-.02:
            w = r.uniform(.55, .95); a, b = max(x, -W/2), min(x+w, W/2); mid = (a+b)/2
            if b-a > .12 and (top is None or z+h*.5 < top(mid)): block(k, (mid, r.uniform(-.03, .03), z+h/2), (b-a-.025, th+(.14 if row == 0 else 0)+r.uniform(-.03, .03), h-.025), r.choice(['stone', 'stone', 'stone2']), seed=r.randrange(999), cuts=1, bev=.035, wear=.014)
            x += w
        z += h; row += 1
    block(k, (0, 0, min(H, 1.0)/2), (W-.1, th*.6, min(H, 1.0) if top else H-.1), 'iron', wear=0, cuts=0)
@prop
def wall(k): wallrows(k, 2.0, 2.2, 0, 3); block(k, (0, 0, 2.38), (2.06, .84, .17), 'stone2', seed=61, cuts=3)
@prop
def wallb(k):
    wallrows(k, 2.0, 2.0, 0, 5, top=lambda x: 1.0+.75*math.sin(x*1.9+.6))
    for i in range(6): rock(k, (-.8+.33*i, -.62-.12*(i % 3), .09), (.17, .14, .11), 'stone' if i % 2 else 'stone2', i, sub=1)
@prop
def corner(k): block(k, (0, 0, 1.3), (.94, .94, 2.6), 'stone2', seed=71, cuts=4, bev=.06, wear=.02); block(k, (0, 0, 2.7), (1.14, 1.14, .24), 'stone', seed=72, cuts=2); block(k, (0, 0, .2), (1.12, 1.12, .4), 'stone', seed=73, cuts=2); rock(k, (0, 0, 2.95), (.26, .26, .26), 'stone', 2)
def branch(k, p, d, L, r, lv, rs, tips):
    q = [p]; dd = unit(d)
    for i in range(4): dd = unit(dd+rs.normal(size=3)*.24+V(0, 0, .05)); q.append(q[-1]+dd*L/4)
    k.tube(spline(q, 7 if lv else 5), np.linspace(r, r*.52, 7 if lv else 5), 'bark', 'root', 7 if r > .1 else 5 if r > .04 else 4)
    if lv == 0: tips.append(q[-1]); return
    for i in range(2 if lv < 3 else 3): nd = unit(dd+rs.normal(size=3)*.75+V(0, 0, .12)); branch(k, q[-1] if i else q[3], nd, L*rs.uniform(.6, .8), r*.55, lv-1, rs, tips)
def treem(k, seed, h, r, lean):
    rs = np.random.RandomState(seed); branch(k, V(0, 0, -.1), V(lean, .05, 1), h, r, 4, rs, [])
    for i in range(6): a = i*pi/3+rs.rand(); k.tube(spline([V(math.cos(a)*r*.4, math.sin(a)*r*.4, .45), V(math.cos(a)*r*1.5, math.sin(a)*r*1.5, .12), V(math.cos(a+.2)*r*3.4, math.sin(a+.2)*r*3.4, -.06)], 6), np.linspace(r*.55, r*.12, 6), 'bark', 'root', 5)
@prop
def tree1(k): treem(k, 3, 1.9, .24, .12)
@prop
def tree2(k): treem(k, 11, 2.3, .20, -.22)
@prop
def stump(k): k.lathe([(-.05, .42, .40), (.12, .32, .30), (.42, .27, .26)], 'bark', 'root', nu=12, pts=5, fold=lambda th, t: 1+.12*np.cos(th*5+1)*(1-t)); k.lathe([(.40, .27, .26), (.38, .01, .01)], 'wood', 'root', nu=12, pts=2)
@prop
def rubble(k):
    rs = random.Random(5)
    for i in range(11): a, d = rs.random()*6.28, rs.random()*.75; (rock(k, (math.cos(a)*d, math.sin(a)*d, .06), (rs.uniform(.07, .2),)*3, 'stone' if i % 2 else 'stone2', i, sub=1) if i % 3 else block(k, (math.cos(a)*d, math.sin(a)*d, .09), (.34, .22, .18), 'stone', R=rot(('Z', rs.random()*180), ('X', 14)), seed=i, cuts=1))
@prop
def bones(k):
    rs = random.Random(8)
    for i in range(9): a, d, b = rs.random()*6.28, rs.random()*.5, rs.random()*3.1; c = V(math.cos(a)*d, math.sin(a)*d, .04+.02*(i % 3)); q = V(math.cos(b), math.sin(b), rs.uniform(-.1, .1))*.17; k.tube([c-q, c-q*.7, c+q*.7, c+q], [.035, .018, .018, .035], 'bone', 'root', 5)
    for x, y in ((.2, .1), (-.25, -.15)): k.ball((x, y, .12), (.13, .15, .13), 'bone', 'root', 10, 7); [k.ball((x+s*.05, y-.125, .11), (.034, .03, .034), 'iron', 'root', 6, 4) for s in (-1, 1)]
@prop
def torch(k):
    k.tube([V(0, 0, 0), V(0, 0, 1.7)], .045, 'wood', 'root', 6); k.lathe([(1.62, .05, .05), (1.72, .13, .13), (1.86, .16, .16)], 'iron', 'root', nu=10, pts=4, thick=.015)
    for i in range(4): a = i*pi/2; k.tube([V(math.cos(a)*.15, math.sin(a)*.15, 1.80), V(math.cos(a)*.19, math.sin(a)*.19, 2.02)], [.018, .003], 'iron', 'root', 4)
    k.ball((0, 0, 1.86), (.13, .13, .06), 'ember', 'root', 8, 5); [k.tube([V(math.cos(a)*.05, math.sin(a)*.05, .02), V(math.cos(a)*.34, math.sin(a)*.34, .0)], [.04, .02], 'wood', 'root', 5) for a in (0, 2.1, 4.2)]
@prop
def campfire(k):
    ring(k, .08, .72, 11, (.24, .32, .2), 'stone2', 3)
    for i in range(6): a = i*pi/3; k.tube([V(math.cos(a)*.52, math.sin(a)*.52, .06), V(-math.cos(a)*.03, -math.sin(a)*.03, .52)], [.07, .055], 'bark', 'root', 6)
    k.ball((0, 0, .08), (.46, .46, .10), 'ember', 'root', 12, 5)
@prop
def crate(k):
    block(k, (0, 0, .36), (.70, .70, .70), 'wood', seed=81, bev=.01, wear=.008)
    for x in (-1, 1):
        for y in (-1, 1): block(k, (x*.34, y*.34, .36), (.10, .10, .76), 'bark', seed=x+y*3, wear=.006, cuts=1)
        for z in (.06, .66): block(k, (0, x*.35, z), (.74, .07, .10), 'bark', wear=.006, cuts=1); block(k, (x*.35, 0, z), (.07, .74, .10), 'bark', wear=.006, cuts=1)
@prop
def barrel(k): k.lathe([(0, .27, .27), (.22, .345, .345), (.45, .36, .36), (.70, .345, .345), (.90, .27, .27)], 'wood', 'root', nu=16, pts=9, fold=lambda th, t: 1+.018*np.cos(th*16)); k.lathe([(.88, .27, .27), (.85, .01, .01)], 'bark', 'root', nu=16, pts=2); [k.tube([V(math.cos(a)*r, math.sin(a)*r, z) for a in np.linspace(0, 2*pi, 17)[:-1]], .022, 'rust', 'root', 5, closed=True) for z, r in ((.2, .345), (.70, .35))]
def chestf(k, op):
    block(k, (0, 0, .24), (.98, .60, .46), 'wood', seed=91, wear=.008); a = 0
    n = 11; G = np.array([[V(x, -.31*math.cos(t), .30*math.sin(t)) for x in (-.51, -.2, .2, .51)] for t in np.linspace(0, pi, n)]); R = rot(('X', -105 if op else 0)); piv = V(0, .30, .48)
    def tr(p): return (np.asarray(p)+V(0, 0, .48)-piv)@R.T+piv
    k.grid(tr(G), 'wood', 'root', center=tr(V(0, 0, 0)), thick=.03, inner='iron')
    for x in (-.40, .40, 0): k.tube([tr(V(x, -.325*math.cos(t), .315*math.sin(t))) for t in np.linspace(0, pi, 9)], .030, 'gold' if x == 0 else 'iron', 'root', 5); block(k, (x, -.305, .24), (.07, .03, .46), 'gold' if x == 0 else 'iron', wear=.003, cuts=0)
    if op: k.ball((0, 0, .46), (.42, .24, .10), 'gold', 'root', 12, 6)
    else: k.ball(tr(V(0, -.34, .02)), (.075, .04, .09), 'gold', 'root', 8, 6)
@prop
def chest(k): chestf(k, 0)
@prop
def chesto(k): chestf(k, 1)
@prop
def altar(k):
    for i, (r, z) in enumerate(((1.9, .10), (1.5, .30), (1.12, .50))): k.lathe([(z-.10, r, r), (z+.08, r, r), (z+.10, r-.04, r-.04), (z+.101, .02, .02)], 'stone' if i % 2 else 'stone2', 'root', nu=32, pts=8 if 0 else 9, fold=lambda th, t: 1+.012*np.cos(th*13))
    k.tube([V(math.cos(a)*1.32, math.sin(a)*1.32, .412) for a in np.linspace(0, 2*pi, 41)[:-1]], .022, 'rune', 'root', 4, closed=True)
    for i in range(8): a = i*pi/4; block(k, (math.cos(a)*1.70, math.sin(a)*1.70, .23), (.05, .22, .03), 'rune', R=rot(('Z', math.degrees(a))), wear=0, cuts=0)
    for i in range(5): a = i*2*pi/5+.3; k.tube(spline([V(math.cos(a)*.95, math.sin(a)*.95, .55), V(math.cos(a)*1.0, math.sin(a)*1.0, 1.1), V(math.cos(a)*.62, math.sin(a)*.62, 1.62)], 7), np.linspace(.13, .02, 7), 'iron', 'root', 6)
def crystal(k, c, h, r, tilt=(0, 0), mat='ice', seed=0):
    n = 6; R = rot(('X', tilt[0]), ('Y', tilt[1])); Q = [V(0, 0, 0)]+[V(math.cos(a)*r*q, math.sin(a)*r*q, z*h) for z, q in ((.0, .6), (.35, 1.), (.72, .82)) for a in np.arange(n)*2*pi/n+seed]+[V(0, 0, h)]; F = []
    for lv in range(2):
        for i in range(n): a, b = 1+lv*n+i, 1+lv*n+(i+1) % n; F.append((a, b, b+n, a+n))
    F += [(1+2*n+i, 1+2*n+(i+1) % n, 1+3*n) for i in range(n)]; k.add(np.array(Q)@R.T+np.array(c, float), F, [(0, 0)]*len(Q), mat, 'root')
@prop
def heart(k):
    crystal(k, (0, 0, 0), 2.1, .42); [crystal(k, (math.cos(a)*.34, math.sin(a)*.34, .05), .75+.25*(i % 2), .17, (-math.sin(a)*24, math.cos(a)*24), 'ice', i) for i, a in enumerate(np.arange(5)*2*pi/5)]
@prop
def waypoint(k):
    k.lathe([(0, 1.35, 1.35), (.12, 1.3, 1.3), (.16, 1.2, 1.2), (.161, .02, .02)], 'stone2', 'root', nu=30, pts=9); [k.tube([V(math.cos(a)*r, math.sin(a)*r, .165) for a in np.linspace(0, 2*pi, 37)[:-1]], .020, 'rune', 'root', 4, closed=True) for r in (1.05, .55)]
    for i in range(6): a = i*pi/3; k.tube([V(math.cos(a)*.55, math.sin(a)*.55, .165), V(math.cos(a+pi/3)*1.05, math.sin(a+pi/3)*1.05, .165)], .014, 'rune', 'root', 4)
    for i in range(3): a = i*2*pi/3+.5; block(k, (math.cos(a)*1.25, math.sin(a)*1.25, .55), (.24, .24, 1.1), 'stone', R=rot(('Z', math.degrees(a)), ), taper=.65, seed=140+i); k.ball((math.cos(a)*1.25, math.sin(a)*1.25, 1.18), (.08, .08, .11), 'rune', 'root', 6, 5)
@prop
def tent(k):
    rs = np.random.RandomState(2); n, m = 13, 7; 
    for s in (-1, 1): G = np.array([[V(s*(1.35*q)+0, -1.3+2.6*i/(n-1), 1.95*(1-q)-.10*math.sin(q*pi)+.05*math.sin(i*1.4)*(q)) for q in np.linspace(0, 1, m)] for i in range(n)]); k.grid(G, 'canvas', 'root', center=V(0, 0, .3), thick=.03, inner='bark')
    k.tube([V(0, -1.45, 1.98), V(0, 1.4, 1.98)], .05, 'wood', 'root', 6)
    for y in (-1.38, 1.3): [k.tube([V(s*1.42, y, 0), V(-s*.12, y, 2.18)], .05, 'wood', 'root', 6) for s in (-1, 1)]
    G = np.array([[V(-1.3*q, 1.28, 1.93*(1-q)*t) for t in np.linspace(0, 1, 5)] for q in np.linspace(-1, 1, 11) if 1]); G = np.array([[V(q*1.3, 1.28, 1.9*(1-abs(q))*t) for t in np.linspace(0, 1, 4)] for q in np.linspace(-1, 1, 11)]); k.grid(G, 'canvas', 'root', center=V(0, 0, .5), thick=.02); block(k, (0, .1, .06), (1.6, 1.9, .10), 'cloth', wear=.03, cuts=4)
@prop
def cart(k):
    block(k, (0, 0, .62), (1.0, 1.9, .10), 'wood', cuts=4); [block(k, (s*.5, 0, .84), (.07, 1.9, .36), 'wood', cuts=4, seed=int(s)+3) for s in (-1, 1)]; block(k, (0, .93, .84), (1.0, .07, .36), 'wood')
    for s in (-1, 1): k.tube([V(s*.62, .3+.46*math.cos(a), .46+.46*math.sin(a)) for a in np.linspace(0, 2*pi, 19)[:-1]], .055, 'bark', 'root', 6, closed=True); [k.tube([V(s*.62, .3, .46), V(s*.62, .3+.44*math.cos(a), .46+.44*math.sin(a))], .03, 'wood', 'root', 4) for a in np.arange(7)*.898]; k.tube([V(s*.36, -.9, .62), V(s*.30, -2.0, .30)], .045, 'wood', 'root', 5)
    for i in range(3): block(k, (-.2+.25*i, .25*i-.2, .86), (.42, .42, .38), 'canvas', R=rot(('Z', 20*i)), bev=.12, wear=.05, seed=i)
@prop
def candles(k):
    for i, (x, y, h) in enumerate(((0, 0, .34), (.14, .05, .22), (-.11, .09, .27), (.05, -.14, .15), (-.13, -.09, .12))): k.tube([V(x, y, 0), V(x, y, h)], [.055, .045], 'candle', 'root', 7); k.tube([V(x, y, h), V(x, y, h+.045), V(x, y, h+.13)], [.014, .026, .002], 'fire', 'root', 5)
@prop
def grass(k):
    rs = np.random.RandomState(6)
    for i in range(15): a, d, h, b = rs.rand()*6.28, rs.rand()*.35, rs.uniform(.16, .42), rs.rand()*6.28; p = V(math.cos(a)*d, math.sin(a)*d, 0); q = V(math.cos(b), math.sin(b), 0); s = V(-q[1], q[0], 0)*.022; k.add(np.array([p-s, p+s, p+q*h*.25+V(0, 0, h*.6)+s*.7, p+q*h*.25+V(0, 0, h*.6)-s*.7, p+q*h*.62+V(0, 0, h)]), [(0, 1, 2, 3), (3, 2, 4)], [(0, 0)]*5, 'moss' if i % 3 else 'dirt', 'root')
def canopy(k, c, r, mats, seed, sq=.82):
    """clumped leaves: an icosphere pushed out into soft lumps, darker below"""
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1); P = np.array([v.co[:] for v in bm.verts]); F = [[v.index for v in f.verts] for f in bm.faces]; bm.free()
    Q = np.array([p*(1+.30*abs(n3(p, 2.6, seed))+.10*n3(p, 6, seed+4)) for p in P]); Q[:, 2] = np.where(Q[:, 2] < 0, Q[:, 2]*.55, Q[:, 2]*sq); hi = [f for f in F if P[f].mean(0)[2] > .28]; lo = [f for f in F if P[f].mean(0)[2] <= .28]
    for fs, m in ((hi, mats[0]), (lo, mats[1])): k.add(Q*r+np.array(c, float), fs, [(0, 0)]*len(Q), m, 'root')
def trunk(k, h, r, seed):
    p = [V(.10*math.sin(z*1.7+seed), .08*math.cos(z*1.3+seed), z) for z in np.linspace(-.05, h, 7)]; k.tube(p, [r*1.7, r*1.15, r, r*.92, r*.86, r*.8, r*.7], 'bark2', 'root', 9)
    for i in range(5): a = i*1.257+seed; k.tube([V(math.cos(a)*r*.8, math.sin(a)*r*.8, .22), V(math.cos(a)*r*2.6, math.sin(a)*r*2.6, -.04)], [r*.5, r*.15], 'bark2', 'root', 5)
@prop
def oak1(k): trunk(k, 1.7, .19, 1); canopy(k, (.05, 0, 2.35), .98, ('leaf', 'leaf2'), 3); canopy(k, (.72, .25, 1.98), .62, ('leaf', 'leaf2'), 8); canopy(k, (-.66, -.22, 2.05), .66, ('leaf', 'leaf2'), 12)
@prop
def oak2(k): trunk(k, 2.0, .16, 4); canopy(k, (0, 0, 2.75), .82, ('leafy', 'leaf'), 21); canopy(k, (-.42, .36, 2.2), .60, ('leafy', 'leaf'), 24); canopy(k, (.5, -.15, 2.25), .52, ('leafy', 'leaf'), 27)
def pinem(k, snow):
    k.tube([V(0, 0, -.05), V(0, 0, 1.0)], [.17, .11], 'bark2', 'root', 8)
    for i, (z, r, h) in enumerate(((.55, .98, 1.05), (1.15, .78, .95), (1.72, .57, .85), (2.25, .36, .80))):
        fo = lambda th, t, i=i: 1+.13*np.cos(th*7+i)*(1-t); k.lathe([(z+.05, .05, .05), (z, r, r), (z+h*.45, r*.50, r*.50), (z+h, .012, .012)], 'pine', 'root', nu=22, pts=9, fold=fo)
        if snow: k.lathe([(z+h*.16, r*.90, r*.90), (z+h*.47, r*.55, r*.55), (z+h*1.03, .02, .02)], 'snow', 'root', nu=22, pts=7, fold=fo)
@prop
def pine(k): pinem(k, 0)
@prop
def pines(k): pinem(k, 1)
@prop
def bush(k): canopy(k, (0, 0, .24), .46, ('leaf', 'leaf2'), 31, .9); canopy(k, (.40, .12, .16), .32, ('leafy', 'leaf'), 35, .9)
# ---- after art/A-06: worn faceted stone, moss that drips over edges, skulls, gold bands and purple cloth ----
def mossy(k, c, r, seed, drips=(), R=None):
    """a soft moss cap over a top edge; drips are (x, length) down the front"""
    c = np.array(c, float); S = Soft(.05).ell(c, r, R=R); [S.path([c+V(x, -r[1]*.75, .01), c+V(x*1.02, -r[1]*1.02, -L*.45), c+V(x, -r[1]*.98, -L)], [.055, .048, .018], n=6) for x, L in drips]; S.fx = lambda P: np.array([.045*n3(p, 6, seed) for p in P]); S.mesh(k, 'moss', .045, 260)
def slab(k, H, W, T, mat, seed, lean=(0, 0), gable=.18, z0=.0):
    """gravestone: gabled outline, raised border, sunken face"""
    R = rot(('X', lean[0]), ('Y', lean[1])); O = lambda w, h, g: [(-w, 0), (w, 0), (w, h-g), (w*.45, h-g*.15), (0, h), (-w*.45, h-g*.15), (-w, h-g)]; a, b = O(W, H, gable), O(W-.085, H-.10, gable*.9); b = [(x, max(z, .07)) for x, z in b]; n = len(a); Q = []; F = []
    def ring_(o, y): i = len(Q); Q.extend(V(x+.010*n3((x, z, y), 4, seed), y, z+.012*n3((x, y, z), 4, seed+3)) for x, z in o); return i
    f0, f1, f2, k0 = ring_(a, -T), ring_(b, -T), ring_(b, -T+.045), ring_(a, T); F += [(f0+i, f0+(i+1) % n, f1+(i+1) % n, f1+i) for i in range(n)]+[(f1+i, f1+(i+1) % n, f2+(i+1) % n, f2+i) for i in range(n)]+[tuple(f2+i for i in range(n))]+[(k0+i, k0+(i+1) % n, f0+(i+1) % n, f0+i) for i in range(n)]+[tuple(k0+i for i in range(n))[::-1]]
    k.add(np.array(Q)@R.T+V(0, 0, z0), F, [(0, 0)]*len(Q), mat, 'root'); return lambda p: R@np.array(p, float)+V(0, 0, z0)
def skullp(k, c, r, mat='bone', face=0):
    """a carved skull looking along -y (turned by face degrees)"""
    R = rot(('Z', face)); c = np.array(c, float); S = Soft(.05*r/.2); T_ = lambda x, y, z: c+R@V(x, y, z)*r; S.ell(T_(0, 0, .1), (r, r*.98, r*.92), R=R).box(T_(0, -.42, -.62), (r*.52, r*.42, r*.36), R=R, r=r*.14).cap(T_(-.62, -.55, -.18), T_(.62, -.55, -.18), r*.22, r*.22)
    for s in (-1, 1): S.cut(Soft().ell(T_(s*.38, -.98, .02), (r*.27, r*.36, r*.24), R=R@rot(('Y', s*18))).d)
    S.cut(Soft().cap(T_(0, -1.05, -.28), T_(0, -1.0, -.46), r*.06, r*.13).d); S.mesh(k, mat, r*.105, 520); k.ball(T_(0, -.42, 0), (r*.62, r*.36, r*.30), 'iron', 'root', 8, 5, R=R); [block(k, T_(x, -.86, -.90), (r*.13, r*.10, r*.26), mat, R=R, wear=0, cuts=0, bev=.01) for x in (-.33, -.11, .11, .33)]
def pennant(k, c, W, H, R=None):
    """purple cloth with a gold border and a crown, hanging from c"""
    R = np.eye(3) if R is None else R; c = np.array(c, float); q = lambda x, z, y=0.: c+R@V(x, y-.02*math.sin(z*5/H), -z); o = [(-W, 0), (W, 0), (W, H*.80), (W*.5, H*.90), (0, H), (-W*.5, H*.90), (-W, H*.80)]
    G = np.array([[q(x*W, t*H*(1-.20*abs(x))) for x in (-1, -.5, 0, .5, 1)] for t in np.linspace(0, 1, 6)]); k.grid(G, 'violet', 'root', center=c+R@V(0, 1, 0), thick=.012); k.tube([q(-W, 0, -.012), q(-W, H*.4, -.012), q(-W, H*.80, -.012), q(0, H, -.012), q(W, H*.80, -.012), q(W, H*.4, -.012), q(W, 0, -.012)], .018, 'gold', 'root', 5)
    z = H*.52; w = W*.55; k.tube([q(-w, z, -.03), q(w, z, -.03)], w*.16, 'gold', 'root', 5); [k.tube([q(x*w, z, -.03), q(x*w*1.12, z-w*h, -.03)], [w*.22, .003], 'gold', 'root', 5) for x, h in ((-.85, .75), (0, 1.05), (.85, .75))]
@prop
def tomb1(k):
    block(k, (0, 0, .11), (.86, .46, .22), 'stone2', seed=1, bev=.05); g = slab(k, 1.0, .31, .085, 'stone', 2, (-4, 3), .20, .20); y = -.048
    [block(k, g((x, y, z)), (a, .035, b), 'iron', R=rot(('X', -4), ('Y', 3)), wear=0, cuts=0, bev=.006) for x, z, a, b in ((0, .52, .055, .42), (0, .60, .22, .055))]; mossy(k, g((-.13, 0, .93)), (.22, .13, .075), 4, ((-.12, .24), (.02, .13)), rot(('Y', -26))); mossy(k, (.26, -.16, .20), (.17, .10, .05), 9, ((.03, .12),))
@prop
def tomb2(k):
    block(k, (0, 0, .11), (.80, .50, .22), 'stone2', seed=11, bev=.05); R = rot(('Y', -7)); at_ = lambda x, z: R@V(x, 0, z)+V(0, 0, .18); b = .17
    block(k, at_(0, .58), (b, b*.95, 1.18), 'stone', R=R, seed=12, cuts=3, bev=.03); [block(k, at_(x, .84), (.26, b*.9, b), 'stone', R=R, seed=13+int(x*9), cuts=1, bev=.03) for x in (-.20, .20)]; [block(k, at_(x, z), (w, b*1.18, h), 'stone', R=R, seed=17, cuts=1, bev=.03) for x, z, w, h in ((-.33, .84, .09, b*1.3), (.33, .84, .09, b*1.3), (0, 1.17, b*1.3, .09))]
    mossy(k, at_(.12, .94), (.19, .11, .05), 14, ((.05, .15),)); mossy(k, (-.2, -.2, .19), (.18, .10, .05), 15, ((0, .11),))
@prop
def tomb3(k):
    g = slab(k, .50, .36, .085, 'stone', 21, (-15, 6), .02, .0); rock(k, (.06, .02, .47), (.27, .11, .10), 'stone', 23, sub=2, amp=.6); block(k, (.38, -.32, .09), (.34, .24, .18), 'stone', R=rot(('Z', 28), ('X', 8)), seed=24, cuts=1, bev=.05); rock(k, (-.12, -.36, .06), (.14, .11, .08), 'stone2', 7, sub=1); mossy(k, (-.22, -.02, .44), (.16, .12, .06), 25, ((-.03, .18),))
@prop
def pillar(k):
    ob_ = [(math.cos(a), math.sin(a)) for a in np.arange(9)*pi/4+pi/8]; oct_ = lambda z0, z1, r0, r1, m: k.grid(np.array([[V(x*r, y*r, z) for z, r in ((z0, r0*.94), (z0+.03, r0), (z1-.03, r1), (z1, r1*.94), (z1+.001, .01))] for x, y in ob_]), m, 'root', cu=True, center=V(0, 0, (z0+z1)/2))
    block(k, (0, 0, .14), (1.0, 1.0, .28), 'sand2', seed=41, cuts=2, bev=.06); oct_(.28, .52, .50, .46, 'sand'); oct_(.52, .62, .455, .44, 'gold'); oct_(.62, 2.52, .375, .345, 'sand'); oct_(2.52, 2.62, .43, .45, 'gold'); oct_(2.62, 2.96, .42, .50, 'sand'); block(k, (0, 0, 3.10), (.90, .90, .20), 'sand', seed=43, cuts=2); block(k, (0, 0, 3.29), (1.0, 1.0, .20), 'sand2', seed=44, cuts=2)
    skullp(k, (0, -.44, 2.72), .24); skullp(k, (0, .44, 2.72), .24, face=180); pennant(k, (0, -.40, 2.28), .15, .95); pennant(k, (0, .40, 2.28), .15, .95, rot(('Z', 180)))
@prop
def pillarb(k):
    block(k, (0, 0, .14), (1.0, 1.0, .28), 'sand2', seed=51, cuts=2, bev=.06); ob_ = [(math.cos(a), math.sin(a)) for a in np.arange(9)*pi/4+pi/8]; k.grid(np.array([[V(x*r, y*r, z if q else 1.18+.34*math.sin(i*2.4)) for z, r, q in ((.28, .50, 1), (.50, .46, 1), (.52, .455, 1), (.62, .38, 1), (1.0, .37, 1), (0, .36, 0), (0, .16, 0))]+[V(0, 0, 1.15)] for i, (x, y) in enumerate(ob_[:-1]+ob_[:1]) for i in [i % 8]]), 'sand', 'root', cu=True, center=V(0, 0, .7)); k.tube([V(x*.45, y*.45, .57) for x, y in ob_[:-1]], .05, 'gold', 'root', 5, closed=True)
    block(k, (.92, -.35, .24), (.55, .85, .46), 'sand', R=rot(('Z', 35), ('Y', 8)), seed=53, cuts=2, bev=.10); rock(k, (-.5, -.62, .1), (.2, .16, .13), 'sand2', 3, sub=1); skullp(k, (.42, -.72, .12), .13, face=24)
@prop
def fence(k):
    for z in (.30, 1.08): block(k, (0, 0, z), (2.0, .045, .06), 'iron', wear=.004, bev=.01, cuts=1)
    for i in range(7): x = -.80+.267*i; t = .05*math.sin(i*4.1); h = 1.30+.07*(i % 2); k.tube([V(x, 0, .02), V(x+t, t*.6, h)], .024, 'iron', 'root', 5); k.tube([V(x+t, t*.6, h-.03), V(x+t, t*.6, h+.05), V(x+t*1.1, t*.6, h+.20)], [.024, .062, .002], 'iron', 'root', 4)
    for s in (-1, 1): block(k, (s*1.0, 0, .74), (.10, .10, 1.48), 'iron', seed=int(5+s), wear=.004); k.ball((s*1.0, 0, 1.54), (.075, .075, .085), 'iron', 'root', 8, 6)
@prop
def rock1(k): rock(k, (0, 0, .30), (.75, .6, .52), 'stone2', 4, sub=3, amp=.45); rock(k, (.62, -.35, .14), (.30, .25, .22), 'stone', 9, sub=1); rock(k, (-.55, -.38, .10), (.22, .2, .16), 'stone2', 12, sub=1); mossy(k, (-.08, .02, .72), (.42, .34, .11), 4, ((-.18, .22), (.12, .30)))
@prop
def rock2(k): rock(k, (0, 0, .75), (.8, .7, 1.25), 'stone2', 14, sub=2, amp=.6); rock(k, (-.62, -.4, .24), (.42, .36, .40), 'stone', 19, sub=2, amp=.5); rock(k, (.60, -.42, .16), (.30, .28, .26), 'stone2', 23, sub=1)
@prop
def brazier(k):
    block(k, (0, 0, .09), (.68, .68, .18), 'sand2', seed=61, cuts=1, bev=.04); block(k, (0, 0, .38), (.50, .50, .42), 'sand', seed=62, cuts=1, bev=.04); block(k, (0, 0, .62), (.60, .60, .08), 'gold', wear=.004, cuts=0); k.lathe([(.66, .16, .16), (.74, .28, .28), (.86, .40, .40), (1.0, .43, .43)], 'rust', 'root', nu=14, pts=8, thick=.03); k.tube([V(math.cos(a)*.43, math.sin(a)*.43, 1.0) for a in np.linspace(0, 2*pi, 15)[:-1]], .030, 'gold', 'root', 5, closed=True); k.ball((0, 0, .95), (.37, .37, .10), 'ember', 'root', 12, 6)
    for i in range(5): a = i*1.26; k.tube([V(math.cos(a)*.3, math.sin(a)*.3, .95), V(-math.cos(a)*.1, -math.sin(a)*.1, 1.12)], .045, 'bark', 'root', 5)
@prop
def statue(k):
    block(k, (0, 0, .26), (1.15, 1.15, .52), 'sand2', seed=95, cuts=2, bev=.07); block(k, (0, 0, .58), (.96, .96, .14), 'sand', seed=96, cuts=1); k.tube([V(x*.49, y*.49, .53) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], .03, 'gold', 'root', 4, closed=True); z = .64
    B_ = Soft(.10).cap((0, .02, z+.06), (0, .02, z+1.12), .40, .29, flat=((0, 1, 0), .82)).ell((0, .02, z+1.22), (.44, .28, .26))
    for s in (-1, 1): B_.path([V(s*.36, .0, z+1.24), V(s*.40, -.10, z+.88), V(s*.10, -.34, z+.88)], [.17, .16, .11])
    [B_.path([V(math.sin(a)*.27, .02-math.cos(a)*.22, z+.95), V(math.sin(a)*.40, .02-math.cos(a)*.34, z+.40), V(math.sin(a)*.46, .02-math.cos(a)*.40, z+.02)], [.03, .065, .08], n=7, k=.05) for a in np.arange(10)*2*pi/10+.3]
    H_ = Soft(.06).ell((0, .02, z+1.74), (.29, .30, .33)).ell((0, .05, z+1.50), (.27, .24, .20)).path([V(0, .12, z+1.90), V(0, .22, z+2.06), V(0, .30, z+2.12)], [.18, .09, .02], n=6); H_.cut(Soft().ell(V(0, -.26, z+1.70), (.185, .27, .245)).d); B_.mesh(k, 'sand', .055, 900); H_.mesh(k, 'sand', .040, 700)
    skullp(k, (0, -.09, z+1.70), .175); k.tube([V(math.cos(a)*.195, -.215-.02*math.cos(2*a), z+1.70+math.sin(a)*.255) for a in np.linspace(-.35*pi, 1.35*pi, 17)], .022, 'gold', 'root', 5)
    k.tube([V(0, -.42, z+.98), V(0, -.42, z+1.10)], .032, 'gold', 'root', 6); block(k, (0, -.42, z+.80), (.32, .055, .06), 'gold', wear=.003, cuts=0); block(k, (0, -.42, z+.40), (.115, .035, .76), 'stone', wear=.004, cuts=1, bev=.012); [k.ball((x, -.42, z+.92), (.075, .07, .075), 'bone', 'root', 8, 6) for x in (-.03, .03)]; [k.tube([V(s*.13, -.335, z+1.05), V(s*.17, -.40, z+.50), V(s*.20, -.44, z+.05)], .018, 'gold', 'root', 4) for s in (-1, 1)]
def cliff(k, c, r, h, seed, snow=True):
    """a broken basalt column, flat on top, with a thick lid of snow"""
    n = 7; rs = np.random.RandomState(seed); A_ = np.sort(np.arange(n)*2*pi/n+rs.uniform(-.25, .25, n)); c = np.array(c, float); R0 = r*rs.uniform(.85, 1.12, n); o = lambda q, z: [c+V(math.cos(a)*x*q, math.sin(a)*x*q, z) for a, x in zip(A_, R0)]; Q = [*o(1.12, -.1), *o(1.0, h*.55), *o(.90, h)]; F = [(l*n+i, l*n+(i+1) % n, (l+1)*n+(i+1) % n, (l+1)*n+i) for l in range(2) for i in range(n)]+[tuple(2*n+i for i in range(n))]; k.add(np.array(Q), F, [(0, 0)]*len(Q), 'basalt', 'root')
    if snow: S = Soft(.06); [S.ell(c+V(math.cos(a)*x*.48, math.sin(a)*x*.48, h+.01), (r*.56, r*.56, .10)) for a, x in zip(A_[::2], R0[::2])]; S.mesh(k, 'snow', max(.05, r*.16), 190)
@prop
def icerock(k):
    cliff(k, (.10, .22, 0), .34, .78, 1); cliff(k, (-.34, .02, 0), .28, .46, 2); cliff(k, (.36, -.22, 0), .24, .30, 3); cliff(k, (-.12, -.36, 0), .20, .16, 4)
    for i, (x, y, h, r, tx, ty) in enumerate(((0, .02, 1.50, .20, 4, -4), (-.18, .12, .98, .13, -6, -20), (.24, .02, .92, .12, 8, 20), (.05, -.24, .62, .10, 26, 6), (-.30, -.22, .46, .08, 24, -22))): crystal(k, (x, y, 0), h, r, (tx, ty), 'icedark', i*.4)
@prop
def portal(k):
    for s in (-1, 1):
        for i in range(5): block(k, (s*(1.18+.03*(i % 2)), 0, .28+.54*i), (.56, .66, .53), 'stone' if i % 2 else 'stone2', seed=100+i+s*9, cuts=1, bev=.06)
        block(k, (s*1.34, -.66, .30), (.52, .52, .60), 'stone2', seed=110+s, cuts=1, bev=.05); block(k, (s*1.34, -.66, .80), (.38, .38, .44), 'stone', seed=112+s, cuts=1, bev=.04); block(k, (s*1.34, -.66, 1.06), (.50, .50, .10), 'stone2', seed=114+s, cuts=1); k.lathe([(1.12, .13, .13), (1.20, .17, .17)], 'iron', 'root', c=(s*1.34, -.66), nu=8, pts=2, thick=.02); [k.tube([V(s*1.34+x*.13, -.66+y*.13, 1.18), V(s*1.34+x*.15, -.66+y*.15, 1.46)], .016, 'iron', 'root', 4) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; k.tube([V(s*1.34, -.66, 1.46), V(s*1.34, -.66, 1.68)], [.24, .01], 'iron', 'root', 4); crystal(k, (s*1.34, -.66, 1.18), .27, .085, mat='teal')
        crystal(k, (s*1.18, -.36, 1.42), .46, .09, mat='teal')
    for i in range(7): a = pi*(i+.5)/7; block(k, (math.cos(a)*1.20, 0, 2.70+math.sin(a)*1.10), (.60, .66, .56), 'stone2' if i % 2 else 'stone', R=rot(('Y', -math.degrees(a))), seed=120+i, cuts=1, bev=.06)
    block(k, (0, 0, .05), (3.2, 1.3, .14), 'stone2', seed=130, cuts=3); crystal(k, (0, -.36, 3.60), .50, .13, mat='teal'); mossy(k, (-.75, 0, 3.86), (.52, .34, .10), 131, ((-.25, .30), (.05, .42), (.28, .22)), rot(('Y', -34))); mossy(k, (1.22, -.05, 2.92), (.30, .32, .09), 133, ((.02, .30),))
@prop
def banner(k):
    k.tube([V(0, 0, 0), V(0, 0, 3.1)], .045, 'wood', 'root', 6); k.tube([V(-.5, 0, 2.9), V(.5, 0, 2.9)], .035, 'gold', 'root', 5); k.tube([V(0, 0, 3.05), V(0, 0, 3.35)], [.075, .002], 'gold', 'root', 6); [k.ball((s*.52, 0, 2.9), .055, 'gold', 'root', 8, 5) for s in (-1, 1)]; pennant(k, (0, -.06, 2.90), .42, 1.75)
@prop
def flowers(k):
    rs = np.random.RandomState(9)
    for i in range(8):
        a, d, h = rs.rand()*6.28, rs.rand()*.40, rs.uniform(.14, .30); x, y = math.cos(a)*d, math.sin(a)*d; k.tube([V(x, y, 0), V(x, y, h)], .010, 'leaf', 'root', 3); m = 'gold' if i % 4 else 'petal2'
        for j in range(4): b = j*pi/2+a; k.ball((x+math.cos(b)*.046, y+math.sin(b)*.046, h), (.040, .040, .015), 'yellow' if i % 4 else 'petal2', 'root', 6, 4)
        k.ball((x, y, h+.014), (.022, .022, .016), 'gold', 'root', 6, 4)
    for i in range(6): a = i*1.05; q = V(math.cos(a), math.sin(a), 0); s = V(-q[1], q[0], 0)*.05; k.add(np.array([q*.06, q*.20+s+V(0, 0, .10), q*.36+V(0, 0, .05), q*.20-s+V(0, 0, .10)]), [(0, 1, 2, 3)], [(0, 0)]*4, 'leaf', 'root')
out = {}
for n, k in P.items(): m = finish(k, MT, None, sharp=34, dist=1.1, rays=24); m.pop('b', 0); m['h'] = max(v[2] for v in k.v); out[n] = m; print('PROP', n, m['t'], end=' | ')
json.dump(out, open(OUT, 'w')); print('\nJSON', os.path.getsize(OUT)//1024, 'KB')
