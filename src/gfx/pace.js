// Ritmo e nitidez. O aparelho de referência é o pior celular do grupo: iPhone 13 Pro Max (A15, 428x926 a 3x, tela de 120 Hz).
// Ele aguenta a cena inteira na nitidez nativa, mas esquenta se ficar horas desenhando à toa em cima da mesa. Por isso:
//  - quadros: 120 com o dedo girando o herói, 60 sempre que a cena aparece, mesmo parada (30 se via), 30 atrás de um painel ou esquecido na mesa;
//  - nitidez: começa no máximo da tela, desce um degrau se faltar fôlego e volta a subir quando sobra.
// v38: o teste passou a pesar o pior de dois quadros seguidos (antes pesava um só, e o combate da v37 já chegava a 169 chamadas e 805 mil triângulos no quadro da sombra).
// O reflexo do chão entra no quadro em que a sombra não é refeita, então o quadro mais pesado fica igual ao de antes
export const LIMITS = { dpr: 3, calls: 175, tris: 820e3, texMB: 90, particles: 1520, passes: 7 }; // teto por quadro, conferido em tests/smoke.mjs
export const RATE = { drag: 120, live: 60, sleep: 30, sheet: 30 }, SLEEP = 180e3;
const STEPS = [1, 1.5, 2, 2.5, 3];
export class Pace {
  constructor(max) { this.max = max; this.pr = max; this.last = 0; this.touch = performance.now(); this.fast = true; this.hz = 8.3; this.reset(); }
  reset() { this.avg = 0; this.n = 0; this.good = 0; this.bad = 0; this.low = 99; }
  wake() { this.touch = performance.now(); }
  // a cada batida da tela: já é hora de desenhar o próximo quadro? devolve quanto tempo passou, ou 0
  due(now, fps) {
    const beat = now - (this.beat || now); this.beat = now; if (beat > 4 && beat < 18) this.hz += (beat - this.hz) * .1; this.low = Math.min(this.low, beat || 99);
    if (this.probe) { // prova sem desenhar nada: se nem assim a tela bate a 60, quem segura é o modo de pouca energia do iPhone, e baixar a nitidez não ajudaria
      if (this.probe < 5) this.free = Math.min(this.free, beat); if (--this.probe) return 0; this.last = now - 16; this.saver = this.free > 28; if (!this.saver) this.drop = true; this.reset(); }
    if (this.last && now - this.last < 1000 / fps - this.hz / 2) return 0; const ms = this.last ? now - this.last : 16; if (fps !== this.fps) { this.fps = fps; this.reset(); } this.last = now; return ms;
  }
  // mede só em ritmo pleno; devolve true quando a nitidez mudou
  learn(ms) {
    if (this.drop) { this.drop = false; const i = STEPS.findIndex(s => s >= this.pr - .01); if (i > 0) { this.pr = STEPS[i - 1]; this.falls = (this.falls || 0) + 1; return true; } return false; }
    if (ms > 200 || this.fps < 60) return false; const goal = 1000 / Math.min(60, this.fps); this.avg = this.avg ? this.avg * .96 + ms * .04 : ms; if (++this.n < 60) return false;
    if (this.fps > 60) { if (this.n > 120 && this.avg > 11.5 && this.avg < 15.5) this.fast = false; return false; } // 120 Hz só se vier liso; tela de 60 Hz fica em 16,7
    this.bad = this.avg > goal * 1.15 ? this.bad + 1 : 0; // uma travada solta (montar uma armadura) não conta, só falta de fôlego seguida
    if (this.bad) { if (this.bad < 50) return false; if (this.saver && this.n < 5400) return false; const held = this.low > 28; this.reset(); if (this.pr <= STEPS[0]) return false; if (held) { this.probe = 6; this.free = 1e3; return false; } /* a tela já bateu a 60 nesta medida: é fôlego mesmo, dispensa a prova */ this.drop = true; return this.learn(ms); }
    this.saver = false; const up = STEPS.find(s => s > this.pr + .01); this.good = this.avg < goal * 1.08 ? this.good + 1 : 0;
    if (up && up <= this.max + .01 && this.good > 600 * 2 ** Math.min(5, (this.falls || 1) - 1)) { this.pr = up; this.reset(); return true; } return false; // cada queda dobra a espera antes de tentar subir de novo
  }
}
