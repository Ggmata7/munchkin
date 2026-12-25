// Teste de fumaça: abre o app num Chromium sem GPU (SwiftShader), usa as telas como um jogador usaria e falha
// em qualquer erro no console, conta errada, item fora da tela ou combinação de herói que não monte.
// Uso: npm test   (ou: node tests/smoke.mjs --quick)
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), QUICK = process.argv.includes('--quick'), STORE = 'munchkin3d_companion_v2';
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.webmanifest':'application/manifest+json', '.png':'image/png', '.webp':'image/webp', '.woff2':'font/woff2', '.glb':'model/gltf-binary', '.mp3':'audio/mpeg' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '') || 'index.html';
  try { const body = await readFile(join(ROOT, path)); res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
let failures = 0;
const ok = (cond, msg, got) => { if (cond) console.log('✓ ' + msg); else { failures++; console.error('✗ ' + msg + (got !== undefined ? ` (veio ${JSON.stringify(got)})` : '')); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function openPage({ stored, w = 390, h = 844, live = false, ctx } = {}) {
  const page = await (ctx || browser).newPage({ viewport: { width: w, height: h } }), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.addInitScript(([k, s]) => { try { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.clear(); if (s !== null) localStorage.setItem(k, s); } } catch {} }, [STORE, stored ?? null]);
  await page.goto(BASE + 'index.html'); await page.waitForFunction(() => window.Munchkin, null, { timeout: 30000 }); await page.evaluate(() => Munchkin.ready);
  // sem GPU cada quadro é lento: o teste avança o tempo sozinho e só desenha quando precisa
  if (!live) await page.evaluate(() => { const St = Munchkin.Stage; St.manual = true; St.thumbs.length = 0; setInterval(() => { St.tick(.05); St.thumbs.length = 0; }, 16); });
  return { page, errors };
}
const text = (p, s) => p.evaluate(s => document.querySelector(s).textContent.trim(), s);

async function rules() {
  const { page, errors } = await openPage();
  const r = await page.evaluate(() => {
    const { S, R } = Munchkin, all = (b = 0) => R.SLOT_KEYS.forEach(k => Object.assign(S.slots[k], { b, on: true, big: false })), out = {}; S.level = 3; all(); S.slots.head.b = 2; S.slots.hand1.b = 3; Munchkin.render(); out.sum = R.power(); out.shown = document.querySelector('#powNum').textContent; S.curse = true; out.curse = R.power(); S.curse = false; S.slots.hand1.on = false; out.bag = R.power(); S.slots.hand1.on = true;
    S.slots.hand2.b = 4; S.twoHanded = true; out.two = R.power(); S.classes = ['warrior']; S.epic = true; S.level = 10; out.epicTwo = R.power(); out.big = R.bigLimit(); S.slots.mount.b = 1; out.bigMount = R.bigLimit(); S.races = ['dwarf']; out.dwarf = R.bigLimit() === Infinity; S.epic = false; S.level = 3; S.twoHanded = false; all(); S.races = ['human']; S.combat.monster = 3; out.tieW = R.winsNow(); S.classes = ['bard']; out.tieB = R.winsNow(); S.races = ['elf']; out.elf = R.fleeBase(); S.slots.mount.b = 1; S.slots.mount.flee = -1; out.steed = R.fleeBase(); return out;
  });
  ok(r.sum === 8 && r.shown === '8', 'poder = nível + equipamentos', r); ok(r.curse === 3, 'maldição tira 5', r.curse); ok(r.bag === 5, 'item na mochila não conta', r.bag); ok(r.two === 8, 'Duas Mãos trava a outra mão', r.two); ok(r.epicTwo === 19, 'Guerreiro Épico usa Duas Mãos em 1 mão', r.epicTwo); ok(r.big === 2 && r.bigMount === 3 && r.dwarf, 'limite de Itens Grandes', r); ok(r.tieW && !r.tieB, 'só o Guerreiro vence empate'); ok(r.elf === 1 && r.steed === -1, 'Montaria com Fuga substitui o +1 do Elfo', r);
  ok(!errors.length, 'regras sem erros', errors); await page.close();
}
async function badStates() {
  for (const bad of ['{', 'null', '"x"', JSON.stringify({ slots: 'oi', races: ['toString'], classes: 7, level: 'NaN', combat: { monster: 'abc' }, players: [1, 2, 3], teams: [null, { a: 5 }] })]) {
    const { page, errors } = await openPage({ stored: bad }); const st = await page.evaluate(() => { const { S, R } = Munchkin; return { l: S.level, r: S.races, c: S.classes, m: S.combat.monster, p: R.power() }; });
    ok(st.l === 1 && st.r[0] === 'human' && st.c[0] === 'none' && st.m === 1 && st.p === 1 && !errors.length, `estado salvo estranho vira estado limpo: ${bad.slice(0, 22)}`, { st, errors }); await page.close();
  }
  const old = JSON.stringify({ level: 7, gender: 'F', races: ['elf'], classes: ['thief'], slots: { head: { b: 3, on: true }, hand1: { b: 5, on: true, big: true } }, heroName: 'Sombra', epic: false }); const { page } = await openPage({ stored: old }); ok(await text(page, '#powNum') === '15' && await text(page, '#nameTag b') === 'Sombra' && await text(page, '#className') === 'Ladra', 'partida salva na versão antiga continua'); await page.close();
}
async function play() {
  const { page, errors } = await openPage(); const S = f => page.evaluate(f); const tap = s => page.click(s);
  await tap('[data-k=head]'); await tap('#insp .stp.go'); await tap('#insp .stp.go'); await tap('#insp .stp[data-n="5"]'); ok(await text(page, '#inVal') === '+7' && await text(page, '#powNum') === '8', 'tocar no slot e somar bônus', await text(page, '#inVal')); await tap('#inTog .tg:nth-child(1)'); ok(await text(page, '#powNum') === '1', 'guardar na mochila tira do poder'); await tap('#inTog .tg:nth-child(1)'); await tap('#inTog .tg:nth-child(2)'); ok(await S(() => Munchkin.S.slots.head.big), 'marcar Item Grande'); await tap('#inOk');
  await tap('#lvlPlus'); await tap('#lvlPlus'); ok(await text(page, '#lvlNum') === '3', 'subir de nível');
  await tap('#classBtn'); await tap('.pc[data-id=wizard]'); ok(await text(page, '#pickInfo').then(t => t.includes('Encanto')), 'escolher classe mostra os poderes'); await tap('#pickTog'); await tap('.pc[data-id=thief]'); await tap('#pick .cta'); ok(await text(page, '#className') === 'Mago e Ladrão', 'Super Munchkin com 2 classes', await text(page, '#className'));
  await tap('#raceBtn'); await tap('.pc[data-id=halfling]'); await tap('#pick .cta');
  await tap('#btnCurse'); ok(await text(page, '#powNum') === '5' && await S(() => Munchkin.S.gender) === 'F', 'maldição troca o sexo e tira 5'); await tap('#btnCurse'); ok(await S(() => Munchkin.S.gender) === 'M', 'desfazer a maldição em 5 segundos');
  // combate, fuga com dois monstros, e a face de cima do dado sempre igual ao resultado
  await tap('#btnFight'); await tap('[data-c="m+10"]'); await tap('[data-c="m+5"]'); ok(await page.isDisabled('#win1') && (await text(page, '#tugLabel')).includes('Faltam 7'), 'não deixa vencer perdendo', await text(page, '#tugLabel'));
  await tap('#btnFlee'); await page.click('#dcMods .cnt:nth-child(1) button:nth-of-type(2)'); const up = () => S(() => { const q = Munchkin.Stage.tray.die.quaternion, ns = { 2: [0, 1, 0], 5: [0, -1, 0], 1: [0, 0, 1], 6: [0, 0, -1], 3: [1, 0, 0], 4: [-1, 0, 0] }; let best = -2, v = 0; for (const k in ns) { const [x, y, z] = ns[k], yy = 2 * (q.x * q.y + q.w * q.z) * x + (1 - 2 * (q.x * q.x + q.z * q.z)) * y + 2 * (q.y * q.z - q.w * q.x) * z; if (yy > best) { best = yy; v = +k; } } return v; });
  await S(() => { window.__r = Math.random; Math.random = () => .2; }); await page.click('#dcBtns .cta'); await page.waitForSelector('#dcRes.bad'); ok((await text(page, '#dcRes')).includes('Dado 2') && await up() === 2, 'dado: face de cima = 2', await up()); await page.click('#dcBtns .cta:has-text("Voo")'); await page.click('#dcBtns .cta:has-text("Voo")'); await page.click('#dcBtns .cta:has-text("Voo")'); ok(await page.evaluate(() => document.querySelector('#dcRes').className) === 'ok', 'Mago soma +3 e foge'); await page.click('#dcBtns .cta:has-text("Próximo")');
  await S(() => { Math.random = () => .9; }); await page.click('#dcBtns .cta'); await page.waitForSelector('#dcRes.ok'); ok(await up() === 6, 'dado: face de cima = 6', await up()); await page.click('#dcBtns .cta:has-text("Pronto")'); await S(() => { Math.random = window.__r; }); await page.waitForSelector('#fight', { state: 'hidden' }); ok(await S(() => Munchkin.S.combat.monster) === 1, 'fuga encerra o combate');
  await S(() => { Munchkin.S.level = 9; Munchkin.render(); }); await tap('#lvlPlus'); ok(await text(page, '#lvlNum') === '9', 'nível 10 só matando monstro'); await tap('#btnFight'); await tap('#win1'); await page.waitForSelector('#win:not(.hidden)', { timeout: 8000 }); ok(await text(page, '#winTitle') === 'Nível 10', 'vencer o combate no 9 dá a vitória'); await tap('#winNew'); ok(await text(page, '#lvlNum') === '1' && await text(page, '#raceName') === 'Humano', 'nova partida zera tudo');
  await S(() => { Munchkin.S.slots.head.b = 5; Munchkin.render(); }); await tap('#btnFight'); await tap('#btnDie'); await tap('#btnDie'); await page.waitForSelector('#fight', { state: 'hidden' }); ok(await text(page, '#powNum') === '1', 'morrer perde os itens');
  await tap('#btnMenu'); await tap('#mEpic'); await tap('#menu .x'); await S(() => { Object.assign(Munchkin.S, { level: 12, races: ['orc'], classes: ['wizard'] }); Munchkin.render(); }); ok((await text(page, '#chips')).includes('Devorar') && await page.evaluate(() => document.querySelectorAll('#track span').length) === 20, 'modo Épico: poderes e trilha até 20');
  await page.click('.chip:has-text("Fugir da Maldição")'); await page.click('.tip button'); await S(() => { Math.random = () => .9; }); await page.click('#dcBtns .cta'); await page.waitForSelector('#dcRes.ok'); await S(() => { Math.random = window.__r; }); await page.click('#dcBtns .cta'); await page.click('.chip:has-text("Ignorar maldição")'); await page.click('.tip button'); ok(await text(page, '#lvlNum') === '11', 'Orc ignora maldição por 1 nível');
  await tap('#btnDuplas'); await tap('#drawMix'); ok(await page.evaluate(() => document.querySelectorAll('.team').length) === 4, 'sorteio forma 4 duplas'); await page.click('.team button'); await page.waitForTimeout(500); await tap('#duplas .x'); await tap('#btnDecide'); await page.waitForSelector('#coinResult b'); ok((await text(page, '#coinResult')).endsWith('decide'), 'moeda decide'); await page.click('#coin .cta.gold');
  await tap('#nameTag'); await page.fill('#heroNameIn', '<b>Zé</b>'); await tap('#name .cta'); ok(await text(page, '#nameTag b') === '<b>Zé</b>', 'nome aparece como texto'); await page.waitForTimeout(200); await page.reload(); await page.waitForFunction(() => window.Munchkin); ok(await text(page, '#lvlNum') === '11', 'partida continua depois de recarregar'); ok(!errors.length, 'telas sem erros no console', [...new Set(errors)].slice(0, 4)); await page.close();
}
async function combos(classes) {
  const { page, errors } = await openPage(); const t0 = Date.now(); const res = await page.evaluate(([classes, bs]) => {
    const St = Munchkin.Stage, R = Munchkin.R, bad = []; let n = 0; const g0 = St.r.info.memory.geometries; const run = c => { n++; try { const slots = Object.fromEntries(R.SLOT_KEYS.map(k => [k, { b: k === 'mount' ? c.m || 0 : k === 'hireling' ? c.h || 0 : c.b, on: true }])); St.apply({ races: c.races, classes: c.classes, gender: c.g, twoHanded: !!c.two, handLocked: !!c.two, slots }); St.tick(.05); St.tick(.05); let nan = false; St.scene.traverse(o => { if (!Number.isFinite(o.position.x + o.position.y + o.position.z + o.quaternion.x + o.scale.x)) nan = true; if (o.isMesh && !o.isSkinnedMesh && o.geometry.attributes.position && !Number.isFinite(o.geometry.attributes.position.array[0])) nan = true; }); if (nan) bad.push(JSON.stringify(c) + ' NaN'); if (!(St.topY > 1.2 && St.topY < 5)) bad.push(JSON.stringify(c) + ' topo ' + St.topY); } catch (e) { bad.push(JSON.stringify(c) + ' ' + e.message); } };
    for (const cl of classes) { for (const r of Object.keys(R.RACES)) for (const g of ['M', 'F']) for (const b of bs) run({ races: [r], classes: [cl], g, b, two: b === 12 }); for (const m of [1, 12, 30]) run({ races: ['human'], classes: [cl], g: 'F', b: 5, m, h: m }); run({ races: ['elf', 'orc'], classes: [cl, cl === 'thief' ? 'warrior' : 'thief'], g: 'M', b: 26 }); run({ races: ['gnome', 'dwarf'], classes: [cl, 'bard'], g: 'F', b: 9 }); }
    return { bad, n };
  }, [classes, QUICK ? [0, 12] : [0, 3, 12, 22, 30]]); ok(!res.bad.length && !errors.length, `${res.n} heróis montados e animados: ${classes.join(', ')} (${((Date.now() - t0) / 1000).toFixed(0)}s)`, [...res.bad.slice(0, 4), ...errors.slice(0, 2)]); await page.close();
}
async function duos() { // Super Munchkin: as duas classes aparecem, e a ordem da escolha não muda nada
  const { page, errors } = await openPage(); const r = await page.evaluate(() => {
    const M = Munchkin, St = M.Stage, bad = [], cl = ['warrior', 'wizard', 'cleric', 'thief', 'bard'], slots = b => Object.fromEntries(M.R.SLOT_KEYS.map(k => [k, { b: ['mount', 'hireling', 'extras'].includes(k) ? 0 : b, on: true }]));
    const look = (classes, b) => { St.apply({ races: ['human'], classes, gender: 'M', twoHanded: false, handLocked: false, slots: slots(b) }); St.tick(.05); let sum = 0; for (const k in St.hero.slots) St.hero.slots[k].item.parts.forEach(p => { const a = p.geo.attributes.position.array; for (let i = 0; i < a.length; i += 97) sum += Math.abs(a[i]); }); return sum; };
    const name = (classes, k) => { M.S.classes = classes; M.render(); M.select(k); return document.querySelector('#inName').textContent; };
    M.S.superMunchkin = true; const pairs = cl.flatMap((c, i) => cl.slice(i + 1).map(d => [[c, d], [d, c]])), zero = cl.map(c => look([c], 0)); for (const [a, z] of pairs) for (const b of [0, 3, 12, 30]) { const p = look(a, b), q = look(z, b); if (!(p > 0) || Math.abs(p - q) > .01) bad.push(`${a} +${b}: ${p} e ${q}`); }
    for (const [a, z] of pairs) for (const k of ['head', 'armor', 'hand1', 'hand2']) if (name(a, k) !== name(z, k)) bad.push(`${a} ${k}: nome muda com a ordem`);
    for (const c of cl.slice(1)) if (!/espada/i.test(name([c, 'warrior'], 'hand1'))) bad.push(`${c} e Guerreiro sem espada`);
    if (new Set(zero.map(v => v.toFixed(2))).size !== 5 || zero.some(v => !v)) bad.push('classe sem traje próprio no Nível 1'); return bad;
  }); ok(!r.length && !errors.length, 'duas classes: 10 combinações iguais nas duas ordens, Guerreiro sempre com espada', [...r.slice(0, 4), ...errors.slice(0, 2)]); await page.close();
}
async function layout() {
  for (const [w, h] of [[428, 926], [393, 852], [375, 667], [360, 640], [320, 568], [1280, 800]]) {
    const { page, errors } = await openPage({ w, h }); const bad = await page.evaluate(async () => {
      const M = Munchkin, app = document.querySelector('#app').getBoundingClientRect(), out = [], vis = e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden', q = s => [...document.querySelectorAll(s)], box = e => e.getBoundingClientRect(), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1, nap = ms => new Promise(r => setTimeout(r, ms)), page_settle = async () => { await nap(80); await Promise.all(document.querySelector('#insp').getAnimations().map(a => a.finished.catch(() => {}))); };
      const inside = (name, sel) => q(sel).filter(vis).forEach(e => { const b = box(e); if (b.left < app.left - 1 || b.right > app.right + 1 || b.top < app.top - 1 || b.bottom > app.bottom + 1) out.push(`${name}: ${e.id || e.className} fora da tela`); if (e.matches('button:not(#sum,#lvlBox)') && (b.width < 29 || b.height < 31)) out.push(`${name}: ${e.id || e.className} pequeno ${b.width | 0}x${b.height | 0}`); }), clip = (name, sel) => q(sel).filter(vis).forEach(e => { if (e.scrollWidth > e.clientWidth + 1) out.push(`${name}: texto cortado em ${e.id || e.className || e.tagName} "${e.textContent.trim().slice(0, 24)}"`); });
      Object.assign(M.S, { level: 19, epic: true, classes: ['warrior'], races: ['halfling'], curse: true }); M.R.SLOT_KEYS.forEach(k => { M.S.slots[k].b = 30; }); M.render(); await nap(120); inside('principal', '#top button,.slot,#dock>button,#hud button,#ids button'); clip('principal', '#hud *,#sum,.cta,#ids span'); const crest = box(document.querySelector('#crest')), sum = box(document.querySelector('#sum')); if (hit({ left: crest.left, right: crest.right, top: crest.top, bottom: crest.bottom - 6 }, sum)) out.push('escudo do poder cobre a soma'); q('.slot').forEach(e => { if (hit(box(e), box(document.querySelector('#hud'))) || hit(box(e), box(document.querySelector('#track')))) out.push('slot ' + e.dataset.k + ' encosta no painel'); });
      for (const k of ['hand1', 'mount', 'hand2']) { M.select(k); await page_settle(); inside('item ' + k, '#insp button'); clip('item ' + k, '#insp button,#insp b'); } M.select(null); M.openFight(); await nap(60); M.S.combat.monster = 120; document.querySelector('[data-c="help+"]').click(); await nap(300); inside('combate', '#fight button'); clip('combate', '#fight button,#fight .side,#tugLabel,#fight .cnt span'); const lab = box(document.querySelector('#tugLabel')), fp = box(document.querySelector('.fp')); if (fp.top - lab.bottom < 120) out.push('combate sem espaço para os personagens: ' + (fp.top - lab.bottom | 0)); M.openFlee(); await nap(300); inside('fuga', '#dice button'); clip('fuga', '#dice button,#dice .cnt span'); if (box(document.querySelector('#dcHost')).height < 120) out.push('dado sem espaço'); document.querySelector('#dcX').click(); document.querySelector('#cbClose').click(); return out;
    }); ok(!bad.length && !errors.length, `layout ${w}x${h}`, [...new Set(bad), ...errors].slice(0, 8)); await page.close();
  }
}
async function offline() {
  const ctx = await browser.newContext(), { page, errors } = await openPage({ ctx }); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(() => caches.keys().then(k => k.length && caches.open(k[0]).then(c => c.keys()).then(k => k.length > 25)), null, { timeout: 20000 }); await ctx.setOffline(true); await page.reload(); await page.waitForFunction(() => window.Munchkin, null, { timeout: 20000 }); ok(await page.evaluate(() => Munchkin.ready.then(() => Munchkin.Stage.ok)), 'abre sem internet, com o 3D'); ok(!errors.filter(e => !/ERR_INTERNET|Failed to load/.test(e)).length, 'offline sem erros', errors); await ctx.close();
}
async function badNet() { // download cortado no meio (é o que o Safari faz ao trocar de versão) e download que nunca chega
  const open = async cut => { const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), n = {}; await page.route('**/assets/*', r => { const f = r.request().url().split('/').pop(); n[f] = (n[f] || 0) + 1; return n[f] <= cut ? r.abort() : r.continue(); }); await page.goto(BASE + 'index.html'); await page.evaluate(() => Munchkin.ready); return page; };
  const a = await open(2); ok(await a.evaluate(() => Munchkin.Stage.ok && document.querySelector('#fail').offsetParent === null), 'download cortado: o 3D tenta de novo e abre'); await a.close();
  const b = await open(99); ok(await b.evaluate(() => !Munchkin.Stage.ok && !!document.querySelector('#failBtn').offsetParent), '3D não chega: aparece o aviso com botão'); await b.click('#lvlPlus'); ok(await text(b, '#lvlNum') === '2', 'o contador funciona sem o 3D'); await b.unroute('**/assets/*'); await Promise.all([b.waitForNavigation(), b.click('#failBtn')]); await b.waitForFunction(() => window.Munchkin); ok(await b.evaluate(() => Munchkin.ready.then(() => Munchkin.Stage.ok && Munchkin.S.level === 2)), 'Tentar de novo abre o 3D sem perder nada'); await b.close();
}
async function deadGL() { // o iPhone entrega um WebGL já morto, ou derruba o que estava em uso
  const open = async dead => { const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await page.addInitScript(dead => { const real = HTMLCanvasElement.prototype.getContext; let n = 0; HTMLCanvasElement.prototype.getContext = function (t, o) { const g = real.call(this, t, o); if (t === 'webgl2' && n++ < dead) g.getExtension('WEBGL_lose_context').loseContext(); return g; }; }, dead); await page.goto(BASE + 'index.html'); await page.evaluate(() => Munchkin.ready); return page; };
  const [a, b] = await Promise.all([open(3), open(99)]);
  ok(await a.evaluate(() => Munchkin.Stage.ok && !document.querySelector('#fail').offsetParent), 'WebGL morto 3 vezes: tenta de novo e abre');
  ok(await b.evaluate(() => !!document.querySelector('#failBtn').offsetParent && /recusas 7/.test(document.querySelector('#fail small').textContent)), 'WebGL nunca liga: aviso com o motivo', await text(b, '#fail')); await b.close();
  const drop = () => a.evaluate(() => { Munchkin.Stage.r.getContext().getExtension('WEBGL_lose_context').loseContext(); }), again = async () => { await Promise.all([a.waitForNavigation(), drop()]); await a.waitForFunction(() => window.Munchkin); await a.evaluate(() => Munchkin.ready); };
  await a.evaluate(() => Munchkin.changeLevel(1)); for (let i = 0; i < 3; i++) await again(); ok(await a.evaluate(() => Munchkin.Stage.ok && !Munchkin.Stage.r.shadowMap.enabled && Munchkin.S.level === 2), 'WebGL cai em uso: volta mais leve, sem perder o nível');
  await drop(); await a.waitForFunction(() => document.querySelector('#failBtn').offsetParent, null, { timeout: 5000 }); ok(true, 'quarta queda seguida para no aviso, sem recarregar para sempre'); await a.close();
}
async function live() { // com o desenho de verdade ligado
  const { page, errors } = await openPage({ live: true, w: 320, h: 568 }); await page.waitForFunction(() => !Munchkin.Stage.thumbs.length, null, { timeout: 20000 }); const px = await page.evaluate(() => { const St = Munchkin.Stage; St.frame(.016); const g = St.r.getContext(), b = new Uint8Array(4), seen = new Set(); for (let i = 1; i < 9; i++) for (let j = 1; j < 9; j++) { g.readPixels(St.r.domElement.width * i / 9, St.r.domElement.height * j / 9, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); seen.add(b.join()); } return seen.size; }); ok(px > 25, 'o palco desenha a cena', px); for (const p of [2, 7, 13, 21, 30]) await page.evaluate(async p => { const St = Munchkin.Stage; if (St.mode !== 'combat') await St.combat(p); await St.setPower(p); }, p); await page.waitForFunction(() => Munchkin.Stage.mon?.kind === 'dragon', null, { timeout: 15000 }); ok(!errors.length, 'monstros carregam e o quadro não quebra', errors); await page.close();
}
try { const only = process.argv.find(a => a.startsWith('--only='))?.slice(7).split(','), T = { rules, badStates, play, layout, offline, badNet, deadGL, live, duos, c1: () => combos(['none', 'warrior']), c2: () => combos(['wizard', 'cleric']), c3: () => combos(['thief', 'bard']) }, l = Object.entries(T).filter(([k]) => !only || only.includes(k)).map(([k, f]) => () => f().catch(e => ok(false, k + ': ' + e.message.split('\n').slice(0, 3).join(' ')))); await Promise.all(Array.from({ length: 3 }, async () => { while (l.length) await l.shift()(); })); }
finally { await browser.close(); server.close(); }
if (failures) { console.error(`\n${failures} falha(s)`); process.exit(1); }
console.log('\nTudo certo.');
