// Efeitos de combate: golpes e poderes de cada classe (mais fortes a cada grau da arma) e ataques de cada monstro.
// Tudo é desenhado em tempo real a partir de um ruído pequeno (labareda, fumaça, corte, raio), sem imagem pronta: nítido em qualquer tela.
// Cada golpe também acende 'lamp', a luz que o palco joga no herói, no monstro e na sala. Conta feita para o iPhone 13 Pro Max.
import * as THREE from 'three';
const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, R = (a = 1) => (Math.random() * 2 - 1) * a, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), col = c => new THREE.Color(c), ease = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 - (1 - u) ** 3;

/* ---------- ruído: uma textura pequena que se repete e dá corpo ao fogo, à fumaça, aos cortes e aos raios ---------- */
const NS = 128;
function noiseTex() {
  const d = new Uint8Array(NS * NS * 4), h = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }, val = (u, v, p, s) => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), i1 = (i + 1) % p, j1 = (j + 1) % p; return (h(i, j, s) * (1 - a) + h(i1, j, s) * a) * (1 - b) + (h(i, j1, s) * (1 - a) + h(i1, j1, s) * a) * b; };
  for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) { const u = x / NS, v = y / NS, i = (y * NS + x) * 4, f = (p, s) => val(u, v, p, s) * .5 + val(u, v, p * 2, s + 1) * .27 + val(u, v, p * 4, s + 2) * .15 + val(u, v, p * 8, s + 3) * .08, st = q => { const w = (q - .5) * 1.75 + .5; return Math.max(0, Math.min(255, w * 255)); };
    d[i] = st(f(4, 1)); d[i + 1] = st(f(8, 11)); d[i + 2] = st(1 - Math.abs(f(4, 21) * 2 - 1) * 1.6); d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, NS, NS); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export const P = { glow: 0, star: 1, note: 2, puff: 3, chip: 4, flame: 5, orb: 6, magic: 7 };
// profundidade da cena (metade da resolução, feita em ao.js): o efeito some atrás do corpo e se desfaz ao encostar, sem corte reto
export const DEPTH = { map: { value: null }, s: { value: new THREE.Vector4(0, 0, 0, 0) } }; // s: 1/largura, 1/altura, perto, longe (perto = 0: desligado)
const GLSL = `uniform sampler2D nz, tD; uniform vec4 sD; uniform float t;
  float behind(float z){ if(sD.z<=0.) return 99.; float d=texture2D(tD,gl_FragCoord.xy*sD.xy).x; return sD.z*sD.w/(sD.w-d*(sD.w-sD.z))-z; }
  vec3 heat(vec3 c, float e){ return c*min(1.,e)+(1.-c)*smoothstep(.85,2.1,e); } // cor nas bordas, branco só no miolo mais quente
  float top(vec3 c){ return max(c.r,max(c.g,c.b)); }`;
const shade = c => col(c).convertLinearToSRGB(); // os efeitos são pintados direto na cor da tela
// luz que nunca estoura: cobre na proporção do próprio brilho, em vez de só somar
const BLEND = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };

class Cloud { // um lote de partículas simuladas na CPU e desenhadas de uma vez só (quadros instanciados: sem o teto de tamanho dos pontos)
  constructor(scene, U, order, n = 420) {
    this.n = n; this.l = []; const g = this.g = new THREE.InstancedBufferGeometry(), A = (k, s) => g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); A('ip', 3); A('ic', 3); A('iv', 3); A('ia', 4); A('ib', 2); g.instanceCount = 0;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...BLEND, depthTest: false, uniforms: U,
      vertexShader: `attribute vec3 ip, ic, iv; attribute vec4 ia; attribute vec2 ib; varying vec2 q; varying vec3 c; varying vec4 a; varying float vz, sz, ro;
        void main(){ q=position.xy; c=ic; a=vec4(ia.yz,ib); sz=ia.x*.7; ro=ia.w; vec4 mv=modelViewMatrix*vec4(ip,1.); vz=-mv.z; vec2 o=q*sz;
          if(ia.z>.5&&ia.z<1.5){ vec2 d=(modelViewMatrix*vec4(iv,0.)).xy; float l=length(d); d=l>.01?d/l:vec2(0.,1.); o=d*q.x*sz*(.9+min(l,5.)*.34)+vec2(-d.y,d.x)*q.y*sz*.2; }
          mv.xy+=o; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: GLSL + `varying vec2 q; varying vec3 c; varying vec4 a; varying float vz, sz, ro;
        void main(){ float al=a.x, k=a.y, sd=a.z, u=a.w, r=length(q); vec3 o=vec3(0.); float cov=0.; vec2 p=mat2(cos(ro),-sin(ro),sin(ro),cos(ro))*q;
          float fade=smoothstep(-.03,.08+sz*.4,behind(vz)+.05); if(fade<=0.||(r>1.&&k!=1.)) discard;
          if(k<.5){ float m=exp(-r*r*4.2)-.015; o=heat(c,m*1.7*al); cov=top(o)*.7; } // brilho
          else if(k<1.5){ float w=(1.-abs(q.y))*smoothstep(-1.,.75,q.x)*smoothstep(1.,.8,q.x); o=heat(c,w*w*2.6*al); cov=top(o); } // faísca riscada na direção em que voa
          else if(k<2.5){ vec2 g=q; float ew=.035; float head=1.-smoothstep(1.-ew*3.,1.,length((mat2(.92,.38,-.38,.92)*(g-vec2(-.22,-.46)))/vec2(.34,.25))); float stem=smoothstep(.075,.05,abs(g.x-.09))*step(-.5,g.y)*step(g.y,.68); float fx=(g.x-.05)/.42; float flag=step(0.,fx)*smoothstep(1.,.9,fx)*smoothstep(.13,.1,abs(g.y-(.56-fx*fx*.38-fx*.1))); float m=max(head,max(stem,flag)); float gl=exp(-dot(g,g)*3.)*.35; o=(c*m+c*gl*(1.-m))*al; cov=(m*.95+gl*.3*(1.-m))*al; } // colcheia
          else if(k<3.5){ vec2 n=texture2D(nz,p*.2+vec2(sd,sd*1.7+u*.12)).rg; float d=r+(n.x-.5)*.95; float m=smoothstep(1.,.3,d)*smoothstep(u*1.05-.35,u*1.05+.1,n.y+.3*(1.-r)); vec3 N=normalize(vec3(q+(n-.5)*1.1,.75)); float li=.5+.62*max(0.,dot(N,normalize(vec3(-.35,.75,.55)))); m*=al; o=c*li*m; cov=m; } // fumaça iluminada de cima
          else if(k<4.5){ float e=.62-abs(p.y)*.55-abs(p.x+p.y*.12); float m=smoothstep(0.,fwidth(e)*1.5+.01,min(e,.95-abs(p.y)))*al; o=c*(p.x>p.y*.3?1.12:.68)*m; cov=m; } // lasca com duas faces
          else if(k<5.5||k>6.5){ float n=texture2D(nz,p*.26+vec2(sd,sd*1.7-t*.55)).r*.62+texture2D(nz,p*.6+vec2(sd*3.1,-t*1.1)).g*.38; float e=clamp(((1.-r)*1.35+(n-.5)*2.1-u*1.05+.05)*1.7,0.,2.4)*al; if(k>6.5){ o=heat(mix(c*c,c,smoothstep(.1,.8,e)),e*.95); cov=top(o)*.6; } else { o=heat(mix(c*vec3(.75,.42,.3),c,smoothstep(.15,1.,e)),e*1.05); cov=min(1.,e)*.86; } } // labareda que se desfaz
          else { float n=texture2D(nz,p*.32+vec2(sd-t*.7,t*.4)).b; float e=smoothstep(1.,.25,r)*(.55+n*.9)+exp(-r*r*9.)*1.6; e=(e-.12*r)*al; o=heat(c,e); cov=min(1.,e)*.9; } // esfera de energia
          gl_FragColor=vec4(o,cov)*fade; }` }));
    this.m.frustumCulled = false; this.m.renderOrder = order; scene.add(this.m);
  }
  add(o) { if (this.l.length >= this.n) this.l.shift(); this.l.push({ p: V(...o.p), v: V(...(o.v || [0, 0, 0])), g: o.g ?? 0, dr: o.dr ?? 1.2, life: o.life ?? .8, t: -(o.delay || 0), s0: o.s ?? .3, s1: o.s1 ?? (o.s ?? .3) * .3, c: shade(o.c || '#fff'), c1: o.c1 ? shade(o.c1) : null, a: o.a ?? 1, cell: o.cell ?? 0, rot: o.rot ?? R(PI), spin: o.spin ?? 0, fadeIn: o.fadeIn ?? .08, sd: Math.random() }); }
  update(dt) {
    const g = this.g.attributes, P = g.ip.array, Co = g.ic.array, Ve = g.iv.array, A = g.ia.array, B = g.ib.array, l = this.l; let w = 0, j = 0;
    for (const q of l) { q.t += dt; if (q.t >= q.life) continue; l[w++] = q; if (q.t < 0) continue; q.v.y -= q.g * dt; q.v.multiplyScalar(Math.exp(-q.dr * dt)); q.p.addScaledVector(q.v, dt); q.rot += q.spin * dt;
      const u = q.t / q.life, k = q.c1 ? u : 0, a = q.c, b = q.c1 || a, i = j * 3; P[i] = q.p.x; P[i + 1] = q.p.y; P[i + 2] = q.p.z; Co[i] = a.r + (b.r - a.r) * k; Co[i + 1] = a.g + (b.g - a.g) * k; Co[i + 2] = a.b + (b.b - a.b) * k; Ve[i] = q.v.x; Ve[i + 1] = q.v.y; Ve[i + 2] = q.v.z;
      A[j * 4] = q.s0 + (q.s1 - q.s0) * u; A[j * 4 + 1] = q.a * Math.min(1, q.t / q.fadeIn) * (q.cell === 5 ? 1 - u ** 4 : 1 - u * u); A[j * 4 + 2] = q.cell; A[j * 4 + 3] = q.rot; B[j * 2] = q.sd; B[j * 2 + 1] = u; j++; }
    l.length = w; this.g.instanceCount = j; this.m.visible = j > 0; if (j) for (const k of ['ip', 'ic', 'iv', 'ia', 'ib']) { const at = g[k]; at.clearUpdateRanges(); at.addUpdateRange(0, j * at.itemSize); at.needsUpdate = true; }
  }
}

/* ---------- formas de luz: faixa do golpe, onda no chão, coluna, raio, círculo mágico ---------- */
const glowMat = (frag, U, soft) => new THREE.ShaderMaterial({ ...BLEND, depthTest: false, side: THREE.DoubleSide, uniforms: { ...U, c: { value: col('#fff') }, a: { value: 1 }, p: { value: 0 }, sd: { value: Math.random() }, w: { value: 1 } }, vertexShader: 'varying vec2 vUv; varying float vz; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vz=-mv.z; gl_Position=projectionMatrix*mv; }', fragmentShader: GLSL + `varying vec2 vUv; varying float vz; uniform vec3 c; uniform float a, p, sd, w; float N(vec2 q){ return texture2D(nz,q).r; }
  void paint(float e, float cov){ ${soft ? 'e*=smoothstep(-.02,.1,behind(vz));' : ''} vec3 o=heat(c,e); gl_FragColor=vec4(o,min(1.,top(o)*cov)); }\n` + frag });
// faixa em arco: u ao longo do arco, v de dentro para fora; p = onde está a ponta do golpe
function arcGeo(r0, r1, a0, a1, n = 56) { const pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) { const u = i / n, a = a0 + (a1 - a0) * u; for (const [v, r] of [[0, r0], [1, r1]]) { pos.push(C(a) * r, S(a) * r, 0); uv.push(u, v); } if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
// corte: lua fina nas pontas, fio branco por fora e riscos de ar por dentro, que se desfazem
const ARC = `void main(){ float d=p-vUv.x; if(d<0.) discard; float wd=pow(max(0.,sin(vUv.x*3.1416)),.55)*smoothstep(0.,.2,d)*(.5+.5*smoothstep(1.3,.2,d)); float v=(vUv.y-(1.-wd))/max(wd,.001); if(v<0.) discard;
  float s=N(vec2(vUv.x*.5-p*.35+sd,vUv.y*1.7+sd))*.6+texture2D(nz,vec2(vUv.x*.22+sd,vUv.y*4.3)).g*.6; float fio=smoothstep(.8,.95,v)*smoothstep(1.,.975,v); float body=pow(v,1.25)*(.35+s*1.35); float tail=exp(-d*1.1);
  float e=(body*1.45+fio*1.8)*tail*smoothstep((1.-a)*1.15-.25,(1.-a)*1.15+.12,s*.75+v*.25); paint(e*1.25,.92); }`;
const RING = `void main(){ vec2 q=vUv*2.-1.; float r=length(q); if(r>1.) discard; float g=atan(q.y,q.x)/6.2832; float n=N(vec2(g*3.,r*.6-p*.5+sd)); float ed=.965-n*.05; float line=smoothstep(ed-.035*w-.01,ed-.006,r)*smoothstep(ed+.014,ed,r); float wake=smoothstep(ed-.42*w,ed,r)*step(r,ed)*(n*1.25-.1); paint((line*1.5+max(0.,wake)*.8)*a,.85); }`;
const DISC = `void main(){ vec2 q=vUv*2.-1.; float r=length(q); if(r>1.) discard; float g=atan(q.y,q.x)/6.2832; float s=texture2D(nz,vec2(g*4.+sd,sd)).g; float ray=pow(max(0.,1.-r/(.3+s*.85)),1.5)*(.5+s); paint((exp(-r*r*9.)*1.5+ray*1.5+exp(-r*r*3.2)*.35*(1.-r))*a,.9); }`;
const BEAM = `void main(){ float y=vUv.y, x=abs(vUv.x*2.-1.); float fl=N(vec2(vUv.x*.5+sd,y*.55+t*1.5))*.6+texture2D(nz,vec2(vUv.x*1.3+sd,y*.4+t*2.3)).g*.55; float foot=1.+exp(-y*16.)*.9; x/=mix(.62,1.,exp(-y*9.))*foot*.9; float body=exp(-x*x*3.4)*(.3+fl*.75), core=exp(-x*x*38.)*(.75+fl*.5), side=smoothstep(.1,0.,abs(x-.74))*fl*.8; float m=smoothstep(1.,.72,y)*smoothstep(0.,.012,y)*smoothstep(1.,.86,abs(vUv.x*2.-1.)); paint((body*.95+core*1.1+side)*m*a,.8); }`;
const BOLT = `float off(float y, float s){ return (texture2D(nz,vec2(s,y*.32)).r-.5)*.75+(texture2D(nz,vec2(s+.37,y*1.1)).g-.5)*.3+(texture2D(nz,vec2(s+.71,y*3.1)).r-.5)*.09; }
  void main(){ float y=vUv.y, x=vUv.x*2.-1., s=sd+floor(t*17.)*.137, ends=smoothstep(0.,.1,1.-y)*smoothstep(0.,.06,y); float o=off(y,s)*ends; float d=abs(x-o); float e=.03*w/(d+.006)+.045*w/(d+.1);
  for(int i=0;i<2;i++){ float f=float(i), y0=.72-f*.27, k=(y0-y)/.34; if(k>0.&&k<1.){ float b=off(y0,s)*ends+(f<.5?.5:-.62)*k+(off(y*1.7,s+.21+f)*.6)*k; float db=abs(x-b); e+=(.015*w/(db+.006)+.02*w/(db+.1))*(1.-k); } } paint(min(3.,e)*smoothstep(1.,.75,abs(x))*a,.9); }`;
const RUNE = `float ln(float d, float h){ float q=fwidth(d)*1.2+.002; return smoothstep(h+q,h,abs(d)); }
  void main(){ vec2 q=vUv*2.-1.; float r=length(q), g=atan(q.y,q.x); if(r>1.) discard; float e=ln(r-.94,.012)+ln(r-.76,.008)*.9+ln(r-.34,.007)*.7; float k=fract((g+p*1.4)/6.2832*18.); float cel=step(.79,r)*step(r,.91); float gl=texture2D(nz,vec2(floor((g+p*1.4)/6.2832*18.)*.137+k*.22,r*1.6)).g; e+=cel*smoothstep(.52,.6,gl)*step(.18,k)*step(k,.82)*.9;
  for(int i=0;i<2;i++){ float h=g*1.-p*2.+float(i)*1.0472; float t3=r*cos(mod(h,2.0944)-1.0472); e+=ln(t3-.38,.007)*step(r,.76)*.8; } e+=smoothstep(1.,.2,r)*.16+exp(-pow((r-.85)*7.,2.))*.22; paint(e*a,.85); }`;

export class FX {
  constructor(scene, low = 0) { this.scene = scene; this.nz = noiseTex(); this.U = { nz: { value: this.nz }, t: { value: 0 }, tD: DEPTH.map, sD: DEPTH.s }; const k = [1, .6, .4][low]; this.dark = new Cloud(scene, this.U, 5, 420 * k | 0); this.add = new Cloud(scene, this.U, 6, 1100 * k | 0); this.shapes = []; this.timers = []; this.lamp = { p: V(), c: new THREE.Color(), k: 0 }; }
  get busy() { return this.shapes.length + this.timers.length + this.add.l.length + this.dark.l.length; }
  // prepara os programas de todos os efeitos logo depois de abrir: o primeiro golpe da partida não engasga
  prime(r, scene, cam) { if (this.keep) return; const g = this.keep = new THREE.Group(), q = new THREE.PlaneGeometry(1, 1), arc = q.clone().deleteAttribute('normal'); /* o arco não tem normais, e isso muda o programa */ for (const [f, soft] of [[ARC], [RING, 1], [RING], [DISC], [BEAM], [BOLT], [RUNE, 1]]) g.add(new THREE.Mesh(f === ARC ? arc : q, glowMat(f, this.U, !!soft))); r.compile(g, cam, scene); r.compile(scene, cam); }
  later(t, fn) { this.timers.push({ t, fn }); }
  clear() { for (const s of this.shapes) s.m && this.drop(s); this.shapes = []; this.timers = []; this.add.l = []; this.dark.l = []; }
  dispose() { for (const s of this.shapes) s.m && this.drop(s); for (const c of [this.add, this.dark]) { c.m.removeFromParent(); c.g.dispose(); c.m.material.dispose(); } this.nz.dispose(); }
  drop(s) { if (!s.m) return; s.m.removeFromParent(); s.m.geometry.dispose(); s.m.material.dispose(); }
  // uma forma vive 'life' segundos; fn(u, m) anima de 0 a 1
  shape(geo, frag, o, fn, lit = 0, soft = false) { const m = new THREE.Mesh(geo, glowMat(frag, this.U, soft)); m.material.uniforms.c.value.copy(shade(o.c || '#fff')); if (o.w1) m.material.uniforms.w.value = o.w1; m.renderOrder = soft ? 4 : 7; m.frustumCulled = false; m.visible = false; if (o.at) m.position.copy(o.at); this.scene.add(m); const s = { m, t: -(o.delay || 0), life: o.life || .5, fn, lit: o.lit ?? lit, lc: col(o.c || '#fff'), ly: o.ly || 0 }; this.shapes.push(s); return s; }
  // clarão: ilumina de verdade o herói, o monstro, o piso e as paredes, sem desenhar nada
  flare(at, o) { this.shapes.push({ m: null, at: at.clone(), t: -(o.delay || 0), life: o.life || .5, lit: o.k || 1, lc: col(o.c || '#fff'), ly: 0 }); }
  puff(o) { (o.dark ? this.dark : this.add).add(o); }
  burst(at, n, o) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, b = Math.acos(R(1)), sp = (o.sp ?? 2) * (.45 + Math.random() * .75), d = o.dir ? o.dir.clone().multiplyScalar(sp).add(V(R(o.spread ?? .8), R(o.spread ?? .8), R(o.spread ?? .8)).multiplyScalar(sp * .6)) : V(S(b) * C(a), C(b) * (o.flat ? .25 : 1) + (o.up || 0), S(b) * S(a)).multiplyScalar(sp); this.puff({ ...o, p: [at.x + R(o.r || 0), at.y + R(o.r || 0), at.z + R(o.r || 0)], v: d.toArray(), life: (o.life || .6) * (.7 + Math.random() * .5), delay: (o.delay || 0) + Math.random() * (o.stagger || 0) }); } }
  slash(at, o) { // corte em arco virado para a câmera
    const r = o.r || .9, g = arcGeo(r * .42, r, o.a0 ?? 2.3, o.a1 ?? -.6), s = this.shape(g, ARC, { ...o, at }, (u, m) => { m.material.uniforms.p.value = ease(u / .4) * 1.22; m.material.uniforms.a.value = 1 - ease((u - .3) / .7); m.scale.set(1.16 + u * .12, .6 + u * .06, 1); }, 1.1); /* achatado: lê como lâmina cruzando a tela, não como bolha */ s.m.rotation.set(o.tilt || 0, o.yaw || 0, o.roll || 0); return s;
  }
  ring(at, o) { const s = this.shape(new THREE.PlaneGeometry(2, 2), RING, { ...o, at, w1: o.thin ? .3 : 1 }, (u, m) => { const k = ease(u); m.scale.setScalar((o.r0 ?? .2) + ((o.r || 1.6) - (o.r0 ?? .2)) * k); m.material.uniforms.p.value = k; m.material.uniforms.a.value = (1 - u * u) * (o.a ?? 1); }, o.face ? 0 : .5, !o.face); if (!o.face) s.m.rotation.x = -PI / 2; return s; }
  disc(at, o) { return this.shape(new THREE.PlaneGeometry(2, 2), DISC, { ...o, at }, (u, m) => { m.scale.setScalar((o.r || 1) * (o.grow ? .4 + ease(u) * .8 : 1)); m.material.uniforms.a.value = (o.a ?? 1) * S(Math.min(1, u * (o.snap || 1.6)) * PI * .5 + (u > .35 ? (u - .35) * 2.4 : 0)) * (1 - u); }, 2.2 * Math.min(1.3, o.r || 1)); }
  beam(at, o) { const h = o.h || 4, w = o.w || .7, s = this.shape(new THREE.PlaneGeometry(1, 1), BEAM, { ...o, at }, (u, m) => { const k = u < .18 ? ease(u / .18) : 1; m.scale.set(w * 1.9 * (u < .18 ? .3 + k * .7 : 1 - (u - .18) * .45), h, 1); m.position.y = at.y + h / 2 + h * (1 - k) * .9; m.material.uniforms.a.value = (u < .18 ? .5 + k * .5 : 1 - ease((u - .5) / .5)); }, Math.min(2.4, w * 2.6)); s.ly = -h / 2 + 1; return s; }
  rune(at, o) { const s = this.shape(new THREE.PlaneGeometry(2, 2), RUNE, { ...o, at }, (u, m) => { m.scale.setScalar((o.r || 1) * (.6 + ease(u / .3) * .4)); m.rotation.z = u * (o.spin ?? 2); m.material.uniforms.p.value = u; m.material.uniforms.a.value = ease(u / .15) * (1 - ease((u - .6) / .4)); }, .7, true); s.m.rotation.x = -PI / 2; return s; }
  bolt(a, b, o) { // raio: o desenho muda 17 vezes por segundo, com dois ramos e halo
    const L = a.distanceTo(b), s = this.shape(new THREE.PlaneGeometry(1, 1), BOLT, { ...o, at: a.clone().lerp(b, .5), w1: (o.w || .07) / .07 }, (u, m) => { m.material.uniforms.a.value = u < .55 ? (S(u * 74) > -.55 ? 1 : .3) : (1 - (u - .55) / .45) ** 1.5; }, 3); s.m.scale.set(L * .42, L, 1); s.m.rotation.z = -Math.atan2(a.x - b.x, a.y - b.y); s.ly = b.y - (a.y + b.y) / 2 + .8; return s;
  }
  // um projétil que voa de a até b em 'time' segundos deixando rastro; chama onHit na chegada
  shoot(a, b, o) { const s = { t: -(o.delay || 0), life: o.time || .35, fly: true, a: a.clone(), b: b.clone(), o, fn: null, m: null, lc: col(o.c || '#fff'), arc: o.arc ?? .35 }; this.shapes.push(s); return s; }
  update(dt) {
    this.U.t.value = (this.U.t.value + dt) % 512; const L = this.lamp, w = this.lv ||= V(), tint = (p, c, k) => { if (k <= .001) return; const f = k / (L.k + k); L.p.lerp(p, f); L.c.lerp(c, f); L.k += k; }; L.k = 0;
    for (let i = this.shapes.length - 1; i >= 0; i--) { const s = this.shapes[i]; s.t += dt; if (s.t < 0) continue; const u = Math.min(1, s.t / s.life);
      if (s.fly) { const o = s.o, at = u => { const p = s.a.clone().lerp(s.b, u); p.y += S(u * PI) * s.arc; return p; }, p = at(u), k = o.size || .5, n = Math.min(8, Math.max(1, Math.round((o.trail ?? 2) * dt * 60))); tint(p, s.lc, k * 3.4 * Math.min(1, u * 8));
        this.add.add({ p: p.toArray(), life: .034, s: k * 2.1, s1: k * 2.1, c: o.c, a: .8, fadeIn: .001 }); this.add.add({ p: p.toArray(), life: .034, s: k * 1.1, s1: k * 1.1, c: o.hot || o.c, fadeIn: .001, cell: k > .15 ? P.orb : P.glow, rot: s.t * 9 });
        for (let j = 0; j < n; j++) { const q = at(Math.max(0, u - dt / s.life * j / n)); (o.smoke ? this.dark : this.add).add({ p: [q.x + R(.05), q.y + R(.05), q.z + R(.05)], v: [R(.3), R(.3) + (o.rise || 0), R(.3)], life: (o.tl || .35) * (.7 + Math.random() * .5), s: k * (o.smoke ? 1.2 : 1), s1: k * (o.cell === P.flame ? 1.25 : o.cell === P.magic ? .8 : .25), c: o.tc || o.c, c1: o.tc1, cell: o.cell ?? 0, a: o.smoke ? .55 : .8 }); }
        if (u >= 1) { this.shapes.splice(i, 1); o.hit?.(p); } continue; }
      if (s.lit) { w.copy(s.m ? s.m.position : s.at); w.y += s.ly; tint(w, s.lc, s.lit * Math.min(1, .3 + u * 9) * (1 - u) ** 1.4); }
      if (s.m) { s.m.visible = true; s.fn(u, s.m); } if (u >= 1) { this.drop(s); this.shapes.splice(i, 1); } }
    for (let i = this.timers.length - 1; i >= 0; i--) { const q = this.timers[i]; if ((q.t -= dt) <= 0) { this.timers.splice(i, 1); q.fn(); } }
    this.dark.update(dt); this.add.update(dt);
  }
}

/* ---------- golpe de cada classe: grau 1 a 7 da arma deixa tudo maior e mais elaborado ---------- */
export const CLASS_C = {
  none: ['#f2d6a2', '#a87a44'], warrior: ['#dfe9ff', '#ffd25e', '#ff7a2a'], wizard: ['#9d6bff', '#5fd2ff'], cleric: ['#ffe39a', '#fff6d6'], thief: ['#ff2d4e', '#2a0d18'], bard: ['#ff7ad0', '#ffd24a', '#5ff0c8'],
};
// devolve em quantos segundos o golpe acerta; 'hit(p)' recebe o ponto de impacto (quem chama aplica o tremor e a reação do monstro)
export function classAttack(fx, k, t, from, to, o = {}) {
  const T = Math.max(1, Math.min(7, t || 1)), big = 1 + (T - 1) * .12, dir = to.clone().sub(from).setY(0).normalize(), hy = o.high ?? .9, mid = to.clone().add(V(-.15, hy * .8, .55)), sr = Math.max(.55, Math.min(1.05, hy * .75)) * (1 + (T - 1) * .05), side = o.small, hand = o.hand || from.clone().add(V(dir.x * .35, 1.2, .25));
  const [c0, c1, c2] = CLASS_C[k] || CLASS_C.none, sp = big * (side ? .7 : 1);
  if (k === 'warrior') {
    const c = T >= 6 ? c2 : T >= 3 ? c1 : c0, at = .2;
    fx.slash(mid.clone().add(V(0, .05, 0)), { c, r: sr, life: .42, delay: at, roll: -.15, a0: 2.5, a1: -.7 });
    if (T >= 5 && !side) fx.slash(mid.clone().add(V(0, .08, .02)), { c, r: sr * .95, life: .42, delay: at + .12, roll: PI * .55, a0: 2.5, a1: -.7 });
    return { at: at + .14, hit: p => { fx.burst(p, 16 + T * 5, { c: '#fff2d8', c1: c, s: .2 * sp, s1: .05, sp: 3.8 * sp, life: .5, g: 6, cell: P.star }); fx.disc(p, { c, r: .85 * sp, life: .34 }); if (T >= 4) fx.ring(V(p.x, .03, p.z), { c, r: 1.5 * sp, life: .55 }); if (T >= 6) { fx.burst(V(p.x, .1, p.z), 20, { c: '#ffb347', c1: '#ff3c00', s: .36, s1: .7, sp: 1.5, up: .9, flat: true, r: .25, life: .7, g: -.8, cell: P.flame }); } if (T >= 7 && !side) { fx.bolt(V(p.x - .3, 5, p.z), V(p.x, .1, p.z), { c: '#ffd05a', life: .55, w: .1 }); fx.disc(V(p.x, .2, p.z + .3), { c: '#ffd98a', r: 1.3, life: .5 }); fx.burst(V(p.x, .1, p.z), 9, { c: '#5a4a44', s: .5, s1: 1, sp: 1.3, flat: true, up: .3, life: 1, dark: true, cell: P.puff, a: .5 }); } } };
  }
  if (k === 'wizard') {
    const n = side ? 1 : T >= 5 ? 3 : T >= 3 ? 2 : 1, arr = .3 + .05 * n;
    if (T >= 4 && !side) fx.rune(V(from.x, .03, from.z), { c: c0, r: .95 * big, life: 1.1, spin: 2.4 });
    for (let i = 0; i < n; i++) fx.shoot(hand.clone().add(V(0, i * .12 - .1, 0)), mid.clone().add(V(R(.12), i * .18 - .15, 0)), { c: i % 2 && T >= 5 ? c1 : c0, size: .32 * sp, time: arr, delay: .18 + i * .08, arc: .25 + i * .2, trail: 4, tc: c0, tc1: c1, tl: .34, cell: P.magic, hit: p => { fx.burst(p, 9 + T * 2, { c: '#efe4ff', c1: c0, s: .16 * sp, s1: .04, sp: 2.8, life: .5, g: 1.5, cell: P.star }); fx.burst(p, 7, { c: i % 2 && T >= 5 ? c1 : c0, c1: '#5a2ae0', s: .3 * sp, s1: .75 * sp, sp: .9, life: .5, cell: P.magic }); fx.disc(p, { c: c0, r: .75 * sp, life: .35 }); } });
    const hitAt = .18 + arr + (n - 1) * .08; if (T >= 7 && !side) { const q0 = mid.clone().add(V(.15, -.05, .3)); fx.shoot(V(q0.x + 1.1, 5.2, q0.z + .2), q0, { delay: hitAt - .3, c: '#ff8a3a', hot: '#ffb85a', size: .72, time: .34, arc: 0, trail: 6, tc: '#ff8a2a', tc1: '#c22a06', tl: .5, cell: P.flame, hit: q => { fx.disc(q, { c: '#ff9a3a', r: 1.3, life: .45 }); fx.burst(q, 26, { c: '#ffb24a', c1: '#d92c04', s: .5, s1: 1, sp: 2, life: .7, g: -.6, cell: P.flame }); fx.burst(q, 18, { c: '#ffe2a0', c1: '#ff5a10', s: .16, s1: .04, sp: 4, life: .8, g: 6, cell: P.star }); fx.burst(q, 10, { c: '#3a2a2a', s: .5, s1: .9, sp: 1, up: .8, life: 1.1, dark: true, cell: P.puff, a: .55 }); fx.ring(V(q.x, .03, q.z), { c: '#ff9a3a', r: 2, life: .6 }); } }); }
    return { at: hitAt, hit: p => { if (T >= 6) fx.ring(V(p.x, .03, p.z), { c: c1, r: 1.6, life: .6 }); } };
  }
  if (k === 'cleric') {
    if (!side) { fx.ring(V(from.x, .03, from.z), { c: c0, r0: .9, r: .3, life: .5 }); fx.burst(from.clone().add(V(0, .2, 0)), 10 + T * 2, { c: c1, c1: c0, s: .14, s1: .03, sp: .4, up: 2.6, r: .45, life: 1, g: -.6, cell: P.star, stagger: .3 }); }
    const at = .45, w = (.55 + T * .08) * sp;
    fx.beam(V(to.x, 0, to.z + .1), { c: c0, w, h: 6, life: .8, delay: at - .1 });
    if (T >= 3 && !side) fx.rune(V(to.x, .03, to.z), { c: c0, r: .7 + T * .1, life: 1, delay: at - .1, spin: 1.2 });
    return { at, hit: p => { const g = V(p.x, .03, p.z); fx.ring(g, { c: c0, r: 1.2 + T * .12, life: .6 }); fx.burst(V(p.x, .3, p.z), 10 + T * 3, { c: '#fff4d0', c1: c0, s: .15, s1: .04, sp: 1.8, up: 1.6, life: .8, g: .5, cell: P.star }); if (T >= 5 && !side) fx.ring(g, { c: c1, r: 2.2, life: .8, delay: .12 }); if (T >= 7 && !side) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; fx.beam(V(p.x + C(a) * 1.1, 0, p.z + S(a) * .5), { c: c0, w: .2, h: 3.6, life: .6, delay: .05 * i, lit: 0 }); } } } };
  }
  if (k === 'thief') {
    if (!side) fx.burst(from.clone().add(V(0, .6, 0)), 8, { c: '#1a1016', s: .55, s1: .9, sp: .7, life: .7, dark: true, cell: P.puff, a: .7 });
    const cuts = side ? 1 : T >= 5 ? 4 : T >= 3 ? 3 : 2, at = .16;
    for (let i = 0; i < cuts; i++) fx.slash(mid.clone().add(V(R(.12), R(.15), 0)), { c: c0, r: sr * .72, life: .26, delay: at + i * .08, roll: i % 2 ? PI * .62 : -.3 + R(.3), a0: 2.4, a1: -.5 });
    if (T >= 3 && !side) for (let i = 0; i < (T >= 6 ? 3 : 2); i++) fx.shoot(hand.clone().add(V(0, i * .1, 0)), mid.clone().add(V(0, i * .15 - .1, 0)), { c: '#ffd0d8', core: '#fff', size: .14, time: .22, delay: .04 + i * .05, arc: .05, trail: 2, tc: c0, tl: .15 });
    return { at: at + (cuts - 1) * .08 + .06, hit: p => { fx.burst(p, 10 + T * 2, { c: '#ff8a9a', c1: '#c00020', s: .17, s1: .04, sp: 3.4, life: .45, g: 4, cell: P.star }); if (T >= 5) fx.burst(p, 10, { c: '#120a10', s: .6, s1: 1.1, sp: 1, life: .8, dark: true, cell: P.puff, a: .65 }); if (T >= 7 && !side) { fx.slash(p.clone().add(V(0, .1, .2)), { c: '#ff1a3d', r: 1.1, life: .5, roll: -.8, a0: 2.6, a1: -.8 }); fx.slash(p.clone().add(V(0, .1, .22)), { c: '#ff1a3d', r: 1.1, life: .5, roll: .75, a0: 2.6, a1: -.8, delay: .06 }); } } };
  }
  if (k === 'bard') {
    const n = side ? 4 : 5 + T * 2, cs = [c0, c1, c2];
    for (let i = 0; i < n; i++) { const a = hand.clone().add(V(-dir.x * .15, -.2 + R(.2), .1)); fx.puff({ p: a.toArray(), v: mid.clone().sub(a).multiplyScalar(1.9 + Math.random() * .6).add(V(0, R(.6) + .4, R(.3))).toArray(), dr: .3, g: .6, life: .65, s: .34 * sp, s1: .26 * sp, c: cs[i % (T >= 4 ? 3 : 1)], cell: P.note, rot: R(.4), delay: .05 + i * .035, a: 1 }); }
    if (!side) for (let i = 0; i < Math.min(3, 1 + (T >> 1)); i++) fx.ring(hand.clone().add(V(0, -.1, .1)), { c: cs[i % 3], r0: .15, r: .6 + i * .22, life: .6, delay: .1 + i * .12, face: true, thin: true, a: .8 });
    return { at: .45, hit: p => { fx.burst(p, 8 + T * 2, { c: '#fff0c0', c1: c0, s: .16, s1: .04, sp: 2.4, life: .55, g: 1, cell: P.star }); fx.disc(p, { c: c0, r: .5 * sp, life: .35 }); if (T >= 5) fx.ring(V(p.x, .03, p.z), { c: c2, r: 1.8, life: .6 }); if (T >= 7 && !side) for (let i = 0; i < 12; i++) fx.puff({ p: [p.x + R(.6), p.y + R(.4), p.z], v: [R(1), 2.4 + Math.random(), R(.4)], g: 1.5, life: 1, s: .34, s1: .2, c: cs[i % 3], cell: P.note, delay: i * .03 }); } };
  }
  // sem classe: pontapé ou machadada com poeira e lascas de madeira
  return { at: .32, hit: p => { fx.burst(p, 10 + T, { c: '#fff6e0', c1: c0, s: .16, s1: .04, sp: 3, life: .35, g: 4, cell: P.star }); fx.disc(p, { c: c0, r: .5, life: .25 }); fx.burst(V(p.x, .1, p.z), 6, { c: '#b89a74', s: .4, s1: .8, sp: .8, up: .4, life: .7, dark: true, cell: P.puff, a: .5 }); if (o.armed) fx.burst(p, 8, { c: '#a8743c', s: .12, s1: .08, sp: 2.5, life: .7, g: 7, dark: true, cell: P.chip, spin: 8, dr: .5 }); if (T >= 5) fx.ring(V(p.x, .03, p.z), { c: c0, r: 1.3, life: .5 }); } };
}

/* ---------- ataque de cada monstro (quando o herói perde) ---------- */
export const MON_C = { slime: '#7cff5a', shroom: '#d58bff', goblin: '#ffd04a', ogre: '#c89a5a', yeti: '#9fe6ff', rex: '#ffb35a', demon: '#ff4a1a', dragon: '#ff7a1a', undead: '#9dffb0', critter: '#ffcf8a', bird: '#ffe07a', bug: '#c8ff6a', plant: '#8aff6a', floater: '#cfe0ff', squid: '#7affe0', golem: '#d8c8b0', folk: '#ffd04a' };
// as famílias novas golpeiam do jeito de uma antiga, com a própria cor
const LIKE = { undead: 'shroom', plant: 'shroom', critter: 'goblin', bird: 'goblin', bug: 'goblin', folk: 'goblin', floater: 'yeti', squid: 'slime', golem: 'ogre' };
export function monsterAttack(fx, kind, from, to, tall) {
  const c = MON_C[kind] || '#fff'; kind = LIKE[kind] || kind; const mouth = from.clone().add(V(-.3 * tall / 2, tall * ({ dragon: .8, rex: .74, yeti: .74, shroom: .62 }[kind] || .6), .3)), dir = to.clone().sub(mouth).normalize(), hitP = to.clone().add(V(0, .9, .2));
  const splash = (p, cc, cell = P.glow, n = 16) => fx.burst(p, n, { c: cc, s: .16, s1: .04, sp: 2.4, life: .55, g: 5, cell });
  if (kind === 'slime') { for (let i = 0; i < 6; i++) fx.shoot(from.clone().add(V(-.2, tall * .5, .2)), hitP.clone().add(V(R(.2), R(.2), 0)), { c, core: '#d9ffc8', size: .2, time: .3, delay: .2 + i * .03, arc: .5, trail: 1, tc: c }); return { at: .52, hit: p => { splash(p, c); fx.burst(V(p.x, .05, p.z), 8, { c: '#6ad94a', s: .3, s1: .45, sp: .5, flat: true, life: 1, dark: true, cell: P.puff, a: .75 }); } }; }
  if (kind === 'shroom') { for (let i = 0; i < 22; i++) fx.puff({ p: [mouth.x + R(.3), mouth.y + .3 + R(.2), mouth.z], v: dir.clone().multiplyScalar(3.6 + Math.random()).add(V(R(.4), R(.4) + .2, R(.3))).toArray(), dr: 1.2, life: 1, s: .45, s1: 1, c, c1: '#ffe27a', cell: P.puff, a: .85, delay: .12 + i * .012 }); return { at: .48, hit: p => splash(p, '#ffe27a', P.star, 12) }; }
  if (kind === 'goblin') { fx.slash(to.clone().add(V(.2, 1, .45)), { c: '#ffe7b0', r: .75, life: .3, delay: .26, roll: .3, a0: 2.4, a1: -.4 }); return { at: .34, hit: p => { splash(p, c, P.star, 14); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; fx.puff({ p: [p.x + C(a) * .3, p.y + .5, p.z + S(a) * .15], v: [-S(a) * .8, 0, C(a) * .4], dr: 0, life: 1.1, s: .3, s1: .24, c: '#ffe066', cell: P.star, spin: 4 }); } } }; }
  if (kind === 'ogre') return { at: .38, hit: () => { const g = V(to.x + .25, .04, to.z + .1); fx.ring(g, { c: '#ffd9a0', r: 2.2, life: .6 }); fx.burst(g, 14, { c: '#7a5a3a', s: .14, s1: .1, sp: 3, up: 1.8, flat: true, life: .9, g: 9, dark: true, cell: P.chip, spin: 6 }); fx.burst(g, 10, { c: '#9a8064', s: .5, s1: 1, sp: 1.2, flat: true, up: .3, life: 1, dark: true, cell: P.puff, a: .5 }); } };
  if (kind === 'yeti') { for (let i = 0; i < 26; i++) fx.puff({ p: mouth.toArray(), v: dir.clone().multiplyScalar(3 + Math.random() * 1.5).add(V(R(.5), R(.5), R(.3))).toArray(), dr: .8, life: .6, s: .35, s1: .8, c: '#f4ffff', c1: c, cell: i % 3 ? P.glow : P.chip, a: 1, delay: .14 + i * .008, spin: 3 }); return { at: .42, hit: p => { fx.burst(p, 12, { c: '#ffffff', c1: c, s: .14, s1: .05, sp: 2, life: .8, g: 3, cell: P.chip, spin: 5 }); fx.disc(p, { c, r: .9, life: .5 }); } }; }
  if (kind === 'rex') { for (let i = 0; i < 3; i++) fx.ring(mouth.clone().lerp(to.clone().setY(mouth.y), .15 + i * .18), { c: '#ffe2bc', r0: .15, r: .6 + i * .24, life: .5, delay: .12 + i * .1, face: true, thin: true, a: .75 }); return { at: .38, hit: p => { splash(p, '#ffffff', P.star, 12); fx.slash(p.clone().add(V(0, 0, .3)), { c: '#fff4e0', r: .6, life: .25, roll: PI * .5, a0: 2.6, a1: .4 }); } }; }
  if (kind === 'demon') { fx.shoot(from.clone().add(V(-.3, tall * .55, .2)), hitP, { c, hot: '#ffa03a', size: .55, time: .34, delay: .18, arc: .25, trail: 5, tc: '#ff7a1a', tc1: '#a81a02', tl: .45, rise: .6, cell: P.flame, hit: p => { fx.disc(p, { c: '#ff7a2a', r: 1, life: .4 }); fx.burst(p, 20, { c: '#ffb04a', c1: '#d02404', s: .42, s1: .85, sp: 1.8, life: .6, g: -.7, cell: P.flame }); fx.burst(p, 12, { c: '#ffdc90', c1: '#ff4a10', s: .15, s1: .04, sp: 3.6, life: .6, g: 5, cell: P.star }); fx.burst(p, 6, { c: '#2a1410', s: .5, s1: .9, sp: .7, up: 1, life: 1, dark: true, cell: P.puff, a: .55 }); } }); return { at: .5, hit: () => {} }; }
  if (kind === 'dragon') { for (let i = 0; i < 110; i++) fx.puff({ p: mouth.toArray(), v: dir.clone().multiplyScalar(4.2 + Math.random() * 1.8).add(V(R(.6), R(.45), R(.35))).toArray(), dr: 1.1, g: -.8, life: .45 + Math.random() * .3, s: .26, s1: 1.05, c: '#ffb545', c1: '#e02e02', cell: P.flame, delay: .16 + i * .0062 }); for (let i = 0; i < 16; i++) fx.puff({ p: mouth.toArray(), v: dir.clone().multiplyScalar(5 + Math.random() * 2).add(V(R(1), R(1), R(.4))).toArray(), g: 3, life: .7, s: .14, s1: .04, c: '#ffe0a0', c1: '#ff5a10', cell: P.star, delay: .2 + i * .035 }); fx.flare(mouth.clone().lerp(to, .55).add(V(0, .1, .5)), { c: '#ff7a22', k: 3.4, life: 1.05, delay: .2 }); return { at: .5, hit: p => { fx.burst(p, 8, { c: '#3a2620', s: .5, s1: 1, sp: .8, up: 1, life: 1.1, dark: true, cell: P.puff, a: .55 }); } }; }
  return { at: .36, hit: p => splash(p, c) };
}
// o monstro morre do seu jeito
export function monsterDeath(fx, kind, at, tall) {
  const c = MON_C[kind] || '#fff'; kind = LIKE[kind] || kind; const mid = at.clone().add(V(0, tall * .45, .1));
  if (kind === 'slime') { fx.burst(mid, 22, { c: '#7cff5a', c1: '#2a9a2a', s: .2, s1: .1, sp: 3, up: 1, life: .9, g: 8, dark: true, cell: P.glow, a: .9 }); return; }
  if (kind === 'shroom') { fx.burst(mid, 20, { c: '#d58bff', c1: '#ffe27a', s: .35, s1: .9, sp: 1.2, up: .8, life: 1.2, cell: P.puff, a: .5 }); return; }
  if (kind === 'yeti') fx.burst(mid, 18, { c: '#eaffff', s: .16, s1: .06, sp: 2.4, up: 1, life: 1, g: 5, cell: P.chip, spin: 5 });
  if (kind === 'demon' || kind === 'dragon') { fx.burst(mid, 26, { c: '#ffb04a', c1: '#d02404', s: .45, s1: .9, sp: 1.6, up: 1, life: 1, g: -.6, cell: P.flame }); fx.burst(mid, 16, { c: '#ffdc90', c1: '#ff4a10', s: .15, s1: .04, sp: 3.4, up: 1, life: 1, g: 4, cell: P.star }); }
  fx.burst(V(at.x, .2, at.z), 12, { c: '#cbb8a8', s: .6, s1: 1.3, sp: 1.2, flat: true, up: .3, life: 1.1, dark: true, cell: P.puff, a: .55 }); fx.disc(mid, { c, r: tall * .5, life: .4, a: .7 });
}
// enquanto a luta dura, cada monstro solta um pouco do seu elemento (leve: no máximo umas 6 partículas por segundo)
export function monsterAmbient(fx, kind, at, tall, dt, st) {
  st.t = (st.t || 0) - dt; if (st.t > 0) return; const R0 = { slime: .5, shroom: .35, yeti: .22, demon: .16, dragon: .3 }[kind]; if (!R0) return; st.t = R0 * (.7 + Math.random() * .6);
  if (kind === 'slime') fx.puff({ p: [at.x + R(.35), at.y + tall * .3, at.z + .3], v: [0, -.2, 0], g: 3, life: .8, s: .1, s1: .06, c: '#9aff7a', cell: P.glow, a: .7 });
  if (kind === 'shroom') fx.puff({ p: [at.x + R(.5), at.y + tall * .85, at.z + R(.3)], v: [R(.15), .3, R(.1)], dr: .5, life: 2.2, s: .08, s1: .14, c: '#f0c8ff', cell: P.glow, a: .8 });
  if (kind === 'yeti') fx.puff({ p: [at.x + R(1.2), at.y + tall + .4, at.z + R(.4) + .3], v: [R(.1), -.45, 0], dr: .2, life: 3, s: .07, s1: .06, c: '#ffffff', cell: P.glow, a: .8 });
  if (kind === 'demon') fx.puff({ p: [at.x + R(.5), at.y + tall * .4 + R(.3), at.z + R(.3)], v: [R(.1), .7, 0], dr: .3, life: 1.6, s: .06, s1: .02, c: '#ffb04a', c1: '#ff2a00', cell: P.glow, a: 1 });
  if (kind === 'dragon') fx.puff({ p: [at.x - .35, at.y + tall * .66, at.z + .2], v: [R(.1) - .1, .45, 0], dr: .4, life: 1.8, s: .18, s1: .5, c: '#5a4a48', cell: P.puff, a: .35, dark: true });
}
