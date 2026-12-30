// Dinheiro, estoque e nota: erros achados na revisão de 30/12/2026
import test from 'node:test';
import assert from 'node:assert/strict';
import { abrirBanco } from '../banco.js';
import { criarApi } from '../public/core/api.js';
import { instalar } from '../public/core/instalar.js';

const db = await abrirBanco('', ''); await instalar(db, { senha: 'teste1234' }); const chamar = criarApi(db, {});
const entrar = async (loja) => { const { token } = await chamar('login', { login: 'admin', senha: 'teste1234' }); return (r, d) => chamar(r, d, { token, loja }); };
const adm = await entrar(); const tuc = await entrar(2); const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Belem' });
const produto = async (nome, qtde = 0, custo = 10) => { const { id } = await adm('gravar', { ent: 'produto', reg: { descricao: nome, preco: 100, custo_base: custo, ncm: '34053000', ctrl: true } }); if (qtde) { const a = await adm('gravar', { ent: 'acerto', reg: { data: hoje, operacao: 'ENTRADA', produto_id: id, qtde, motivo: 'carga' } }); await acao('acerto', a.id, 'baixar'); } return id; };
const acao = (ent, id, a, dados = {}, api = adm) => api('acao', { ent, id, acao: a, dados });
const obter = async (ent, id) => (await adm('obter', { ent, id })).reg;
const cliente = async (razao) => (await adm('gravar', { ent: 'cliente', reg: { razao, tipo: 'JURIDICA', doc: '11.222.333/0001-81', situacao: 'ATIVO' } })).id;
const venda = async (itens, reg = {}, pagamentos) => { const v = await adm('gravar', { ent: 'venda', reg: { data: hoje, forma_id: 1, vendedor_id: VD, ...reg }, subs: { itens } }); const r = await acao('venda', v.id, 'baixar', pagamentos ? { pagamentos } : {}); return { id: v.id, ...r }; };
const caixa = async () => Number((await db.q("select coalesce(sum(case when operacao='SAIDA' then -valor else valor end),0) v from caixa where situacao='ATIVO'", []))[0].v);
const devolver = async (venda_id, itens, destino) => { const d = await adm('gravar', { ent: 'devolucao', reg: { data: hoje, venda_id, motivo: 'defeito', destino }, subs: { itens } }); return { id: d.id, ...(await acao('devolucao', d.id, 'baixar')) }; };
const titulos = async (venda_id) => (await db.q('select * from receber where venda_id=$1 order by id', [venda_id])).map((x) => ({ ...x, valor: +x.valor, haver: +x.haver }));
const VD = (await adm('gravar', { ent: 'funcionario', reg: { nome: 'VENDAS', vendedor: true } })).id;
const P = await produto('CERA', 500); const Q = await produto('PANO', 500); const cli = await cliente('CLIENTE A');

test('devolução volta só o que o cliente pagou, com o desconto', async () => {
  const c0 = await caixa(); const v = await venda([{ produto_id: P, qtde: 2, valor: 100 }], { desconto_pct: 10 }); assert.equal(await caixa(), c0 + 180);
  const it = (await adm('venda_itens', { id: v.id })).itens; assert.equal(Number(it[0].valor), 90); await devolver(v.id, it, 'DINHEIRO DO CAIXA'); assert.equal(await caixa(), c0);
  // o mesmo produto em duas linhas com preços diferentes
  const w = await venda([{ produto_id: P, qtde: 1, valor: 100 }, { produto_id: P, qtde: 1, valor: 60 }]); const li = (await adm('venda_itens', { id: w.id })).itens; await devolver(w.id, [li[1]], 'DINHEIRO DO CAIXA'); assert.equal(await caixa(), c0 + 100); await devolver(w.id, [li[0]], 'DINHEIRO DO CAIXA'); assert.equal(await caixa(), c0);
  // três devoluções de um valor quebrado: não perde nem sobra centavo
  const z = await venda([{ produto_id: P, qtde: 3, valor: 33.33 }], { desconto_pct: 7 }); for (let k = 0; k < 3; k += 1) await devolver(z.id, [{ produto_id: P, qtde: 1, valor: 31 }], 'DINHEIRO DO CAIXA'); assert.ok(Math.abs((await caixa()) - c0) < 0.001);
});
test('venda a prazo não paga: devolver em dinheiro abate a dívida, não tira do caixa', async () => {
  const c0 = await caixa(); const v = await venda([{ produto_id: P, qtde: 2, valor: 100 }], { cliente_id: cli, forma_id: 31 }); const r = await devolver(v.id, [{ produto_id: P, qtde: 1, valor: 100 }], 'DINHEIRO DO CAIXA');
  assert.equal(await caixa(), c0); assert.equal((await titulos(v.id))[0].valor, 100); assert.match(r.msg, /Abatido.*100,00/);
});
test('troco sai do dinheiro, mesmo com o Pix digitado primeiro', async () => {
  const v = await venda([{ produto_id: P, qtde: 1, valor: 120 }], {}, [{ forma_id: 95, valor: 50 }, { forma_id: 1, valor: 100 }]); assert.equal(v.troco, 30);
  const l = await db.q("select forma_id, valor from caixa where origem='VENDA' and doc=$1 order by forma_id", [String(v.id)]); assert.deepEqual(l.map((x) => [x.forma_id, +x.valor]), [[1, 70], [95, 50]]);
});
test('estornar: pagamento parcial, o que veio pago do Noturno e título parcelado', async () => {
  const v = await venda([{ produto_id: P, qtde: 1, valor: 100 }], { cliente_id: cli, forma_id: 31 }); const [t] = await titulos(v.id); const c0 = await caixa();
  await assert.rejects(acao('receber', t.id, 'estornar'), /não tem pagamento/); await acao('receber', t.id, 'baixar', { valor: 40 }); await assert.rejects(adm('gravar', { ent: 'receber', reg: { id: t.id, valor: 30 } }), /já tem 40,00 pago/);
  await acao('receber', t.id, 'estornar'); assert.equal((await obter('receber', t.id)).saldo, 100); assert.equal(await caixa(), c0); await acao('venda', v.id, 'cancelar', { motivo: 'teste' });
  const [x] = await db.q("insert into receber(loja_id,cliente_id,docto,emissao,vencimento,valor,haver,situacao,origem,tipo_doc) values(1,$1,'N-1',$2,$2,100,40,'EM ABERTO','NOTURNO','DUPLICATA') returning id", [cli, hoje]);
  await assert.rejects(acao('receber', x.id, 'estornar'), /veio do Noturno/); await acao('receber', x.id, 'baixar', { juros: 5 }); assert.equal((await obter('receber', x.id)).situacao, 'BAIXADO'); await acao('receber', x.id, 'estornar'); assert.equal((await obter('receber', x.id)).saldo, 60);
  const w = await venda([{ produto_id: P, qtde: 1, valor: 100 }], { cliente_id: cli, forma_id: 31 }); const [y] = await titulos(w.id); await acao('receber', y.id, 'baixar', { valor: 40 }); await acao('receber', y.id, 'parcelar', { parcelas: '10/20' }); await acao('receber', y.id, 'estornar');
  assert.equal((await titulos(w.id)).filter((k) => k.situacao === 'EM ABERTO').reduce((s, k) => s + k.valor - k.haver, 0), 100);
});
test('uma venda, uma nota: a outra só depois de cancelar ou estornar', async () => {
  const v = await venda([{ produto_id: P, qtde: 1, valor: 100 }], { cliente_id: cli }); const a = (await acao('venda', v.id, 'nfce')).abrir[1]; const b = (await acao('venda', v.id, 'nfe')).abrir[1]; assert.equal((await obter('nfce', a)).situacao, 'CANCELADO');
  await acao('nfe', b, 'enviar'); await assert.rejects(acao('venda', v.id, 'nfce'), /já tem a NF-e/);
  await db.q("update nota set chave='CHAVE-1' where id=$1", [b]); const e = (await acao('nfe', b, 'estornar')).abrir[1]; await acao('nfe', e, 'enviar'); const c = (await acao('venda', v.id, 'nfe')).abrir[1]; assert.notEqual(c, b); assert.equal((await obter('nfe', c)).situacao, 'EM ABERTO');
});
test('boleto que já foi para o banco: avisa em toda mudança', async () => {
  await adm('config_gravar', { valores: { boleto_codigo_empresa: '1', boleto_agencia: '1', boleto_conta: '1', prox_nosso_numero: 700, prox_remessa: 1 } });
  const v = await venda([{ produto_id: P, qtde: 1, valor: 100 }], { cliente_id: cli, forma_id: 32 }); await adm('remessa', { ids: (await titulos(v.id)).map((x) => x.id) }); const [t, u] = await titulos(v.id);
  const g = async (reg) => (await adm('gravar', { ent: 'receber', reg: { ...(await obter('receber', t.id)), ...reg } })).alerta; assert.equal(await g({ obs: 'x' }), undefined); assert.match(await g({ valor: 45 }), /banco continua cobrando o boleto 700/);
  assert.match((await adm('baixa', { ent: 'receber', ids: [t.id], patrimonio_id: 1 })).alerta, /boleto 700/); await acao('receber', t.id, 'estornar'); const br = (await db.q("select id from patrimonio where descricao like '%BRADESCO%' limit 1", []))[0].id; assert.equal((await adm('baixa', { ent: 'receber', ids: [t.id], patrimonio_id: br })).alerta, undefined); await acao('receber', t.id, 'estornar');
  assert.match((await acao('venda', v.id, 'reabrir')).alerta, new RegExp(`${t.nosso_numero}.*${u.nosso_numero}`));
});
test('custo médio volta ao estornar a entrada', async () => {
  const p = await produto('SHAMPOO', 10, 50); const f = (await adm('gravar', { ent: 'fornecedor', reg: { razao: 'FORNECEDOR B' } })).id; const custo = async () => Number((await obter('produto', p)).custo_base); await adm('config_gravar', { valores: { simples: 0, despesa: 0 } });
  const e = await adm('gravar', { ent: 'entrada', reg: { data: hoje, entrada: hoje, emissao: hoje, fornecedor_id: f, docto: '1', gera_pagar: false }, subs: { itens: [{ produto_id: p, qtde: 10, valor: 20 }] } });
  for (let k = 0; k < 3; k += 1) { await acao('entrada', e.id, 'baixar'); assert.equal(await custo(), 35); await acao('entrada', e.id, 'estornar'); assert.equal(await custo(), 50); }
});
test('cheque compensado tem volta e segura o cancelamento da venda', async () => {
  const c0 = await caixa(); const v = await venda([{ produto_id: P, qtde: 1, valor: 100 }], { cliente_id: cli, forma_id: 2 }); const [q] = await db.q('select id from cheque where venda_id=$1', [v.id]); await acao('cheque', q.id, 'compensar', { patrimonio_id: 1 }); assert.equal(await caixa(), c0 + 100);
  await assert.rejects(acao('venda', v.id, 'cancelar', { motivo: 'x' }), /cheque/); await acao('cheque', q.id, 'estornar'); assert.equal(await caixa(), c0); await acao('venda', v.id, 'cancelar', { motivo: 'x' });
});
test('avisa produto reservado para outro cliente; transferência e venda canceladas saem da fila', async () => {
  const p = await produto('ESCOVA', 2); await adm('gravar', { ent: 'reserva', reg: { data: hoje, produto_id: p, qtde: 2, tipo: 'RESERVA', cliente_id: cli } }); const v = await venda([{ produto_id: p, qtde: 1, valor: 100 }]); assert.match(v.alerta, /ESCOVA \(reservado 2, sobrou 1\)/); assert.equal((await venda([{ produto_id: p, qtde: 1, valor: 100 }], { cliente_id: cli })).alerta, undefined);
  const t = await adm('gravar', { ent: 'transferencia', reg: { data: hoje, destino_id: 2 }, subs: { itens: [{ produto_id: Q, qtde: 1 }] } }); await acao('transferencia', t.id, 'enviar'); await acao('transferencia', t.id, 'cancelar'); assert.ok(!(await adm('sep_fila')).linhas.some((x) => x.tipo === 'TRANSFERENCIA'));
  const fu = (await adm('gravar', { ent: 'funcionario', reg: { nome: 'ENTREGADOR', entregador: true } })).id; const w = await venda([{ produto_id: Q, qtde: 1, valor: 10 }]); const e = (await acao('venda', w.id, 'entrega')).abrir[1]; await db.q('update entrega set entregador_id=$1 where id=$2', [fu, e]); await acao('entrega', e, 'sair'); await acao('venda', w.id, 'cancelar', { motivo: 'x' }); assert.equal((await obter('entrega', e)).situacao, 'CANCELADO');
});
test('relatório de produto usa o desconto e o saldo inicial conta uma vez só', async () => {
  const p = await produto('POLIDOR', 10); await venda([{ produto_id: p, qtde: 2, valor: 100 }], { desconto_pct: 10 }); const f = { de: hoje, ate: hoje }; const l = (await adm('relatorio', { id: 'lucro_venda', f })).linhas.find((x) => x.cod === p); assert.equal(Number(l.total), 180); assert.equal(Number(l.lucro), 160);
  await db.q("update patrimonio set inicial=500 where id=2", []); const s = async (api) => Number((await api('relatorio', { id: 'saldo_contas', f: {} })).linhas[1].saldo); assert.equal((await s(adm)) - (await s(tuc)) >= 500, true); assert.equal(await s(tuc), 0);
});
test('relatórios e painel: com e sem descontar as devoluções', async () => {
  const f = { de: hoje, ate: hoje }; const ids = ['vendas_dia', 'vendas_lista', 'vendas_vendedor', 'vendas_marca', 'vendas_grupo', 'mais_vendidos', 'lucro_venda', 'curva_abc', 'clientes_melhores', 'clientes_sumidos'];
  const tot = async (id, dev) => Number((await adm('relatorio', { id, f: { ...f, dias: -1, dev } })).tot.total); const c2 = await cliente('CLIENTE DEV'); const antes = {};
  for (const id of ids) antes[id] = [await tot(id, 'SIM'), await tot(id, 'NAO')]; const p0 = [await adm('painel', { dev: 'SIM' }), await adm('painel', { dev: 'NAO' })];
  const v = await venda([{ produto_id: P, qtde: 2, valor: 100 }], { desconto_pct: 10, cliente_id: c2 }); await devolver(v.id, [{ produto_id: P, qtde: 1, valor: 90 }], 'DINHEIRO DO CAIXA');
  for (const id of ids.slice(0, 9)) { assert.ok(Math.abs((await tot(id, 'SIM')) - antes[id][0] - 90) < 0.011, id + ' com desconto'); assert.ok(Math.abs((await tot(id, 'NAO')) - antes[id][1] - 180) < 0.011, id + ' sem desconto'); }
  const p1 = [await adm('painel', { dev: 'SIM' }), await adm('painel', { dev: 'NAO' })]; const dif = (k, g) => Math.round((g(p1[k]) - g(p0[k])) * 100) / 100;
  for (const g of [(p) => +p.v.hoje, (p) => +p.v.mes, (p) => +p.serie.at(-1).total, (p) => +p.abc.total]) { assert.equal(dif(0, g), 90); assert.equal(dif(1, g), 180); }
  assert.equal((await adm('listar', { ent: 'venda' })).linhas.length > 0, true); assert.ok(!(await adm('relatorio', { id: 'vendas_lista', f: { ...f, dev: 'NAO' } })).cols.some((c) => c.n === 'devolvido'));
});
