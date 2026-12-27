"""python3 tools/pack-art.py : cuts and shrinks the delivered pictures in art/ into the two sheets the game loads (needs Pillow).
fx.webp: 4 x 3 cells of 256 px, each picture centred on its anchor. ui.webp: 8 x 5 cells of 96 px."""
from pathlib import Path
from PIL import Image
A = Path(__file__).resolve().parent.parent; G = A/'game'/'art'; G.mkdir(exist_ok=True)
def cell(src, box, size, pad=.04):
    im = Image.open(A/'art'/src).convert('RGBA').crop(box); s = size*(1-2*pad)/max(im.size); im = im.resize((max(1, round(im.width*s)), max(1, round(im.height*s))), Image.LANCZOS); o = Image.new('RGBA', (size, size)); o.paste(im, ((size-im.width)//2, (size-im.height)//2)); return o
def around(c, r): return (c[0]-r, c[1]-r, c[0]+r, c[1]+r)      # square cut with the anchor in the middle
def sheet(cells, cols, rows, size, out, q):
    S = Image.new('RGBA', (cols*size, rows*size)); [S.paste(c, (i % cols*size, i//cols*size)) for i, c in enumerate(cells)]; S.save(G/out, quality=q, method=6, alpha_quality=90); print(out, S.size, (G/out).stat().st_size//1024, 'KB')
FX = [('A-01/v02/core.png', (627, 619), 440), ('A-01/v02/halo.png', (626, 622), 372), ('A-01/v02/crack.png', (629, 626), 446), ('A-01/v03/tail.png', (622, 654), 480), ('A-01/v03/shard.png', (628, 612), 482), ('A-01/v03/mark.png', (626, 628), 456),
      ('A-02/v02/normal.png', (627, 620), 460), ('A-02/v02/perfect.png', (626, 598), 450), ('A-02/v02/empty.png', (627, 627), 505), ('A-02/v02/riposte.png', (626, 608), 500)]
sheet([cell(f, around(c, r), 256, 0) for f, c, r in FX], 4, 3, 256, 'fx.webp', 86)
xywh = lambda x, y, w, h: (x, y, x+w, y+h); R = 'A-04/v01/resources.png'; T = 'A-07/v01/team.png'; C = 'A-08/v01/coach.png'
UI = [cell(R, xywh(x, y, 310, 320), 96, .02) for y in (0, 322, 642) for x in (34, 344, 654, 964, 1274)]      # empty, part, full; frost heat focus guard combo
UI += [Image.new('RGBA', (96, 96))]+[cell(C, xywh(*b), 96) for b in ((44, 24, 370, 414), (444, 41, 430, 368), (913, 32, 391, 392), (1346, 50, 409, 368), (30, 456, 380, 417), (455, 478, 420, 352), (891, 466, 430, 404), (1335, 456, 428, 417))]
UI += [cell(T, xywh(*b), 96) for b in ((13, 22, 386, 401), (417, 22, 368, 400), (785, 29, 403, 425), (1188, 11, 387, 412), (1576, 18, 395, 403), (71, 447, 282, 320), (430, 451, 339, 309), (826, 454, 341, 315), (1253, 442, 269, 327), (1608, 443, 342, 325))]
sheet(UI, 8, 5, 96, 'ui.webp', 88)
