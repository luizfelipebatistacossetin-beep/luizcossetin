// Segurança: correções da revisão de 30/12/2026
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync, utimesSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { abrirBanco } from '../banco.js';
import { criarApi } from '../public/core/api.js';
import { instalar } from '../public/core/instalar.js';
import { fazerBackup, lerBackup, estadoBackup, devido } from '../backup.js';

const db = await abrirBanco('', ''); await instalar(db, { senha: 'teste1234' }); const chamar = criarApi(db, {}); const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Belem' });
const entrar = async (login) => { const { token } = await chamar('login', { login, senha: 'teste1234' }); const f = (r, d) => chamar(r, d, { token }); f.token = token; return f; };
const adm = await entrar('admin'); const perfis = Object.fromEntries((await db.q('select id,descricao from perfil', [])).map((x) => [x.descricao, x.id]));
for (const [login, p] of [['vendedor', 'VENDEDOR'], ['estoque', 'ESTOQUISTA'], ['caixa', 'OPERADOR DE CAIXA'], ['financeiro', 'AUXILIAR ADMINISTRATIVO'], ['rh', 'GERENTE DE RH']]) await adm('gravar', { ent: 'usuario', reg: { login, nome: login, perfil_id: perfis[p], loja_id: 1, ativo: true, nova_senha: 'teste1234' } });
const vend = await entrar('vendedor'); const est = await entrar('estoque'); const rh = await entrar('rh'); const VD = (await adm('gravar', { ent: 'funcionario', reg: { nome: 'VENDAS', vendedor: true } })).id;
const produto = async (nome, custo = 60) => (await adm('gravar', { ent: 'produto', reg: { descricao: nome, preco: 100, custo_base: custo, ncm: '34053000', ctrl: true } })).id; const P = await produto('CERA'); const P2 = await produto('PANO', 90);
const cli = (await adm('gravar', { ent: 'cliente', reg: { razao: 'CLIENTE A', tipo: 'FISICA' } })).id; const falha = (st) => (e) => e.status === st;

test('senha errada: bloqueia mesmo com muitas ao mesmo tempo, por aparelho', async () => {
  const tenta = (ip, login = 'admin', senha = 'errada') => chamar('login', { login, senha }, { ip }).then(() => 200, (e) => e.status);
  const r = await Promise.all(Array.from({ length: 30 }, () => tenta('10.0.0.1'))); assert.equal(r.filter((x) => x === 401).length, 8); assert.equal(r.filter((x) => x === 429).length, 22);
  assert.equal(await tenta('10.0.0.1', 'admin', 'teste1234'), 429); assert.equal(await tenta('10.0.0.2', 'admin', 'teste1234'), 200); // quem erra não tranca o colega em outro PC
  const v = await Promise.all(Array.from({ length: 60 }, (_, i) => tenta('10.0.0.3', 'nome' + i))); assert.equal(v.filter((x) => x === 401).length, 30);
  for (let i = 0; i < 40; i += 1) assert.equal(await tenta('10.0.0.4', 'caixa', 'teste1234'), 200);
});
test('senha com 8 ou mais; trocar derruba os outros aparelhos', async () => {
  await assert.rejects(adm('gravar', { ent: 'usuario', reg: { login: 'curto', nome: 'x', perfil_id: perfis.VENDEDOR, loja_id: 1, nova_senha: '1234567' } }), /8 letras/); const a = await entrar('financeiro'); const b = await entrar('financeiro');
  await assert.rejects(a('trocar_senha', { atual: 'teste1234', nova: '1234' }), /8 letras/); await a('trocar_senha', { atual: 'teste1234', nova: 'outra12345' }); await a('eu', {}); await assert.rejects(b('eu', {}), falha(401));
  const c = await Promise.all(Array.from({ length: 20 }, () => a('trocar_senha', { atual: 'errada', nova: 'xxxxxxxxxx' }).catch((e) => e.status || 'x'))); assert.equal(c.filter((x) => x === 429).length, 12);
});
test('total da venda não baixa por frete negativo nem trocando o produto de uma linha', async () => {
  const g = (reg, itens) => vend('gravar', { ent: 'venda', reg: { data: hoje, forma_id: 1, vendedor_id: VD, ...reg }, subs: { itens } });
  for (const k of ['frete', 'outros', 'seguro']) await assert.rejects(g({ [k]: -40 }, [{ produto_id: P, qtde: 1, valor: 100 }]), /negativos/); await g({ frete: 10 }, [{ produto_id: P, qtde: 1, valor: 100 }]);
  await adm('config_gravar', { valores: { bloquear_lucro_min: true } }); const v = await g({}, [{ produto_id: P, qtde: 1, valor: 65 }]); const it = (await vend('obter', { ent: 'venda', id: v.id })).subs.itens[0];
  await g({ id: v.id }, [{ ...it }]); await assert.rejects(g({ id: v.id }, [{ ...it, produto_id: P2 }]), /lucro mínimo/);
});
test('contagem e locação só para quem é do estoque; vendedor continua vendo a fila', async () => {
  for (const [r, d] of [['sep_contar', { produto_id: P, contado: 9 }], ['sep_locar', { codigo: String(P), locacao: 'A1' }], ['sep_conf_concluir', { id: 1 }]]) await assert.rejects(vend(r, d), falha(403)); await vend('sep_fila', {});
  await est('sep_contar', { produto_id: P, contado: 9 }); await est('sep_locar', { codigo: String(P), locacao: 'A1' });
});
test('custo não vai para quem não pode ver', async () => {
  await est('sep_contar', { produto_id: P, contado: 5 }); const h = await vend('historico_produto', { id: P }); assert.ok(h.mov.length && h.mov.every((x) => !('custo' in x))); assert.ok((await adm('historico_produto', { id: P })).mov.every((x) => 'custo' in x));
  for (const id of ['estoque_valor', 'contagens']) { const f = { id, f: { de: hoje, ate: hoje } }; const r = await est('relatorio', f); assert.ok(r.linhas.length); assert.ok(r.linhas.every((x) => !('custo' in x) && !('prejuizo' in x)) && !('custo' in r.tot) && !('prejuizo' in r.tot)); }
  const q = (c) => vend('listar', { ent: 'produto', filtros: { custo_base: c } }).then((r) => r.linhas.length); assert.equal(await q(60), await q(12345));
});
test('listas de escolha e dívida do cliente respeitam a permissão', async () => {
  for (const ent of ['receber', 'pagar', 'fornecedor', 'patrimonio', 'venda']) await assert.rejects(rh('ref', { ent }), falha(403)); await assert.rejects(rh('ref', { ent: 'cliente' }), falha(403)); await assert.rejects(rh('credito', { id: cli }), falha(403)); await assert.rejects(rh('situacao_cliente', { id: cli }), falha(403));
  assert.equal((await vend('ref', { ent: 'cliente' })).linhas.length, 1); await vend('ref', { ent: 'forma' }); await vend('situacao_cliente', { id: cli }); await rh('ref', { ent: 'departamento' });
});
test('ninguém vira administrador por ter permissão em Usuário; código de desconto tem limite', async () => {
  await adm('perfil_permissoes', { id: perfis['GERENTE DE RH'], permissoes: { usuario: 'vgx', perfil: 'vgx' } }); const eu = (await db.q("select id from usuario where login='rh'", []))[0].id;
  await assert.rejects(rh('gravar', { ent: 'usuario', reg: { id: eu, perfil_id: perfis.ADMINISTRADOR } }), falha(403)); await assert.rejects(rh('gravar', { ent: 'perfil', reg: { id: perfis['GERENTE DE RH'], admin: true } }), falha(403)); await assert.rejects(rh('apagar', { ent: 'usuario', id: eu }), falha(403));
  const v = await vend('gravar', { ent: 'venda', reg: { data: hoje, forma_id: 1, vendedor_id: VD }, subs: { itens: [{ produto_id: P, qtde: 1, valor: 100 }] } }); const r = [];
  for (let i = 0; i < 9; i += 1) r.push(await vend('acao', { ent: 'venda', id: v.id, acao: 'codigo_lib', dados: { codigo: String(100000 + i) } }).catch((e) => e.status || 400)); assert.equal(r.filter((x) => x === 429).length, 4);
});
test('backup: inteiro, atrasado, com senha na cópia e volta certo', async () => {
  const d = mkdtempSync(join(tmpdir(), 'cp-bk-')); const p = join(d, 'a'); const c = join(d, 'b'); try {
    assert.equal(estadoBackup(p).quando, null); const arq = await fazerBackup(db, p, c, 'senha da loja'); assert.ok(!readdirSync(p).some((x) => x.endsWith('.tmp'))); assert.ok(lerBackup(arq).tabelas.usuario.length);
    const t = join(c, readdirSync(c)[0]); assert.match(t, /\.trancado$/); assert.ok(!readFileSync(t).includes('usuario')); assert.throws(() => lerBackup(t), /senha/); assert.throws(() => lerBackup(t, 'errada'), /errada/); assert.deepEqual(lerBackup(t, 'senha da loja').tabelas.usuario, lerBackup(arq).tabelas.usuario);
    assert.ok(estadoBackup(p).quando >= devido(22)); utimesSync(arq, new Date(Date.now() - 2 * 864e5), new Date(Date.now() - 2 * 864e5)); assert.ok(estadoBackup(p).quando < devido(22));
    const bel = (s) => Date.parse(s + '-03:00'); assert.equal(devido(22, bel('2027-01-07T08:00:00')), bel('2027-01-06T22:00:00')); assert.equal(devido(22, bel('2027-01-07T22:05:00')), bel('2027-01-07T22:00:00')); assert.equal(devido(22, bel('2027-01-07T23:30:00')), bel('2027-01-07T22:00:00'));
    writeFileSync(join(d, 'arquivo'), 'x'); await fazerBackup(db, p, join(d, 'arquivo')); assert.ok(estadoBackup(p).erro);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
