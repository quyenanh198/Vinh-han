import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'props.json')
MT = dict(stone=((.62, .59, .55), 0, .30), stone2=((.50, .49, .50), 0, .30), pale=((.78, .75, .69), 0, .25), moss=((.30, .46, .13), 0, .4), wood=((.46, .28, .14), 0, .35), bark=((.30, .20, .13), 0, .4), bark2=((.36, .23, .14), 0, .35), iron=((.34, .36, .42), 0, .3), rust=((.55, .34, .20), 0, .35),
          leaf=((.27, .50, .12), 0, .30), leaf2=((.15, .36, .11), 0, .30), leafy=((.46, .62, .15), 0, .28), pine=((.10, .33, .20), 0, .30), snow=((.86, .92, .98), 0, .08), petal=((.95, .55, .70), 0, .1), petal2=((.98, .95, .90), 0, .1), petal3=((.45, .55, .95), 0, .1),
          cloth=((.72, .16, .15), 0, .2), canvas=((.82, .70, .50), 0, .25), bone=((.82, .77, .64), 0, .25), gold=((.90, .62, .16), 0, .25), fire=((1., .45, .10), 1), ember=((1., .20, .04), .7), ice=((.20, .72, 1.), 1), icedark=((.42, .72, .90), .25, .3), rune=((.25, .72, 1.), .9), red=((1., .10, .04), 1), candle=((.90, .84, .68), 0, .1), dirt=((.42, .55, .16), 0, .4))
P = {}
def prop(f): k = Kit(); f(k); P[f.__name__] = k
def ring(k, z, r, n, size, mat, seed=0, gap=0):
    for i in range(n):
        if gap and (i*7+seed) % gap == 0: continue
        a = 2*pi*i/n; block(k, V(math.cos(a)*r, math.sin(a)*r, z), size, mat, R=rot(('Z', math.degrees(a))), seed=seed+i, cuts=1)
@prop
def tomb1(k):
    block(k, (0, 0, .07), (.86, .44, .16), 'stone2', seed=1); block(k, (0, 0, .62), (.62, .17, 1.0), 'stone', R=rot(('X', -4), ('Y', 3)), seed=2, cuts=4, bev=.03, top=lambda p: p*np.array([1-.55*smooth(p[2], .22, .5), 1, 1])+V(0, 0, .04*(p[2] > .4)))
    block(k, (0, -.10, .78), (.05, .03, .34), 'stone2', wear=.004, R=rot(('X', -4))); block(k, (0, -.10, .84), (.20, .03, .05), 'stone2', wear=.004)
    for i in range(3): rock(k, (.3-.3*i, -.24, .05), (.12, .09, .07), 'moss', i, sub=1)
@prop
def tomb2(k):
    block(k, (0, 0, .08), (.80, .5, .18), 'stone2', seed=11); b = .16
    block(k, (0, 0, .75), (b, b, 1.3), 'stone', R=rot(('Y', -6)), seed=12, cuts=4); block(k, (-.05, 0, 1.02), (.66, b, b), 'stone', R=rot(('Y', -6)), seed=13, cuts=3)
    k.tube([V(.25*math.cos(a)-.05, 0, 1.02+.25*math.sin(a)) for a in np.linspace(0, 2*pi, 19)[:-1]], .045, 'stone', 'root', 6, closed=True)
@prop
def tomb3(k):
    block(k, (0, 0, .24), (.74, .16, .52), 'stone', R=rot(('X', -14), ('Z', 5)), seed=21, cuts=4, wear=.03, top=lambda p: p-V(0, 0, max(0, p[2]-.02)*(.5+.5*math.sin(p[0]*7)))); rock(k, (.32, -.30, .08), (.18, .14, .11), 'stone', 4, sub=1); rock(k, (-.1, -.36, .05), (.12, .10, .07), 'stone2', 7, sub=1)
@prop
def coffin(k):
    block(k, (0, 0, .28), (1.0, 2.1, .56), 'stone2', seed=31, cuts=4, bev=.04); block(k, (.12, .05, .66), (1.12, 2.2, .18), 'stone', R=rot(('Z', 6)), seed=32, cuts=4, bev=.05); block(k, (.12, .05, .78), (.12, 1.5, .06), 'pale', R=rot(('Z', 6)), wear=.006); block(k, (.10, .42, .78), (.62, .12, .06), 'pale', R=rot(('Z', 6)), wear=.006)
@prop
def pillar(k):
    block(k, (0, 0, .16), (1.0, 1.0, .32), 'stone2', seed=41, cuts=3); block(k, (0, 0, .42), (.80, .80, .20), 'stone', seed=42)
    k.lathe([(.5, .33, .33), (1.2, .30, .30), (2.2, .285, .285), (3.0, .30, .30)], 'stone', 'root', nu=20, pts=12, fold=lambda th, t: 1+.045*np.cos(th*10)); block(k, (0, 0, 3.08), (.72, .72, .18), 'stone', seed=43); block(k, (0, 0, 3.28), (.92, .92, .22), 'stone2', seed=44)
@prop
def pillarb(k):
    block(k, (0, 0, .16), (1.0, 1.0, .32), 'stone2', seed=51, cuts=3); block(k, (0, 0, .42), (.80, .80, .20), 'stone', seed=52)
    th = np.linspace(0, 2*pi, 21); G = np.array([[V(math.cos(a)*r, math.sin(a)*r, .5+(z)*(1+.22*math.sin(a*2+1)+.12*math.sin(a*5))) for z, r in [(q, .31*(1+.045*math.cos(a*10))) for q in np.linspace(0, .95, 8)]+[(.92, .15), (.88, .01)]] for a in th]); k.grid(G, 'stone', 'root', cu=True, center=V(0, 0, .8))
    block(k, (.95, -.35, .24), (.5, .9, .46), 'stone', R=rot(('Z', 35), ('Y', 8)), seed=53, cuts=3, bev=.12); rock(k, (-.5, -.6, .1), (.2, .16, .13), 'stone', 3, sub=1); rock(k, (.45, -.75, .08), (.14, .12, .1), 'stone2', 8, sub=1)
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
@prop
def fence(k):
    for z in (.32, 1.12): block(k, (0, 0, z), (2.0, .05, .06), 'iron', wear=.006, bev=.01)
    for i in range(7):
        x = -.86+.286*i; t = .10*math.sin(i*4.1); k.tube([V(x, 0, .02), V(x+t*.4, t*.3, 1.30)], .022, 'iron', 'root', 5); k.tube([V(x+t*.4, t*.3, 1.28), V(x+t*.4, t*.3, 1.36), V(x+t*.4, t*.3, 1.52)], [.02, .055, .002], 'iron', 'root', 4)
    for s in (-1, 1): block(k, (s*1.0, 0, .72), (.12, .12, 1.44), 'rust', seed=int(5+s))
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
def rock1(k): rock(k, (0, 0, .32), (.75, .6, .55), 'stone2', 4, sub=3); rock(k, (.62, -.35, .12), (.28, .24, .2), 'stone2', 9); rock(k, (-.1, .1, .58), (.5, .38, .24), 'moss', 4, sub=2)
@prop
def rock2(k): rock(k, (0, 0, .75), (.8, .7, 1.25), 'stone2', 14, sub=3, amp=.5); rock(k, (-.6, -.4, .2), (.42, .36, .34), 'stone2', 19)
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
def brazier(k):
    k.lathe([(.0, .38, .38), (.08, .34, .34), (.16, .12, .12), (.62, .09, .09), (.74, .30, .30), (1.0, .46, .46)], 'iron', 'root', nu=16, pts=12, thick=.02); k.ball((0, 0, .94), (.40, .40, .12), 'ember', 'root', 12, 6)
    for i in range(5): a = i*1.26; k.tube([V(math.cos(a)*.3, math.sin(a)*.3, .94), V(-math.cos(a)*.1, -math.sin(a)*.1, 1.10)], .045, 'bark', 'root', 5)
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
def statue(k):
    block(k, (0, 0, .30), (1.15, 1.15, .60), 'stone2', seed=95, cuts=3, bev=.06); block(k, (0, 0, .66), (.90, .90, .14), 'stone', seed=96)
    k.lathe([(.72, .40, .36), (1.1, .33, .28), (1.6, .29, .24), (2.05, .33, .25), (2.25, .16, .15)], 'pale', 'root', nu=24, pts=16, fold=lambda th, t: 1+.07*np.cos(th*9)*(1-t)); k.ball((0, -.03, 2.45), (.185, .20, .24), 'pale', 'root', 14, 9)
    th = np.linspace(-.35*pi, 1.35*pi, 17); G = np.array([[V(math.cos(a)*.27*math.cos(q*1.2)**.5, -.24+.5*q, 2.43+math.sin(a)*.33*math.cos(q*1.2)**.5) for q in np.linspace(0, 1, 6)] for a in th]); k.grid(G, 'pale', 'root', center=V(0, 0, 2.43), thick=.03)
    for s in (-1, 1):
        k.tube(spline([V(s*.30, 0, 2.05), V(s*.40, -.12, 1.75), V(s*.08, -.40, 1.62)], 8), [.13, .13, .13, .12, .11, .10, .08, .06], 'pale', 'root', 8)
        for i in range(6): a = math.radians(28+i*17); L = 1.35-.13*i; k.tube([V(s*.10, .22, 1.95), V(s*(.10+L*.55*math.sin(a)), .36, 1.95+L*.55*math.cos(a)), V(s*(.12+L*math.sin(a+.1)), .30, 1.95+L*math.cos(a+.1))], [.07, .12, .02], 'pale', 'root', 6, flat=.35)
    k.tube([V(0, -.44, 2.0), V(0, -.44, .74)], .03, 'iron', 'root', 6); block(k, (0, -.44, 1.72), (.34, .05, .05), 'iron', wear=.003, cuts=0)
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
def icerock(k): [crystal(k, (math.cos(a)*d, math.sin(a)*d, -.08), h, .16+h*.07, (-math.sin(a)*t, math.cos(a)*t), 'icedark', i) for i, (a, d, h, t) in enumerate(((0, 0, 1.5, 0), (.6, .3, 1.0, 22), (2.4, .32, .85, 26), (4.1, .3, 1.15, 20), (5.2, .36, .6, 32)))]
@prop
def portal(k):
    for s in (-1, 1):
        for i in range(5): block(k, (s*(1.18+.03*(i % 2)), 0, .28+.54*i), (.56, .66, .53), 'stone' if i % 2 else 'stone2', seed=100+i+s*9, cuts=1, bev=.05)
    for i in range(7): a = pi*(i+.5)/7; block(k, (math.cos(a)*1.20, 0, 2.70+math.sin(a)*1.10), (.60, .66, .56), 'stone2' if i % 2 else 'stone', R=rot(('Y', -math.degrees(a))), seed=120+i, cuts=1, bev=.05)
    block(k, (0, 0, .05), (3.2, 1.3, .14), 'stone2', seed=130, cuts=4); rock(k, (0, -.36, 3.92), (.16, .10, .2), 'red', 2, sub=1, amp=.1)
    for s in (-1, 1): k.tube(spline([V(s*.8, 0, 3.7), V(s*1.3, 0, 4.1), V(s*1.35, 0, 4.7)], 7), np.linspace(.13, .01, 7), 'iron', 'root', 6)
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
@prop
def banner(k):
    k.tube([V(0, 0, 0), V(0, 0, 3.1)], .045, 'wood', 'root', 6); k.tube([V(-.5, 0, 2.9), V(.5, 0, 2.9)], .03, 'iron', 'root', 5); k.tube([V(0, 0, 3.05), V(0, 0, 3.35)], [.06, .002], 'iron', 'root', 5)
    G = np.array([[V(-.44+.88*i/8, -.03-.06*math.sin(i*1.1+q*2)*q, 2.88-q*(1.75-(.35 if i in (1, 3, 6) else 0))) for q in np.linspace(0, 1, 9)] for i in range(9)]); k.grid(G, 'cloth', 'root', center=V(0, 3, 2), thick=.014); k.ball((0, -.09, 2.25), (.13, .03, .17), 'gold', 'root', 8, 5)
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
@prop
def flowers(k):
    rs = np.random.RandomState(9)
    for i in range(9):
        a, d, h = rs.rand()*6.28, rs.rand()*.42, rs.uniform(.16, .32); x, y = math.cos(a)*d, math.sin(a)*d; k.tube([V(x, y, 0), V(x, y, h)], .010, 'leaf', 'root', 3); m = ('petal', 'petal2', 'petal3')[i % 3]
        for j in range(5): b = j*1.257; k.ball((x+math.cos(b)*.042, y+math.sin(b)*.042, h), (.034, .034, .014), m, 'root', 6, 4)
        k.ball((x, y, h+.012), (.022, .022, .016), 'gold', 'root', 6, 4)
out = {}
for n, k in P.items(): m = finish(k, MT, None, sharp=34, dist=1.1, rays=24); m.pop('b', 0); m['h'] = max(v[2] for v in k.v); out[n] = m; print('PROP', n, m['t'], end=' | ')
json.dump(out, open(OUT, 'w')); print('\nJSON', os.path.getsize(OUT)//1024, 'KB')
