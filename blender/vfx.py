"""Magic sprites lifted from the reference picture's light (black = nothing, added over the scene)."""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import ref as R, textures as tx, numpy as np
im = R.load(HERE+'/../out/ref.webp'); N = 3; ch = [np.clip(R.up(im[..., c], N), 0, 1) for c in range(3)]; c = (ch[1]+ch[2])/2-.45*ch[0]
fill = np.clip((ch[1]-.50)/.25, 0, 1); hot = np.clip((ch[1]-.74)/.18, 0, 1); hot = hot*hot*(3-2*hot); mask = R.lines(im, N)
def tint(v, h): return np.array((.04, .72, .84))*v[..., None]+np.array((.34, .24, .14))*(h*v)[..., None]
looks = {'ribbon': tint(np.clip(.26*fill+.42*hot+.75*mask, 0, 1), mask), 'orb': tint(np.clip(.22*fill+.95*hot, 0, 1), hot)}
y, x = np.mgrid[:700*N, :700*N]/N
sm = lambda a, b, t: np.clip((t-a)/(b-a), 0, 1)
def cut(name, x0, y0, x1, y1, keep):
    k = keep*sm(x0, x0+5, x)*sm(x1, x1-5, x)*sm(y0, y0+3, y)*sm(y1, y1-9, y); tx.save(name, (looks[name]*k[..., None])[y0*N:y1*N, x0*N:x1*N][::-1], HERE+f'/../web/{name}.png')
cut('ribbon', 138, 470, 264, 655, 1-(sm(209, 212, x)*sm(552, 546, y)))
cut('orb', 136, 330, 214, 446, 1-sm(-1, 2, (x-206)+(y-421)*1.0-0)*sm(395, 400, y))
