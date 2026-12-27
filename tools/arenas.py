# Pinta a vista da janela da arena para cada grupo de monstros.
# Uso: python3 tools/arenas.py   (grava assets/win-<nome>.webp: só a janela, com o contorno do arco na transparência)
# O quarto é um só (bg-arena3.webp, tools/rooms.py) e fica uma vez na memória; só a paisagem da janela muda. A cor do quarto e os efeitos vivos ficam em stage.js (ARENAS).
import math, random
from PIL import Image, ImageDraw, ImageFilter
DIR = 'assets/'; X, Y, W, H, K = 380, 480, 540, 480, 4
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
OUT = (810, 720)  # 1,5x: nitidez da tela do iPhone 13 Pro Max
def finish(pic, name):
    m = Image.new('L', pic.im.size); ImageDraw.Draw(m).polygon(P([(39, 445), (38, 210), (49, 153), (82, 100), (130, 68), (190, 56), (348, 56), (406, 69), (457, 102), (487, 153), (497, 210), (496, 445)]), fill=255)
    im = pic.im.resize(OUT, Image.LANCZOS).filter(ImageFilter.GaussianBlur(.6)); im.putalpha(m.resize(OUT, Image.LANCZOS)); im.save(DIR + f'win-{name}.webp', quality=92, method=6, exact=True); print('ok', name)

# ---------- vulcão: entardecer em brasa, rios de lava que serpenteiam (demônio, dragão) ----------
random.seed(4); p = Pic([(0, '#4a1238'), (.3, '#8c2145'), (.58, '#d14a48'), (.8, '#f08a4e'), (1, '#ffc46e')])
p.glow(262, 150, 120, '#ff9a4a', 210)
# fumaça em camadas, subindo para a direita
for col, off in (('#3a1130', 0), ('#54193b', 7)):
    for cx, cy, r in ((268, 128, 17), (282, 108, 23), (300, 86, 29), (326, 66, 35), (362, 50, 40), (404, 40, 42), (300, 60, 24), (446, 36, 40)): p.d.ellipse([(cx - r + off * .3) * K, (cy - r + off) * K, (cx + r - off * .9) * K, (cy + r - off * .9) * K], fill=hexc(col))
# serras ao longe
p.d.polygon(P([(0, 300), (46, 262), (84, 290), (120, 270), (170, 318), (380, 322), (416, 274), (448, 300), (486, 252), (540, 296), (540, 480), (0, 480)]), fill=hexc('#c2473f'))
p.d.polygon(P([(0, 348), (52, 322), (98, 344), (150, 330), (400, 336), (440, 312), (480, 340), (540, 318), (540, 480), (0, 480)]), fill=hexc('#8a2a3c'))
# cone de encosta curva, com lado iluminado e lado na sombra
top = 156; L = [(232, top), (222, 178), (207, 208), (186, 246), (158, 288), (120, 332), (74, 372), (18, 404), (0, 412)]; R = [(294, top + 2), (305, 182), (321, 214), (343, 252), (373, 294), (412, 336), (460, 374), (516, 404), (540, 414)]
p.d.polygon(P(L + [(0, 480), (540, 480)] + R[::-1] + [(284, 162), (270, 156), (256, 163), (244, 157)]), fill=hexc('#4a1532'))
p.d.polygon(P([(284, 162), (294, 158)] + R[1:] + [(540, 480), (330, 480), (318, 400), (334, 340), (306, 290), (312, 240), (290, 200)]), fill=hexc('#34102a'))
p.d.polygon(P([(232, top), (222, 178), (207, 208), (186, 246), (158, 288), (120, 332), (74, 372), (108, 366), (150, 330), (178, 292), (204, 262), (214, 226), (232, 200)]), fill=hexc('#6d2039'))
# lava: a boca e rios que serpenteiam e afinam
def river(pts, w0, w1, col):
    n = len(pts); lf, rt = [], []
    for i, (x, y) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]; dx, dy = b[0] - a[0], b[1] - a[1]; q = math.hypot(dx, dy) or 1; w = (w0 + (w1 - w0) * i / (n - 1)) / 2; lf.append((x - dy / q * w, y + dx / q * w)); rt.append((x + dy / q * w, y - dx / q * w))
    p.d.polygon(P(lf + rt[::-1]), fill=hexc(col)); x, y = pts[-1]; p.d.ellipse([(x - w1 / 2) * K, (y - w1 / 2) * K, (x + w1 / 2) * K, (y + w1 / 2) * K], fill=hexc(col))
def curve(p):  # Catmull-Rom
    o = []; q = [p[0]] + p + [p[-1]]
    for i in range(1, len(q) - 2):
        for s in range(14):
            t = s / 14; o.append(tuple(.5 * (2 * q[i][k] + (q[i + 1][k] - q[i - 1][k]) * t + (2 * q[i - 1][k] - 5 * q[i][k] + 4 * q[i + 1][k] - q[i + 2][k]) * t * t + (3 * q[i][k] - q[i - 1][k] - 3 * q[i + 1][k] + q[i + 2][k]) * t ** 3) for k in (0, 1)))
    return o + [p[-1]]
A = curve([(256, 158), (252, 184), (262, 212), (248, 246), (258, 282), (238, 322), (246, 366), (226, 410), (232, 450)]); B = curve([(258, 280), (278, 306), (274, 336), (300, 366), (302, 398)]); C = curve([(276, 158), (283, 182), (278, 204), (292, 232), (294, 252)]); D_ = curve([(240, 158), (232, 178), (226, 198), (212, 222)])
for a, w in ((A, 19), (B, 11), (C, 11), (D_, 9)): river(a, w + 5, w * .62 + 5, '#b52a2c')
for a, w in ((A, 19), (B, 11), (C, 11), (D_, 9)): river(a, w, w * .62, '#ff7a2e')
for a, w in ((A, 19), (B, 11), (C, 11), (D_, 9)): river(a[:int(len(a) * .86)], w * .45, w * .16, '#ffd978')
p.d.polygon(P([(231, 157), (244, 149), (262, 146), (282, 149), (295, 158), (284, 164), (270, 158), (256, 166), (244, 159)]), fill=hexc('#ff8f38')); p.d.polygon(P([(242, 156), (254, 151), (272, 151), (284, 156), (270, 155), (256, 160)]), fill=hexc('#ffe39a'))
p.glow(263, 150, 30, '#ffb35a', 120)
for _ in range(34):  # brasas
    a = random.uniform(-1.15, 1.15); q = random.uniform(24, 118); x, y = 263 + math.sin(a) * q, 148 - math.cos(a) * q * .8; r = random.uniform(.9, 2.3) * (1.25 - q / 150); p.d.ellipse([(x - r) * K, (y - r) * K, (x + r) * K, (y + r) * K], fill=hexc(random.choice(['#ffd978', '#ff9a4a', '#ffbf62'])))
finish(p, 'volcano')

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
