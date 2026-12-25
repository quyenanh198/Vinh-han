"""Frost mage: builds mesh, rig, three animations, exports GLB, renders previews.
blender -b --factory-startup -P mage.py -- [render] [export]"""
import sys, os, math; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy, bmesh, numpy as np
from mathutils import Quaternion, Vector, Matrix
from kit import *; import textures as tx
ARGS = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
OUT = os.path.join(HERE, '..', 'out'); TEX = os.path.join(OUT, 'tex'); os.makedirs(TEX, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); pi = math.pi
k = Kit()

import ref as RF; mir = lambda A: np.vstack([A, (A*(-1, 1))[::-1][:-1]])
REF = RF.load(os.path.join(OUT, 'ref.webp')); MASK = RF.lines(REF)
X0 = (C0-360)*K                                        # the picture's own centre line
sides = ((1, 'L'), (-1, 'R'))

# ---------- skeleton (name: parent, head, tail) ----------
B = {'root': (None, (0, 0, 0), (0, 0, .2)), 'hips': ('root', (0, 0, .62), (0, 0, .74)), 'spine': ('hips', (0, 0, .74), (0, 0, .9)),
     'chest': ('spine', (0, 0, .9), (0, 0, 1.1)), 'head': ('chest', (0, .02, 1.12), (0, .02, 1.6)), 'skirtB': ('hips', (0, .16, .66), (0, .29, .22))}
for s, x in (('L', 1), ('R', -1)):
    B |= {'arm'+s: ('chest', (x*.14, 0, 1.0), (x*.29, -.02, .85)), 'fore'+s: ('arm'+s, (x*.29, -.02, .85), (x*.44, -.05, .715)),
          'hand'+s: ('fore'+s, (x*.44, -.05, .715), (x*.53, -.07, .61)), 'sleeve'+s: ('fore'+s, (x*.38, -.03, .72), (x*.38, -.03, .42)),
          'thigh'+s: ('hips', (x*.11, 0, .56), (x*.125, 0, .33)), 'shin'+s: ('thigh'+s, (x*.125, 0, .33), (x*.137, .01, .09)),
          'foot'+s: ('shin'+s, (x*.137, .01, .09), (x*.14, -.13, .03)),
          'skirtF'+s: ('hips', (x*.10, -.15, .66), (x*.20, -.24, .22)), 'skirtS'+s: ('hips', (x*.18, .02, .66), (x*.33, .04, .30))}

# ---------- head ----------
HC = V(0, 0, 1.435); HR = V(.262, .262, .243)
def headshape(P):
    P = P.copy(); low = np.clip(-P[..., 2], 0, 1); front = np.clip(-P[..., 1], 0, 1)
    P[..., 0] *= 1-.20*low**2.2; P[..., 1] *= 1-.08*low**2
    P[..., 1] -= front*.070*np.exp(-(P[..., 0]/.085)**2-((P[..., 2]+.36)/.080)**2)          # soft nose
    P[..., 1] -= front*.030*np.exp(-((np.abs(P[..., 0])-.45)/.22)**2-((P[..., 2]+.50)/.20)**2)     # cheeks
    return P
k.ball(HC, HR, 'face', 'head', 72, 56, shape=headshape)
def onhead(x, z, off=0.):
    r = (z-HC[2])/HR[2]; low = min(1, max(0, -r)); q = 1-(x/(HR[0]*(1-.20*low**2.2)))**2-r*r
    p = V(x, -HR[1]*(1-.08*low**2)*math.sqrt(max(q, 0)), z); return p+unit(p-HC)*off
# eyes: outline read off the picture (right eye, pixels from the centre line)
EYE = spline([(68.5, 200), (55, 200.5), (37, 209), (27, 220), (29, 230), (41, 235), (57, 235), (67, 229), (70.5, 214)], 48, closed=True); EYE = np.vstack([EYE, EYE[:1]]); EC = V(49, 219)
for s in (1, -1):
    for mat, g, dx, dy, off in (('lash', 1.09, 1.0, -1.5, .0025), ('eye', 1.0, 0, 0, .0055)):
        P = np.array([[onhead(s*(EC[0]+(x-EC[0])*g*r+dx)*K*.972, 1+(px(0, EC[1]+(y-EC[1])*g*r+dy)[1]-1)*.972, off+.006*(1-r*r)*(mat == 'eye')) for r in np.linspace(.001, 1, 8)] for x, y in EYE])
        uv = np.array([[((x-EC[0])*r/60+.5, .5-(y-EC[1])*r/60) for r in np.linspace(.001, 1, 8)] for x, y in EYE]); k.grid(P, mat, 'head', uv=uv, cu=True, center=HC)

# ---------- hair: big glossy locks swept to one side, traced from the picture ----------
HH = V(.318, .300, .285)
def onhair(x, z, off):
    q = 1-(x/HH[0])**2-((z-1.43)/HH[2])**2; p = V(x, -HH[1]*math.sqrt(max(q, 0.0)), z); return p+unit(p-HC)*off
def lock(pts, w, off, d=.42, tip=1., root=.55, n=30):
    """pts in face-crop coordinates; w = width in the same units; full in the middle, pointed at the tip"""
    Q = spline([persp(*px(215+x/2.667+1, 20+y/2.667), -.30) for x, y in pts], n); t = np.linspace(0, 1, n); P = np.array([onhair(x, z, off+.012*math.sin(pi*a)) for (x, z), a in zip(Q, t)])
    r = w/2.667*K*.5*np.minimum(1, root+t*2.2)*(1-smooth(t, .55, 1.0)*.98*tip)
    N = unit(P-HC); T = unit(np.gradient(P, axis=0)); S = unit(np.cross(T, N)); N = np.cross(S, T); ang = np.linspace(0, 2*pi, 17); c, sn_ = np.cos(ang), np.sin(ang)
    G = P[:, None]+r[:, None, None]*(np.sign(c)*np.abs(c)**.9)[None, :, None]*S[:, None]+r[:, None, None]*(sn_*d)[None, :, None]*N[:, None]
    uv = np.stack([np.repeat(t[:, None], 17, 1), np.repeat((ang/2/pi)[None], n, 0)], -1); k.grid(G, 'hair', 'head', uv=uv, cv=True, center=P.mean(0))
th = np.linspace(0, 2*pi, 49); P = np.zeros((49, 16, 3))              # scalp under the locks
for i, t in enumerate(th):
    end = lerp(2.2, .80, smooth(max(0, -math.sin(t)), 0, .8))
    for j, a in enumerate(np.linspace(.001, end, 16)): P[i, j] = HC+V(math.cos(t)*math.sin(a), math.sin(t)*math.sin(a), math.cos(a))*(HR+.018)
k.grid(P, 'hairdark', 'head', cu=True, center=HC, thick=.012)
for pts, w, off in [
    (((250, 262), (322, 345), (420, 408), (530, 440), (604, 474), (624, 532), (588, 592)), 92, .024),     # main sweep, curls past the eye
    (((282, 250), (372, 318), (470, 376), (560, 420), (640, 470)), 84, .012), (((345, 246), (440, 312), (530, 360), (630, 410)), 78, .004), (((400, 240), (500, 290), (590, 345), (650, 400)), 70, -.004),
    (((262, 262), (262, 330), (292, 392), (338, 440)), 58, .020), (((232, 280), (232, 350), (262, 408), (306, 440)), 52, .012),   # short pieces over the brow
    (((250, 270), (205, 340), (172, 430), (160, 530), (186, 620), (236, 676)), 74, .004), (((225, 330), (190, 410), (178, 500), (192, 580), (234, 622)), 52, .020), (((215, 300), (160, 390), (134, 500), (142, 600), (180, 660)), 62, -.012),
    (((560, 330), (618, 400), (648, 490), (640, 580), (600, 640), (548, 668)), 66, .000), (((600, 360), (652, 450), (668, 540), (648, 620), (598, 668)), 58, -.012), (((590, 430), (628, 480), (634, 540), (612, 590), (572, 604)), 40, .022)]: lock(pts, w, off)

# ---------- hood ----------
def outline(sharp, soft, n):          # straight notch at the brow, then a smooth curve
    a = np.array(sharp, float); return np.vstack([np.vstack([a[0]+(a[1]-a[0])*t for t in np.linspace(0, 1, 8)[:-1]]), spline(soft, n)])
d2 = lambda L: [((x)*K, px(0, y)[1]) for x, y in L]
Oh = outline(d2([(0, 117), (27, 104)]), d2([(27, 104), (47, 118), (68, 138), (89, 170), (108, 212), (117.5, 250), (116, 284), (102, 304), (79, 316), (56, 322), (44, 334)]), 48)
Wh = spline(d2([(0, 25), (30, 34), (59, 55), (89, 91), (109, 135), (124, 183), (136.5, 220), (140.5, 250), (137, 274), (120, 298), (100, 313), (76, 325), (48, 338)]), len(Oh))
Oh = np.array([persp(a, b, -.33 if b > 1.15 else -.20) for a, b in Oh]); O, W = mir(Oh), mir(Wh); O = np.vstack([O, O[:1]]); W = np.vstack([W, W[:1]]); NP = len(O); HF = len(k.f)
def hood(t, i):
    o, w = O[i], W[i]; h = (o[1]-1.03)/.76; low = (1-smooth(abs(o[0]), .13, .30))*(1-smooth(h, .02, .18)); notch = (1-smooth(abs(o[0]), 0, .09))*smooth(h, .85, .95)
    yo = -.325-.045*smooth(h, .3, 1)+.215*low-.012*notch; yw = .03; yb = .43; ph = i/(NP-1)*2*pi
    if t < .5: a = t*pi; q = o+(w-o)*math.sin(a); return V(q[0], yo+(yw-yo)*(1-math.cos(a)), q[1])
    b = (t-.5)*pi; c = V(0, 1.42); q = c+(w-c)*math.cos(b); un = 1-smooth(math.cos(ph), -.9, .3)
    fold = 1+(.014*math.sin(ph*5+.8)+.045*un*math.sin(ph*9))*math.sin(2*b)*(1-smooth(b, .70, 1.10)); up_ = smooth(math.cos(ph), .2, 1)
    return V(q[0]*fold, yw+(yb-yw)*math.sin(b), q[1]-.05*math.sin(b)**2-.04*up_*math.sin(2*b))
T = np.r_[np.linspace(0, .5, 20), np.linspace(.5, .998, 18)[1:]]
k.grid([[hood(t, i) for i in range(NP)] for t in T], 'felt', 'head', cv=True, center=V(0, .05, 1.42), thick=.030, inner='lining', scale=2.6); hoodS = Surface(k, HF, len(k.f))
for m in (lambda p: p, flipx):       # embroidered crown over the brow only
    hoodS.patch(m([(359, 61), (327, 83), (294, 115), (273, 134)]), m([(359, 115), (331.5, 101.5), (309.5, 118), (289, 137)]), 'picture', .005, 44, 9)
    hoodS.line(m([(359, 60), (327, 82), (293, 114), (272, 134), (290, 140)]), .0022, 'seam', .005, curve=False)
k.tube([hood(.0, i)+V(0, -.004, 0) for i in range(NP-1)], .0040, 'glow', 'head', 6, closed=True)
WA = np.unwrap([math.atan2(w[0], w[1]-1.42) for w in W])
def hoodp(x, z):
    r = math.hypot(x, z); a = math.atan2(x, z) % (2*pi); i = np.interp(a, WA-WA[0], np.arange(NP)); i0 = int(i) % (NP-1); f = i-int(i)
    wr = lerp(np.linalg.norm(W[i0]-V(0, 1.42)), np.linalg.norm(W[i0+1]-V(0, 1.42)), f); t = .5+math.acos(min(1, r/wr))/pi; return lerp(hood(t, i0), hood(t, i0+1), f)
def sew(pts, r, mat='glow'):
    Q = np.array([hoodp(x, z) for x, z in pts]); k.tube(Q+unit(Q-V(0, .05, 1.42))*.005, r, mat, 'head', 5)
sew([(.125*math.sin(a), .125*math.cos(a)) for a in np.linspace(0, 2*pi, 49)], .0034)
for j in range(6):
    a = j*pi/3; e = V(math.sin(a), math.cos(a)); n = V(e[1], -e[0]); sew([e*q for q in np.linspace(.010, .100, 8)], .0034)
    for sg in (1, -1): sew([e*.055, e*.076+n*sg*.026], .0028)

# ---------- body ----------
def spinew(p, i=None):
    z = p[2]; a = smooth(z, .66, .80); b = smooth(z, .84, .98); return {'hips': 1-a, 'spine': a*(1-b), 'chest': a*b}
TF = len(k.f)
k.lathe([(.62, .165, .135), (.76, .165, .135), (.86, .172, .142), (.96, .166, .135), (1.03, .140, .115), (1.09, .095, .085)], 'cloth', spinew, scale=2.6, nu=44); bodyS = Surface(k, TF, len(k.f))
k.lathe([(1.00, .10, .09), (1.12, .088, .082), (1.24, .085, .08)], 'navy', 'chest', pts=6, nu=20)
bodyS.patch([(352, 340), (352, 372), (352, 404)], [(366, 340), (366, 372), (366, 404)], 'navy', .004, 14, 4)
for m in (lambda p: p, flipx):
    bodyS.patch(m([(353.5, 340), (353, 372), (352, 404)]), m([(333, 340), (332, 372), (327, 404)]), 'picture', .006, 16, 6)
    bodyS.line(m([(314, 340), (310, 368), (310.5, 398)]), .0036, 'glow'); bodyS.line(m([(352.5, 345), (352, 374), (351.5, 402)]), .0034, 'glow', .007); bodyS.line(m([(335, 345), (336.5, 374), (338.5, 402)]), .0034, 'glow', .007)
    for a, b_, c in (((319, 392), (313, 380), (311, 366)), ((321, 392), (320, 380), (318, 370)), ((323, 392), (326, 382), (326, 373)), ((317, 393), (309, 387), (306.5, 378)), ((325, 393), (330, 387), (331, 380))): bodyS.line(m([a, b_, c]), [.0060, .0055, .0010], 'embroid', -.0005, flat=.4)
# lapels: two flat bands crossing down to the brooch
for m, S_ in ((lambda p: p, -1), (flipx, 1)):
    inner = spline(m([(311, 283), (322, 291), (335, 303), (347, 317), (356, 334)]), 20); outer = spline(m([(290, 294), (301, 305), (314, 318), (327, 331), (340, 344)]), 20)
    P = np.zeros((20, 7, 3)); uv = np.zeros((20, 7, 2))
    for i in range(20):
        for j, q in enumerate(np.linspace(0, 1, 7)):
            c = lerp(inner[i], outer[i], q); X, Z = persp(*px(*c), -.19); t = i/19; P[i, j] = V(X, lerp(-.215, -.168, t**1.3)-.012*math.sin(pi*q)+.050*q*(1-t), Z); uv[i, j] = c[0]/700, 1-c[1]/700
    k.grid(P, 'picture', 'chest', uv=uv, center=V(0, .3, 1.1), thick=.012, inner='navy')
    edge_ = np.vstack([P[::-1, 0], P[0, 1:], P[1:, -1]]); k.tube(edge_+V(0, -.003, 0), .0036, 'glow', 'chest')
def flatring(z, rx, ry, h, mat, w=spinew, drop=0., tilt=0., out=.010, scale=4.):
    """belt: rounded strap around the waist; drop lowers its front"""
    th = np.linspace(0, 2*pi, 61); prof = [(0, -.5), (.75, -.5), (1, -.36), (1, 0), (1, .36), (.75, .5), (0, .5)]
    k.grid([[V((rx+o*out)*math.cos(t), (ry+o*out)*math.sin(t), z+q*h-drop*max(0, -math.sin(t))**1.6+tilt*math.cos(t)) for o, q in prof] for t in th], mat, w, cu=True, center=V(0, 0, z), scale=scale)
BF = len(k.f)
flatring(.829, .172, .143, .040, 'leather3', out=.014); flatring(.765, .170, .141, .105, 'leather', out=.012); flatring(.712, .194, .190, .066, 'leather3', drop=.050, out=.020); beltS = Surface(k, BF, len(k.f))
def gem(c, r, w):
    a = np.linspace(0, 2*pi, 41); q_ = np.linspace(.0005, 1, 9); P = np.array([[c+V(q*r*math.cos(t), -.016*(1-q**4)-.004*math.cos(q*9), q*r*math.sin(t)) for q in q_] for t in a])
    uv = np.array([[(.5+q*.5*math.cos(t), .5+q*.5*math.sin(t)) for q in q_] for t in a]); k.grid(P, 'gem', w, uv=uv, cu=True, center=c+V(0, .05, 0))
    k.tube([c+V((r+.003)*math.cos(t), .004, (r+.003)*math.sin(t)) for t in a[:-1]], .0055, 'glow', w, 8, closed=True)
gem(V(X0, -.214, px(0, 347)[1]), .042, 'chest'); gem(V(X0, -.176, px(0, 429)[1]), .032, spinew)
for m in (lambda p: p, flipx):
    Z = lambda x, y, d: np.array([px(x, y)[0], d, px(x, y)[1]])
    k.tube([Z(x, y, -.196+.0014*abs(x-C0)) for x, y in m([(345, 334), (331, 335), (330, 348), (344, 349)])], .0042, 'metal', 'chest', 6)
    beltS.line(m([(333, 424), (327, 416), (319, 414), (315, 419), (319, 426), (327, 430), (322, 435), (311, 434), (303, 427)]), .0040, 'metal', .003)
    beltS.line(m([(312, 409), (315, 414), (311, 420), (301, 426)]), .0040, 'glow', .004); beltS.line(m([(303, 411), (308, 418), (309, 424), (318, 427)]), .0036, 'glow', .004)
    beltS.line(m([(320, 419), (329, 425), (345, 422)]), .0018, 'metal', .008); p_, w_ = beltS.hit(*m([(329, 426)])[0], .008); k.ball(p_, .0085, 'glow', spinew, 10, 8)
    for a, b_ in (((342, 437), (345, 443)), ((341, 429), (337, 433)), ((350, 446), (354, 450))): beltS.line(m([a, b_]), [.0052, .0012], 'glow', .004, n=5)
    beltS.line(m([(359, 463), (364, 456), (371, 456), (373, 462), (367, 467), (360, 464), (356, 457), (352, 451)]), .0036, 'glow', .004)
beltS.line([(327, 429), (327.5, 440)], .0022, 'leather3', .010); 
def hang(pts, r, mat): k.tube([V(px(x, y)[0], d, px(x, y)[1]) for x, y, d in pts], r, mat, 'hips', 6)
hang([(327.5, 436, -.176), (328, 448, -.200), (328.5, 453, -.205)], .0022, 'leather3'); k.ball((px(328.5, 0)[0], -.207, px(0, 456.5)[1]), (.0135, .0125, .0145), 'wood', 'hips', 14, 10)
hang([(386, 430, -.166), (387.5, 455, -.190), (389, 482, -.200)], .0050, 'leather3'); hang([(394.5, 430, -.162), (395, 455, -.186), (395.5, 482, -.198)], .0050, 'leather3')
k.ball((px(393.5, 0)[0], -.205, px(0, 487)[1]), (.0255, .0235, .0215), 'bone', 'hips', 18, 12)
c = V(px(397.5, 0)[0], -.212, px(0, 502)[1]); k.tube([c+V(.019*math.cos(t), 0, .019*math.sin(t)) for t in np.linspace(0, 2*pi, 20, endpoint=False)], .0080, 'boot', 'hips', 8, closed=True); k.ball(c+V(0, -.002, 0), (.0085, .007, .014), 'glow', 'hips', 10, 8)

# ---------- skirt ----------
def skirtw(th, v, s):
    """th 0 = side, -pi/2 = front, pi/2 = back"""
    q = smooth(v, 0, .75); c = [('skirtF'+s, -.90), ('skirtS'+s, .15), ('skirtB', pi/2)]; o = {'hips': 1-q}
    if th <= c[0][1]: o[c[0][0]] = q; return o
    for (a, x), (b, y) in zip(c, c[1:]):
        if x <= th <= y: f = smooth(th, x, y); o[a] = q*(1-f); o[b] = q*f; return o
    o['skirtB'] = q; return o
HEM = ([6.5, 38.6, 78, 110, 180], [.423, .232, .372, .30, .255])
def panel(s, phi, v, lift=0., hem=None, flare=1.):
    """phi: degrees away from the front centre; v: 0 at the belt, 1 at the hem"""
    z = lerp(.69, np.interp(phi, *HEM) if hem is None else hem, v); e = (.69-z)/.48; f = math.radians(phi)
    fold = 1+.050*smooth(e, .15, 1)*math.sin(f*7.5+.4)*smooth(phi, 78, 110); r = lerp(.198, .336, e**.9)*fold*flare+lift
    return V(s*r*math.sin(f)+X0, -.90*r*math.cos(f), z)
pw = lambda s, S, phi, v, hem=None: skirtw(math.radians(phi)-pi/2, (.69-panel(s, phi, v, hem=hem)[2])/.44, S)
PH = np.r_[np.linspace(6.5, 38.6, 14), np.linspace(38.6, 78, 14)[1:], np.linspace(78, 180, 30)[1:]]; VV = np.linspace(0, 1, 18)
def strandw(w): return lambda p, ij: w
for s, S in sides:
    c = V(0, 0, .45); SF = len(k.f)
    k.grid([[panel(s, f, v, .010) for v in VV] for f in PH], 'cloth', lambda p, ij: pw(s, S, PH[ij[0]], VV[ij[1]]), center=c, thick=.012, inner='lining', scale=2.6); sk = Surface(k, SF, len(k.f))
    m = (lambda p: p) if s < 0 else flipx
    sk.patch(m([(352, 470), (347, 542.5), (290, 606.5), (249, 556)]), m([(337, 470), (322, 523), (293, 562), (264, 539)]), 'picture', .005, 60, 9)
    e_ = [(6.5, v) for v in np.linspace(.20, 1, 16)]+[(f, 1) for f in np.linspace(6.5, 38.6, 14)[1:]]+[(f, 1) for f in np.linspace(38.6, 78, 12)[1:]]
    k.tube([panel(s, f, v, .012) for f, v in e_[:29]], .0046, 'glow', lambda p, ij: pw(s, S, *e_[ij[0]])); k.tube([panel(s, f, v, .012) for f, v in e_[28:]], .0030, 'glowdim', lambda p, ij: pw(s, S, *e_[28+ij[0]]))
    # the hem band carries on around the back
    F2 = np.linspace(76, 180, 34); bq = lambda f, q: 1-q*.105/(.69-np.interp(f, *HEM)); G = np.array([[panel(s, f, bq(f, q), .014) for q in np.linspace(0, 1, 5)] for f in F2]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G[:, 2], axis=0), axis=1))]
    k.grid(G, 'trim', lambda p, ij: pw(s, S, F2[ij[0]], bq(F2[ij[0]], ij[1]/4)), uv=np.stack([np.repeat((L/L[-1])[:, None], 5, 1), np.repeat(np.linspace(1, 0, 5)[None], 34, 0)], -1), center=c, thick=.006)
    k.tube([panel(s, f, 1, .015) for f in F2], .0036, 'glow', lambda p, ij: pw(s, S, F2[ij[0]], 1))
    # blue inlay stripe with dark piping, feather embroidery
    sk.patch(m([(309, 466), (297, 492), (282, 536)]), m([(301, 466), (287, 492), (272, 534)]), 'blue', .0035, 16, 4)
    for L_ in ([(310, 466), (298, 492), (283, 537)], [(300, 466), (286, 492), (271, 534)]): sk.line(m(L_), .0030, 'seam', .004)
    for L_ in ([(297, 552), (303, 526), (309, 503)], [(300, 549), (309, 526), (315, 508)], [(303, 545), (313, 526), (323, 512)], [(295, 554), (297, 532), (299, 517)], [(292, 553), (288, 536), (286, 524)], [(290, 552), (282, 541), (278, 531)], [(287, 553), (277, 547), (271, 540)]): sk.line(m(L_), [.0070, .0085, .0012], 'embroid', -.0005, flat=.35)
    # long frayed tassels under the side of the hem
    r_ = np.random.default_rng(4)
    for f in np.linspace(47, 104, 24):
        p = panel(s, f, .97, .002); w = pw(s, S, f, 1); q = .055+.060*r_.random(); o = r_.uniform(-.012, .016)
        k.tube([p+V(0, 0, .012), p+V(s*(.012+o*.4), 0, -q*.45), p+V(s*(.020+o), -.004, -q)], np.array([.0075, .0095, .0008]), 'tassel', strandw(w), 5, flat=.45)
# dark layer inside, longest at the front centre
F3 = np.linspace(-180, 180, 73)
tail = lambda f: px(0, 599)[1]+.135*min(1, abs(f)/24) if abs(f) < 24 else lerp(px(0, 599)[1]+.135, .30, smooth(abs(f), 24, 60))
def under(f, v): s = 1 if f >= 0 else -1; return panel(s, abs(f), v, -.028, hem=tail(f), flare=.80)
k.grid([[under(f, v) for v in np.linspace(0, 1, 10)] for f in F3], 'navy', lambda p, ij: pw(1 if F3[ij[0]] >= 0 else -1, 'L' if F3[ij[0]] >= 0 else 'R', abs(F3[ij[0]]), ij[1]/9, tail(F3[ij[0]])), cu=True, center=V(0, 0, .45), thick=.006)

# ---------- legs and boots ----------
for s, S in sides:
    def legw(p, i=None):
        z = p[2]; a = smooth(z, .28, .38); f = 1-smooth(z, .07, .13); return {'thigh'+S: a, 'shin'+S: (1-a)*(1-f), 'foot'+S: (1-a)*f}
    x = s*.137+X0
    k.lathe([(.17, .058, .058), (.21, .070, .070), (.25, .074, .074), (.32, .078, .078), (.45, .086, .086), (.60, .085, .085)], 'navy', legw, (x-s*.004, 0), 24, pts=22, fold=lambda th, t: 1+.035*math.sin(t*34)*(1-t))
    k.lathe([(.030, .052, .056), (.09, .053, .056), (.14, .054, .057), (.176, .060, .064), (.196, .066, .070)], 'boot', legw, (x, 0), 26, thick=.010, pts=14)
    top = lambda a: V(x+.067*math.cos(a), .071*math.sin(a), .196+.018*abs(math.cos(a))-.016*max(0, -math.sin(a))); A_ = np.linspace(0, 2*pi, 30, endpoint=False)
    k.tube([top(a) for a in A_], .0042, 'glow', 'shin'+S, closed=True)
    for e in (-.009, .009): k.ball((x+e, -.074, .178), (.0055, .004, .0065), 'glow', 'shin'+S, 8, 6)
    def shoe(P): P = P.copy(); P[..., 2] = np.where(P[..., 2] < -.62, -.62, P[..., 2]); P[..., 0] *= 1+.10*np.clip(-P[..., 1], 0, 1); return P
    k.ball((x, -.052, .052), (.058, .108, .062), 'boot', 'foot'+S, 30, 18, shape=shoe)
    k.tube([V(x+.056*math.cos(t)*(1+.08*max(0, -math.sin(t))), -.052+.106*math.sin(t), .012) for t in A_], .0115, 'leather', 'foot'+S, closed=True); k.tube([V(x+.066*math.cos(t)*(1+.08*max(0, -math.sin(t))), -.052+.117*math.sin(t), .017) for t in A_], .0022, 'glowdim', 'foot'+S, 5, closed=True)
    for j in range(5): k.tube([V(x+e*.030, -.058-j*.0125-.004*(1-e*e), .158-j*.0155-abs(e)*.006) for e in np.linspace(-1, 1, 7)], .0050, 'leather3', 'shin'+S if j < 2 else 'foot'+S, 6)
    for sd in (-1, 1): k.tube([V(x+sd*.034, -.052, .168), V(x+sd*.036, -.074, .125), V(x+sd*.038, -.108, .086)], .0040, 'leather3', legw, 5)

# ---------- arms, bell sleeves, hands ----------
for s, S in sides:
    M = V(s, 1, 1); off0 = V(X0, 0, 0)
    C = spline([V(.135, 0, 1.000), V(.200, -.005, .925), V(.268, -.018, .845), V(.340, -.032, .720), V(.4035, -.040, .576)], 28); ql = np.linspace(0, 1, 28)
    HX, HZ = lambda q: np.interp(q, [0, .3, .5, .75, 1], [.052, .070, .080, .086, .072]), lambda q: np.interp(q, [0, .3, .5, .75, 1], [.058, .058, .068, .118, .186])
    def ring(q, a, g=0.):
        c = np.array([np.interp(q, ql, C[:, j]) for j in range(3)]); f = smooth(q, .3, 1); h = V(HX(q), 0, HZ(q)); fold = 1+.030*f*math.sin(a*3+1)*math.sin(q*pi)
        return (c+(h*math.cos(a)+V(.052*f, lerp(.080, .112, f), 0)*math.sin(a))*(1+g)*fold)*M+off0
    A = np.linspace(0, 2*pi, 41); Q = np.linspace(0, 1, 28)
    def slw(q, a):
        e = smooth(q, .30, .62); low = smooth(-math.cos(a), -.2, 1)*smooth(q, .5, 1)*.85; c = 1-smooth(q, 0, .16)
        return {'chest': c*.7, 'arm'+S: (1-c*.7)*(1-e), 'fore'+S: (1-c*.7)*e*(1-low), 'sleeve'+S: (1-c*.7)*e*low}
    ctr = C[14]*M; m = (lambda p: p) if s < 0 else flipx; AF = len(k.f)
    k.grid([[ring(q, a) for a in A] for q in Q], 'cloth', lambda p, ij: slw(Q[ij[0]], A[ij[1]]), cv=True, center=ctr, thick=.012, inner='lining', scale=2.6); slS = Surface(k, AF, len(k.f))
    Q2 = np.linspace(.885, .998, 5); uv = np.stack([np.repeat((np.arange(41)/40*2)[:, None], 5, 1), np.repeat(np.linspace(1, 0, 5)[None], 41, 0)], -1)[..., :]
    uv[..., 1] = np.linspace(0, 1, 5)[None]; k.grid([[ring(q, a) for q in Q2] for a in A], 'trim', lambda p, ij: slw(Q2[ij[1]], A[ij[0]]), uv=uv, center=ctr, offset=.005, thick=.006)
    k.tube([ring(1.0, a, .02) for a in A[:-1]], .0050, 'glow', lambda p, ij: slw(1, A[ij[0] % 40]), closed=True)
    slS.line(m([(262, 374), (266, 392), (272, 425), (275, 448), (275, 468)]), .0036, 'glow', .004); slS.line(m([(271, 374), (275, 396), (279, 415)]), .0032, 'glow', .004)
    # shoulder guard: stiff leather plate with raised border and sign
    qa = lambda u, v: ring(lerp(.04, .29, u), lerp(-1.25, .80, v), .10+.03*math.sin(pi*v)); aw = {'arm'+S: .75, 'chest': .25}; U_ = np.linspace(0, 1, 9)
    k.grid([[qa(u, v) for v in U_] for u in U_], 'leather', strandw(aw), center=ctr, thick=.014)
    bd = [(u, 0) for u in U_]+[(1, v) for v in U_[1:]]+[(u, 1) for u in U_[::-1][1:]]+[(0, v) for v in U_[::-1][1:-1]]; k.tube([qa(*p) for p in bd], .0070, 'leather3', strandw(aw), closed=True)
    bi = [(.18+.64*u, .12+.76*v) for u, v in bd]; k.tube([qa(*p) for p in bi], .0026, 'leather3', strandw(aw), 5, closed=True)
    for L_ in ([(.28, .30), (.72, .42), (.30, .52)], [(.72, .28), (.45, .40), (.72, .56)]): k.tube([qa(*p) for p in spline(L_, 10)], .0034, 'leather3', strandw(aw), 5)
    # forearm, glowing cuff, slim hand
    fa = [V(.31, -.03, .845)*M+off0, V(.38, -.045, .775)*M+off0, V(.447, -.060, .708)*M+off0]; k.tube(spline(fa, 8), np.linspace(.040, .029, 8), 'navy', 'fore'+S, 14)
    D = unit(V(.62, -.10, -.76)); N_ = unit(np.cross(D, V(0, 1, 0))); N_ = N_ if N_[0] < 0 else -N_; Y_ = unit(np.cross(N_, D)); Y_ = Y_ if Y_[1] > 0 else -Y_
    w0 = V(.436, -.060, .722); at = lambda d, y, n: (w0+D*d+Y_*y+N_*n)*M+off0
    for d, r in ((.000, .034), (.014, .036), (.028, .033)): k.tube([at(d, r*math.cos(a), r*.9*math.sin(a)) for a in np.linspace(0, 2*pi, 20, endpoint=False)], .0050, 'glow' if d != .014 else 'glowdim', 'fore'+S, closed=True)
    a = np.linspace(0, 2*pi, 17); prof = [(-.006, .022, .020), (.020, .024, .020), (.040, .031, .020), (.060, .034, .019), (.078, .032, .016), (.090, .027, .012), (.094, .012, .005), (.095, .001, .001)]
    k.grid([[at(d, y*math.cos(t), n*math.sin(t)) for t in a] for d, y, n in prof], 'skin', 'hand'+S, cv=True, center=at(.045, 0, 0))
    for y, L, fan, curl in ((-.023, .066, -.16, .10), (-.0075, .076, -.05, .13), (.0085, .070, .05, .20), (.023, .054, .16, .32)):
        P_ = [V(.074, y, .001)]; ang_ = .04
        for l in (.42, .33, .25): P_.append(P_[-1]+L*l*V(math.cos(ang_)*math.cos(fan), math.sin(fan), math.sin(ang_))); ang_ += curl
        k.tube(spline([at(*p) for p in P_], 11), np.array([.0108, .0112, .0110, .0106, .0106, .0102, .0096, .0090, .0078, .0058, .0020]), 'skin', 'hand'+S, 10)
    k.tube(spline([at(.026, -.018, .008), at(.046, -.034, .020), at(.066, -.038, .032), at(.084, -.034, .040)], 9), np.array([.0130, .0134, .0128, .0120, .0116, .0108, .0092, .0066, .0024]), 'skin', 'hand'+S, 10)

# ---------- materials ----------
tone, nrm = tx.cloth(); clothN = tx.save('cloth_n', nrm, TEX+'/cloth_n.png', True); tint = lambda c: tone[..., None]*np.array(c)
clothC = tx.save('cloth_c', tint((.66, .62, .61)), TEX+'/cloth_c.png'); feltC = tx.save('felt_c', tint((.88, .82, .79)), TEX+'/felt_c.png'); liningC = tx.save('lining_c', tint((.07, .11, .30)), TEX+'/lining_c.png')
big = np.clip(np.stack([RF.up(REF[..., c], 2) for c in range(3)], -1), 0, 1); m2 = MASK[::3, ::3]
lv = np.clip((big[..., 1]+big[..., 2])/2-.30*big[..., 0]-.36, 0, 1)*.9
pictC = tx.save('pict_c', (big*.60)[::-1], TEX+'/pict_c.png')
M3 = MASK[..., None]; soft = np.clip(RF.blur(MASK, 4.), 0, 1)[..., None]; lvl3 = RF.up(np.clip((REF[..., 1]+REF[..., 2])/2-.30*REF[..., 0]-.40, 0, 1), 3)[..., None]
g3 = np.clip(RF.up(REF[..., 1]-.55*REF[..., 0], 3), 0, 1); crown = np.clip((g3-.36)/.24, 0, 1)[..., None]**1.4*(np.arange(2100) < 460)[:, None, None]
pictE = tx.save('pict_e', np.clip(M3*np.array((.22, .90, 1.))+soft*np.array((.0, .10, .28))+lvl3*np.array((.06, .30, .44))+crown*np.array((.22, .75, .90)), 0, 1)[::-1], TEX+'/pict_e.png')
rec = RF.rectify(MASK, [(352, 470), (346.5, 543), (289, 607.5), (250, 562)], [(337, 470), (323, 524), (293, 562), (262, 540)], 3)[..., None]
trimC = tx.save('trim_c', (np.array((.17, .27, .40))+rec*np.array((.1, .4, .45)))[::-1], TEX+'/trim_c.png'); trimE = tx.save('trim_e', np.clip(rec*np.array((.22, .90, 1.)), 0, 1)[::-1], TEX+'/trim_e.png')
gemE = tx.save('gem_e', tx.gem2(), TEX+'/gem_e.png'); eyeE = tx.save('eye_e', tx.eye(), TEX+'/eye_e.png'); hairC = tx.save('hair_c', tx.hair(), TEX+'/hair_c.png'); faceC = tx.save('face_c', tx.face(), TEX+'/face_c.png')
def material(name, col=(1, 1, 1), rough=.8, metal=0., img=None, nimg=None, ns=1., em=None, eimg=None, es=1.):
    mt = bpy.data.materials.new(name); mt.use_nodes = True; nt = mt.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); I = b.inputs
    I['Roughness'].default_value = rough; I['Metallic'].default_value = metal
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'AO'
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
    mx.inputs[6].default_value = (*col, 1); nt.links.new(vc.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], I['Base Color'])
    def im(i): n = nt.nodes.new('ShaderNodeTexImage'); n.image = i; return n
    if img: nt.links.new(im(img).outputs[0], mx.inputs[6])
    if nimg:
        n = nt.nodes.new('ShaderNodeNormalMap'); n.inputs[0].default_value = ns; nt.links.new(im(nimg).outputs[0], n.inputs[1]); nt.links.new(n.outputs[0], I['Normal'])
    if em or eimg:
        I['Emission Strength'].default_value = es
        if eimg: nt.links.new(im(eimg).outputs[0], I['Emission Color'])
        else: I['Emission Color'].default_value = (*em, 1)
    return mt
MT = dict(cloth=dict(img=clothC, nimg=clothN, rough=.92, ns=.8), felt=dict(img=feltC, nimg=clothN, rough=.95, ns=.9), lining=dict(img=liningC, rough=.95), navy=dict(col=(.012, .022, .060), rough=.8), blue=dict(col=(.20, .30, .66), nimg=clothN, ns=.4, rough=.8),
  leather=dict(col=(.022, .026, .052), rough=.72), leather3=dict(col=(.075, .070, .105), rough=.65), seam=dict(col=(.035, .040, .075), rough=.8), embroid=dict(col=(.33, .30, .33), rough=.7), tassel=dict(col=(.060, .072, .155), rough=.85), wood=dict(col=(.17, .09, .07), rough=.5),
  boot=dict(col=(.016, .019, .034), rough=.30), metal=dict(col=(.32, .38, .52), rough=.35, metal=.8), bone=dict(col=(.72, .70, .74), rough=.45), skin=dict(col=(.72, .46, .42), rough=.6), face=dict(img=faceC, rough=.72), hair=dict(img=hairC, rough=.42), hairdark=dict(col=(.10, .11, .24), rough=.7), lash=dict(col=(.010, .018, .070), rough=.8),
  picture=dict(img=pictC, eimg=pictE, es=1.25, rough=.7), trim=dict(img=trimC, eimg=trimE, es=1.0, rough=.7), gem=dict(col=(.02, .1, .15), eimg=gemE, es=1.4, rough=.3), eye=dict(col=(.02, .08, .10), eimg=eyeE, es=1.35, rough=.35),
  glow=dict(col=(.02, .12, .16), em=(.10, .96, .93), es=1.35, rough=.5), glowdim=dict(col=(.03, .10, .18), em=(.01, .20, .55), es=.6, rough=.6))

me = bpy.data.meshes.new('Mage'); me.from_pydata(k.v, [], k.f); ob = bpy.data.objects.new('Mage', me); bpy.context.scene.collection.objects.link(ob)
for n in k.mats: me.materials.append(material(n, **MT[n]))
me.polygons.foreach_set('material_index', k.m); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
uvl = me.uv_layers.new(name='UV'); uvl.data.foreach_set('uv', [c for f in k.uv for uv in f for c in uv])
VG = {n: ob.vertex_groups.new(name=n) for n in B}
for i, w in enumerate(k.w):
    t = sum(w.values())
    for n, x in w.items():
        if x/t > .004: VG[n].add([i], float(x/t), 'REPLACE')
bpy.context.view_layer.objects.active = ob; ob.select_set(True)
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.00012); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=.00005); bm.to_mesh(me); bm.free()
me.set_sharp_from_angle(angle=math.radians(50))
print('TRIS', sum(len(p.vertices)-2 for p in me.polygons), 'VERTS', len(me.vertices), 'MATS', len(k.mats))

# ---------- baked occlusion in vertex colours ----------
sc = bpy.context.scene; ca = me.color_attributes.new('AO', 'BYTE_COLOR', 'CORNER'); me.color_attributes.active_color = ca; me.color_attributes.render_color_index = 0
wd = bpy.data.worlds.new('W'); sc.world = wd; wd.use_nodes = True; wd.light_settings.distance = .45
sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.device = 'CPU'; sc.render.bake.target = 'VERTEX_COLORS'; sc.render.bake.margin = 0
if 'check' not in ARGS or 'export' in ARGS: bpy.ops.object.bake(type='AO')
a = np.empty(len(ca.data)*4, np.float32); ca.data.foreach_get('color', a); a = a.reshape(-1, 4); q = .22+.78*np.clip(a[:, 0], 0, 1)**.8
a[:, 0] = q; a[:, 1] = q+(1-q)*.03; a[:, 2] = q+(1-q)*.10; a[:, 3] = 1; ca.data.foreach_set('color', a.ravel())

# ---------- armature ----------
ar = bpy.data.armatures.new('Rig'); rig = bpy.data.objects.new('Rig', ar); sc.collection.objects.link(rig)
bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
for n, (p, h, t) in B.items():
    e = ar.edit_bones.new(n); e.head, e.tail = h, t; e.parent = ar.edit_bones[p] if p else None
bpy.ops.object.mode_set(mode='OBJECT'); ob.parent = rig; md = ob.modifiers.new('Rig', 'ARMATURE'); md.object = rig
exec(open(HERE+'/anim.py').read()) if os.path.exists(HERE+'/anim.py') else None
exec(open(HERE+'/finish.py').read())
exec(open(HERE+'/check.py').read())
