// Movimento INVENTADO para a prévia. Tudo leva "EXEMPLO" no nome e a marca exemplo=true, e some com um clique.
import { r2, somaDias, n } from './esquema.js';
import { q, um, ins, hoje } from './base.js';
import { dividir, lerDias } from './base.js';

const sorteio = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
async function lote(t, tabela, tipos, linhas) {
  if (!linhas.length) return; const k = Object.keys(tipos);
  await t.q(`insert into "${tabela}"(${k.map((c) => `"${c}"`).join(',')}) select ${k.map((c) => `"${c}"`).join(',')} from jsonb_to_recordset($1::jsonb) x(${k.map((c) => `"${c}" ${tipos[c]}`).join(',')})`, [JSON.stringify(linhas)]);
  if (tipos.id) await t.q(`select setval(pg_get_serial_sequence('"${tabela}"','id'), (select max(id) from "${tabela}"))`, []);
}
const prox = async (t, tb) => n((await um(t, `select coalesce(max(id),0) m from "${tb}"`, {})).m) + 1;

export async function gerarExemplos(t, ctx) {
  const rnd = sorteio(20261215); const ent = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const de = (l) => l[Math.floor(rnd() * l.length)];
  const h = hoje(); const loja_id = 1; const B = { loja_id, exemplo: true, criado_por: 'exemplo' };
  const func = []; for (const [nome, cargo, vendedor, entregador, meta] of [['VENDEDOR EXEMPLO 1', 'VENDEDOR', true, false, 30000], ['VENDEDOR EXEMPLO 2', 'VENDEDOR', true, false, 25000], ['VENDEDOR EXEMPLO 3', 'VENDEDOR', true, false, 20000], ['ENTREGADOR EXEMPLO', 'ENTREGADOR', false, true, null]]) func.push((await ins(t, 'funcionario', { nome, cargo, vendedor, entregador, comissao: vendedor ? 1 : 0, meta, situacao: 'ATIVO', exemplo: true })).id);
  await q(t, "update usuario set funcionario_id=:f where login='vendedor'", { f: func[0] });
  const cid = ['XINGUARA', 'XINGUARA', 'XINGUARA', 'TUCUMA', 'REDENCAO', 'RIO MARIA', 'SAPUCAIA']; const cli = []; const c0 = await prox(t, 'cliente');
  for (let i = 1; i <= 28; i++) { const j = i % 3 === 0; cli.push({ id: c0 + i - 1, razao: `CLIENTE EXEMPLO ${String(i).padStart(2, '0')}${j ? ' LTDA' : ''}`, fantasia: j ? `LAVA JATO EXEMPLO ${i}` : null, tipo: j ? 'JURIDICA' : 'FISICA', endereco: 'RUA EXEMPLO', numero: String(i * 10), bairro: de(['CENTRO', 'JARDIM AMERICA', 'SETOR ITAMARATY', 'TANAKA']), cidade: de(cid), uf: 'PA', limite: j ? 3000 : 800, segmento_id: ent(1, 6), revenda: i % 9 === 0, nascimento: `19${ent(65, 99)}-${String(ent(1, 12)).padStart(2, '0')}-${String(ent(1, 28)).padStart(2, '0')}`, situacao: 'ATIVO', obs: 'CADASTRO DE EXEMPLO', exemplo: true, criado_por: 'exemplo' }); }
  await lote(t, 'cliente', { id: 'int', razao: 'text', fantasia: 'text', tipo: 'text', endereco: 'text', numero: 'text', bairro: 'text', cidade: 'text', uf: 'text', limite: 'numeric', segmento_id: 'int', revenda: 'boolean', nascimento: 'date', situacao: 'text', obs: 'text', exemplo: 'boolean', criado_por: 'text' }, cli);

  const prods = await q(t, "select id,descricao,und,preco,(select coalesce(junto,descricao) from marca m where m.id=produto.marca_id) grupo,(select qtde from estoque e where e.produto_id=produto.id and e.loja_id=1) est from produto where preco>0 and preco<900 and situacao='ATIVO' order by md5(id::text) limit 260", {});
  if (!prods.length) return;
  const temEst = prods.filter((p) => n(p.est) >= 12); const sorteiaProd = (l = prods) => l[Math.floor(l.length * rnd() ** 2.4)]; // poucos vendem muito, como na vida real
  const formas = {}; for (const f of await q(t, 'select * from forma', {})) formas[f.id] = f;
  const vendas = []; const itens = []; const caixa = []; const receber = []; let vid = await prox(t, 'venda'); const aberto = {};
  const por = (v, f, data) => {
    if (f.tipo === 'PRAZO') { const d = lerDias(f.dias); dividir(v.total_liquido, d.length).forEach((valor, k) => { const venc = somaDias(data, d[k]); const pago = venc < h && rnd() < 0.86; if (!pago) aberto[v.cliente_id] = (aberto[v.cliente_id] || 0) + 1; receber.push({ ...B, cliente_id: v.cliente_id, venda_id: v.id, emissao: data, vencimento: venc, docto: `${v.id}-${k + 1}/${d.length}`, tipo_doc: f.tipo_doc, valor, haver: pago ? valor : 0, valor_pago: pago ? valor : 0, forma_id: f.id, conta_id: 1, patrimonio_id: 2, vendedor_id: v.vendedor_id, situacao: pago ? 'BAIXADO' : 'EM ABERTO', baixado_em: pago ? venc : null }); if (pago) caixa.push({ ...B, data: venc, hora: '10:00', operacao: 'ENTRADA', valor, patrimonio_id: 2, conta_id: 4, forma_id: 51, origem: 'EXEMPLO', doc: '', historico: `RECEBIMENTO ${v.id}-${k + 1} - EXEMPLO`, operador: 'EXEMPLO', situacao: 'ATIVO' }); }); } else caixa.push({ ...B, data, hora: v.hora, operacao: 'ENTRADA', valor: v.total_liquido, patrimonio_id: f.patrimonio_id, conta_id: 1, forma_id: f.id, origem: 'VENDA', doc: String(v.id), historico: `VENDA ${v.id} - ${v.nome}`, operador: 'EXEMPLO', situacao: 'ATIVO' });
  };
  for (let d = 95; d >= 0; d--) {
    const data = somaDias(h, -d); const sem = new Date(data + 'T12:00:00Z').getUTCDay(); if (sem === 0 && d) continue;
    const qt = d === 0 ? 7 : sem === 6 ? ent(4, 7) : ent(6, 11);
    for (let k = 0; k < qt; k++) {
      const c = rnd() < 0.62 ? cli[Math.floor(cli.length * rnd() ** 1.6)] : null; const some = c && c.id - c0 >= 23 && d < 62; const cc = some ? null : c;
      const baixa = d > 0 || k < qt - 3; // as 3 últimas ficam em aberto, com produto que tem estoque, para dar para baixar
      const nIt = ent(1, 5); const usados = new Set(); let bruto = 0; const id = vid++;
      for (let i = 0; i < nIt; i++) { const p = sorteiaProd(!baixa && temEst.length ? temEst : prods); if (usados.has(p.id)) continue; usados.add(p.id); const qtde = n(p.preco) < 40 ? ent(1, 4) : ent(1, 2); const total = r2(qtde * n(p.preco)); bruto += total; itens.push({ pai_id: id, ordem: i, produto_id: p.id, descricao: p.descricao, qtde, und: p.und || 'UN', valor: n(p.preco), total, devolvido: 0 }); }
      const f = formas[cc && rnd() < 0.4 ? de([31, 32, 15, 35, 6]) : de([1, 1, 95, 95, 30, 63, 64, 5, 59, 11])]; bruto = r2(bruto); const desconto = rnd() < 0.2 ? r2(bruto * 0.05) : 0; const hora = `${String(ent(8, 17)).padStart(2, '0')}:${String(ent(0, 59)).padStart(2, '0')}`;
      const v = { ...B, id, data, hora, cliente_id: cc ? cc.id : null, nome: cc ? cc.razao : 'CONSUMIDOR', fantasia: cc ? cc.fantasia : null, vendedor_id: func[[0, 0, 0, 1, 1, 2][ent(0, 5)]], forma_id: f.id, desconto, desconto_pct: desconto ? 5 : 0, encargos: 0, total_bruto: bruto, total_liquido: r2(bruto - desconto), origem: 'EXEMPLO', operador: 'EXEMPLO', situacao: baixa ? 'BAIXADO' : 'EM ABERTO', fechado_em: baixa ? data.split('-').reverse().join('/') + ' ' + hora : null, pagamentos: baixa ? JSON.stringify([{ forma_id: f.id, descricao: f.descricao, tipo: f.tipo, valor: r2(bruto - desconto) }]) : null };
      vendas.push(v); if (baixa) por(v, f, data);
    }
  }
  await lote(t, 'venda', { id: 'int', loja_id: 'int', exemplo: 'boolean', criado_por: 'text', data: 'date', hora: 'text', cliente_id: 'int', nome: 'text', fantasia: 'text', vendedor_id: 'int', forma_id: 'int', desconto: 'numeric', desconto_pct: 'numeric', encargos: 'numeric', total_bruto: 'numeric', total_liquido: 'numeric', origem: 'text', operador: 'text', situacao: 'text', fechado_em: 'text', pagamentos: 'text' }, vendas);
  await lote(t, 'venda_item', { pai_id: 'int', ordem: 'int', produto_id: 'int', descricao: 'text', qtde: 'numeric', und: 'text', valor: 'numeric', total: 'numeric', devolvido: 'numeric' }, itens);
  for (let m = 0; m < 3; m++) for (const [conta_id, valor, hist] of [[8, 4500, 'ALUGUEL'], [9, 890, 'ENERGIA'], [10, 9800, 'SALARIOS'], [11, 3100, 'SIMPLES NACIONAL'], [7, 420, 'MATERIAL DE ESCRITORIO']]) caixa.push({ ...B, data: somaDias(h, -(m * 30 + conta_id)), hora: '09:00', operacao: 'SAIDA', valor: r2(valor * (0.95 + rnd() * 0.1)), patrimonio_id: 2, conta_id, forma_id: null, origem: 'EXEMPLO', doc: '', historico: `${hist} - EXEMPLO`, operador: 'EXEMPLO', situacao: 'ATIVO' });
  await lote(t, 'caixa', { loja_id: 'int', exemplo: 'boolean', criado_por: 'text', data: 'date', hora: 'text', operacao: 'text', valor: 'numeric', patrimonio_id: 'int', conta_id: 'int', forma_id: 'int', origem: 'text', doc: 'text', historico: 'text', operador: 'text', situacao: 'text' }, caixa);
  await lote(t, 'receber', { loja_id: 'int', exemplo: 'boolean', criado_por: 'text', cliente_id: 'int', venda_id: 'int', emissao: 'date', vencimento: 'date', docto: 'text', tipo_doc: 'text', valor: 'numeric', haver: 'numeric', valor_pago: 'numeric', forma_id: 'int', conta_id: 'int', patrimonio_id: 'int', vendedor_id: 'int', situacao: 'text', baixado_em: 'date' }, receber);

  // Última compra inventada (preço = 52% a 66% da venda), para a tela O que comprar ter preço e margem. Um fornecedor por grupo de marcas.
  const grupos = new Map(); for (const p of prods) grupos.set(p.grupo, [...(grupos.get(p.grupo) || []), p]); const maiores = [...grupos.values()].sort((a, b) => b.length - a.length); const comprou = [...maiores.slice(0, 4), maiores.slice(4).flat()];
  for (let i = 1; i <= 5; i++) {
    const f = await ins(t, 'fornecedor', { razao: `FORNECEDOR EXEMPLO ${i}`, cidade: 'GOIANIA', uf: 'GO', prazo: 7, situacao: 'ATIVO', exemplo: true });
    for (let k = 0; k < 3; k++) await ins(t, 'pagar', { ...B, fornecedor_id: f.id, emissao: somaDias(h, -ent(5, 30)), vencimento: somaDias(h, [-4, 0, 6, 12, 18, 25, 33][ent(0, 6)]), docto: `EX-${i}${k}`, nota: `${1000 + i * 10 + k}`, tipo_doc: 'BOLETO', valor: ent(300, 4200), haver: 0, conta_id: 5, situacao: 'EM ABERTO' });
    const lst = comprou[i - 1]; if (!lst || !lst.length) continue; const its = lst.map((p) => ({ produto_id: p.id, descricao: p.descricao, qtde: 12, valor: r2(n(p.preco) * (0.52 + rnd() * 0.14)) })); const tot = r2(its.reduce((s, x) => s + x.qtde * x.valor, 0));
    const e = await ins(t, 'entrada', { ...B, fornecedor_id: f.id, nome: f.razao, docto: `EX-${i}`, emissao: somaDias(h, -100), entrada: somaDias(h, -100), total_produto: tot, total_nota: tot, origem: 'EXEMPLO', situacao: 'BAIXADO' });
    await lote(t, 'entrada_item', { pai_id: 'int', ordem: 'int', produto_id: 'int', descricao: 'text', qtde: 'numeric', valor: 'numeric', custo: 'numeric' }, its.map((x, k) => ({ ...x, pai_id: e.id, ordem: k, custo: x.valor })));
  }
  const ult = vendas.filter((v) => v.situacao === 'BAIXADO').slice(-9);
  for (const v of ult.slice(0, 4)) { const x = await ins(t, 'nota', { ...B, modelo: '65', serie: 1, emissao: h, cfop: '5102', nome: v.nome, cliente_id: v.cliente_id, forma_id: v.forma_id, venda_id: v.id, desconto: v.desconto, total_produto: v.total_bruto, total_nota: v.total_liquido, situacao: 'EM ABERTO' }); let o = 0; for (const i of itens.filter((y) => y.pai_id === v.id)) await ins(t, 'nota_item', { pai_id: x.id, ordem: o++, produto_id: i.produto_id, descricao: i.descricao, cst: '102', cfop: '5102', qtde: i.qtde, und: i.und, valor: i.valor, total: i.total }); }
  for (const v of ult.slice(4, 7)) { const e = await ins(t, 'entrega', { ...B, data: h, entregar_em: h, venda_id: v.id, receptor: v.nome, endereco: 'RUA EXEMPLO', numero: '100', bairro: 'CENTRO', cidade: 'XINGUARA', uf: 'PA', entregador_id: func[3], situacao: 'EM ABERTO' }); let o = 0; for (const i of itens.filter((y) => y.pai_id === v.id)) await ins(t, 'entrega_item', { pai_id: e.id, ordem: o++, produto_id: i.produto_id, descricao: i.descricao, vendido: i.qtde, entregue: 0, entregar: i.qtde }); }
  for (const v of ult.slice(-3)) { const s = await ins(t, 'separacao', { loja_id, tipo: 'VENDA', doc_id: v.id, data: h, situacao: 'FILA', exemplo: true }); for (const i of itens.filter((y) => y.pai_id === v.id)) await ins(t, 'separacao_item', { separacao_id: s.id, produto_id: i.produto_id, qtde: i.qtde }); }
  for (let k = 0; k < 4; k++) { const c = cli[k * 3]; const p = [sorteiaProd(), sorteiaProd()]; const tot = r2(p.reduce((s, x) => s + n(x.preco), 0)); const o = await ins(t, 'orcamento', { ...B, data: somaDias(h, -k), cliente_id: c.id, nome: c.razao, vendedor_id: func[k % 3], forma_id: 31, desconto: 0, encargos: 0, total_bruto: tot, total_liquido: tot, situacao: 'EM ABERTO' }); let i = 0; for (const x of p) await ins(t, 'orcamento_item', { pai_id: o.id, ordem: i++, produto_id: x.id, descricao: x.descricao, qtde: 1, und: 'UN', valor: x.preco, total: x.preco }); }
  await ins(t, 'agenda', { ...B, data: h, hora: '15:00', titulo: 'EXEMPLO: LIGAR PARA FORNECEDOR', situacao: 'PENDENTE' });
  void ctx;
}

export async function limparExemplos(t) {
  const ids = 'select id from venda where exemplo';
  await t.q(`delete from caixa where exemplo or (origem='VENDA' and doc in (select id::text from venda where exemplo)) or (origem='RECEBER' and doc in (select id::text from receber where exemplo or venda_id in (${ids}))) or (origem='PAGAR' and doc in (select id::text from pagar where exemplo)) or (origem='DEVOLUCAO' and doc in (select id::text from devolucao where venda_id in (${ids})))`, []);
  await t.q(`delete from separacao_item where separacao_id in (select id from separacao where exemplo or (tipo='VENDA' and doc_id in (${ids})))`, []);
  await t.q(`delete from separacao where exemplo or (tipo='VENDA' and doc_id in (${ids}))`, []);
  await t.q(`delete from devolucao_item where pai_id in (select id from devolucao where venda_id in (${ids}))`, []); await t.q(`delete from devolucao where venda_id in (${ids})`, []);
  await t.q(`delete from receber where exemplo or venda_id in (${ids})`, []); await t.q(`delete from cheque where venda_id in (${ids})`, []); await t.q('delete from pagar where exemplo', []);
  for (const [a, b] of [['nota', 'nota_item'], ['entrega', 'entrega_item']]) { await t.q(`delete from ${b} where pai_id in (select id from ${a} where exemplo or venda_id in (${ids}))`, []); await t.q(`delete from ${a} where exemplo or venda_id in (${ids})`, []); }
  for (const a of ['orcamento', 'venda']) { await t.q(`delete from ${a}_item where pai_id in (select id from ${a} where exemplo)`, []); await t.q(`delete from ${a} where exemplo`, []); }
  await t.q('delete from entrada_item where pai_id in (select id from entrada where exemplo)', []); await t.q('delete from entrada where exemplo', []);
  await t.q('delete from agenda where exemplo', []); await t.q("delete from credito where cliente_id in (select id from cliente where exemplo)", []);
  await t.q('update usuario set funcionario_id=null where funcionario_id in (select id from funcionario where exemplo)', []);
  // cadastros de exemplo só saem se ninguém usou em um lançamento de verdade
  await t.q('delete from cliente c where exemplo and not exists(select 1 from venda v where v.cliente_id=c.id) and not exists(select 1 from orcamento v where v.cliente_id=c.id) and not exists(select 1 from receber v where v.cliente_id=c.id) and not exists(select 1 from nota v where v.cliente_id=c.id) and not exists(select 1 from consignacao v where v.cliente_id=c.id)', []);
  await t.q('delete from fornecedor c where exemplo and not exists(select 1 from entrada v where v.fornecedor_id=c.id) and not exists(select 1 from pagar v where v.fornecedor_id=c.id)', []);
  await t.q('delete from funcionario c where exemplo and not exists(select 1 from venda v where v.vendedor_id=c.id) and not exists(select 1 from orcamento v where v.vendedor_id=c.id)', []);
}
