# Munchkin 3D Companion

App de apoio para Munchkin (Jogo Base + Expansões 2, 3 e 4, com a variante Epic Munchkin até o Nível 20): nível, equipamentos, combate, fuga no dado, duplas e moeda, com o seu herói montado em 3D.

**Jogar / instalar:** https://ggmata7.github.io/munchkin/

No iPhone: abra o link no Safari → Compartilhar → Adicionar à Tela de Início. Depois de aberto uma vez, funciona sem internet.

## Como o projeto é montado

| Pasta | O que tem |
| --- | --- |
| `src/rules.js` | regras, estado salvo e contas; não depende do visual |
| `src/app.js`, `src/index.html`, `src/style.css` | telas |
| `src/gfx/` | palco 3D (three.js): herói, equipamentos por classe e grau, montarias, monstros, dado, câmera |
| `src/gfx/sdf.js`, `src/gfx/beast.js` | pele contínua das montarias e dos monstros: formas simples fundidas numa superfície só, com sela, manta e armadura medidas sobre ela |
| `src/gfx/classes.js` | traje próprio de cada classe e como duas classes se combinam (Super Munchkin) |
| `src/gfx/pace.js`, `src/gfx/ao.js` | ritmo dos quadros, nitidez e limites de peso; sombra de contato |
| `src/sfx.js` | sons |
| `assets/` | modelos, cenários e sons prontos |
| `tools/build.mjs` | junta tudo em `index.html` |
| `tools/build-models.mjs` | gera `assets/*.glb` a partir dos pacotes originais |
| `tools/rooms.py`, `tools/relief.py`, `tools/hall-sky.py`, `tools/arenas.py` | geram os cenários: salas no Blender, relevo para a luz dos golpes, máscara do céu e paisagens das janelas |

`index.html` é gerado: edite em `src/` e rode `npm install && npm run build`. `node tools/build.mjs --preview preview.html` gera um arquivo único com tudo embutido.

Ao publicar uma versão nova, troque o número de `CACHE` em `sw.js` para os celulares baixarem a atualização. Arquivo novo em `assets/` também entra na lista `FILES`.

## Aparelho de referência

O celular mais fraco do grupo é um iPhone 13 Pro Max. Os tetos de peso por quadro (chamadas, triângulos, texturas, partículas) ficam em `LIMITS`, em `src/gfx/pace.js`, e o grupo `weight` dos testes falha se uma versão passar deles. O app desenha a 120 quadros por segundo com o dedo girando o herói, 60 sempre que a cena aparece e 30 atrás de um painel ou depois de 3 minutos sem toque, para não esquentar o aparelho em cima da mesa. Três cuidados mantêm isso leve, e o grupo `weight` confere os três: a tela é aberta uma vez só por quadro, nada compila programa da placa de vídeo no meio do jogo, e peça já montada fica guardada em `src/gfx/shelf.js`.

## Testes

`npm test` abre o app num Chromium sem GPU e joga: contas de poder, estados salvos corrompidos, combate, fuga (a face de cima do dado tem de ser o resultado), morte, vitória, modo Épico, duplas, moeda, uso sem internet, telas de 320 a 428 px e todas as combinações de raça × classe × sexo × grau. Falha em qualquer erro no console. O mesmo teste roda no GitHub Actions a cada PR; `npm run test:quick` usa menos graus.

## Créditos

- Personagens, objetos e peças do cenário: [KayKit](https://kaylousberg.com), de Kay Lousberg (CC0), com cabelos, raças, equipamentos e montarias feitos para este app. Os dois cenários foram renderizados no Blender com essas peças; as vistas das janelas foram feitas para este app.
- Ícones: [game-icons.net](https://game-icons.net) (CC BY 3.0).
- Efeitos sonoros gravados: [Kenney](https://kenney.nl) (CC0).
- Fontes: Lilita One e Nunito (SIL OFL 1.1).
- 3D: [three.js](https://threejs.org) (MIT).

App de fã, sem ligação com a Steve Jackson Games. Munchkin é marca da Steve Jackson Games.
