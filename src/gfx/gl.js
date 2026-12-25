// Ligar o WebGL sem quebrar no iPhone. O Safari às vezes entrega um contexto já morto (processo de vídeo ocupado, travado
// ou sem memória) ou derruba o que estava em uso. Aqui: tenta de novo com um canvas novo, pede menos da placa a cada queda
// e anota o que houve, para o aviso da tela dizer onde parou.
const KEY = 'm3d_gl', wait = ms => new Promise(r => setTimeout(r, ms));
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
export const GL = {
  dead: 0, step: 'início', ...read(), // low: 0 = tudo ligado, 1 = mais leve, 2 = mínimo; drops: quedas com o app na tela
  save() { try { localStorage.setItem(KEY, JSON.stringify({ low: this.low, drops: this.drops, last: this.last })); } catch (e) { } },
  get note() { const os = /OS \d+_\d+/.exec(navigator.userAgent)?.[0], v = /Version\/([\d.]+)/.exec(navigator.userAgent)?.[1]; return [os, v && 'Safari ' + v, this.step, this.dead && `recusas ${this.dead}`, this.drops && `quedas ${this.drops} (${this.last})`, `modo ${this.low || 0}`].filter(Boolean).join(' · '); },
  alive(gl) { try { return !!gl && !gl.isContextLost() && gl.getShaderPrecisionFormat(gl.VERTEX_SHADER, gl.HIGH_FLOAT)?.precision > 0; } catch (e) { return false; } },
  async open(cv) {
    this.step = 'ligar o WebGL';
    for (const ms of [250, 500, 1000, 1500, 2500, 4000, 0]) {
      if (document.hidden) await new Promise(r => document.addEventListener('visibilitychange', r, { once: true })); // em segundo plano o iOS não libera a placa
      const light = this.low > 0 || this.dead > 1; let gl = null;
      try { gl = cv.getContext('webgl2', { alpha: true, depth: true, stencil: false, antialias: !light, powerPreference: light ? 'default' : 'high-performance' }); } catch (e) { }
      if (this.alive(gl)) return { cv, gl };
      this.dead++; this.busy?.(); if (!ms) break; await wait(ms); const n = cv.cloneNode(false); cv.replaceWith(n); cv = n; // um canvas com contexto morto só devolve o mesmo contexto morto
    }
    throw new Error('sem WebGL');
  },
  // caiu com o app na tela: anota, baixa a exigência e recomeça; três quedas seguidas param no aviso em vez de recarregar para sempre
  drop() { this.low = Math.min(2, (this.low || 0) + 1); this.drops = (this.drops || 0) + 1; this.last = this.step; this.save(); return this.drops <= 3; },
  steady() { if (this.drops) { this.drops = 0; this.save(); } },
  retry() { this.drops = 0; this.save(); },
};
