// Janelas de pagamento, baixa de títulos, quantidades, calculadora e calendário
import { r2, encargos, diasEntre } from '/core/esquema.js';
import { h, ic, api, tentar, aviso, janela, rs, din, qtd, num, lerNum, hoje, dt, G } from './util.js';
import { campo } from './campos.js';

// Faixa grande com a situação do cliente: dívida, vencido, limite e crédito.
// No Noturno isso aparecia numa letra pequena na hora de faturar (reclamação do Wender, 16/12).
export function faixaCliente(id, aoCarregar) {
  const el = h('div.faixa-cli', { role: 'status' });
  if (!id) return el;
  tentar(async () => {
    const d = await api('situacao_cliente', { id }); if (d.nada) return;
    const passou = d.limite > 0 && d.deve > d.limite + 0.004; const livre = d.limite > 0 ? Math.max(0, d.limite - d.deve) : null; const p = [];
    if (d.credito > 0) p.push(h('div.fc.cred', h('small', 'Crédito do cliente'), h('b', rs(d.credito)), h('span', d.credito_vence ? `Usar até ${dt(d.credito_vence)}` : 'Use a forma CREDITO CF')));
    else if (d.credito_vencido > 0) p.push(h('div.fc.ruim', h('small', 'Crédito passou do prazo'), h('b', rs(d.credito_vencido)), h('span', 'Não pode mais ser usado')));
    if (d.vencido > 0) p.push(h('div.fc.ruim', h('small', 'Vencido'), h('b', rs(d.vencido)), h('span', 'Conta atrasada')));
    if (d.deve > 0) p.push(h('div.fc.ruim', h('small', 'Cliente está devendo'), h('b', rs(d.deve)), h('span', 'Em aberto no contas a receber')));
    if (d.limite > 0) p.push(h('div', { class: `fc ${passou ? 'ruim' : 'ok'}` }, h('small', passou ? 'Passou do limite' : 'Limite de crédito'), h('b', passou ? rs(d.deve - d.limite) : rs(d.limite)), h('span', passou ? `Limite ${rs(d.limite)}` : `Livre: ${rs(livre)}`)));
    if (!p.length) p.push(h('div.fc.ok', h('small', 'Situação do cliente'), h('b', 'Nada em aberto'), h('span', 'Sem dívida e sem crédito')));
    el.replaceChildren(...p); if (aoCarregar) aoCarregar(d);
  })();
  return el;
}

// Quadro grande que abre ao escolher o cliente que deve (vídeo da loja, 22/12/2026): vermelho claro se tem conta vencida, amarelo se só tem conta a vencer
export function avisoCliente(d) {
  const passou = d.limite > 0 && d.deve > d.limite + 0.004; if (!(d.deve > 0) && !d.bloqueado) return; const ruim = d.vencido > 0 || d.bloqueado || passou; const dias = (k) => `${k} dia${k === 1 ? '' : 's'}`; const ct = (k) => `${k} conta${k === 1 ? '' : 's'}`;
  const cx = (c, t, v, s) => h('div', { class: `fc ${c}` }, h('small', t), h('b', v), h('span', s));
  const j = janela(d.bloqueado ? 'Cliente bloqueado' : d.vencido > 0 ? 'Cliente com conta vencida' : passou ? 'Cliente passou do limite' : 'Cliente com conta em aberto', h('div', { class: `avcli ${ruim ? 'ruim' : 'atencao'}` }, h('h3', d.nome), d.bloqueado && h('p', 'Bloqueado para venda a prazo.'),
    h('div.faixa-cli', d.vencido > 0 && cx('ruim', 'Vencido', rs(d.vencido), `${ct(d.qtd_vencidas)} · atraso de até ${dias(d.atraso)}`), d.deve > 0 && cx(ruim ? 'ruim' : 'atencao', 'Deve no total', rs(d.deve), `${ct(d.qtd)} em aberto`), d.limite > 0 && cx(passou ? 'ruim' : 'ok', 'Limite de crédito', rs(d.limite), passou ? `Passou ${rs(d.deve - d.limite)}` : `Livre: ${rs(Math.max(0, d.limite - d.deve))}`)),
    d.contas.length > 0 && h('table.grade', h('thead', h('tr', h('th', 'Conta'), h('th', 'Vencimento'), h('th', 'Situação'), h('th.d', 'Valor'))), h('tbody', d.contas.map((x) => h('tr', { class: x.atraso > 0 ? 'venc' : '' }, h('td', x.docto || '-'), h('td', dt(x.vencimento)), h('td', x.atraso > 0 ? `VENCIDA HÁ ${dias(x.atraso).toUpperCase()}` : 'A VENCER'), h('td.d', rs(x.saldo)))))),
    d.qtd > d.contas.length && h('p', `E mais ${ct(d.qtd - d.contas.length)}.`)), { larga: 'm', icone: 'alerta', botoes: [{ l: 'Entendi', i: 'ok', c: 'pri', f: (f) => f() }] });
  j.cx.classList.add(ruim ? 'jruim' : 'jatencao'); setTimeout(() => { const b = j.cx.querySelector('footer .pri'); if (b) b.focus(); }, 40);
}

// Faz a chamada; se o servidor responder que passa do permitido (428), abre a senha do supervisor e repete com ela. Devolve null se desistir.
export async function comSupervisor(rota, dados, botao, dica) {
  try { return await api(rota, dados); } catch (x) {
    if (x.status !== 428) throw x;
    return new Promise((ok) => {
      let r = null; const u = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: false }); const s = h('input', { type: 'password', autocomplete: 'new-password' }); const st = 'grid-column:1/-1;margin:0';
      const f = h('div.form', h('p', { style: st }, x.message), h('label.campo', { style: st }, h('span', 'Usuário do supervisor'), u), h('label.campo', { style: st }, h('span', 'Senha'), s), dica ? h('p', { style: st }, h('small', dica)) : '', G.previa ? h('p', { style: st }, h('small', 'Na prévia, para testar: usuário admin, senha 1234.')) : '');
      const j = janela('Senha do supervisor', f, { larga: 'p', icone: 'cadeado', aoFechar: () => ok(r), botoes: [{ l: 'Cancelar', f: (k) => k() }, { l: botao, i: 'ok', c: 'pri', f: async (fechar) => { try { r = await api(rota, { ...dados, supervisor: { login: u.value, senha: s.value } }); } catch (e) { if (![403, 429].includes(e.status)) fechar(); else { s.value = ''; s.focus(); } throw e; } fechar(); } }] });
      f.addEventListener('keydown', (k) => { if (k.key !== 'Enter') return; k.preventDefault(); if (k.target === u) s.focus(); else j.cx.querySelector('footer .pri').click(); });
    });
  }
}

// Receber uma venda: aceita várias formas e calcula o troco
export async function janelaPagamento({ reg }, depois) {
  const formas = (await api('ref', { ent: 'forma', termo: '', limite: 300 })).linhas.filter((f) => f.visivel || f.id === reg.forma_id); const total = num(reg.total_liquido); const l = [{ forma_id: reg.forma_id || 1, valor: total }]; const cx = h('div.pagtos'); const res = h('div.pagres');
  const fcred = formas.find((f) => f.tipo === 'CREDITO CLIENTE'); const usar = h('div.atalhos');
  const faixa = faixaCliente(reg.cliente_id, (d) => {
    if (!(d.credito > 0) || !fcred) return; const v = r2(Math.min(d.credito, total));
    usar.replaceChildren(h('button.bt.pri', { type: 'button', onclick: () => { const resto = r2(total - v); l.splice(0, l.length, { forma_id: fcred.id, valor: v }); if (resto > 0) l.push({ forma_id: 1, valor: resto }); des(); } }, ic('ok'), `Usar o crédito do cliente (${rs(v)})`));
  });
  const tipo = (id) => (formas.find((f) => f.id === +id) || {}).tipo; const grupos = [['A VISTA', 'À vista'], ['CARTAO', 'Cartão'], ['PRAZO', 'A prazo'], ['CHEQUE', 'Cheque'], ['CREDITO CLIENTE', 'Crédito do cliente']]; const lib = h('input', { type: 'checkbox' });
  const resumo = () => { const s = r2(l.reduce((a, p) => a + num(p.valor), 0)); const falta = r2(total - s); res.replaceChildren(h('div', h('small', 'Total da venda'), h('b', rs(total))), h('div', h('small', 'Recebido'), h('b', rs(s))), h('div', { class: falta > 0 ? 'falta' : 'troco' }, h('small', falta > 0 ? 'Falta' : 'Troco'), h('b', rs(Math.abs(falta))))); };
  const des = () => {
    cx.replaceChildren(...l.map((p, i) => {
      const s = h('select', { 'aria-label': 'Forma', onchange: () => { p.forma_id = +s.value; des(); } }, grupos.map(([t, r]) => h('optgroup', { label: r }, formas.filter((f) => f.tipo === t).map((f) => h('option', { value: f.id }, f.rotulo))))); s.value = p.forma_id; const v = h('input.d.grandao', { type: 'text', inputmode: 'decimal', value: din(p.valor), 'aria-label': 'Valor', onfocus: () => v.select(), oninput: () => { p.valor = lerNum(v.value); resumo(); }, onblur: () => { v.value = din(p.valor); } });
      return h('div.pagto', s, v, l.length > 1 && h('button.lixo', { type: 'button', title: 'Tirar', onclick: () => { l.splice(i, 1); des(); } }, ic('apagar')), tipo(p.forma_id) === 'CHEQUE' && h('div.form.tudo', [['numero', 'Nº do cheque', 'texto'], ['banco', 'Banco', 'texto'], ['vencimento', 'Bom para', 'data']].map(([n, r, t]) => campo({ n, l: r, t, w: 4 }, p[n], { mudou: (k, x) => { p[k] = x; } }))), tipo(p.forma_id) === 'PRAZO' && h('small.tudo', `Parcelas: ${(formas.find((f) => f.id === +p.forma_id) || {}).dias || '0'} dias`)); })); resumo();
  }; des();
  const rapido = h('div.atalhos', [[1, 'Dinheiro'], [95, 'Pix'], [60, 'Crédito'], [4, 'Débito'], [31, 'Boleto 30']].filter(([id]) => formas.some((f) => f.id === id)).map(([id, t]) => h('button.bt', { type: 'button', onclick: () => { l[l.length - 1].forma_id = id; des(); const i = cx.querySelectorAll('.grandao'); i[i.length - 1].focus(); } }, t)));
  janela(`Receber venda ${reg.id} – ${reg.nome || 'CONSUMIDOR'}`, [faixa, res, usar, rapido, cx, h('button.bt', { type: 'button', onclick: () => { const s = r2(l.reduce((a, p) => a + num(p.valor), 0)); if (s >= total) l[0].valor = r2(total / 2); l.push({ forma_id: 95, valor: r2(total - l.reduce((a, p) => a + num(p.valor), 0)) }); des(); } }, ic('mais'), 'Dividir em outra forma'), G.eu.perfil.admin && h('label.linha.lib', lib, 'Liberar cliente acima do limite ou em atraso')], { larga: 'm', icone: 'dinheiro', botoes: [{ l: 'Voltar', f: (f) => f() }, { l: 'Baixar', i: 'ok', k: 'End', c: 'pri', f: async (f) => { if (document.activeElement) document.activeElement.blur(); const r = await comSupervisor('acao', { ent: 'venda', id: reg.id, acao: 'baixar', dados: { pagamentos: l, liberar: lib.checked } }, 'Liberar venda'); if (!r) return; f(); await depois(r); } }] });
  setTimeout(() => { const i = cx.querySelector('.grandao'); if (i) i.focus(); }, 40);
}

// Baixa de um ou vários títulos
export function janelaBaixa(ent, titulos, depois) {
  const rec = ent === 'receber'; const um = titulos.length === 1 ? titulos[0] : null; const saldo = (t) => r2(num(t.valor) - num(t.haver)); const jur = (t) => (rec ? encargos(saldo(t), Math.max(0, diasEntre(t.vencimento, hoje())), G.cfg) : 0); const st = r2(titulos.reduce((s, t) => s + saldo(t), 0)); const js = r2(titulos.reduce((s, t) => s + jur(t), 0)); let mexeu = false;
  const tot = h('div.pagres'); const c = {}; const pinta = () => { const j = um ? num(c.juros.ler()) : c.cobrar.ler() ? js : 0; const d = um ? num(c.desconto.ler()) : 0; if (um && !mexeu) c.valor.por(r2(st + j - d)); tot.replaceChildren(h('div', h('small', 'Saldo'), h('b', rs(st))), h('div', h('small', 'Juros/multa'), h('b', rs(j))), h('div.troco', h('small', rec ? 'A receber' : 'A pagar'), h('b', rs(r2(st + j - d))))); };
  const cr = (n, l, t, v, o = {}) => (c[n] = campo({ n, l, t, w: 6, ...o }, v, { rotulo: o.r, mudou: (k) => { if (k === 'valor') mexeu = true; pinta(); } })); const cs = [cr('data', 'Data da baixa', 'data', hoje()), cr('patrimonio_id', rec ? 'Entrou em' : 'Saiu de', 'ref', rec && um && um.patrimonio_id ? um.patrimonio_id : 1, { ref: 'patrimonio', r: um && rec && um.patrimonio_id_r ? um.patrimonio_id_r : rec && um && um.patrimonio_id ? '' : 'CAIXA' }), ...(um ? [cr('juros', 'Juros / multa', 'dinheiro', js), cr('desconto', 'Desconto', 'dinheiro', 0), cr('valor', rec ? 'Valor recebido (pode ser parcial)' : 'Valor pago (pode ser parcial)', 'dinheiro', r2(st + js), { w: 12 })] : [cr('cobrar', 'Cobrar juros e multa', 'bool', rec)])];
  pinta(); janela(um ? `Baixar ${um.docto}` : `Multi Baixas – ${titulos.length} títulos`, [tot, h('div.form', cs)], { larga: 'm', icone: rec ? 'receber' : 'pagar', botoes: [{ l: 'Voltar', f: (f) => f() }, { l: 'Baixar', i: 'ok', k: 'End', c: 'pri', f: async (f) => { const d = { ent, ids: titulos.map((t) => t.id), data: c.data.ler(), patrimonio_id: c.patrimonio_id.ler() }; if (!d.patrimonio_id) throw new Error('Escolha a conta patrimônio.'); if (um) Object.assign(d, { juros: c.juros.ler(), desconto: c.desconto.ler(), valor: c.valor.ler() }); else if (c.cobrar.ler()) d.juros_por = Object.fromEntries(titulos.map((t) => [t.id, jur(t)])); const r = await api('baixa', d); f(); aviso(r.msg); if (r.alerta) aviso(r.alerta, 'erro'); await depois(); } }] });
}

export function janelaQuantidades(titulo, texto, itens, coluna, ini, gravar) {
  const v = {}; janela(titulo, [h('p', texto), h('div.rolagem', h('table.grade.ed', h('thead', h('tr', h('th', 'Código'), h('th', 'Produto'), h('th.d', 'QTDE'), h('th.d', coluna))), h('tbody', itens.map((i) => { v[i.id] = ini === 'qtde' ? num(i.qtde) : ini; const e = h('input.d', { type: 'text', inputmode: 'decimal', value: qtd(v[i.id]), 'aria-label': coluna, onfocus: () => e.select(), oninput: () => { v[i.id] = num(lerNum(e.value)); } }); return h('tr', h('td', i.produto_id), h('td', i.descricao), h('td.d', qtd(i.qtde)), h('td.d', e)); }))))], { larga: 'g', botoes: [{ l: 'Voltar', f: (f) => f() }, { l: 'Confirmar', c: 'pri', i: 'ok', f: async (f) => { await gravar(v); f(); } }] });
}

export function calculadora() {
  let e = ''; const v = h('output.calcv', '0'); const p = h('small.calce'); const ok = () => { try { const t = e.replace(/,/g, '.').replace(/%/g, '/100'); if (!/^[\d.+\-*/() ]+$/.test(t)) return; const r = calc(t); if (!Number.isFinite(r)) throw new Error(); p.textContent = e + ' ='; e = String(+r.toFixed(8)).replace('.', ','); } catch { p.textContent = 'Conta inválida'; } v.textContent = e || '0'; }; const por = (k) => { if (k === '=') return ok(); if (k === 'C') { e = ''; p.textContent = ''; } else if (k === '←') e = e.slice(0, -1); else e += k; v.textContent = e || '0'; return undefined; };
  const j = janela('Calculadora', h('div.calc', { tabIndex: 0, autofocus: true }, p, v, h('div.teclas', ['C', '←', '%', '/', '7', '8', '9', '*', '4', '5', '6', '-', '1', '2', '3', '+', '0', ',', '=' ].map((k) => h('button.bt', { type: 'button', class: k === '=' ? 'pri dobro' : '', onclick: () => por(k) }, k === '*' ? '×' : k === '/' ? '÷' : k)))), { larga: 'p', icone: 'calculadora' });
  j.cx.addEventListener('keydown', (x) => { const k = x.key === 'Enter' ? '=' : x.key === 'Backspace' ? '←' : x.key === '.' ? ',' : x.key; if (/^[\d,+\-*/%=←C]$/.test(k)) { x.preventDefault(); por(k); } });
}
function calc(t) { let i = 0; const s = t.replace(/ /g, ''); const ex = () => { let a = te(); while (s[i] === '+' || s[i] === '-') { const o = s[i++]; const b = te(); a = o === '+' ? a + b : a - b; } return a; }; const te = () => { let a = fa(); while (s[i] === '*' || s[i] === '/') { const o = s[i++]; const b = fa(); a = o === '*' ? a * b : a / b; } return a; }; const fa = () => { if (s[i] === '-') { i++; return -fa(); } if (s[i] === '(') { i++; const a = ex(); if (s[i++] !== ')') throw new Error(); return a; } const m = /^[\d.]+/.exec(s.slice(i)); if (!m) throw new Error(); i += m[0].length; return Number(m[0]); }; const r = ex(); if (i < s.length) throw new Error(); return r; }

export function calendario() {
  const H = hoje(); let [a, m] = H.split('-').map(Number); const cx = h('div'); let fer = []; const des = () => { const p = new Date(Date.UTC(a, m - 1, 1)).getUTCDay(); const n = new Date(Date.UTC(a, m, 0)).getUTCDate(); const nome = new Date(Date.UTC(a, m - 1, 15)).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }); cx.replaceChildren(h('div.calcab', h('button.bt', { type: 'button', 'aria-label': 'Mês anterior', onclick: () => { m -= 1; if (!m) { m = 12; a -= 1; } des(); } }, '‹'), h('b', nome), h('button.bt', { type: 'button', 'aria-label': 'Próximo mês', onclick: () => { m += 1; if (m > 12) { m = 1; a += 1; } des(); } }, '›')), h('div.calgr', ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => h('small', d)), Array.from({ length: p }, () => h('i')), Array.from({ length: n }, (_, k) => { const d = `${a}-${String(m).padStart(2, '0')}-${String(k + 1).padStart(2, '0')}`; const f = fer.find((x) => x.data === d); return h('span', { class: `${d === H ? 'hj' : ''} ${f ? 'fer' : ''}`, title: f ? f.descricao : dt(d) }, k + 1); }))); };
  des(); janela('Calendário', cx, { larga: 'p', icone: 'calendario' }); tentar(async () => { if (G.eu.perfil.admin) { fer = (await api('listar', { ent: 'feriado', limite: 500 })).linhas; des(); } })();
}
