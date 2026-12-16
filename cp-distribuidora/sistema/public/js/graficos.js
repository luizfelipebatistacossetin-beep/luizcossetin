// Gráficos simples em SVG/HTML: barras deitadas, colunas por dia e a faixa da curva ABC
import { h, rs, qtd, curto, num, dt } from './util.js';

let dica; const mostrar = (e, t) => { if (!dica) document.body.append((dica = h('div.dica'))); dica.replaceChildren(...t.map((x, i) => h(i ? 'span' : 'b', x))); dica.style.display = 'flex'; const r = dica.getBoundingClientRect(); dica.style.left = Math.max(6, Math.min(e.clientX + 12, innerWidth - r.width - 8)) + 'px'; dica.style.top = Math.max(6, e.clientY - r.height - 12) + 'px'; };
const esconder = () => { if (dica) dica.style.display = 'none'; };
const ligar = (el, t) => { el.addEventListener('pointermove', (e) => mostrar(e, t)); el.addEventListener('pointerleave', esconder); return el; };

// itens: [{r: rótulo, v: valor, s: texto extra}]
export function barras(itens, { dinheiro = true, aoClicar } = {}) {
  if (!itens.length) return h('p.vazio', 'Sem dados no período.');
  const max = Math.max(...itens.map((i) => num(i.v)), 0.01); const f = dinheiro ? rs : qtd;
  return h('div.gbarras', itens.map((i) => ligar(h(aoClicar ? 'button.gb' : 'div.gb', { type: aoClicar ? 'button' : undefined, onclick: aoClicar && (() => aoClicar(i)) }, h('span.gr', { title: i.r }, i.r), h('span.gt', h('i', { style: `width:${Math.max(0.6, (num(i.v) / max) * 100)}%` })), h('span.gv', f(i.v), i.s && h('small', i.s))), [f(i.v), i.r, i.s].filter(Boolean))));
}
// pontos: [{data, v, q}]
export function colunas(pontos, { dinheiro = true, alto = 230, largo = 720 } = {}) {
  if (!pontos.length) return h('p.vazio', 'Sem dados no período.');
  const L = largo; const A = alto; const e = 46; const b = 24; const max = Math.max(...pontos.map((p) => num(p.v)), 1); const pot = 10 ** Math.floor(Math.log10(max)); const topo = [1, 1.5, 2, 3, 4, 5, 7.5, 10].map((k) => k * pot).find((k) => k >= max) || max; const y = (v) => 8 + (A - b - 8) * (1 - v / topo); const passo = (L - e) / pontos.length; const lg = Math.max(2, Math.min(34, passo - 2)); const ns = 'http://www.w3.org/2000/svg';
  const s = (t, a, tx) => { const n = document.createElementNS(ns, t); for (const [k, v] of Object.entries(a)) n.setAttribute(k, v); if (tx !== undefined) n.textContent = tx; return n; }; const svg = s('svg', { viewBox: `0 0 ${L} ${A}`, class: 'gcol', role: 'img', 'aria-label': 'Gráfico por dia' });
  for (const k of [0, 0.5, 1]) { svg.append(s('line', { x1: e, x2: L, y1: y(topo * k), y2: y(topo * k), class: 'gl' }), s('text', { x: e - 6, y: y(topo * k) + 4, 'text-anchor': 'end', class: 'gx' }, curto(topo * k))); }
  const cada = Math.ceil(pontos.length / 8);
  pontos.forEach((p, i) => { const x = e + i * passo + (passo - lg) / 2; const y0 = y(0); const yt = Math.min(y0 - 1, y(Math.max(0, num(p.v)))); const r = Math.min(4, lg / 2, y0 - yt); const g = s('g', { class: 'gc' }); g.append(s('rect', { x: e + i * passo, y: 0, width: passo, height: A - b, fill: 'transparent' })); if (num(p.v) > 0) g.append(s('path', { d: `M${x},${y0}V${yt + r}Q${x},${yt} ${x + r},${yt}H${x + lg - r}Q${x + lg},${yt} ${x + lg},${yt + r}V${y0}Z`, class: 'gp' })); if (i % cada === 0) svg.append(s('text', { x: x + lg / 2, y: A - 7, 'text-anchor': 'middle', class: 'gx' }, dt(p.data).slice(0, 5))); svg.append(ligar(g, [dinheiro ? rs(p.v) : qtd(p.v), dt(p.data), p.q !== undefined ? `${p.q} venda(s)` : ''].filter(Boolean))); });
  return svg;
}
export function faixaABC(classes) {
  return h('div.abc', h('div.abcfaixa', classes.filter((c) => c.pct > 0).map((c) => ligar(h('i', { class: 'c' + c.classe, style: `flex:${c.pct}` }, c.pct >= 8 ? `${c.classe} · ${qtd(Math.round(c.pct))}%` : c.classe), [`Classe ${c.classe}`, `${c.itens} itens`, rs(c.total)]))), h('table.grade.peq', h('thead', h('tr', h('th', 'Classe'), h('th.d', 'Itens'), h('th.d', 'Venda'), h('th.d', '% da venda'))), h('tbody', classes.map((c) => h('tr', h('td', h('span.classe', { class: 'c' + c.classe }, c.classe)), h('td.d', qtd(c.itens)), h('td.d', rs(c.total)), h('td.d', qtd(c.pct) + '%'))))));
}
