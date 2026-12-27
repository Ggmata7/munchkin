// Sombra de contato: onde duas peças se encostam (elmo e rosto, barba e peito, pé e chão) a luz do ambiente não entra.
// Uma passada só com as formas, em metade da resolução, vira profundidade; 12 toques por ponto medem o quanto cada lugar está
// fechado; dois borrões que respeitam as quinas limpam o grão. O material lê o resultado na hora de se pintar: a imagem final
// continua indo direto para a tela, sem pós-processamento. A mesma profundidade esconde os efeitos atrás dos corpos (fx.js).
import * as THREE from 'three'; import { AO } from './atlas.js'; import { DEPTH } from './fx.js';
const FAR = 24, VERT = 'varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const TAKE = `precision highp float; varying vec2 u; uniform sampler2D D, N; uniform vec4 P; uniform vec3 px; // P: abertura da câmera (x, y), perto, longe; px: tamanho do ponto e pontos por unidade a 1 de distância
  float Z(vec2 q){ return P.z*P.w/(P.w-texture2D(D,q).x*(P.w-P.z)); } vec3 at(vec2 q){ float z=Z(q); return vec3((q*2.-1.)*P.xy*z,-z); }
  void main(){ if(texture2D(D,u).x>=1.){ gl_FragColor=vec4(1.); return; } vec3 p=at(u), n=normalize(texture2D(N,u).xyz*2.-1.); float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, R=.46, s=0., rad=R*px.z/-p.z;
    for(int i=0;i<12;i++){ float f=(float(i)+.5)/12., g=float(i)*2.39996+a; vec3 v=at(u+vec2(cos(g),sin(g))*f*rad*px.xy)-p; float d=dot(v,v), h=max(0.,R*R-d); s+=h*h*h*max(0.,(dot(v,n)-.012)/(d+.004)); }
    float k=max(.12,1.-s*5./(12.*pow(R,6.))*.3), z=-p.z/${FAR}.; gl_FragColor=vec4(k,floor(z*255.)/255.,fract(z*255.),1.); }`;
const BLUR = `precision highp float; varying vec2 u; uniform sampler2D T; uniform vec2 d; float Z(vec4 c){ return (c.g+c.b/255.)*${FAR}.; }
  void main(){ vec4 c=texture2D(T,u); if(c.g>=1.){ gl_FragColor=c; return; } float z=Z(c), s=c.r*.3, w=.3; for(int i=1;i<4;i++) for(int j=-1;j<2;j+=2){ vec4 q=texture2D(T,u+d*float(i*j)); float k=(.32-.07*float(i))*max(0.,1.-abs(Z(q)-z)*9.); s+=q.r*k; w+=k; } gl_FragColor=vec4(s/w,c.gba); }`;
export class Contact {
  constructor() {
    const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false, ...o }), near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    this.pre = rt({ ...near, depthBuffer: true, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.a = rt(near); this.b = rt(near);
    this.set = new THREE.Scene(); this.set.matrixWorldAutoUpdate = false; this.set.overrideMaterial = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending });
    const m = (f, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: u, vertexShader: VERT, fragmentShader: f });
    this.take = m(TAKE, { D: { value: this.pre.depthTexture }, N: { value: this.pre.texture }, P: { value: new THREE.Vector4() }, px: { value: new THREE.Vector3() } }); this.blur = m(BLUR, { T: { value: null }, d: { value: new THREE.Vector2() } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.take); this.quad.frustumCulled = false; this.old = new THREE.Color();
  }
  // W x H: a tela em pontos; cut: quantos pontos de baixo ficam cobertos por painel e não precisam de conta
  draw(r, things, cam, W, H, cut = 0) {
    const w = Math.ceil(W / 2), h = Math.ceil(H / 2), T = [this.pre, this.a, this.b]; if (this.w !== w || this.h !== h) { this.w = w; this.h = h; for (const t of T) t.setSize(w, h); }
    const y = Math.max(0, Math.floor(cut / 2) - 4); for (const t of T) { t.scissorTest = true; t.scissor.set(0, y, w, h - y); }
    const sh = r.shadowMap.autoUpdate, al = r.getClearAlpha(); r.getClearColor(this.old); r.shadowMap.autoUpdate = false; this.set.children = things; r.setClearColor(0x8080ff, 1);
    r.setRenderTarget(this.pre); r.clear(true, true, false); r.render(this.set, cam); this.set.children = [];
    const pm = cam.projectionMatrix.elements, u = this.take.uniforms; u.P.value.set(1 / pm[0], 1 / pm[5], cam.near, cam.far); u.px.value.set(1 / w, 1 / h, h * pm[5] / 2);
    const pass = (m, to) => { this.quad.material = m; r.setRenderTarget(to); r.render(this.quad, cam); }; pass(this.take, this.a);
    const b = this.blur.uniforms; b.T.value = this.a.texture; b.d.value.set(1 / w, 0); pass(this.blur, this.b); b.T.value = this.b.texture; b.d.value.set(0, 1 / h); pass(this.blur, this.a);
    r.setRenderTarget(null); r.setClearColor(this.old, al); r.shadowMap.autoUpdate = sh;
    AO.map.value = this.a.texture; AO.s.value.set(w / W, h / H, 1); DEPTH.map.value = this.pre.depthTexture; DEPTH.s.value.set(1 / W, 1 / H, cam.near, cam.far);
  }
  // prova única na estreia: se a placa devolver lixo (tudo preto, ou sombra em toda parte), a conta é desligada e fica a imagem de antes
  sane(r, at) { const n = 24, d = new Uint8Array(n * n * 4), x = Math.max(0, Math.min(this.w - n, Math.round(at.x * this.w - n / 2))), y = Math.max(0, Math.min(this.h - n, Math.round(at.y * this.h - n / 2))); r.readRenderTargetPixels(this.a, x, y, n, n, d); let s = 0, z = 0; for (let i = 0; i < d.length; i += 4) { s += d[i]; z += d[i + 1]; } s /= n * n * 255; z = z / (n * n * 255) * FAR; this.seen = [+s.toFixed(3), +z.toFixed(1)]; return s > .3 && s <= 1 && z > 3 && z < FAR + 1; }
  off() { AO.s.value.z = 0; DEPTH.s.value.set(0, 0, 0, 0); }
  dispose() { this.off(); for (const t of [this.pre, this.a, this.b]) t.dispose(); this.pre.depthTexture.dispose(); }
}
