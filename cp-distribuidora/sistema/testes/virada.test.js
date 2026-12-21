// Catálogo do site e histórico do Noturno (o que muda na troca de sistema). Nomes e valores inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { abrirBanco } from '../banco.js';
import { criarApi } from '../public/core/api.js';
import { instalar } from '../public/core/instalar.js';
import { cortarCabecalho } from '../public/core/noturno.js';
import { criarCatalogo } from '../catalogo.js';
import { historicoDoArquivo, colunasHistorico, faltamHistorico, linhasHistorico, partesHistorico } from '../public/core/historico.js';

const itens = Array.from({ length: 30 }, (_, i) => [i + 1, `PRODUTO ${i + 1}`, 'lavagem', 'MARCA A', 10 + i, 5, i % 2 ? `C_PRODUTO_${i + 1}.jpg?v=1` : null]);
const db = await abrirBanco('', ''); await instalar(db, { produtos: { fotos: 'https://x.co/fotos/', itens }, senha: 'teste1234', previa: false });
const chamar = criarApi(db); const { token } = await chamar('login', { login: 'admin', senha: 'teste1234' }); const adm = (r, d) => chamar(r, d, { token });

// Supabase de mentira
function falso(linhas) {
  const s = { tab: new Map(linhas.map((x) => [x.id_interno, x])), fotos: [], cab: null, gravou: 0 };
  s.buscar = async (url, o = {}) => {
    const u = new URL(url); s.cab = o.headers; const resp = (b) => ({ ok: true, status: 200, json: async () => b, text: async () => '' });
    if (u.pathname.startsWith('/storage/')) { s.fotos.push([u.pathname, o.body.length]); return resp({}); }
    if (o.method === 'POST') { s.gravou += 1; for (const x of JSON.parse(o.body)) s.tab.set(x.id_interno, { ...s.tab.get(x.id_interno), ...x }); return resp(null); }
    if (o.method === 'PATCH') { const lt = u.searchParams.get('atualizado_em').slice(3); for (const x of s.tab.values()) if (x.ativo && (x.atualizado_em || '') < lt) x.ativo = false; return resp(null); }
    const i = +u.searchParams.get('offset'); return resp([...s.tab.values()].slice(i, i + 1000));
  };
  return s;
}
const noSite = (n, o = {}) => Array.from({ length: n }, (_, i) => ({ id_interno: String(i + 1), nome: `PRODUTO ${i + 1}`, categoria: 'TOALHA', preco: 10 + i, estoque: 5, foto_url: 'https://x.co/fotos/velha.jpg', ativo: true, atualizado_em: '2026-01-01T00:00:00Z', ...o }));

test('catálogo: confere sem gravar, envia, reserva desconta e categoria do site fica', async () => {
  const s = falso([...noSite(30), { id_interno: '99', nome: 'SAIU DE LINHA', preco: 1, estoque: 1, ativo: true, atualizado_em: '2026-01-01T00:00:00Z' }]);
  const c = criarCatalogo(db, { url: 'https://s.co/', chave: 'sb_x', buscar: s.buscar });
  await adm('gravar', { ent: 'reserva', reg: { data: '2026-12-18', produto_id: 1, qtde: 2, tipo: 'RESERVA' } });
  await db.q('update produto set preco=77, no_site=true where id=2', []); await db.q('update produto set no_site=false where id=3', []);
  const r = await c.conferir(); assert.deepEqual([r.no_site, r.no_sistema, r.saem, r.preco, r.estoque, r.bloqueia], [31, 29, 2, 1, 1, false]); assert.equal(s.gravou, 0);
  await c.enviar(); assert.equal(s.tab.get('1').estoque, 3); assert.equal(s.tab.get('2').preco, 77); assert.equal(s.tab.get('3').ativo, false); assert.equal(s.tab.get('99').ativo, false); assert.equal(s.tab.get('1').categoria, 'TOALHA');
  assert.equal(s.cab.Authorization, undefined); assert.equal(s.cab.apikey, 'sb_x');
  // foto que só existia no site vem para o sistema na primeira vez
  assert.equal((await db.q('select foto1 from produto where id=1', []))[0].foto1, 'https://x.co/fotos/velha.jpg');
  // foto nova tirada no sistema sobe uma vez só
  await db.q("update produto set foto1='data:image/jpeg;base64,AAAA' where id=4", []); await c.enviar(); await c.enviar(); assert.equal(s.fotos.length, 1); assert.match(s.tab.get('4').foto_url, /S_PRODUTO_4\.jpg\?v=/);
  // foto tirada do sistema sai do site
  await db.q('update produto set foto1=null where id=5', []); await c.enviar(); assert.equal(s.tab.get('5').foto_url, null);
});
test('catálogo: não deixa o site esvaziar', async () => {
  const s = falso(noSite(100)); const c = criarCatalogo(db, { url: 'https://s.co', chave: 'eyJx', buscar: s.buscar });
  await assert.rejects(c.ligar(true), /sumiriam do site/); assert.equal(s.gravou, 0); const e = await c.estado(); assert.equal(e.ligado, false); assert.match(e.erro, /sumiriam/); assert.equal(s.cab.Authorization, 'Bearer eyJx');
  await assert.rejects(criarCatalogo(db, {}).ligar(true), /config.cmd/);
});

const levar = async (arquivo, titulos, dados) => { const tipo = historicoDoArquivo(arquivo); const cols = colunasHistorico(tipo, titulos); assert.deepEqual(faltamHistorico(tipo, cols), [], arquivo); const { linhas, fora } = linhasHistorico(tipo, cols, dados); const s = { novos: 0, repetidos: 0, conflitos: 0, sem_lado: 0, fora }; for (const p of partesHistorico(linhas, 2)) { const x = await adm('historico', { tipo, linhas: p, arquivo }); for (const k of Object.keys(x)) s[k] += x[k]; } return s; };
test('histórico: vendas, itens e cliente ligado, sem mexer no estoque', async () => {
  const cli = (await adm('gravar', { ent: 'cliente', reg: { razao: 'Cliente de teste', tipo: 'FISICA', situacao: 'ATIVO' } })).id; const est = async () => (await db.q('select sum(qtde) q from estoque', []))[0].q; const antes = await est();
  const T = ['ID_PEDIDO', 'DATA', 'RAZAO', 'PLACA', 'ID_PRODUTO', 'DESCRICAO', 'QTDE', 'VLRUNIT', 'VLRTOTAL'];
  const D = [[500, '2026-09-20', 'CLIENTE DE TESTE', '', 1, 'PRODUTO 1', 2, 10, 20], [500, '2026-09-20', 'CLIENTE DE TESTE', '', 2, 'PRODUTO 2', 1, 11, 11], [500, '2026-09-20', 'CLIENTE DE TESTE', '', 7777, 'NAO EXISTE MAIS', 1, 5, 5], [501, '21/09/2026', 'CONSUMIDOR', '', 1, 'PRODUTO 1', '1,5', '10,00', '15,00'], ['', '', '', '', '', 'TOTAL', 5.5, '', 51]];
  const r = await levar('vendas-itens-2026-09-18_2026-12-16.xlsx', T, D); assert.deepEqual([r.novos, r.fora], [4, 1]);
  const v = await adm('obter', { ent: 'venda', id: 500 }); assert.equal(v.reg.total_liquido, 36); assert.equal(v.reg.cliente_id, cli); assert.equal(v.subs.itens.length, 3); assert.equal((await adm('obter', { ent: 'venda', id: 501 })).reg.total_liquido, 15);
  assert.equal((await levar('vendas-itens-2026-09-18_2027-01-05.xlsx', T, [...D, [502, '2027-01-04', 'CONSUMIDOR', '', 1, 'PRODUTO 1', 1, 10, 10]])).novos, 1); assert.equal((await adm('obter', { ent: 'venda', id: 500 })).subs.itens.length, 3);
  // o cabeçalho traz o desconto e ajusta o total
  await levar('vendas-ultimos-90-dias.xlsx', ['ID_PEDIDO', 'DATA', 'DATAFECHADA', 'APELIDO', 'RAZAO', 'TOTALGERAL', 'TOTALIQUIDO', 'VLRDESCONTO', 'DESCGER'], [[500, '2026-09-20', '2026-09-20', '', 'CLIENTE DE TESTE', 36, 34, 2, 0]]); assert.equal((await adm('obter', { ent: 'venda', id: 500 })).reg.total_liquido, 34);
  assert.equal(await est(), antes); for (const a of ['reabrir', 'cancelar', 'nfce']) await assert.rejects(adm('acao', { ent: 'venda', id: 500, acao: a, dados: { motivo: 'x' } }), /só para consulta/);
  await assert.rejects(adm('gravar', { ent: 'venda', reg: { id: 500, desconto: 1 } }), /só para consulta/);
  // devolver hoje uma venda do Noturno continua possível e devolve ao estoque
  const dv = await adm('gravar', { ent: 'devolucao', reg: { data: '2026-12-18', venda_id: 500, motivo: 'TROCA' }, subs: { itens: [{ produto_id: 1, qtde: 1, valor: 10 }] } }); await adm('acao', { ent: 'devolucao', id: dv.id, acao: 'baixar' }); assert.equal(await est(), antes + 1);
  // venda nova continua a numeração do Noturno
  const f = (await adm('gravar', { ent: 'funcionario', reg: { nome: 'Vend', vendedor: true, situacao: 'ATIVO' } })).id; assert.equal((await adm('gravar', { ent: 'venda', reg: { data: '2026-12-18', vendedor_id: f, forma_id: 1 }, subs: { itens: [{ produto_id: 1, qtde: 1, valor: 10 }] } })).id, 503);
  assert.equal((await levar('vendas-x.xlsx', ['ID_PEDIDO', 'DATA', 'TOTALIQUIDO'], [[503, '2026-12-18', 1]])).conflitos, 1);
});
test('histórico: contas, compras, devoluções, entregas, orçamentos e caixa', async () => {
  const saldo = async () => JSON.stringify((await adm('relatorio', { id: 'saldo_contas', f: {} })).linhas); const s0 = await saldo();
  const T = ['DOCTO', 'RAZAO', 'EMISSAO', 'VENCIMENTO', 'VALOR', 'VLRJUROS', 'VLRPAGO', 'DATABAIXA']; const L = [['10/1', 'CLIENTE DE TESTE', '2026-10-01', '2026-10-31', 100, 2, 102, '2026-11-03']];
  assert.equal((await levar('recebidas-2026-09-18_2026-12-16.xlsx', T, L)).novos, 1); assert.equal((await levar('recebidas-2026-09-18_2026-12-16.xlsx', T, L)).repetidos, 1);
  const rec = (await db.q("select * from receber where docto='10/1'", []))[0]; assert.deepEqual([rec.situacao, rec.valor_pago, rec.baixado_em], ['BAIXADO', 102, '2026-11-03']); await assert.rejects(adm('acao', { ent: 'receber', id: rec.id, acao: 'estornar' }), /só para consulta/);
  assert.equal((await levar('pagas-2026.xlsx', T, [['7', 'FORNECEDOR X', '2026-10-01', '2026-10-31', 50, 0, 50, '']])).novos, 1);
  assert.equal((await levar('compras-2026.xlsx', ['RAZAO', 'EMISSAO', 'ENTRADA', 'DOCTO', 'TOTALPRODUTO', 'DESCONTO', 'TOTALNOTA'], [['FORNECEDOR X', '2026-10-01', '2026-10-05', 123, 90, 0, 95.5]])).novos, 1); assert.equal((await db.q("select entrada, total_nota from entrada where docto='123'", []))[0].total_nota, 95.5);
  assert.equal((await levar('devolucoes-2026.xlsx', ['ID_DEVOLUCAO', 'DATA', 'ID_PEDIDO', 'RAZAO', 'TOTAL'], [[900, '2026-10-27', 500, 'CLIENTE DE TESTE', 10]])).novos, 1);
  assert.equal((await levar('entregas-2026.xlsx', ['ID_ENTREGA', 'DATA', 'ID_PEDIDO', 'RECEPTOR', 'SITUACAO'], [[1, '2026-10-27', 500, 'CLIENTE DE TESTE', 'CANCELADO']])).novos, 1);
  assert.equal((await levar('orcamentos-2026.xlsx', ['ID_PEDIDO', 'DATA', 'VENDEDOR', 'RAZAO', 'TOTALGERAL', 'TOTALIQUIDO', 'VLRDESCONTO', 'PLACA'], [[9, '2026-10-27', 'VEND', 'CLIENTE DE TESTE', 10, 9, 1, '']])).novos, 1);
  const c = await levar('caixa-2026.xlsx', ['ID', 'DATA', 'OCORRENCIA', 'CONTA', 'PATRIMONIO', 'HISTORICO', 'VALOR'], [[1, '2026-10-27', 'SANGRIA', '', 'CAIXA', 'sangria', 30], [2, '2026-10-27', 'VENDA', '', 'CAIXA', 'venda 500', 34], [3, '2026-10-27', 'XYZ', '', 'CAIXA', '?', 1]]); assert.deepEqual([c.novos, c.sem_lado], [2, 1]);
  assert.equal((await db.q('select operacao from caixa where id=1', []))[0].operacao, 'SAIDA'); assert.equal(await saldo(), s0);
});
test('planilha do Noturno com o cabeçalho da loja nas primeiras linhas', () => {
  const l = [['LOJA DE TESTE LTDA', '', ''], ['RUA TAL, 1', '', ''], ['TEL: 1', '', ''], ['RAZAO', 'DOCTO', 'TOTALNOTA'], ['FORNECEDOR X', '1', 2]];
  assert.equal(cortarCabecalho(l, (t) => Object.keys(colunasHistorico('compras', t)).length)[0][0], 'RAZAO'); assert.equal(cortarCabecalho(l, () => 0)[0][0], 'RAZAO'); assert.equal(cortarCabecalho(l.slice(3), (t) => Object.keys(colunasHistorico('compras', t)).length).length, 2);
});
test('histórico: falta de coluna aparece e só o administrador importa', async () => {
  assert.equal(historicoDoArquivo('clientes.xlsx'), null); assert.equal(historicoDoArquivo('contas-a-pagar.xlsx'), null); assert.deepEqual(faltamHistorico('vendas', colunasHistorico('vendas', ['ID_PEDIDO', 'XX'])), ['Data', 'Total líquido']);
  await assert.rejects(adm('historico', { tipo: 'nada', linhas: [{}] }), /desconhecido/);
});
test('planilhas do Noturno como elas vêm de verdade: contas por número, transferência, haver e apelido do vendedor', async () => {
  const conta = (r, k) => db.q(`select * from "${r}" where docto=$1`, [k]);
  await adm('gravar', { ent: 'funcionario', reg: { nome: 'Fulano da Silva', vendedor: true, situacao: 'ATIVO' } });
  // caixa: conta, banco e centro só com número; transferência são duas linhas com o mesmo número
  const TC = ['ID_CAIXA', 'DATA', 'OCORRENCIA', 'ID_CONTAMOV', 'ID_PATRIMONIOENT', 'ID_PATRIMONIOSAI', 'ID_CENTROCUSTO', 'ID_OPERADOR', 'HISTORICO', 'TIPO', 'SALDO', 'SITUACAO'];
  const DC = [[7001, '18/09/2024', '17/09/2024', 7, 17, 0, 1, 1, 'pix', 'ENTRADA', 260.6, 'ATIVO'], [7002, '24/09/2024', '20/09/2024', 11, 1, 0, 1, 1, 'transf', 'TRANSFERENCIA', 50, 'ATIVO'], [7002, '24/09/2024', '20/09/2024', 11, 0, 37, 1, 1, 'transf', 'TRANSFERENCIA', 50, 'ATIVO']];
  await assert.rejects(levar('caixa-2024-06-30_2024-09-27.xlsx', TC, DC), /contas-financeiras/);
  await levar('contas-financeiras.xlsx', ['ID_CLASSCONTA', 'ID_CONTAMOV', 'DESCRICAO', 'ID_PATRIMONIOENT', 'ID_PATRIMONIOSAI', 'TIPO'], [[1, 7, 'RECEBIMENTO TRANF/PIX', 17, 0, 'ENTRADA'], [6, 11, 'TRANSFERENCIA ENTRE CONTAS', 0, 0, 'TRANSFERENCIA']]);
  assert.deepEqual([(await levar('caixa-2024-06-30_2024-09-27.xlsx', TC, DC)).novos, (await levar('caixa-2024-06-30_2024-10-27.xlsx', TC, [...DC].reverse())).repetidos], [3, 3]);
  const cx = await db.q('select c.id, c.operacao, c.valor, p.descricao banco, k.descricao conta from caixa c join patrimonio p on p.id=c.patrimonio_id join conta k on k.id=c.conta_id where abs(c.id) in (7001,7002) order by c.id', []);
  assert.deepEqual(cx.map((x) => [x.id, x.operacao, Number(x.valor), x.banco]), [[-7002, 'ENTRADA', 50, 'CAIXA'], [7001, 'ENTRADA', 260.6, 'BANCO BRADESCO'], [7002, 'SAIDA', 50, 'CONTA 37 (NOTURNO)']]); assert.equal(cx[1].conta, 'RECEBIMENTO TRANF/PIX');
  // baixa: pago = saldo + haver; a data é a do pagamento
  const TR = ['RAZAO', 'DOCTO', 'EMISSAO', 'VENCIMENTO', 'PAGAMENTO', 'DATABAIXA', 'VLRORIGINAL', 'HAVER', 'JUROS', 'VLRSALDO'];
  await levar('recebidas-2024.xlsx', TR, [['CLIENTE DE TESTE', 'H1', '01/11/2024', '13/12/2024', '18/12/2024', '20/12/2024', 1176.67, 300, 49.02, 876.67], ['CLIENTE DE TESTE', 'H2', '01/11/2024', '15/12/2024', '17/12/2024', '18/12/2024', 100, 0, 5, 105]]);
  const [a] = await conta('receber', 'H1'); const [b] = await conta('receber', 'H2'); assert.deepEqual([a.valor_pago, a.juros_pago, a.baixado_em], [1176.67, 0, '2024-12-18']); assert.deepEqual([b.valor_pago, b.juros_pago], [105, 5]);
  // apelido é o vendedor; sem cadastro avisa e deixa importar de novo depois
  const TO = ['ID_ORCAMENTO', 'DATA', 'APELIDO', 'RAZAO', 'TOTALGERAL', 'TOTALIQUIDO']; const DO = [[8001, '13/09/2024', 'FULANO', 'CLIENTE DE TESTE', 10, 10], [8002, '13/09/2024', 'BELTRANO', 'CLIENTE DE TESTE', 10, 10]];
  assert.equal((await levar('orcamentos-2024.xlsx', TO, DO)).novos, 2); const semV = async () => (await db.q('select id from orcamento where id in (8001,8002) and vendedor_id is null', [])).map((x) => x.id); assert.deepEqual(await semV(), [8002]);
  await adm('gravar', { ent: 'funcionario', reg: { nome: 'Beltrano Souza', vendedor: true, situacao: 'ATIVO' } }); await levar('orcamentos-2024.xlsx', TO, DO); assert.deepEqual(await semV(), []);
  // conta em aberto: o já pago vem junto, quem não tem cadastro entra só com o nome e importar de novo não duplica
  const L = [{ cliente_id: 'CLIENTE DE TESTE', docto: 'A1', emissao: '2026-12-01', vencimento: '2026-12-30', valor: 100, haver: 30, vendedor_id: 'FULANO DA SILVA' }, { cliente_id: 'NAO CADASTRADO', docto: 'A2', emissao: '2026-12-01', vencimento: '2026-12-30', valor: 40, haver: 0, vendedor_id: 'QUEM' }];
  const r = await adm('importar', { ent: 'receber', linhas: structuredClone(L) }); assert.equal(r.avisos.length, 2); await adm('importar', { ent: 'receber', linhas: structuredClone(L) }); assert.equal((await conta('receber', 'A2')).length, 1);
  const [c] = await conta('receber', 'A1'); assert.deepEqual([c.haver, c.situacao, !!c.vendedor_id], [30, 'EM ABERTO', true]); await assert.rejects(adm('importar', { ent: 'receber', linhas: [{ ...L[0], docto: 'A3', haver: 100 }] }), /já foi pago/);
  const F = () => adm('importar', { ent: 'fornecedor', linhas: [{ razao: 'FORNECEDOR SEM CODIGO', doc: '12.345.678/0001-90' }] }); await F(); await F(); assert.equal((await db.q("select 1 from fornecedor where razao='FORNECEDOR SEM CODIGO'", [])).length, 1);
});
