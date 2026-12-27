# Máscaras da janela do salão para o céu vivo (stage.js, SKY). Uso: python3 tools/hall-sky.py
# Lê assets/bg-hall4.webp e grava assets/hall-sky.webp (só o retângulo da janela):
#   R = céu e montanhas (onde as nuvens novas passam: atrás do castelo e da moldura), B = janelas acesas do castelo, A = estrelas.
import numpy as np; from PIL import Image
A = 'assets/'; im = np.array(Image.open(A + 'bg-hall4.webp').convert('RGB').resize((1296, 2160), Image.LANCZOS)).astype(np.int32)
X0, X1, Y0, Y1 = 405, 895, 520, 945  # retângulo da janela (pixels da imagem 1296x2160); igual a SKY em stage.js
c = im[Y0:Y1, X0:X1]; r, g, b = c[..., 0], c[..., 1], c[..., 2]; H, W = r.shape
def blur(m, n=1):
    m = m.astype(np.float32)
    for _ in range(n): p = np.pad(m, 1, mode='edge'); m = sum(p[1 + y:H + 1 + y, 1 + x:W + 1 + x] for y in (-1, 0, 1) for x in (-1, 0, 1)) / 9
    return m
def grow(m, n=1):
    for _ in range(n): p = np.pad(m, 1); m = np.logical_or.reduce([p[1 + y:H + 1 + y, 1 + x:W + 1 + x] for y in (-1, 0, 1) for x in (-1, 0, 1)])
    return m
lum = (r + g + b) / 3
yy, xx = np.mgrid[0:H, 0:W]
sky = (b - g > 22) & (g > 55) & (r > g) & (yy < 326)  # a pedra azulada da moldura tem g > r
cloud = (r - g > 25) & (b - g < 20) & (g > 95) & (r > 140) & (b > 110)
castle = (abs(r - 30) < 12) & (abs(g - 21) < 12) & (abs(b - 69) < 16)
moon = (xx - 128) ** 2 + (yy - 52) ** 2 < 62 ** 2; moon &= lum > 165
light = (lum > 165) & (r > b) & ~sky & grow(castle, 4) & (yy > 60) & (yy < 380)
star = (lum > 190) & (abs(r - b) < 40) & ~moon & ~light & ~grow(castle, 2) & (yy < 300)
m = np.stack([blur(sky | cloud | moon), np.zeros((H, W)), blur(grow(light, 1)), blur(grow(star, 1))], -1)
Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8), 'RGBA').save(A + 'hall-sky.webp', lossless=True, exact=True)
print('ok', W, H, 'luzes', int(light.sum()), 'estrelas', int(star.sum()))
