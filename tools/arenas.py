# Pinta a vista da janela da arena para cada grupo de monstros (no mesmo estilo de volcano.py).
# Uso: python3 tools/arenas.py   (lê assets/bg-arena2.webp, grava assets/bg-arena-<nome>.webp)
# O quarto é o mesmo; só a paisagem da janela muda. A cor do quarto e os efeitos vivos ficam em stage.js (ARENAS).
import math, random
from PIL import Image, ImageDraw, ImageFilter
A = 'assets/'; X, Y, W, H, K = 380, 480, 540, 480, 4
hexc = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
mix = lambda a, b, t: tuple(round(p + (q - p) * t) for p, q in zip(a, b))
P = lambda pts: [(x * K, y * K) for x, y in pts]
class Pic:
    def __init__(s, stops, y0=50, y1=380):
        s.im = Image.new('RGB', (W * K, H * K)); s.d = ImageDraw.Draw(s.im)
        for y in range(H * K):
            t = min(1, max(0, (y / K - y0) / (y1 - y0)))
            for (a, ca), (b, cb) in zip(stops, stops[1:]):
                if a <= t <= b: s.d.line([(0, y), (W * K, y)], fill=mix(hexc(ca), hexc(cb), (t - a) / (b - a))); break
    def poly(s, pts, c): s.d.polygon(P(pts), fill=hexc(c))
    def ell(s, x, y, rx, ry, c): s.d.ellipse([(x - rx) * K, (y - ry) * K, (x + rx) * K, (y + ry) * K], fill=hexc(c))
    def glow(s, cx, cy, r, col, a, sq=1):  # brilho largo, feito pequeno e ampliado
        q = 8; g = Image.new('L', (W * K // q, H * K // q)); ImageDraw.Draw(g).ellipse([(cx - r) * K / q, (cy - r * sq) * K / q, (cx + r) * K / q, (cy + r * sq) * K / q], fill=a); g = g.filter(ImageFilter.GaussianBlur(r * K / q * .45)).resize(s.im.size, Image.BICUBIC); s.im.paste(Image.new('RGB', s.im.size, hexc(col)), (0, 0), g)
    def ridge(s, y, amp, n, c, seed, floor=480, sharp=False):
        random.seed(seed); pts = [(0, floor)]; x = 0
        while x <= W: pts.append((x, y + random.uniform(-amp, amp) * (1 if sharp else .6))); x += W / n
        pts += [(W, floor)]; s.poly(pts, c)
    def tree(s, x, y, h, c, c2=None):  # pinheiro de três andares
        for i in range(3): w = h * (.42 - i * .1); top = y - h * (.38 + i * .3); s.poly([(x - w, y - h * .18 - i * h * .28), (x, top - h * .2), (x + w, y - h * .18 - i * h * .28)], c if i % 2 == 0 or not c2 else c2)
        s.poly([(x - h * .04, y), (x - h * .04, y - h * .2), (x + h * .04, y - h * .2), (x + h * .04, y)], '#2a1a14')
def finish(pic, name):
    src = Image.open(A + 'bg-arena2.webp').convert('RGB'); m = Image.new('L', pic.im.size)
    ImageDraw.Draw(m).polygon(P([(39, 445), (38, 210), (49, 153), (82, 100), (130, 68), (190, 56), (348, 56), (406, 69), (457, 102), (487, 153), (497, 210), (496, 445)]), fill=255)
    im = pic.im.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.7)); src.paste(im, (X, Y), m.resize((W, H), Image.LANCZOS)); src.save(A + f'bg-arena-{name}.webp', quality=90, method=6); print('ok', name)

# ---------- pântano: noite verde, névoa, árvores mortas e cogumelos que brilham (gosma, cogumelo) ----------
p = Pic([(0, '#0e1f26'), (.35, '#1d3d3a'), (.7, '#3d6b4a'), (1, '#7fae6a')])
p.glow(150, 120, 46, '#e8ffd0', 200); p.ell(150, 120, 30, 30, '#eef8d8'); p.ell(160, 114, 26, 26, '#d8ecbe')
random.seed(7)
for _ in range(26): x, y = random.uniform(60, 480), random.uniform(70, 230); p.ell(x, y, 1.6, 1.6, '#dfffd0')
p.ridge(300, 22, 7, '#1e3a34', 3); p.ridge(330, 14, 9, '#163029', 5)
for x, h, lean in ((92, 210, -.12), (430, 240, .1), (360, 150, -.05)):  # árvores mortas com galhos
    b = (x, 352); t = (x + lean * h, 352 - h); p.poly([(b[0] - 9, b[1]), (t[0] - 3, t[1]), (t[0] + 3, t[1]), (b[0] + 9, b[1])], '#0f1d1c')
    for f, s in ((.55, -1), (.7, 1), (.82, -1)): yy = 352 - h * f; xx = x + lean * h * f; p.poly([(xx, yy), (xx + s * h * .3, yy - h * .16), (xx + s * h * .32, yy - h * .13), (xx, yy + 8)], '#0f1d1c')
p.poly([(0, 360), (120, 348), (260, 356), (400, 346), (540, 356), (540, 480), (0, 480)], '#1a3a2c')
p.poly([(0, 392), (540, 392), (540, 480), (0, 480)], '#2f5a44'); p.poly([(40, 392), (500, 392), (470, 420), (70, 420)], '#3f7a5a')  # água parada
for x, y, r in ((140, 380, 24), (186, 386, 14), (330, 376, 26), (378, 384, 15), (252, 388, 11), (458, 382, 20), (92, 392, 12)):  # cogumelos
    p.glow(x, y - r * .3, r * 2.2, '#7affc0', 150); p.poly([(x - r * .22, y + r * .6), (x - r * .16, y - r * .2), (x + r * .16, y - r * .2), (x + r * .22, y + r * .6)], '#d8f0d0'); p.ell(x, y - r * .25, r, r * .55, '#4ef0a8'); p.ell(x - r * .3, y - r * .4, r * .18, r * .12, '#d8ffe8'); p.ell(x + r * .35, y - r * .3, r * .14, r * .1, '#d8ffe8')
for y, a in ((330, 150), (360, 190), (395, 120)): p.glow(270, y, 300, '#a8d8b8', a, .12)  # névoa
finish(p, 'swamp')

# ---------- acampamento na floresta: entardecer, pinheiros, barracas e fogueira (goblin, ogro) ----------
p = Pic([(0, '#2a2350'), (.35, '#6a3d6a'), (.62, '#d86a4e'), (.82, '#f4a65a'), (1, '#ffd890')])
p.glow(300, 300, 90, '#ffd27a', 230); p.ell(300, 300, 34, 34, '#ffe8a8')
p.ridge(270, 30, 6, '#7a4060', 11, sharp=True); p.ridge(300, 18, 8, '#5a2e50', 12)
for i, x in enumerate(range(10, 560, 36)): p.tree(x + (i % 2) * 10, 330 + (i % 3) * 6, 120 + (i * 37 % 50), '#2e1e3a', '#3a2646')
p.poly([(0, 350), (540, 344), (540, 480), (0, 480)], '#3a2a2e'); p.poly([(0, 372), (540, 368), (540, 480), (0, 480)], '#4a3428')
for x, w, h, c, c2 in ((120, 90, 74, '#8a4a2a', '#6a3420'), (400, 110, 88, '#7a5a2a', '#5a4020')):  # barracas
    p.poly([(x - w / 2, 380), (x, 380 - h), (x + w / 2, 380)], c); p.poly([(x, 380 - h), (x + w / 2, 380), (x + w * .12, 380)], c2); p.poly([(x - 9, 380), (x, 380 - h * .5), (x + 9, 380)], '#1e120e')
    p.poly([(x - 2, 380 - h), (x - 2, 380 - h - 22), (x + 20, 380 - h - 16), (x + 2, 380 - h - 12)], '#c8a040')
p.glow(270, 380, 120, '#ff9a3a', 200)  # fogueira
for a in (-.5, .5, 0): p.poly([(270 + a * 30 - 16, 398), (270 + a * 30 + 16, 392), (270 + a * 30 + 14, 400), (270 + a * 30 - 18, 404)], '#4a2a18')
p.poly([(250, 394), (262, 350), (270, 372), (280, 340), (292, 394)], '#ff7a2a'); p.poly([(258, 394), (268, 364), (274, 378), (282, 360), (286, 394)], '#ffd060'); p.poly([(266, 394), (272, 378), (278, 394)], '#fff2c0')
random.seed(3)
for _ in range(18): x, y = 270 + random.uniform(-30, 30), random.uniform(250, 340); p.ell(x, y, 1.3, 1.3, '#ffc060')
finish(p, 'camp')

# ---------- montanha gelada: picos, aurora e neve (yeti) ----------
p = Pic([(0, '#0a1a3a'), (.4, '#1a3a6a'), (.75, '#4a7ab0'), (1, '#a8d0f0')])
for i, (c, a) in enumerate((('#5affc0', 130), ('#7ab8ff', 110), ('#c08aff', 80))):  # aurora (o shader faz ondular)
    for j in range(10): x = 60 + j * 46; y = 110 + i * 22 + 24 * math.sin(j * .8 + i); p.glow(x, y, 40, c, a, 1.6)
random.seed(11)
for _ in range(40): x, y = random.uniform(50, 490), random.uniform(60, 200); p.ell(x, y, 1.4, 1.4, '#ffffff')
def peak(x0, x1, top, xt, c, sh, snow):
    p.poly([(x0, 480), (xt, top), (x1, 480)], c); p.poly([(xt, top), (x1, 480), (xt + (x1 - xt) * .25, 480)], sh)
    s = top + (480 - top) * .22; p.poly([(xt - (xt - x0) * .22, s), (xt, top), (xt + (x1 - xt) * .22, s), (xt + (x1 - xt) * .1, s - 10), (xt, s + 6), (xt - (xt - x0) * .1, s - 8)], snow)
peak(-60, 300, 150, 120, '#6a8ab8', '#4a6a9a', '#f0f8ff'); peak(240, 640, 120, 420, '#7a9ac8', '#557aa8', '#ffffff'); peak(120, 420, 210, 270, '#8aa8d0', '#6a88b8', '#ffffff')
p.ridge(350, 12, 9, '#c8e0f8', 21); p.ridge(380, 8, 12, '#e8f4ff', 22)
for x, h in ((60, 120), (100, 90), (460, 130), (500, 100), (420, 80)): p.tree(x, 400, h, '#2a4a6a', '#e8f4ff')
finish(p, 'ice')

# ---------- selva: cachoeira, folhagens e pedras com musgo (rex) ----------
p = Pic([(0, '#2a5a4a'), (.4, '#5a9a6a'), (.75, '#a8d08a'), (1, '#e8f0b0')])
p.glow(380, 110, 70, '#fff2b0', 210)
p.poly([(0, 480), (0, 140), (60, 120), (140, 160), (190, 150), (210, 480)], '#3a6a4a'); p.poly([(540, 480), (540, 130), (470, 110), (380, 150), (340, 140), (320, 480)], '#3a6a4a')  # paredões
p.poly([(0, 480), (0, 200), (80, 190), (150, 230), (200, 480)], '#2e5a3e'); p.poly([(540, 480), (540, 200), (460, 190), (380, 230), (330, 480)], '#2e5a3e')
p.poly([(206, 156), (334, 146), (336, 480), (204, 480)], '#8ac8d8')  # cachoeira (o shader faz correr)
for x in range(212, 330, 14): p.poly([(x, 150), (x + 5, 150), (x + 7, 480), (x + 2, 480)], '#d8f4ff')
p.poly([(160, 400), (380, 400), (420, 480), (120, 480)], '#6ab8c8'); p.glow(270, 400, 110, '#ffffff', 160, .25)
random.seed(5)
for _ in range(30):  # folhas grandes nas bordas
    x = random.choice([random.uniform(-10, 120), random.uniform(420, 550)]); y = random.uniform(160, 470); a = random.uniform(-1, 1); L = random.uniform(40, 80)
    c = random.choice(['#1e4a2a', '#2a6a3a', '#3a8a46']); p.poly([(x, y), (x + math.cos(a) * L * .5 - 14, y + math.sin(a) * L * .5 - 10), (x + math.cos(a) * L, y + math.sin(a) * L), (x + math.cos(a) * L * .5 + 12, y + math.sin(a) * L * .5 + 12)], c)
for x, y, r in ((150, 430, 40), (400, 440, 50), (300, 470, 30)): p.ell(x, y, r, r * .55, '#4a5a4a'); p.ell(x - r * .2, y - r * .3, r * .6, r * .25, '#5a8a4a')
finish(p, 'jungle')
