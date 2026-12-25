"""Turns the glowing line work of the reference picture into crisp textures."""
import numpy as np, bpy
def load(path):
    im = bpy.data.images.load(path); w, h = im.size; a = np.empty(w*h*4, np.float32); im.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1, :, :3].astype(float)   # top row first
def blur(a, s):
    r = int(3*s)+1; k = np.exp(-.5*(np.arange(-r, r+1)/s)**2); k /= k.sum(); p = np.pad(a, r, mode='edge')
    p = np.apply_along_axis(np.convolve, 0, p, k, 'same'); p = np.apply_along_axis(np.convolve, 1, p, k, 'same'); return p[r:-r, r:-r]
def up(a, n):          # smooth enlargement
    h, w = a.shape; F = np.fft.fftshift(np.fft.fft2(a)); H, W_ = h*n, w*n; G = np.zeros((H, W_), complex); y, x = (H-h)//2, (W_-w)//2; G[y:y+h, x:x+w] = F
    return np.fft.ifft2(np.fft.ifftshift(G)).real*n*n
def lines(img, n=3):
    c = (img[..., 1]+img[..., 2])/2-.35*img[..., 0]; d = c-blur(c, 5.5); e = up(blur(d, .55), n); lvl = up(c, n)
    m = np.clip((e-.035)/.11, 0, 1); return m*m*(3-2*m)*np.clip((lvl-.18)/.22, 0, 1)
def sample(a, x, y, n): return a[np.clip((y*n).astype(int), 0, a.shape[0]-1), np.clip((x*n).astype(int), 0, a.shape[1]-1)]
def rectify(m, outer, inner, n, w=768, h=128):
    """straightens the picture area between two polylines into a strip, then mirrors it so that it tiles"""
    o, i = np.array(outer, float), np.array(inner, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff((o+i)/2, axis=0), axis=1))]; u = np.linspace(0, L[-1], w//2); v = np.linspace(0, 1, h)[:, None]
    P = lambda q, k: np.interp(u, L, q[:, k])[None]
    X = P(o, 0)*(1-v)+P(i, 0)*v; Y = P(o, 1)*(1-v)+P(i, 1)*v; s = sample(m, X, Y, n); return np.concatenate([s, s[:, ::-1]], 1)
