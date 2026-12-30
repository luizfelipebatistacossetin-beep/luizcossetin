// Cria as tabelas e carrega o que já se sabe da CP (configuração real, formas de pagamento e produtos do catálogo)
import { ddl, um, ins, hashSenha, q, hoje } from './base.js';
import { gerarExemplos } from './exemplos.js';

// Banco do Brasil: a loja não usa mais (Wender, 22/12/2026). Fica só para o histórico do Noturno, com o mesmo nome de historico.js.
const PATRIMONIO = [['CAIXA', 'CAIXA'], ['BANCO BRADESCO', 'BANCO'], ['BANCO DO BRASIL - INATIVO', 'BANCO'], ['BANCO STONE', 'BANCO'], ['BANCO ITAU', 'BANCO'], ['CARTAO A RECEBER (STONE)', 'CARTAO'], ['OUTROS', 'OUTROS']];
const CONTAS = [['VENDAS', 'ENTRADA', 1], ['RECEITAS OPERACIONAIS', 'ENTRADA', 1], ['RECEBIMENTO TRANSF/PIX', 'ENTRADA', 1], ['RECEBIMENTO BOLETOS BANCARIOS', 'ENTRADA', 1], ['MERCADORIA P/ REVENDA', 'SAIDA', 2], ['ESTORNOS', 'SAIDA', 3], ['ADMINISTRACAO', 'SAIDA', 3], ['ALUGUEL', 'SAIDA', 3], ['ENERGIA E AGUA', 'SAIDA', 3], ['SALARIOS', 'SAIDA', 4], ['IMPOSTOS', 'SAIDA', 5], ['FRETES', 'SAIDA', 2]];
const P = (id, d, dias, vis = true) => [id, d, 'PRAZO', dias, 2, /^BOLETO/.test(d) ? 'BOLETO' : 'DUPLICATA', /^BOLETO/.test(d) ? '15-Boleto' : '05-CreditoLoja', vis, true];
const A = (id, d, pat, dfe = '17-Pix', doc = 'PIX', vis = true) => [id, d, 'A VISTA', '', pat, doc, dfe, vis, false];
const C = (id, d, dfe, band) => [id, d, 'CARTAO', '', 6, 'CARTAO', dfe, true, false, band];
// código, descrição, tipo, dias, patrimônio, documento, código DF-e, visível na venda, exige cadastro, bandeira  (mesmos códigos do Noturno)
const FORMAS = [
  A(1, 'VENDA DINHEIRO', 1, '01-Dinheiro', 'DINHEIRO'), [2, 'VENDA CHEQUE A VISTA', 'CHEQUE', '0', 1, 'CHEQUE', '02-Cheque', true, false], [3, 'VENDA CHEQUE PREDATADO', 'CHEQUE', '30', 1, 'CHEQUE', '02-Cheque', true, true],
  C(4, 'CARTAO DEBITO AVULSO 1', '04-CartaoDebito'), C(5, 'VISA CREDITO', '03-CartaoCredito', 'VISA'), P(6, 'DUPLICATA', '30'), P(7, 'BOLETO', '30'), A(10, 'BANCO ITAU', 5, '18-Transferencia', 'OUTROS', false), A(11, 'PIX - BRADESCO', 2),
  P(14, 'BOLETO 7', '7'), P(15, 'BOLETO 15', '15'), P(16, 'BOLETO 20', '20'), P(17, 'BOLETO 7/14', '7/14'), P(19, 'BOLETO 15/30', '15/30'), P(20, 'BOLETO 15/30/45', '15/30/45'), P(21, 'BOLETO 15/30/45/60', '15/30/45/60'), P(22, 'BOLETO 20/40/60', '20/40/60'), P(23, 'BOLETO 20/40/60/80', '20/40/60/80'), P(24, 'BOLETO 30/45', '30/45'), P(25, 'BOLETO 30/45/60', '30/45/60'), P(26, 'BOLETO 30/45/60/75', '30/45/60/75'), P(27, 'BOLETO 30/45/60/75/90', '30/45/60/75/90'),
  P(29, 'DUPLICATA 60 - INATIVO', '60', false), A(30, 'PIX - QR CODE STONE', 4), P(31, 'BOLETO 30', '30'), P(32, 'BOLETO 30/60', '30/60'), P(34, 'BOLETO 20/40', '20/40'), P(35, 'BOLETO 30/60/90', '30/60/90'), P(41, 'DUPLICATA 30 - INATIVO', '30', false), A(43, 'BANCO BRADESCO', 2, '18-Transferencia', 'OUTROS', false), [45, 'CREDITO CF', 'CREDITO CLIENTE', '', 7, 'OUTROS', '05-CreditoLoja', true, true], A(47, 'BANCO STONE', 4, '18-Transferencia', 'OUTROS', false),
  A(50, 'RECEBIMENTO DINHEIRO', 1, '01-Dinheiro', 'DINHEIRO', false), A(51, 'RECEBIMENTO BOLETO', 2, '15-Boleto', 'BOLETO', false), A(53, 'RECEBIMENTO PIX - STONE', 4, '17-Pix', 'PIX', false), A(54, 'RECEBIMENTO PIX - BRADESCO', 2, '17-Pix', 'PIX', false), A(55, 'RECEBIMENTO CHEQUE', 1, '02-Cheque', 'CHEQUE', false),
  C(59, 'VISA DEBITO', '04-CartaoDebito', 'VISA'), C(60, 'CARTAO CREDITO AVULSO 1', '03-CartaoCredito'), C(61, 'ELO CREDITO', '03-CartaoCredito', 'ELO'), C(62, 'ELO DEBITO', '04-CartaoDebito', 'ELO'), C(63, 'MASTERCARD CREDITO', '03-CartaoCredito', 'MASTERCARD'), C(64, 'MASTERCARD DEBITO', '04-CartaoDebito', 'MASTERCARD'), P(65, 'BOLETO 20/35/50/65/80', '20/35/50/65/80'), P(66, 'BOLETO 15/30/45/60/75', '15/30/45/60/75'), P(67, 'BOLETO 20/40/60/70', '20/40/60/70'), P(68, 'BOLETO 20/40/60/75', '20/40/60/75'),
  A(69, 'PAGAMENTO DINHEIRO', 1, '01-Dinheiro', 'DINHEIRO', false), A(73, 'BANCO DO BRASIL - INATIVO', 3, '18-Transferencia', 'OUTROS', false), A(78, 'TRANSFERENCIA BRADESCO', 2, '18-Transferencia', 'OUTROS'), A(80, 'PIX - BANCO DO BRASIL - INATIVO', 3, '17-Pix', 'PIX', false), A(81, 'AJUSTE DIVERSOS', 7, '99-Outros', 'OUTROS', false), C(87, 'CARTAO CREDITO AVULSO 2', '03-CartaoCredito'), C(88, 'CARTAO DEBITO AVULSO 2', '04-CartaoDebito'), P(90, 'BOLETO 30/60/90/120', '30/60/90/120'), P(92, 'BOLETO 35/35', '35/70'), P(93, 'BOLETO 35/35/35', '35/70/105'), A(95, 'PIX - STONE', 4),
];
const perm = (s) => Object.fromEntries(s.trim().split(/\s+/).map((x) => x.split(':')));
// Os 6 perfis do Noturno da CP, na mesma ordem (código 1 a 6). Desconto: até 10% (era 5%, mudou em 22/12/2026); acima disso, senha do supervisor na tela ou código no WhatsApp.
// Respostas do Wender (17/12/2026): cancelar venda = administrador e caixa; estoque = estoquista; baixa de conta = financeiro (auxiliar administrativo).
const PERFIS = [
  ['ADMINISTRADOR', true, true, 100, {}],
  ['ESTOQUISTA', false, false, 0, perm('estoquista:vg nota:vx produto:v acerto:vgx balanco:vgx reserva:vgx transferencia:vgx entrada:v endereco:vgx etiqueta:v stock:v entrega:vgx rel_estoque:v agenda:vgx locar:v')],
  ['VENDEDOR', false, false, 10, perm('cliente:vg orcamento:vgx venda:vg entrega:v produto:v kit:v reserva:vgx agenda:vgx telefone:vgx etiqueta:v estoquista:v liberacao:x')],
  ['AUXILIAR ADMINISTRATIVO', false, true, 10, perm('caixa:vgx cheque:vgx pagar:vgx receber:vgx boleto_banco:vx cobranca:vgx recibo:vgx requisicao:vgx conta:vgx centro:vgx patrimonio:vgx operador:vgx banco:vgx classificacao:vgx forma:vg tipo_documento:vgx cliente:vg fornecedor:vg venda:v entrada:v nfe:v nfce:v fiscal:v rel_vendas:v rel_financeiro:v rel_clientes:v rel_compra:v rel_fiscal:v agenda:vgx telefone:vgx')],
  ['OPERADOR DE CAIXA', false, false, 10, perm('frente:vx cancelar_venda:x liberacao:x venda:vg cliente:vg orcamento:v entrega:vgx devolucao:vgx nfe:vgx nfce:vgx produto:v caixa:vgx cheque:vg receber:vg recibo:vgx requisicao:vg agenda:vgx telefone:vgx rel_vendas:v')],
  ['GERENTE DE RH', false, false, 0, perm('funcionario:vgx departamento:vgx conta_corrente:vgx uniforme:vgx feriado:vg recibo:vgx agenda:vgx telefone:vgx')],
];
const GRUPO = { lavagem: 'LAVAGEM E ESTETICA', acessorios: 'ACESSORIOS', oleos: 'OLEOS E LUBRIFICANTES' };

// opções: produtos (json do catálogo), senha do primeiro acesso, previa = usuários de demonstração e dados de exemplo
export async function instalar(db, { produtos = null, senha = null, previa = false, passo = () => {} } = {}) {
  passo('Criando as tabelas…');
  await db.exec(ddl());
  if ((await db.q('select id from loja limit 1', [])).length) { await atualizarPerfis(db, previa, previa && !senha); return false; }
  await db.tx(async (t) => {
    passo('Gravando a configuração da loja…');
    const lj = { cep: '68555-545', cidade: 'XINGUARA', uf: 'PA' };
    await ins(t, 'loja', { fantasia: 'CP XINGUARA', razao: 'CP DISTRIBUIDORA AUTOMOTIVA LTDA', doc: '65.446.458/0001-14', ie: '750933852', cnae: '4530-7/01', crt: '1 - SIMPLES NACIONAL', matriz: true, emite_nota: true, endereco: 'RUA DOS PIONEIROS', numero: '791', bairro: 'CENTRO', ...lj });
    await ins(t, 'loja', { fantasia: 'CP TUCUMA', razao: 'CP DISTRIBUIDORA - LOJA TUCUMA (CADASTRO A COMPLETAR)', crt: '1 - SIMPLES NACIONAL', matriz: false, emite_nota: false, cidade: 'TUCUMA', uf: 'PA' });
    for (const [descricao, admin, ver_custo, desconto_max, permissoes] of PERFIS) await ins(t, 'perfil', { descricao, admin, ver_custo, desconto_max, permissoes });
    await t.q("insert into config(chave,valor) values('perfis',$1::jsonb) on conflict(chave) do update set valor=excluded.valor", [JSON.stringify({ v: VERSAO_PERFIS })]);
    for (const d of ['RECEITA DE VENDAS', 'CUSTO DA MERCADORIA', 'DESPESA ADMINISTRATIVA', 'DESPESA COM PESSOAL', 'IMPOSTOS E TAXAS']) await ins(t, 'classificacao', { descricao: d });
    for (const [descricao, tipo] of PATRIMONIO) await ins(t, 'patrimonio', { descricao, tipo, inicial: 0 });
    for (const [descricao, tipo, classificacao_id] of CONTAS) await ins(t, 'conta', { descricao, tipo, classificacao_id });
    for (const d of ['LOJA', 'ESTOQUE', 'ADMINISTRATIVO']) await ins(t, 'centro', { descricao: d });
    for (const d of ['VENDAS', 'CAIXA', 'ESTOQUE', 'ADMINISTRATIVO']) await ins(t, 'departamento', { descricao: d });
    for (const [numero, descricao] of [['237', 'BRADESCO'], ['001', 'BANCO DO BRASIL'], ['341', 'ITAU'], ['197', 'STONE']]) await ins(t, 'banco', { numero, descricao });
    for (const [sigla, descricao] of [['DUP', 'DUPLICATA'], ['BOL', 'BOLETO'], ['CAR', 'CARTAO'], ['CHQ', 'CHEQUE'], ['PIX', 'PIX'], ['DIN', 'DINHEIRO']]) await ins(t, 'tipo_documento', { sigla, descricao });
    for (const [descricao, ibge] of [['XINGUARA', '1508407'], ['TUCUMA', '1508084'], ['REDENCAO', '1506138'], ['RIO MARIA', '1506161'], ['SAPUCAIA', '1507755'], ['AGUA AZUL DO NORTE', '1500347'], ['OURILANDIA DO NORTE', '1505437'], ['MARABA', '1504208'], ['PARAUAPEBAS', '1505536']]) await ins(t, 'cidade', { descricao, uf: 'PA', ibge });
    for (const d of ['LAVA JATO', 'ESTETICA AUTOMOTIVA', 'OFICINA', 'REVENDA', 'CONSUMIDOR FINAL', 'FROTA']) await ins(t, 'segmento', { descricao: d });
    for (const [id, descricao, tipo, dias, patrimonio_id, tipo_doc, dfe, visivel, exige_cadastro, bandeira] of FORMAS) await ins(t, 'forma', { id, descricao, tipo, dias, patrimonio_id, conta_id: 1, tipo_doc, dfe, visivel, exige_cadastro, bandeira, permite_desconto: true });
    await q(t, "select setval(pg_get_serial_sequence('forma','id'), 100)", {});
    const us = previa ? [['admin', 'ADMINISTRADOR', 1], ['estoque', 'ESTOQUISTA', 2], ['vendedor', 'VENDEDOR', 3], ['auxiliar', 'AUXILIAR ADMINISTRATIVO', 4], ['caixa', 'OPERADOR DE CAIXA', 5], ['rh', 'GERENTE DE RH', 6]] : [['admin', 'ADMINISTRADOR', 1]];
    const h = await hashSenha(senha || (previa && SENHA_PREVIA) || [...crypto.getRandomValues(new Uint8Array(12))].join(''));
    for (const [login, nome, perfil_id] of us) await ins(t, 'usuario', { login, nome, perfil_id, loja_id: 1, todas_lojas: perfil_id === 1, ativo: true, senha: h });
    if (produtos) {
      passo('Carregando os produtos do Noturno…');
      const j = JSON.stringify(produtos.itens.map(([id, nome, cat, marca, preco, est, foto]) => ({ id, nome, grupo: GRUPO[cat] || 'DIVERSOS', marca, preco, est, foto: foto ? produtos.fotos + foto : null })));
      await t.q("insert into marca(descricao) select distinct marca from jsonb_to_recordset($1::jsonb) x(marca text) where coalesce(marca,'')<>'' order by 1", [j]);
      await t.q(JUNTO, []);
      await t.q('insert into grupo(descricao) select distinct grupo from jsonb_to_recordset($1::jsonb) x(grupo text) order by 1', [j]);
      await t.q("insert into produto(id,descricao,grupo_id,marca_id,preco,foto1,und,qtde_und,ctrl,faturar,repor,desconto,no_site,situacao,criado_por,cst,cfop,origem,conversao) select x.id,x.nome,g.id,m.id,x.preco,x.foto,'UN',1,true,true,true,true,true,'ATIVO','noturno','102','5102','0 - NACIONAL',1 from jsonb_to_recordset($1::jsonb) x(id int,nome text,grupo text,marca text,preco numeric,foto text) left join marca m on m.descricao=x.marca left join grupo g on g.descricao=x.grupo", [j]);
      await t.q('insert into estoque(produto_id,loja_id,qtde) select x.id,1,x.est from jsonb_to_recordset($1::jsonb) x(id int,est numeric)', [j]);
      await t.q("insert into mov_estoque(produto_id,loja_id,data,hora,tipo,doc,qtde,saldo,pessoa,usuario) select x.id,1,$2::date,'00:00','CARGA INICIAL','NOTURNO',x.est,x.est,'ESTOQUE VINDO DO NOTURNO','sistema' from jsonb_to_recordset($1::jsonb) x(id int,est numeric) where x.est<>0", [j, hoje()]);
      await q(t, "select setval(pg_get_serial_sequence('produto','id'), (select max(id) from produto))", {});
    }
    if (previa) { passo('Criando os dados de exemplo…'); await gerarExemplos(t, { loja_id: 1, usuario: { login: 'sistema', nome: 'SISTEMA' } }); }
  });
  void um;
  return true;
}

// Bancos criados antes de 16/12/2026 tinham GERENTE/CAIXA/FINANCEIRO: passa para os 6 perfis do Noturno.
const VERSAO_PERFIS = 5;
// Marcas do mesmo fornecedor, ditas pelo Wender no áudio de 22/12/2026: vão no mesmo pedido de compra. A loja muda no Cadastro de Marca.
const JUNTO = "update marca set junto=case when descricao like 'SGT%' then 'SGT' else 'VONIXX' end where junto is null and descricao in ('VONIXX','VINTEX','ZACS','RAZUX','SGT TOOLS','SGT QUIMICO')";
// Prévia no navegador (dados inventados, entra sem senha): senha só para mostrar a liberação de desconto. Na loja nunca vale.
const SENHA_PREVIA = '1234';
async function atualizarPerfis(db, previa, soTela) {
  const v = (await db.q("select valor from config where chave='perfis'", []))[0];
  const antigo = (await db.q("select id from perfil where descricao in ('GERENTE','FINANCEIRO')", [])).length;
  if (!antigo && v && Number(v.valor.v) >= VERSAO_PERFIS) return;
  await db.q("insert into config(chave,valor) values('perfis',$1::jsonb) on conflict(chave) do update set valor=excluded.valor", [JSON.stringify({ v: VERSAO_PERFIS })]);
  // 3 (22/12/2026): limite de desconto de 5% para 10%, e o desconto já dado passa a ser guardado em %
  if (Number((v && v.valor.v) || 0) < 3) {
    await db.q('update perfil set desconto_max=10 where desconto_max=5 and not coalesce(admin,false)', []);
    for (const x of ['venda', 'orcamento']) await db.q(`update ${x} set desconto_pct=round(desconto*100/total_bruto,2) where desconto_pct is null and desconto>0 and total_bruto>0`, []);
  }
  // 4 (22/12/2026): o estoquista dá entrada na nota; marcas que compram junto
  if (Number((v && v.valor.v) || 0) < 4) await db.q(JUNTO, []);
  if (soTela) await db.q('update usuario set senha=$1 where login=$2', [await hashSenha(SENHA_PREVIA), 'admin']);
  if (!antigo) {
    for (const [i, [, , , , permissoes]] of PERFIS.entries()) if (i > 0) await db.q('update perfil set permissoes=$2 where id=$1 and descricao=$3', [i + 1, JSON.stringify(permissoes), PERFIS[i][0]]);
    return;
  }
  for (const [i, [descricao, admin, ver_custo, desconto_max, permissoes]] of PERFIS.entries()) {
    const id = i + 1; const v = [id, descricao, admin, ver_custo, desconto_max, JSON.stringify(permissoes)];
    if ((await db.q('select id from perfil where id=$1', [id])).length) await db.q('update perfil set descricao=$2, admin=$3, ver_custo=$4, desconto_max=$5, permissoes=$6 where id=$1', v);
    else await db.q('insert into perfil(id, descricao, admin, ver_custo, desconto_max, permissoes) values($1,$2,$3,$4,$5,$6)', v);
  }
  if (previa) for (const [login, perfil_id, nome] of [['estoque', 2, 'ESTOQUISTA'], ['vendedor', 3, 'VENDEDOR'], ['financeiro', 4, 'AUXILIAR ADMINISTRATIVO'], ['caixa', 5, 'OPERADOR DE CAIXA'], ['gerente', 6, 'GERENTE DE RH']]) await db.q('update usuario set perfil_id=$2, nome=$3, todas_lojas=false where login=$1', [login, perfil_id, nome]);
}
