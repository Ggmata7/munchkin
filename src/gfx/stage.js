// O palco: cenário, luz, câmera, herói, montaria, seguidor, monstro, dado e miniaturas. Um único WebGL para o app todo.
import * as THREE from 'three'; import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Lib, grab } from './lib.js'; import { GL } from './gl.js'; import { Hero, Item, roles } from './hero.js'; import { Mount, mountKind, FORMS as STEEDS } from './mounts.js'; import { warm } from './beast.js'; import { tierOf } from './gear.js'; import { RIM } from './atlas.js'; import { FX, classAttack, monsterAttack, monsterDeath, monsterAmbient, CLASS_C, MON_C } from './fx.js';
import { Squire, Tray, Coins, trinket, throne, winCrown } from './props.js'; import { Monster, monsterFor, FORMS, NAMES, RANKS } from './monster.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wait = ms => new Promise(r => setTimeout(r, ms));
const FLOOR = -.28, FOV = 30, DIR = V(0, 1.65, 12).normalize(), AIR = 1.15; // AIR: folga em volta do herói na tela principal
const FOCUS = { head: [1.5, 1.75, .1], armor: [1.05, 1.7, .15], boots: [.46, 1.35, .3], hand1: [1.12, 2.4, .5, -.3], hand2: [1.1, 2.4, -.5, .28], extras: [1.3, 1.5, .1], mount: [1.0, 2.6, -.1], hireling: [.6, 1.7, 0, .7] };
const tex = async n => { const b = globalThis.__BIN?.[n], url = b ? 'data:image/webp;base64,' + b : URL.createObjectURL(await grab('assets/' + n)), t = await new THREE.TextureLoader().loadAsync(url); URL.revokeObjectURL(url); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };

/* cenário vivo: tudo no shader do fundo, sem textura nova além da máscara da janela (tools/hall-sky.py).
   Nuvens passam atrás do castelo, estrelas piscam, janelas do castelo tremem, tochas e velas queimam, a lava do vulcão corre. */
const px = (x, y) => `vec2(${(x / 1296).toFixed(4)},${(1 - y / 2160).toFixed(4)})`; // pixel da imagem 1296x2160 -> uv
const SKY = [405, 520, 895, 945], TORCH = [[158, 517], [1138, 517]], CANDLE = [[80, 900], [30, 940], [65, 955], [400, 1050], [352, 1085], [390, 1102], [1270, 902], [1223, 942], [1271, 955]];
const LIVE_BG = `uniform sampler2D A,B,C,S; uniform float k,f,t,live,q,th; uniform vec3 tint; varying vec4 w4;
float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), u=fract(p); u=u*u*(3.-2.*u); return mix(mix(h1(i),h1(i+vec2(1,0)),u.x),mix(h1(i+vec2(0,1)),h1(i+1.),u.x),u.y); }
float fb(vec2 p){ return n2(p)*.5+n2(p*2.03+3.1)*.3+n2(p*4.1+7.7)*.2; }
// chama: base em b, altura hgt (uv), sopro de vento; devolve núcleo (x) e brilho em volta (y)
vec2 flame(vec2 u, vec2 b, float wid, float hgt, float s){ vec2 p=(u-b)/vec2(wid,hgt); float y=p.y; if(y<-1.5||y>2.5||abs(p.x)>3.5) return vec2(0.);
  float w=n2(vec2(y*3.-t*7.+s, t*1.3+s))-.5; p.x+=w*.5*max(0.,y)+sin(t*11.+s)*.03*y; float top=1.+.18*sin(t*13.+s*3.)+.12*n2(vec2(t*5.,s));
  float r=y<0.?length(vec2(p.x*1.25,y*1.6)):abs(p.x)/(.62*sqrt(max(0.,1.-y/top))*(1.-.25*y)+.001); float core=y<top?1.-smoothstep(.55,1.,r):0.;
  float g=exp(-(p.x*p.x*.22+(y-.3)*(y-.3)*.18)*2.2); return vec2(core,g); }
vec3 fire(vec2 u, vec2 b, float wid, float hgt, float s, vec3 c, float glow){ vec2 F=flame(u,b,wid,hgt,s); float y=clamp((u.y-b.y)/hgt,0.,1.); vec3 col=mix(vec3(1.,.86,.48),vec3(1.,.32,.04),smoothstep(.15,.95,y)); col=mix(vec3(1.,.97,.8),col,smoothstep(0.,.35,F.x<.9?1.:y*2.));
  float fl=.82+.18*sin(t*9.+s)+.1*n2(vec2(t*6.,s)); return mix(c,col*1.15,F.x*.95)+vec3(1.,.45,.12)*F.y*glow*fl; }
void main(){ vec2 u=clamp(w4.xy/w4.w*.5+.5,.001,.999); vec3 a=texture2D(A,u).rgb, b=texture2D(B,u).rgb;
  vec2 w0=${px(SKY[0], SKY[3])}, w1=${px(SKY[2], SKY[1])}; vec2 wu=(u-w0)/(w1-w0); bool inW=wu.x>0.&&wu.x<1.&&wu.y>0.&&wu.y<1.;
  if(inW&&live>0.){ vec4 m=texture2D(S,wu);
    // salão: duas camadas de nuvem em velocidades diferentes, atrás do castelo
    if(k<1.){ float c1=fb(vec2(wu.x*2.1+t*.022,wu.y*8.5)), c2=fb(vec2(wu.x*3.4-t*.012+5.,wu.y*12.+2.)); float band=smoothstep(.35,.6,wu.y)*smoothstep(1.,.85,wu.y);
      float cl=(smoothstep(.56,.74,c1)*.75+smoothstep(.6,.76,c2)*.45)*band*m.r; vec3 cc=mix(vec3(.42,.26,.33),vec3(.62,.42,.42),smoothstep(.4,.9,c1)); a=mix(a,cc,min(.7,cl));
      float tw=h1(floor(wu*vec2(49.,42.5))); a*=1.+m.a*(sin(t*(1.6+tw*2.5)+tw*40.)*.5+.15)*.9;
      float wl=h1(floor(wu*vec2(70.,60.))); a=mix(a,a*vec3(1.08,.92,.7)*(.8+.35*n2(vec2(t*(2.+wl*4.),wl*9.))),m.b);
      vec2 mc=vec2(.261,.878)-wu; a+=vec3(.12,.1,.16)*exp(-dot(mc*vec2(1.,1.15),mc*vec2(1.,1.15))*55.)*(.5+.5*sin(t*.7))*m.r; }
    // arena: a lava pulsa e escorre, a fumaça do vulcão sobe
  }
  // arena: a paisagem da janela muda com o monstro (tools/arenas.py); cada uma tem o seu movimento
  if(k>0.){ if(q>0.) b=mix(b,texture2D(C,u).rgb,q); vec2 vp=vec2(u.x*1296.-380.,(1.-u.y)*2160.-480.); float iw=step(40.,vp.x)*step(vp.x,496.)*step(56.,vp.y)*step(vp.y,446.);
    if(live>0.&&iw>0.){ vec2 wv=vp/vec2(540.,480.);
      if(th<.5){ float lv=smoothstep(.1,.28,b.g)*smoothstep(.45,.8,b.r)*step(b.b,b.g*1.3); float fl=n2(vec2(wv.x*26.,-wv.y*14.+t*1.6))*.6+n2(vec2(wv.x*60.,-wv.y*40.+t*3.))*.4; b=mix(b,b*(.75+fl*.75)+vec3(.35,.1,0.)*fl*fl,lv);
        float sm=smoothstep(.38,.05,wv.y)*smoothstep(.62,.35,abs(wv.x-.58+(.2-wv.y)*.4)/.25)*(1.-lv); b=mix(b,b*.85+vec3(.04,.03,.04),sm*smoothstep(.45,.7,fb(vec2(wv.x*5.-t*.05,-wv.y*4.-t*.25)))*.6); }
      else if(th<1.5){ float fg=fb(vec2(wv.x*3.-t*.04,wv.y*6.))*smoothstep(.55,.8,wv.y); b+=vec3(.05,.09,.07)*fg*1.3; float gm=smoothstep(.05,.2,b.g-b.r)*smoothstep(.25,.5,b.g)*step(.7,wv.y); b*=1.+gm*.35*sin(t*1.8+vp.x*.08); }
      else if(th<2.5){ float d=length((vp-vec2(270.,375.))/vec2(70.,60.)); float fl=.82+.22*n2(vec2(t*7.,1.))+.1*sin(t*13.); b*=mix(1.,fl,smoothstep(1.6,.2,d)); }
      else if(th<3.5){ float x=vp.x; for(int i=0;i<2;i++){ float fi=float(i); float y0=115.+fi*30.+18.*sin(x*.011+t*.35+fi*2.)+8.*sin(x*.03-t*.6); float r=exp(-pow((vp.y-y0)/(16.+fi*6.),2.))*(.55+.45*sin(x*.025-t*(.9+fi*.4)+fi*3.)); b+=mix(vec3(.08,.4,.28),vec3(.3,.18,.5),fi)*r*.3*smoothstep(80.,140.,x)*smoothstep(460.,400.,x); } }
      else { float wf=step(208.,vp.x)*step(vp.x,334.)*step(150.,vp.y)*step(vp.y,402.); float st=n2(vec2(vp.x*.22,vp.y*.035-t*2.6))*.7+n2(vec2(vp.x*.5,vp.y*.08-t*4.))*.3; b=mix(b,b*(.8+.45*st),wf*.85); float mi=exp(-pow(length((vp-vec2(270.,402.))/vec2(120.,26.)),2.)); b+=vec3(.12)*mi*(.6+.4*sin(t*1.3)); } } }
  b=mix(vec3(dot(b,vec3(.3,.5,.2))),b,.86)*tint; vec3 c=k<=0.?a:mix(a,b,k); vec2 p=u-vec2(.5,.62); c*=(1.-.5*dot(p,p))*f;
  if(live>0.){ ${TORCH.map(([x, y], i) => `c=fire(u,${px(x, y)},.0215,.047,${(i * 3.7 + 1).toFixed(2)},c,.55);`).join(' ')}
    ${CANDLE.map(([x, y], i) => `c=fire(u,${px(x, y - 2)},.0042,.012,${(i * 2.3 + 9).toFixed(2)},c,.28);`).join(' ')} }
  gl_FragColor=linearToOutputTexel(vec4(c,1.)); }`;
// arenas por monstro: imagem, cor do quarto, luzes do combate e o que flutua no ar
const ARENA_OF = { slime: 1, shroom: 1, goblin: 2, ogre: 2, yeti: 3, rex: 4, demon: 0, dragon: 0 };
const ARENAS = [ // [arquivo, tinta do quarto, luz quente, luz de trás, recorte, partícula: cor, velocidade (negativa cai), piscar]
  ['bg-arena2.webp', [.74, .7, .86], [1, .17, .04], [.72, .18, .25], [1, .38, .15], ['#ff7320', .55, 0]],
  ['bg-arena-swamp.webp', [.6, .78, .7], [.5, .9, .5], [.3, .7, .55], [.6, 1, .7], ['#b8ff6a', .06, 1]],
  ['bg-arena-camp.webp', [.8, .7, .66], [1, .45, .12], [.5, .3, .7], [1, .6, .3], ['#ffb040', .35, 0]],
  ['bg-arena-ice.webp', [.62, .74, .96], [.6, .8, 1], [.35, .6, 1], [.6, .85, 1], ['#ffffff', -.32, 0]],
  ['bg-arena-jungle.webp', [.68, .82, .64], [1, .8, .45], [.4, .8, .5], [.8, 1, .55], ['#fff2a0', .04, .6]]];
const s0 = t => [0, 1, 5, 10, 15, 20, 25, 30][t];
export const Stage = {
  ok: false, good: 0, mode: 'home', slot: null, paused: false, yaw: 0, spinV: 0, thumbs: [], area: { top: 120, bottom: 560, h: 860, w: 420 }, listeners: {},
  async init(canvas) {
    const { cv, gl } = await GL.open(canvas); canvas = cv; const low = GL.low || 0;
    // caiu: em segundo plano é normal no iOS, recarrega na volta; na tela, recomeça mais leve
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (this.lost) return; this.lost = true; if (document.hidden) return; const again = GL.drop(); setTimeout(() => again ? location.reload() : this.listeners.fail?.(new Error('WebGL caiu')), 900); });
    document.addEventListener('visibilitychange', () => { this.last = 0; if (document.hidden) return; if (this.lost) location.reload(); else this.loop(); });
    GL.step = 'preparar a luz'; const r = this.r = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true }); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.06; r.shadowMap.enabled = low < 2; r.shadowMap.type = THREE.PCFSoftShadowMap; r.autoClear = false; r.info.autoReset = false;
    this.pr = Math.min(devicePixelRatio || 1, [2, 1.5, 1.25][low]); const pm = new THREE.PMREMGenerator(r); this.env = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
    GL.step = 'baixar os modelos';
    const [, hall, arena, sky] = await Promise.all([Lib.load(), tex('bg-hall3.webp'), tex('bg-arena2.webp'), tex('hall-sky.webp')]); sky.colorSpace = THREE.NoColorSpace;
    this.tex = tex; this.arenaTex = { 0: arena }; this.th = 0; GL.step = 'montar a cena'; const s = this.scene = new THREE.Scene(); s.environment = this.env; s.environmentIntensity = .6; this.cam = new THREE.PerspectiveCamera(FOV, .5, .3, 60); this.look = V(0, .95, 0); this.dist = 12;
    this.backdrop(hall, arena, sky); this.lights(); this.air(low); this.world = new THREE.Group(); s.add(this.world); this.hero = new Hero(); this.world.add(this.hero.root); this.coins = new Coins(s); this.fx = new FX(s); this.tray = new Tray(this.env); this.fade = 0; this.dim = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { a: { value: 0 } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float a;void main(){gl_FragColor=vec4(.035,.02,.07,a);}' })); this.dim.frustumCulled = false;
    this.pulse = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 72), new THREE.MeshBasicMaterial({ color: '#ffd66b', transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); this.pulse.rotation.x = -Math.PI / 2; this.pulse.position.y = .02; this.pulse.visible = false; s.add(this.pulse);
    this.rays = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, a: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p; uniform float t,a; void main(){ float r=length(p), g=atan(p.y,p.x); float s=smoothstep(-.12,.12,sin(g*9.+t)); gl_FragColor=vec4(vec3(1.,.66,.22)*(s*.34+.22)*a*smoothstep(1.,.08,r),1.); }' })); this.rays.position.set(0, 1.35, -1.6); this.rays.visible = false; s.add(this.rays);
    this.resize(); this.drag(canvas); this.ok = true; GL.step = 'primeiros quadros'; this.loop();
  },
  /* cenário pintado em alta qualidade e projetado no chão e na parede: a câmera se move e a profundidade acompanha */
  backdrop(hall, arena, sky) {
    const c = new THREE.PerspectiveCamera(46, 1200 / 2000, .1, 100); c.position.set(0, 2.6, 12); c.lookAt(0, .95, 0); c.updateMatrixWorld(true); const M = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const m = this.bg = new THREE.ShaderMaterial({ uniforms: { A: { value: hall }, B: { value: arena }, C: { value: arena }, q: { value: 0 }, th: { value: 0 }, tint: { value: new THREE.Vector3(.74, .7, .86) }, S: { value: sky }, k: { value: 0 }, M: { value: M }, f: { value: 1 }, t: { value: 0 }, live: { value: 1 } }, side: THREE.DoubleSide, depthWrite: true,
      vertexShader: 'uniform mat4 M; varying vec4 w4; void main(){ vec4 w=modelMatrix*vec4(position,1.); w4=M*w; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: LIVE_BG });
    const wall = (u, v) => { const o = V(u * 2 - 1, v * 2 - 1, .5).unproject(c).sub(c.position).normalize(); return c.position.clone().addScaledVector(o, (-4.4 - c.position.z) / o.z); }; this.pane = { a: wall(SKY[0] / 1296, 1 - SKY[3] / 2160), b: wall(SKY[2] / 1296, 1 - SKY[1] / 2160) };
    const add = (g, p, r) => { const o = new THREE.Mesh(g, m); o.position.set(...p); if (r) o.rotation.set(...r); o.renderOrder = -1; this.scene.add(o); return o; };
    add(new THREE.PlaneGeometry(40, 24), [0, FLOOR, 4], [-Math.PI / 2, 0, 0]); add(new THREE.PlaneGeometry(40, 30), [0, 8, -4.4]); add(new THREE.PlaneGeometry(24, 30), [-5, 8, 0], [0, Math.PI / 2, 0]); add(new THREE.PlaneGeometry(24, 30), [5, 8, 0], [0, -Math.PI / 2, 0]);
    const sh = new THREE.ShadowMaterial({ opacity: .42, color: '#12051c' }), d = this.shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(1.62, 48), sh); d.rotation.x = -Math.PI / 2; d.position.y = .002; d.receiveShadow = true; this.scene.add(d);
  },
  lights() {
    const k = this.key = new THREE.DirectionalLight('#fff0d8', 2.7); k.position.set(2.6, 6, 5); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2, near: 1, far: 16 }); k.shadow.normalBias = .03; k.shadow.radius = 4; this.scene.add(k);
    const b = this.back = new THREE.DirectionalLight('#7fa6ff', 1.7); b.position.set(-3, 4, -5); this.scene.add(b); const w = this.warm = new THREE.DirectionalLight('#ff9a4a', 1.1); w.position.set(4.5, 2.4, -2.5); this.scene.add(w);
  },
  /* ar da sala: feixe de luar que entra pela janela, poeira que flutua (brasas na arena) e a cor de cada cena nas bordas */
  air(low) {
    const { a, b } = this.pane, y0 = a.y + .1, x0 = a.x + .55, x1 = b.x - .4, geo = new THREE.BufferGeometry(); // trapézio da janela até o chão atrás do herói
    geo.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, -4.3, x1, y0, -4.3, -1.15, FLOOR + .01, -.55, 2.25, FLOOR + .01, -.55, x0, b.y - .25, -4.3, x1, b.y - .25, -4.3], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1, 0, -.35, 1, -.35], 2)); geo.setIndex([0, 2, 1, 1, 2, 3, 4, 0, 5, 5, 0, 1]);
    this.shaft = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, a: { value: 1 }, c: { value: new THREE.Color('#9a86ff') } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 v; uniform float t,a; uniform vec3 c; float h(float x){ return fract(sin(x*91.7)*4375.5); } float n(float x){ float i=floor(x), f=fract(x); return mix(h(i),h(i+1.),f*f*(3.-2.*f)); } void main(){ float y=clamp(v.y,0.,1.), e=smoothstep(0.,.22,v.x)*smoothstep(1.,.78,v.x); float s=.55+.45*n(v.x*7.+t*.35+y*2.)*n(v.x*13.-t*.2+3.); float top=v.y<0.?smoothstep(-.35,0.,v.y):1.; gl_FragColor=vec4(c*a*e*s*top*(1.-y*.6)*.32,1.); }' }));
    this.shaft.renderOrder = 1; this.shaft.frustumCulled = false; this.scene.add(this.shaft);
    const N = low > 1 ? 40 : 90, P = new Float32Array(N * 3), Q = new Float32Array(N * 2); for (let i = 0; i < N; i++) { P.set([(Math.random() - .5) * 5, Math.random() * 3.6, -2.4 + Math.random() * 3.2], i * 3); Q.set([Math.random(), .6 + Math.random() * .8], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('q', new THREE.BufferAttribute(Q, 2));
    this.motes = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { t: { value: 0 }, k: { value: 0 }, px: { value: 300 }, mc: { value: new THREE.Color(1, .45, .12) }, ms: { value: .55 }, mb: { value: 0 } },
      vertexShader: 'attribute vec2 q; uniform float t,k,px,ms,mb; uniform vec3 mc; varying float al; varying vec3 col; void main(){ vec3 p=position; float sp=mix(.05,ms,k)*q.y; float y=mod(p.y+t*sp,3.6); p.y=y-.1; p.x+=sin(t*.4*q.y+q.x*20.)*.25+k*sin(t*1.7+q.x*9.)*.12; p.z+=cos(t*.33+q.x*13.)*.2;'
        + ' float life=smoothstep(0.,.5,y)*smoothstep(3.6,2.6,y); float tw=.55+.45*sin(t*(1.+q.x*2.)+q.x*40.); tw=mix(tw,pow(max(0.,sin(t*(.8+q.x*1.3)+q.x*60.)),6.)*1.6,mb*k); al=life*tw*mix(.8,1.,k); col=mix(vec3(1.,.86,.6),mc,k); vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=mix(.06,.075,k)*(.6+q.x*.8)*px/-mv.z; gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying float al; varying vec3 col; void main(){ vec2 d=gl_PointCoord-.5; float m=smoothstep(.5,0.,length(d)); gl_FragColor=vec4(col*m*m*al,1.); }' }));
    this.motes.frustumCulled = false; this.motes.renderOrder = 4; this.scene.add(this.motes);
    // cor da cena e vinheta, desenhadas por cima de tudo (sem pós-processamento: um quadro só, leve no iPhone)
    this.grade = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { k: { value: 0 }, r: { value: new THREE.Vector2(1, 1) }, hit: { value: 0 }, tp: { value: 0 } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: 'varying vec2 v; uniform float k,hit,tp; uniform vec2 r; void main(){ vec2 p=(v-vec2(.5,.56))*vec2(r.x/r.y,1.)*1.7; float d=dot(p,p); float a=smoothstep(.18,1.1,d)*(.42+.18*k)+hit*.25*smoothstep(.05,.9,d); vec3 c=mix(vec3(.09,.04,.12),vec3(.22,.03,.02),k); c=mix(c,vec3(.5,.06,.03),hit); float f=tp>0.?1.-smoothstep(0.,tp,1.-v.y):0.; f*=f; gl_FragColor=vec4(mix(c,vec3(.086,.051,.157),f),a+(1.-a)*f); }' })); this.grade.frustumCulled = false;
  },
  /* ---------- câmera ---------- */
  setArea(a) { Object.assign(this.area, a); this.resize(); },
  resize() { const { w, h } = this.area; if (!this.cam || !w || !h) return; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.fx?.scale(1.4 * h * this.pr / (2 * Math.tan(FOV * Math.PI / 360))); this.snap = true; },
  place(y, tall, wide, x = 0) { // põe 'tall' x 'wide' unidades na faixa livre da tela, com os pés perto do escudo de Poder
    const { top, bottom, h, w } = this.area, ppu = this.ppu = Math.max(h / 9.3, Math.min((bottom - top) / tall, w / wide)), d = h / ppu / (2 * Math.tan(FOV * Math.PI / 360)), slack = bottom - top - tall * ppu, cy = (top + bottom) / 2 + slack * (slack > 0 ? .3 : .5); return { d, x, y: y + (cy - h / 2) / ppu };
  },
  focusOf() { const c = this.hero.cfg, R = this.hero.R; return this.slot === 'mount' && this.hero.walking ? [.95, 2.5, 1, -.8] : this.slot === 'hand1' && R?.hand1 === 'bard' ? [.85, 1.9, .1] : this.slot === 'hand2' && R?.hand1 === 'bard' && !(R.duo && R.hand2 !== 'bard') ? [.6, 1.7, .5, -.4] : this.slot === 'hand1' && c?.twoHanded && ['warrior', 'none', 'cleric'].includes(R.hand1) ? [1.05, 2.5, -.1, .2] : FOCUS[this.slot]; },
  goal() {
    if (this.mode === 'combat') { const m = this.mon, k = m ? m.tall * m.grow : 0, T = this.tallC = damp(this.tallC || 3.1, Math.max(3.1, k + .25), 5, .016); const al = this.allyS > .05 ? this.allyS / .72 : 0, P = this.place(T / 2 - .25, T, 4.35 + al * 1.4, .04 - al * .62), u = this.push || 0; if (u) { P.d *= 1 - .16 * u; P.x += .28 * u; P.y -= .1 * u; } return P; } if (this.slot) { const f = this.focusOf(), k = this.hero.riding && this.slot !== 'mount' ? 1.05 * this.hs : 0; return this.place(f[0] * this.hs + k * .8 - .12, f[1], f[1] > 1.9 ? 3.05 : 2.6, f[3] || 0); }
    const tall = Math.max(this.tall || 3.1, this.glory ? 4.9 : 0) * AIR, { w, side = 0 } = this.area, [a, b] = this.span || [-1.1, 1.1], mid = Math.max(-.16, Math.min(.16, (a + b) / 2)); return this.place(tall / 2 - .04, tall, AIR * Math.max(3, Math.min(4.15, w / (w / 2 - side) * Math.max(mid - a, b - mid))), mid);
  },
  /* ---------- herói ---------- */
  apply(cfg) {
    const h = this.hero, mt = cfg.slots.mount, hi = cfg.slots.hireling, ch = h.set(cfg);
    const R = roles(cfg.classes), mk = mt.b > 0 && mt.on ? [R.mount, R.mix('mount'), tierOf(mt.b), cfg.races[0], !!mt.walk].join() : ''; if (mk !== (this.mk || '')) { this.mk = mk; h.ride(mk ? new Mount(R.mount, tierOf(mt.b), cfg.races[0], R.mix('mount')) : null, !!mt.walk); }
    const hk = hi.b > 0 && hi.on ? [tierOf(hi.b), R.key, cfg.races[0], cfg.gender].join() : ''; if (hk !== (this.hk || '')) { this.hk = hk; if (this.squire) { this.squire.root.removeFromParent(); this.squire.dispose(); this.squire = null; } if (hk) { this.squire = new Squire(hi.b, cfg); this.world.add(this.squire.root); } }
    this.hs = h.riding ? .75 : h.walking ? .86 : 1; h.root.scale.setScalar(this.hs); this.measure(); this.again = .5; if (!h.busy) h.idle(); return ch;
  },
  measure() { const h = this.hero; h.update(0); h.root.updateMatrixWorld(true); const b = new THREE.Box3(); h.bones.head.traverse(o => { if (o.isMesh) { o.geometry.boundingBox || o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } }); this.topY = b.max.y; this.headOff = b.max.y - h.bones.head.getWorldPosition(V()).y; this.tall = Math.max(2.9, Math.min(3.9, this.topY + .2));
    // largura real com o que está nas mãos e na cabeça: a câmera recua até tudo caber entre as caixas
    let lo = -.95, hi = .95; const inv = h.root.matrixWorld.clone().invert(), m = new THREE.Matrix4(), v = V(); for (const k of ['hand1', 'hand2', 'head']) for (const g of h.slots[k]?.objs || []) g.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position, n = Math.max(1, p.count / 160 | 0); m.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < p.count; i += n) { const x = v.fromBufferAttribute(p, i).applyMatrix4(m).x * (k === 'head' ? .92 : 1); if (x < lo) lo = x; if (x > hi) hi = x; } });
    this.span = h.riding ? [-1.45, 1.3] : h.walking ? [-1.75, Math.max(hi, 1)] : [lo * this.hs, hi * this.hs]; },
  update(cfg) { // troca de raça, classe ou sexo acontece no meio de um giro
    if (!this.ok) { this.pend = cfg; return; } const id = [cfg.races, cfg.classes, cfg.gender].join('|'), was = this.id; this.id = id; if (was && was !== id && !this.paused) { this.next = cfg; this.turn = { t: 0 }; } else if (this.turn && this.next) this.next = cfg; else this.apply(cfg);
  },
  focus(k) { this.slot = k; },
  react(k) {
    if (!this.ok) return; const h = this.hero, busy = h.hold; if (busy) return;
    if (k === 'cheer') { h.play('Cheer', { once: true, fade: .12 }); h.feel(.03, .12, 2); } else if (k === 'level') { h.riding ? 0 : h.play('Cheer', { once: true, fade: .12 }); h.feel(.03, .12, 1.8); this.ringT = 0; this.coins.burst([0, .4, .3], 14, .8); this.ascend(); } else if (k === 'sad') { h.riding ? 0 : h.play('Hit_A', { once: true, fade: .08 }); h.feel(.02, -.32, 2.2); } else if (k === 'curse') { h.riding ? 0 : h.play('Hit_B', { once: true, fade: .08 }); h.feel(.05, -.4, 2.6); this.curse = 1; } else if (k === 'equip') { h.feel(.03, .1, 1.2); } else if (k === 'poke') { if (h.riding) h.steed.nod = 1; if (!h.busy) { h.attack(); const ry = h.root.rotation.y, f = this.at(h.root); this.strike(f.clone().add(V(1.15, 0, .35)), 1.1, true); } h.feel(.03, .1, 1.4); }
  },
  // subiu de nível: coluna de luz dourada atrás do herói, onda no chão e faíscas que sobem; a luz principal esquenta por um instante
  ascend() { const at = this.mode === 'combat' ? this.at(this.hero.root) : V(), b = this.fx.beam(at.clone().set(at.x, FLOOR, at.z - .45), { h: 6, w: 2.1, c: '#ffbf3a', life: 1.6 }); b.m.material.depthTest = true;
    this.fx.ring(at.clone().setY(.03), { r: 2.6, r0: .3, c: '#ffd66b', life: 1.1 }); this.fx.burst(at.clone().setY(.1), 34, { up: 1.5, sp: 1.5, flat: true, r: .55, c: '#fff0b8', c1: '#ff9a2a', s: .17, s1: .03, life: 1.5, dr: 1.4, g: -.7, stagger: .6 }); this.boost = 1; },
  // um item mudou de Grau: a peça nova sai da forja em brasa e esfria até a cor dela, com faíscas de bigorna
  forge(k, big = true) { if (!this.ok) return; const h = this.hero, root = k === 'mount' ? h.steed?.root : k === 'hireling' ? this.squire?.root : null, objs = root ? [root] : h.slots[k]?.objs || [], mats = new Set(), box = new THREE.Box3();
    for (const o of objs) o.traverse(m => { if (!m.isMesh || !m.visible) return; if (m.material?.userData?.flash) mats.add(m.material); box.expandByObject(m); }); if ((k === 'armor' || k === 'boots') && h.bodyMat) mats.add(h.bodyMat); if (!mats.size || box.isEmpty()) return;
    for (const m of mats) this.flashing?.delete(m); if (this.forging) for (const m of this.forging.mats) m.userData.flash.value = 0; this.forging = { mats: [...mats], t: 0, k: big ? 1 : .8 }; const c = box.getCenter(V());
    this.fx.burst(c, big ? 30 : 14, { sp: 2.8, up: .7, c: '#fff2c0', c1: '#ff4a12', s: .15, s1: .03, life: .75, g: 6, dr: .5, cell: 4 }); this.fx.disc(c, { r: big ? 1.1 : .7, c: '#ff7a24', life: .55, a: .8 }); if (big) this.fx.ring(c, { r: 1.3, r0: .2, c: '#ffb35a', life: .5, face: true }); },
  // vitória: trono sobe do chão atrás do herói, a coroa desce do céu, chove ouro e o herói gira devagar para ser admirado
  royal(dt) { const on = !!this.glory && this.mode !== 'combat', h = this.hero;
    if (on && !this.thr) { this.thr = throne(); this.thr.position.set(0, 0, -.92); this.scene.add(this.thr); this.crw = winCrown(); this.scene.add(this.crw); this.gT = 0; }
    if (!this.thr) return; if (on && this.gT === undefined) this.gT = 0; if (!on) { this.gT = undefined; } const th = this.thr, cr = this.crw;
    this.gA = damp(this.gA || 0, on ? 1 : 0, on ? 3.2 : 6, dt); th.visible = cr.visible = this.gA > .01; if (!th.visible) return;
    if (on) { const was = this.gT; this.gT += dt; if (was === 0) { this.coins.rain(60); this.shake = .35; this.fx.burst(V(0, .2, -1.1), 18, { dark: true, cell: 3, sp: 1.2, flat: true, r: 1, c: '#4a3a40', s: .5, s1: 1.2, life: 1.2, dr: 2, a: .45 }); } if (this.gT > 1.2) { this.rainT = (this.rainT || 0) - dt; if (this.rainT <= 0) { this.rainT = .5; this.coins.rain(3); } } }
    const e = 1 - (1 - Math.min(1, this.gA)) ** 3; th.scale.set(1, Math.max(.001, e), 1); th.position.y = (e - 1) * .4;
    const u = Math.max(0, Math.min(1, ((this.gT ?? 9) - .5) / 1.1)), drop = u < 1 ? 1 - (1 - u) ** 3 + Math.sin(u * Math.PI) * .06 : 1;
    if (on && (!this.crownAt || this.gT < .05)) { // a coroa assenta no alto do chapéu, ou no alto da cabeça do tamanho dela
      const hat = h.slots.head?.objs?.length ? h.slots.head.objs : null, b = new THREE.Box3(); for (const o of hat || [h.headO]) o.traverse(m => { if (m.isMesh && m.visible) b.expandByObject(m); }); const z = b.getSize(V()), c = b.getCenter(V()); this.crownAt = { y: b.max.y - (hat ? .04 : .07), r: hat ? .3 : Math.max(.26, Math.min(.5, Math.min(z.x, z.z) * .46)), o: c.sub(this.at(h.root)).setY(0).applyAxisAngle(V(0, 1, 0), -h.root.rotation.y) }; } // guardado no espaço do herói: gira junto com ele
    const A = this.crownAt || { y: 2.9, r: .3, o: V() }, rp = this.at(h.root), d = A.o.clone().applyAxisAngle(V(0, 1, 0), h.root.rotation.y); cr.position.set(rp.x + d.x, A.y + (1 - drop) * 3, rp.z + d.z); cr.rotation.y += dt * .8; cr.scale.setScalar(Math.max(.001, this.gA) * A.r / .3); },
  /* ---------- combate ---------- */
  async combat(p) { this.mode = 'combat'; this.slot = null; this.fight = true; this.dist += 2.6; this.setPower(p); }, home() { this.mode = 'home'; this.hero.hold = false; if (this.mon) { const m = this.mon; m.out = true; this.mon = null; this.gone = m; } this.want = null; if (this.ok) this.hero.idle(); },
  async setPower(p) { const k = monsterFor(p); this.mp = p; this.arena(ARENA_OF[k] ?? 0); if (this.mon?.kind === k) { this.mon.power(p); return; } if (this.want === k) return; this.want = k; try { const m = await Monster.make(p); if (this.want !== k || this.mode !== 'combat') { m.dispose(); return; } if (this.mon) { this.gone?.dispose(); this.gone = this.mon; this.gone.out = true; } this.mon = m; m.power(this.mp); m.root.position.set(m.x, 0, -.32); m.root.rotation.y = -.6; this.world.add(m.root); this.arrive(m); } catch (e) { this.want = null; } },
  // o monstro chega: o chão racha em poeira e pedras, a câmera treme e ele urra
  arrive(m) { const at = V(m.x, 0, -.32), w = m.size * m.grow; this.shake = Math.max(this.shake || 0, .45); this.fx.ring(at.clone().setY(.03), { r: 2.2 * w, r0: .3, c: '#ffb070', life: .6 });
    this.fx.burst(at.clone().setY(.1), 16, { dark: true, cell: 3, sp: 1.4, up: .5, flat: true, r: .4 * w, c: '#3a2a30', s: .45, s1: 1.1, life: 1.1, dr: 2.2, a: .55 }); this.fx.burst(at.clone().setY(.15), 14, { dark: true, cell: 4, sp: 2.6, up: 1.4, r: .3 * w, c: '#5a4038', s: .12, s1: .08, life: .8, g: 7, dr: .4 });
    this.fx.later(.85, () => { if (this.mon === m && !m.dead) m.punch(); }); this.listeners.arrive?.(m.kind); },
  // troca a paisagem da janela da arena (carrega na primeira vez; até lá fica a atual) e cruza as duas imagens
  async arena(i) { if (this.thWant === i) return; this.thWant = i; let t = this.arenaTex[i]; if (!t) { try { t = this.arenaTex[i] = await this.tex(ARENAS[i][0]); } catch (e) { this.thWant = this.th; return; } } if (this.thWant !== i) return; const u = this.bg.uniforms; if (i === this.th && !this.thNext) return; u.C.value = t; this.thNext = i; this.thQ = this.mix < .05 ? 1 : 0; },
  // quem ajuda no combate aparece atrás do herói, com equipamento do tamanho da força que ele soma
  setAlly(o) { const key = o ? [o.b, o.g].join() : ''; this.allyName = o?.name || ''; if (key === (this.allyKey || '')) return; this.allyKey = key;
    if (!o) { if (this.ally) this.ally.out = true; return; } if (this.ally) { this.ally.root.removeFromParent(); this.ally.dispose(); } const a = this.ally = new Hero(), b = o.b, sl = {}; for (const k of ['head', 'armor', 'boots', 'hand1', 'hand2']) sl[k] = { b, on: true };
    a.set({ races: ['human'], classes: ['none'], gender: o.g, slots: sl }); a.idle(); a.root.scale.setScalar(.001); a.root.position.set(-1.98, 0, -.78); this.world.add(a.root); this.allyS = 0; this.fx.burst(V(-1.72, .4, -.5), 14, { dark: true, cell: 3, sp: 1, flat: true, r: .4, c: '#4a3a50', s: .4, s1: .9, life: .9, dr: 2, a: .4 }); },
  allyTop() { const a = this.ally; if (!a || a.out || this.allyS < .3 || this.mode !== 'combat') return null; const p = this.at(a.root); p.y += 2.75 * this.allyS; return this.screenOf(p); },
  monName() { const m = this.mon; return m ? [NAMES[m.kind], RANKS[m.rank || 0]].filter(Boolean).join(' ') : ''; },
  monTop() { const m = this.mon; if (!m) return null; const p = this.at(m.root); p.y += m.tall * m.grow * (m.rise < 1 ? m.rise : 1) + .15; return this.screenOf(p); },
  at(o) { o.updateWorldMatrix(true, false); return o.getWorldPosition(V()); },
  // golpe da classe da arma; numa dupla de classes, a outra entra com um toque menor. Devolve quando acerta (s)
  strike(to, high, home = false) { const h = this.hero, R = h.R || roles(h.cfg.classes), k = R.hand1 || 'none', T = tierOf(h.cfg.slots?.hand1?.b || 0) || 1, from = this.at(h.root), p = to.clone().setY(high), hand = this.at(h.bones.handslotr), a = classAttack(this.fx, k, T, from, to, { armed: !!h.T.hand1, hand, high, small: home }), k2 = (h.cfg.classes || []).find(c => c && c !== k && c !== 'none');
    this.fx.later(a.at, () => a.hit(p)); if (k2 && R.duo && !home) { const b = classAttack(this.fx, k2, Math.min(T, 3), from, to, { small: true, hand, high }); this.fx.later(b.at + .12, () => b.hit(p.clone().add(V(.1, .15, .05)))); } const c = CLASS_C[k] || CLASS_C.none; this.flashC = c[T >= 6 && c[2] ? 2 : T >= 3 && c[1] && k === 'warrior' ? 1 : 0]; return a; },
  flash(mat, c, k = 1) { const f = mat?.userData.flash; if (!f) return; f.value = k; mat.userData.flashC.value.set(c); (this.flashing ||= new Set()).add(mat); },
  async win() { const h = this.hero, m = this.mon; if (!this.ok) return; h.feel(-.05, -.25, 1); h.attack(); const far = ['wizard', 'cleric', 'bard'].includes(h.R?.hand1); this.lunge = 1; this.lungeK = far ? .35 : 1; const mp = m ? this.at(m.root) : V(.9, 0, -.32), tall = m ? m.tall * m.grow : 1.6, a = this.strike(mp, tall * .48); this.pushT = a.at + 1.1; if (this.ally && !this.ally.out) { const al = this.ally; setTimeout(() => { al.attack?.(); const b = classAttack(this.fx, 'none', Math.max(1, tierOf(this.allyKey ? +this.allyKey.split(',')[0] : 0)), this.at(al.root), mp, { small: true, high: tall * .45, hand: this.at(al.bones.handslotr) }); this.fx.later(b.at, () => b.hit(mp.clone().setY(tall * .5).add(V(-.1, .1, .1)))); }, 120); } await wait(a.at * 1000); m?.hit(); this.flash(m?.mat, this.flashC, .55); this.shake = .5; this.slowT = .14; await wait(330); m?.die(); if (m) monsterDeath(this.fx, m.kind, mp, tall); this.coins.burst([.95, .8, .2], 34, 1); await wait(620); },
  async lose() { const h = this.hero, m = this.mon; if (!this.ok) return; const hp = this.at(h.root), a = m ? monsterAttack(this.fx, m.kind, this.at(m.root), hp, m.tall * m.grow) : { at: .36, hit: () => {} }; m?.punch(); await wait(a.at * 1000); a.hit(hp.clone().add(V(0, h.riding ? 1.3 : .9, .2))); for (const q of [h.bodyMat, h.headMat]) this.flash(q, MON_C[m?.kind] || '#ff4a4a', .8); this.shake = .8; this.hitA = 1; this.slowT = .12; if (this.ally && !this.ally.out) this.ally.play('Hit_A', { once: true, fade: .08 }); h.feel(.05, -.4, 3); if (!h.riding) h.play('Death_A', { once: true, hold: true, fade: .1 }); await wait(1300); h.hold = false; },
  rise() { if (this.ok && !this.hero.riding) { this.hero.hold = false; this.hero.play('Lie_StandUp', { once: true, fade: .05 }); } },
  async run() { const h = this.hero; if (!this.ok || h.riding) return; h.play('Running_A', { fade: .1 }); h.busy = true; this.flee = 1; await wait(750); this.flee = 0; h.busy = false; h.idle(); },
  /* ---------- dado e moeda ---------- */
  trayAt(el) { this.host = el; }, showDie(v) { if (this.ok) this.tray.show('die', v); }, roll(v) { return this.ok ? this.tray.roll(v) : wait(300); }, flip(f) { return this.ok ? this.tray.flip(f) : wait(300); },
  /* ---------- miniaturas ---------- */
  thumb(cv, key, make) { if (cv.dataset.key === key) return; cv.dataset.key = key; this.thumbs = this.thumbs.filter(t => t.cv !== cv); if (key) this.thumbs.push({ cv, key, make }); },
  itemThumb(cv, k, cfg) {
    const s = cfg.slots[k], R = roles(cfg.classes), cls = R[k], mix = R.mix(k), t = tierOf(s.b), race = cfg.races[0], two = k === 'hand1' && cfg.twoHanded; if (!t) { this.thumb(cv, ''); return; }
    const key = [k, cls, mix, t, race, two, k === 'armor' ? cfg.gender : ''].join(); this.thumb(cv, key, () => this.itemModel(k, cfg, cls, t, race, two, mix));
  },
  itemModel(k, cfg, cls, t, race, two, mix) {
    const g = new THREE.Group(); let free = () => { }, o = { yaw: -.45, pitch: .16, pad: 1.06 };
    if (k === 'extras') { const m = trinket(t); g.add(m); free = m.userData.free; o.yaw = -.35; }
    else if (k === 'armor') { const h = new Hero(); h.set({ ...cfg, slots: { armor: cfg.slots.armor } }); h.idle(); h.update(.2); h.headO.visible = false; g.add(h.root); free = () => h.dispose(); h.update(0); o.box = new THREE.Box3(V(-.78, .28, -.4), V(.78, 1.42, .4)); o.yaw = -.3; }
    else if (k === 'boots') { const h = new Hero(); h.set({ ...cfg, slots: { armor: cfg.slots.armor, boots: { b: s0(t), on: true } } }); h.idle(); h.update(.2); h.headO.visible = false; g.add(h.root); free = () => h.dispose(); h.update(0); h.body.forEach((m, i) => { m.visible = i > 2; }); h.slots.armor?.objs.forEach(o => { o.visible = false; }); o.box = new THREE.Box3(V(-.5, -.02, -.3), V(.5, .52, .4)); o.yaw = -.5; o.pitch = .25; }
    else if (k === 'mount') { const m = new Mount(cls, t, race, mix); m.root.rotation.y = 0; g.add(m.root); m.update(.1); free = () => m.dispose(); o.box = null; o.part = m.J.head; o.pts = () => m.headPts(); o.yaw = -.7; o.pad = 1.12; }
    else if (k === 'hireling') { const q = new Squire(cfg.slots.hireling.b, cfg); q.update(.2); g.add(q.root); q.update(0); free = () => q.dispose(); o.yaw = .5; o.box = new THREE.Box3(V(-.62, .55, -.4), V(.62, 1.95, .4)); }
    else { const it = new Item(k, cls, t, race, two, mix); it.parts.forEach((p, i) => { const m = new THREE.Mesh(p.geo, it.mat); if (i && p.bone.startsWith('sling')) { m.rotation.z = 1.45; m.position.set(cls === 'bard' && mix === 'warrior' ? .5 : .1, .1, -.22); m.scale.setScalar(.8); } g.add(m); }); free = () => it.dispose(); if (k === 'hand1' || (k === 'hand2' && cls === 'thief')) { o.roll = cls === 'bard' ? -.75 : -.7; o.yaw = cls === 'bard' ? 0 : .35; o.pitch = 0; } if (k === 'hand2' && cls !== 'thief') { o.yaw = -.4; o.pitch = .05; } }
    return { g, free, ...o };
  },
  portrait(cv, cfg, full) { const key = JSON.stringify([cfg, full]); this.thumb(cv, key, () => { const h = new Hero(), g = new THREE.Group(); h.set(cfg); h.idle(); h.update(.25); h.update(0); g.add(h.root); h.root.updateMatrixWorld(true); const s = h.scaler.scale.y; return { g, free: () => h.dispose(), yaw: -.3, pitch: .06, pad: 1, box: full ? new THREE.Box3(V(-.9, .5, -.4), V(.9, 2.72, .4)) : new THREE.Box3(V(-.72 * s, 1.02 * s, -.5), V(.72 * s, (cfg.slots ? 2.5 : 2.32) * s, .5)) }; }); },
  fitBox(m, asp) { const c = m.box.getCenter(V()), z = m.box.getSize(V()), hh = Math.max(z.y, z.x / asp) * m.pad; return { c, hh, d: hh / 2 / Math.tan(9 * Math.PI / 180) + z.z / 2 }; },
  fitMesh(m, asp) { // enquadra pela silhueta: cada item preenche o quadro, seja chapéu largo ou cajado fino
    const pts = m.pts ? m.pts() : [], v = V(), see = () => { const s = Math.sin(m.pitch), k = Math.cos(m.pitch); let a = 1e9, b = -1e9, e = 1e9, f = -1e9, n = 1e9, q = -1e9; for (const p of pts) { const y = p.y * k - p.z * s, z = p.y * s + p.z * k; if (p.x < a) a = p.x; if (p.x > b) b = p.x; if (y < e) e = y; if (y > f) f = y; if (z < n) n = z; if (z > q) q = z; } return { a, b, e, f, n, q, s, k }; };
    (m.part || m.g).traverse(o => { if (!o.isMesh || !o.visible) return; const p = o.geometry.attributes.position, n = Math.max(1, p.count / 500 | 0); for (let i = 0; i < p.count; i += n) pts.push(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).clone()); });
    let r = see(); if (!m.roll && (r.b - r.a) / (r.f - r.e) > 1.35) { m.pitch = .62; r = see(); } const x = (r.a + r.b) / 2, y = (r.e + r.f) / 2, z = (r.n + r.q) / 2, hh = Math.max(r.f - r.e, (r.b - r.a) / asp) * 1.1; return { c: V(x, y * r.k + z * r.s, z * r.k - y * r.s), hh, d: hh / 2 / Math.tan(9 * Math.PI / 180) + (r.q - r.n) * .32 };
  },
  // brasão da classe: a arma típica dela, sozinha
  emblem(cv, cls) { const t = cls === 'none' ? 1 : cls === 'wizard' ? 3 : 4; this.thumb(cv, 'emb' + cls, () => this.itemModel('hand1', { slots: {} }, cls, t, 'human', false)); },
  drawThumb({ cv, make }) {
    const W = cv.width, H = cv.height, r = this.r, pr = this.r.getPixelRatio(); if (!this.ts) { const s = this.ts = new THREE.Scene(); s.environment = this.env; s.environmentIntensity = .75; const a = new THREE.DirectionalLight('#fff3df', 2.6); a.position.set(-2, 4, 5); const b = new THREE.DirectionalLight('#9ab8ff', 1.8); b.position.set(3, 3, -4); s.add(a, b); this.tc = new THREE.PerspectiveCamera(18, 1, .1, 60); }
    let m; try { m = make(); } catch (e) { console.error(e); return; } const piv = new THREE.Group(), roll = new THREE.Group(); roll.add(m.g); piv.add(roll); this.ts.add(piv); m.g.rotation.y = 0; roll.rotation.z = m.roll || 0; piv.rotation.y = m.yaw; piv.updateMatrixWorld(true);
    const asp = W / H; let { c, hh, d } = m.box ? this.fitBox(m, asp) : this.fitMesh(m, asp); this.tc.aspect = asp; this.tc.position.set(c.x, c.y + Math.sin(m.pitch) * d, c.z + Math.cos(m.pitch) * d); this.tc.lookAt(c); this.tc.updateProjectionMatrix();
    r.setRenderTarget(null); r.setViewport(0, 0, W / pr, H / pr); r.setScissor(0, 0, W / pr, H / pr); r.setScissorTest(true); r.setClearColor(0, 0); r.clear(); const sh = r.shadowMap.enabled; r.shadowMap.enabled = sh; r.render(this.ts, this.tc);
    const g = cv.getContext('2d'); g.clearRect(0, 0, W, H); g.drawImage(r.domElement, 0, r.domElement.height - H, W, H, 0, 0, W, H); r.setScissorTest(false); this.ts.remove(piv); m.free(); cv.classList.add('ready');
  },
  /* ---------- toque: arrastar gira, tocar cutuca ---------- */
  drag(el) {
    let p = null; el.addEventListener('pointerdown', e => { p = { x: e.clientX, y: e.clientY, m: 0, t: performance.now() }; try { el.setPointerCapture(e.pointerId); } catch (_) { } this.held = true; });
    el.addEventListener('pointermove', e => { if (!p) return; const d = e.clientX - p.x; p.x = e.clientX; p.m += Math.abs(d); if (p.m > 6) { this.yaw += d * .011; this.spinV = d * .011 * 60; this.idleT = 0; } });
    const up = () => { if (p && p.m < 7 && performance.now() - p.t < 400) this.listeners.tap ? this.listeners.tap(p.x, p.y) : this.react('poke'); p = null; this.held = false; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => { p = null; this.held = false; });
  },
  screenOf(v) { const p = v.clone().project(this.cam); return { x: (p.x * .5 + .5) * this.area.w, y: (.5 - p.y * .5) * this.area.h }; },
  /* ---------- quadro ---------- */
  loop() { if (!this.ok || this.raf || document.hidden) return; const f = now => { this.raf = 0; if (document.hidden || this.manual) return; const dt = this.last ? Math.min((now - this.last) / 1000, .05) : .016; this.adapt(this.last ? now - this.last : 16); this.last = now; this.raf = requestAnimationFrame(f); if (this.lost) return; try { this.frame(dt); this.bad = 0; if (this.good > 60 && !this.warmed && !this.thumbs.length) this.warmed = warm([...FORMS, ...STEEDS], 4); if (++this.good === 300) GL.step = 'jogando'; else if (this.good === 1800) GL.steady(); } catch (e) { this.bad = (this.bad || 0) + 1; if (this.bad === 1) console.error(e); if (this.bad === 60) this.listeners.fail?.(e); } }; this.raf = requestAnimationFrame(f); },
  adapt(ms) { if (ms > 200) return; this.avg = (this.avg || 16) * .97 + ms * .03; this.n = (this.n || 0) + 1; if (this.n > 150 && this.avg > 27 && this.pr > 1) { this.pr = Math.max(1, this.pr - .25); this.n = 0; this.avg = 16; this.resize(); } },
  tick(dt) {
    const h = this.hero, C = this.mode === 'combat'; if (this.pend) { const p = this.pend; this.pend = null; this.update(p); }
    if (this.turn) { const T = this.turn; T.t += dt / .62; if (T.t >= .5 && this.next) { const n = this.next; this.next = null; this.apply(n); this.ringT = 0; } if (T.t >= 1) this.turn = null; }
    const tw = this.turn ? (u => u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2)(Math.min(1, this.turn.t)) * Math.PI * 2 : 0;
    if (!this.held) { this.yaw += this.spinV * dt; this.spinV *= Math.exp(-dt * 3.2); this.idleT = (this.idleT || 0) + dt; if (this.glory && !C && !this.slot) this.yaw += dt * .45; else if (this.idleT > 3.5 || this.slot || C) { this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw)); this.yaw = damp(this.yaw, 0, 3.5, dt); } }
    const f = this.slot && this.focusOf(); this.fy = damp(this.fy ?? .12, C ? (h.riding ? 1.3 : .62) : f ? f[2] : h.riding ? 0 : .12, 6, dt); h.root.rotation.y = this.fy + this.yaw + tw + (this.flee ? Math.PI * .75 : 0) * (this.flee || 0);
    if (this.lunge) { this.lunge = Math.max(0, this.lunge - dt * 1.5); } const lg = this.lunge ? Math.sin(Math.min(1, (1 - this.lunge) * 1.2) * Math.PI) * .5 * (this.lungeK ?? 1) : 0; this.hx = damp(this.hx || 0, C ? (h.riding ? -.85 : -.98) - (this.flee ? .9 : 0) : 0, 7, dt); h.root.position.x = this.hx + lg; h.root.position.z = damp(h.root.position.z, C ? .32 : 0, 7, dt); const hs = this.hs * (C ? h.riding ? .8 : .86 : 1); this.hsc = damp(this.hsc || hs, hs, 7, dt); h.root.scale.setScalar(this.hsc);
    h.update(dt); if (this.headOff != null) { const y = h.bones.head.getWorldPosition(this.hv ||= V()).y + this.headOff; this.topY += (y - this.topY) * Math.min(1, dt * 12); } /* a placa do nome segue a cabeça, qualquer que seja a pose */ if (this.again > 0 && (this.again -= dt) <= 0 && !C) this.measure(); if (this.squire) { const q = this.squire, on = !C; q.root.visible = this.sqs > .02 || on; this.sqs = damp(this.sqs || 0, on ? .5 : 0, 7, dt); q.root.scale.setScalar(Math.max(.001, this.sqs)); const sx = Math.max(.42, Math.min(1, (this.area.w / 2 - 82) / (this.ppu || 140) - .24)); const a = this.yaw + tw, z = h.riding ? .95 : .72; q.root.position.set(h.root.position.x + sx * Math.cos(a) + z * Math.sin(a), 0, h.root.position.z - sx * Math.sin(a) + z * Math.cos(a)); q.root.rotation.y = -.22 + a; q.update(dt); } // gira com o herói, como um grupo só
    if (this.ally) { const a = this.ally, on = !a.out && C; this.allyS = damp(this.allyS || 0, on ? .72 : 0, 7, dt); a.root.scale.setScalar(Math.max(.001, this.allyS)); a.root.rotation.y = .55; a.update(dt); if (a.out && this.allyS < .02) { a.root.removeFromParent(); a.dispose(); this.ally = null; } }
    this.mon?.update(dt); if (this.gone) { this.gone.update(dt); if (this.gone.root.scale.x < .02) { this.gone.dispose(); this.gone = null; } } this.coins.update(dt); this.fx.update(dt); if (this.flashing) for (const m of this.flashing) { const f = m.userData.flash; f.value = Math.max(0, f.value - dt * 4.5); if (!f.value) this.flashing.delete(m); } if (this.mon && !this.mon.dead && this.mode === 'combat') monsterAmbient(this.fx, this.mon.kind, this.at(this.mon.root), this.mon.tall * this.mon.grow, dt, this.amb ||= {});
    this.mix = damp(this.mix || 0, C ? 1 : 0, 6, dt); if (Math.abs(this.mix - (C ? 1 : 0)) < .004) this.mix = C ? 1 : 0; const k = this.mix; this.bg.uniforms.k.value = k; const t = this.time = (this.time || 0) + dt, fl = Math.sin(t * 9.1) * .5 + Math.sin(t * 5.3 + 1) * .5; this.bg.uniforms.f.value = 1 + fl * .012; this.bg.uniforms.t.value = t % 600; const su = this.shaft.material.uniforms; su.t.value = t % 600; su.a.value = (1 - k) * (.85 + fl * .06); su.c.value.setRGB(.6, .52, 1); this.shaft.visible = su.a.value > .01; const mu = this.motes.material.uniforms; mu.t.value = t % 600; mu.k.value = k; const P5 = ARENAS[this.thNext ?? this.th][5]; mu.mc.value.set(P5[0]); mu.ms.value = P5[1]; mu.mb.value = P5[2]; mu.px.value = this.area.h * this.pr / (2 * Math.tan(FOV * Math.PI / 360)); const gu = this.grade.material.uniforms; gu.k.value = k; gu.r.value.set(this.area.w, this.area.h); this.hitA = Math.max(0, (this.hitA || 0) - dt * 2.5); gu.hit.value = this.hitA; gu.tp.value = document.documentElement.classList.contains('fit') ? 40 / this.area.h : 0; // app instalado: o topo da cena se funde à barra de status this.shadowDisc.scale.setScalar(1 + k * .8);
    if (this.thNext !== undefined && this.thNext !== null) { const u = this.bg.uniforms; this.thQ = Math.min(1, (this.thQ || 0) + dt / .45); u.q.value = this.thQ; if (this.thQ >= 1) { u.B.value = u.C.value; u.q.value = 0; this.th = this.thNext; this.thNext = null; } }
    const AR = ARENAS[this.th], AN = ARENAS[this.thNext ?? this.th], aq = this.thNext != null ? this.thQ : 0, L = (i, j) => AR[i][j] + (AN[i][j] - AR[i][j]) * aq, H = [1, .33, .07], Bk = [.22, .38, 1], Rh = [1, .7, .35];
    this.bg.uniforms.tint.value.set(L(1, 0), L(1, 1), L(1, 2)); this.bg.uniforms.th.value = this.th; const mx = (a, i, j) => a[j] + (L(i, j) - a[j]) * k;
    this.warm.intensity = 1.1 + fl * .16 + k * .9; this.warm.color.setRGB(mx(H, 2, 0), mx(H, 2, 1), mx(H, 2, 2)); this.back.color.setRGB(mx(Bk, 3, 0), mx(Bk, 3, 1), mx(Bk, 3, 2)); this.key.color.setRGB(1, .87 - k * .06, .69 - k * .04); RIM.color.value.setRGB(mx(Rh, 4, 0), mx(Rh, 4, 1), mx(Rh, 4, 2)); this.curse = Math.max(0, (this.curse || 0) - dt * .8); if (this.curse) { this.key.color.lerp(new THREE.Color('#a04dff'), this.curse); }
    if (this.ringT !== undefined) { this.ringT += dt * 1.5; const u = this.ringT, p = this.pulse; p.visible = u < 1; p.scale.setScalar(.4 + (1 - (1 - u) ** 3) * 1.15); p.material.opacity = Math.max(0, 1 - u) * .85; if (u >= 1) this.ringT = undefined; }
    this.royal(dt); this.pushT = (this.pushT || 0) - dt; this.push = damp(this.push || 0, this.pushT > 0 ? 1 : 0, this.pushT > 0 ? 7 : 2.2, dt); if (this.push < .002) this.push = 0;
    if (this.forging) { const F = this.forging, u = F.t = F.t + dt / 1.5, hot = u < .1 ? u / .1 : (1 - (u - .1) / .9) ** 1.7, c = this.hotC ||= new THREE.Color(); c.lerpColors(new THREE.Color('#ffc04a'), new THREE.Color('#e8300a'), Math.min(1, u * 1.4)); for (const m of F.mats) { m.userData.flash.value = u >= 1 ? 0 : hot * .95 * F.k; m.userData.flashC.value.copy(c); } if (u >= 1) this.forging = null; }
    this.boost = Math.max(0, (this.boost || 0) - dt * .8); this.key.intensity = 2.7 + this.boost * .7; if (this.boost) this.key.color.lerp(new THREE.Color('#ffc46a'), this.boost * .35);
    const g = this.goal(), q = this.snap ? 1e3 : 5.2; this.snap = false; this.look.x = damp(this.look.x, g.x * .85, q, dt); this.look.y = damp(this.look.y, g.y, q, dt); this.dist = damp(this.dist, g.d, q, dt); this.shake = Math.max(0, (this.shake || 0) - dt * 2); const sh = this.shake * .07; this.cam.position.copy(this.look).addScaledVector(DIR, this.dist); this.sway = damp(this.sway || 0, Math.max(-1, Math.min(1, -this.spinV * .12)), 3, dt); this.cam.position.x += Math.sin(t * .29) * .06 + this.sway * .18; this.cam.position.y += Math.sin(t * .21 + 1) * .04; this.cam.position.x += (Math.random() - .5) * sh; this.cam.position.y += (Math.random() - .5) * sh; this.cam.lookAt(this.look); this.cam.updateMatrixWorld(true);
    const gl = this.rays.material.uniforms; gl.t.value += dt * .35; gl.a.value = damp(gl.a.value, this.glory ? 1 : 0, 4, dt); this.rays.visible = gl.a.value > .01;
    this.dimA = damp(this.dimA || 0, this.host ? .72 : 0, 9, dt); if (this.host) this.tray.update(dt);
  },
  frame(dt) {
    if (!this.ok) return; const r = this.r, { w, h } = this.area; r.info.reset(); if (this.thumbs.length) { this.drawThumb(this.thumbs.shift()); if (this.thumbs.length > 3) this.drawThumb(this.thumbs.shift()); }
    const sl = this.slowT > 0; this.slowT = (this.slowT || 0) - dt; this.tick(sl ? dt * .12 : dt); if (this.paused && !this.host) { this.pf = ((this.pf || 0) + 1) % 3; } r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.setClearColor('#0b0714', 1); r.clear(); r.render(this.scene, this.cam);
    this.r.render(this.grade, this.cam);
    if (this.dimA > .01) { this.dim.material.uniforms.a.value = this.dimA; r.render(this.dim, this.cam); }
    if (this.host) { const b = this.host.getBoundingClientRect(), c = r.domElement.getBoundingClientRect(), s = Math.min(b.width, b.height), x = b.left - c.left + (b.width - s) / 2, y = h - (b.top - c.top + (b.height + s) / 2); if (s > 10) { r.clearDepth(); this.tray.cam.setViewOffset(s, s, -x, -(h - y - s), w, h); r.render(this.tray.scene, this.tray.cam); } }
    this.listeners.frame?.();
  },
};
