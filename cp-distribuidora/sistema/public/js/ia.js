// Assistente com IA: conversa em português e usa os mesmos comandos do sistema, com a permissão de quem está usando.
// Cérebro sem API paga: no servidor da loja, o Ollama (rota /api/ia_chat do server.js); na prévia, um modelo pequeno no navegador.
// A IA só pede comandos. Quem executa é esta tela, pelas mesmas rotas das outras telas, então o servidor confere a permissão.
import { MENU } from '/core/esquema.js';
import { h, ic, api, aviso, perguntar, rs, qtd, dt, hoje, dias, mesIni, G, pode, num } from './util.js';

const MODELO_NAV = (f16) => `Qwen2.5-3B-Instruct-${f16 ? 'q4f16_1' : 'q4f32_1'}-MLC`;
const sa = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const isoDe = (s) => { s = String(s || '').trim(); let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); if (m) return s; m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/.exec(s); if (!m) return ''; const a = m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : hoje().slice(0, 4); return `${a}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; };

// ------------------------------------------------------------ telas que dá para abrir pelo nome
function telas() {
  const l = [['Início', 'tela:inicio']];
  for (const [, gs] of MENU) for (const [, bs] of gs) for (const [n, , , d] of bs) { if (Array.isArray(d)) for (const [n2, d2] of d) l.push([n2, d2]); else l.push([n, d]); }
  for (const r of G.eu.rel) l.push([r.t, 'rel:' + r.id]);
  return l;
}
function acharTela(nome) {
  const s = sa(nome).replace(/^(a |o )?(tela|cadastro|menu)( de| do| da)? /, ''); if (!s) return null; const l = telas();
  return l.find(([n]) => sa(n) === s) || l.find(([n]) => sa(n).startsWith(s)) || l.find(([n]) => sa(n).includes(s)) || l.find(([n]) => s.split(/\s+/).every((p) => sa(n).includes(p))) || null;
}

// ------------------------------------------------------------ formatação
const fmt = (t, v) => (v === null || v === undefined || v === '' ? '-' : t === 'dinheiro' ? rs(v) : t === 'data' ? dt(v) : ['num', 'inteiro'].includes(t) ? qtd(v) : String(v));
function cartao(titulo, icone, cols, linhas, { ir, botoes = [], rodape } = {}) {
  return h('div.cart', h('h4', ic(icone, 18), titulo), linhas.length ? h('table', h('thead', h('tr', cols.map((c) => h('th', { class: ['dinheiro', 'num', 'inteiro'].includes(c.t) ? 'd' : '' }, c.l)))), h('tbody', linhas.map((x) => h('tr', { 'data-ir': ir ? '1' : null, title: ir ? 'Abrir' : null, onclick: ir ? () => ir(x) : null }, cols.map((c) => h('td', { class: ['dinheiro', 'num', 'inteiro'].includes(c.t) ? 'd' : '' }, fmt(c.t, x[c.n]))))))) : h('p.vazio', 'Nada encontrado.'), rodape && h('p.rod', rodape), botoes.length ? h('footer', botoes.map(([l, f, i]) => h('button.mini-bt', { type: 'button', onclick: f }, i && ic(i, 16), l))) : null);
}
// produto mais provável primeiro: palavra inteira igual, começa com o nome procurado, tem tudo, tem estoque
function ordenar(l, busca) {
  const pal = sa(busca).split(/\s+/).filter(Boolean); const nota = (x) => { const d = sa(x.descricao); const tk = new Set(d.split(/[^a-z0-9.,/]+/)); return pal.filter((p) => tk.has(p)).length * 3 + (d.startsWith(pal[0]) ? 4 : 0) + (pal.every((p) => d.includes(p)) ? 2 : 0) + (num(x.estoque) > 0 ? 1 : 0); };
  return l.map((x, i) => [nota(x), i, x]).sort((a, z) => z[0] - a[0] || a[1] - z[1]).map((x) => x[2]);
}
const linhaTexto =(cols, x) => cols.map((c) => `${c.l}: ${fmt(c.t, x[c.n])}`).join(' | ');

// ------------------------------------------------------------ comandos (o que a IA pode pedir)
const FERR = {
  async produto({ busca }) {
    const b = String(busca || '').trim(); if (!b) return { texto: 'Faltou dizer qual produto.' };
    let l = (await api('produtos', { termo: b, limite: 40 })).linhas;
    if (!l.length && b.includes(' ')) l = (await api('produtos', { termo: b.split(/\s+/).filter((p) => p.length > 2).slice(0, 2).join(' '), limite: 40 })).linhas;
    l = ordenar(l, b).slice(0, 8);
    for (const x of l) { x.preco_v = num(x.preco_final) || num(x.preco_loja) || num(x.preco); x.disp = num(x.estoque) - num(x.reserva); }
    const cols = [{ n: 'id', l: 'Cód.' }, { n: 'descricao', l: 'Produto' }, { n: 'marca', l: 'Marca' }, { n: 'preco_v', l: 'Preço', t: 'dinheiro' }, { n: 'estoque', l: 'Estoque', t: 'num' }];
    const texto = l.length ? `${l.length} produto(s) para "${b}":\n` + l.map((x) => `cód ${x.id} | ${x.descricao} | marca ${x.marca || '-'} | preço ${x.preco_v ? rs(x.preco_v) : 'SEM PREÇO'}${num(x.promo_preco) ? ` | promoção ${rs(x.promo_preco)}` : ''}${num(x.atacado_min) ? ` | atacado ${rs(x.atacado_preco)} a partir de ${qtd(x.atacado_min)}` : ''} | estoque ${qtd(x.estoque)}${num(x.reserva) ? ` (reservado ${qtd(x.reserva)})` : ''}${x.locacao ? ` | locação ${x.locacao}` : ''}${x.outras ? ` | outras lojas: ${x.outras}` : ''}${x.custo_base !== undefined && x.custo_base !== null ? ` | custo ${rs(x.custo_base)}` : ''}`).join('\n') : `Nenhum produto encontrado com "${b}".`;
    return { texto, cartao: cartao(`Produtos: ${b}`, 'produto', cols, l, { ir: (x) => G.abrir('ent:produto', { id: x.id }) }) };
  },

  async cliente({ busca }) {
    const b = String(busca || '').trim(); if (!b) return { texto: 'Faltou dizer qual cliente.' };
    const l = (await api('ref', { ent: 'cliente', termo: b, limite: 6 })).linhas; if (!l.length) return { texto: `Nenhum cliente encontrado com "${b}".` };
    const cols = [{ n: 'id', l: 'Cód.' }, { n: 'rotulo', l: 'Cliente' }, { n: 'celular', l: 'Celular' }, { n: 'cidade', l: 'Cidade' }];
    let texto = `${l.length} cliente(s):\n` + l.map((x) => `cód ${x.id} | ${x.rotulo} | ${x.celular || 'sem celular'} | ${x.cidade || '-'}`).join('\n'); let extra = null;
    if (l.length === 1 && pode('cliente', 'v')) {
      const hc = await api('historico_cliente', { id: l[0].id }); const ab = hc.titulos.filter((t) => t.situacao === 'EM ABERTO'); const saldo = (t) => num(t.valor) - num(t.haver); const venc = ab.filter((t) => t.vencimento < hoje());
      const ult = hc.vendas.find((v) => v.situacao === 'BAIXADO');
      texto += `\nÚltima compra: ${ult ? `${dt(ult.data)} de ${rs(ult.total_liquido)}` : 'nenhuma'}. Compras: ${hc.vendas.filter((v) => v.situacao === 'BAIXADO').length}. Em aberto: ${ab.length} título(s), ${rs(ab.reduce((s, t) => s + saldo(t), 0))}; vencido: ${rs(venc.reduce((s, t) => s + saldo(t), 0))}. Crédito: ${rs(hc.credito)}.`;
      if (hc.produtos.length) texto += `\nMais compra: ${hc.produtos.slice(0, 4).map((p) => `${p.descricao} (${qtd(p.qtde)})`).join('; ')}.`;
      extra = h('p.rod', `Última compra: ${ult ? `${dt(ult.data)} · ${rs(ult.total_liquido)}` : 'nenhuma'} · Em aberto: ${rs(ab.reduce((s, t) => s + saldo(t), 0))} · Vencido: ${rs(venc.reduce((s, t) => s + saldo(t), 0))}`);
    }
    const c = cartao(`Clientes: ${b}`, 'cliente', cols, l, { ir: (x) => G.abrir('ent:cliente', { id: x.id }) }); if (extra) c.insertBefore(extra, c.querySelector('footer'));
    return { texto, cartao: c };
  },

  async resumo() {
    const p = await api('painel'); const t = []; const lin = [];
    if (p.v) { t.push(`Vendas hoje: ${rs(p.v.hoje)} em ${p.v.qhoje} venda(s). Ontem: ${rs(p.v.ontem)}. No mês: ${rs(p.v.mes)} em ${p.v.qmes} venda(s). Mês passado até o mesmo dia: ${rs(p.v.ant)}.`); lin.push(['Vendas hoje', rs(p.v.hoje)], ['Vendas no mês', rs(p.v.mes)]); }
    for (const [k, n] of [['receber', 'A receber'], ['pagar', 'A pagar']]) if (p[k]) { t.push(`${n}: hoje ${rs(p[k].hoje)}, vencido ${rs(p[k].venc)} (${p[k].qvenc} título(s)), total em aberto ${rs(p[k].total)}.`); lin.push([`${n} hoje`, rs(p[k].hoje)], [`${n} vencido`, rs(p[k].venc)]); }
    if (p.minimo !== undefined) { t.push(`Estoque: ${p.minimo} produto(s) abaixo do mínimo, ${p.zerados} zerado(s) de ${p.ativos} ativos.`); lin.push(['Abaixo do mínimo', p.minimo], ['Produtos zerados', p.zerados]); }
    const pd = p.pend || {}; t.push(`Pendências: ${pd.vendas || 0} venda(s) para receber no caixa, ${pd.orcamentos || 0} orçamento(s) abertos, ${pd.entregas || 0} entrega(s), ${pd.separacao || 0} separação(ões), ${pd.nfce || 0} NFC-e sem enviar.`); lin.push(['Vendas para receber no caixa', pd.vendas || 0], ['Orçamentos abertos', pd.orcamentos || 0]);
    if (p.exemplo) t.push('Atenção: as vendas e contas da prévia são dados de exemplo.');
    return { texto: t.join('\n'), cartao: cartao('Resumo de hoje', 'grafico', [{ n: 0, l: 'Item' }, { n: 1, l: 'Valor' }], lin, { botoes: [['Abrir o início', () => G.abrir('tela:inicio'), 'inicio']] }) };
  },

  async contas({ tipo }) {
    const k = sa(tipo).includes('pag') ? 'pagar' : 'receber'; if (!pode(k, 'v')) return { texto: `O usuário não tem permissão para ver as contas a ${k}.`, cartao: h('div.m.sis', `Seu usuário não tem acesso às contas a ${k}.`) };
    const l = (await api('resumo', { ent: k })).linhas; const s = (c) => l.reduce((a, x) => a + num(x[c]), 0);
    const cols = [{ n: 'nome', l: k === 'receber' ? 'Cliente' : 'Fornecedor' }, { n: 'vencido', l: 'Vencido', t: 'dinheiro' }, { n: 'total', l: 'Total', t: 'dinheiro' }];
    const texto = `Contas a ${k} em aberto: ${l.length} pessoa(s), total ${rs(s('total'))}, vencido ${rs(s('vencido'))}.\n` + l.slice(0, 10).map((x) => `${x.nome || 'SEM NOME'} | ${x.titulos} título(s) | vencido ${rs(x.vencido)} | total ${rs(x.total)}`).join('\n');
    return { texto, cartao: cartao(`Contas a ${k}`, k === 'receber' ? 'receber' : 'pagar', cols, l.slice(0, 8), { rodape: `Total ${rs(s('total'))} · vencido ${rs(s('vencido'))}`, botoes: [[`Abrir contas a ${k}`, () => G.abrir('ent:' + k), 'abrir']] }) };
  },

  async relatorio({ id, de, ate, dias: d }) {
    const r0 = G.eu.rel.find((r) => r.id === id) || G.eu.rel.find((r) => sa(r.t) === sa(id)); if (!r0) return { texto: `Relatório "${id}" não existe ou o usuário não tem permissão. Use um dos IDs da lista.` };
    const f = {}; if (isoDe(de)) f.de = isoDe(de); if (isoDe(ate)) f.ate = isoDe(ate); if (num(d) > 0) f.dias = num(d);
    const r = await api('relatorio', { id: r0.id, f }); const cols = r.cols.slice(0, 6);
    const tot = Object.entries(r.tot || {}).map(([k, v]) => { const c = r.cols.find((x) => x.n === k); return `${c ? c.l : k}: ${fmt(c && c.t, v)}`; }).join(' | ');
    const texto = `${r.t} (${r.filtro}). ${r.linhas.length} linha(s).${tot ? ` Totais: ${tot}.` : ''}${(r.resumo || []).length ? ' ' + r.resumo.map((x) => `${x.l}: ${x.t === 'dinheiro' ? rs(x.v) : x.v}${x.s ? ` (${x.s})` : ''}`).join('; ') + '.' : ''}\n` + r.linhas.slice(0, 10).map((x) => linhaTexto(cols, x)).join('\n');
    const vis = r.cols.filter((c) => !['pos', 'cod', 'id', 'celular', 'barras', 'locacao', 'pct', 'acum'].includes(c.n)); const vc = vis.filter((c) => !['dinheiro', 'num', 'inteiro'].includes(c.t)).slice(0, 2).concat([vis.find((c) => c.n in (r.tot || {}) && c.t === 'dinheiro') || vis.find((c) => c.n in (r.tot || {})) || vis.filter((c) => ['dinheiro', 'num', 'inteiro'].includes(c.t)).slice(-1)[0]].filter(Boolean));
    return { texto, cartao: cartao(`${r.t} · ${r.filtro}`, 'lista', vc, r.linhas.slice(0, 8), { rodape: [r.linhas.length > 8 ? `Mostrando 8 de ${r.linhas.length}.` : '', tot].filter(Boolean).join(' · '), botoes: [['Abrir o relatório completo', () => G.abrir('rel:' + r0.id), 'abrir']] }) };
  },

  async orcamento({ cliente, itens }) {
    if (!pode('orcamento', 'g')) return { texto: 'O usuário não tem permissão para fazer orçamento.', cartao: h('div.m.sis', 'Seu usuário não tem acesso a orçamento.') };
    const lista = (Array.isArray(itens) ? itens : []).filter((i) => i && i.produto).slice(0, 30); if (!lista.length) return { texto: 'Faltou dizer os produtos e as quantidades.' };
    let cli = null; if (cliente && !/^(consumidor|nenhum|sem cliente|-)$/i.test(String(cliente).trim())) { const c = (await api('ref', { ent: 'cliente', termo: String(cliente), limite: 3 })).linhas; if (!c.length) return { texto: `Não achei o cliente "${cliente}". Pergunte o nome certo ou faça para CONSUMIDOR.` }; cli = c[0]; }
    const ok = []; const falta = [];
    for (const i of lista) { const p = ordenar((await api('produtos', { termo: String(i.produto), limite: 30, cliente_id: cli ? cli.id : null })).linhas, i.produto)[0]; if (!p) { falta.push(i.produto); continue; } ok.push({ produto_id: p.id, descricao: p.descricao, und: p.und || 'UN', qtde: num(i.qtde) || 1, valor: num(p.preco_final) || num(p.preco) }); }
    if (falta.length) return { texto: `Não achei estes produtos: ${falta.join(', ')}. Peça o nome certo antes de montar o orçamento.` };
    const total = ok.reduce((s, x) => s + x.qtde * x.valor, 0); const semPreco = ok.filter((x) => !x.valor);
    const conf = h('div', h('p', h('b', `Orçamento para ${cli ? cli.rotulo : 'CONSUMIDOR'}`)), h('table.grade', h('tbody', ok.map((x) => h('tr', h('td', `${qtd(x.qtde)} ×`), h('td', x.descricao), h('td', { style: 'text-align:right' }, rs(x.qtde * x.valor)))))), h('p.grande', 'Total: ', h('b', rs(total))), semPreco.length ? h('p', `Sem preço: ${semPreco.map((x) => x.descricao).join(', ')}.`) : null, h('p', 'Gravar este orçamento?'));
    if (!(await perguntar(conf, { sim: 'Gravar orçamento' }))) return { texto: 'O usuário não quis gravar o orçamento. Nada foi gravado.' };
    let vend = G.eu.usuario.funcionario_id; if (!vend) { const f = (await api('ref', { ent: 'funcionario', limite: 50 })).linhas; vend = (f.find((x) => x.vendedor) || f[0] || {}).id; }
    const r = await api('gravar', { ent: 'orcamento', reg: { data: hoje(), cliente_id: cli ? cli.id : null, nome: cli ? cli.rotulo : 'CONSUMIDOR', vendedor_id: vend }, subs: { itens: ok } });
    G.abrir('ent:orcamento', { id: r.id });
    return { texto: `Orçamento nº ${r.id} gravado para ${cli ? cli.rotulo : 'CONSUMIDOR'}, ${ok.length} item(ns), total ${rs(total)}. A tela do orçamento foi aberta.`, cartao: cartao(`Orçamento nº ${r.id}`, 'orcamento', [{ n: 'qtde', l: 'QTDE', t: 'num' }, { n: 'descricao', l: 'Produto' }, { n: 'valor', l: 'Valor', t: 'dinheiro' }], ok, { rodape: `Total ${rs(total)}`, botoes: [['Abrir o orçamento', () => G.abrir('ent:orcamento', { id: r.id }), 'abrir']] }) };
  },

  async abrir({ tela }) {
    const t = acharTela(tela); if (!t) return { texto: `Não achei a tela "${tela}".` };
    await G.abrir(t[1]); return { texto: `Abri a tela ${t[0]}.` };
  },
};

// ------------------------------------------------------------ instrução para a IA
function sistema() {
  const e = G.eu; const lj = e.lojas.find((l) => l.id === G.loja) || {}; const h0 = hoje();
  return `Você é o assistente do sistema de gestão da CP Distribuidora (produtos de limpeza automotiva, Xinguara-PA).
Hoje é ${dt(h0)} (${h0}). Usuário: ${e.usuario.nome}, perfil ${e.perfil.descricao}, loja ${lj.fantasia || ''}.
Responda SEMPRE só com um objeto JSON, de um destes jeitos:
1) Para usar o sistema: {"ferramenta":"NOME","args":{...}}
2) Para falar com o usuário: {"resposta":"texto curto em português"}
Ferramentas:
- produto {"busca":"texto"}: preço, estoque e locação (nome, marca, código ou código de barras).
- cliente {"busca":"nome"}: dados do cliente, última compra e quanto deve.
- resumo {}: vendas de hoje e do mês, contas de hoje e vencidas, pendências, estoque baixo.
- contas {"tipo":"receber" ou "pagar"}: títulos em aberto por pessoa.
- relatorio {"id":"ID","de":"AAAA-MM-DD","ate":"AAAA-MM-DD","dias":N}: roda um relatório. IDs: ${e.rel.map((r) => `${r.id} (${r.t})`).join(', ')}.
- orcamento {"cliente":"nome ou vazio","itens":[{"produto":"texto","qtde":N}]}: monta um orçamento de venda (cotação para cliente). O sistema mostra e pede confirmação antes de gravar.
- abrir {"tela":"nome"}: abre uma tela do sistema, ex.: Venda, Cliente, Contas a Receber, Cotação, Frente de Caixa.
Regras:
- Para qualquer número, preço, estoque ou nome, use uma ferramenta. Nunca invente.
- Depois do RESULTADO, responda {"resposta":...} usando só o que veio nele. Seja curto: a tabela já aparece na tela.
- Sem período: mês atual (de ${mesIni()} até ${h0}). "Ontem", "esta semana", "mês passado", "últimos N dias": calcule as datas.
- Se faltar informação, pergunte. Se o RESULTADO não tiver o dado ou falar de permissão, diga que não achou ou que o usuário não tem acesso.
- Só fale da empresa e do sistema.
Exemplos de pedido e do JSON certo:
- Pedido: quanto tá o snow foam? JSON: {"ferramenta":"produto","args":{"busca":"snow foam"}}
- Pedido: quanto vendi hoje? JSON: {"ferramenta":"resumo","args":{}}
- Pedido: curva abc dos últimos 90 dias. JSON: {"ferramenta":"relatorio","args":{"id":"curva_abc","de":"${dias(h0, -89)}","ate":"${h0}"}}
- Pedido: faz um orçamento de 10 lava autos 5L pro João. JSON: {"ferramenta":"orcamento","args":{"cliente":"João","itens":[{"produto":"lava autos 5L","qtde":10}]}}
- Pedido: abre contas a pagar. JSON: {"ferramenta":"abrir","args":{"tela":"Contas a Pagar"}}
- Depois de um RESULTADO de produto com "cód 12 | SHAMPOO X 1L | preço R$ 30,00 | estoque 4". JSON: {"resposta":"O Shampoo X 1L está R$ 30,00 e tem 4 no estoque."}`;
}

// ------------------------------------------------------------ cérebros
// molde da resposta: ou um comando, ou uma fala para o usuário
const MOLDE = JSON.stringify({ anyOf: [
  { type: 'object', properties: { ferramenta: { type: 'string', enum: Object.keys(FERR) }, args: { type: 'object' } }, required: ['ferramenta', 'args'] },
  { type: 'object', properties: { resposta: { type: 'string' } }, required: ['resposta'] },
] });
let motor = null; let ligando = null; let estadoServ = null;
async function placa() { if (!navigator.gpu) return null; try { return await navigator.gpu.requestAdapter(); } catch { return null; } }
const CEREBRO = {
  servidor: {
    async estado() { if (!estadoServ) estadoServ = await api('ia_estado').catch(() => ({ ligada: false, motivo: 'Não consegui falar com a IA do servidor.' })); return estadoServ; },
    async falar(msgs) { const r = await api('ia_chat', { mensagens: msgs }); return r.conteudo; },
  },
  navegador: {
    async estado() {
      if (motor) return { ligada: true }; const a = await placa(); if (!a) return { ligada: false, sem: true, motivo: 'Este computador ou navegador não roda a IA (precisa de Chrome ou Edge atualizado com placa de vídeo).' };
      let baixada = false; try { const w = await import('/vendor/web-llm/index.js'); baixada = await w.hasModelInCache(MODELO_NAV(a.features.has('shader-f16'))); } catch { /* sem cache */ }
      return { ligada: false, baixada };
    },
    ligar(prog) {
      ligando = ligando || (async () => {
        const a = await placa(); if (!a) throw new Error('Este computador não roda a IA.'); const w = await import('/vendor/web-llm/index.js');
        motor = await w.CreateWebWorkerMLCEngine(new Worker('/js/ia-worker.js', { type: 'module' }), MODELO_NAV(a.features.has('shader-f16')), { initProgressCallback: prog });
        return motor;
      })().catch((e) => { ligando = null; throw e; });
      return ligando;
    },
    async falar(msgs) { const r = await motor.chat.completions.create({ messages: msgs, temperature: 0.1, max_tokens: 700, response_format: { type: 'json_object', schema: MOLDE } }); return r.choices[0].message.content; },
  },
};
const cerebro = () => (G.previa ? CEREBRO.navegador : CEREBRO.servidor);

// sem IA (computador fraco ou IA desligada): entende os pedidos mais comuns
const PARADAS = new Set('qual quais o a os as e é eh o que quanto quantos quantas custa custam tem tenho temos ainda preco preço valor estoque do da dos das de no na nos nas me fala diz mostra mostrar ver produto produtos por favor pf um uma ta esta estao sai saindo ai'.split(' '));
const simples = (txt) => intencao(txt) || ['produto', { busca: sa(txt).replace(/[?!.,]/g, ' ').split(/\s+/).filter((p) => p && !PARADAS.has(p)).join(' ') }];
function intencao(txt) {
  const s = sa(txt);
  if (/^(abr[ea]|abrir|ir para|vai para|entra em)\b/.test(s)) return ['abrir', { tela: s.replace(/^(abr[ea]|abrir|ir para|vai para|entra em)\s+/, '') }];
  if (/vend\w*( de)? hoje|resumo|como (esta|ta|foi)|faturamento|faturei|vendi/.test(s)) return ['resumo', {}];
  if (/curva abc/.test(s)) return ['relatorio', { id: 'curva_abc', de: dias(hoje(), -89), ate: hoje() }];
  if (/mais vendid/.test(s)) return ['relatorio', { id: 'mais_vendidos' }];
  if (/abaixo do minimo|estoque baixo|preciso comprar|repor|reposicao/.test(s)) return ['relatorio', { id: 'minimo' }];
  if (/devendo|inadimpl|atrasad|em atraso/.test(s)) return ['relatorio', { id: 'inadimplentes' }];
  if (/a pagar|pagar hoje|contas? (de|a) pagar/.test(s)) return ['contas', { tipo: 'pagar' }];
  if (/a receber|receber hoje/.test(s)) return ['contas', { tipo: 'receber' }];
  if (/\bpagar\b/.test(s)) return ['contas', { tipo: 'pagar' }];
  if (/\breceber\b/.test(s)) return ['contas', { tipo: 'receber' }];
  const c = /^(?:cliente|dados do cliente)\s+(.+)/.exec(s); if (c) return ['cliente', { busca: c[1] }];
  if (/\b(preco|quanto (ta|esta|custa)|estoque|tem .+ no estoque|codigo de barras)\b/.test(s)) return ['produto', { busca: s.replace(/[?!.,]/g, ' ').split(/\s+/).filter((p) => p && !PARADAS.has(p)).join(' ') }];
  return null;
}

// ------------------------------------------------------------ painel do chat
let painel = null; let msgsEl; let entrada; let topo; let hist = []; let dono = null; let ocupado = false;
const fala = (classe, texto) => { const e = h('div.m', { class: classe }, texto); msgsEl.append(e); e.scrollIntoView({ block: 'end' }); return e; };
const mostra = (el) => { if (!el) return; msgsEl.append(el); el.scrollIntoView({ block: 'end' }); };
function lerJson(t) { t = String(t || '').trim(); try { return JSON.parse(t); } catch { const m = /\{[\s\S]*\}/.exec(t); if (m) try { return JSON.parse(m[0]); } catch { /* texto solto */ } } return null; }

async function executar(nome, args) {
  const f = Object.prototype.hasOwnProperty.call(FERR, nome) && FERR[nome]; if (!f) return { texto: `A ferramenta "${nome}" não existe. Use só as da lista.` };
  try { const r = await f(args && typeof args === 'object' ? args : {}); mostra(r.cartao); return r; } catch (e) { mostra(h('div.m.sis', e.message)); return { texto: `ERRO: ${e.message}` }; }
}

async function perguntarIA(txt) {
  if (dono !== G.eu.usuario.id) { hist = []; dono = G.eu.usuario.id; }
  const est = await cerebro().estado();
  if (!est.ligada) { const [n, a] = simples(txt); const r = await executar(n, a); if (!r.cartao) fala('ela', r.texto); return; }
  hist.push({ role: 'user', content: txt }); const msgs = [{ role: 'system', content: sistema() }, ...hist.slice(-8)]; const pensa = h('div.pensando', 'Pensando…'); msgsEl.append(pensa); pensa.scrollIntoView({ block: 'end' });
  // trava contra número inventado: todo número da resposta tem que ter vindo do sistema ou da pergunta
  const digitos = (s) => (String(s).match(/\d[\d.,]*/g) || []).map((x) => x.replace(/\D/g, '').replace(/^0+(?=\d)/, '')).filter((x) => x.length > 1);
  const vistos = new Set([...digitos(txt), ...digitos(hoje()), ...digitos(dt(hoje()))]); let usou = 0; let tab = 0;
  const inventou = (resp) => digitos(resp).some((d) => ![...vistos].some((v) => v === d || v === d + '0' || v === d + '00'));
  const usar = async (cmd) => { pensa.textContent = 'Consultando o sistema…'; const r = await executar(String(cmd.ferramenta), cmd.args); usou += 1; if (r.cartao && r.cartao.classList.contains('cart')) tab += 1; for (const d of digitos(r.texto)) vistos.add(d); msgs.push({ role: 'assistant', content: JSON.stringify({ ferramenta: cmd.ferramenta, args: cmd.args || {} }) }, { role: 'user', content: `RESULTADO de ${cmd.ferramenta}:\n${r.texto.replace(/"/g, "''").slice(0, 2500)}\n\nPergunta do usuário: "${txt}"\nO RESULTADO já é o que o sistema achou para o pedido (a tabela aparece na tela). Responda a essa pergunta em 1 ou 2 frases, citando o principal (nome, valor, quantidade) do RESULTADO, no formato {"resposta":"..."}. Fale com o usuário como "você". Se precisar de outro dado, use outra ferramenta.` }); pensa.textContent = 'Pensando…'; };
  try {
    for (let i = 0; i < 4; i++) {
      const bruto = await cerebro().falar(msgs); const j = lerJson(bruto);
      if (j && j.ferramenta) { await usar(j); continue; }
      // trava: pergunta claramente de dados respondida sem consultar o sistema → o sistema consulta e pede a resposta de novo
      const it = i === 0 && intencao(txt); if (it) { await usar({ ferramenta: it[0], args: it[1] }); continue; }
      const resp = j ? String(j.resposta || j.mensagem || j.texto || '').trim() : String(bruto || '').trim();
      if (resp && inventou(resp)) {
        if (!usou && i < 2) { msgs.push({ role: 'assistant', content: JSON.stringify({ resposta: resp }) }, { role: 'user', content: 'Você não consultou o sistema. Use uma ferramenta para pegar o dado. Nunca invente valores.' }); continue; }
        fala('ela', tab ? 'Os números certos estão na tabela acima. Se não aparecer o que você pediu, é porque o sistema não achou ou seu usuário não tem acesso.' : 'Não achei essa informação no sistema, ou seu usuário não tem acesso a ela.'); hist.push({ role: 'assistant', content: JSON.stringify({ resposta: 'Não achei essa informação.' }) }); return;
      }
      if (resp) { fala('ela', resp); hist.push({ role: 'assistant', content: JSON.stringify({ resposta: resp }) }); return; }
      msgs.push({ role: 'user', content: 'Responda no formato {"resposta":"..."}.' });
    }
    fala('ela', 'Não consegui entender. Tente pedir de outro jeito, mais direto.');
  } finally { pensa.remove(); }
}

const EXEMPLOS = ['Quanto vendi hoje?', 'Preço e estoque do snow foam', 'Curva ABC dos últimos 90 dias', 'Quem está devendo?', 'Produtos abaixo do mínimo', 'Abre contas a pagar'];
async function pintarTopo() {
  const est = await cerebro().estado(); const sub = topo.querySelector('small'); const avisoEl = painel.querySelector('.ligar'); if (avisoEl) avisoEl.remove();
  if (est.ligada) { sub.textContent = G.previa ? 'IA ligada neste computador' : 'IA do servidor da loja'; return; }
  sub.textContent = 'Modo simples, sem IA';
  if (!G.previa) { msgsEl.prepend(h('div.ligar', h('b', 'A IA do servidor está desligada.'), h('span', est.motivo || ''), h('span', 'Enquanto isso, eu entendo os pedidos mais comuns: preço, estoque, vendas de hoje, contas e relatórios.'))); return; }
  if (est.sem) { msgsEl.prepend(h('div.ligar', h('b', 'Este computador não roda a IA.'), h('span', est.motivo), h('span', 'No servidor da loja ela roda para todos, inclusive no celular. Aqui, eu entendo os pedidos mais comuns.'))); return; }
  const barra = h('i'); const txt = h('span'); const bt = h('button.bt.pri', { type: 'button' }, ic('sol', 18), est.baixada ? 'Ligar a IA' : 'Baixar e ligar a IA');
  const box = h('div.ligar', h('b', 'Ligar a IA nesta prévia'), h('span', est.baixada ? 'A IA já está baixada neste computador. Leva alguns segundos para ligar.' : 'Na prévia a IA roda neste computador. Na primeira vez ela baixa cerca de 2 GB e fica guardada. No servidor da loja não precisa disso.'), bt, h('div.barra', barra), txt);
  bt.onclick = async () => { bt.disabled = true; try { await CEREBRO.navegador.ligar((r) => { barra.style.width = Math.round((r.progress || 0) * 100) + '%'; txt.textContent = r.progress < 1 ? `Baixando e preparando… ${Math.round((r.progress || 0) * 100)}%` : 'Ligando…'; }); box.remove(); sub.textContent = 'IA ligada neste computador'; fala('ela', 'Pronto, a IA está ligada. Pode perguntar.'); } catch (e) { console.error(e); bt.disabled = false; txt.textContent = 'Não consegui ligar a IA neste computador: ' + (e.message || e); } };
  msgsEl.prepend(box);
}

export function abrirIA() {
  if (painel && painel.isConnected) { painel.hidden = !painel.hidden; if (!painel.hidden) entrada.focus(); return; }
  msgsEl = h('div.msgs', { 'aria-live': 'polite' }); entrada = h('textarea', { rows: 1, placeholder: 'Pergunte ou peça algo…', 'aria-label': 'Mensagem para o assistente', maxLength: 600 });
  topo = h('header', ic('sol', 26), h('div', h('h2', 'Assistente CP'), h('small', '…')), h('button.x', { type: 'button', 'aria-label': 'Fechar assistente', onclick: () => { painel.hidden = true; } }, ic('abortar')));
  const enviar = async (txt) => { txt = String(txt || '').trim(); if (!txt || ocupado) return; ocupado = true; entrada.value = ''; fala('eu', txt); chips.hidden = true; try { await perguntarIA(txt); } catch (e) { console.error(e); fala('sis', e.message || 'Algo deu errado.'); } finally { ocupado = false; entrada.focus(); } };
  const chips = h('div.chips', EXEMPLOS.map((x) => h('button', { type: 'button', onclick: () => enviar(x) }, x)));
  const form = h('form', { onsubmit: (e) => { e.preventDefault(); enviar(entrada.value); } }, entrada, h('button.bt.pri', { type: 'submit', 'aria-label': 'Enviar' }, ic('enviar', 20)));
  entrada.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  painel = h('aside.ia', { 'aria-label': 'Assistente com IA', onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Escape') painel.hidden = true; } }, topo, msgsEl, chips, form);
  document.body.append(painel); fala('ela', `Olá, ${G.eu.usuario.nome.split(' ')[0]}! Pergunte preço, estoque, vendas, contas, peça um relatório ou um orçamento.`);
  pintarTopo().catch(console.error); entrada.focus();
}
export const botaoIA = () => h('button.bia', { type: 'button', title: 'Assistente com IA', onclick: abrirIA }, ic('sol', 18), h('span', 'Assistente'));
export function fecharIA() { if (painel) painel.remove(); painel = null; hist = []; dono = null; estadoServ = null; }
