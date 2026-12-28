// Atlas de cores: 8 colunas × 21 linhas. Cada célula é uma rampa vertical (luz em cima, sombra embaixo).
// Linhas 0-3 Barbarian · 4-7 Knight · 8-11 Mage · 12-15 Rogue (malhas da KayKit) · 16-19 papéis das peças próprias.
import * as THREE from 'three';
export const COLS = 8, ROWS = 21, CW = 16, CH = 64;
const ROLE_LIST = [
  'steel', 'steelD', 'gold', 'goldD', 'leather', 'leatherD', 'wood', 'woodD',
  'cloth1', 'cloth2', 'cloth3', 'white', 'fur', 'furD', 'bone', 'stone',
  'gemA', 'gemB', 'glow', 'skin', 'hair', 'hairD', 'black', 'paper',
  'feather', 'feather2', 'metal3', 'leaf', 'lips', 'skinD', 'mane', 'hide',
  'nose', 'blush', 'shine', 'lens', 'mane2', 'hide2', 'saddle', 'scale'];
export const ROLE = Object.fromEntries(ROLE_LIST.map((r, i) => [r, [i % 8, 16 + (i >> 3)]]));
const SRC_ROW = { B: 0, K: 4, M: 8, R: 12, H: 12 };
export const cellOf = k => ROLE[k] || [+k[2], SRC_ROW[k[0]] + +k[1]]; // 'K03' = Knight, linha 0, coluna 3

const c1 = new THREE.Color(), c2 = new THREE.Color(), hsl = {};
export function ramp(base, light = .1, dark = .42, hue = .035) {
  c1.set(base).getHSL(hsl);
  const top = c1.clone().setHSL(hsl.h, Math.min(1, hsl.s * .95), Math.min(.98, hsl.l + light * (1.1 - hsl.l)));
  // a sombra puxa de leve para o roxo/azul: dá riqueza sem sujar a cor
  let dh = .72 - hsl.h; dh = ((dh + 1.5) % 1) - .5;
  const bot = c2.clone().setHSL((hsl.h + Math.sign(dh) * Math.min(Math.abs(dh), hue) + 1) % 1, Math.min(1, hsl.s * 1.08), hsl.l * (1 - dark));
  return ['#' + top.getHexString(), base, '#' + bot.getHexString()];
}
// cores originais da KayKit (cima, meio, baixo de cada célula), usadas quando nada pinta por cima
const KAY = `f8ccabf6c09cf2a87e a8a29d978f866d605c 26323613191b000000 aab8be818c91596064 5960644a51553c4246 c8855fb16f529b5a45 b270529b5a457d3d2c 8372656b5c53534741 6388a84d6c8237505d 6388a84d6c8237505d fcfdfdd4dbdeadbac0 aab8be818c91596064 a8a29d978f866d605c b270529b5a457d3d2c 8372656b5c53534741 a8a29d978f866d605c fcfdfdd4dbdeadbac0 fbd365d09745a65c26 6388a84d6c8237505d 8372656b5c53534741 a8a29d978f866d605c a8a29d978f866d605c f8f8f88e8e8d242422 a8a29d978f866d605c f8f8f88e8e8d242422 fefcfae7cdb4d19f6e f8f8f88e8e8d242422 f8f8f88e8e8d242422 f8f8f88e8e8d242422 f8f8f88e8e8d242422 f8f8f88e8e8d242422 f8f8f88e8e8d242422 f8ccabf6c09cf2a87e e9c89bdaae7dcb945f 26323613191b000000 aab8be818c91596064 5960644a51553c4246 c8855fb16f529b5a45 b270529b5a457d3d2c aab8be818c91596064 f26a6cd3252a681c44 fbfcfcc0cacd85999e aab8be818c91596064 aab8be818c91596064 f7ed99eac253db8820 b270529b5a457d3d2c 8372656b5c53534741 5960644a51553c4246 fbfcfcc0cacd85999e a8a29d978f866d605c f26a6cd3252a681c44 b270529b5a457d3d2c a8a29d978f866d605c a8a29d978f866d605c f8f8f88e8e8d242422 f8f8f88e8e8d242422 f8f8f88e8e8d242422 f8f8f88e8e8d242422 f8f8f88e8e8d242422 f8f8f88e8e8d242422 f8f8f88e8e8d242422 f8f8f88e8e8d242422 f8f8f88e8e8d242422 f8f8f88e8e8d242422 f8ccabf6c09cf2a87e 3732361b191b000000 26323613191b000000 aab8be818c91596064 aab8be818c91596064 f18239b45829772e19 b270529b5a457d3d2c 8372656b5c53534741 7570a548447116142f 7570a548447116142f d7176ba41a5a711d49 aab8be818c91596064 5960644a51553c4246 b270529b5a457d3d2c 8372656b5c53534741 423f6a2b294b15132d fcfdfdd4dbdeadbac0 d7176ba41a5a711d49 28898b2f6c7335505c b270529b5a457d3d2c a8a29d978f866d605c a8a29d978f866d605c c8da5255b66a228993 f8ccabf6c09cf2a87e fed465f9aa4ef48038 f18239b45829772e19 fbd365d09745a65c26 6388a84d6c8237505d f15a24ed1e2489023d e9c89bdaae7dcb945f f8ccabf6c09ce97a4b f8ccabf6c09ca9846f f8ccabf6c09cf2a87e b270529b5a457d3d2c 26323613191b000000 aab8be818c91596064 5960644a51553c4246 c8855fb16f529b5a45 b270529b5a457d3d2c 8372656b5c53534741 068c6b0962530b383c 00ac5c008353005b4b aab8be818c91596064 aab8be818c91596064 5960644a51553c4246 c8855fb16f529b5a45 b270529b5a457d3d2c b270529b5a457d3d2c fefcfae7cdb4d19f6e 00ac5c008353005b4b c8da5255b66a228993 c8855fb16f529b5a45 b270529b5a457d3d2c b270529b5a457d3d2c 8372656b5c53534741 f8f8f88e8e8d242422 c8da5255b66a228993 ffea25ff7c1bb53f00 c795ffbd0ef043008d 00feff08b9d11a206c f15a24ed1e2489023d e9c89bdaae7dcb945f f8ccabf6c09ce97a4b f8ccabf6c09ca9846f`.split(' ');
// O atlas é escrito direto em bytes, sem <canvas>: no iPhone, repintar um canvas já enviado à placa de vídeo podia deixar a roupa da classe anterior no corpo.
const W = COLS * CW, H = ROWS * CH, hex = k => { const h = c1.set(k).getHex(); return [h >> 16, h >> 8 & 255, h & 255]; };
let BASE; // atlas com as cores da KayKit, pintado uma vez e copiado
export class Atlas {
  constructor() {
    this.px = new Uint8Array(W * H * 4); this.pd = new Uint8Array(COLS * ROWS * 4); this.ed = new Uint8Array(COLS * ROWS * 4);
    if (BASE) { this.px.set(BASE.px); this.pd.set(BASE.pd); this.ed.set(BASE.ed); }
    else { for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const k = KAY[r * COLS + c]; this.cell([c, r], k ? { c: [0, 6, 12].map(i => '#' + k.slice(i, i + 6)), ...(c === 3 && r % 4 === 0 ? { m: .8, r: .35 } : {}) } : '#888'); } BASE = { px: this.px.slice(), pd: this.pd.slice(), ed: this.ed.slice() }; }
    this.map = new THREE.DataTexture(this.px, W, H); this.map.magFilter = this.map.minFilter = THREE.LinearFilter; this.pbr = new THREE.DataTexture(this.pd, COLS, ROWS); this.em = new THREE.DataTexture(this.ed, COLS, ROWS); this.map.colorSpace = this.em.colorSpace = THREE.SRGBColorSpace;
    for (const t of [this.map, this.pbr, this.em]) t.needsUpdate = true;
  }
  // d: { c: cor base ou [cima, meio, baixo], r: rugosidade, m: metal, e: cor emissiva }
  cell([col, row], d) {
    if (typeof d === 'string') d = { c: d };
    const s = Array.isArray(d.c) ? d.c : ramp(d.c, d.m ? .22 : .1, d.m ? .5 : .42);
    const rgb = s.map(hex), n = s.length - 1;
    for (let y = 0; y < CH; y++) { const u = Math.min(1, Math.max(0, (y - 2.5) / (CH - 6))) * n, k = Math.min(n - 1, u | 0), f = u - k, A = rgb[k], B = rgb[k + 1]; let o = ((row * CH + y) * W + col * CW) * 4; for (let x = 0; x < CW; x++) for (let j = 0; j < 4; j++) this.px[o++] = j === 3 ? 255 : Math.round(A[j] + (B[j] - A[j]) * f); }
    const i = (row * COLS + col) * 4;
    this.pd[i] = 255; this.pd[i + 1] = Math.round((d.r ?? (d.m ? .34 : .78)) * 255); this.pd[i + 2] = Math.round((d.m ?? 0) * 255); this.pd[i + 3] = 255;
    c1.set(d.e || '#000'); this.ed[i] = c1.clone().convertLinearToSRGB().r * 255; this.ed[i + 1] = c1.clone().convertLinearToSRGB().g * 255; this.ed[i + 2] = c1.clone().convertLinearToSRGB().b * 255; this.ed[i + 3] = 255;
  }
  paint(p) { for (const k in p) this.cell(cellOf(k), p[k]); this.map.needsUpdate = this.pbr.needsUpdate = this.em.needsUpdate = true; return this; }
  dispose() { this.map.dispose(); this.pbr.dispose(); this.em.dispose(); }
}
// luz de recorte embutida no material: contorno suave claro em cima, como nos jogos de heróis
export const RIM = { color: { value: new THREE.Color('#ffd9a0') }, power: { value: .55 } };
// sombra de contato medida em ao.js: s = pontos da conta por ponto da tela (x, y), força (0 nas miniaturas e no modo leve)
export const AO = { map: { value: null }, s: { value: new THREE.Vector3() },
  // lê os 4 pontos vizinhos da conta (metade da resolução) dando peso a quem está na mesma profundidade: contorno limpo
  glsl: `uniform sampler2D tAO; uniform vec3 uAO; float contact(){ if(uAO.z<=0.) return 1.; float z=1./gl_FragCoord.w, s=0., w=1e-4; vec2 g=gl_FragCoord.xy*uAO.xy-.5, b=floor(g), f=g-b;
    for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1),float(i>>1)); vec4 q=texelFetch(tAO,ivec2(b+o),0); vec2 m=mix(1.-f,f,o); float k=m.x*m.y*max(.0005,1.-abs((q.g+q.b/255.)*24.-z)*7.); s+=q.r*k; w+=k; } return mix(1.,s/w,uAO.z); }` };
// sombra da luz principal com 12 toques no lugar de 5: borda macia sem grão
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( 0, 5[\s\S]*?\) \* 0\.2;/, 'shadow = 0.0; for (int i = 0; i < 12; i++) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 12, phi ) * radius, shadowCoord.z ) ); shadow /= 12.0;');
// conta de luz só onde ela chega: face virada para o outro lado não mede sombra, e a luz dos golpes apagada não custa nada (a imagem é a mesma)
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(/(NUM_POINT_LIGHTS; i \+\+[\s\S]*?)(RE_Direct\( directLight)/, '$1if ( directLight.visible ) $2')
  .replace(/(NUM_DIR_LIGHTS; i \+\+[\s\S]*?getDirectionalLightInfo\( directionalLight, directLight \);)/, '$1\n\t\tif ( dot( geometryNormal, directLight.direction ) > 0.0 ) {').replace(/(NUM_DIR_LIGHTS; i \+\+[\s\S]*?RE_Direct\( directLight[^;]*;)/, '$1 }');
export function heroMaterial(at, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: at.map, roughnessMap: at.pbr, metalnessMap: at.pbr, emissiveMap: at.em, emissive: '#ffffff', roughness: 1, metalness: 1, envMapIntensity: 1, side: THREE.DoubleSide, shadowSide: THREE.BackSide, ...o }); // duas faces: por dentro de capas, chapéus e golas aparece o forro, e não o cenário
  return withRim(m);
}
export function withRim(m) {
  m.onBeforeCompile = s => {
    s.uniforms.uRim = RIM.color; s.uniforms.uRimP = RIM.power; s.uniforms.uFlash = m.userData.flash; s.uniforms.uFlashC = m.userData.flashC; s.uniforms.tAO = AO.map; s.uniforms.uAO = AO.s;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim, uFlashC; uniform float uRimP, uFlash;\n' + AO.glsl)
      .replace('#include <aomap_fragment>', `float cA = contact(); // a cor da peça rebate nas frestas: sombra funda, nunca suja
        vec3 cB = mix(vec3(cA), vec3(1.0), diffuseColor.rgb * 0.5 * cA); reflectedLight.indirectDiffuse *= cB; reflectedLight.indirectSpecular *= mix(0.25, 1.0, cA); reflectedLight.directDiffuse *= mix(vec3(1.0), cB, 0.5); reflectedLight.directSpecular *= mix(0.3, 1.0, cA);`)
      .replace('#include <opaque_fragment>', `float rimF = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 3.2);
        vec3 wn = inverseTransformDirection(normal, viewMatrix); outgoingLight += cA * uRim * rimF * uRimP * (0.35 + 0.65 * smoothstep(-0.2, 0.8, wn.y)) * (0.35 + diffuseColor.rgb);
        outgoingLight = mix(outgoingLight, uFlashC * (0.55 + 0.45 * rimF) * 1.6, uFlash); // golpe: o corpo pisca na cor do poder
        #include <opaque_fragment>`);
  };
  m.userData.flash = { value: 0 }; m.userData.flashC = { value: new THREE.Color('#fff') };
  m.customProgramCacheKey = () => 'rim'; return m;
}
