// Regras e estado: Jogo Base + Expansões 2, 3 e 4, com a variante Epic Munchkin. Nada aqui depende do visual.
// Poderes: [ícone, título, texto completo, ação?, id?]
import { CARD } from './cards.js';
export const RACES = {
  human:    { n:'Humano',   f:'Humana',  exp:'Base',  b:[['person','Sem poderes','Sem poderes especiais, e sem fraquezas.']] },
  elf:      { n:'Elfo',     f:'Elfa',    exp:'Base',  b:[['run','Fuga +1','+1 no dado de Fuga.'],['shaking-hands','Ajudou a matar: +1 nível','Entrou no combate de alguém e o monstro morreu? Sobe 1 nível por monstro morto. Fugir, perder ou só jogar carta de fora não conta.','elfHelp']] },
  dwarf:    { n:'Anão',     f:'Anã',     exp:'Base',  b:[['card-draw','6 cartas na mão','Pode ter até 6 cartas na mão.',null,'hand6'],['weight','Itens Grandes sem limite','Carrega quantos Itens Grandes quiser.']] },
  halfling: { n:'Halfling', f:'Halfling',exp:'Base',  b:[['two-coins','Vende pelo dobro','1 item por turno vendido pelo DOBRO.',null,'sell2'],['cycle','Refaz a Fuga','Falhou na fuga? Descarte 1 carta e role de novo.']] },
  orc:      { n:'Orc',      f:'Orc',     exp:'Exp. 2',b:[['muscle-up','Venceu por 10+: +1 nível','Venceu sozinho por 10 ou mais? +1 nível extra.'],['evil-moon','Ignorar maldição','Ignore uma maldição perdendo 1 nível (não vale no Nível 1).','orcCurse']] },
  gnome:    { n:'Gnomo',    f:'Gnoma',   exp:'Exp. 3',b:[['ghost','Ilusão','Sozinho no combate: use um monstro da mão como Ilusão e some o nível dele.']] },
};
export const CLASSES = {
  none:    { n:'Sem Classe', f:'Sem Classe', exp:'Base',  b:[['person','Sem poderes de classe','Aventureiro comum, sem poderes de classe.']] },
  warrior: { n:'Guerreiro',  f:'Guerreira',  exp:'Base',  b:[['crossed-swords','Vence empates','Empatou? O Guerreiro VENCE!'],['card-burn','Fúria: até +3','Descarte até 3 cartas, +1 cada.']] },
  wizard:  { n:'Mago',       f:'Maga',       exp:'Base',  b:[['feather','Voo: +1 na Fuga','Descarte até 3 cartas: +1 na fuga por carta.'],['magic-swirl','Encanto','Descarte a mão (3 cartas ou mais) e leve o tesouro sem lutar.']] },
  cleric:  { n:'Clérigo',    f:'Cleriga',    exp:'Base',  b:[['raise-zombie','Morto-Vivo: +3','Contra Morto-Vivo: descarte até 3 cartas, +3 cada.'],['angel-wings','Ressurreição','Compre do topo da pilha de descarte.']] },
  thief:   { n:'Ladrão',     f:'Ladra',      exp:'Base',  b:[['backstab','Apunhalar: −2','Descarte 1 carta e um rival leva −2.'],['swap-bag','Roubar','Descarte 1 carta e role. 4+ leva um item pequeno; falhou, −1 nível. Não vale durante combate.','steal']] },
  bard:    { n:'Bardo',      f:'Barda',      exp:'Exp. 3',b:[['lyre','Encantar rival','Descarte 1 carta, vença no dado e o rival ajuda de graça.'],['open-treasure-chest','+1 Tesouro','Vencendo sozinho: compre 1 tesouro extra e descarte 1.',null,'bard1']] },
};
CLASSES.cleric.f = 'Clériga';
/* Epic Munchkin (variante oficial, até o Nível 20): do Nível 10 ao 19 o personagem é Épico. */
export const EPIC_RACES = {
  human:    [['paw','Mascote','<b>Mascote:</b> em vez de lutar com um monstro de Nível 5 ou menos, faça dele seu mascote (só 1 por vez). Depois, sacrifique-o uma vez em qualquer combate: a favor de alguém soma o nível dele; contra alguém entra como Monstro Errante. Perdeu o Épico ou deixou de ser Humano? Ele vai embora.']],
  elf:      [['arrow-cluster','2 flechas: −2 cada','<b>Flechas:</b> numa luta da qual você não participa, descarte 1 carta para dar −2 ao monstro ou a um jogador. Até 2 flechas por turno (−4).']],
  dwarf:    [['card-draw','Mão sem limite','<b>Mão dos Deuses:</b> sem limite de cartas na mão.']],
  halfling: [['two-coins','Vende 2 pelo dobro','<b>Bazar:</b> venda 2 itens por turno pelo DOBRO.']],
  orc:      [['meat','Devorar Nível 1','<b>Devorar:</b> monstro de Nível 1? Coma! Ninguém impede com cartas, os bônus dele vão pro descarte e você sobe 1 nível. Conta como matar: vale até para vencer. Use o botão Devorar no combate.']],
  gnome:    [['imp','Fugiu: 2 Tesouros','<b>Diabinho:</b> sem penalidade na Fuga, e se fugir com sucesso ainda pega 2 Tesouros virados para baixo.']],
};
export const EPIC_CLASSES = {
  warrior: [['mailed-fist','Força Ridícula','<b>Força Ridícula:</b> itens de Duas Mãos ocupam só 1 mão, e você carrega e usa 2 Itens Grandes.']],
  wizard:  [['evil-moon','Fugir da Maldição','<b>Fugir da Maldição:</b> quando comprar ou receber uma Maldição, descarte 1 carta e role a Fuga (5+). Falhou? Descarte outra e tente de novo.','wizCurse']],
  cleric:  [['prayer','Milagre: 2 cartas por Tesouro','<b>Milagre:</b> a qualquer momento, até em combate, descarte 2 cartas (da mão ou da mesa) e compre o Tesouro do topo virado para baixo. Se puder usar, use na hora.']],
  thief:   [['two-shadows','Roubo nas Sombras','<b>Roubo nas Sombras:</b> descarte 1 carta e pegue uma carta aleatória da mão de um rival. Sem dado. Só no seu turno, 1 vez por turno, fora de combate.']],
  bard:    [['open-treasure-chest','+2 Tesouros','<b>Super Sorte de Bardo:</b> vencendo sozinho, compre 2 Tesouros extras e descarte 2 à sua escolha.']],
};
export const EPIC_REPLACES = ['hand6','sell2','bard1']; // poderes normais que o Épico substitui
export const SLOT_KEYS = ['head','armor','boots','hand1','hand2','extras','mount','hireling'];
export const BIG_KEYS = ['head','armor','boots','hand1','hand2','extras']; // montaria é Grande mas não conta no limite (Exp. 4)
export const PLAYERS_MIN = 2, PLAYERS_MAX = 12;
export const DEFAULT_PLAYERS = [
  { name:'Jogador 1', g:'sibling' }, { name:'Jogador 2', g:'sibling' }, { name:'Jogador 3', g:'sibling' },
  { name:'Jogador 4', g:'cousin' },  { name:'Jogador 5', g:'cousin' },  { name:'Jogador 6', g:'cousin' },
  { name:'Jogador 7', g:'partner' }, { name:'Jogador 8', g:'partner' },
];
const OLD_DEFAULT_NAMES = ['Eu','Irmão 1','Irmão 2','Primo 1','Primo 2','Primo 3','Namorada 1','Namorada 2']; // padrão antigo → Jogador N
export const GROUPS = { sibling:'Irmão', cousin:'Primo', partner:'Par' };
export const TEAM_NAMES = ['Saqueadores da Ceia','Paladinos do Espumante','Traidores da Meia-Noite','Senhores da Lentilha',
  'Mercenários do Ano Novo','Irmandade do Pernil','Caçadores de Uva-Passa','Ordem da Taça Dourada'];

/* ---------- estado ---------- */
export const STORE = 'munchkin3d_companion_v2';
export const clone = o => JSON.parse(JSON.stringify(o));
export function freshSlots(){ const s={}; SLOT_KEYS.forEach(k=>s[k]={b:0,on:true,big:false,n:''}); s.mount.flee=0; s.mount.walk=false; s.extras.list=[]; return s; }
// Acessórios: vários itens, cada um com nome e bônus; o espaço vale a soma
export const EXTRA_MAX = 30, EXTRAS_MAX = 12;
export const syncExtras = () => { const x=S.slots.extras; x.b=Math.min(99, x.list.reduce((a,e)=>a+e.b,0)); return x.b; };
export const freshStats = () => ({ t0:Date.now(), t1:0, wins:0, deaths:0, flees:0, curses:0, maxPow:1, maxLvl:1, part:0 });
export const freshCombat = () => ({ helper:0, mod:0, lvl:1, boost:0, card:'', monster:1, fleeMod:0 });
export const freshChar = () => ({ level:1, gender:'M', curse:false, races:['human'], classes:['none'], halfBreed:false, superMunchkin:false, twoHanded:false, slots:freshSlots(), stats:freshStats() });
export const freshState = () => Object.assign(freshChar(), { players:clone(DEFAULT_PLAYERS), teams:[], myTeam:null, combat:freshCombat(), epic:false, heroName:'', me:-1 });
export function loadState(){
  try{ const raw = localStorage.getItem(STORE); return raw ? sanitize(JSON.parse(raw)) : freshState(); }catch(e){ return freshState(); }
}
// confere cada campo de um estado vindo do aparelho (partida salva ou passo de desfazer)
export function sanitize(p){
  const base = freshState();
  try{
    if(!p || typeof p!=='object') return base;
    const st = Object.assign(base, p);
    // cada campo é conferido: um valor estranho no aparelho não pode derrubar o app nem virar texto nas contas
    const ps = (p.slots && typeof p.slots==='object') ? p.slots : {};
    st.slots = freshSlots();
    SLOT_KEYS.forEach(k=>{ const o=ps[k]&&typeof ps[k]==='object'?ps[k]:{}, s=st.slots[k]; s.b=Math.min(30,Math.max(0,parseInt(o.b)||0)); s.on=o.on!==false; s.big=!!o.big && BIG_KEYS.includes(k); s.n=cleanName(o.n); });
    // acessórios: versões antigas guardavam só um número, que vira o primeiro acessório
    const ox = ps.extras && typeof ps.extras==='object' ? ps.extras : {}, xs = st.slots.extras;
    if(Array.isArray(ox.list)) xs.list = ox.list.filter(e=>e&&typeof e==='object').slice(0,EXTRAS_MAX).map(e=>({ n:cleanName(e.n), b:Math.min(EXTRA_MAX,Math.max(0,parseInt(e.b)||0)) }));
    else if(xs.b>0) xs.list = [{ n:xs.n, b:xs.b }];
    xs.n=''; xs.b=Math.min(99, xs.list.reduce((a,e)=>a+e.b,0));
    st.slots.mount.flee=Math.max(-3,Math.min(3,parseInt(ps.mount&&ps.mount.flee)||0)); st.slots.mount.walk=!!(ps.mount&&ps.mount.walk);
    st.races = (Array.isArray(p.races)?p.races:['human']).filter(r=>Object.hasOwn(RACES,r)).slice(0,2); if(!st.races.length) st.races=['human'];
    st.classes = (Array.isArray(p.classes)?p.classes:['none']).filter(c=>Object.hasOwn(CLASSES,c)).slice(0,2); if(!st.classes.length) st.classes=['none'];
    st.epic = !!p.epic;
    st.level = Math.min(st.epic?20:10, Math.max(1, parseInt(p.level)||1));
    const pc = (p.combat && typeof p.combat==='object') ? p.combat : {}, num=(v,lo,hi,d)=>{ v=parseInt(v); return Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):d; };
    const old=num(pc.monster,0,999,1), lv=num(pc.lvl,1,20,Math.min(20,Math.max(1,old))); // antes era um número só: o que passa de 20 vira reforço
    st.combat = { helper:num(pc.helper,0,99,0), mod:num(pc.mod,-99,99,0), lvl:lv, boost:num(pc.boost,-99,99,pc.lvl===undefined?old-lv:0), card:typeof pc.card==='string'&&Object.hasOwn(CARD,pc.card)?pc.card:'', monster:old, fleeMod:num(pc.fleeMod,-5,6,0) };
    if(st.combat.card) st.combat.lvl=CARD[st.combat.card].l;
    st.gender = p.gender==='F' ? 'F' : 'M'; st.curse=!!p.curse; st.halfBreed=!!p.halfBreed; st.superMunchkin=!!p.superMunchkin; st.twoHanded=!!p.twoHanded;
    st.teams = Array.isArray(p.teams) ? p.teams.filter(t=>t&&typeof t.a==='string').map(t=>({name:String(t.name||'').slice(0,40), a:t.a.slice(0,16), b:typeof t.b==='string'?t.b.slice(0,16):null})) : [];
    st.myTeam = p.myTeam && typeof p.myTeam.a==='string' ? {name:String(p.myTeam.name||'').slice(0,40), a:p.myTeam.a.slice(0,16), b:typeof p.myTeam.b==='string'?p.myTeam.b.slice(0,16):null} : null;
    if(!Array.isArray(st.players) || st.players.length<PLAYERS_MIN || st.players.length>PLAYERS_MAX) st.players = clone(DEFAULT_PLAYERS);
    st.players = st.players.map((p,i)=>({ name:String((p&&p.name&&p.name!==OLD_DEFAULT_NAMES[i])?p.name:`Jogador ${i+1}`).slice(0,16), g:p&&Object.hasOwn(GROUPS,p.g)?p.g:'cousin' }));
    st.heroName = String(p.heroName||'').slice(0,18);
    const t=p.stats&&typeof p.stats==='object'?p.stats:{}, n0=(v,hi)=>Math.min(hi,Math.max(0,parseInt(v)||0)), now=Date.now();
    st.stats = { t0: Number.isFinite(t.t0)&&t.t0>0&&t.t0<=now ? t.t0 : now, t1: Number.isFinite(t.t1)&&t.t1>0&&t.t1<=now ? t.t1 : 0, wins:n0(t.wins,9999), deaths:n0(t.deaths,9999), flees:n0(t.flees,9999), curses:n0(t.curses,9999), maxPow:n0(t.maxPow,9999), maxLvl:Math.min(20,Math.max(1,parseInt(t.maxLvl)||1)), part: p.stats ? (t.part?1:0) : 1 }; // part: partida que começou antes do resumo existir
    st.me = Number.isInteger(p.me) && p.me>=0 && p.me<st.players.length ? p.me : -1;
    return st;
  }catch(e){ return freshState(); }
}
const cleanName = v => typeof v==='string' ? v.replace(/\s+/g,' ').trim().slice(0,24) : '';
export let S = loadState();
export const setState = s => { S = s; };
/* ---------- desfazer ----------
   Cada mudança no personagem ou na partida vira um passo. Toques seguidos (segurar o +, digitar um nome) viram um passo só.
   Nomes de jogadores, duplas e o nome do herói ficam de fora: desfazer não apaga o que foi digitado no sorteio. */
export const UNDO_STORE = 'munchkin3d_undo_v1', UNDO_MAX = 40, UNDO_GAP = 900;
const NOT_UNDONE = ['players','teams','myTeam','heroName','me'];
// a hora da vitória (t1) também fica de fora: marcar o fim do jogo não é um toque do jogador
const snap = () => JSON.stringify(S, (k,v) => NOT_UNDONE.includes(k) || k==='t1' ? undefined : v);
const H = { stack:[], cur:null, at:0, hold:0 };
try{ const u = JSON.parse(localStorage.getItem(UNDO_STORE)||'null'); if(u && Array.isArray(u.stack) && u.cur===snap()) H.stack = u.stack.filter(x=>typeof x==='string').slice(-UNDO_MAX); }catch(e){}
H.cur = snap();
function track(){
  const now = snap(); if(now===H.cur) return;
  if(!H.hold && Date.now()-H.at > UNDO_GAP){ H.stack.push(H.cur); if(H.stack.length>UNDO_MAX) H.stack.shift(); }
  H.cur = now; H.at = Date.now();
}
// ações compostas (vencer, morrer, fugir) viram um passo só, mesmo com animação no meio
export const undoBegin = () => { track(); H.stack.push(H.cur); if(H.stack.length>UNDO_MAX) H.stack.shift(); H.hold++; };
export const undoEnd = () => { track(); H.hold = Math.max(0, H.hold-1); H.at = 0; };
export const canUndo = () => H.stack.length > 0;
export function undo(){
  track(); if(!H.stack.length) return null;
  const prev = S, back = JSON.parse(H.stack.pop()), keep = {}; NOT_UNDONE.forEach(k => keep[k] = prev[k]);
  S = sanitize(Object.assign({}, back, keep)); if(S.level >= (S.epic?20:10)) S.stats.t1 = prev.stats.t1; H.cur = snap(); H.at = 0; saveNow(); return prev;
}
let saveTimer = null;
export const saveNow = () => { track(); try{ localStorage.setItem(STORE, JSON.stringify(S)); localStorage.setItem(UNDO_STORE, JSON.stringify({ cur:H.cur, stack:H.stack })); }catch(e){} };
export const save = () => { track(); clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 120); };

/* ---------- contas ---------- */
export const hasRace  = r => S.races.includes(r);
export const hasClass = c => S.classes.includes(c);
export const maxLevel = () => S.epic ? 20 : 10;
export const killLockAt = () => S.epic ? 18 : 9; // daqui pra cima só sobe matando monstro (10 no normal; 19 e 20 no Épico)
export const isEpic = () => S.epic && S.level>=10;
export const freeOffHand = () => S.twoHanded && isEpic() && hasClass('warrior'); // Guerreiro Épico: Duas Mãos ocupa 1 mão
export const handLocked = () => S.twoHanded && !freeOffHand();
export const slotCounts = k => S.slots[k].on && !(k==='hand2' && handLocked());
export const equipTotal = () => SLOT_KEYS.reduce((a,k)=>a+(slotCounts(k)?S.slots[k].b:0),0);
export const packedCount = () => SLOT_KEYS.filter(k=>S.slots[k].b>0 && !S.slots[k].on).length;
// Itens Grandes carregados (equipados ou na mochila): só 1, a não ser que seja Anão
export const bigCount = () => BIG_KEYS.filter(k=>S.slots[k].b>0 && S.slots[k].big).length;
// Limite: 1 (Anão sem limite). Épico: Guerreiro carrega 2; Montaria Épica carrega +1.
export function bigLimit(){
  if(hasRace('dwarf')) return Infinity;
  return (isEpic() && hasClass('warrior') ? 2 : 1) + (isEpic() && S.slots.mount.b>0 && S.slots.mount.on ? 1 : 0);
}
export const power = () => S.level + equipTotal() - (S.curse?5:0);
export const heroCombat = () => power() + S.combat.helper + S.combat.mod;
/* ---------- monstro: nível impresso na carta (1 a 20) + reforços jogados + o que a carta ganha contra você ---------- */
export const monCard = () => CARD[S.combat.card] || null;
// Meio-Sangue com uma raça só e Super Munchkin com uma classe só não têm as fraquezas dela: o monstro não ganha o bônus contra elas
export function cardBonus(card = monCard()){
  if(!card) return [];
  const solo1 = S.halfBreed && S.races.length===1, one1 = S.superMunchkin && S.classes.length===1, out=[], seen=new Set();
  for(const [t,who,b,grp] of card.vs){
    const hit = t==='r' ? hasRace(who) && !(b>0 && solo1) : t==='c' ? hasClass(who) && !(b>0 && one1) : t==='s' ? S.gender===who : t==='solo' ? !S.combat.helper : t==='sm' ? S.superMunchkin : t==='hb' ? S.halfBreed : false;
    if(!hit || (grp && seen.has(grp))) continue; if(grp) seen.add(grp);
    out.push({ b, who: t==='r' ? (S.gender==='F'?RACES[who].f:RACES[who].n) : t==='c' ? (S.gender==='F'?CLASSES[who].f:CLASSES[who].n) : t==='s' ? (who==='F'?'mulher':'homem') : t==='solo' ? 'quem luta sozinho' : t==='sm' ? 'Super Munchkin' : 'Meio-Sangue' });
  }
  return out;
}
export const monsterPower = () => { const c=S.combat; return Math.max(0, Math.min(999, c.lvl + c.boost + cardBonus().reduce((a,x)=>a+x.b,0))); };
export const syncMonster = () => (S.combat.monster = monsterPower());
export const winsNow = () => { const d = heroCombat()-syncMonster(); return d>0 || (d===0 && hasClass('warrior')); };
export const steedOn = () => S.slots.mount.b>0 && S.slots.mount.on;
export const hirelingOn = () => S.slots.hireling.b>0 && S.slots.hireling.on;
export const steedMod = () => steedOn() ? S.slots.mount.flee : 0;
export const fleeBase = () => { const sm=steedMod(); return (sm!==0 ? sm : (hasRace('elf')?1:0)) + S.combat.fleeMod; };
export const curseFleeMod = () => { const sm=steedMod(); return sm!==0 ? sm : (hasRace('elf')?1:0); };
export const sgn = v => (v>0?'+':v<0?'−':'')+Math.abs(v);
