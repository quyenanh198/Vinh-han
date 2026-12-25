"""Procedural textures, drawn with numpy and saved as PNG."""
import numpy as np, math, bpy
def save(name, rgb, path, linear=False):
    h, w = rgb.shape[:2]
    im = bpy.data.images.new(name, w, h, alpha=False, is_data=linear)
    a = np.ones((h, w, 4), np.float32); a[..., :3] = np.clip(rgb, 0, 1)
    im.pixels.foreach_set(a.ravel()); im.filepath_raw = path; im.file_format = 'PNG'; im.save()
    return im
def noise(n, cells, seed):
    r = np.random.default_rng(seed); g = r.random((cells, cells)); t = np.arange(n)/n*cells
    i = t.astype(int); f = t-i; f = f*f*(3-2*f); j = (i+1) % cells
    a = g[i][:, i]*(1-f)+g[i][:, j]*f; b = g[j][:, i]*(1-f)+g[j][:, j]*f
    return a*(1-f[:, None])+b*f[:, None]
def normal(h, k):
    dx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))*k; dy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))*k
    n = np.stack([-dx, -dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n*.5+.5
def cloth(n=512):
    y, x = np.mgrid[:n, :n]/n*2*math.pi
    weave = np.maximum(np.sin(x*40)*np.cos(y*20), np.sin(y*40)*np.cos(x*20))
    big = sum(noise(n, c, c)*a for c, a in ((4, .5), (9, .3), (23, .2)))
    h = weave*.5+noise(n, 90, 5)*.9
    tone = .86+.11*(big-.5)+.09*(h-.45)
    return tone, normal(h, .55)
class Ink:
    def __init__(s, w, h): s.w, s.h = w, h; s.d = np.full((h, w), 1e9); s.y, s.x = np.mgrid[:h, :w].astype(float)
    def line(s, pts, r):
        """distance to polyline minus radius; wraps horizontally"""
        P = np.array(pts, float)
        for a, b in zip(P[:-1], P[1:]):
            for o in (-s.w, 0, s.w):
                A = a+(o, 0); B = b+(o, 0); m = 14
                x0, x1 = int(max(0, min(A[0], B[0])-m)), int(min(s.w, max(A[0], B[0])+m)); y0, y1 = int(max(0, min(A[1], B[1])-m)), int(min(s.h, max(A[1], B[1])+m))
                if x1 <= x0 or y1 <= y0: continue
                X = s.x[y0:y1, x0:x1]-A[0]; Y = s.y[y0:y1, x0:x1]-A[1]; d = B-A
                t = np.clip((X*d[0]+Y*d[1])/max(d@d, 1e-9), 0, 1)
                D = np.hypot(X-t*d[0], Y-t*d[1])-r
                s.d[y0:y1, x0:x1] = np.minimum(s.d[y0:y1, x0:x1], D)
    def mask(s): return np.clip(.5-s.d, 0, 1), np.exp(-np.maximum(s.d, 0)/3.5)
def spiral(c, r, turns, a0, sgn=1, n=40):
    t = np.linspace(0, 1, n); a = a0+sgn*t*turns*2*math.pi; q = r*(1-t*.88)
    return np.stack([c[0]+q*np.cos(a), c[1]+q*np.sin(a)], 1)
def trim(w=1024, h=160):
    k = Ink(w, h); m = h/2
    k.line([(0, 9), (w, 9)], 4.5); k.line([(0, h-9), (w, h-9)], 4.5)
    k.line([(0, 25), (w, 25)], 1.2); k.line([(0, h-25), (w, h-25)], 1.2)
    step = w/4
    for i in range(4):
        x = step*(i+.5)
        for sx in (-1, 1):
            k.line(spiral((x+sx*42, m+10), 27, 1.6, math.pi/2 if sx > 0 else math.pi/2, sx), 2.6)
            k.line(spiral((x+sx*84, m-14), 18, 1.4, -math.pi/2, -sx), 2.2)
            k.line([(x+sx*42, m+37), (x+sx*64, m+30), (x+sx*84, m-32)], 2.0)
            k.line([(x, m-40), (x+sx*13, m-14), (x, m+12)], 2.6)
        k.line([(x, m+16), (x, m+38)], 2.4)
        e = step*i
        k.line([(e-13, m), (e, m+26), (e+13, m), (e, m-26), (e-13, m)], 2.6); k.line([(e, m-6), (e, m+6)], 3)
    return k.mask()
def gem(n=256):
    k = Ink(n, n); c = n/2
    k.line([(c+c*.86*math.cos(a), c+c*.86*math.sin(a)) for a in np.linspace(0, 6.2832, 60)], 6)
    for i in range(3): k.line(spiral((c, c), c*.66, .85, i*2.094), 6)
    return k.mask()

def hair(w=256, h=128):
    """smooth painted locks: u root to tip, v around (0.25 faces out); dark creases at the edges"""
    v, u = np.mgrid[:h, :w]; u = u/w; v = v/h; out = np.clip(np.sin(v*2*math.pi), 0, 1); line = noise(256, 9, 3)[:h, :1]*np.ones((1, w))
    t = np.clip(out*1.25, 0, 1)**.9*(1-.40*(1-u)**3)+(line-.5)*.10
    return np.array((.17, .20, .46))*(1-t[..., None])+np.array((.84, .81, .88))*t[..., None]
def face(w=512, h=256):
    """matches the head ball: u .75 is the front, v 0 the crown. Warm low centre, cool violet toward brow and edges"""
    v, u = np.mgrid[:h, :w]; a = (u/w-.75)*2*math.pi; v = v/h
    warm = np.exp(-(a/1.45)**4)*(1/(1+np.exp(-(v-.535)/.030))); mid = np.exp(-(a/.42)**2)*np.exp(-((v-.50)/.13)**2)
    c = np.array((.54, .47, .62))[None, None]*np.ones((h, w, 1)); q = np.clip(warm*.95+.35*mid, 0, 1)[..., None]; c = c*(1-q)+np.array((1., .85, .75))*q
    low = np.clip((v-.72)/.16, 0, 1)[..., None]; return c*(1-low*.30)+np.array((.55, .56, .80))*low*.30
def eye(n=128):
    y, x = np.mgrid[:n, :n]/n-.5; r = np.hypot(x*1.25, (y+.02)*1.7)*2; t = np.clip(1-r, 0, 1)[..., None]**.8; low = np.clip(.5-y*1.6, 0, 1)[..., None]
    return np.array((.05, .86, .92))*(1-t)+(np.array((.62, 1., .94))*low+np.array((.24, 1., .95))*(1-low))*t
def gem2(n=256):
    y, x = np.mgrid[:n, :n]/n-.5; r = np.hypot(x, y)*2; rings = sum(np.exp(-((r-c)/.035)**2)*a for c, a in ((.42, .7), (.64, .6), (.86, .8)))
    core = np.exp(-(r/.50)**2); m = np.clip(core+rings, 0, 1)[..., None]; return np.array((.03, .50, .66))*(1-m)+np.array((.55, 1., .98))*m
