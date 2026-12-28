// Prateleira de peças montadas: o herói, as miniaturas e o ajudante usam a mesma malha, e voltar a um item não remonta nada.
// Montar uma armadura custa dezenas de milissegundos; pegar da prateleira, nenhum. As sem uso mais antigas saem quando enche.
const SPARE = 14, kept = new Map();
export function take(key, make, geos) {
  let d = kept.get(key); if (d) kept.delete(key); else d = { key, n: 0, v: make() }, d.geos = geos(d.v).filter(Boolean); // volta para o fim da fila: a ordem é a do último uso
  d.n++; kept.set(key, d); return d;
}
export function give(d) {
  d.n--; let spare = 0; for (const q of kept.values()) if (!q.n) spare++;
  if (spare > SPARE) for (const q of kept.values()) if (!q.n) { for (const g of q.geos) g.dispose(); kept.delete(q.key); if (--spare <= SPARE) break; }
}
