// Testa os fluxos da loja de ponta a ponta num banco em memória
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { abrirBanco } from '../banco.js';
import { criarApi } from '../public/core/api.js';
import { instalar } from '../public/core/instalar.js';
import { ENT, calcST, precificar, creditoValido, somaMeses } from '../public/core/esquema.js';
import { REL } from '../public/core/relatorios.js';
import { codigoLiberacao } from '../public/core/base.js';

const db = await abrirBanco('', '');
const produtos = JSON.parse(readFileSync(new URL('../public/dados/produtos.json', import.meta.url), 'utf8'));
await instalar(db, { produtos, senha: 'teste1234', previa: true });
const chamar = criarApi(db, { previa: true });
const entrar = async (perfil, loja) => { const { token } = await chamar('login', { perfil }); return (r, d) => chamar(r, d, { token, loja }); };
const adm = await entrar('ADMINISTRADOR'); const tuc = await entrar('ADMINISTRADOR', 2); const vend = await entrar('VENDEDOR'); const cx = await entrar('OPERADOR DE CAIXA');
const est = async (id, api = adm) => (await api('produtos', { id })).linhas[0].estoque;
const P = produtos.itens.filter((i) => i[5] >= 20 && i[4] > 10).map((i) => i[0]);
const pre = async (id) => (await adm('produtos', { id })).linhas[0].preco;
const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Belem' });
let cli; let forn; let vendedor;

test('carga inicial', async () => {
  assert.equal((await adm('listar', { ent: 'produto' })).total, 1340);
  assert.equal((await adm('listar', { ent: 'forma' })).total, 58);
  assert.deepEqual((await db.q("select id from forma where descricao like '%BANCO DO BRASIL%' and visivel", [])), []); assert.equal((await db.q("select id from patrimonio where descricao='BANCO DO BRASIL - INATIVO'", [])).length, 1);
  assert.ok((await adm('painel', {})).v.mes > 0);
  vendedor = (await adm('ref', { ent: 'funcionario', termo: 'vendedor' })).linhas[0].id;
});
test('todas as telas abrem, listam e mostram gráfico', async () => {
  for (const [k, e] of Object.entries(ENT)) {
    const l = await adm('listar', { ent: k, busca: 'a 1', de: '2020-01-01', ate: '2030-01-01' }); assert.ok(Array.isArray(l.linhas), k);
    const t = await adm('listar', { ent: k }); if (t.linhas[0]) { const o = await adm('obter', { ent: k, id: t.linhas[0].id }); assert.equal(o.reg.id, t.linhas[0].id, k); assert.equal(o.reg.senha, undefined); }
    if (e.grafico) for (const por of e.grafico.por) await adm('grafico', { ent: k, por, de: '2020-01-01', ate: '2030-01-01' });
    if (!['usuario'].includes(k)) await adm('ref', { ent: k, termo: 'a' });
  }
});
test('todos os relatórios rodam', async () => { for (const id of Object.keys(REL)) { const r = await adm('relatorio', { id, f: { de: '2020-01-01', ate: '2030-12-31', todas: true } }); assert.ok(Array.isArray(r.linhas), id); await adm('relatorio', { id, f: {} }); } });
test('cadastros', async () => {
  cli = (await adm('gravar', { ent: 'cliente', reg: { razao: 'João da Silva', tipo: 'FISICA', limite: 500, situacao: 'ATIVO' }, subs: { avalistas: [{ nome: 'Maria' }] } })).id;
  assert.equal((await adm('obter', { ent: 'cliente', id: cli })).reg.razao, 'JOÃO DA SILVA');
  forn = (await adm('gravar', { ent: 'fornecedor', reg: { razao: 'Fornecedor teste' } })).id;
  await assert.rejects(adm('gravar', { ent: 'cliente', reg: { fantasia: 'x' } }), /Preencha/);
});
const novaVenda = (api, itens, o = {}) => api('gravar', { ent: 'venda', reg: { data: hoje, vendedor_id: vendedor, forma_id: 1, desconto: 0, ...o }, subs: { itens } });
test('venda à vista com troco, separação, reabrir e cancelar', async () => {
  const a = await est(P[0]); const v = await novaVenda(vend, [{ produto_id: P[0], qtde: 2, valor: await pre(P[0]) }]);
  await assert.rejects(vend('acao', { ent: 'venda', id: v.id, acao: 'baixar' }), /permissão/);
  const tot = (await adm('obter', { ent: 'venda', id: v.id })).reg.total_liquido;
  const r = await cx('acao', { ent: 'venda', id: v.id, acao: 'baixar', dados: { pagamentos: [{ forma_id: 1, valor: tot + 10 }] } }); assert.equal(r.troco, 10);
  assert.equal(await est(P[0]), a - 2);
  const f = (await adm('sep_fila')).linhas.find((x) => x.doc_id === v.id); await adm('sep_iniciar', { id: f.id, gondola: 'g1' });
  assert.ok((await adm('sep_bipar', { id: f.id, codigo: String(P[1]) })).errado); await assert.rejects(adm('sep_concluir', { id: f.id }), /faltam/);
  await adm('sep_bipar', { id: f.id, codigo: String(P[0]) }); await adm('sep_bipar', { id: f.id, codigo: String(P[0]) }); assert.ok((await adm('sep_bipar', { id: f.id, codigo: String(P[0]) })).errado);
  await adm('sep_concluir', { id: f.id }); await assert.rejects(adm('sep_iniciar', { id: f.id, gondola: 'g2' }), /errada/); await adm('sep_iniciar', { id: f.id, gondola: 'G1' }); await adm('sep_bipar', { id: f.id, codigo: String(P[0]), qtde: 2 }); await adm('sep_concluir', { id: f.id });
  await assert.rejects(adm('gravar', { ent: 'venda', reg: { id: v.id, desconto: 1 } }), /BAIXADO/);
  await adm('acao', { ent: 'venda', id: v.id, acao: 'reabrir' }); assert.equal(await est(P[0]), a);
  await adm('acao', { ent: 'venda', id: v.id, acao: 'cancelar', dados: { motivo: 'teste' } });
  assert.equal((await adm('listar', { ent: 'caixa', busca: `VENDA ${v.id}`, situacao: 'ATIVO' })).total, 0);
});
test('separar antes de faturar: não vai de novo ao baixar, acompanha a mudança e só entrega depois de baixada', async () => {
  const [a, b] = [P[0], P[1]]; const it = [{ produto_id: a, qtde: 2, valor: await pre(a) }]; const v = await novaVenda(vend, it);
  const filas = async () => (await db.q("select * from separacao where tipo='VENDA' and doc_id=$1 and situacao<>'CANCELADA' order by id", [v.id])); const itens = async (id) => (await adm('sep_abrir', { id })).itens.map((i) => [i.produto_id, +i.qtde, +i.separado]).sort((x, y) => x[0] - y[0]);
  assert.match((await vend('acao', { ent: 'venda', id: v.id, acao: 'separar' })).msg, /separação/); await assert.rejects(vend('acao', { ent: 'venda', id: v.id, acao: 'separar' }), /já está/);
  const f = (await filas())[0]; assert.equal((await vend('obter', { ent: 'venda', id: v.id })).reg.separacao, 'FILA');
  await adm('sep_iniciar', { id: f.id, gondola: 'Z9' }); await adm('sep_bipar', { id: f.id, codigo: String(a), qtde: 2 }); await adm('sep_concluir', { id: f.id });
  await assert.rejects(adm('sep_iniciar', { id: f.id, gondola: 'Z9' }), /não foi baixada/);
  // o cliente quis mais um produto: a mesma separação volta para o estoquista só com o que falta
  const its = (await vend('obter', { ent: 'venda', id: v.id })).subs.itens; await vend('gravar', { ent: 'venda', reg: { id: v.id }, subs: { itens: [...its, { produto_id: b, qtde: 1, valor: await pre(b) }] } });
  assert.deepEqual([(await filas()).length, (await filas())[0].situacao], [1, 'SEPARANDO']); assert.deepEqual(await itens(f.id), [[a, 2, 2], [b, 1, 0]].sort((x, y) => x[0] - y[0]));
  await adm('sep_bipar', { id: f.id, codigo: String(b) }); await adm('sep_concluir', { id: f.id });
  await cx('acao', { ent: 'venda', id: v.id, acao: 'baixar', dados: {} }); assert.deepEqual((await filas()).map((x) => x.situacao), ['SEPARADO']);
  await adm('acao', { ent: 'venda', id: v.id, acao: 'reabrir' }); await cx('acao', { ent: 'venda', id: v.id, acao: 'baixar', dados: {} }); assert.equal((await filas()).length, 1);
  await adm('sep_iniciar', { id: f.id, gondola: 'z9' }); for (const [c, k] of [[a, 2], [b, 1]]) await adm('sep_bipar', { id: f.id, codigo: String(c), qtde: k }); await adm('sep_concluir', { id: f.id });
  await adm('acao', { ent: 'venda', id: v.id, acao: 'reabrir' }); await cx('acao', { ent: 'venda', id: v.id, acao: 'baixar', dados: {} }); assert.deepEqual((await filas()).map((x) => x.situacao), ['CONCLUIDA']);
  const semEst = await novaVenda(vend, [{ ...it[0], qtde: 99999 }]); assert.match((await vend('acao', { ent: 'venda', id: semEst.id, acao: 'separar' })).alerta, /Falta estoque/);
  // cancelar a venda aberta tira da fila
  const w = await novaVenda(vend, it); await vend('acao', { ent: 'venda', id: w.id, acao: 'separar' }); await cx('acao', { ent: 'venda', id: w.id, acao: 'cancelar', dados: { motivo: 'teste' } });
  assert.ok(!(await adm('sep_fila')).linhas.some((x) => x.doc_id === w.id));
});

test('cliente devendo: quadro com as contas e senha do supervisor no caixa', async () => {
  const c = (await adm('gravar', { ent: 'cliente', reg: { razao: 'Cliente devendo', tipo: 'FISICA', situacao: 'ATIVO', limite: 100 } })).id; const it = [{ produto_id: P[2], qtde: 1, valor: 80 }];
  const v1 = await novaVenda(adm, it, { cliente_id: c, forma_id: 31 }); await cx('acao', { ent: 'venda', id: v1.id, acao: 'baixar', dados: {} });
  let s = await vend('situacao_cliente', { id: c }); assert.deepEqual([s.qtd, s.qtd_vencidas, s.contas[0].saldo, s.atraso], [1, 0, 80, 0]);
  await db.q("update receber set vencimento=current_date-20 where cliente_id=$1", [c]); s = await vend('situacao_cliente', { id: c }); assert.equal(s.vencido, 80); assert.equal(s.qtd_vencidas, 1); assert.ok(s.atraso >= 19 && s.contas[0].atraso === s.atraso);
  const v2 = await novaVenda(adm, it, { cliente_id: c, forma_id: 31 }); const baixar = (supervisor) => cx('acao', { ent: 'venda', id: v2.id, acao: 'baixar', dados: { liberar: true }, supervisor });
  await assert.rejects(baixar(), (e) => e.status === 428 && /vencida/.test(e.message)); await assert.rejects(baixar({ login: 'admin', senha: 'x' }), (e) => e.status === 403); await assert.rejects(baixar({ login: 'vendedor', senha: 'teste1234' }), /não pode liberar/);
  assert.equal((await adm('obter', { ent: 'venda', id: v2.id })).reg.situacao, 'EM ABERTO'); await baixar({ login: 'admin', senha: 'teste1234' }); assert.equal((await adm('obter', { ent: 'venda', id: v2.id })).reg.situacao, 'BAIXADO');
});

test('venda a prazo, limite, recebimento com juros, parcial e estorno', async () => {
  const v = await novaVenda(adm, [{ produto_id: P[2], qtde: 1, valor: 300 }], { cliente_id: cli, forma_id: 32 });
  await cx('acao', { ent: 'venda', id: v.id, acao: 'baixar', dados: {} });
  const t = (await adm('listar', { ent: 'receber', filtros: { venda_id: v.id } })).linhas; assert.deepEqual(t.map((x) => x.valor), [150, 150]);
  const v2 = await novaVenda(adm, [{ produto_id: P[2], qtde: 1, valor: 250 }], { cliente_id: cli, forma_id: 31 }); await assert.rejects(cx('acao', { ent: 'venda', id: v2.id, acao: 'baixar', dados: {} }), /limite/);
  await adm('acao', { ent: 'receber', id: t[0].id, acao: 'baixar', dados: { valor: 60, juros: 10 } }); let o = (await adm('obter', { ent: 'receber', id: t[0].id })).reg; assert.equal(o.saldo, 100); assert.equal(o.situacao, 'EM ABERTO');
  await adm('baixa', { ent: 'receber', ids: t.map((x) => x.id), patrimonio_id: 2 }); o = (await adm('obter', { ent: 'receber', id: t[0].id })).reg; assert.equal(o.situacao, 'BAIXADO');
  await assert.rejects(adm('acao', { ent: 'venda', id: v.id, acao: 'reabrir' }), /Estorne/);
  for (const x of t) await adm('acao', { ent: 'receber', id: x.id, acao: 'estornar' });
  await adm('acao', { ent: 'receber', id: t[1].id, acao: 'parcelar', dados: { parcelas: '10/20/30' } }); assert.equal((await adm('listar', { ent: 'receber', filtros: { venda_id: v.id }, situacao: 'EM ABERTO' })).total, 4);
});
test('devolução vira crédito e paga outra venda', async () => {
  const v = await novaVenda(adm, [{ produto_id: P[3], qtde: 3, valor: 50 }], { cliente_id: cli }); await cx('acao', { ent: 'venda', id: v.id, acao: 'baixar', dados: {} }); const a = await est(P[3]);
  const dv = (q) => adm('gravar', { ent: 'devolucao', reg: { data: hoje, venda_id: v.id, motivo: 'defeito', destino: 'CREDITO PARA O CLIENTE' }, subs: { itens: [{ produto_id: P[3], qtde: q, valor: 50 }] } });
  const cx0 = (await adm('listar', { ent: 'caixa' })).total;
  const d = await dv(2); const rd = await adm('acao', { ent: 'devolucao', id: d.id, acao: 'baixar' }); assert.equal(await est(P[3]), a + 2); assert.equal((await adm('credito', { id: cli })).saldo, 100);
  assert.match(rd.msg, /crédito para JOÃO DA SILVA/); assert.equal((await adm('listar', { ent: 'caixa' })).total, cx0, 'crédito não passa pelo caixa');
  const sc = await vend('situacao_cliente', { id: cli }); assert.equal(sc.credito, 100); assert.equal(sc.limite, 500); assert.ok(sc.deve >= 0 && sc.vencido >= 0);
  const d2 = await dv(2); await assert.rejects(adm('acao', { ent: 'devolucao', id: d2.id, acao: 'baixar' }), /maior que a vendida/);
  const v2 = await novaVenda(adm, [{ produto_id: P[3], qtde: 1, valor: 80 }], { cliente_id: cli, forma_id: 45 }); await cx('acao', { ent: 'venda', id: v2.id, acao: 'baixar', dados: {} }); assert.equal((await adm('credito', { id: cli })).saldo, 20);
});
test('crédito de devolução vence em 2 meses e só o dono usa', async () => {
  assert.equal(somaMeses('2026-12-31', 2), '2027-02-28');
  const L = [{ data: '2026-10-01', valor: 100 }, { data: '2026-11-20', valor: 50 }, { data: '2026-11-25', valor: -30 }];
  assert.deepEqual(creditoValido(L, 2, '2026-12-01'), { saldo: 120, vencido: 0, vence: '2026-12-01' });
  assert.deepEqual(creditoValido(L, 2, '2026-12-02'), { saldo: 50, vencido: 70, vence: '2027-01-20' });
  assert.deepEqual(creditoValido(L, 0, '2030-01-01'), { saldo: 120, vencido: 0, vence: null });
  const sc = await vend('situacao_cliente', { id: cli }); assert.equal(sc.credito_vence, somaMeses(hoje, 2));
  await db.q("update credito set data='2026-01-10' where cliente_id=$1 and valor>0", [cli]);
  assert.equal((await adm('credito', { id: cli })).saldo, 0); assert.ok((await adm('relatorio', { id: 'creditos', f: {} })).linhas.some((x) => x.vencido === 20));
  const paga = async (c) => { const v = await novaVenda(adm, [{ produto_id: P[3], qtde: 1, valor: 80 }], { cliente_id: c, forma_id: 45 }); return cx('acao', { ent: 'venda', id: v.id, acao: 'baixar', dados: { pagamentos: [{ forma_id: 45, valor: 20 }, { forma_id: 1, valor: 60 }] } }); };
  await assert.rejects(paga(cli), /passou do prazo/);
  await db.q('update credito set data=$2 where cliente_id=$1', [cli, hoje]);
  const outro = (await adm('gravar', { ent: 'cliente', reg: { razao: 'Outro cliente', tipo: 'FISICA', situacao: 'ATIVO' } })).id; await assert.rejects(paga(outro), /crédito suficiente/);
  await paga(cli); assert.equal((await adm('credito', { id: cli })).saldo, 0);
});
test('importa todas as contas antigas, mesmo acima de 5 mil linhas', async () => {
  const id = (await adm('gravar', { ent: 'cliente', reg: { razao: 'Cliente das contas antigas', tipo: 'FISICA', situacao: 'ATIVO' } })).id;
  const linhas = Array.from({ length: 5200 }, (_, i) => ({ docto: `ANT-${i}`, cliente_id: String(id), emissao: '2015-01-05', vencimento: '2015-02-05', valor: 10 }));
  assert.match((await adm('importar', { ent: 'receber', linhas })).msg, /^5200 inclu/);
});
test('Tucumã não emite nota', async () => {
  await assert.rejects(tuc('gravar', { ent: 'nfce', reg: { emissao: hoje, nome: 'X' }, subs: { itens: [{ produto_id: P[4], descricao: 'X', qtde: 1, valor: 10 }] } }), /não emite nota/);
});
test('orçamento, entrega e nota simulada', async () => {
  const o = await vend('gravar', { ent: 'orcamento', reg: { data: hoje, cliente_id: cli, vendedor_id: vendedor, forma_id: 1, desconto: 0 }, subs: { itens: [{ produto_id: P[4], qtde: 2, valor: 20 }] } });
  const v = (await vend('acao', { ent: 'orcamento', id: o.id, acao: 'faturar' })).abrir[1]; await cx('acao', { ent: 'venda', id: v, acao: 'baixar', dados: {} });
  const e = (await adm('acao', { ent: 'venda', id: v, acao: 'entrega' })).abrir[1]; const er = await adm('obter', { ent: 'entrega', id: e });
  assert.ok(['TARDE', 'DIA TODO'].includes(er.reg.periodo)); assert.ok(er.reg.entregar_em >= hoje); await adm('acao', { ent: 'entrega', id: e, acao: 'avisar' }); assert.ok((await adm('obter', { ent: 'entrega', id: e })).reg.avisado);
  await adm('gravar', { ent: 'entrega', reg: { id: e }, subs: { itens: [{ ...er.subs.itens[0], entregar: 1 }] } }); await adm('acao', { ent: 'entrega', id: e, acao: 'baixar' }); assert.equal((await adm('obter', { ent: 'entrega', id: e })).reg.situacao, 'PARCIAL'); await adm('acao', { ent: 'entrega', id: e, acao: 'baixar' }); assert.equal((await adm('obter', { ent: 'entrega', id: e })).reg.situacao, 'ENTREGUE');
  const nf = (await adm('acao', { ent: 'venda', id: v, acao: 'nfe' })).abrir[1]; await adm('acao', { ent: 'nfe', id: nf, acao: 'enviar' }); const n1 = (await adm('obter', { ent: 'nfe', id: nf })).reg; assert.equal(n1.numero, 379); assert.match(n1.chave, /SEM VALOR/); assert.equal(n1.total_nota, 40);
  await assert.rejects(adm('acao', { ent: 'venda', id: v, acao: 'reabrir' }), /nota fiscal/); await adm('acao', { ent: 'nfe', id: nf, acao: 'cancelar', dados: { motivo: 'erro de digitação do pedido' } });
});
test('entrada com ST, custo, preço, contas a pagar e estorno', async () => {
  assert.equal(calcST({ valor: 100, icms: 12, mva: 20, aliquota: 19 }), 10.8); assert.deepEqual(precificar({ custo: 66.25, simples: 10.75, despesa: 18, lucro: 5, desconto: 5 }), { liquido: 100, bruto: 105.26 });
  await adm('gravar', { ent: 'mva', reg: { ncm: '34.05', mva: 20, tem_st: true } });
  const a = await est(P[5]); const e = await adm('gravar', { ent: 'entrada', reg: { fornecedor_id: forn, docto: '777', emissao: hoje, entrada: hoje, frete_nf: 20, gera_pagar: true, parcelas: '30/60' }, subs: { itens: [{ produto_id: P[5], ncm: '34053000', qtde: 10, valor: 100, icms: 12 }] } });
  const r = await adm('obter', { ent: 'entrada', id: e.id }); assert.equal(r.subs.itens[0].mva, 20); assert.equal(r.subs.itens[0].frete, 2); assert.equal(r.reg.total_nota, 1020); assert.equal(r.subs.itens[0].st, r2(102 * 1.2 * 0.19 - 12));
  await adm('acao', { ent: 'entrada', id: e.id, acao: 'baixar' }); assert.equal(await est(P[5]), a + 10); const p = (await adm('obter', { ent: 'produto', id: P[5] })).reg; assert.equal(p.custo_base, r.subs.itens[0].custo); assert.equal(p.preco, r.subs.itens[0].preco);
  assert.equal((await adm('listar', { ent: 'pagar', filtros: { entrada_id: e.id } })).total, 2); assert.equal((await vend('obter', { ent: 'produto', id: P[5] })).reg.custo_base, undefined);
  await assert.rejects(vend('gravar', { ent: 'venda', reg: { data: hoje, vendedor_id: vendedor, forma_id: 1 }, subs: { itens: [{ produto_id: P[5], qtde: 1, valor: 1 }] } }), /lucro/);
  await adm('acao', { ent: 'entrada', id: e.id, acao: 'estornar' }); assert.equal(await est(P[5]), a);
});
const r2 = (v) => Math.round(v * 100 + 1e-7) / 100;
test('XML, vínculo de produto e conferência', async () => {
  const x = { chave: '1'.repeat(44), numero: '55', serie: '1', emissao: hoje, fornecedor: { doc: '11.111.111/0001-11', razao: 'XML LTDA' }, dias: [28], itens: [{ codigo: 'A1', barras: '7891234567895', descricao: 'Cera nova', ncm: '34053000', und: 'UN', qtde: 4, valor: 10, ipi: 2, icms: 4 }] };
  const e = await adm('xml_entrada', { nota: x }); await assert.rejects(adm('xml_entrada', { nota: x }), /já foi importada/); await assert.rejects(adm('acao', { ent: 'entrada', id: e.id, acao: 'baixar' }), /sem produto/);
  const it = (await adm('obter', { ent: 'entrada', id: e.id })).subs.itens[0]; assert.equal(it.ipi, 0.5); await adm('item_novo_produto', { item: it.id }); await adm('sep_conf_bipar', { id: e.id, codigo: '7891234567895' }); assert.equal((await adm('sep_conf_concluir', { id: e.id })).dif, 1); assert.equal((await adm('acareacao', { id: e.id })).linhas[0].dif, -3);
  await adm('acao', { ent: 'entrada', id: e.id, acao: 'baixar' }); assert.equal((await adm('produtos', { termo: '7891234567895' })).linhas[0].estoque, 4);
});
test('estoquista dá entrada na nota sozinho; o que estiver estranho fica para o administrador', async () => {
  const esq = await entrar('ESTOQUISTA'); const pr = (await adm('obter', { ent: 'produto', id: P[8] })).reg; const custo = r2(pr.preco * 0.55); const a = await est(P[8]);
  const x = { chave: '8'.repeat(44), numero: '801', serie: '1', emissao: hoje, destino: '65446458000114', fornecedor: { doc: '88.888.888/0001-88', razao: 'CAIXA LTDA' }, valor_st: r2(custo * 24 * 0.08), total: r2(custo * 24 * 1.08), dias: [30, 60], itens: [{ codigo: 'CX1', barras: '', descricao: `${pr.descricao} CX`, ncm: '34025000', und: 'CX', fator: 12, qtde: 2, valor: r2(custo * 12) }] };
  await assert.rejects(esq('xml_entrada', { nota: { ...x, destino: '11222333000144' } }), /CNPJ da loja/); await assert.rejects(vend('xml_entrada', { nota: x }), /permissão/); await assert.rejects(vend('nota_lista'), /permissão/);
  const e = await esq('xml_entrada', { nota: x }); let d = await esq('nota_abrir', { id: e.id }); let i = d.itens[0];
  assert.equal(i.produto_id, null); assert.ok(i.parecidos.some((p) => p.id === P[8])); for (const k of ['custo', 'valor', 'qtde', 'st']) assert.equal(i[k], undefined);
  await assert.rejects(esq('nota_concluir', { id: e.id }), /qual é o produto/); d = await esq('nota_item', { id: e.id, item: i.id, produto_id: P[8] }); await assert.rejects(esq('nota_concluir', { id: e.id }), /Falta contar/);
  // trocar a embalagem e voltar não perde os valores da nota
  await esq('nota_item', { id: e.id, item: i.id, fator: 7 }); await esq('nota_item', { id: e.id, item: i.id, fator: 12 }); let r = await adm('obter', { ent: 'entrada', id: e.id }); assert.equal(r.subs.itens[0].qtde, 24); assert.equal(r.subs.itens[0].valor, custo);
  await esq('nota_item', { id: e.id, item: i.id, conferido: 20 }); let f = await esq('nota_concluir', { id: e.id }); assert.equal(f.pronto, false); assert.doesNotMatch(JSON.stringify(f), /24/); assert.equal(await est(P[8]), a);
  r = await adm('obter', { ent: 'entrada', id: e.id }); assert.match(r.reg.pendencia, /nota 24, contou 20/); assert.equal(r.reg.situacao, 'EM ABERTO');
  await esq('nota_item', { id: e.id, item: i.id, conferido: 24 }); f = await esq('nota_concluir', { id: e.id, frete_pago: 10 }); assert.equal(f.pronto, true, JSON.stringify(f)); assert.equal(await est(P[8]), a + 24); assert.equal(f.guardar[0].preco, await pre(P[8]));
  r = await adm('obter', { ent: 'entrada', id: e.id }); assert.equal(r.reg.situacao, 'BAIXADO'); assert.equal(r.reg.pendencia, null); assert.equal(r.reg.frete_pago, 10);
  const pg = (await adm('listar', { ent: 'pagar', filtros: { entrada_id: e.id } })).linhas; assert.equal(pg.length, 2); assert.equal(r2(pg.reduce((s, p) => s + Number(p.valor), 0)), x.total); // o valor do boleto é o da nota
  // segunda nota do mesmo fornecedor: já vem ligada e com a caixa certa. Sem ST na nota e NCM fora da tabela: administrador
  const e2 = await esq('xml_entrada', { nota: { ...x, chave: '9'.repeat(44), valor_st: 0, itens: [{ ...x.itens[0], fator: 1, ncm: '99999999', valor: r2(custo * 36) }] } }); d = await esq('nota_abrir', { id: e2.id }); i = d.itens[0]; assert.equal(i.produto_id, P[8]); assert.equal(i.fator, 12);
  f = await esq('nota_bipar', { id: e2.id, codigo: '0000000' }); assert.ok(f.errado); f = await esq('nota_bipar', { id: e2.id, codigo: String(P[8]) }); assert.equal(f.itens[0].conferido, 1); await esq('nota_item', { id: e2.id, item: i.id, conferido: 24 });
  f = await esq('nota_concluir', { id: e2.id }); assert.equal(f.pronto, false); r = await adm('obter', { ent: 'entrada', id: e2.id }); assert.match(r.reg.pendencia, /99999999/); assert.match(r.reg.pendencia, /PREÇO MUDOU/); assert.equal(await est(P[8]), a + 24);
  // produto novo
  const e3 = await esq('xml_entrada', { nota: { ...x, chave: '7'.repeat(44), itens: [{ codigo: 'NV', descricao: 'ZZTOP INEDITO QWERTY', ncm: '34025000', und: 'UN', qtde: 3, valor: 10 }] } }); i = (await esq('nota_abrir', { id: e3.id })).itens[0]; assert.equal(i.parecidos.length, 0); d = await esq('nota_item', { id: e3.id, item: i.id, novo: true }); const nv = d.itens[0].produto_id;
  await esq('nota_item', { id: e3.id, item: i.id, conferido: 3 }); assert.equal((await esq('nota_concluir', { id: e3.id })).pronto, true); assert.equal(await est(nv), 3); assert.ok(await pre(nv) > 10); assert.equal((await adm('obter', { ent: 'produto', id: nv })).reg.revisar_fiscal, true);
});
test('transferência entre lojas em duas etapas', async () => {
  const a = await est(P[6]); const t = await adm('gravar', { ent: 'transferencia', reg: { data: hoje, destino_id: 2 }, subs: { itens: [{ produto_id: P[6], qtde: 5 }] } }); await adm('acao', { ent: 'transferencia', id: t.id, acao: 'enviar' }); assert.equal(await est(P[6]), a - 5); assert.equal(await est(P[6], tuc), 0);
  await assert.rejects(adm('acao', { ent: 'transferencia', id: t.id, acao: 'receber' }), /destino/); const i = (await tuc('obter', { ent: 'transferencia', id: t.id })).subs.itens[0]; await tuc('acao', { ent: 'transferencia', id: t.id, acao: 'receber', dados: { recebida: { [i.id]: 4 } } }); assert.equal(await est(P[6], tuc), 4);
});
test('acerto, balanço, reserva, consignação e contagem', async () => {
  const p = P[7]; const a = await est(p); const c = await adm('gravar', { ent: 'acerto', reg: { data: hoje, operacao: 'SAIDA', produto_id: p, qtde: 1, motivo: 'quebra' } }); await adm('acao', { ent: 'acerto', id: c.id, acao: 'baixar' }); assert.equal(await est(p), a - 1);
  const b = await adm('gravar', { ent: 'balanco', reg: { data: hoje, motivo: 'geral' }, subs: { itens: [{ produto_id: p, qtde: a }] } }); await adm('acao', { ent: 'balanco', id: b.id, acao: 'baixar' }); assert.equal(await est(p), a);
  await adm('gravar', { ent: 'reserva', reg: { data: hoje, produto_id: p, qtde: 2, tipo: 'RESERVA' } }); assert.equal((await adm('produtos', { id: p })).linhas[0].reserva, 2);
  const k = await adm('gravar', { ent: 'consignacao', reg: { data: hoje, cliente_id: cli }, subs: { itens: [{ produto_id: p, qtde: 4, valor: 10 }] } }); await adm('acao', { ent: 'consignacao', id: k.id, acao: 'consignar' }); assert.equal(await est(p), a - 4); const i = (await adm('obter', { ent: 'consignacao', id: k.id })).subs.itens[0]; const s = await adm('acao', { ent: 'consignacao', id: k.id, acao: 'acertar', dados: { devolvida: { [i.id]: 1 } } }); assert.equal((await adm('obter', { ent: 'venda', id: s.abrir[1] })).reg.total_liquido, 30); await adm('acao', { ent: 'venda', id: s.abrir[1], acao: 'baixar', dados: { pagamentos: [{ forma_id: 1, valor: 30 }] } }); assert.equal(await est(p), a - 3);
  await adm('sep_contar', { produto_id: p, contado: 1 }); assert.equal(await est(p), 1); await assert.rejects(novaVenda(adm, [{ produto_id: p, qtde: 5, valor: 10 }]).then((v) => adm('acao', { ent: 'venda', id: v.id, acao: 'baixar', dados: {} })), /insuficiente/); assert.equal(await est(p), 1);
});
test('o que comprar: prazo, motivo, transferência, parado e pedido por marca', async () => {
  // produtos novos, para as contas serem exatas: 90 vendidos em 90 dias = 1 por dia
  const mk = async (descricao, qt, vend90, o = {}) => { const p = await adm('gravar', { ent: 'produto', reg: { descricao, preco: 20, custo_base: 10, und: 'UN', repor: true, situacao: 'ATIVO', cst: '102', cfop: '5102', ncm: '34025000', ...o } }); await db.q('insert into estoque(produto_id,loja_id,qtde) values($1,1,$2) on conflict(produto_id,loja_id) do update set qtde=excluded.qtde', [p.id, qt]);
    if (vend90) for (const d of [89, 45, 5]) { const v = (await db.q("insert into venda(data,situacao,loja_id) values($1::date-$2::int,'BAIXADO',1) returning id", [hoje, d]))[0].id; await db.q('insert into venda_item(pai_id,produto_id,qtde,valor,total) values($1,$2,$3,20,$4)', [v, p.id, vend90 / 3, (vend90 / 3) * 20]); } return p.id; };
  const mv = r2((await db.q("select id from marca where descricao='VONIXX'", []))[0].id); const a = await mk('COMPRA ACABOU', 0, 90, { marca_id: mv }); const b = await mk('COMPRA TEM MUITO', 500, 90); const c = await mk('COMPRA PARADA', 5, 0); const d = await mk('COMPRA TUCUMA', 0, 90); await db.q('insert into estoque(produto_id,loja_id,qtde) values($1,2,200)', [d]); const e = await mk('COMPRA CAIXA', 10, 90);
  const f = (await adm('gravar', { ent: 'fornecedor', reg: { razao: 'FORN CAIXA', situacao: 'ATIVO' } })).id; await db.q("insert into produto_fornecedor(fornecedor_id,codigo,produto_id,fator) values($1,'CXC',$2,12)", [f, e]);
  const de = async (dias) => { const r = await adm('reposicao', { dias }); return (id) => r.linhas.find((x) => x.cod === id); }; let g = await de(30);
  assert.equal(g(a).sug, 'COMPRAR'); assert.ok(Math.abs(g(a).comprar - 31) <= 1); assert.match(g(a).motivo, /acabou/i); assert.deepEqual([g(a).v30, g(a).v60, g(a).vendido].map(Number), [30, 60, 90]); assert.equal(g(a).margem, 50);
  assert.equal(g(b).sug, 'ESPERAR'); assert.equal(g(c).sug, 'PARADO'); assert.equal(g(d).sug, 'TRANSFERIR'); assert.match(g(d).motivo, /TUCUMA/); assert.equal(g(e).sug, 'COMPRAR'); assert.equal(g(e).comprar, 24); // faltam 21: duas caixas de 12
  g = await de(90); assert.ok(Math.abs(g(a).comprar - 91) <= 2);
  const m = (await adm('reposicao', { dias: 30 })).marcas; assert.deepEqual(m.filter((x) => x.junto === 'VONIXX').map((x) => x.descricao), ['RAZUX', 'VINTEX', 'VONIXX', 'ZACS']); assert.equal(m.filter((x) => x.junto === 'SGT').length, 2);
  await assert.rejects(adm('reposicao_pedido', { dias: 30, itens: [] }), /Marque/); await assert.rejects(vend('reposicao_pedido', { dias: 30, itens: [{ produto_id: a, qtde: 5 }] }), /permissão/);
  const p = await adm('reposicao_pedido', { dias: 30, itens: [{ produto_id: a, qtde: 40 }] }); const k = await adm('obter', { ent: 'cotacao', id: p.id }); assert.equal(k.subs.itens[0].qtde, 40); assert.equal(k.reg.total, 400); assert.match(k.reg.descricao, /VONIXX/);
  g = await de(30); assert.equal(g(a).sug, 'PEDIDO'); assert.match(g(a).motivo, new RegExp(String(p.id))); // não compra duas vezes
});
test('compras, preço, config, permissões e importação', async () => {
  const r = await adm('reposicao', { dias: 60 }); assert.ok(r.linhas.length); assert.ok(r.marcas.length);
  const m = (await adm('ref', { ent: 'marca', termo: 'vonixx' })).linhas[0].id; assert.ok((await adm('ajustar', { marca: m, pct: 10 })).linhas.length > 100); await adm('ajustar', { marca: m, pct: 10, aplicar: true });
  await adm('config_gravar', { valores: { multa: 2, invalida: 1 } }); assert.equal((await adm('eu')).config.multa, 2); await assert.rejects(vend('config_gravar', { valores: { multa: 0 } }), /permissão/); await assert.rejects(vend('relatorio', { id: 'vendas_dia' }), /permissão/); await assert.rejects(vend('listar', { ent: 'caixa' }), /permissão/);
  const i = await adm('importar', { ent: 'produto', linhas: [{ id: '9001', descricao: 'Produto novo', preco: 12.5, marca_id: 'Marca nova', estoque: 7 }, { id: String(P[8]), descricao: 'x', preco: 33 }] }); assert.match(i.msg, /1 incluído\(s\) e 1/); assert.equal(await est(9001), 7);
  await assert.rejects(adm('importar', { ent: 'cliente', linhas: [{ razao: 'ok' }, { fantasia: 'sem nome' }] }), /Nada foi gravado/); assert.equal((await adm('listar', { ent: 'cliente', busca: 'ok' })).total, 0);
  await assert.rejects(adm('apagar', { ent: 'cliente', id: cli }), /Já foi usado/); const g = await adm('gravar', { ent: 'grupo', reg: { descricao: 'temp' } }); await adm('apagar', { ent: 'grupo', id: g.id });
  for (const x of ['stock', 'registro', 'devedores', 'sep_contar_lista', 'sep_conf_lista', 'kits']) await adm(x, {}); await adm('resumo', { ent: 'receber' }); await adm('historico_cliente', { id: cli }); await adm('historico_produto', { id: P[0] });
});
test('login com senha e limpeza dos exemplos', async () => {
  await assert.rejects(chamar('login', { login: 'admin', senha: 'errada' }), /errados/); assert.ok((await chamar('login', { login: 'ADMIN', senha: 'teste1234' })).token); await assert.rejects(chamar('listar', { ent: 'venda' }, { token: 'x' }), /Entre de novo/);
  await adm('exemplos_limpar'); assert.equal((await adm('listar', { ent: 'venda', busca: 'cliente exemplo' })).total, 0); assert.equal((await adm('painel', {})).exemplo, false); await adm('exemplos_gerar'); assert.ok((await adm('painel', {})).exemplo);
});

test('perfis do Noturno, desconto até 10% e locar produto', async () => {
  const nomes = (await db.q('select descricao from perfil order by id', [])).map((r) => r.descricao);
  assert.deepEqual(nomes, ['ADMINISTRADOR', 'ESTOQUISTA', 'VENDEDOR', 'AUXILIAR ADMINISTRATIVO', 'OPERADOR DE CAIXA', 'GERENTE DE RH']);
  const pr = await pre(P[5]); const it = [{ produto_id: P[5], qtde: 10, valor: pr }]; const tot = pr * 10;
  await assert.rejects(novaVenda(vend, it, { desconto_pct: 10.5 }), /senha do supervisor/);
  const ok = await novaVenda(vend, it, { desconto_pct: 10 }); assert.ok(ok.id);
  const a = await novaVenda(adm, it, { desconto_pct: 20 }); assert.ok(a.id);
  assert.equal(+(await adm('obter', { ent: 'venda', id: ok.id })).reg.desconto, +(tot * 0.1).toFixed(2)); await assert.rejects(novaVenda(adm, it, { desconto_pct: 101 }), /100%/); await assert.rejects(novaVenda(vend, it, { desconto_pct: -1 }), /negativos/);
  // o valor em R$ não é aceito: só a %
  assert.equal(+(await adm('obter', { ent: 'venda', id: (await novaVenda(vend, it, { desconto: tot })).id })).reg.desconto, 0);
  // acima do limite: senha do supervisor na tela do vendedor
  const com = (supervisor) => vend('gravar', { ent: 'venda', reg: { data: hoje, vendedor_id: vendedor, forma_id: 1, desconto_pct: 25 }, subs: { itens: it }, supervisor });
  await assert.rejects(com(undefined), (e) => e.status === 428); await assert.rejects(com({ login: 'admin', senha: 'errada' }), (e) => e.status === 403 && /errados/.test(e.message));
  await assert.rejects(com({ login: 'vendedor', senha: 'teste1234' }), /não pode liberar/);
  const s25 = await com({ login: 'ADMIN', senha: 'teste1234' }); assert.equal(+(await adm('obter', { ent: 'venda', id: s25.id })).reg.desconto, +(tot * 0.25).toFixed(2));
  const l25 = (await db.q('select * from liberacao where venda_id=$1', [s25.id]))[0]; assert.deepEqual([l25.situacao, +l25.pct, /SENHA/.test(l25.liberado_por)], ['LIBERADA', 25, true]);
  assert.ok((await vend('gravar', { ent: 'venda', reg: { id: s25.id, desconto_pct: 20 } })).id);
  const r = await adm('sep_locar', { codigo: String(P[6]), locacao: '20-01-a-01' }); assert.match(r.msg, /20-01-A-01/);
  assert.equal((await adm('produtos', { id: P[6] })).linhas[0].locacao, '20-01-A-01');
});

test('respostas do Wender: cancelar, liberação por código, revenda e entregador', async () => {
  const pr = await pre(P[7]); const it = [{ produto_id: P[7], qtde: 10, valor: pr }]; const tot = pr * 10;
  const v = await novaVenda(vend, it);
  await assert.rejects(vend('acao', { ent: 'venda', id: v.id, acao: 'cancelar', dados: { motivo: 'x' } }), /permissão/);
  await cx('acao', { ent: 'venda', id: v.id, acao: 'cancelar', dados: { motivo: 'teste' } });
  const w = await novaVenda(vend, it);
  await adm('config_gravar', { valores: { whatsapp_dono: '' } });
  await assert.rejects(vend('acao', { ent: 'venda', id: w.id, acao: 'pedir_lib', dados: { pct: 10 } }), /WhatsApp do dono/);
  await adm('config_gravar', { valores: { whatsapp_dono: '94 99999-0000' } });
  const p = await vend('acao', { ent: 'venda', id: w.id, acao: 'pedir_lib', dados: { pct: 12, motivo: 'cliente antigo' } });
  assert.match(p.whats.texto, /Pedido de desconto/); assert.equal(p.whats.cel, '94999990000');
  const { segredo } = await adm('segredo_liberacao', {}); assert.ok(segredo.length >= 40);
  await assert.rejects(vend('segredo_liberacao', {}), /administrador/);
  const lib = (await adm('listar', { ent: 'liberacao' })).linhas[0]; assert.equal(lib.situacao, 'PENDENTE');
  await assert.rejects(vend('acao', { ent: 'venda', id: w.id, acao: 'codigo_lib', dados: { codigo: '000000' === await codigoLiberacao(segredo, lib.id, 12) ? '111111' : '000000' } }), /errado/);
  await vend('acao', { ent: 'venda', id: w.id, acao: 'codigo_lib', dados: { codigo: await codigoLiberacao(segredo, lib.id, 12) } });
  await assert.rejects(vend('gravar', { ent: 'venda', reg: { id: w.id, desconto_pct: 14 } }), /senha do supervisor/);
  await vend('gravar', { ent: 'venda', reg: { id: w.id, desconto_pct: 12 } });
  await assert.rejects(vend('acao', { ent: 'liberacao', id: lib.id, acao: 'recusar' }), /permissão/);
  await adm('config_gravar', { valores: { desconto_revenda: 15 } });
  const rev = (await adm('gravar', { ent: 'cliente', reg: { razao: 'Lava jato revenda', tipo: 'JURIDICA', revenda: true, situacao: 'ATIVO' } })).id;
  assert.ok((await novaVenda(vend, it, { cliente_id: rev, desconto_pct: 14 })).id);
  await assert.rejects(novaVenda(vend, it, { cliente_id: cli, desconto_pct: 14 }), /senha do supervisor/);
  const f = (await adm('gravar', { ent: 'funcionario', reg: { nome: 'Estoquista entregador', entregador: true, situacao: 'ATIVO' } })).id;
  const e = await adm('acao', { ent: 'venda', id: w.id, acao: 'entrega' });
  const ide = (await adm('obter', { ent: 'entrega', id: e.abrir[1] })).reg.entregador_id; assert.ok(f && ide); assert.equal((await adm('obter', { ent: 'funcionario', id: ide })).reg.entregador, true);
  const perm = Object.fromEntries((await db.q('select descricao, permissoes from perfil', [])).map((r) => [r.descricao, r.permissoes]));
  assert.ok(!perm.VENDEDOR.cancelar_venda && perm['OPERADOR DE CAIXA'].cancelar_venda.includes('x'));
  assert.ok(perm.ESTOQUISTA.acerto.includes('x') && perm['AUXILIAR ADMINISTRATIVO'].receber.includes('x') && !perm['OPERADOR DE CAIXA'].receber.includes('x'));
});
