// Importação do Noturno, pacote da contadora, Sintegra, boleto Bradesco, Pix e pedidos do site
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { abrirBanco } from '../banco.js';
import { criarApi } from '../public/core/api.js';
import { instalar } from '../public/core/instalar.js';
import { ENT, camposDe } from '../public/core/esquema.js';
import { criarZip, crc32, csv } from '../public/core/zip.js';
import { lerXlsx } from '../public/core/xlsx.js';
import { ligarColunas, entidadeDoArquivo, limparCelula } from '../public/core/noturno.js';
import { pixCopiaECola, crc16 } from '../public/core/pix.js';
import { remessaBradesco, lerRetorno, dvNossoNumero, dvAgencia, codigoBoleto, fatorVencimento } from '../public/core/cnab.js';
import { sintegra } from '../public/core/sintegra.js';
import { textoCreditoSN } from '../public/core/acoes.js';

const db = await abrirBanco('', '');
const produtos = JSON.parse(readFileSync(new URL('../public/dados/produtos.json', import.meta.url), 'utf8'));
await instalar(db, { produtos, senha: 'teste1234', previa: true });
const chamar = criarApi(db, { previa: true });
const { token } = await chamar('login', { perfil: 'ADMINISTRADOR' }); const adm = (r, d) => chamar(r, d, { token });
const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Belem' });
const P = produtos.itens.filter((i) => i[5] >= 20 && i[4] > 10).map((i) => i[0]);

// Planilha .xlsx mínima (sem compressão), como o Noturno exporta: textos compartilhados e uma aba
function xlsx(linhas) {
  const ss = []; const idx = (s) => { const k = ss.indexOf(s); if (k >= 0) return k; ss.push(s); return ss.length - 1; };
  const col = (i) => String.fromCharCode(65 + i);
  const rows = linhas.map((l, r) => `<row r="${r + 1}">${l.map((v, c) => (typeof v === 'number' ? `<c r="${col(c)}${r + 1}"><v>${v}</v></c>` : `<c r="${col(c)}${r + 1}" t="s"><v>${idx(v)}</v></c>`)).join('')}</row>`).join('');
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return criarZip([
    { nome: '[Content_Types].xml', dados: '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>' },
    { nome: 'xl/sharedStrings.xml', dados: `<sst>${ss.map((s) => `<si><t>${esc(s)}</t></si>`).join('')}</sst>` },
    { nome: 'xl/worksheets/sheet1.xml', dados: `<worksheet><sheetData>${rows}</sheetData></worksheet>` },
  ]);
}

test('zip abre e CRC confere', async () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')).toString(16), 'cbf43926');
  const l = await lerXlsx(xlsx([['A', 'B'], ['x', 2]])); assert.deepEqual(l, [['A', 'B'], ['x', 2]]);
  assert.match(csv([{ n: 'a', l: 'Valor', t: 'dinheiro' }], [{ a: 1.5 }]), /Valor\r\n1,50/);
});

test('importa clientes e produtos das planilhas do Noturno', async () => {
  assert.equal(entidadeDoArquivo('clientes.xlsx'), 'cliente'); assert.equal(entidadeDoArquivo('produtos-inventario-custo-estoque-ativos.xlsx'), 'produto');
  const cl = (await lerXlsx(xlsx([['ID_CLIENTE', 'RAZAO', 'APELIDO', 'CNPJ_CPF', 'CIDADE', 'CELULAR', 'LIMITE'], [9001, 'AUTO PECAS_x000D_ TESTE LTDA', 'AUTO TESTE', '11.222.333/0001-81', 'XINGUARA', '94999990000', 800]]))).map((x) => x.map(limparCelula));
  const cs = [{ n: 'id', l: 'Código' }, ...camposDe(ENT.cliente)];
  const cab = ligarColunas('cliente', cl[0], cs); assert.deepEqual(cab, ['id', 'razao', 'fantasia', 'doc', 'cidade', 'celular', 'limite']);
  const linhas = cl.slice(1).map((x) => Object.fromEntries(cab.map((k, i) => [k, x[i]])));
  const r = await adm('importar', { ent: 'cliente', linhas }); assert.match(r.msg, /1 incluído/);
  const c = (await adm('obter', { ent: 'cliente', id: 9001 })).reg; assert.equal(c.razao, 'AUTO PECAS TESTE LTDA'); assert.equal(c.tipo, 'JURIDICA'); assert.equal(c.limite, 800);
  // Produto: CST/CFOP do Noturno não vêm; fica marcado para a contadora revisar
  const pr = await lerXlsx(xlsx([['ID_PRODUTO', 'DESCRICAO', 'MARCA', 'ESTOQUE', 'CUSTOBASE', 'CFOP', 'CST', 'NCM'], [P[0], 'PRODUTO DO NOTURNO', 'VONIXX', 33, 12.5, '5405', '500', '34059000']]));
  const pc = ligarColunas('produto', pr[0], [{ n: 'id', l: 'Código' }, ...camposDe(ENT.produto), { n: 'estoque', l: 'Estoque' }]); assert.equal(pc[5], ''); assert.equal(pc[6], '');
  await adm('importar', { ent: 'produto', linhas: [Object.fromEntries(pc.map((k, i) => [k, pr[1][i]]).filter(([k]) => k))] });
  const p = (await adm('obter', { ent: 'produto', id: P[0] })).reg; assert.equal(p.revisar_fiscal, true); assert.equal(p.custo_base, 12.5); assert.equal(p.ncm, '34059000');
  const rv = await adm('relatorio', { id: 'revisao_fiscal', f: {} }); assert.equal(rv.linhas.find((x) => x.cod === P[0]).revisar, 'A REVISAR');
  assert.equal((await adm('produtos', { id: P[0] })).linhas[0].estoque, 33);
});

test('texto do crédito de ICMS do Simples na NF-e para empresa', () => {
  const cfg = { texto_credito_sn: true, credito_sn: 1.25 };
  assert.match(textoCreditoSN(cfg, '11.222.333/0001-81', [{ total: 1000, cst: '102' }, { total: 500, cst: '500' }]), /R\$ 12,50.*1,25%.*ART\. 23/);
  assert.equal(textoCreditoSN(cfg, '123.456.789-09', [{ total: 1000 }]), ''); assert.equal(textoCreditoSN(cfg, '11222333000181', [{ total: 1000 }], '65'), '');
});

test('Pix copia e cola com CRC do Banco Central', () => {
  assert.equal(crc16('123456789'), '29B1');
  const s = pixCopiaECola({ chave: '65446458000114', nome: 'CP Distribuidora', cidade: 'Xinguara', valor: 10.5, txid: 'T1' });
  assert.ok(s.startsWith('000201')); assert.match(s, /0014br\.gov\.bcb\.pix011465446458000114/); assert.match(s, /540510\.50/); assert.equal(s.slice(-4), crc16(s.slice(0, -4)));
  assert.throws(() => pixCopiaECola({ chave: '' }), /chave/);
});

test('boleto Bradesco: nosso número, remessa CNAB 400 e retorno', async () => {
  assert.equal(dvNossoNumero('19', '00000000002'), '8'); // exemplo do manual do Bradesco
  const v = await adm('gravar', { ent: 'cliente', reg: { razao: 'Cliente Boleto', tipo: 'JURIDICA', doc: '11.222.333/0001-81', endereco: 'RUA A', cep: '68555-000', situacao: 'ATIVO' } });
  const t = await adm('gravar', { ent: 'receber', reg: { cliente_id: v.id, emissao: hoje, vencimento: hoje, docto: 'B-1', valor: 150, tipo_doc: 'BOLETO' } });
  await assert.rejects(adm('remessa', { ids: [t.id] }), /Configurações/);
  await adm('config_gravar', { valores: { boleto_codigo_empresa: '1234567', boleto_agencia: '1234', boleto_conta: '7654321', boleto_conta_dv: '0' } });
  await assert.rejects(adm('remessa', { ids: [t.id] }), /próximo nosso número/); // nunca começar do 1: o Noturno já usou
  await adm('config_gravar', { valores: { prox_nosso_numero: 5001, prox_remessa: 200 } });
  await assert.rejects(adm('boletos', { ids: [t.id] }), /não foi para o banco/);
  const t2 = await adm('gravar', { ent: 'receber', reg: { cliente_id: v.id, emissao: hoje, vencimento: hoje, docto: 'B-2', valor: 99.9, tipo_doc: 'BOLETO' } });
  const x = await adm('remessa', { ids: [t2.id] }); const arq = remessaBradesco(x.cfg, x.titulos, x.hoje); const ls = arq.trim().split('\r\n');
  assert.equal(ls.length, 4); assert.ok(ls.every((l) => l.length === 400)); assert.equal(ls[1].slice(126, 139), '0000000009990'); assert.equal(ls[3].slice(394), '000004');
  assert.match(ls[2], /^2PROTESTAR APOS 10 DIAS DO VENCIMENTO /); assert.equal(ls[2].slice(366, 393), '009' + '01234' + '7654321' + '0' + '00000005001'); assert.equal(ls[2][393], ls[1][81]); // linha da instrução, como a do Noturno
  assert.equal(remessaBradesco({ ...x.cfg, instrucao: '' }, x.titulos, x.hoje).trim().split('\r\n').length, 3);
  await assert.rejects(adm('remessa', { ids: [t2.id] }), /Nenhum boleto/); // já foi para o banco
  assert.equal(x.titulos[0].nosso_numero, 5001); assert.equal(ls[0].slice(110, 117), '0000200'); assert.match(ls[1].slice(334, 394), /^APOS O VENCIMENTO COBRAR JUROS R\$ 0,17 AO DIA MULTA 3,00%\./); assert.equal(ls[1].slice(156, 160), '0000'); // o banco não protesta sozinho
  const bl = (await adm('boletos', { ids: [t2.id] })).linhas[0]; assert.equal(Number(bl.valor), 99.9); assert.equal(bl.vencimento, hoje);
  // Boleto que veio do Noturno já está no banco: não vai de novo, e o retorno acha pelo documento e valor
  await adm('importar', { ent: 'receber', linhas: [{ cliente_id: 'Cliente Boleto', emissao: hoje, vencimento: hoje, docto: '77001/1', valor: 80, tipo_doc: 'BOLETO' }] });
  const nt = (await adm('listar', { ent: 'receber', busca: '77001/1' })).linhas[0]; await assert.rejects(adm('remessa', { ids: [nt.id] }), /Nenhum boleto/); await assert.rejects(adm('boletos', { ids: [nt.id] }), /Noturno/);
  assert.equal((await adm('retorno', { linhas: [{ nosso_numero: '00000000321', docto: '77001/1', valor: 80 }] })).linhas[0].titulo_id, nt.id);
  await adm('acao', { ent: 'receber', id: t2.id, acao: 'parcelar', dados: { parcelas: '30/60' } }); const pc = (await adm('listar', { ent: 'receber', busca: 'B-2-1' })).linhas[0]; assert.equal((await adm('remessa', { ids: [pc.id] })).titulos.length, 1); // parcela nova recebe número novo
  // Retorno: o banco diz que o título 2 foi pago
  const nn = String(x.titulos[0].nosso_numero).padStart(11, '0'); const hd = '02RETORNO01COBRANCA'.padEnd(76, ' ') + '237' + ' '.repeat(321);
  const d = Array(400).fill(' '); const por = (i, s) => [...s].forEach((c, k) => { d[i + k] = c; });
  por(0, '1'); por(70, nn); por(108, '06'); por(110, '010125'); por(116, 'B-2'); por(146, '010125'); por(152, '0000000009990'); por(253, '0000000009990'); const det = d.join('');
  const lr = lerRetorno([hd, det].join('\r\n')); assert.equal(lr[0].pagou, true); assert.equal(lr[0].pago, 99.9);
  const r = await adm('retorno', { linhas: lr }); assert.equal(r.linhas[0].titulo_id, t2.id);
});

test('boleto: código de barras e linha digitável', () => {
  assert.equal(fatorVencimento('2025-02-21'), '9999'); assert.equal(fatorVencimento('2025-02-22'), '1000'); assert.equal(dvAgencia('1234'), '3');
  const m10 = (s) => { let t = 0; [...s].reverse().forEach((c, i) => { const x = +c * (i % 2 ? 1 : 2); t += x > 9 ? x - 9 : x; }); return (10 - (t % 10)) % 10; };
  const b = codigoBoleto({ agencia: '1234', conta: '7654321', carteira: '09 - REGISTRADA', nosso_numero: 5001, vencimento: '2027-02-02', valor: 99.9 });
  assert.equal(b.barra.length, 44); assert.equal(b.barra.slice(5), '1710' + '0000009990' + '1234' + '09' + '00000005001' + '7654321' + '0');
  const c = b.linha.replace(/[. ]/g, ''); assert.equal(c.length, 47); assert.equal(m10(c.slice(0, 9)), +c[9]); assert.equal(m10(c.slice(10, 20)), +c[20]); assert.equal(m10(c.slice(21, 31)), +c[31]);
  assert.equal(c.slice(0, 4) + c[32] + c.slice(33) + c.slice(4, 9) + c.slice(10, 20) + c.slice(21, 31), b.barra);
});

test('pedido do site vira orçamento, sem repetir', async () => {
  const d = { codigo: 'SITE-1', cliente: { nome: 'Cliente do Site', celular: '(94) 98888-7777', cidade: 'Xinguara' }, itens: [{ produto_id: P[1], qtde: 2 }] };
  const a = await chamar('pedido_site', d, { site: true }); const b = await chamar('pedido_site', d, { site: true });
  assert.equal(a.orcamento, b.orcamento); assert.ok(b.repetido);
  const o = (await adm('obter', { ent: 'orcamento', id: a.orcamento })); assert.equal(o.reg.situacao, 'EM ABERTO'); assert.match(o.reg.obs, /SITE-1/); assert.equal(o.subs.itens[0].qtde, 2);
  await assert.rejects(chamar('pedido_site', { codigo: 'SITE-2', itens: [{ produto_id: 99999999, qtde: 1 }] }, { site: true }), /não existe/);
  await assert.rejects(chamar('pedido_site', d, {}), /Entre de novo/);
});

test('backup e restauração do banco', async () => {
  const { exportar, restaurar } = await import('../backup.js');
  const antes = (await adm('listar', { ent: 'cliente' })).total; const b = JSON.parse(JSON.stringify(await exportar(db)));
  await adm('gravar', { ent: 'cliente', reg: { razao: 'Cliente depois do backup', tipo: 'FISICA', situacao: 'ATIVO' } });
  await restaurar(db, b); assert.equal((await adm('listar', { ent: 'cliente' })).total, antes);
  const n = await adm('gravar', { ent: 'cliente', reg: { razao: 'Cliente novo', tipo: 'FISICA', situacao: 'ATIVO' } }); assert.ok(n.id > 0);
  await assert.rejects(restaurar(db, { x: 1 }), /backup/);
});

test('pacote da contadora e Sintegra', async () => {
  const forn = (await adm('gravar', { ent: 'fornecedor', reg: { razao: 'Fornec Sintegra', doc: '11.222.333/0001-81', ie: '123', uf: 'SP' } })).id;
  const e = await adm('gravar', { ent: 'entrada', reg: { fornecedor_id: forn, docto: '555', emissao: hoje, entrada: hoje, gera_pagar: false }, subs: { itens: [{ produto_id: P[2], qtde: 3, valor: 10 }] } });
  await adm('acao', { ent: 'entrada', id: e.id, acao: 'baixar' });
  const d = await adm('contabil', { de: hoje.slice(0, 8) + '01', ate: hoje }); assert.ok(d.entradas.some((x) => x.docto === '555'));
  const s = sintegra(d).trim().split('\r\n'); assert.ok(s.every((l) => l.length === 126), 'todas as linhas com 126 posições');
  assert.deepEqual([...new Set(s.map((l) => l.slice(0, 2)))].sort(), ['10', '11', '50', '54', '75', '90']);
  const l90 = s.filter((l) => l.startsWith('90')); assert.equal(+l90[0].slice(125), l90.length); assert.match(l90[l90.length - 1], new RegExp('99' + String(s.length).padStart(8, '0')));
  for (const id of ['cfop_resumo', 'st_monofasico', 'entradas_periodo']) assert.ok(Array.isArray((await adm('relatorio', { id, f: { de: '2020-01-01', ate: '2030-12-31' } })).linhas));
});
