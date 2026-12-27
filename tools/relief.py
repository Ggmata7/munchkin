# Relevo dos cenários: junta a direção e a distância de cada pedra (tools/rooms.py ... luz) numa imagem pequena que o fundo usa
# para receber a luz dos golpes (stage.js, LIVE_BG). Uso: python3 tools/relief.py entrada saida.webp   (lê entrada-n.png e entrada-d.png)
#   R, G = direção da superfície vista da câmera (x, y); B = distância de 6 a 22 (255 = céu da janela, não recebe luz)
import sys, math, numpy as np; from PIL import Image
import cv2
W, H = 486, 810; src, out = sys.argv[1:3]
rd = lambda t: cv2.cvtColor(cv2.imread(f'{src}-{t}.png', cv2.IMREAD_UNCHANGED)[..., :3], cv2.COLOR_BGR2RGB).astype(np.float32) / 65535
n = rd('n') * 2 - 1; d = rd('d')[..., 0]; n = np.stack([n[..., 0], n[..., 2], -n[..., 1]], -1)  # eixos do Blender -> three.js
q = math.hypot(1.65, 12); up = np.array([0, 12 / q, -1.65 / q]); back = np.array([0, 1.65 / q, 12 / q])
v = np.stack([n[..., 0], n @ up, d], -1).astype(np.float32); v = cv2.resize(v, (W, H), interpolation=cv2.INTER_AREA)
v = cv2.medianBlur(v, 3); l = np.hypot(v[..., 0], v[..., 1]).clip(1, None); v[..., 0] /= l; v[..., 1] /= l
im = np.stack([v[..., 0] * .5 + .5, v[..., 1] * .5 + .5, v[..., 2]], -1); Image.fromarray((im.clip(0, 1) * 255).round().astype(np.uint8)).save(out, lossless=True, method=6); print('ok', out)
