// Histórico do Noturno: vendas, contas pagas, compras, devoluções, entregas, orçamentos e caixa antigos.
// Entra só para consulta e relatório: não mexe em estoque, não lança no caixa de hoje e não pode ser alterado depois.
import { n, r2 } from './esquema.js';
import { Erro, ins, upd, q, um } from './base.js';

export const HIST = 'HISTORICO NOTURNO';
const nor = (x) => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const NOME = ['razao', 'razaosocial', 'cliente', 'fornecedor', 'nome']; const SIT = ['situacao', 'status'];

// campo: [nome na tela, nomes de coluna aceitos, do mais certo para o menos certo]. "precisa": sem isso o arquivo não entra.
export const HISTORICO = {
  contas: { t: 'Plano de contas', precisa: ['id', 'descricao', 'tipo'], campos: { id: ['Nº da conta', ['idcontamov']], descricao: ['Descrição', ['descricao']], tipo: ['Entrada ou saída', ['tipo']] } },
  vendas: { t: 'Vendas', precisa: ['id', 'data', 'liquido'], campos: { id: ['Nº do pedido', ['idpedido', 'pedido', 'npedido', 'id', 'codigo']], data: ['Data', ['data', 'emissao', 'dtemissao']], liquido: ['Total líquido', ['totaliquido', 'totalliquido', 'vlrliquido', 'liquido']], bruto: ['Total geral', ['totalgeral', 'totalbruto', 'vlrtotal', 'total']], desconto: ['Desconto', ['vlrdesconto', 'desconto']], nome: ['Cliente', NOME], fantasia: ['Fantasia', ['fantasia']], fechado: ['Fechado em', ['datafechada', 'fechamento']], vendedor: ['Vendedor', ['vendedor', 'funcionario', 'apelido']], placa: ['Placa', ['placa']], situacao: ['Situação', SIT] } },
  vendas_itens: { t: 'Itens das vendas', precisa: ['id', 'data', 'descricao', 'qtde', 'total|valor'], campos: { id: ['Nº do pedido', ['idpedido', 'pedido', 'npedido', 'documento']], data: ['Data', ['data', 'emissao', 'dtemissao']], produto: ['Código do produto', ['idproduto', 'codproduto', 'codigo', 'produto']], descricao: ['Descrição', ['descricao', 'nomeproduto']], qtde: ['Quantidade', ['qtde', 'quantidade', 'qtd']], valor: ['Valor unitário', ['vlrunit', 'vlrunitario', 'valorunitario', 'unitario', 'precounit', 'precovenda', 'valor', 'preco']], total: ['Total do item', ['vlrliquido', 'totaliquido', 'totalliquido', 'vlrtotal', 'valortotal', 'totalitem', 'totalproduto', 'total']], custo: ['Custo unitário', ['custounit', 'custobase', 'vlrcusto', 'custo']], nome: ['Cliente', NOME], placa: ['Placa', ['placa']], vendedor: ['Vendedor', ['vendedor', 'funcionario']], situacao: ['Situação', SIT] } },
  recebidas: { t: 'Contas recebidas', precisa: ['nome', 'vencimento', 'valor'], campos: null },
  pagas: { t: 'Contas pagas', precisa: ['nome', 'vencimento', 'valor'], campos: null },
  compras: { t: 'Compras', precisa: ['nome', 'docto', 'total'], campos: { nome: ['Fornecedor', NOME], docto: ['Nº da nota', ['docto', 'documento', 'nota', 'numero']], emissao: ['Emissão', ['emissao', 'dtemissao', 'data']], entrada: ['Entrada', ['entrada', 'dtentrada', 'dataentrada']], total: ['Total da nota', ['totalnota', 'vlrnota', 'totalgeral', 'total']], produtos: ['Total dos produtos', ['totalproduto', 'totalprodutos']], desconto: ['Desconto', ['desconto', 'vlrdesconto']], situacao: ['Situação', SIT] } },
  devolucoes: { t: 'Devoluções', precisa: ['id', 'data', 'total'], campos: { id: ['Nº da devolução', ['iddevolucao', 'devolucao', 'id', 'codigo']], data: ['Data', ['data', 'emissao', 'dtemissao']], venda: ['Nº do pedido', ['idpedido', 'pedido', 'npedido']], nome: ['Cliente', NOME], motivo: ['Motivo', ['motivo', 'historico', 'obs']], total: ['Total', ['totaldevolvido', 'totaliquido', 'totalliquido', 'totalgeral', 'vlrtotal', 'total', 'valor']], situacao: ['Situação', SIT] } },
  entregas: { t: 'Entregas', precisa: ['id', 'data'], campos: { id: ['Nº da entrega', ['identrega', 'id', 'codigo']], data: ['Emissão', ['data', 'emissao', 'dtemissao']], venda: ['Nº do pedido', ['idpedido', 'pedido', 'npedido', 'documento']], nome: ['Receptor', ['receptor', ...NOME]], entregador: ['Entregador', ['entregador', 'funcionario']], entregue: ['Entregue em', ['dataentrega', 'dtentrega', 'entrega']], saida: ['Saída', ['saida', 'datasaida', 'dtsaida']], placa: ['Placa', ['placa']], endereco: ['Endereço', ['endereco', 'logradouro']], bairro: ['Bairro', ['bairro']], cidade: ['Cidade', ['cidade', 'municipio']], situacao: ['Situação', SIT] } },
  orcamentos: { t: 'Orçamentos', precisa: ['id', 'data', 'liquido'], campos: { id: ['Nº do orçamento', ['idorcamento', 'orcamento', 'idpedido', 'id', 'codigo']], data: ['Data', ['data', 'emissao', 'dtemissao']], liquido: ['Total líquido', ['totaliquido', 'totalliquido', 'vlrliquido', 'liquido']], bruto: ['Total geral', ['totalgeral', 'totalbruto', 'vlrtotal', 'total']], desconto: ['Desconto', ['vlrdesconto', 'desconto']], nome: ['Cliente', NOME], vendedor: ['Vendedor', ['vendedor', 'funcionario', 'apelido']], situacao: ['Situação', SIT] } },
  caixa: { t: 'Movimento de caixa', precisa: ['data', 'valor|entrada|saida'], campos: { id: ['Nº do lançamento', ['idcaixa', 'idmovimento', 'idmovcaixa', 'idlancamento', 'id', 'codigo']], data: ['Data', ['data', 'dtmovimento', 'emissao']], operacao: ['Entrada ou saída', ['operacao', 'tipo', 'entradasaida', 'dc']], ocorrencia: ['Ocorrência', ['ocorrencia']], conta: ['Conta de movimento', ['contamov', 'contamovimento', 'contademovimento', 'movimento', 'conta', 'idcontamov']], patrimonio: ['Caixa ou banco', ['patrimonio', 'contapatrimonio', 'contapatrimonial']], pat_ent: ['Caixa ou banco que recebeu', ['idpatrimonioent']], pat_sai: ['Caixa ou banco que pagou', ['idpatrimoniosai']], centro: ['Centro de custo', ['centrocusto', 'centrodecusto', 'centro', 'idcentrocusto']], operador: ['Operador', ['operador', 'usuario', 'funcionario']], historico: ['Histórico', ['historico', 'descricao', 'obs']], valor: ['Valor', ['valor', 'vlrmovimento', 'vlrtotal', 'saldo']], entrada: ['Entrada R$', ['entrada', 'vlrentrada', 'credito']], saida: ['Saída R$', ['saida', 'vlrsaida', 'debito']], situacao: ['Situação', SIT] } },
};
HISTORICO.recebidas.campos = HISTORICO.pagas.campos = { docto: ['Nº do documento', ['docto', 'documento', 'ndocto', 'duplicata', 'titulo', 'iddocto']], nome: ['Cliente ou fornecedor', NOME], emissao: ['Emissão', ['emissao', 'dtemissao', 'data']], vencimento: ['Vencimento', ['vencimento', 'dtvencimento', 'datavencimento', 'venc', 'vencto']], valor: ['Valor', ['vlroriginal', 'valororiginal', 'vlrdocto', 'vlrtitulo', 'valor', 'total']], pago: ['Valor pago', ['vlrpago', 'valorpago', 'vlrbaixa', 'valorbaixa', 'vlrrecebido', 'recebido', 'pago']], saldo: ['Recebido ou pago na baixa', ['vlrsaldo']], haver: ['Já pago antes', ['haver']], juros: ['Juros', ['vlrjuros', 'juros']], desconto: ['Desconto', ['vlrdesconto', 'desconto']], baixado: ['Pago em', ['pagamento', 'datapagamento', 'datapagto', 'dtpagto', 'pagto', 'databaixa', 'dtbaixa', 'baixa']], situacao: ['Situação', SIT] };

// vendas-itens-2026-09-18_2026-12-16.xlsx → vendas_itens
export function historicoDoArquivo(nome) {
  const s = nor(nome); if (s.startsWith('contasfinanceiras')) return 'contas';
  if (s.includes('vendasitens') || s.includes('itensvenda')) return 'vendas_itens';
  for (const [t, k] of [['vendas', 'venda'], ['recebidas', 'recebida'], ['pagas', 'paga'], ['compras', 'compra'], ['devolucoes', 'devoluc'], ['entregas', 'entrega'], ['orcamentos', 'orcamento']]) if (s.startsWith(k)) return t;
  return /^caixa/.test(s) ? 'caixa' : null;
}

// Liga cada campo à coluna da planilha. Devolve { campo: índice }
export function colunasHistorico(tipo, titulos) {
  const t = titulos.map(nor); const o = {}; const usadas = new Set();
  for (const [c, [, nomes]] of Object.entries(HISTORICO[tipo].campos)) { const i = nomes.map((x) => t.findIndex((y, k) => y === x && !usadas.has(k))).find((k) => k >= 0); if (i !== undefined) { o[c] = i; usadas.add(i); } }
  return o;
}
export const faltamHistorico = (tipo, cols) => HISTORICO[tipo].precisa.filter((p) => !p.split('|').some((c) => cols[c] !== undefined)).map((p) => p.split('|').map((c) => HISTORICO[tipo].campos[c][0]).join(' ou '));

const dia = (v) => { const s = String(v ?? '').trim(); let m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s); if (m) return m[0]; m = /^(\d\d?)\/(\d\d?)\/(\d{4})/.exec(s); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null; };
const val = (v) => { if (typeof v === 'number') return v; let s = String(v ?? '').replace(/[^\d,.-]/g, ''); if (!s) return null; if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); const x = Number(s); return Number.isFinite(x) ? x : null; };
const txt = (v) => String(v ?? '').trim();
const cod = (v) => { const x = txt(v).replace(/\.0+$/, ''); return /^\d{1,9}$/.test(x) ? +x : 0; };

// Planilha → linhas limpas. Linha sem a informação obrigatória (total do rodapé, linha em branco) fica de fora e é contada.
export function linhasHistorico(tipo, cols, dados) {
  const DIN = new Set(['liquido', 'bruto', 'desconto', 'qtde', 'valor', 'total', 'custo', 'pago', 'saldo', 'haver', 'juros', 'produtos']); const DIAS = new Set(['data', 'emissao', 'vencimento', 'baixado', 'fechado']);
  const l = []; let fora = 0;
  for (const x of dados) {
    const o = {};
    for (const [c, i] of Object.entries(cols)) { const v = x[i]; const dinheiro = DIN.has(c) || (tipo === 'caixa' && ['entrada', 'saida'].includes(c)); o[c] = dinheiro ? val(v) : DIAS.has(c) || (tipo === 'compras' && c === 'entrada') ? dia(v) : ['id', 'venda'].includes(c) ? cod(v) : txt(v); }
    // baixa do Noturno: o saldo é o que entrou na baixa e o haver é o que já tinha sido pago; a diferença para o valor é juro ou desconto
    if (typeof o.saldo === 'number' && typeof o.pago !== 'number') { o.pago = r2(o.saldo + n(o.haver)); o.juros = Math.max(0, r2(o.pago - n(o.valor))); o.desconto = Math.max(0, r2(n(o.valor) - o.pago)); }
    if (HISTORICO[tipo].precisa.every((p) => p.split('|').some((c) => o[c] !== null && o[c] !== undefined && o[c] !== '' && !(c === 'id' && !o[c])))) l.push(o); else fora += 1;
  }
  return { linhas: l, fora };
}

// Corta em partes sem dividir o mesmo pedido em duas
export function partesHistorico(linhas, tam = 800) {
  const ch = (x) => `${String(x.id || '').padStart(10, '0')}|${x.docto || ''}|${x.nome || ''}|${x.vencimento || ''}`; const l = linhas.map((x, i) => [ch(x), i, x]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
  const p = []; let at = []; for (const [k, , x] of l) { if (at.length >= tam && at.k !== k) { p.push(at); at = []; } at.push(x); at.k = k; } if (at.length) p.push(at);
  return p.map((x) => [...x]);
}

// Contas patrimônio do Noturno da CP, deduzidas dos lançamentos (dinheiro na 1, boletos na 17, Stone na 18, Banco do Brasil na 16). As outras entram como "CONTA nn (NOTURNO)" e podem ser renomeadas no cadastro.
const BANCOS = { 1: 'CAIXA', 16: 'BANCO DO BRASIL - INATIVO', 17: 'BANCO BRADESCO', 18: 'BANCO STONE' };
const SITUACAO = { vendas: 'BAIXADO', vendas_itens: 'BAIXADO', compras: 'BAIXADO', devolucoes: 'BAIXADO', entregas: 'ENTREGUE', orcamentos: 'HISTORICO', caixa: 'ATIVO', recebidas: 'BAIXADO', pagas: 'BAIXADO' };
const sitDe = (tipo, s) => { const x = nor(s); if (!x) return SITUACAO[tipo]; if (/cancel|estorn/.test(x)) return 'CANCELADO'; if (tipo === 'orcamentos') return /fatur|baix|fech/.test(x) ? 'FATURADO' : 'HISTORICO'; return /abert|pend|rota/.test(x) ? 'HISTORICO' : SITUACAO[tipo]; };

export async function importarHistorico(t, ctx, { tipo, linhas, arquivo }) {
  if (!HISTORICO[tipo]) throw new Erro('Tipo de histórico desconhecido.'); if (!Array.isArray(linhas) || !linhas.length) throw new Erro('Arquivo sem linhas.'); if (linhas.length > 5000) throw new Erro('Parte grande demais.');
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${ctx.loja_id}|${tipo}|${JSON.stringify(linhas)}`)); const chave = [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const r = { novos: 0, repetidos: 0, conflitos: 0, sem_lado: 0, sem_vendedor: 0 };
  if (await um(t, 'select 1 from historico_parte where chave=:c', { c: chave })) return { ...r, repetidos: linhas.length };
  // nomes dos cadastros de uma vez (um arquivo tem milhares de linhas)
  const mapa = async (tabela, cols) => { const m = new Map(); for (const x of await t.q(`select id, ${cols.join(', ')} from "${tabela}" order by id desc`, [])) for (const c of [...cols].reverse()) if (x[c]) m.set(nor(x[c]), x.id); return (v) => (nor(v) && m.get(nor(v))) || null; };
  const usa = (...x) => x.includes(tipo);
  const cli = usa('vendas', 'vendas_itens', 'recebidas', 'devolucoes', 'orcamentos') ? await mapa('cliente', ['razao', 'fantasia']) : null; const forn = usa('pagas', 'compras') ? await mapa('fornecedor', ['razao', 'fantasia']) : null;
  const func = usa('vendas', 'vendas_itens', 'orcamentos', 'entregas') ? await mapa('funcionario', ['nome']) : null;
  // o Noturno traz o apelido do vendedor: vale o nome inteiro ou, se só um funcionário começar assim, o começo do nome
  const nomes = usa('vendas', 'orcamentos') ? (await t.q('select id, nome from funcionario', [])).map((x) => [nor(x.nome), x.id]) : [];
  const vend = (v) => { const k = nor(v); if (!k) return null; const c = func(v) ? [[0, func(v)]] : nomes.filter(([x]) => x.startsWith(k)); if (c.length === 1) return c[0][1]; r.sem_vendedor += 1; return null; };
  const base = { loja_id: ctx.loja_id, criado_por: HIST };
  // já existe com este número? 'novo', 'hist' (veio do Noturno) ou 'outro' (feito no sistema novo)
  const ver = async (tab, id) => { const x = await um(t, `select criado_por from "${tab}" where id=:id`, { id }); return !x ? 'novo' : x.criado_por === HIST ? 'hist' : 'outro'; };

  if (tipo === 'vendas') for (const x of linhas) {
    const o = { data: x.data, nome: x.nome || 'CONSUMIDOR', fantasia: x.fantasia, cliente_id: cli(x.nome), vendedor_id: vend(x.vendedor), total_liquido: r2(x.liquido), total_bruto: r2(x.bruto ?? x.liquido), desconto: r2(x.desconto), fechado_em: x.fechado, placa: x.placa, situacao: sitDe(tipo, x.situacao) };
    const j = await ver('venda', x.id); if (j === 'outro') r.conflitos += 1; else if (j === 'hist') { if (!o.vendedor_id) delete o.vendedor_id; await upd(t, 'venda', x.id, o); r.repetidos += 1; } else { await ins(t, 'venda', { ...base, id: x.id, origem: 'NOTURNO', ...o }); r.novos += 1; }
  }
  if (tipo === 'vendas_itens') {
    const prod = new Map((await t.q('select id, custo_base from produto', [])).map((p) => [p.id, n(p.custo_base)])); const g = new Map(); for (const x of linhas) g.set(x.id, [...(g.get(x.id) || []), x]);
    for (const [id, its] of g) {
      const j = await ver('venda', id); if (j === 'outro') { r.conflitos += its.length; continue; }
      if (j === 'hist' && await um(t, 'select 1 from venda_item where pai_id=:id limit 1', { id })) { r.repetidos += its.length; continue; }
      const tot = (x) => r2(x.total ?? n(x.valor) * n(x.qtde)); const a = its[0]; const soma = r2(its.reduce((s, x) => s + tot(x), 0));
      if (j === 'novo') await ins(t, 'venda', { ...base, id, origem: 'NOTURNO', data: a.data, nome: a.nome || 'CONSUMIDOR', cliente_id: cli(a.nome), vendedor_id: func(a.vendedor), placa: a.placa, total_bruto: soma, total_liquido: soma, desconto: 0, situacao: sitDe(tipo, a.situacao) });
      let custo = 0;
      for (const [k, x] of its.entries()) { const p = cod(x.produto); const tem = prod.has(p); const c = x.custo ?? (tem ? prod.get(p) : null); custo += n(c) * n(x.qtde); await ins(t, 'venda_item', { pai_id: id, ordem: k, produto_id: tem ? p : null, descricao: x.descricao, qtde: x.qtde, valor: n(x.qtde) ? r2(tot(x) / n(x.qtde)) : n(x.valor), total: tot(x), custo: c }); r.novos += 1; }
      await upd(t, 'venda', id, { custo_total: r2(custo) });
    }
  }
  if (tipo === 'orcamentos') for (const x of linhas) { const j = await ver('orcamento', x.id); if (j !== 'novo') { const vd = j === 'hist' && vend(x.vendedor); if (vd) await upd(t, 'orcamento', x.id, { vendedor_id: vd }); r[j === 'hist' ? 'repetidos' : 'conflitos'] += 1; continue; } await ins(t, 'orcamento', { ...base, id: x.id, data: x.data, nome: x.nome || 'CONSUMIDOR', cliente_id: cli(x.nome), vendedor_id: vend(x.vendedor), total_bruto: r2(x.bruto ?? x.liquido), total_liquido: r2(x.liquido), desconto: r2(x.desconto), situacao: sitDe(tipo, x.situacao) }); r.novos += 1; }
  if (tipo === 'devolucoes') for (const x of linhas) { const j = await ver('devolucao', x.id); if (j !== 'novo') { r[j === 'hist' ? 'repetidos' : 'conflitos'] += 1; continue; } await ins(t, 'devolucao', { ...base, id: x.id, data: x.data, venda_id: x.venda || null, nome: x.nome, cliente_id: cli(x.nome), motivo: x.motivo || 'NOTURNO', total: r2(x.total), situacao: sitDe(tipo, x.situacao) }); r.novos += 1; }
  if (tipo === 'entregas') for (const x of linhas) { const j = await ver('entrega', x.id); if (j !== 'novo') { r[j === 'hist' ? 'repetidos' : 'conflitos'] += 1; continue; } await ins(t, 'entrega', { ...base, id: x.id, data: x.data, entregar_em: dia(x.entregue) || x.data, venda_id: x.venda || null, receptor: x.nome || 'CONSUMIDOR', entregador_id: func(x.entregador), entregue_em: dia(x.entregue) ? x.entregue : null, saida: x.saida, placa: x.placa, endereco: x.endereco, bairro: x.bairro, cidade: x.cidade, situacao: sitDe(tipo, x.situacao) }); r.novos += 1; }
  if (usa('recebidas', 'pagas')) {
    const rec = tipo === 'recebidas'; const tab = rec ? 'receber' : 'pagar'; const ref = rec ? 'cliente_id' : 'fornecedor_id'; const k = (d, v, x, p) => `${txt(d)}|${v}|${r2(x).toFixed(2)}|${nor(p)}`;
    const ja = new Set((await q(t, `select docto, vencimento, valor, obs from "${tab}" where criado_por=:h and loja_id=:l`, { h: HIST, l: ctx.loja_id })).map((x) => k(x.docto, dia(x.vencimento), x.valor, txt(x.obs).replace(/^NOTURNO: /, ''))));
    for (const x of linhas) {
      if (ja.has(k(x.docto, x.vencimento, x.valor, x.nome))) { r.repetidos += 1; continue; }
      const s = sitDe(tipo, x.situacao); const pago = s === 'BAIXADO';
      await ins(t, tab, { ...base, docto: x.docto || 'S/N', [ref]: (rec ? cli : forn)(x.nome), emissao: x.emissao || x.vencimento, vencimento: x.vencimento, valor: r2(x.valor), haver: pago ? r2(x.valor) : 0, valor_pago: pago ? r2(x.pago ?? x.valor) : 0, juros_pago: r2(x.juros), desconto_pago: r2(x.desconto), baixado_em: pago ? x.baixado || x.vencimento : null, situacao: s, obs: `NOTURNO: ${x.nome}` }); r.novos += 1;
    }
  }
  if (tipo === 'compras') {
    const k = (d, v, p) => `${txt(d)}|${r2(v).toFixed(2)}|${nor(p)}`; const ja = new Set((await q(t, 'select docto, total_nota, nome from entrada where loja_id=:l', { l: ctx.loja_id })).map((x) => k(x.docto, x.total_nota, x.nome)));
    for (const x of linhas) { if (ja.has(k(x.docto, x.total, x.nome))) { r.repetidos += 1; continue; } await ins(t, 'entrada', { ...base, docto: x.docto, nome: x.nome, fornecedor_id: forn(x.nome), emissao: x.emissao || x.entrada, entrada: x.entrada || x.emissao, total_produto: r2(x.produtos ?? x.total), desconto: r2(x.desconto), total_nota: r2(x.total), origem: 'NOTURNO', gera_pagar: false, situacao: sitDe(tipo, x.situacao) }); r.novos += 1; }
  }
  // o Noturno exporta conta, banco e centro de custo só com o número; aqui fica guardado qual número é qual cadastro
  const liga = usa('contas', 'caixa') ? { conta: {}, patrimonio: {}, centro: {}, ...((await um(t, "select valor from config where chave='noturno_codigos'", {})) || {}).valor } : null; const antes = JSON.stringify(liga);
  if (tipo === 'contas') for (const x of linhas) {
    const lado = /^ent/i.test(x.tipo) ? 'ENTRADA' : 'SAIDA'; const d = txt(x.descricao).toUpperCase(); let c = await um(t, 'select id from conta where semacento(descricao)=semacento(:d) and tipo=:l order by id limit 1', { d, l: lado });
    if (c) r.repetidos += 1; else { c = await ins(t, 'conta', { descricao: d, tipo: lado, criado_por: HIST }); r.novos += 1; } liga.conta[x.id] = c.id;
  }
  if (tipo === 'caixa') {
    if (linhas.some((x) => cod(x.conta) && !liga.conta[cod(x.conta)])) throw new Erro('Importe antes a planilha contas-financeiras.xlsx: o caixa do Noturno traz só o número das contas.');
    const porNumero = async (tab, v, conhecido, extra) => { const k = cod(v); if (!k) return null; if (!liga[tab][k]) { const d = conhecido[k] || `${tab === 'centro' ? 'CENTRO' : 'CONTA'} ${k} (NOTURNO)`; const x = await um(t, `select id from "${tab}" where descricao=:d order by id limit 1`, { d }); liga[tab][k] = (x || await ins(t, tab, { descricao: d, ...extra, criado_por: HIST })).id; } return liga[tab][k]; };
    const contaDe = new Map((await t.q('select id, descricao, tipo from conta', [])).map((c) => [c.id, c]));
    const pat = await mapa('patrimonio', ['descricao']); const cen = await mapa('centro', ['descricao']); const contas = new Map((await t.q('select id, descricao, tipo from conta', [])).map((c) => [nor(c.descricao), c])); const pats = new Map();
    for (const x of linhas) {
      // transferência: duas linhas com o mesmo número. A saída fica com ele e a entrada com o número negativo
      if (/^transf/i.test(x.operacao || '') && cod(x.pat_ent)) x.id = -x.id;
      const j = x.id ? await ver('caixa', x.id) : 'novo'; if (j !== 'novo') { r[j === 'hist' ? 'repetidos' : 'conflitos'] += 1; continue; }
      const c = contaDe.get(liga.conta[cod(x.conta)]) || contas.get(nor(x.conta)); const dica = nor(`${x.operacao || ''} ${x.ocorrencia || ''}`);
      const lado = cod(x.pat_ent) ? 'ENTRADA' : cod(x.pat_sai) ? 'SAIDA' : n(x.saida) ? 'SAIDA' : n(x.entrada) ? 'ENTRADA' : n(x.valor) < 0 ? 'SAIDA' : /saida|debito|pagamento|despesa|sangria|^s$|^d$/.test(dica) ? 'SAIDA' : /entrada|credito|recebimento|venda|suprimento|^e$|^c$/.test(dica) ? 'ENTRADA' : c ? c.tipo : null;
      if (!lado) { r.sem_lado += 1; continue; } // sem saber se entrou ou saiu, melhor não gravar do que errar
      let p = await porNumero('patrimonio', cod(x.pat_ent) || x.pat_sai, BANCOS, { tipo: 'OUTROS' }) || pat(x.patrimonio) || pats.get(nor(x.patrimonio)) || null; if (!p && txt(x.patrimonio)) { p = (await ins(t, 'patrimonio', { descricao: txt(x.patrimonio).toUpperCase(), tipo: 'OUTROS', criado_por: HIST })).id; pats.set(nor(x.patrimonio), p); }
      await ins(t, 'caixa', { ...base, ...(x.id ? { id: x.id } : {}), data: x.data, operacao: lado, valor: r2(Math.abs(n(x.saida) || n(x.entrada) || n(x.valor))), conta_id: c ? c.id : null, patrimonio_id: p, centro_id: await porNumero('centro', x.centro, {}, {}) || cen(x.centro), operador: x.operador, historico: [c ? '' : x.conta, x.historico].filter(Boolean).join(' - ') || 'NOTURNO', origem: 'NOTURNO', situacao: sitDe(tipo, x.situacao) }); r.novos += 1;
    }
  }
  const tabela = { vendas: 'venda', vendas_itens: 'venda', orcamentos: 'orcamento', devolucoes: 'devolucao', entregas: 'entrega', caixa: 'caixa' }[tipo]; if (tabela) await t.q(`select setval(pg_get_serial_sequence('"${tabela}"','id'), greatest((select coalesce(max(id),0) from "${tabela}"),1))`, []);
  if (liga && JSON.stringify(liga) !== antes) await t.q("insert into config(chave,valor) values('noturno_codigos',$1::jsonb) on conflict(chave) do update set valor=excluded.valor", [JSON.stringify(liga)]);
  // faltou cadastrar vendedor: não marca a parte como feita, para poder importar de novo depois do cadastro
  if (!r.sem_vendedor) await t.q('insert into historico_parte(chave,tipo,arquivo,linhas) values($1,$2,$3,$4)', [chave, tipo, txt(arquivo).slice(0, 200), linhas.length]);
  return r;
}
