// O palco: cenário, luz, câmera, herói, montaria, seguidor, monstro, dado e miniaturas. Um único WebGL para o app todo.
import * as THREE from 'three'; import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Lib, grab } from './lib.js'; import { GL } from './gl.js'; import { Hero, Item, roles } from './hero.js'; import { Mount, mountKind, FORMS as STEEDS } from './mounts.js'; import { warm } from './beast.js'; import { tierOf } from './gear.js'; import { RIM } from './atlas.js'; import { FX, classAttack, monsterAttack, monsterDeath, monsterAmbient, CLASS_C, MON_C } from './fx.js';
import { Squire, Tray, Coins, trinket } from './props.js'; import { Monster, monsterFor, FORMS } from './monster.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wait = ms => new Promise(r => setTimeout(r, ms));
const FLOOR = -.28, FOV = 30, DIR = V(0, 1.65, 12).normalize(), AIR = 1.15; // AIR: folga em volta do herói na tela principal
const FOCUS = { head: [1.5, 1.75, .1], armor: [1.05, 1.7, .15], boots: [.46, 1.35, .3], hand1: [1.12, 2.4, .5, -.3], hand2: [1.1, 2.4, -.5, .28], extras: [1.3, 1.5, .1], mount: [1.0, 2.6, -.1], hireling: [.6, 1.7, 0, .7] };
const tex = async n => { const b = globalThis.__BIN?.[n], url = b ? 'data:image/webp;base64,' + b : URL.createObjectURL(await grab('assets/' + n)), t = await new THREE.TextureLoader().loadAsync(url); URL.revokeObjectURL(url); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };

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
    const [, hall, arena] = await Promise.all([Lib.load(), tex('bg-hall2.webp'), tex('bg-arena2.webp')]);
    GL.step = 'montar a cena'; const s = this.scene = new THREE.Scene(); s.environment = this.env; s.environmentIntensity = .6; this.cam = new THREE.PerspectiveCamera(FOV, .5, .3, 60); this.look = V(0, .95, 0); this.dist = 12;
    this.backdrop(hall, arena); this.lights(); this.world = new THREE.Group(); s.add(this.world); this.hero = new Hero(); this.world.add(this.hero.root); this.coins = new Coins(s); this.fx = new FX(s); this.tray = new Tray(this.env); this.fade = 0; this.dim = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { a: { value: 0 } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float a;void main(){gl_FragColor=vec4(.035,.02,.07,a);}' })); this.dim.frustumCulled = false;
    this.pulse = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 72), new THREE.MeshBasicMaterial({ color: '#ffd66b', transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); this.pulse.rotation.x = -Math.PI / 2; this.pulse.position.y = .02; this.pulse.visible = false; s.add(this.pulse);
    this.rays = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, a: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p; uniform float t,a; void main(){ float r=length(p), g=atan(p.y,p.x); float s=smoothstep(-.12,.12,sin(g*9.+t)); gl_FragColor=vec4(vec3(1.,.66,.22)*(s*.34+.22)*a*smoothstep(1.,.08,r),1.); }' })); this.rays.position.set(0, 1.35, -1.6); this.rays.visible = false; s.add(this.rays);
    this.resize(); this.drag(canvas); this.ok = true; GL.step = 'primeiros quadros'; this.loop();
  },
  /* cenário pintado em alta qualidade e projetado no chão e na parede: a câmera se move e a profundidade acompanha */
  backdrop(hall, arena) {
    const c = new THREE.PerspectiveCamera(46, 1200 / 2000, .1, 100); c.position.set(0, 2.6, 12); c.lookAt(0, .95, 0); c.updateMatrixWorld(true); const M = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const m = this.bg = new THREE.ShaderMaterial({ uniforms: { A: { value: hall }, B: { value: arena }, k: { value: 0 }, M: { value: M }, f: { value: 1 } }, side: THREE.DoubleSide, depthWrite: true,
      vertexShader: 'uniform mat4 M; varying vec4 q; void main(){ vec4 w=modelMatrix*vec4(position,1.); q=M*w; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'uniform sampler2D A,B; uniform float k,f; varying vec4 q; void main(){ vec2 u=clamp(q.xy/q.w*.5+.5,.001,.999); vec3 b=texture2D(B,u).rgb; b=mix(vec3(dot(b,vec3(.3,.5,.2))),b,.86)*vec3(.74,.7,.86); vec3 c=k<=0.?texture2D(A,u).rgb:mix(texture2D(A,u).rgb,b,k); vec2 p=u-vec2(.5,.62); c*=(1.-.5*dot(p,p)*vec2(1.).x)*f; gl_FragColor=linearToOutputTexel(vec4(c,1.)); }' });
    const add = (g, p, r) => { const o = new THREE.Mesh(g, m); o.position.set(...p); if (r) o.rotation.set(...r); o.renderOrder = -1; this.scene.add(o); return o; };
    add(new THREE.PlaneGeometry(40, 24), [0, FLOOR, 4], [-Math.PI / 2, 0, 0]); add(new THREE.PlaneGeometry(40, 30), [0, 8, -4.4]); add(new THREE.PlaneGeometry(24, 30), [-5, 8, 0], [0, Math.PI / 2, 0]); add(new THREE.PlaneGeometry(24, 30), [5, 8, 0], [0, -Math.PI / 2, 0]);
    const sh = new THREE.ShadowMaterial({ opacity: .42, color: '#12051c' }), d = this.shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(1.62, 48), sh); d.rotation.x = -Math.PI / 2; d.position.y = .002; d.receiveShadow = true; this.scene.add(d);
  },
  lights() {
    const k = this.key = new THREE.DirectionalLight('#fff0d8', 2.7); k.position.set(2.6, 6, 5); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2, near: 1, far: 16 }); k.shadow.normalBias = .03; k.shadow.radius = 4; this.scene.add(k);
    const b = this.back = new THREE.DirectionalLight('#7fa6ff', 1.7); b.position.set(-3, 4, -5); this.scene.add(b); const w = this.warm = new THREE.DirectionalLight('#ff9a4a', 1.1); w.position.set(4.5, 2.4, -2.5); this.scene.add(w);
  },
  /* ---------- câmera ---------- */
  setArea(a) { Object.assign(this.area, a); this.resize(); },
  resize() { const { w, h } = this.area; if (!this.cam || !w || !h) return; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.fx?.scale(1.4 * h * this.pr / (2 * Math.tan(FOV * Math.PI / 360))); this.snap = true; },
  place(y, tall, wide, x = 0) { // põe 'tall' x 'wide' unidades na faixa livre da tela, com os pés perto do escudo de Poder
    const { top, bottom, h, w } = this.area, ppu = this.ppu = Math.max(h / 9.3, Math.min((bottom - top) / tall, w / wide)), d = h / ppu / (2 * Math.tan(FOV * Math.PI / 360)), slack = bottom - top - tall * ppu, cy = (top + bottom) / 2 + slack * (slack > 0 ? .3 : .5); return { d, x, y: y + (cy - h / 2) / ppu };
  },
  focusOf() { const c = this.hero.cfg, R = this.hero.R; return this.slot === 'mount' && this.hero.walking ? [.95, 2.5, 1, -.8] : this.slot === 'hand1' && R?.hand1 === 'bard' ? [.85, 1.9, .1] : this.slot === 'hand2' && R?.hand1 === 'bard' && !(R.duo && R.hand2 !== 'bard') ? [.6, 1.7, .5, -.4] : this.slot === 'hand1' && c?.twoHanded && ['warrior', 'none', 'cleric'].includes(R.hand1) ? [1.05, 2.5, -.1, .2] : FOCUS[this.slot]; },
  goal() {
    if (this.mode === 'combat') { const m = this.mon, k = m ? m.tall * m.grow : 0, T = this.tallC = damp(this.tallC || 3.1, Math.max(3.1, k + .25), 5, .016); return this.place(T / 2 - .25, T, 4.35, .04); } if (this.slot) { const f = this.focusOf(), k = this.hero.riding && this.slot !== 'mount' ? 1.05 * this.hs : 0; return this.place(f[0] * this.hs + k * .8 - .12, f[1], f[1] > 1.9 ? 3.05 : 2.6, f[3] || 0); }
    const tall = (this.tall || 3.1) * AIR, { w, side = 0 } = this.area, [a, b] = this.span || [-1.1, 1.1], mid = Math.max(-.16, Math.min(.16, (a + b) / 2)); return this.place(tall / 2 - .04, tall, AIR * Math.max(3, Math.min(4.15, w / (w / 2 - side) * Math.max(mid - a, b - mid))), mid);
  },
  /* ---------- herói ---------- */
  apply(cfg) {
    const h = this.hero, mt = cfg.slots.mount, hi = cfg.slots.hireling, ch = h.set(cfg);
    const R = roles(cfg.classes), mk = mt.b > 0 && mt.on ? [R.mount, R.mix('mount'), tierOf(mt.b), cfg.races[0], !!mt.walk].join() : ''; if (mk !== (this.mk || '')) { this.mk = mk; h.ride(mk ? new Mount(R.mount, tierOf(mt.b), cfg.races[0], R.mix('mount')) : null, !!mt.walk); }
    const hk = hi.b > 0 && hi.on ? [tierOf(hi.b), R.key, cfg.races[0], cfg.gender].join() : ''; if (hk !== (this.hk || '')) { this.hk = hk; if (this.squire) { this.squire.root.removeFromParent(); this.squire.dispose(); this.squire = null; } if (hk) { this.squire = new Squire(hi.b, cfg); this.world.add(this.squire.root); } }
    this.hs = h.riding ? .75 : h.walking ? .86 : 1; h.root.scale.setScalar(this.hs); this.measure(); this.again = .5; if (!h.busy) h.idle(); return ch;
  },
  measure() { const h = this.hero; h.update(0); h.root.updateMatrixWorld(true); const b = new THREE.Box3(); h.bones.head.traverse(o => { if (o.isMesh) { o.geometry.boundingBox || o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } }); this.topY = b.max.y; this.tall = Math.max(2.9, Math.min(3.9, this.topY + .2));
    // largura real com o que está nas mãos e na cabeça: a câmera recua até tudo caber entre as caixas
    let lo = -.95, hi = .95; const inv = h.root.matrixWorld.clone().invert(), m = new THREE.Matrix4(), v = V(); for (const k of ['hand1', 'hand2', 'head']) for (const g of h.slots[k]?.objs || []) g.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position, n = Math.max(1, p.count / 160 | 0); m.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < p.count; i += n) { const x = v.fromBufferAttribute(p, i).applyMatrix4(m).x * (k === 'head' ? .92 : 1); if (x < lo) lo = x; if (x > hi) hi = x; } });
    this.span = h.riding ? [-1.45, 1.3] : h.walking ? [-1.75, Math.max(hi, 1)] : [lo * this.hs, hi * this.hs]; },
  update(cfg) { // troca de raça, classe ou sexo acontece no meio de um giro
    if (!this.ok) { this.pend = cfg; return; } const id = [cfg.races, cfg.classes, cfg.gender].join('|'), was = this.id; this.id = id; if (was && was !== id && !this.paused) { this.next = cfg; this.turn = { t: 0 }; } else if (this.turn && this.next) this.next = cfg; else this.apply(cfg);
  },
  focus(k) { this.slot = k; },
  react(k) {
    if (!this.ok) return; const h = this.hero, busy = h.hold; if (busy) return;
    if (k === 'cheer') { h.play('Cheer', { once: true, fade: .12 }); h.feel(.03, .12, 2); } else if (k === 'level') { h.riding ? 0 : h.play('Cheer', { once: true, fade: .12 }); h.feel(.03, .12, 1.8); this.ringT = 0; this.coins.burst([0, .4, .3], 14, .8); } else if (k === 'sad') { h.riding ? 0 : h.play('Hit_A', { once: true, fade: .08 }); h.feel(.02, -.32, 2.2); } else if (k === 'curse') { h.riding ? 0 : h.play('Hit_B', { once: true, fade: .08 }); h.feel(.05, -.4, 2.6); this.curse = 1; } else if (k === 'equip') { h.feel(.03, .1, 1.2); } else if (k === 'poke') { if (h.riding) h.steed.nod = 1; if (!h.busy) { h.attack(); const ry = h.root.rotation.y, f = this.at(h.root); this.strike(f.clone().add(V(1.15, 0, .35)), 1.1, true); } h.feel(.03, .1, 1.4); }
  },
  /* ---------- combate ---------- */
  async combat(p) { this.mode = 'combat'; this.slot = null; this.fight = true; this.setPower(p); }, home() { this.mode = 'home'; this.hero.hold = false; if (this.mon) { const m = this.mon; m.out = true; this.mon = null; this.gone = m; } this.want = null; if (this.ok) this.hero.idle(); },
  async setPower(p) { const k = monsterFor(p); this.mp = p; if (this.mon?.kind === k) { this.mon.power(p); return; } if (this.want === k) return; this.want = k; try { const m = await Monster.make(p); if (this.want !== k || this.mode !== 'combat') { m.dispose(); return; } if (this.mon) { this.gone?.dispose(); this.gone = this.mon; this.gone.out = true; } this.mon = m; m.power(this.mp); m.root.position.set(m.x, 0, -.32); m.root.rotation.y = -.6; this.world.add(m.root); } catch (e) { this.want = null; } },
  at(o) { o.updateWorldMatrix(true, false); return o.getWorldPosition(V()); },
  // golpe da classe da arma; numa dupla de classes, a outra entra com um toque menor. Devolve quando acerta (s)
  strike(to, high, home = false) { const h = this.hero, R = h.R || roles(h.cfg.classes), k = R.hand1 || 'none', T = tierOf(h.cfg.slots?.hand1?.b || 0) || 1, from = this.at(h.root), p = to.clone().setY(high), hand = this.at(h.bones.handslotr), a = classAttack(this.fx, k, T, from, to, { armed: !!h.T.hand1, hand, high, small: home }), k2 = (h.cfg.classes || []).find(c => c && c !== k && c !== 'none');
    this.fx.later(a.at, () => a.hit(p)); if (k2 && R.duo && !home) { const b = classAttack(this.fx, k2, Math.min(T, 3), from, to, { small: true, hand, high }); this.fx.later(b.at + .12, () => b.hit(p.clone().add(V(.1, .15, .05)))); } const c = CLASS_C[k] || CLASS_C.none; this.flashC = c[T >= 6 && c[2] ? 2 : T >= 3 && c[1] && k === 'warrior' ? 1 : 0]; return a; },
  flash(mat, c, k = 1) { const f = mat?.userData.flash; if (!f) return; f.value = k; mat.userData.flashC.value.set(c); (this.flashing ||= new Set()).add(mat); },
  async win() { const h = this.hero, m = this.mon; if (!this.ok) return; h.feel(-.05, -.25, 1); h.attack(); const far = ['wizard', 'cleric', 'bard'].includes(h.R?.hand1); this.lunge = 1; this.lungeK = far ? .35 : 1; const mp = m ? this.at(m.root) : V(.9, 0, -.32), tall = m ? m.tall * m.grow : 1.6, a = this.strike(mp, tall * .48); await wait(a.at * 1000); m?.hit(); this.flash(m?.mat, this.flashC, .55); this.shake = .5; await wait(330); m?.die(); if (m) monsterDeath(this.fx, m.kind, mp, tall); this.coins.burst([.95, .8, .2], 34, 1); await wait(620); },
  async lose() { const h = this.hero, m = this.mon; if (!this.ok) return; const hp = this.at(h.root), a = m ? monsterAttack(this.fx, m.kind, this.at(m.root), hp, m.tall * m.grow) : { at: .36, hit: () => {} }; m?.punch(); await wait(a.at * 1000); a.hit(hp.clone().add(V(0, h.riding ? 1.3 : .9, .2))); for (const q of [h.bodyMat, h.headMat]) this.flash(q, MON_C[m?.kind] || '#ff4a4a', .8); this.shake = .8; h.feel(.05, -.4, 3); if (!h.riding) h.play('Death_A', { once: true, hold: true, fade: .1 }); await wait(1300); h.hold = false; },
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
    if (!this.held) { this.yaw += this.spinV * dt; this.spinV *= Math.exp(-dt * 3.2); this.idleT = (this.idleT || 0) + dt; if (this.idleT > 3.5 || this.slot || C) { this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw)); this.yaw = damp(this.yaw, 0, 3.5, dt); } }
    const f = this.slot && this.focusOf(); this.fy = damp(this.fy ?? .12, C ? (h.riding ? 1.3 : .62) : f ? f[2] : h.riding ? 0 : .12, 6, dt); h.root.rotation.y = this.fy + this.yaw + tw + (this.flee ? Math.PI * .75 : 0) * (this.flee || 0);
    if (this.lunge) { this.lunge = Math.max(0, this.lunge - dt * 1.5); } const lg = this.lunge ? Math.sin(Math.min(1, (1 - this.lunge) * 1.2) * Math.PI) * .5 * (this.lungeK ?? 1) : 0; this.hx = damp(this.hx || 0, C ? (h.riding ? -.85 : -.98) - (this.flee ? .9 : 0) : 0, 7, dt); h.root.position.x = this.hx + lg; h.root.position.z = damp(h.root.position.z, C ? .32 : 0, 7, dt); const hs = this.hs * (C ? h.riding ? .8 : .86 : 1); this.hsc = damp(this.hsc || hs, hs, 7, dt); h.root.scale.setScalar(this.hsc);
    h.update(dt); if (this.again > 0 && (this.again -= dt) <= 0 && !C) this.measure(); if (this.squire) { const q = this.squire, on = !C; q.root.visible = this.sqs > .02 || on; this.sqs = damp(this.sqs || 0, on ? .5 : 0, 7, dt); q.root.scale.setScalar(Math.max(.001, this.sqs)); const sx = Math.max(.42, Math.min(1, (this.area.w / 2 - 82) / (this.ppu || 140) - .24)); const a = this.yaw + tw, z = h.riding ? .95 : .72; q.root.position.set(h.root.position.x + sx * Math.cos(a) + z * Math.sin(a), 0, h.root.position.z - sx * Math.sin(a) + z * Math.cos(a)); q.root.rotation.y = -.22 + a; q.update(dt); } // gira com o herói, como um grupo só
    this.mon?.update(dt); if (this.gone) { this.gone.update(dt); if (this.gone.root.scale.x < .02) { this.gone.dispose(); this.gone = null; } } this.coins.update(dt); this.fx.update(dt); if (this.flashing) for (const m of this.flashing) { const f = m.userData.flash; f.value = Math.max(0, f.value - dt * 4.5); if (!f.value) this.flashing.delete(m); } if (this.mon && !this.mon.dead && this.mode === 'combat') monsterAmbient(this.fx, this.mon.kind, this.at(this.mon.root), this.mon.tall * this.mon.grow, dt, this.amb ||= {});
    this.mix = damp(this.mix || 0, C ? 1 : 0, 6, dt); if (Math.abs(this.mix - (C ? 1 : 0)) < .004) this.mix = C ? 1 : 0; const k = this.mix; this.bg.uniforms.k.value = k; const t = this.time = (this.time || 0) + dt, fl = Math.sin(t * 9.1) * .5 + Math.sin(t * 5.3 + 1) * .5; this.bg.uniforms.f.value = 1 + fl * .012; this.shadowDisc.scale.setScalar(1 + k * .8);
    this.warm.intensity = 1.1 + fl * .16 + k * .9; this.warm.color.setRGB(1, .33 - k * .16, .07 - k * .03); this.back.color.setRGB(.22 + k * .5, .38 - k * .2, 1 - k * .75); this.key.color.setRGB(1, .87 - k * .06, .69 - k * .04); RIM.color.value.setRGB(1, .7 - k * .32, .35 - k * .2); this.curse = Math.max(0, (this.curse || 0) - dt * .8); if (this.curse) { this.key.color.lerp(new THREE.Color('#a04dff'), this.curse); }
    if (this.ringT !== undefined) { this.ringT += dt * 1.5; const u = this.ringT, p = this.pulse; p.visible = u < 1; p.scale.setScalar(.4 + (1 - (1 - u) ** 3) * 1.15); p.material.opacity = Math.max(0, 1 - u) * .85; if (u >= 1) this.ringT = undefined; }
    const g = this.goal(), q = this.snap ? 1e3 : 5.2; this.snap = false; this.look.x = damp(this.look.x, g.x * .85, q, dt); this.look.y = damp(this.look.y, g.y, q, dt); this.dist = damp(this.dist, g.d, q, dt); this.shake = Math.max(0, (this.shake || 0) - dt * 2); const sh = this.shake * .07; this.cam.position.copy(this.look).addScaledVector(DIR, this.dist); this.cam.position.x += (Math.random() - .5) * sh; this.cam.position.y += (Math.random() - .5) * sh; this.cam.lookAt(this.look); this.cam.updateMatrixWorld(true);
    const gl = this.rays.material.uniforms; gl.t.value += dt * .35; gl.a.value = damp(gl.a.value, this.glory ? 1 : 0, 4, dt); this.rays.visible = gl.a.value > .01;
    this.dimA = damp(this.dimA || 0, this.host ? .72 : 0, 9, dt); if (this.host) this.tray.update(dt);
  },
  frame(dt) {
    if (!this.ok) return; const r = this.r, { w, h } = this.area; r.info.reset(); if (this.thumbs.length) { this.drawThumb(this.thumbs.shift()); if (this.thumbs.length > 3) this.drawThumb(this.thumbs.shift()); }
    this.tick(dt); if (this.paused && !this.host) { this.pf = ((this.pf || 0) + 1) % 3; } r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.setClearColor('#0b0714', 1); r.clear(); r.render(this.scene, this.cam);
    if (this.dimA > .01) { this.dim.material.uniforms.a.value = this.dimA; r.render(this.dim, this.cam); }
    if (this.host) { const b = this.host.getBoundingClientRect(), c = r.domElement.getBoundingClientRect(), s = Math.min(b.width, b.height), x = b.left - c.left + (b.width - s) / 2, y = h - (b.top - c.top + (b.height + s) / 2); if (s > 10) { r.clearDepth(); this.tray.cam.setViewOffset(s, s, -x, -(h - y - s), w, h); r.render(this.tray.scene, this.tray.cam); } }
    this.listeners.frame?.();
  },
};
