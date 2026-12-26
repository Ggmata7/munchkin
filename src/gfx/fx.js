// Efeitos de combate: golpes e poderes de cada classe (mais fortes a cada grau da arma) e ataques de cada monstro.
// Tudo é luz desenhada em tempo real (partículas e faixas aditivas), sem imagem pronta: leve no iPhone e nítido em qualquer tela.
import * as THREE from 'three';
const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, R = (a = 1) => (Math.random() * 2 - 1) * a, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), col = c => new THREE.Color(c), ease = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 - (1 - u) ** 3;

/* ---------- atlas das partículas: brilho, estrela, nota musical, fumaça, lasca ---------- */
const CELLS = 5, CS = 64;
function atlas() {
  const W = CS * CELLS, d = new Uint8Array(W * CS * 4), put = (c, x, y, a) => { const i = (y * W + c * CS + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.max(d[i + 3], Math.min(255, a * 255)); };
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < CS; y++) for (let x = 0; x < CS; x++) {
    const u = (x + .5) / CS * 2 - 1, v = (y + .5) / CS * 2 - 1, r = Math.hypot(u, v);
    put(0, x, y, (1 - sm(0, 1, r)) ** 1.6); // brilho
    put(1, x, y, Math.min(1, (1 - sm(0, .35, r)) + Math.max(0, 1 - Math.abs(u) * 9) * (1 - sm(.1, 1, Math.abs(v))) + Math.max(0, 1 - Math.abs(v) * 9) * (1 - sm(.1, 1, Math.abs(u))))); // estrela de 4 pontas
    const hx = u + .22, hy = v + .45, head = 1 - sm(.9, 1.1, Math.hypot(hx / .3, hy / .22)), stem = Math.abs(u - .07) < .07 && v > -.45 && v < .62 ? 1 : 0, flag = u > .07 && u < .45 && v > .38 && v < .62 && (v - .38) > (u - .07) * .35 ? 1 : 0; put(2, x, y, Math.max(head, stem, flag)); // colcheia
    const n = .5 + .25 * S(u * 7.3 + C(v * 5.1) * 2) + .25 * S(v * 8.7 + S(u * 4.3) * 2); put(3, x, y, (1 - sm(.35, 1, r + (n - .5) * .35)) * .9); // fumaça
    put(4, x, y, Math.abs(u) < .32 - Math.abs(v) * .3 && Math.abs(v) < .9 ? 1 : 0); // lasca (gelo, pedra, madeira)
  }
  const t = new THREE.DataTexture(d, W, CS, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export const P = { glow: 0, star: 1, note: 2, puff: 3, chip: 4 };

class Cloud { // um lote de partículas simuladas na CPU; aditivo para luz, normal para fumaça e lascas
  constructor(scene, tex, add, n = 420) {
    this.n = n; this.l = []; const g = this.g = new THREE.BufferGeometry(), A = (k, s) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage));
    A('position', 3); A('color', 3); A('sz', 1); A('al', 1); A('cell', 1); A('rot', 1); g.setDrawRange(0, 0);
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false, uniforms: { map: { value: tex }, k: { value: 400 } },
      vertexShader: 'attribute float sz, al, cell, rot; attribute vec3 color; varying vec3 c; varying float a, ce, ro; uniform float k; void main(){ c=color; a=al; ce=cell; ro=rot; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=sz*k/-mv.z; gl_Position=projectionMatrix*mv; }',
      fragmentShader: `uniform sampler2D map; varying vec3 c; varying float a, ce, ro; void main(){ vec2 p=gl_PointCoord-.5; p=mat2(cos(ro),-sin(ro),sin(ro),cos(ro))*p+.5; p.y=1.-p.y; float m=texture2D(map, vec2((ce+clamp(p.x,.01,.99))/${CELLS}., p.y)).a; if(p.x<0.||p.x>1.||p.y<0.||p.y>1.) m=0.; gl_FragColor=vec4(c*${add ? 'm*a' : '1.'}, ${add ? '1.' : 'm*a'}); }` }));
    this.m.frustumCulled = false; this.m.renderOrder = add ? 6 : 5; scene.add(this.m);
  }
  add(o) { if (this.l.length >= this.n) this.l.shift(); this.l.push({ p: V(...o.p), v: V(...(o.v || [0, 0, 0])), g: o.g ?? 0, dr: o.dr ?? 1.2, life: o.life ?? .8, t: -(o.delay || 0), s0: o.s ?? .3, s1: o.s1 ?? (o.s ?? .3) * .3, c: col(o.c || '#fff'), c1: o.c1 ? col(o.c1) : null, a: o.a ?? 1, cell: o.cell ?? 0, rot: o.rot ?? R(PI), spin: o.spin ?? 0, fadeIn: o.fadeIn ?? .08 }); }
  update(dt) {
    const g = this.g, P = g.attributes.position.array, Co = g.attributes.color.array, Z = g.attributes.sz.array, Al = g.attributes.al.array, Ce = g.attributes.cell.array, Ro = g.attributes.rot.array, c = new THREE.Color(); let j = 0;
    for (let i = this.l.length - 1; i >= 0; i--) { const q = this.l[i]; q.t += dt; if (q.t >= q.life) { this.l.splice(i, 1); continue; } if (q.t < 0) continue; q.v.y -= q.g * dt; q.v.multiplyScalar(Math.exp(-q.dr * dt)); q.p.addScaledVector(q.v, dt); q.rot += q.spin * dt; }
    for (const q of this.l) { if (q.t < 0) continue; const u = q.t / q.life; P[j * 3] = q.p.x; P[j * 3 + 1] = q.p.y; P[j * 3 + 2] = q.p.z; c.copy(q.c); if (q.c1) c.lerp(q.c1, u); Co[j * 3] = c.r; Co[j * 3 + 1] = c.g; Co[j * 3 + 2] = c.b; Z[j] = q.s0 + (q.s1 - q.s0) * u; Al[j] = q.a * Math.min(1, q.t / q.fadeIn) * (1 - u * u); Ce[j] = q.cell; Ro[j] = q.rot; j++; }
    g.setDrawRange(0, j); for (const k of ['position', 'color', 'sz', 'al', 'cell', 'rot']) g.attributes[k].needsUpdate = true; this.m.visible = j > 0;
  }
}

/* ---------- formas de luz: faixa do golpe, onda no chão, coluna, raio, círculo mágico ---------- */
const glowMat = (frag, extra = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, uniforms: { c: { value: col('#fff') }, a: { value: 1 }, p: { value: 0 }, ...extra }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vUv; uniform vec3 c; uniform float a, p; ' + frag });
// faixa em arco: u ao longo do arco, v de dentro para fora; p = onde está a ponta do golpe
function arcGeo(r0, r1, a0, a1, n = 40) { const pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) { const u = i / n, a = a0 + (a1 - a0) * u; for (const [v, r] of [[0, r0], [1, r1]]) { pos.push(C(a) * r, S(a) * r, 0); uv.push(u, v); } if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
const ARC = 'void main(){ float tail=smoothstep(p-.75,p,vUv.x)*step(vUv.x,p); float edge=pow(vUv.y,1.6)*(1.-smoothstep(.92,1.,vUv.y)); float core=smoothstep(.6,.95,vUv.y)*tail; gl_FragColor=vec4((c*1.7+core*1.2)*edge*tail*a,1.); }';
const RING = 'void main(){ vec2 q=vUv*2.-1.; float r=length(q); float w=.11+.12*(1.-p); float m=smoothstep(1.-w*2.,1.-w,r)*(1.-smoothstep(1.-w*.4,1.,r)); gl_FragColor=vec4(c*m*a*1.4,1.); }';
const DISC = 'void main(){ vec2 q=vUv*2.-1.; float r=length(q); float m=(1.-smoothstep(.0,1.,r)); gl_FragColor=vec4(c*m*m*a,1.); }';
const BEAM = 'void main(){ float x=abs(vUv.x*2.-1.); float m=(1.-smoothstep(.0,1.,x)); m=m*m+smoothstep(.75,1.,1.-x)*.8; float y=smoothstep(0.,.12,vUv.y)*(1.-smoothstep(.75,1.,vUv.y)); gl_FragColor=vec4((c+smoothstep(.6,1.,1.-x))*m*y*a,1.); }';
const RUNE = 'void main(){ vec2 q=vUv*2.-1.; float r=length(q), g=atan(q.y,q.x); float ring=smoothstep(.035,0.,abs(r-.92))+smoothstep(.03,0.,abs(r-.74))*.8; float tick=step(.74,r)*step(r,.92)*smoothstep(.25,.0,abs(fract(g/6.2832*16.+p*2.)-.5)-.18); float star=smoothstep(.03,0.,abs(r*cos(mod(g+p*3.,1.2566)-.6283)-.5))*step(r,.74); gl_FragColor=vec4(c*(ring+tick*.9+star*.8)*a,1.); }';

export class FX {
  constructor(scene) { this.scene = scene; const t = atlas(); this.add = new Cloud(scene, t, true, 520); this.dark = new Cloud(scene, t, false, 260); this.shapes = []; this.timers = []; }
  later(t, fn) { this.timers.push({ t, fn }); }
  clear() { for (const s of this.shapes) s.m && this.drop(s); this.shapes = []; this.timers = []; this.add.l = []; this.dark.l = []; }
  dispose() { for (const s of this.shapes) s.m && this.drop(s); for (const c of [this.add, this.dark]) { c.m.removeFromParent(); c.g.dispose(); c.m.material.dispose(); } }
  drop(s) { s.m.removeFromParent(); s.m.geometry.dispose(); s.m.material.dispose(); }
  // uma forma vive 'life' segundos; fn(u, m) anima de 0 a 1
  shape(geo, frag, o, fn, extra) { const m = new THREE.Mesh(geo, glowMat(frag, extra)); m.material.uniforms.c.value.set(o.c || '#fff'); m.renderOrder = 7; m.frustumCulled = false; m.visible = false; if (o.at) m.position.copy(o.at); this.scene.add(m); const s = { m, t: -(o.delay || 0), life: o.life || .5, fn }; this.shapes.push(s); return s; }
  puff(o) { (o.dark ? this.dark : this.add).add(o); }
  burst(at, n, o) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, b = Math.acos(R(1)), sp = (o.sp ?? 2) * (.45 + Math.random() * .75), d = o.dir ? o.dir.clone().multiplyScalar(sp).add(V(R(o.spread ?? .8), R(o.spread ?? .8), R(o.spread ?? .8)).multiplyScalar(sp * .6)) : V(S(b) * C(a), C(b) * (o.flat ? .25 : 1) + (o.up || 0), S(b) * S(a)).multiplyScalar(sp); this.puff({ ...o, p: [at.x + R(o.r || 0), at.y + R(o.r || 0), at.z + R(o.r || 0)], v: d.toArray(), life: (o.life || .6) * (.7 + Math.random() * .5), delay: (o.delay || 0) + Math.random() * (o.stagger || 0) }); } }
  slash(at, o) { // corte em arco virado para a câmera
    const r = o.r || .9, g = arcGeo(r * .7, r, o.a0 ?? 2.3, o.a1 ?? -.6), s = this.shape(g, ARC, { ...o, at }, (u, m) => { m.material.uniforms.p.value = ease(u / .35) * 1.15; m.material.uniforms.a.value = 1 - ease((u - .45) / .55); m.scale.setScalar(1 + u * .12); }); s.m.rotation.set(o.tilt || 0, o.yaw || 0, o.roll || 0); return s;
  }
  ring(at, o) { const s = this.shape(new THREE.PlaneGeometry(2, 2), RING, { ...o, at }, (u, m) => { const k = ease(u); m.scale.setScalar((o.r0 ?? .2) + ((o.r || 1.6) - (o.r0 ?? .2)) * k); m.material.uniforms.p.value = k; m.material.uniforms.a.value = 1 - u * u; }); if (!o.face) s.m.rotation.x = -PI / 2; return s; }
  disc(at, o) { return this.shape(new THREE.PlaneGeometry(2, 2), DISC, { ...o, at }, (u, m) => { m.scale.setScalar((o.r || 1) * (o.grow ? .4 + ease(u) * .8 : 1)); m.material.uniforms.a.value = (o.a ?? 1) * S(Math.min(1, u * (o.snap || 1.6)) * PI * .5 + (u > .35 ? (u - .35) * 2.4 : 0)) * (1 - u); }); }
  beam(at, o) { const h = o.h || 4, w = o.w || .7, s = this.shape(new THREE.PlaneGeometry(1, 1), BEAM, { ...o, at }, (u, m) => { const k = u < .18 ? ease(u / .18) : 1; m.scale.set(w * (u < .18 ? .2 + k * .8 : 1 - (u - .18) * .7), h * k, 1); m.position.y = at.y + h * k / 2 * (o.down === false ? 1 : 1); m.material.uniforms.a.value = 1 - ease((u - .55) / .45); }); return s; }
  rune(at, o) { const s = this.shape(new THREE.PlaneGeometry(2, 2), RUNE, { ...o, at }, (u, m) => { m.scale.setScalar((o.r || 1) * (.6 + ease(u / .3) * .4)); m.rotation.z = u * (o.spin ?? 2); m.material.uniforms.p.value = u; m.material.uniforms.a.value = ease(u / .15) * (1 - ease((u - .6) / .4)); }); s.m.rotation.x = -PI / 2; return s; }
  bolt(a, b, o) { // raio em zigue-zague: tiras finas viradas para a câmera
    const n = 9, pts = [a.clone()]; for (let i = 1; i < n; i++) { const p = a.clone().lerp(b, i / n); p.x += R(.22); p.z += R(.08); pts.push(p); } pts.push(b.clone()); const pos = [], uv = [], idx = [], w = o.w || .07;
    pts.forEach((p, i) => { const q = pts[Math.min(i + 1, n)].clone().sub(pts[Math.max(i - 1, 0)]).normalize(), s = V(-q.y, q.x, 0).multiplyScalar(w); pos.push(...p.clone().add(s).toArray(), ...p.clone().sub(s).toArray()); uv.push(0, i / n, 1, i / n); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return this.shape(g, 'void main(){ float x=abs(vUv.x*2.-1.); float m=1.-x; gl_FragColor=vec4((c*m+smoothstep(.55,1.,m))*a*1.6,1.); }', o, (u, m) => { m.material.uniforms.a.value = (u < .5 ? (S(u * 60) > -.4 ? 1 : .25) : 1 - (u - .5) * 2); });
  }
  // um projétil que voa de a até b em 'time' segundos deixando rastro; chama onHit na chegada
  shoot(a, b, o) { const s = { t: -(o.delay || 0), life: o.time || .35, fly: true, a: a.clone(), b: b.clone(), o, fn: null, m: null, arc: o.arc ?? .35 }; this.shapes.push(s); return s; }
  update(dt) {
    for (let i = this.shapes.length - 1; i >= 0; i--) { const s = this.shapes[i]; s.t += dt; if (s.t < 0) continue; const u = Math.min(1, s.t / s.life);
      if (s.fly) { const o = s.o, p = s.a.clone().lerp(s.b, u); p.y += S(u * PI) * s.arc; const k = o.size || .5; this.add.add({ p: p.toArray(), life: .05, s: k, s1: k, c: o.core || '#fff', a: 1, fadeIn: .001 }); this.add.add({ p: p.toArray(), life: .07, s: k * 1.9, s1: k * 1.9, c: o.c, a: .9, fadeIn: .001 }); for (let j = 0; j < (o.trail ?? 2); j++) (o.smoke ? this.dark : this.add).add({ p: [p.x + R(.05), p.y + R(.05), p.z + R(.05)], v: [R(.3), R(.3) + (o.rise || 0), R(.3)], life: o.tl || .35, s: k * (o.smoke ? 1.2 : .9), s1: k * .2, c: o.tc || o.c, c1: o.tc1, cell: o.cell ?? 0, a: o.smoke ? .55 : .8 }); if (u >= 1) { this.shapes.splice(i, 1); o.hit?.(p); } continue; }
      s.m.visible = true; s.fn(u, s.m); if (u >= 1) { this.drop(s); this.shapes.splice(i, 1); } }
    for (let i = this.timers.length - 1; i >= 0; i--) { const q = this.timers[i]; if ((q.t -= dt) <= 0) { this.timers.splice(i, 1); q.fn(); } }
    this.add.update(dt); this.dark.update(dt);
  }
  scale(k) { this.add.m.material.uniforms.k.value = k; this.dark.m.material.uniforms.k.value = k; }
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
    return { at: at + .14, hit: p => { fx.burst(p, 14 + T * 3, { c: '#fff', c1: c, s: .16 * sp, s1: .02, sp: 3.4 * sp, life: .45, g: 6, cell: P.star, spin: 6 }); fx.disc(p, { c, r: .7 * sp, life: .3 }); if (T >= 4) fx.ring(V(p.x, .03, p.z), { c, r: 1.5 * sp, life: .55 }); if (T >= 6) { fx.burst(V(p.x, .05, p.z), 18, { c: '#ffb347', c1: '#ff3c00', s: .12, s1: .02, sp: 2.2, up: 1.4, flat: true, life: .9, g: 4, cell: P.glow }); } if (T >= 7 && !side) { fx.bolt(V(p.x - .3, 5, p.z), V(p.x, .1, p.z), { c: '#ffe08a', life: .45, w: .09 }); fx.disc(V(p.x, .15, p.z), { c: '#fff2c0', r: 1.4, life: .45 }); } } };
  }
  if (k === 'wizard') {
    const n = side ? 1 : T >= 5 ? 3 : T >= 3 ? 2 : 1, arr = .3 + .05 * n;
    if (T >= 4 && !side) fx.rune(V(from.x, .03, from.z), { c: c0, r: .95 * big, life: 1.1, spin: 2.4 });
    for (let i = 0; i < n; i++) fx.shoot(hand.clone().add(V(0, i * .12 - .1, 0)), mid.clone().add(V(R(.12), i * .18 - .15, 0)), { c: i % 2 && T >= 5 ? c1 : c0, size: .32 * sp, time: arr, delay: .18 + i * .08, arc: .25 + i * .2, trail: 3, tc: c0, tc1: c1, hit: p => { fx.burst(p, 10 + T * 2, { c: '#fff', c1: c0, s: .18 * sp, s1: .02, sp: 2.4, life: .5, g: 1.5, cell: P.star, spin: 4 }); fx.disc(p, { c: c0, r: .65 * sp, life: .35 }); } });
    const hitAt = .18 + arr + (n - 1) * .08; if (T >= 7 && !side) { const q0 = mid.clone().add(V(.15, -.1, -.3)); fx.shoot(V(q0.x + 1.2, 5.5, q0.z - .3), q0, { delay: hitAt - .3, c: '#ff8a3a', core: '#fff3c0', size: .7, time: .32, arc: 0, trail: 4, tc: '#ff6a1a', tc1: '#55220a', tl: .5, hit: q => { fx.burst(q, 30, { c: '#ffd27a', c1: '#ff3c00', s: .26, s1: .03, sp: 3, life: .7, g: 3, cell: P.glow }); fx.burst(q, 10, { c: '#3a2a2a', s: .5, s1: .9, sp: 1, up: .8, life: 1.1, dark: true, cell: P.puff, a: .55 }); fx.ring(V(q.x, .03, q.z), { c: '#ff9a3a', r: 2, life: .6 }); } }); }
    return { at: hitAt, hit: p => { if (T >= 6) fx.ring(V(p.x, .03, p.z), { c: c1, r: 1.6, life: .6 }); } };
  }
  if (k === 'cleric') {
    if (!side) { fx.ring(V(from.x, .03, from.z), { c: c0, r0: .9, r: .3, life: .5 }); fx.burst(from.clone().add(V(0, .2, 0)), 10 + T * 2, { c: c1, c1: c0, s: .1, s1: .02, sp: .4, up: 2.6, r: .45, life: 1, g: -.6, cell: P.glow, stagger: .3 }); }
    const at = .45, w = (.55 + T * .08) * sp;
    fx.beam(V(to.x, 0, to.z + .1), { c: c0, w, h: 6, life: .8, delay: at - .1 });
    if (T >= 3) fx.beam(V(to.x, 0, to.z + .1), { c: c1, w: w * .35, h: 6, life: .7, delay: at - .05 });
    return { at, hit: p => { const g = V(p.x, .03, p.z); fx.ring(g, { c: c0, r: 1.2 + T * .12, life: .6 }); fx.burst(V(p.x, .3, p.z), 10 + T * 3, { c: '#fff', c1: c0, s: .14, s1: .02, sp: 1.6, up: 1.5, life: .8, g: .5, cell: P.star, spin: 3 }); if (T >= 5 && !side) fx.ring(g, { c: c1, r: 2.2, life: .8, delay: .12 }); if (T >= 7 && !side) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; fx.beam(V(p.x + C(a) * 1.1, 0, p.z + S(a) * .5), { c: c0, w: .22, h: 3.2, life: .6, delay: .05 * i }); } } } };
  }
  if (k === 'thief') {
    if (!side) fx.burst(from.clone().add(V(0, .6, 0)), 8, { c: '#1a1016', s: .55, s1: .9, sp: .7, life: .7, dark: true, cell: P.puff, a: .7 });
    const cuts = side ? 1 : T >= 5 ? 4 : T >= 3 ? 3 : 2, at = .16;
    for (let i = 0; i < cuts; i++) fx.slash(mid.clone().add(V(R(.12), R(.15), 0)), { c: c0, r: sr * .72, life: .26, delay: at + i * .08, roll: i % 2 ? PI * .62 : -.3 + R(.3), a0: 2.4, a1: -.5 });
    if (T >= 3 && !side) for (let i = 0; i < (T >= 6 ? 3 : 2); i++) fx.shoot(hand.clone().add(V(0, i * .1, 0)), mid.clone().add(V(0, i * .15 - .1, 0)), { c: '#ffd0d8', core: '#fff', size: .1, time: .22, delay: .04 + i * .05, arc: .05, trail: 2, tc: c0, tl: .15 });
    return { at: at + (cuts - 1) * .08 + .06, hit: p => { fx.burst(p, 10 + T * 2, { c: '#ff6077', c1: '#5a0010', s: .12, s1: .02, sp: 2.6, life: .45, g: 5, cell: P.chip, spin: 9 }); if (T >= 5) fx.burst(p, 10, { c: '#120a10', s: .6, s1: 1.1, sp: 1, life: .8, dark: true, cell: P.puff, a: .65 }); if (T >= 7 && !side) { fx.slash(p.clone().add(V(0, .1, .2)), { c: '#ff1a3d', r: 1.1, life: .5, roll: -.8, a0: 2.6, a1: -.8 }); fx.slash(p.clone().add(V(0, .1, .22)), { c: '#ff1a3d', r: 1.1, life: .5, roll: .8 + PI * .5, a0: 2.6, a1: -.8, delay: .06 }); } } };
  }
  if (k === 'bard') {
    const n = side ? 4 : 5 + T * 2, cs = [c0, c1, c2];
    for (let i = 0; i < n; i++) { const a = hand.clone().add(V(-dir.x * .15, -.2 + R(.2), .1)); fx.puff({ p: a.toArray(), v: mid.clone().sub(a).multiplyScalar(1.9 + Math.random() * .6).add(V(0, R(.6) + .4, R(.3))).toArray(), dr: .3, g: .6, life: .65, s: .3 * sp, s1: .22 * sp, c: cs[i % (T >= 4 ? 3 : 1)], cell: P.note, rot: R(.4), delay: .05 + i * .035, a: 1 }); }
    if (!side) for (let i = 0; i < Math.min(3, 1 + (T >> 1)); i++) fx.ring(hand.clone().add(V(0, -.1, .1)), { c: cs[i % 3], r0: .15, r: .55 + i * .2, life: .55, delay: .1 + i * .12, face: true });
    return { at: .45, hit: p => { fx.burst(p, 8 + T * 2, { c: c1, c1: c0, s: .16, s1: .03, sp: 2, life: .6, g: 1, cell: P.star, spin: 4 }); if (T >= 5) fx.ring(V(p.x, .03, p.z), { c: c2, r: 1.8, life: .6 }); if (T >= 7 && !side) for (let i = 0; i < 12; i++) fx.puff({ p: [p.x + R(.6), p.y + R(.4), p.z], v: [R(1), 2.4 + Math.random(), R(.4)], g: 1.5, life: 1, s: .34, s1: .2, c: cs[i % 3], cell: P.note, delay: i * .03 }); } };
  }
  // sem classe: pontapé ou machadada com poeira e lascas de madeira
  return { at: .32, hit: p => { fx.burst(p, 10 + T, { c: '#ffffff', c1: c0, s: .14, s1: .02, sp: 2.6, life: .35, g: 4, cell: P.star, spin: 6 }); fx.burst(V(p.x, .1, p.z), 6, { c: '#b89a74', s: .4, s1: .8, sp: .8, up: .4, life: .7, dark: true, cell: P.puff, a: .5 }); if (o.armed) fx.burst(p, 8, { c: '#a8743c', s: .12, s1: .08, sp: 2.5, life: .7, g: 7, dark: true, cell: P.chip, spin: 8, dr: .5 }); if (T >= 5) fx.ring(V(p.x, .03, p.z), { c: c0, r: 1.3, life: .5 }); } };
}

/* ---------- ataque de cada monstro (quando o herói perde) ---------- */
export const MON_C = { slime: '#7cff5a', shroom: '#d58bff', goblin: '#ffd04a', ogre: '#c89a5a', yeti: '#9fe6ff', rex: '#ffb35a', demon: '#ff4a1a', dragon: '#ff7a1a' };
export function monsterAttack(fx, kind, from, to, tall) {
  const c = MON_C[kind] || '#fff', mouth = from.clone().add(V(-.3 * tall / 2, tall * ({ dragon: .8, rex: .74, yeti: .74, shroom: .62 }[kind] || .6), .3)), dir = to.clone().sub(mouth).normalize(), hitP = to.clone().add(V(0, .9, .2));
  const splash = (p, cc, cell = P.glow, n = 16) => fx.burst(p, n, { c: cc, s: .16, s1: .04, sp: 2.4, life: .55, g: 5, cell });
  if (kind === 'slime') { for (let i = 0; i < 6; i++) fx.shoot(from.clone().add(V(-.2, tall * .5, .2)), hitP.clone().add(V(R(.2), R(.2), 0)), { c, core: '#d9ffc8', size: .2, time: .3, delay: .2 + i * .03, arc: .5, trail: 1, tc: c }); return { at: .52, hit: p => { splash(p, c); fx.burst(V(p.x, .05, p.z), 8, { c: '#6ad94a', s: .3, s1: .45, sp: .5, flat: true, life: 1, dark: true, cell: P.puff, a: .6 }); } }; }
  if (kind === 'shroom') { for (let i = 0; i < 22; i++) fx.puff({ p: [mouth.x + R(.3), mouth.y + .3 + R(.2), mouth.z], v: dir.clone().multiplyScalar(3.6 + Math.random()).add(V(R(.4), R(.4) + .2, R(.3))).toArray(), dr: 1.2, life: 1, s: .45, s1: 1, c, c1: '#ffe27a', cell: P.puff, a: .85, delay: .12 + i * .012 }); return { at: .48, hit: p => splash(p, '#ffe27a', P.star, 12) }; }
  if (kind === 'goblin') { fx.slash(to.clone().add(V(.2, 1, .45)), { c: '#ffe7b0', r: .75, life: .3, delay: .26, roll: .3, a0: 2.4, a1: -.4 }); return { at: .34, hit: p => { splash(p, c, P.star, 14); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; fx.puff({ p: [p.x + C(a) * .3, p.y + .5, p.z + S(a) * .15], v: [-S(a) * .8, 0, C(a) * .4], dr: 0, life: 1.1, s: .3, s1: .24, c: '#ffe066', cell: P.star, spin: 4 }); } } }; }
  if (kind === 'ogre') return { at: .38, hit: () => { const g = V(to.x + .25, .04, to.z + .1); fx.ring(g, { c: '#ffd9a0', r: 2.2, life: .6 }); fx.burst(g, 14, { c: '#7a5a3a', s: .14, s1: .1, sp: 3, up: 1.8, flat: true, life: .9, g: 9, dark: true, cell: P.chip, spin: 6 }); fx.burst(g, 10, { c: '#9a8064', s: .5, s1: 1, sp: 1.2, flat: true, up: .3, life: 1, dark: true, cell: P.puff, a: .5 }); } };
  if (kind === 'yeti') { for (let i = 0; i < 26; i++) fx.puff({ p: mouth.toArray(), v: dir.clone().multiplyScalar(3 + Math.random() * 1.5).add(V(R(.5), R(.5), R(.3))).toArray(), dr: .8, life: .6, s: .35, s1: .8, c: '#f4ffff', c1: c, cell: i % 3 ? P.glow : P.chip, a: 1, delay: .14 + i * .008, spin: 3 }); return { at: .42, hit: p => { fx.burst(p, 12, { c: '#ffffff', c1: c, s: .14, s1: .05, sp: 2, life: .8, g: 3, cell: P.chip, spin: 5 }); fx.disc(p, { c, r: .9, life: .5 }); } }; }
  if (kind === 'rex') { for (let i = 0; i < 3; i++) fx.ring(mouth.clone().lerp(to.clone().setY(mouth.y), .15 + i * .18), { c: '#ffd9a8', r0: .15, r: .55 + i * .2, life: .45, delay: .12 + i * .1, face: true }); return { at: .38, hit: p => { splash(p, '#ffffff', P.star, 12); fx.slash(p.clone().add(V(0, 0, .3)), { c: '#fff4e0', r: .6, life: .25, roll: PI * .5, a0: 2.6, a1: .4 }); } }; }
  if (kind === 'demon') { fx.shoot(from.clone().add(V(-.3, tall * .55, .2)), hitP, { c, core: '#ffe08a', size: .5, time: .32, delay: .18, arc: .25, trail: 3, tc: '#ff6a1a', tc1: '#3a0a00', tl: .45, rise: .6, hit: p => { fx.burst(p, 24, { c: '#ffd27a', c1: '#ff2a00', s: .22, s1: .03, sp: 2.6, life: .6, g: -.5, cell: P.glow }); fx.burst(p, 6, { c: '#2a1410', s: .5, s1: .9, sp: .7, up: 1, life: 1, dark: true, cell: P.puff, a: .55 }); } }); return { at: .5, hit: () => {} }; }
  if (kind === 'dragon') { for (let i = 0; i < 60; i++) fx.puff({ p: mouth.toArray(), v: dir.clone().multiplyScalar(4 + Math.random() * 1.8).add(V(R(.5), R(.4), R(.3))).toArray(), dr: 1.1, life: .5 + Math.random() * .25, s: .35, s1: 1.1, c: '#fff1b0', c1: '#ff3a00', cell: P.glow, a: 1, delay: .16 + i * .008 }); return { at: .5, hit: p => { fx.burst(p, 8, { c: '#3a2620', s: .5, s1: 1, sp: .8, up: 1, life: 1.1, dark: true, cell: P.puff, a: .55 }); } }; }
  return { at: .36, hit: p => splash(p, c) };
}
// o monstro morre do seu jeito
export function monsterDeath(fx, kind, at, tall) {
  const c = MON_C[kind] || '#fff', mid = at.clone().add(V(0, tall * .45, .1));
  if (kind === 'slime') { fx.burst(mid, 22, { c: '#7cff5a', c1: '#2a9a2a', s: .2, s1: .1, sp: 3, up: 1, life: .9, g: 8, dark: true, cell: P.glow, a: .9 }); return; }
  if (kind === 'shroom') { fx.burst(mid, 20, { c: '#d58bff', c1: '#ffe27a', s: .35, s1: .9, sp: 1.2, up: .8, life: 1.2, cell: P.puff, a: .5 }); return; }
  if (kind === 'yeti') fx.burst(mid, 18, { c: '#eaffff', s: .16, s1: .06, sp: 2.4, up: 1, life: 1, g: 5, cell: P.chip, spin: 5 });
  if (kind === 'demon' || kind === 'dragon') fx.burst(mid, 26, { c: '#ffd27a', c1: '#ff2a00', s: .2, s1: .03, sp: 2.2, up: 1.4, life: 1.1, g: -.3, cell: P.glow });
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
