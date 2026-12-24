import * as THREE from 'three'; import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Lib } from './gfx/lib.js'; import * as H from './gfx/hero.js'; import { Mount } from './gfx/mounts.js'; import * as Gear from './gfx/gear.js';
let r; const init = (W, HH) => { r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, HH); document.body.style.margin = 0; document.body.appendChild(r.domElement); r.toneMapping = THREE.NeutralToneMapping; r.setScissorTest(true); r.shadowMap.enabled = true; return new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; };
window.names = async () => { await Lib.load(); return Object.entries(Lib.geo).map(([k, g]) => { g.computeBoundingBox(); const b = g.boundingBox; return k + ' ' + b.min.toArray().map(v => v.toFixed(2)) + ' → ' + b.max.toArray().map(v => v.toFixed(2)); }); };
window.grid = async (cfgs, { cols = 6, w = 260, h = 320, ry = -.4, y = 1.25, z = 5.4, fov = 30, t = .2, cy = .2, bg = '#4a5262' } = {}) => {
  await Lib.load(); const rows = Math.ceil(cfgs.length / cols), env = init(cols * w, rows * h); let i = 0;
  for (const c of cfgs) {
    const s = new THREE.Scene(); s.background = new THREE.Color(bg); s.environment = env; s.environmentIntensity = .55;
    const d = new THREE.DirectionalLight('#fff1dc', 2.6); d.position.set(2.5, 5, 4.5); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -2.5, right: 2.5, top: 3.5, bottom: -1 }); d.shadow.normalBias = .03; s.add(d); const b = new THREE.DirectionalLight('#8fb4ff', 1.6); b.position.set(-3, 3, -4); s.add(b);
    let o; if (c.item) { o = new THREE.Mesh(Gear.itemGeo(c.item), H.previewMat(c.item)); o.position.set(...(c.p || [0, 0, 0])); } else { const hero = new H.Hero(); if (c.b !== undefined) c.slots = H.slotsAt(c.b); hero.set(c); if (c.m) hero.ride(new Mount(c.classes[0], c.m, (c.races || ['human'])[0])); c.anim ? hero.play(c.anim) : hero.idle(); if (c.anim) hero.busy = true; hero.update(c.t ?? t); o = hero.root; hero.update(0); }
    o.rotation.y = c.ry ?? ry; s.add(o); const cam = new THREE.PerspectiveCamera(c.fov || fov, w / h, .1, 50); cam.position.set(0, (c.y ?? y) + cy, c.z || z); cam.lookAt(0, c.y ?? y, 0);
    const X = (i % cols) * w, Y = rows * h - h - Math.floor(i / cols) * h; r.setViewport(X, Y, w, h); r.setScissor(X, Y, w, h); r.render(s, cam);
    if (c.label) { const l = document.createElement('div'); l.textContent = c.label; l.style.cssText = `position:absolute;left:${X + 5}px;top:${Math.floor(i / cols) * h + 3}px;font:12px sans-serif;color:#fff`; document.body.appendChild(l); } i++;
  }
  return r.info.render.triangles;
};
