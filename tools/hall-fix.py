# Conserta a janela do fundo do salão: as duas varas agora descem até o peitoril e as juntas pretas com a viga viram madeira.
# Uso: python3 tools/hall-fix.py  (lê assets/bg-hall2.webp, grava assets/bg-hall3.webp; depois rode tools/hall-sky.py)
import numpy as np; from PIL import Image
A = 'assets/'; im = np.array(Image.open(A + 'bg-hall2.webp').convert('RGB'))
out = im.copy(); s = im.astype(int).sum(-1)
for x0, x1 in ((541, 561), (734, 754)):  # colunas de cada vara (pixels da imagem 1296x2160)
    for y in range(532, 560):  # junta com a viga: pixels pretos recebem a madeira da própria vara
        for x in range(x0, x1):
            if s[y, x] < 150: out[y, x] = im[700, x]
    out[858:923, x0:x1] = im[850, x0:x1]  # a vara continua até encostar no peitoril (que começa na linha 923)
Image.fromarray(out).save(A + 'bg-hall3.webp', quality=92, method=6)
print('ok')
