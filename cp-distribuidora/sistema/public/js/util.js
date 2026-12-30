// Peças comuns das telas: criar elementos, formatar, avisos, janelas e chamadas ao sistema
import { IC } from './icones.js';

export const G = { eu: null, cfg: {}, previa: false, token: null, loja: null, chamar: null, abrir: null };

export function h(tag, p, ...f) {
  const [t, ...cl] = tag.split('.'); const e = document.createElement(t || 'div'); if (cl.length) e.className = cl.join(' ');
  if (p && (typeof p !== 'object' || p.nodeType || Array.isArray(p))) { f.unshift(p); p = null; }
  for (const [k, v] of Object.entries(p || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v; else if (k === 'class') e.className += (e.className ? ' ' : '') + v; else if (k === 'style') e.style.cssText = v;
    else if (k in e && !['list', 'form', 'type'].includes(k)) e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...f.flat(5).filter((x) => x !== null && x !== undefined && x !== false).map((x) => (x.nodeType ? x : document.createTextNode(String(x)))));
  return e;
}
export const ic = (n, t = 20) => { const s = document.createElement('span'); s.className = 'ic'; s.innerHTML = `<svg viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || IC.lista}</svg>`; return s; };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); const nfq = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });
export const num = (v) => +v || 0;
export const din = (v) => (v === null || v === undefined || v === '' ? '' : nf2.format(num(v)));
export const rs = (v) => 'R$ ' + nf2.format(num(v));
export const qtd = (v) => (v === null || v === undefined || v === '' ? '' : nfq.format(num(v)));
const nf4 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 4 });
export const num4 = (v) => (v === null || v === undefined || v === '' ? '' : nf4.format(num(v))); // campo que se edita: não perde casa ao gravar (6,3175%)
export const dt = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : '');
export const curto = (v) => { v = num(v); return Math.abs(v) >= 1e6 ? nfq.format(Math.round(v / 1e5) / 10) + ' mi' : Math.abs(v) >= 1e4 ? nfq.format(Math.round(v / 100) / 10) + ' mil' : nfq.format(Math.round(v)); };
export function lerNum(s) { s = String(s ?? '').replace(/[R$\s]/g, ''); if (!s) return null; if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); const v = Number(s); return Number.isFinite(v) ? v : null; }
export const hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Belem' });
export const agora = () => new Date().toLocaleTimeString('pt-BR', { timeZone: 'America/Belem', hour: '2-digit', minute: '2-digit' });
export const dias = (d, k) => new Date(Date.parse(d) + k * 864e5).toISOString().slice(0, 10);
export const mesIni = () => hoje().slice(0, 8) + '01';

const CORSIT = { 'EM ABERTO': 'amb', PENDENTE: 'amb', FILA: 'amb', ATIVA: 'amb', DIVERGENTE: 'ver', BAIXADO: 'vde', ATIVO: 'vde', ENVIADO: 'vde', ENTREGUE: 'vde', RECEBIDA: 'vde', FATURADO: 'vde', CONCLUIDA: 'vde', CONFERIDA: 'vde', PAGO: 'vde', FEITO: 'vde', CANCELADO: 'ver', CANCELADA: 'ver', BLOQUEADO: 'ver', DENEGADO: 'ver', DEVOLVIDO: 'ver', INATIVO: 'cza', INUTILIZADO: 'cza' };
export const sit = (s) => h('span.sit', { class: CORSIT[s] || 'azl' }, s || '-');
export function celula(c, v, l) {
  if (c.t === 'sit' || c.n === 'situacao') return sit(v);
  if (c.t === 'ref') return l[c.n + '_r'] || (v ?? '');
  if (c.t === 'dinheiro') return din(v);
  if (c.t === 'num' || c.t === 'inteiro') return qtd(v);
  if (c.t === 'data') return dt(v);
  if (c.t === 'bool') return v ? 'Sim' : 'Não';
  if (c.t === 'foto') return v ? h('img.mini', { src: v, loading: 'lazy', alt: '' }) : h('span.semfoto', ic('foto', 16));
  if (c.t === 'classe') return h('span.classe', { class: 'c' + v }, v);
  return v ?? '';
}
export const direita = (c) => ['dinheiro', 'num', 'inteiro'].includes(c.t);

// ---------------------------------------------------------------- avisos e janelas
export function aviso(msg, tipo = 'ok') {
  let z = document.getElementById('avisos'); if (!z) document.body.append((z = h('div', { id: 'avisos', role: 'status', 'aria-live': 'polite' })));
  const e = h('div.aviso', { class: tipo, onclick: () => e.remove() }, ic(tipo === 'ok' ? 'ok' : 'alerta'), h('span', msg)); z.append(e); setTimeout(() => e.remove(), tipo === 'ok' ? 4000 : 8000);
}
const pilha = [];
export const temJanela = () => pilha.length > 0;
export function janela(titulo, corpo, { botoes = [], larga = '', aoFechar, icone } = {}) {
  const antes = document.activeElement; const fechar = (v) => { const i = pilha.indexOf(j); if (i < 0) return; pilha.splice(i, 1); fundo.remove(); if (antes && antes.focus && antes.isConnected) antes.focus(); if (aoFechar) aoFechar(v); };
  const cx = h('div.janela', { class: larga, role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo }, h('header', icone && ic(icone), h('h2', titulo), h('button.x', { 'aria-label': 'Fechar', onclick: () => fechar() }, ic('abortar'))), h('div.corpo', corpo), botoes.length ? h('footer', botoes.map((b) => h('button.bt', { class: b.c || '', type: 'button', onclick: async (e) => { const bt = e.currentTarget; bt.disabled = true; try { await b.f(fechar); } catch (x) { aviso(x.message, 'erro'); } finally { bt.disabled = false; } } }, b.i && ic(b.i), h('span', b.l), b.k && h('kbd', b.k)))) : null);
  const fundo = h('div.fundo', cx); const j = { fechar, cx, botoes }; pilha.push(j); document.body.append(fundo);
  const foco = cx.querySelector('[autofocus],.corpo input:not([type=hidden]):not([readonly]),.corpo select,.corpo textarea,footer .pri') || cx.querySelector('button'); if (foco) setTimeout(() => foco.focus(), 20);
  return j;
}
document.addEventListener('keydown', (e) => {
  const j = pilha[pilha.length - 1]; if (!j) return; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); j.fechar(); return; }
  if (e.key === 'Enter' && document.activeElement.tagName === 'BUTTON') return; const b = j.botoes.findIndex((x) => x.k === e.key); if (b >= 0) { e.preventDefault(); e.stopImmediatePropagation(); j.cx.querySelectorAll('footer .bt')[b].click(); return; }
  if (e.key === 'Tab') { const f = [...j.cx.querySelectorAll('button,input,select,textarea,a[href]')].filter((x) => !x.disabled && x.offsetParent); if (!f.length) return; const [a, z] = [f[0], f[f.length - 1]]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
}, true);
export const perguntar = (msg, { sim = 'Sim', nao = 'Não', perigo } = {}) => new Promise((ok) => { let r = false; janela('Confirmar', h('p.grande', msg), { larga: 'p', icone: 'alerta', aoFechar: () => ok(r), botoes: [{ l: nao, f: (x) => x() }, { l: sim, c: perigo ? 'per' : 'pri', f: (x) => { r = true; x(); } }] }); setTimeout(() => { const b = document.querySelector('.fundo:last-of-type footer .bt:last-child'); if (b) b.focus(); }, 30); });

// ---------------------------------------------------------------- chamada ao sistema
export async function api(rota, dados) {
  const b = document.body; b.dataset.espera = num(b.dataset.espera) + 1;
  try { return await G.chamar(rota, dados); } catch (e) {
    if (e.status === 401 && rota !== 'login' && G.eu) { G.eu = null; document.dispatchEvent(new CustomEvent('saiu')); }
    if (!e.aviso) { console.error(rota, e); throw new Error(e.rede ? 'Sem conexão com o servidor.' : 'Algo deu errado. Tente de novo.'); } throw e;
  } finally { b.dataset.espera = num(b.dataset.espera) - 1; }
}
export const tentar = (f) => async (...a) => { try { return await f(...a); } catch (e) { aviso(e.message, 'erro'); return undefined; } };
// NFC-e só sai do computador do caixa (Wender, 17/12/2026): cada computador marca isso em Configurações
export const caixaNfce = (v) => { try { if (v !== undefined) localStorage.setItem('cp_nfce', v ? '1' : '0'); return localStorage.getItem('cp_nfce') === '1'; } catch { return false; } };
// Cada computador tem a sua impressora (frente: cupom Epson; caixa: HP A4): vazio = usa o papel da loja
export const papelAqui = (v) => { try { if (v !== undefined) localStorage.setItem('cp_papel', v || ''); return localStorage.getItem('cp_papel') || ''; } catch { return ''; } };
export const pode = (tela, l) => { const p = G.eu.perfil; return !!(p.admin || String(p.permissoes[tela] || '').includes(l)); };
export const verCusto = () => G.eu.perfil.admin || G.eu.perfil.ver_custo;

// ---------------------------------------------------------------- tabela simples
export function tabela(cols, linhas, { tot, clique, duplo, vazio = 'Nada encontrado.', classe, selecao } = {}) {
  const tb = h('tbody'); const por = (l) => {
    const tr = h('tr', { tabIndex: duplo || clique ? 0 : undefined, class: classe ? classe(l) : '', onclick: () => { if (selecao === false) return; tb.querySelectorAll('tr.sel').forEach((x) => x.classList.remove('sel')); tr.classList.add('sel'); if (clique) clique(l, tr); }, ondblclick: duplo && (() => duplo(l)), onkeydown: duplo && ((e) => { if (e.key === 'Enter' && e.target === tr) { e.preventDefault(); e.stopPropagation(); duplo(l); } }) }, cols.map((c) => h('td', { class: direita(c) ? 'd' : '', 'data-l': c.l }, c.f ? c.f(l) : celula(c, l[c.n], l)))); tr.linha = l; return tr; };
  tb.append(...linhas.map(por)); const t = h('table.grade', h('thead', h('tr', cols.map((c) => h('th', { class: direita(c) ? 'd' : '' }, c.l)))), tb, tot && Object.keys(tot).length ? h('tfoot', h('tr', cols.map((c, i) => h('td', { class: direita(c) ? 'd' : '' }, c.n in tot ? celula(c, tot[c.n], tot) : i === 0 ? 'Total' : '')))) : null);
  const cx = h('div.rolagem', t, linhas.length ? null : h('p.vazio', vazio)); cx.mais = (l) => tb.append(...l.map(por)); cx.corpo = tb; return cx;
}

// ---------------------------------------------------------------- arquivos
export function baixar(nome, conteudo, tipo = 'text/plain;charset=utf-8') { const a = h('a', { href: URL.createObjectURL(new Blob([conteudo], { type: tipo })), download: nome }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
export function excel(nome, cols, linhas) {
  const cel = (c, l) => { let v = c.t === 'ref' ? l[c.n + '_r'] ?? l[c.n] : l[c.n]; if (c.t === 'data') v = dt(v); else if (direita(c)) v = v === null || v === undefined ? '' : String(v).replace('.', ','); else if (c.t === 'bool') v = v ? 'Sim' : 'Não'; v = String(v ?? ''); if (!direita(c) && /^[=+\-@]/.test(v)) v = "'" + v; return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  baixar(nome.replace(/[^\wÀ-ú -]/g, '') + '.csv', '﻿' + [cols.map((c) => c.l).join(';'), ...linhas.map((l) => cols.map((c) => cel(c, l)).join(';'))].join('\r\n'), 'text/csv;charset=utf-8'); aviso('Arquivo baixado. Abre direto no Excel.');
}
export const lerArquivo = (aceita, texto = true) => new Promise((ok) => { const i = h('input', { type: 'file', accept: aceita, onchange: () => { const f = i.files[0]; if (!f) return ok(null); const r = new FileReader(); r.onload = () => ok({ nome: f.name, dados: r.result }); if (texto === 'bin') r.readAsArrayBuffer(f); else if (texto) r.readAsText(f); else r.readAsDataURL(f); } }); i.click(); });
export const zap = (cel, texto) => { const n = String(cel || '').replace(/\D/g, ''); if (n.length < 10) return aviso('Cliente sem celular cadastrado.', 'erro'); window.open(`https://wa.me/${n.length <= 11 ? '55' + n : n}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener'); return undefined; };
const scripts = {};
export const carregar = (src) => (scripts[src] = scripts[src] || new Promise((ok, erro) => document.head.append(h('script', { src, onload: ok, onerror: () => erro(new Error('Não carregou ' + src)) }))));

// barra de data com períodos prontos
export function periodo(de, ate, mudou, futuro) {
  const a = h('input', { type: 'date', value: de, 'aria-label': 'Data inicial' }); const b = h('input', { type: 'date', value: ate, 'aria-label': 'Data final' }); const H = hoje(); const mudar = (x, y) => { a.value = x; b.value = y; if (mudou) mudou(); }; a.onchange = b.onchange = () => mudou && mudou();
  const ult = dias(mesIni(), -1); const op = futuro ? [['Vencidas', '2000-01-01', dias(H, -1)], ['Hoje', H, H], ['7 dias', H, dias(H, 7)], ['30 dias', H, dias(H, 30)], ['Tudo', '2000-01-01', '2099-12-31']] : [['Hoje', H, H], ['7 dias', dias(H, -6), H], ['Mês', mesIni(), H], ['Mês passado', ult.slice(0, 8) + '01', ult], ['90 dias', dias(H, -89), H], ['Tudo', '2000-01-01', '2099-12-31']];
  return { el: h('div.periodo', h('label.campo', h('span', 'Data inicial'), a), h('label.campo', h('span', 'Data final'), b), h('div.atalhos', op.map(([l, x, y]) => h('button.mini-bt', { type: 'button', onclick: () => mudar(x, y) }, l)))), v: () => ({ de: a.value, ate: b.value }) };
}
