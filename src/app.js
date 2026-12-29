// Interface do app: telas, toques e textos. As contas ficam em rules.js e o 3D em gfx/stage.js.
import { ICONS } from './icons.gen.js'; import { Sfx } from './sfx.js'; import { Stage } from './gfx/stage.js'; import { LIMITS } from './gfx/pace.js'; import { GL } from './gfx/gl.js'; import { tierOf } from './gfx/gear.js'; import { roles } from './gfx/classes.js'; import { mountKind } from './gfx/mounts.js'; import * as R from './rules.js'; import { CARDS, CARD, SETS } from './cards.js';
import { S, RACES, CLASSES, EPIC_RACES, EPIC_CLASSES, SLOT_KEYS, BIG_KEYS, save, saveNow, clone, hasRace, hasClass, maxLevel, killLockAt, isEpic, handLocked, equipTotal, packedCount, bigCount, bigLimit, power, heroCombat, winsNow, steedOn, hirelingOn, steedMod, fleeBase, sgn } from './rules.js';

const $ = s => document.querySelector(s), app = $('#app');
const LN = { x:'M5 5 19 19M19 5 5 19', plus:'M12 4V20M4 12H20', minus:'M4 12H20', chev:'M5 9 12 16 19 9', check:'M4 13 10 19 20 6', pen:'M4 20 5 15 16 4 20 8 9 19Z', male:'M10 9a5.5 5.5 0 1 0 .01 0M14 10 20 4M15 4H20V9', female:'M12 3.5a5.5 5.5 0 1 0 .01 0M12 14.5V21.5M8.5 18.5H15.5', copy:'M9 9H20V20H9ZM5 15H4V4H15V5', undo:'M9 14 4 9 9 4M4 9H14.5a5.5 5.5 0 0 1 0 11H10', share:'M12 15V4M7 8 12 3.5 17 8M5 13V20H19V13', lock:'M6 11H18V20H6ZM8.5 11V8a3.5 3.5 0 0 1 7 0V11' };
const icon = n => LN[n] ? `<svg viewBox="0 0 24 24" class="ln"><path d="${LN[n]}"/></svg>` : `<svg viewBox="0 0 512 512">${ICONS[n] || ''}</svg>`;
const ico = n => `<i>${icon(n)}</i>`;
document.querySelectorAll('[data-i]').forEach(e => { e.innerHTML = icon(e.dataset.i); });
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const buzz = (ms = 12) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));

/* ---------------- nomes ---------------- */
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'], TIER = ['Vazio', 'Rústico', 'Forjado', 'Reforçado', 'Heroico', 'Épico', 'Mítico', 'Lendário'], TIER_AT = [0, 1, 2, 3, 4, 5, 6, 10, 11];
const ITEM = {
  head: { none:'Gorro', warrior:'Elmo', wizard:'Chapéu de mago', cleric:'Mitra', thief:'Capuz', bard:'Chapéu de pena' },
  armor: { none:'Roupa de lenhador', warrior:'Armadura', wizard:'Manto arcano', cleric:'Vestes sagradas', thief:'Traje furtivo', bard:'Gibão' },
  hand1: { none:'Machado', warrior:'Espada', wizard:'Varinha', cleric:'Maça', thief:'Adaga', bard:'Alaúde' },
  two: { none:'Machado de derrubar', warrior:'Montante', wizard:'Cajado', cleric:'Martelo de guerra', thief:'Par de adagas', bard:'Alaúde grande' },
  hand2: { none:'Escudo de madeira', warrior:'Escudo', wizard:'Orbe', cleric:'Escudo sagrado', thief:'Adaga da outra mão', bard:'Pandeiro' },
  mount: { horse:'Cavalo', dragon:'Dragão', panther:'Pantera' },
};
// Super Munchkin: a peça leva o nome das duas classes [cabeça, armadura, mão 1, duas mãos, mão 2]
const DUO = {
  'warrior+wizard': ['Elmo com chapéu de mago', 'Armadura arcana', 'Espada arcana', 'Montante arcano', 'Escudo arcano'], 'cleric+warrior': ['Elmo sagrado', 'Armadura sagrada', 'Espada sagrada', 'Montante sagrado', 'Escudo sagrado'],
  'thief+warrior': ['Capuz de guerra', 'Armadura sombria', 'Espada sombria', 'Montante sombrio', 'Adaga de guerra'], 'bard+warrior': ['Elmo de plumas', 'Armadura de gala', 'Alaúde e espada', 'Alaúde grande e espada', 'Escudo'],
  'cleric+wizard': ['Chapéu sagrado', 'Vestes arcanas', 'Varinha sagrada', 'Cajado sagrado', 'Escudo arcano'], 'thief+wizard': ['Chapéu sombrio', 'Manto sombrio', 'Adaga arcana', 'Par de adagas arcanas', 'Orbe sombrio'],
  'bard+wizard': ['Chapéu de mago com pluma', 'Manto de gala', 'Alaúde e cajado', 'Alaúde grande e cajado', 'Pandeiro'], 'cleric+thief': ['Capuz sagrado', 'Traje sagrado', 'Maça sombria', 'Martelo sombrio', 'Adaga sagrada'],
  'bard+cleric': ['Mitra com pluma', 'Vestes de gala', 'Alaúde e maça', 'Alaúde grande e maça', 'Escudo sagrado'], 'bard+thief': ['Chapéu e máscara', 'Gibão sombrio', 'Alaúde e adaga', 'Alaúde grande e adaga', 'Adaga do cinto'],
};
const itemName = k => {
  const r = roles(S.classes), d = DUO[r.key], staff = r.hand1 === 'wizard' && tierOf(S.slots.hand1.b) >= 4; if (k === 'mount') return ITEM.mount[mountKind(r.mount)]; if (!ITEM[k]) return { boots: 'Botas', extras: 'Acessórios', hireling: 'Seguidor' }[k];
  if (d) return d[k === 'head' ? 0 : k === 'armor' ? 1 : k === 'hand2' ? 4 : S.twoHanded || staff ? 3 : 2]; return k === 'hand1' ? (S.twoHanded || staff ? ITEM.two : ITEM.hand1)[r.hand1] : ITEM[k][r[k]];
};
// o nome que o jogador deu à carta vale mais que o nome automático
const xName = (e, i) => e.n || `Acessório ${i + 1}`;
const slotName = k => k === 'extras' ? (S.slots.extras.list.length === 1 ? xName(S.slots.extras.list[0], 0) : itemName(k)) : S.slots[k].n || itemName(k);
const SLOT_ICON = { head:'barbute', armor:'breastplate', boots:'boots', hand1:'broadsword', hand2:'shield', extras:'gem-pendant', mount:'horse-head', hireling:'backpack' };
const LAYOUT = { colL: ['head', 'armor', 'boots', 'mount'], colR: ['hand1', 'hand2', 'extras', 'hireling'] };
const cname = (d, g = S.gender) => g === 'F' ? d.f : d.n;

/* ---------------- avisos ---------------- */
let toastT; function toast(html, ms = 2300) { $('#toast')?.remove(); const t = el('div', '', html); t.id = 'toast'; app.append(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), ms); }
const rel = e => { const r = e.getBoundingClientRect(), a = app.getBoundingClientRect(); return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height, W: a.width, H: a.height }; };
// subiu de nível: o número novo aparece grande no palco, com a coluna de luz do 3D atrás
function levelBanner(n) { if (n >= maxLevel()) return; $('#lvlUp')?.remove(); const d = el('div', '', `<small>Subiu de nível</small><b>${n}</b>`); d.id = 'lvlUp'; $('#stage').append(d); $('#nameTag').classList.add('away'); setTimeout(() => { d.remove(); $('#nameTag').classList.remove('away'); }, 1900); }
function floatText(e, txt, cls = '') { const r = rel(e), d = el('div', 'flo ' + cls); d.textContent = txt; d.style.left = Math.max(40, Math.min(r.W - 40, r.x + r.w / 2)) + 'px'; d.style.top = r.y + 6 + 'px'; app.append(d); setTimeout(() => d.remove(), 1150); }
let tip, tipT; function hideTip() { tip?.remove(); tip = null; }
function showTip(anchor, html, actions) {
  hideTip(); const r = rel(anchor); tip = el('div', 'tip', html); (actions || []).forEach(a => { const b = el('button', a.red ? 'red' : '', a.label); b.disabled = !!a.off; b.onclick = () => { hideTip(); a.fn(); }; tip.append(b); }); app.append(tip);
  const w = tip.offsetWidth, h = tip.offsetHeight, x = Math.min(r.W - w - 10, Math.max(10, r.x + r.w / 2 - w / 2)); let y = r.y - h - 13; if (y < 50) { y = r.y + r.h + 13; tip.classList.add('below'); } tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.style.setProperty('--ax', Math.min(w - 20, Math.max(20, r.x + r.w / 2 - x)) + 'px');
  clearTimeout(tipT); tipT = setTimeout(hideTip, actions ? 9000 : 5200);
}
document.addEventListener('pointerdown', e => { if (tip && !e.target.closest('.tip')) hideTip(); }, true);
const bump = e => { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); };
// números rolam até o valor novo (nível, poder, combate), como num placar; texto comum só troca
const setTxt = (e, v) => { v = String(v); const goal = e.dataset.goal ?? e.textContent; if (goal === v) return; const had = e.textContent !== '', a = parseInt(e.textContent, 10), b = parseInt(v, 10); e.dataset.goal = v; cancelAnimationFrame(e._roll);
  if (!had || !/^-?\d+$/.test(v) || !/^-?\d+$/.test(e.textContent) || Math.abs(b - a) < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) { e.textContent = v; if (had) bump(e); return; }
  const t0 = performance.now(), T = Math.min(520, 240 + Math.abs(b - a) * 12), f = now => { const u = Math.min(1, (now - t0) / T), k = 1 - (1 - u) ** 3; e.textContent = String(Math.round(a + (b - a) * k)); if (u < 1) e._roll = requestAnimationFrame(f); else { e.textContent = v; bump(e); } }; e._roll = requestAnimationFrame(f); };
// segurar o botão repete
function hold(btn, fn) { let t, n; const stop = () => { clearTimeout(t); t = 0; }; btn.addEventListener('pointerdown', e => { if (btn.disabled) return; e.preventDefault(); n = 0; fn(); const again = () => { if (btn.disabled || ++n > 60) return stop(); fn(); t = setTimeout(again, n > 6 ? 70 : 130); }; t = setTimeout(again, 420); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(v => btn.addEventListener(v, stop)); btn.addEventListener('click', e => { if (e.detail === 0) fn(); }); }

/* ---------------- telas ---------------- */
const isOpen = id => !$('#' + id).classList.contains('hidden');
function open(id) { hideTip(); $('#' + id).classList.remove('hidden'); sync(); }
function close(id) { hideTip(); if (document.activeElement?.blur) document.activeElement.blur(); $('#' + id).classList.add('hidden'); if (id === 'win') Stage.slot = null; sync(); }
function sync() {
  Stage.glory = isOpen('win'); app.classList.toggle('battle', ['fight', 'dice', 'coin', 'win'].some(isOpen)); $('#fight').style.visibility = isOpen('dice') ? 'hidden' : ''; Stage.host = isOpen('dice') ? $('#dcHost') : isOpen('coin') ? $('#coHost') : null;
  Stage.paused = ['pick', 'duplas', 'name', 'menu', 'resumo'].some(isOpen); area();
}
document.addEventListener('click', e => { const c = e.target.closest('[data-close]'); if (c) { Sfx.play('tap'); close(c.dataset.close); return; } if (e.target.classList.contains('ovl')) close(e.target.id); });
// diz ao palco qual faixa da tela está livre para o herói
function area() { // mede onde cada painel vai PARAR, sem o deslocamento da animação de entrada
  const a = app.getBoundingClientRect(), y = e => { const el = $(e), r = el.getBoundingClientRect(); let t = 0; for (let n = el; n && n !== app; n = n.parentElement) { const m = getComputedStyle(n).transform; if (m && m !== 'none') t += new DOMMatrix(m).m42; } return { top: r.top - t, bottom: r.bottom - t }; }; let top = y('#track').bottom - a.top + 50, bottom = y('#crest').top - a.top + 9, side = a.width < 400 ? 74 : 82;
  if (isOpen('fight') || isOpen('dice')) { const f = $('#fight'), v = f.classList.contains('hidden'); if (!v) { top = y('#tugLabel').bottom - a.top + 14; bottom = y('.fp').top - a.top - 10; } } else if (isOpen('win')) { side = 10; top = y('.wt').bottom - a.top + 18; bottom = y('#win .dp').top - a.top - 14; } else if (selected) bottom = y('#dock').top - a.top + 6;
  Stage.setArea({ top, bottom, side, w: a.width, h: a.height, floor: a.height }); clearTimeout(floorT);
  // painel parado e opaco: o palco deixa de desenhar o que está atrás dele
  floorT = setTimeout(() => { const f = ['dice', 'coin', 'win'].some(isOpen) ? null : isOpen('fight') ? '.fp' : selected ? '#insp' : '#dock'; if (f) Stage.setArea({ floor: Math.ceil(y(f).top - a.top + (f === '#dock' ? 46 : 26)) }); }, 520);
}
let floorT = 0; document.addEventListener('pointerdown', () => Stage.pace?.wake(), { passive: true, capture: true });

/* ---------------- slots ---------------- */
let selected = null; const slotEls = {};
function buildSlots() {
  Object.entries(LAYOUT).forEach(([col, keys]) => keys.forEach(k => { const b = el('button', 'slot', '<canvas width="180" height="180"></canvas><i></i><span class="t"></span><span class="f"></span><span class="v"></span>'); b.dataset.k = k; b.onclick = () => { buzz(8); Sfx.play('tap'); select(selected === k ? null : k); }; $('#' + col).append(b); slotEls[k] = b; }));
}
function select(k) { if (k !== selected) { xSel = 0; if (document.activeElement === $('#inNameIn')) $('#inNameIn').blur(); } selected = k; hideTip(); app.classList.toggle('item', !!k); $('#insp').setAttribute('aria-hidden', !k); if (k) { $('#insp').style.minHeight = $('#dock').offsetHeight + 'px'; renderInsp(); } Stage.focus(k && !(k === 'mount' && !steedOn()) && !(k === 'hireling' && !hirelingOn()) ? k : null); renderSlots(); area(); }
function renderSlots() {
  const cfg = visual(); SLOT_KEYS.forEach(k => {
    const e = slotEls[k], s = S.slots[k], lock = k === 'hand2' && handLocked(), t = lock ? 0 : tierOf(s.b); e.dataset.tier = t; e.className = 'slot' + (t ? '' : ' empty') + (s.b > 0 && !s.on ? ' packed' : '') + (lock ? ' locked' : '') + (selected === k ? ' sel' : ''); const mi = { horse:'horse-head', dragon:'dragon-head', panther:'saber-toothed-cat-head' }[mountKind(roles(S.classes).mount)];
    const ic = lock ? 'two-handed-sword' : k === 'mount' ? mi : SLOT_ICON[k], i = e.querySelector('i'), n = t && !app.classList.contains('no3d') ? '' : ic; if (i.dataset.n !== n) { i.dataset.n = n; i.innerHTML = n && icon(n); } e.querySelector('.v').textContent = '+' + s.b; e.querySelector('.t').textContent = ROMAN[t]; e.querySelector('.f').innerHTML = (s.b > 0 && !s.on ? icoS('knapsack') : '') + (s.b > 0 && s.big ? icoS('weight') : ''); e.setAttribute('aria-label', `${slotName(k)}: ${s.b ? '+' + s.b : 'vazio'}`);
    const cv = e.querySelector('canvas'); if (!t) cv.classList.remove('ready'); if (Stage.ok) Stage.itemThumb(cv, k, lock ? { ...cfg, slots: { ...cfg.slots, hand2: { b: 0 } } } : { ...cfg, slots: { ...cfg.slots, [k]: { ...s, on: true } } });
  });
}
const icoS = ico;
let xSel = 0; // acessório escolhido no painel
const xCur = () => { const l = S.slots.extras.list; xSel = Math.max(0, Math.min(l.length - 1, xSel)); return l[xSel]; };
function changeItem(d) {
  const k = selected, s = S.slots[k]; if (!k) return; const was = s.b;
  if (k === 'extras') { if (!s.list.length) { if (d < 0) return; s.list.push({ n: '', b: 0 }); xSel = 0; } const e = xCur(), eb = e.b; e.b = Math.max(0, Math.min(R.EXTRA_MAX, e.b + d)); if (e.b === eb) return; R.syncExtras(); } else s.b = Math.max(0, Math.min(30, s.b + d));
  if (s.b === was) return; buzz();
  if (d > 0) { s.on = true; Sfx.play('equip'); if (tierOf(s.b) !== tierOf(was)) { if (was) { toast(`${esc(slotName(k))} evoluiu: Grau ${ROMAN[tierOf(s.b)]}, ${TIER[tierOf(s.b)]}`); setTimeout(() => Sfx.play('tier'), 160); Sfx.sample('impact', .35, 1.5); } Stage.react('equip'); forgeK = [k, !!was]; } } else { Sfx.play('unequip'); if (!s.b) { s.on = true; s.big = false; if (k === 'mount') s.flee = 0; } }
  if (k === 'mount' || k === 'hireling') Stage.focus(s.b ? k : null); render(); if (forgeK) { const [fk, big] = forgeK; forgeK = null; setTimeout(() => Stage.forge(fk, big), 40); }
}
let forgeK = null;
function renderInsp() {
  const k = selected; if (!k) return; const s = S.slots[k], t = tierOf(s.b), p = $('#insp'), lock = k === 'hand2' && handLocked(); p.dataset.tier = t; const xl = k === 'extras' ? s.list : null, xe = xl && xCur(), nIn = $('#inNameIn');
  $('#inName').textContent = xl ? (xe ? xName(xe, xSel) : itemName(k)) : slotName(k); if (document.activeElement !== nIn) { nIn.value = xl ? (xe ? xe.n : '') : s.n; nIn.placeholder = xl ? `Acessório ${xSel + 1}` : itemName(k); }
  $('#inTier').textContent = xl ? (xl.length > 1 ? `${xl.length} acessórios somam +${s.b}` : 'Anéis, colares e o resto') : t ? `Grau ${ROMAN[t]} · ${TIER[t]}` : 'Espaço vazio';
  const lh = $('#inList'); lh.classList.toggle('hidden', !xl); $('#inPips').classList.toggle('hidden', !!xl); if (xl) { lh.innerHTML = ''; xl.forEach((e, i) => { const b = el('button', 'chip xa' + (i === xSel ? ' sel' : ''), `<span>${esc(xName(e, i))}</span><b>+${e.b}</b>`); b.onclick = () => { buzz(8); Sfx.play('tap'); xSel = i; renderInsp(); }; lh.append(b); }); if (xe) { const r = el('button', 'chip xr', ico('x')); r.setAttribute('aria-label', 'Tirar este acessório'); r.onclick = () => { buzz(); Sfx.play('unequip'); xl.splice(xSel, 1); xSel = Math.max(0, xSel - 1); R.syncExtras(); if (!s.b) { s.on = true; s.big = false; } render(); }; lh.append(r); } if (xl.length < R.EXTRAS_MAX && (!xe || xe.b > 0 || xe.n)) { const a = el('button', 'chip xn', ico('plus') + '<span>Acessório</span>'); a.onclick = () => { buzz(8); Sfx.play('tap'); xl.push({ n: '', b: 1 }); xSel = xl.length - 1; R.syncExtras(); s.on = true; Sfx.play('equip'); render(); lh.scrollLeft = 9999; }; lh.append(a); } }
  const cb = xl ? (xe ? xe.b : 0) : s.b;
  $('#inPips').innerHTML = Array.from({ length: 7 }, (_, i) => { const a = TIER_AT[i + 1], b = TIER_AT[i + 2]; return `<span><u style="transform:scaleX(${Math.max(0, Math.min(1, (s.b - a + 1) / (b - a)))})"></u></span>`; }).join(''); setTxt($('#inVal'), cb ? '+' + cb : '0');
  p.querySelectorAll('.stp').forEach(b => { b.disabled = +b.dataset.n < 0 ? cb <= 0 : cb >= 30; }); const h = $('#inTog'); h.innerHTML = ''; const tg = (ic, lb, on, fn, off) => { const b = el('button', 'tg' + (on ? ' on' : ''), ico(ic) + `<span>${lb}</span>`); b.disabled = !!off; b.onclick = () => { buzz(); Sfx.play('tap'); fn(); render(); }; h.append(b); };
  tg('knapsack', s.on ? 'Na mochila' : 'Está na mochila', !s.on, () => { s.on = !s.on; if (k === 'mount' || k === 'hireling') Stage.focus(s.on ? k : null); }, !s.b);
  if (BIG_KEYS.includes(k)) tg('weight', 'Item Grande', s.big, () => { s.big = !s.big; if (s.big && bigCount() > bigLimit()) toast(`Só dá para carregar ${bigLimit()} Item${bigLimit() > 1 ? 's' : ''} Grande${bigLimit() > 1 ? 's' : ''}. O Anão carrega quantos quiser.`); }, !s.b);
  if (k === 'mount') tg('footsteps', s.walk ? 'A pé' : 'Descer', !!s.walk, () => { s.walk = !s.walk; }, !s.b || !s.on); // desce e a montaria segue ao lado: o bônus continua valendo
  if (k === 'hand1') tg('two-handed-sword', 'Duas Mãos', S.twoHanded, () => { S.twoHanded = !S.twoHanded; });
  if (k === 'mount') { const f = el('div', 'tg fl', `<span>Fuga</span><button aria-label="Menos">−</button><b>${sgn(s.flee)}</b><button aria-label="Mais">+</button>`); f.querySelectorAll('button').forEach((b, i) => { b.disabled = !s.b; b.onclick = () => { s.flee = Math.max(-3, Math.min(3, s.flee + (i ? 1 : -1))); buzz(8); Sfx.play('tap'); render(); }; }); h.append(f); }
  if (lock) h.innerHTML = '<div class="tg txt">Mão ocupada pela arma de Duas Mãos. O bônus deste item não conta agora.</div>';
}
document.querySelectorAll('#insp .stp').forEach(b => hold(b, () => changeItem(+b.dataset.n)));
// dar nome à carta: toque no nome do item
const nameEdit = on => { $('#insp .in-t').classList.toggle('edit', on); if (on) { const n = $('#inNameIn'); n.focus(); n.select(); } };
$('#inNameBtn').onclick = () => { buzz(8); Sfx.play('tap'); if (selected === 'extras' && !S.slots.extras.list.length) { S.slots.extras.list.push({ n: '', b: 0 }); xSel = 0; } nameEdit(true); };
$('#inNameIn').oninput = e => { const k = selected; if (!k) return; const v = e.target.value.replace(/\s+/g, ' ').trimStart().slice(0, 24); if (k === 'extras') { const x = xCur(); if (x) x.n = v; } else S.slots[k].n = v; renderInsp(); renderSlots(); save(); };
$('#inNameIn').onblur = () => { const k = selected; if (k) { if (k === 'extras') { const x = xCur(); if (x) x.n = x.n.trim(); } else S.slots[k].n = S.slots[k].n.trim(); } nameEdit(false); if (k) { renderSlots(); chips(); save(); } }; // sem refazer o painel: o toque que tirou o foco ainda precisa achar o botão
$('#inOk').onclick = $('#inX').onclick = () => { $('#inNameIn').blur(); buzz(8); Sfx.play('tap'); select(null); };
$('#stage').addEventListener('click', () => {});

/* ---------------- principal ---------------- */
let lastLevel = null;
const visual = () => ({ races: S.races.slice(0, 2), classes: S.classes.slice(0, 2), gender: S.gender, twoHanded: S.twoHanded, handLocked: handLocked(), slots: clone(S.slots) });
const displayName = () => S.heroName || (S.me >= 0 && S.players[S.me] ? S.players[S.me].name : '');
function render() {
  const mx = maxLevel(), lk = killLockAt(); setTxt($('#lvlNum'), S.level); $('#lvlCap').textContent = isEpic() ? 'Épico' : 'Nível'; const tr = $('#track'); if (tr.childElementCount !== mx + 1) tr.innerHTML = '<span></span>'.repeat(mx) + ico('crown'); [...tr.children].forEach((e, i) => { if (i < mx) e.className = (i < S.level ? 'on' : '') + (i === S.level - 1 ? ' now' : '') + (S.epic && i >= 9 ? ' ep' : ''); }); tr.classList.toggle('full', S.level >= mx);
  const lp = $('#lvlPlus'), locked = S.level >= lk && S.level < mx; lp.classList.toggle('lock', locked); lp.classList.toggle('go', !locked); lp.firstElementChild.innerHTML = icon(locked ? 'lock' : 'plus'); lp.disabled = S.level >= mx; $('#lvlMinus').disabled = S.level <= 1;
  const nt = $('#notice'); nt.classList.toggle('hidden', !locked); if (locked) nt.innerHTML = ico('daemon-skull') + `Nível ${S.level + 1} só matando monstro`;
  if (S.epic && lastLevel !== null) { if (lastLevel < 10 && S.level >= 10 && S.level < mx) setTimeout(() => toast('Você ficou <b>Épico</b>! Poderes épicos liberados.', 2600), 300); if (lastLevel >= 10 && S.level < 10) setTimeout(() => toast('Caiu para o Nível 9: perdeu o Épico.'), 300); } lastLevel = S.level;
  const st = S.stats; st.maxPow = Math.max(st.maxPow, power()); st.maxLvl = Math.max(st.maxLvl, S.level); $('#btnUndo').disabled = !R.canUndo();
  setTxt($('#powNum'), power()); $('#crest').classList.toggle('cursed', S.curse); const pk = packedCount(); $('#sum').innerHTML = `Nível <b>${S.level}</b> + Itens <b>${equipTotal()}</b>${S.curse ? ' − Maldição <b>5</b>' : ''}${pk ? ` ${ico('knapsack')}<b>${pk}</b>` : ''}`;
  const g = $('#btnGender'); g.classList.toggle('f', S.gender === 'F'); g.firstElementChild.innerHTML = icon(S.gender === 'F' ? 'female' : 'male'); g.lastElementChild.textContent = S.gender === 'F' ? 'Mulher' : 'Homem'; const c = $('#btnCurse'); c.classList.toggle('on', S.curse); c.lastElementChild.textContent = S.curse ? '−5 ativo' : 'Maldição';
  $('#raceName').textContent = S.races.map(r => cname(RACES[r])).join(' e '); $('#className').textContent = S.classes.map(r => cname(CLASSES[r])).join(' e '); $('#teamTxt').textContent = S.myTeam ? (S.myTeam.b ? `${S.myTeam.a} e ${S.myTeam.b}` : `${S.myTeam.a} (solo)`) : 'Sem dupla';
  renderSlots(); renderInsp(); chips(); renderName(); Stage.update(visual()); if (Stage.ok) { Stage.portrait($('#raceBtn canvas'), { races: S.races.slice(0, 2), classes: ['none'], gender: S.gender }); $('#classBtn').querySelectorAll('canvas').forEach((c, i) => { c.parentElement.classList.toggle('hidden', !S.classes[i]); if (S.classes[i]) Stage.emblem(c, S.classes[i]); }); } $('#raceBtn .med').dataset.k = S.races[0]; $('#classBtn').querySelectorAll('.med').forEach((m, i) => { m.dataset.k = S.classes[i] || ''; }); $('#classBtn').classList.toggle('duo', S.classes.length > 1); save();
}
function renderName() { const t = $('#nameTag'), n = displayName(); t.classList.toggle('empty', !n); t.innerHTML = n ? `<u>${S.level}</u><b>${esc(n)}</b>` : 'Dar um nome'; }
const chip = (host, ic, lb, cls, fn) => { const b = el('button', 'chip ' + cls, ico(ic) + `<span>${lb}</span>`); b.onclick = () => { buzz(8); fn(b); }; host.append(b); return b; };
function chips() {
  const h = $('#chips'), x = h.scrollLeft; h.innerHTML = ''; const ep = isEpic();
  const add = (ids, src, cls, base) => ids.forEach(id => (src[id].b || src[id]).forEach(([ic, lb, txt, act, key]) => { if (ep && !base && R.EPIC_REPLACES.includes(key)) return; chip(h, ic, lb, cls + (act ? ' act2' : ''), b => showTip(b, base ? txt : `<b>${cname((src === RACES ? RACES : CLASSES)[id])}.</b> ${txt}`, act ? ACTS[act]() : null)); }));
  if (ep) { chip(h, 'dragon-head', 'Épico', 'epic', b => showTip(b, '<b>Épico (Nível 10 a 19):</b> ao abrir a porta, vire <b>2 cartas</b> e resolva nesta ordem: 1) Maldições e Armadilhas; 2) as outras (Raça e Classe já valem antes da luta); 3) Salas (a 2ª vai pra mão); 4) Monstros e bônus: 2 monstros = luta contra os dois; bônus sem monstro vai pra mão. Caiu para o Nível 9? Perde o Épico.')); add(S.races, EPIC_RACES, 'epic', 1); add(S.classes, EPIC_CLASSES, 'epic', 1); if (S.slots.mount.b > 0) chip(h, 'horse-head', 'Montaria: +1 Grande', 'epic', b => showTip(b, '<b>Montaria Épica:</b> carrega +1 Item Grande. Se perder o Épico com esse item a mais, descarte 1 Item Grande.')); }
  const plainR = S.races[0] === 'human', plainC = S.classes[0] === 'none'; if (!plainR || (plainC && !ep)) add(S.races, RACES, ''); if (!plainC) add(S.classes, CLASSES, 'c');
  if (S.halfBreed && S.races.length === 1 && S.races[0] !== 'human') { const n = RACES[S.races[0]].n; chip(h, 'dna1', 'Só vantagens', '', b => showTip(b, `<b>Meio-Sangue com 1 raça:</b> todas as vantagens de ${n} e nenhuma desvantagem. Monstros não ganham bônus contra você por ser ${n}.`)); }
  if (S.superMunchkin && S.classes.length === 1 && S.classes[0] !== 'none') { const n = CLASSES[S.classes[0]].n; chip(h, 'domino-mask', 'Só vantagens', 'c', b => showTip(b, `<b>Super Munchkin com 1 classe:</b> todas as vantagens de ${n} e nenhuma desvantagem. Monstros não ganham bônus contra você por ser ${n}.`)); }
  const n = bigCount(), lim = bigLimit(); if (n) { const over = n > lim; const c = chip(h, 'weight', over ? `${n} Grandes: passou do limite` : `${n} Item${n > 1 ? 's' : ''} Grande${n > 1 ? 's' : ''}`, over ? 'warn' : '', b => showTip(b, over ? `<b>${n} Itens Grandes!</b> Só dá para carregar ${lim}${lim > 1 ? ' (poderes Épicos)' : ''}, a não ser que você seja Anão. Alguns Seguidores carregam +1 Grande. Montaria não conta.` : hasRace('dwarf') ? '<b>Anão:</b> carrega quantos Itens Grandes quiser.' : `<b>${n} de ${lim}</b> Item${lim > 1 ? 's' : ''} Grande${lim > 1 ? 's' : ''}. Montaria não conta.`)); if (over) h.prepend(c); } h.scrollLeft = x;
}
function winCheck(ms = 900) { if (S.level >= maxLevel()) setTimeout(() => { if (!S.stats.t1) { S.stats.t1 = Date.now(); saveNow(); } $('#winStats').innerHTML = statsHtml(); $('#winTitle').textContent = `Nível ${maxLevel()}`; $('#winWho').textContent = displayName() ? `${displayName()} venceu o Munchkin!` : 'Você venceu o Munchkin!'; open('win'); Sfx.play('fanfare'); if (Stage.ok) { Stage.coins.rain(60); Stage.react('cheer'); } }, ms); }
function changeLevel(d) {
  buzz(); if (d > 0 && S.level >= maxLevel()) return;
  if (d > 0 && S.level >= killLockAt()) { const nx = S.level + 1; bump($('#lvlNum')); if (hasRace('elf')) { showTip($('#lvlPlus'), `Nível ${nx} só matando monstro. Mas o nível que o <b>Elfo</b> ganha ajudando alguém a matar também vale!`, [{ label: `Ajudei a matar: Nível ${nx}`, fn: elfHelp }]); return; } Sfx.play('unequip'); toast(`Nível ${nx} só matando um monstro!`); return; }
  const n = Math.min(maxLevel(), Math.max(1, S.level + d)); if (n === S.level) return; S.level = n; Sfx.play(d > 0 ? 'up' : 'down'); if (d > 0) Sfx.sample('level', .35); Stage.react(d > 0 ? 'level' : 'sad'); if (d > 0) levelBanner(n); floatText($('#lvlNum'), d > 0 ? '+1' : '−1', d > 0 ? '' : 'neg'); render();
}
// Elfo: o nível ganho ajudando a matar vale até para o último nível
function elfHelp() { if (!hasRace('elf') || busy || S.level >= maxLevel()) return; buzz(30); S.level++; Sfx.play('up'); Sfx.sample('level', .35); Stage.react('level'); levelBanner(S.level); floatText($('#lvlNum'), '+1'); render(); winCheck(); }
$('#lvlPlus').onclick = () => changeLevel(1); $('#lvlMinus').onclick = () => changeLevel(-1);
$('#lvlBox').onclick = () => { buzz(8); const mx = maxLevel(); showTip($('#lvlBox'), (S.level >= mx ? `Nível ${mx}: vitória!` : S.level >= killLockAt() ? `Nível ${S.level + 1} só matando monstro.` : `Nível ${S.level} de ${mx}.`) + (S.epic ? (isEpic() ? ' Você é <b>Épico</b> do 10 ao 19.' : ' No Nível 10 você vira <b>Épico</b>.') : '')); };
const itemLines = () => SLOT_KEYS.flatMap(k => { const s = S.slots[k]; if (!s.b || !R.slotCounts(k)) return []; return k === 'extras' ? s.list.filter(e => e.b).map((e, i) => `${esc(xName(e, s.list.indexOf(e)))} +${e.b}`) : [`${esc(slotName(k))} +${s.b}`]; });
$('#crest').onclick = $('#sum').onclick = () => { buzz(8); const pk = packedCount(), il = itemLines(); showTip($('#crest'), `Nível ${S.level} + itens ${equipTotal()}${S.curse ? ' − maldição 5' : ''} = <b>${power()}</b>${il.length ? `<br><small class="il">${il.join(' · ')}</small>` : ''}${pk ? `<br>${pk} ${pk > 1 ? 'itens guardados' : 'item guardado'} na mochila não ${pk > 1 ? 'contam' : 'conta'}.` : ''}`); };
const flip = () => { S.gender = S.gender === 'M' ? 'F' : 'M'; };
$('#btnGender').onclick = () => { buzz(); Sfx.play('tap'); flip(); render(); };
let curseAt = 0;
$('#btnCurse').onclick = () => {
  buzz([20, 40, 20]); if (!S.curse) { Sfx.play('curse'); flip(); S.curse = true; S.stats.curses++; curseAt = Date.now(); toast('<b>Maldição!</b> Sexo trocado e −5 no próximo combate.<small>A troca fica. Toque de novo em 5 segundos para desfazer.</small>', 3600); render(); setTimeout(() => Stage.react('curse'), 650); return; }
  if (Date.now() - curseAt < 5000) { flip(); S.stats.curses = Math.max(0, S.stats.curses - 1); toast('Maldição desfeita.'); } else toast('−5 removido. O sexo continua trocado.'); S.curse = false; curseAt = 0; Sfx.play('ok'); render();
};

/* ---------------- desfazer ---------------- */
function undo() {
  if (busy || rolling || coinBusy || isOpen('dice')) return; buzz(); const lv = S.level, pw = power(), it = equipTotal();
  if (document.activeElement?.blur) document.activeElement.blur(); if (!R.undo()) { toast('Nada para desfazer.'); return; }
  lastLevel = null; curseAt = 0; arm = null; Sfx.play('unequip'); if (isOpen('win') && S.level < maxLevel()) close('win');
  if (selected === 'mount' || selected === 'hireling') Stage.focus(S.slots[selected].b && S.slots[selected].on ? selected : null); render(); if (isOpen('fight')) renderFight();
  toast('<b>Desfeito.</b>' + (S.level !== lv ? ` Nível ${lv} → ${S.level}` : power() !== pw ? ` Poder ${pw} → ${power()}` : equipTotal() !== it ? ` Itens ${it} → ${equipTotal()}` : ''));
}
$('#btnUndo').onclick = undo;

/* ---------------- resumo da partida ---------------- */
const dur = ms => { const m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60); return h ? `${h}h${String(m % 60).padStart(2, '0')}` : `${m} min`; };
const statList = () => { const t = S.stats; return [['crossed-swords', 'Monstros vencidos', t.wins], ['death-skull', 'Mortes', t.deaths], ['run', 'Fugas', t.flees], ['evil-moon', 'Maldições', t.curses], ['crown', 'Maior Poder', t.maxPow], ['sands-of-time', 'Duração', dur((t.t1 || Date.now()) - t.t0)]]; };
const statsHtml = () => statList().map(([ic, lb, v]) => `<div class="st">${ico(ic)}<b>${v}</b><small>${lb}</small></div>`).join('');
const statsText = () => { const n = displayName(); return ['*RESUMO DA PARTIDA DE MUNCHKIN*', '', `${n ? n + ', ' : ''}${S.races.map(r => cname(RACES[r])).join(' e ')} ${S.classes.map(c => cname(CLASSES[c])).join(' e ')}`, `Nível ${S.level} de ${maxLevel()}${S.level >= maxLevel() ? ': VITÓRIA!' : ''}`, '', ...statList().map(([, lb, v]) => `${lb}: ${v}`)].join('\n'); };
function resumo() { $('#rsStats').innerHTML = statsHtml(); $('#rsHint').classList.toggle('hidden', !S.stats.part); $('#rsWa').href = 'https://wa.me/?text=' + encodeURIComponent(statsText()); }
$('#mStats').onclick = () => { buzz(); Sfx.play('tap'); close('menu'); resumo(); open('resumo'); }; $('#rsWa').addEventListener('pointerdown', resumo);
$('#rsCopy').onclick = async () => { const t = statsText(); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (_) {} toast(ok ? 'Copiado. É só colar no grupo.' : 'Não deu para copiar neste aparelho.'); };

/* ---------------- raça e classe ---------------- */
let kind = 'race';
function openPick(k) { kind = k; buzz(8); Sfx.play('tap'); select(null); $('#pickGrid').innerHTML = ''; renderPick(); open('pick'); $('#pick .sheet').scrollTop = 0; }
function renderPick() {
  const race = kind === 'race', data = race ? RACES : CLASSES, sel = race ? S.races : S.classes, multi = race ? S.halfBreed : S.superMunchkin, g = $('#pickGrid'); $('#pickTitle').textContent = race ? 'Raça' : 'Classe'; $('#pickTogT').textContent = race ? 'Meio-Sangue' : 'Super Munchkin'; $('#pickTogS').textContent = race ? 'Escolha 1 ou 2 raças' : 'Escolha 1 ou 2 classes'; $('#pickTog').classList.toggle('on', multi);
  if (!g.childElementCount) Object.entries(data).forEach(([id, d]) => { const b = el('button', 'pc', `<canvas width="330" height="385"></canvas><em>${d.exp}</em><b>${cname(d)}</b>`); b.dataset.id = id; b.onclick = () => pick(id); g.append(b); if (Stage.ok) race ? Stage.portrait(b.firstChild, { races: [id], classes: ['none'], gender: S.gender }) : Stage.portrait(b.firstChild, { races: S.races.slice(0, 1), classes: [id], gender: S.gender, slots: Object.fromEntries(['head', 'armor', 'boots', 'hand1', 'hand2'].map(k => [k, { b: 4, on: true }])) }, true); });
  [...g.children].forEach(b => { const i = sel.indexOf(b.dataset.id); b.classList.toggle('sel', i >= 0); b.querySelector('u')?.remove(); if (i >= 0 && multi) b.append(el('u', '', i + 1)); });
  $('#pickInfo').innerHTML = sel.flatMap(id => data[id].b.map(([ic, t, x]) => `<div class="pw">${ico(ic)}<span><b>${t}</b>${x}</span></div>`)).join('');
}
function pick(id) {
  buzz(); Sfx.play('equip'); const race = kind === 'race', key = race ? 'races' : 'classes', multi = race ? S.halfBreed : S.superMunchkin, def = race ? 'human' : 'none'; let sel = S[key].slice();
  if (!multi) sel = [id]; else { if (sel.includes(id)) sel = sel.filter(x => x !== id); else if (id === def) sel = [def]; else { sel = sel.filter(x => x !== def); sel.push(id); if (sel.length > 2) sel.shift(); } if (!sel.length) sel = [def]; } S[key] = sel; render(); renderPick();
}
$('#raceBtn').onclick = () => openPick('race'); $('#classBtn').onclick = () => openPick('class');
$('#pickTog').onclick = () => { buzz(); Sfx.play('tap'); if (kind === 'race') { S.halfBreed = !S.halfBreed; if (!S.halfBreed) S.races = S.races.slice(0, 1); } else { S.superMunchkin = !S.superMunchkin; if (!S.superMunchkin) S.classes = S.classes.slice(0, 1); } render(); renderPick(); };

/* ---------------- combate ---------------- */
let busy = false;
function openFight() { if (busy) return; buzz(); Sfx.play('tap'); Sfx.sample('dash', .4); select(null); renderFight(); open('fight'); Stage.combat(monLook()); area(); }
function renderFight() {
  const c = S.combat, me = heroCombat(), mo = R.syncMonster(), d = me - mo, win = winsNow(), card = R.monCard(), cb = R.cardBonus(); $('#fight .me small').textContent = displayName() || 'Você'; setTxt($('#cbHero'), me); setTxt($('#cbMon'), mo); setTxt($('#cbHelp'), c.helper); setTxt($('#cbMod'), sgn(c.mod)); const p = 50 + 44 * Math.tanh(d / 6); $('#tugFill').style.width = p + '%'; $('#tugKnot').style.left = p + '%';
  const l = $('#tugLabel'); l.className = win ? 'win' : 'lose'; const need = -d + (hasClass('warrior') ? 0 : 1); l.textContent = win ? (d ? `Vencendo por ${d}` : 'Empate: o Guerreiro vence') : need === 1 ? 'Falta 1 para vencer' : `Faltam ${need} para vencer`;
  $('#cbBreak').innerHTML = `Nível <b>${S.level}</b> + Itens <b>${equipTotal()}</b>${c.helper ? ` + Ajudante <b>${c.helper}</b>` : ''}${c.mod ? ` ${c.mod > 0 ? '+' : '−'} Bônus <b>${Math.abs(c.mod)}</b>` : ''}${S.curse ? ' − Maldição <b>5</b>' : ''}` + (c.boost || cb.length ? `<span class="mo">Monstro: Nível <b>${c.lvl}</b>${c.boost ? ` ${c.boost > 0 ? '+' : '−'} Reforço <b>${Math.abs(c.boost)}</b>` : ''}${cb.map(x => ` ${x.b > 0 ? '+' : '−'} <b>${Math.abs(x.b)}</b> contra ${esc(x.who)}`).join('')}</span>` : '');
  renderCard(card);
  const h = $('#cbChips'), x = h.scrollLeft; h.innerHTML = ''; const add = (ic, lb, t, cls = '') => chip(h, ic, lb, cls, b => showTip(b, t));
  if (card?.note) add('scroll-unfurled', 'Carta', `<b>${esc(card.n)}</b> (Nível ${card.l}, ${SETS[card.set]}): ${esc(card.note)}`, 'c'); if (card?.u) add('raise-zombie', 'Morto-Vivo', `<b>${esc(card.n)}</b> é Morto-Vivo.${hasClass('cleric') ? ' Clérigo: +3 por carta descartada (até 3).' : ''}`); if (card?.vs.length) add('daemon-skull', 'Mais forte contra…', `<b>${esc(card.n)}</b>: ${card.vs.map(([t, w, b]) => `${b > 0 ? '+' : '−'}${Math.abs(b)} contra ${esc(vsName(t, w))}`).join(', ')}. O app já soma o que vale contra você. Se quem ajuda for desses, some no Reforço.`);
  if (isEpic() && hasRace('orc')) chip(h, 'meat', 'Devorar Nível 1', 'act2', b => showTip(b, '<b>Orc Épico:</b> monstro de <b>Nível 1</b> (sem contar bônus)? Devore: sobe 1 nível e conta como matar.', [{ label: 'Era Nível 1: devorar', fn: munch }]));
  if (hasRace('orc') && !c.helper && d >= 10) add('muscle-up', '+1 nível extra', 'Orc: venceu por 10 ou mais sozinho, ganha um nível extra.'); if (hasClass('warrior')) add('card-burn', 'Fúria: até +3', 'Guerreiro: descarte até 3 cartas, +1 cada. E empate é vitória!', 'c'); if (hasClass('cleric')) add('raise-zombie', 'Morto-Vivo: +3', 'Clérigo: contra Morto-Vivo, +3 por carta descartada (até 3).', 'c'); if (hasRace('gnome') && !c.helper) add('ghost', 'Ilusão', 'Gnomo: jogue uma Ilusão e some o nível daquele monstro.'); if (hasRace('elf') && c.helper > 0) add('shaking-hands', 'Ajuda élfica', 'Elfo: quem ajuda e mata sobe 1 nível.'); if (isEpic() && hasClass('cleric')) add('prayer', 'Milagre', 'Clérigo Épico: descarte 2 cartas e compre o Tesouro do topo, até em combate.', 'epic'); if (isEpic() && hasClass('bard') && !c.helper) add('open-treasure-chest', '+2 Tesouros', 'Bardo Épico: vencendo sozinho, +2 Tesouros e descarte 2.', 'epic'); if (isEpic() && hasRace('gnome')) add('imp', 'Fugiu: 2 Tesouros', 'Gnomo Épico: fugiu? Ainda pega 2 Tesouros virados.', 'epic'); h.scrollLeft = x;
  $('#win1').disabled = $('#win2').disabled = !win; $('#win1').classList.toggle('card', card?.lv === 1 && win); $('#win2').classList.toggle('card', card?.lv === 2 && win); if (isOpen('fight')) Stage.setMonster(monLook());
}
document.querySelectorAll('[data-c]').forEach(b => hold(b, () => { if (busy) return; buzz(8); Sfx.play('tap'); const c = S.combat, a = b.dataset.c; if (a === 'help+') c.helper = Math.min(99, c.helper + 1); else if (a === 'help-') c.helper = Math.max(0, c.helper - 1); else if (a === 'mod+') c.mod = Math.min(99, c.mod + 1); else if (a === 'mod-') c.mod = Math.max(-99, c.mod - 1); else if (a === 'boost+') c.boost = Math.min(99, c.boost + 1); else if (a === 'boost-') c.boost = Math.max(-99, c.boost - 1); else if (a === 'lvl+' || a === 'lvl-') { const v = Math.max(1, Math.min(20, c.lvl + (a === 'lvl+' ? 1 : -1))); if (v !== c.lvl) { c.lvl = v; c.card = ''; } } renderFight(); save(); }));
/* ---------------- carta do monstro ---------------- */
const vsName = (t, w) => t === 'r' ? RACES[w].n : t === 'c' ? CLASSES[w].n : t === 's' ? (w === 'F' ? 'mulher' : 'homem') : t === 'solo' ? 'quem luta sozinho' : t === 'sm' ? 'Super Munchkin' : 'Meio-Sangue';
// o que o palco precisa para escolher o bicho: a carta, ou o nível impresso quando não há carta. Reforço deixa maior, não troca o bicho.
const monLook = () => { const c = S.combat, k = R.monCard(); return { card: k?.id || '', name: k?.n || '', f: k?.f || '', v: k?.v || '', lvl: c.lvl, boost: c.boost }; };
function renderCard(card) { const b = $('#cbCard'); b.classList.toggle('on', !!card); $('#cbCardN').textContent = card ? card.n : 'Escolher carta'; $('#cbCardS').textContent = card ? `${SETS[card.set]} · ${card.t} ${card.t === 1 ? 'Tesouro' : 'Tesouros'}${card.lv > 1 ? ` · ${card.lv} níveis` : ''}` : 'ou só o nível ao lado'; setTxt($('#cbLvl'), S.combat.lvl); setTxt($('#cbBoost'), sgn(S.combat.boost)); $('#cbBoost').classList.toggle('long', sgn(S.combat.boost).length > 3); }
const fold = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
let cdSet = 'all', cdLvl = 0;
function openCards() { if (busy) return; buzz(8); Sfx.play('tap'); $('#cdQ').value = ''; cdLvl = S.combat.card && CARD[S.combat.card] ? CARD[S.combat.card].l : 0; renderCards(); open('cards'); $('#cards .sheet').scrollTop = 0; const on = $('#cdList .cd.on'); if (on) on.scrollIntoView({ block: 'center' }); }
function renderCards() {
  const q = fold($('#cdQ').value), sets = $('#cdSet'), lv = $('#cdLvl'), list = $('#cdList'), cur = S.combat.card;
  if (!sets.childElementCount) { for (const [k, t] of [['all', 'Todas'], ['0', 'Base'], ['2', 'M2'], ['3', 'M3'], ['4', 'M4']]) { const b = el('button', '', t); b.dataset.k = k; b.onclick = () => { buzz(6); cdSet = k; renderCards(); }; sets.append(b); } for (let i = 0; i <= 20; i++) { const b = el('button', '', i ? String(i) : '‹ Níveis'); b.dataset.k = i; b.onclick = () => { buzz(6); cdLvl = i; renderCards(); }; lv.append(b); } }
  sets.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === cdSet)); lv.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.k === cdLvl));
  const show = CARDS.filter(c => (cdSet === 'all' || String(c.set) === cdSet) && (q || !cdLvl || c.l === cdLvl) && (!q || fold(c.n).includes(q))).sort((a, b) => a.l - b.l || a.set - b.set || a.n.localeCompare(b.n));
  const grid = !q && !cdLvl; lv.classList.toggle('hidden', grid); list.innerHTML = '';
  if (grid) { const g = el('div', 'lgrid'); list.append(el('div', 'cdh', 'Toque no nível impresso na carta'), g); for (let i = 1; i <= 20; i++) { const n = show.filter(c => c.l === i).length, b = el('button', cur && CARD[cur]?.l === i ? 'on' : '', `<b>${i}</b><small>${n} ${n === 1 ? 'carta' : 'cartas'}</small>`); b.disabled = !n; b.onclick = () => { buzz(6); cdLvl = i; renderCards(); $('#cards .sheet').scrollTop = 0; }; g.append(b); } return; }
  let last = 0; if (!show.length) list.append(el('p', 'cdh', 'Nenhuma carta com esse nome. Sem carta, use só o nível.'));
  for (const c of show) { if (c.l !== last && (q || !cdLvl)) { last = c.l; list.append(el('div', 'cdh', `Nível ${c.l}`)); } const vs = c.vs.map(([t, w, b]) => `${b > 0 ? '+' : '−'}${Math.abs(b)} contra ${vsName(t, w)}`).join(', '), b = el('button', 'cd' + (c.id === cur ? ' on' : ''), `<em>${c.l}</em><span><b>${esc(c.n)}</b>${(tg => tg ? `<small>${tg}</small>` : '')([cdSet === 'all' ? SETS[c.set] : '', c.lv > 1 ? `${c.lv} níveis` : '', c.u ? 'Morto-Vivo' : '', vs ? `<u>${esc(vs)}</u>` : ''].filter(Boolean).join(' · '))}</span>`); b.onclick = () => pickCard(c.id); list.append(b); }
}
function pickCard(id) { buzz(10); Sfx.play('tap'); const c = S.combat; c.card = id; if (id) c.lvl = CARD[id].l; close('cards'); renderFight(); save(); }
$('#cbCard').onclick = openCards; $('#cdNone').onclick = () => pickCard(''); $('#cdQ').oninput = () => renderCards();
function endCombat() { S.curse = false; S.combat = R.freshCombat(); $('#dice').classList.add('hidden'); $('#fight').classList.add('hidden'); sync(); Stage.home(); render(); }
async function victory(n) {
  if (busy || !winsNow()) return; busy = true; R.undoBegin(); S.stats.wins++; const c = S.combat, extra = hasRace('orc') && !c.helper && heroCombat() - c.monster >= 10 ? 1 : 0, was = S.level; S.level = Math.min(maxLevel(), S.level + n + extra); const gain = S.level - was; S.curse = false; S.combat = R.freshCombat(); saveNow();
  buzz(30); $('.fp').style.pointerEvents = 'none'; Sfx.sample('dash', .5); setTimeout(() => Sfx.sample('impact', .9), 430); setTimeout(() => { Sfx.sample('kill', .55); Sfx.sample('coin', .5); }, 760); await Stage.win(); $('.fp').style.pointerEvents = ''; busy = false; endCombat(); R.undoEnd(); render(); Sfx.play('win'); Stage.react(S.level >= maxLevel() ? 'cheer' : 'level'); levelBanner(S.level); setTimeout(() => floatText($('#lvlNum'), `+${gain}${extra ? ' (Orc)' : ''}`), 200); winCheck();
}
let arm; async function died(b) {
  const s = b.querySelector('span'); if (busy) return; if (arm !== b) { arm = b; s.textContent = 'Tem certeza?'; buzz(20); setTimeout(() => { if (arm === b) { arm = null; s.textContent = 'Morri'; } }, 2600); return; } arm = null; s.textContent = 'Morri'; busy = true; R.undoBegin(); S.stats.deaths++; buzz([40, 60, 40]); S.curse = false; S.combat = R.freshCombat(); $('#dice').classList.add('hidden'); sync(); Sfx.sample('dash', .4); setTimeout(() => { Sfx.sample('hurt', .7); Sfx.play('death'); }, 360); await Stage.lose(); S.slots = R.freshSlots(); S.twoHanded = false; busy = false; endCombat(); R.undoEnd(); render(); Stage.rise(); toast('<b>Você morreu.</b> Perdeu os itens, mas o nível, a raça e a classe ficam.', 3200);
}
function munch() { if (!isEpic() || !hasRace('orc') || busy) return; buzz(30); S.level = Math.min(maxLevel(), S.level + 1); S.stats.wins++; endCombat(); Sfx.play('win'); Stage.react('level'); levelBanner(S.level); setTimeout(() => floatText($('#lvlNum'), '+1'), 150); winCheck(); }
$('#btnFight').onclick = openFight; $('#win1').onclick = () => victory(1); $('#win2').onclick = () => victory(2); $('#btnDie').onclick = e => died(e.currentTarget); $('#btnFlee').onclick = openFlee; $('#cbClose').onclick = () => { if (busy) return; buzz(8); close('fight'); Stage.home(); render(); };

/* ---------------- dado: fuga, roubo e maldição ----------------
   Cada monstro pede um dado próprio (5+ foge). Montaria com bônus/penalidade de Fuga substitui o +1 do Elfo;
   Mago descarta até 3 cartas depois do dado (+1 cada); Halfling refaz o primeiro dado que falhar;
   Seguidor pode ser sacrificado para fugir de tudo. O resultado é sempre a face de cima. */
let F = {}, dMode = 'flee', rolling = false; const d6 = () => 1 + Math.floor(Math.random() * 6);
const res = (html, cls = '') => { $('#dcRes').className = cls; $('#dcRes').innerHTML = html; };
const btns = list => { const h = $('#dcBtns'); h.innerHTML = ''; let row; list.forEach(([t, cls, fn, ic, half]) => { const b = el('button', 'cta ' + cls, (ic ? ico(ic) : '') + `<span>${t}</span>`); b.onclick = () => fn(b); if (half) { if (!row || row.childElementCount === 2) { row = el('div', 'two'); h.append(row); } row.append(b); } else { row = null; h.append(b); } }); };
async function throwDie() { rolling = true; buzz(20); const d = $('#dice .dp'); d.style.minHeight = d.offsetHeight + 'px'; $('#dcBtns').innerHTML = ''; res('<span class="nd">Rolando…</span>'); const v = d6(); Sfx.play('flip'); await Stage.roll(v); rolling = false; buzz(15); return v; }
function openDie(mode, title) { $('#dice .dp').style.minHeight = ''; dMode = mode; rolling = false; $('#dcTitle').textContent = title; $('#dcMods').innerHTML = ''; $('#dcTrack').innerHTML = ''; Stage.showDie(mode === 'steal' ? 4 : 5); open('dice'); }
function openFlee() { if (busy) return; buzz(); Sfx.play('tap'); F = { n: 1, i: 0, out: [], again: false, started: false, wiz: 0, v: 0, phase: 'pre', sac: false }; openDie('flee', 'Fuga'); fleeView(); }
const fleeIntro = () => { const b = fleeBase(); res(`<span class="nd">Tire 5 ou mais para fugir</span>${b ? `<br>Seu bônus no dado: ${sgn(b)}` : ''}${F.n > 1 ? `<br>Monstro ${F.i + 1} de ${F.n}` : ''}`); };
function fleeMods() {
  const h = $('#dcMods'); h.innerHTML = ''; if (F.phase === 'roll') return; const tag = (ic, t, cls = '') => h.append(el('div', 'chip ' + cls, ico(ic) + `<span>${t}</span>`)), sm = steedMod(), cnt = (lb, v, fn) => { const c = el('div', 'cnt', `<span>${lb}</span><button aria-label="Menos">−</button><b>${v}</b><button aria-label="Mais">+</button>`); c.querySelectorAll('button').forEach((b, i) => { b.onclick = () => { if (rolling) return; buzz(8); Sfx.play('tap'); fn(i ? 1 : -1); save(); fleeView(); }; }); h.append(c); };
  if (!F.started) cnt('Monstros', F.n, d => { F.n = Math.max(1, Math.min(5, F.n + d)); }); if (F.phase === 'pre') cnt('Cartas', sgn(S.combat.fleeMod), d => { S.combat.fleeMod = Math.max(-5, Math.min(6, S.combat.fleeMod + d)); }); if (steedOn() && !F.started) cnt('Montaria', sgn(S.slots.mount.flee), d => { S.slots.mount.flee = Math.max(-3, Math.min(3, S.slots.mount.flee + d)); });
  if (hasRace('elf')) tag('run', 'Elfo +1', sm ? 'off' : ''); if (F.started && sm) tag('horse-head', 'Montaria ' + sgn(sm)); if (hasClass('wizard')) tag('feather', `Voo: ${F.wiz} de 3 cartas`, 'c'); if (hasRace('halfling')) tag('cycle', F.again ? 'Já refez o dado' : 'Pode refazer 1 vez', F.again ? 'off' : '');
}
function fleeTrack() { const h = $('#dcTrack'); h.innerHTML = ''; if (F.n > 1) for (let k = 0; k < F.n; k++) { const r = F.out[k]; h.append(el('span', r === true ? 'ok' : r === false ? 'bad' : k === F.i ? 'cur' : '', ico(r === true ? 'run' : r === false ? 'death-skull' : 'daemon-skull') + (k + 1))); } }
function fleeView() {
  fleeMods(); fleeTrack(); const last = F.i >= F.n - 1, ok = F.out[F.i];
  if (F.phase === 'pre') { fleeIntro(); const l = [[F.n > 1 ? `Rolar contra o monstro ${F.i + 1}` : 'Rolar o dado', '', rollFlee, 'rolling-dices']]; if (!F.started && hirelingOn()) l.push(['Sacrificar Seguidor', 'purple', sacrifice, 'backpack', 1]); if (!F.started && steedOn() && S.slots.mount.flee < 0) l.push(['Descartar montaria', 'dark', dropSteed, 'horse-head', 1]); btns(l); return; }
  const l = []; if (F.phase === 'post' && !ok) { if (hasClass('wizard') && F.wiz < 3) l.push(['Voo: +1 <em>descarte 1 carta</em>', 'purple', b => { F.wiz++; buzz(8); floatText(b, '+1', 'pur'); fleeResult(false); }, 'feather', 1]); if (hasRace('halfling') && !F.again) l.push(['Refazer <em>descarte 1 carta</em>', 'purple', () => { F.again = true; rollFlee(); }, 'cycle', 1]); l.push(['Rolar outra vez <em>se uma carta deixar</em>', 'dark', rollFlee, 'rolling-dices', 1]); }
  if (F.phase === 'post' && !last) l.push(['Próximo monstro', 'gold', () => { F.i++; F.wiz = 0; F.phase = 'pre'; buzz(8); fleeView(); }, 'daemon-skull']); else { if (F.out.includes(false)) l.push(['Morri', 'dark', died, 'death-skull', 1]); l.push([F.out.includes(false) ? 'Sofri e continuo' : 'Pronto', F.out.includes(false) ? 'gold' : 'green', finishFlee, 'check', F.out.includes(false) ? 1 : 0]); } btns(l);
}
async function rollFlee() { if (rolling) return; F.started = true; F.wiz = 0; F.phase = 'roll'; fleeMods(); F.v = await throwDie(); if (isOpen('dice') && dMode === 'flee') fleeResult(true); }
function fleeResult(fresh) { const b = fleeBase(), t = F.v + b + F.wiz, ok = t >= 5; F.out[F.i] = ok; F.phase = 'post'; res(`<b class="big">${ok ? 'Fugiu!' : 'Coisa Ruim!'}</b>Dado ${F.v}${b ? ` ${sgn(b).replace(/^(.)/, '$1 ')}` : ''}${F.wiz ? ` + ${F.wiz} do Mago` : ''}${b || F.wiz ? ` = ${t}` : ''}`, ok ? 'ok' : 'bad'); if (fresh || ok) { buzz(ok ? [20, 40, 20] : [80]); Sfx.play(ok ? 'ok' : 'bad'); } fleeView(); }
function sacrifice() { if (rolling || F.started) return; buzz([20, 40, 20]); S.slots.hireling = { b: 0, on: true, big: false, n: '' }; Object.assign(F, { started: true, sac: true, out: Array(F.n).fill(true), i: F.n - 1, phase: 'done' }); Sfx.play('ok'); res('<b class="big">Fugiu!</b>O Seguidor ficou para trás.', 'ok'); render(); fleeView(); }
function dropSteed() { if (rolling || F.started) return; buzz(20); S.slots.mount = { b: 0, on: true, big: false, n: '', flee: 0, walk: S.slots.mount.walk }; toast('Montaria descartada.'); render(); fleeView(); }
async function finishFlee() { if (busy) return; const bad = F.out.filter(r => r === false).length, n = F.n; busy = true; R.undoBegin(); if (!bad) S.stats.flees++; $('#dice').classList.add('hidden'); sync(); $('.fp').style.visibility = 'hidden'; Sfx.sample('dash', .5); if (!bad) await Stage.run(); $('.fp').style.visibility = ''; busy = false; endCombat(); R.undoEnd(); render(); toast(F.sac ? 'O Seguidor se sacrificou e você fugiu de todos!' : !bad ? (n > 1 ? 'Fugiu de todos os monstros!' : 'Fugiu!') : n > 1 ? `Sofra a Coisa Ruim de ${bad} monstro${bad > 1 ? 's' : ''}.` : 'Sofra a Coisa Ruim.'); }
$('#dcX').onclick = () => { if (rolling || busy) return; close('dice'); };
const ACTS = {
  steal: () => [{ label: 'Descartei 1 carta: rolar', fn: openSteal }], wizCurse: () => [{ label: 'Descartei 1 carta: rolar', fn: openWiz }],
  elfHelp: () => [{ label: S.level >= maxLevel() ? `Nível ${maxLevel()}: já venceu` : `Ajudei a matar: Nível ${S.level + 1}`, off: S.level >= maxLevel(), fn: elfHelp }],
  orcCurse: () => [{ label: S.level > 1 ? 'Perder 1 nível e ignorar' : 'No Nível 1 não dá', red: true, off: S.level <= 1, fn: orcIgnore }],
};
function openSteal() { buzz(); openDie('steal', 'Roubo'); res('<span class="nd">Tire 4 ou mais para roubar</span><br>Se falhar, perde 1 nível'); btns([['Rolar o dado', '', rollSteal, 'rolling-dices']]); }
async function rollSteal() {
  if (rolling) return; const v = await throwDie(); if (!isOpen('dice') || dMode !== 'steal') return; const ok = v >= 4; let note = 'Pegue 1 item pequeno de outro jogador.'; if (ok) { buzz([20, 40, 20]); Sfx.play('coins'); Sfx.sample('coin', .5); } else { const was = S.level; S.level = Math.max(1, S.level - 1); note = S.level < was ? 'Levou uma surra e perdeu 1 nível.' : 'Levou uma surra. No Nível 1 não dá para descer.'; buzz([80]); Sfx.play('bad'); render(); }
  res(`<b class="big">${ok ? 'Roubou!' : 'Foi pego!'}</b>Dado ${v}. ${note}`, ok ? 'ok' : 'bad'); btns([['Pronto', 'gold', () => { close('dice'); if (!ok) Stage.react('sad'); }, 'check']]);
}
function openWiz() { buzz(); openDie('wiz', 'Fugir da Maldição'); const m = R.curseFleeMod(); res(`<span class="nd">Tire 5 ou mais para escapar</span>${m ? `<br>Seu bônus no dado: ${sgn(m)}` : ''}`); btns([['Rolar o dado', '', rollWiz, 'rolling-dices']]); }
async function rollWiz() {
  if (rolling) return; const m = R.curseFleeMod(), v = await throwDie(); if (!isOpen('dice') || dMode !== 'wiz') return; const ok = v + m >= 5; let note = ''; if (ok) { buzz([20, 40, 20]); Sfx.play('ok'); if (S.curse) { flip(); S.curse = false; curseAt = 0; note = ' Troca de sexo desfeita.'; render(); } } else { buzz([80]); Sfx.play('bad'); }
  res(`<b class="big">${ok ? 'Escapou!' : 'A maldição pegou'}</b>Dado ${v}${m ? ` ${sgn(m)} = ${v + m}` : ''}.${note}`, ok ? 'ok' : 'bad'); btns(ok ? [['Pronto', 'gold', () => close('dice'), 'check']] : [['Descartar outra carta e rolar', 'purple', rollWiz, 'rolling-dices'], ['Aceitar a maldição', 'dark', () => close('dice')]]);
}
function orcIgnore() { if (S.level <= 1) return; buzz([20, 40, 20]); S.level--; Sfx.play('down'); if (S.curse) { flip(); S.curse = false; curseAt = 0; toast('Troca de sexo ignorada por 1 nível.'); } else toast('Maldição ignorada por 1 nível.'); render(); floatText($('#lvlNum'), '−1', 'neg'); }

/* ---------------- moeda ---------------- */
let coinBusy = false;
async function flipCoin() {
  if (coinBusy) return; coinBusy = true; buzz(20); Sfx.play('flip'); const a = S.myTeam ? S.myTeam.a : 'Parceiro 1', b = S.myTeam ? S.myTeam.b : 'Parceiro 2'; $('#coinA b').textContent = a; $('#coinB b').textContent = b; $('#coinA').className = $('#coinB').className = ''; $('#coinResult').innerHTML = '';
  const w = Math.random() < .5; await Stage.flip(w); coinBusy = false; if (!isOpen('coin')) return; $('#coinA').className = w ? 'w' : 'l'; $('#coinB').className = w ? 'l' : 'w'; $('#coinResult').innerHTML = `<b>${esc(w ? a : b)} decide</b>`; buzz([20, 30, 20]); Sfx.play('ok');
}
$('#btnDecide').onclick = () => { select(null); if (S.myTeam && !S.myTeam.b) { buzz(); toast('Você está jogando solo: você decide!'); return; } open('coin'); setTimeout(flipCoin, 180); }; $('#coinAgain').onclick = flipCoin;

/* ---------------- duplas ---------------- */
const shuffle = a => { const c = a.slice(); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };
function players() {
  const g = $('#plGrid'), rm = S.players.length > R.PLAYERS_MIN; g.innerHTML = '';
  S.players.forEach((p, i) => { const r = el('div', 'pl', `<button class="g ${p.g}">${R.GROUPS[p.g]}</button><input maxlength="16" aria-label="Nome do jogador ${i + 1}" enterkeyhint="done">${rm ? `<button class="rm" aria-label="Remover">${ico('x')}</button>` : ''}`), n = r.querySelector('input'); n.value = p.name; n.oninput = () => { p.name = n.value.trim() || `Jogador ${i + 1}`; if (i === S.me) renderName(); save(); }; r.querySelector('.g').onclick = e => { const o = ['sibling', 'cousin', 'partner']; p.g = o[(o.indexOf(p.g) + 1) % 3]; e.currentTarget.className = 'g ' + p.g; e.currentTarget.textContent = R.GROUPS[p.g]; buzz(8); save(); }; if (rm) r.querySelector('.rm').onclick = () => { S.players.splice(i, 1); if (S.me === i) S.me = -1; else if (S.me > i) S.me--; buzz(8); players(); renderName(); save(); }; g.append(r); });
  if (S.players.length < R.PLAYERS_MAX) { const a = el('button', 'pl-add', ico('plus') + `Jogador (${S.players.length} de ${R.PLAYERS_MAX})`); a.onclick = () => { S.players.push({ name: `Jogador ${S.players.length + 1}`, g: 'cousin' }); buzz(8); players(); save(); }; g.append(a); }
}
function draw(mix) {
  buzz(20); Sfx.play('coins'); const pl = S.players.map(p => ({ name: p.name || '?', g: p.g })); let best, cost = 1e9; for (let k = 0; k < (mix ? 400 : 1); k++) { const s = shuffle(pl); let c = 0; for (let i = 0; i + 1 < s.length; i += 2) if (s[i].g === s[i + 1].g) c += s[i].g === 'partner' ? 3 : 1; if (c < cost) { best = s; cost = c; if (!c) break; } }
  const names = shuffle(R.TEAM_NAMES); S.teams = []; for (let i = 0; i < best.length; i += 2) S.teams.push({ name: names[(i / 2) % names.length], a: best[i].name, b: best[i + 1] ? best[i + 1].name : null }); if (S.myTeam && !S.teams.some(t => t.a === S.myTeam.a && t.b === S.myTeam.b)) S.myTeam = null; teams(true); render(); setTimeout(() => $('#duplas .sheet').scrollTo({ top: 9999, behavior: 'smooth' }), 80);
}
const teamsText = () => ['*SORTEIO MUNCHKIN DE RÉVEILLON*', '', ...S.teams.map((t, i) => t.b ? `*Dupla ${i + 1}, ${t.name}:* ${t.a} e ${t.b}` : `*Solo, ${t.name}:* ${t.a}`), '', `_Rumo ao Nível ${maxLevel()}!${S.epic ? ' (Épico)' : ''} Traição liberada!_`].join('\n');
const waLink = () => { $('#shareWa').href = 'https://wa.me/?text=' + encodeURIComponent(teamsText()); };
function teams(anim) { const h = $('#teamsList'); h.innerHTML = ''; $('#shareRow').classList.toggle('hidden', !S.teams.length); waLink(); S.teams.forEach((t, i) => { const mine = S.myTeam && S.myTeam.a === t.a && S.myTeam.b === t.b, d = el('div', 'team' + (mine ? ' mine' : '') + (anim ? ' in' : ''), `<span class="num">${i + 1}</span><div style="flex:1;min-width:0"><div class="tn">${esc(t.name)}</div><div class="tp">${esc(t.a)}${t.b ? ' e ' + esc(t.b) : ', solo'}</div></div><button>${mine ? 'Minha dupla' : 'É a minha'}</button>`); d.style.animationDelay = i * .09 + 's'; d.querySelector('button').onclick = () => { S.myTeam = mine ? null : { ...t }; buzz(); Sfx.play('tap'); teams(); render(); }; h.append(d); }); }
$('#btnDuplas').onclick = () => { buzz(); Sfx.play('tap'); select(null); players(); teams(); open('duplas'); }; $('#drawRandom').onclick = () => draw(false); $('#drawMix').onclick = () => draw(true); $('#plReset').onclick = () => { S.players = clone(R.DEFAULT_PLAYERS); if (S.me >= S.players.length) S.me = -1; players(); renderName(); save(); }; $('#shareWa').addEventListener('pointerdown', waLink); $('#shareWa').addEventListener('focus', waLink);
$('#shareCopy').onclick = async () => { const t = teamsText(); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (_) { try { const a = el('textarea'); a.value = t; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); } catch (__) {} } toast(ok ? 'Copiado. É só colar no grupo.' : 'Não deu para copiar neste aparelho.'); };

/* ---------------- nome ---------------- */
function nameSheet() { $('#heroNameIn').value = S.heroName; const h = $('#meChips'); h.innerHTML = ''; S.players.forEach((p, i) => { const b = el('button', 'chip' + (i === S.me ? ' sel' : '')); b.style.paddingLeft = '13px'; b.textContent = p.name; b.onclick = () => { buzz(8); S.me = S.me === i ? -1 : i; nameSheet(); renderName(); save(); }; h.append(b); }); const m = $('#myNameIn'); m.classList.toggle('hidden', S.me < 0); if (S.me >= 0) m.value = S.players[S.me].name; }
$('#nameTag').onclick = () => { buzz(8); Sfx.play('tap'); select(null); nameSheet(); open('name'); }; $('#heroNameIn').oninput = e => { S.heroName = e.target.value.replace(/\s+/g, ' ').trimStart().slice(0, 18); renderName(); save(); }; $('#heroNameIn').onchange = e => { S.heroName = S.heroName.trim(); e.target.value = S.heroName; renderName(); save(); }; $('#myNameIn').oninput = e => { if (S.me < 0) return; S.players[S.me].name = e.target.value.trim().slice(0, 16) || `Jogador ${S.me + 1}`; renderName(); save(); const c = $('#meChips').children[S.me]; if (c) c.textContent = S.players[S.me].name; };
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.target.blur(); if (e.key === 'Escape') { ['pick', 'duplas', 'name', 'menu', 'resumo'].filter(isOpen).forEach(close); if (selected) select(null); } });

/* ---------------- menu ---------------- */
const Wake = (() => { // tela sempre acesa
  const ok = 'wakeLock' in navigator; let want = true, lock = null, wait = false; try { want = localStorage.getItem('m3d_wake') !== '0'; } catch (e) {}
  async function req() { if (!ok || !want || lock || wait || document.visibilityState !== 'visible') return; wait = true; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (e) { lock = null; } wait = false; }
  document.addEventListener('visibilitychange', req); document.addEventListener('pointerdown', req, { passive: true }); req();
  return { ok, get on() { return ok && want; }, toggle() { if (!ok) { toast('Este navegador não deixa manter a tela acesa.'); return; } want = !want; try { localStorage.setItem('m3d_wake', want ? '1' : '0'); } catch (e) {} if (want) req(); else { lock?.release().catch(() => {}); lock = null; } } };
})();
function menu() { $('#mEpic').classList.toggle('on', S.epic); $('#mSound').classList.toggle('on', Sfx.on); $('#mSound i').innerHTML = icon(Sfx.on ? 'speaker' : 'speaker-off'); $('#mWake').classList.toggle('on', Wake.on); if (!Wake.ok) $('#mWake small').textContent = 'Este navegador não permite'; }
$('#btnMenu').onclick = () => { buzz(); Sfx.play('tap'); select(null); menu(); open('menu'); }; $('#mSound').onclick = () => { buzz(); Sfx.toggle(); menu(); }; $('#mWake').onclick = () => { buzz(); Wake.toggle(); menu(); };
$('#mEpic').onclick = () => { buzz(); if (S.epic && S.level > 10) { toast('Com nível acima de 10 não dá para voltar ao modo normal.', 2600); return; } S.epic = !S.epic; toast(S.epic ? '<b>Epic Munchkin:</b> jogue até o Nível 20.<small>Do 10 ao 19 você é Épico. O 19 e o 20 só matando monstro.</small>' : 'Modo normal: vitória no Nível 10.', 3200); menu(); render(); };
const confirmBtn = (b, txt, fn) => { const s = b.querySelector('span'), was = s.textContent; let t; b.onclick = () => { buzz(); if (!t) { s.textContent = txt; t = setTimeout(() => { t = 0; s.textContent = was; }, 2600); return; } clearTimeout(t); t = 0; s.textContent = was; fn(); }; };
function newGame() { R.setState(Object.assign(R.freshState(), { players: S.players, teams: S.teams, myTeam: S.myTeam, epic: S.epic, heroName: S.heroName, me: S.me })); lastLevel = null; $('#menu').classList.add('hidden'); $('#win').classList.add('hidden'); sync(); render(); Sfx.play('ok'); toast('Nova partida. Boa sorte!'); }
confirmBtn($('#mNew'), 'Tem certeza?', newGame); confirmBtn($('#mClear'), 'Tem certeza?', () => { S.slots = R.freshSlots(); S.twoHanded = false; close('menu'); render(); toast('Itens zerados.'); }); $('#winNew').onclick = newGame;

/* ---------------- início ---------------- */
// tela fixa estilo jogo: nada arrasta a página, só listas que rolam de verdade
(() => { const can = e => { for (; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e); if ((/(auto|scroll)/.test(c.overflowY) && e.scrollHeight > e.clientHeight + 1) || (/(auto|scroll)/.test(c.overflowX) && e.scrollWidth > e.clientWidth + 1)) return true; } return false; }; document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !can(e.target)) e.preventDefault(); }, { passive: false }); ['gesturestart', 'gesturechange', 'dblclick'].forEach(v => document.addEventListener(v, e => e.preventDefault(), { passive: false })); addEventListener('scroll', () => { if (scrollY || scrollX) scrollTo(0, 0); }); })();
// instalado na Tela de Início: o iOS informa altura menor quando o app passa por baixo da barra de status
(() => { if (!navigator.standalone) return; const p = el('div'); p.style.cssText = 'position:fixed;top:0;height:0;visibility:hidden;padding-top:env(safe-area-inset-top)'; document.body.append(p); let top = {}; const fit = () => { const under = p.offsetHeight > 0, por = innerHeight >= innerWidth, o = por ? 'p' : 'l'; top[o] = Math.max(top[o] || 0, innerHeight); const h = under ? Math.max(innerHeight, por ? screen.height : screen.width) : top[o]; /* o teclado do iOS encolhe innerHeight e às vezes não devolve: guarda a maior altura de cada orientação */ const st = document.documentElement.style; document.documentElement.classList.toggle('fit', !under); st.setProperty('--app-h', h + 'px'); st.setProperty('--st', `calc(env(safe-area-inset-top, 0px) + ${under ? 10 : 0}px)`); area(); }; fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 350)); document.addEventListener('focusout', () => setTimeout(fit, 120)); })();
// o iOS rola #app, as camadas e a página para mostrar o campo com teclado; overflow:hidden não impede. Depois os menus ficam deslocados para cima, cortados, com vazio embaixo
const unshift = () => { if (scrollY || document.documentElement.scrollTop) scrollTo(0, 0); [app, ...document.querySelectorAll('.ovl,.layer')].forEach(e => { if (e.scrollTop) e.scrollTop = 0; if (e.scrollLeft) e.scrollLeft = 0; }); };
document.addEventListener('scroll', e => { const t = e.target; if ((t === document || t === app || t.matches?.('.ovl,.layer')) && document.activeElement?.tagName !== 'INPUT') unshift(); }, true);
document.addEventListener('focusout', () => setTimeout(unshift, 60));
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
buildSlots(); render(); sync(); new ResizeObserver(() => { if (selected) $('#insp').style.minHeight = $('#dock').offsetHeight + 'px'; area(); }).observe(app);
// placa do monstro: segue a cabeça dele no combate
const monTag = el('div', 'hidden', ''); monTag.id = 'monTag'; $('#fight').prepend(monTag); let monKey = '';
function placeMon() { const p = isOpen('fight') && !isOpen('dice') && Stage.monTop(); monTag.classList.toggle('hidden', !p); if (!p) return; const k = Stage.monName() + '|' + S.combat.monster; if (k !== monKey) { monKey = k; monTag.innerHTML = `<b>${esc(Stage.monName())}</b><u>Nível ${S.combat.lvl}${S.combat.monster !== S.combat.lvl ? ` · Força ${S.combat.monster}` : ''}</u>`; } const f = $('#fight').getBoundingClientRect(), a = app.getBoundingClientRect(), w = monTag.offsetWidth, h = monTag.offsetHeight; monTag.style.transform = `translate(${Math.round(Math.max(6, Math.min(f.width - w - 6, p.x - w / 2)))}px,${Math.round(Math.max(150, p.y - (f.top - a.top) - h))}px)`; }
// quem ajuda: o parceiro da dupla (ou "Ajudante"), com equipamento pela força que soma
const allyTag = el('div', 'hidden', ''); allyTag.id = 'allyTag'; $('#fight').prepend(allyTag);
function placeAlly() { const c = S.combat, on = isOpen('fight') && c.helper > 0, t = S.myTeam, me = S.players[S.me]?.name, name = t && t.b ? (me === t.b ? t.a : t.b) : 'Ajudante';
  Stage.setAlly?.(on ? { name, b: Math.max(1, Math.min(10, Math.round((c.helper - 3) / 5))), g: [...name].reduce((h, ch) => h + ch.charCodeAt(0), 0) % 2 ? 'F' : 'M' } : null);
  const p = on && !isOpen('dice') && Stage.allyTop(); allyTag.classList.toggle('hidden', !p); if (!p) return; const k = name + '|' + c.helper; if (allyTag.dataset.k !== k) { allyTag.dataset.k = k; allyTag.innerHTML = `<b>${esc(name)}</b><u>+${c.helper}</u>`; }
  const f = $('#fight').getBoundingClientRect(), a = app.getBoundingClientRect(), w = allyTag.offsetWidth, h = allyTag.offsetHeight; allyTag.style.transform = `translate(${Math.round(Math.max(6, Math.min(f.width - w - 6, p.x - w / 2)))}px,${Math.round(Math.max(150, p.y - (f.top - a.top) - h))}px)`; }
Stage.listeners.arrive = () => { Sfx.sample('impact', .45, .6); buzz(15); };
Stage.listeners.frame = () => { const t = $('#nameTag'); placeMon(); placeAlly(); if (app.classList.contains('battle')) return; const p = Stage.screenOf(Stage.look.clone().set(0, Stage.topY + .15, 0)), w = t.offsetWidth, h = t.offsetHeight; t.style.opacity = selected ? 0 : 1; t.style.pointerEvents = selected ? 'none' : ''; const s = $('#stage').offsetTop; t.style.transform = `translate(${Math.round(p.x - w / 2)}px,${Math.round(Math.max(4, p.y - s - h))}px)`; };
Stage.listeners.tap = () => { if (selected) { select(null); return; } if (isOpen('fight')) return; buzz(8); Stage.react('poke'); };
function fail(e) { console.error(e); app.classList.remove('booting'); app.classList.add('no3d'); const gl = /WebGL/.test(e?.message); $('#fail').classList.remove('hidden'); $('#fail b').textContent = gl ? 'O 3D não ligou' : 'O 3D não carregou'; $('#fail p').textContent = gl ? 'Nada se perdeu. Jogue o app para fora da tela e abra de novo. Se repetir, reinicie o aparelho.' : 'Nada se perdeu e o contador funciona normalmente.'; $('#fail small').textContent = `${e?.message || e} · ${GL.note}`; renderSlots(); }
GL.busy = () => { $('#boot small').textContent = 'Ligando o 3D…'; }; Stage.listeners.fail = fail; $('#failBtn').onclick = () => { GL.retry(); saveNow(); location.reload(); };
const ready = Stage.init($('#gl')).then(() => { Stage.tray.onHit = k => Sfx.knock(k); area(); render(); app.classList.remove('booting'); }).catch(fail);
document.fonts?.ready.then(area);
globalThis.Munchkin = { get S() { return S; }, R, CARDS, undo, Stage, Limits: LIMITS, Sfx, render, select, changeLevel, openFight, openFlee, openSteal, victory, died, flipCoin, newGame, ready, tierOf, winCheck, get flee() { return F; } };
