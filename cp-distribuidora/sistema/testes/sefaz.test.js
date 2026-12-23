// Emissão direta com uma SEFAZ de mentira neste PC. Nada aqui fala com a SEFAZ de verdade.
import test from 'node:test';
import assert from 'node:assert/strict';
import https from 'node:https';
import { createHash, createVerify, generateKeyPairSync, X509Certificate } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import forge from 'node-forge';
import { abrirBanco } from '../banco.js';
import { criarApi } from '../public/core/api.js';
import { instalar } from '../public/core/instalar.js';
import { criarEmissor, configDoAmbiente } from '../sefaz/emissor.js';
import { abrirCertificado } from '../sefaz/certificado.js';
import { criarEnvio, FalhaRede } from '../sefaz/envio.js';
import * as X from '../sefaz/xml.js';

const { ler, bloco } = X; const CNPJ = '65446458000114'; const pasta = mkdtempSync(join(tmpdir(), 'cp-nfe-'));
function fazerPfx(cn, dias = 300) {
  const par = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs1', format: 'pem' } });
  const c = forge.pki.createCertificate(); c.publicKey = forge.pki.publicKeyFromPem(par.publicKey); c.serialNumber = '01'; c.validity.notBefore = new Date(Date.now() - 864e5); c.validity.notAfter = new Date(Date.now() + dias * 864e5);
  const nome = [{ name: 'commonName', value: cn }]; c.setSubject(nome); c.setIssuer(nome); c.setExtensions([{ name: 'basicConstraints', cA: true }, { name: 'subjectAltName', altNames: [{ type: 2, value: 'localhost' }] }]);
  const k = forge.pki.privateKeyFromPem(par.privateKey); c.sign(k, forge.md.sha256.create()); const arq = join(pasta, `${cn.replace(/\W/g, '')}.pfx`);
  writeFileSync(arq, Buffer.from(forge.asn1.toDer(forge.pkcs12.toPkcs12Asn1(k, [c], 'segredo', { algorithm: '3des' })).getBytes(), 'latin1')); return arq;
}
const arquivo = fazerPfx(`CP DISTRIBUIDORA TESTE:${CNPJ}`); const cert = abrirCertificado(arquivo, 'segredo');

// ------------------------------------------------ SEFAZ de mentira
const S = { modo: 'normal', notas: new Map(), inut: new Set(), eventos: [], envios: 0, xmls: [] };
const protocolo = (chave, xml) => `<protNFe versao="4.00"><infProt><tpAmb>1</tpAmb><verAplic>FALSA</verAplic><chNFe>${chave}</chNFe><dhRecbto>${X.dataHora()}</dhRecbto><nProt>115260000000001</nProt><digVal>${ler(xml, 'DigestValue')}</digVal><cStat>100</cStat><xMotivo>Autorizado o uso da NF-e</xMotivo></infProt></protNFe>`;
async function sefaz(servico, modelo, amb, xml) {
  if (S.modo === 'sem_rede') throw new FalhaRede('ENOTFOUND', false);
  if (servico === 'autorizar') {
    S.envios += 1; const nfe = bloco(xml, 'NFe'); const chave = /Id="NFe(\d{44})"/.exec(nfe)[1]; S.xmls.push(nfe);
    if (S.modo === 'perdida') throw new FalhaRede('ECONNRESET', true);
    if (S.modo === 'recebe_e_cai') { S.notas.set(chave, { xml: nfe }); S.modo = 'sem_volta'; throw new FalhaRede('ECONNRESET', true); }
    if (S.modo === 'parada') return '<retEnviNFe><cStat>108</cStat><xMotivo>Servico Paralisado Momentaneamente</xMotivo></retEnviNFe>';
    if (S.modo === 'recusa') return `<retEnviNFe><cStat>104</cStat><xMotivo>Lote processado</xMotivo><protNFe versao="4.00"><infProt><chNFe>${chave}</chNFe><cStat>778</cStat><xMotivo>Rejeicao: Informado NCM inexistente</xMotivo></infProt></protNFe></retEnviNFe>`;
    if (S.notas.has(chave)) return `<retEnviNFe><cStat>104</cStat><protNFe versao="4.00"><infProt><chNFe>${chave}</chNFe><cStat>204</cStat><xMotivo>Rejeicao: Duplicidade de NF-e</xMotivo></infProt></protNFe></retEnviNFe>`;
    S.notas.set(chave, { xml: nfe }); return `<retEnviNFe xmlns="${X.NS}" versao="4.00"><cStat>104</cStat><xMotivo>Lote processado</xMotivo>${protocolo(chave, nfe)}</retEnviNFe>`;
  }
  if (S.modo === 'perdida' || S.modo === 'sem_volta') throw new FalhaRede('ETIMEDOUT', true);
  if (servico === 'consultar') { const c = ler(xml, 'chNFe'); const x = S.notas.get(c); if (!x) return '<retConsSitNFe><cStat>217</cStat><xMotivo>NF-e nao consta na base de dados da SEFAZ</xMotivo></retConsSitNFe>'; return `<retConsSitNFe><cStat>${x.cancelada ? 101 : 100}</cStat><xMotivo>ok</xMotivo>${protocolo(c, x.xml)}</retConsSitNFe>`; }
  if (servico === 'evento') {
    const c = ler(xml, 'chNFe'); const tp = ler(xml, 'tpEvento'); S.eventos.push(xml); if (S.modo === 'prazo') return '<retEnvEvento><cStat>128</cStat><retEvento versao="1.00"><infEvento><cStat>501</cStat><xMotivo>Rejeicao: Prazo de Cancelamento Superior ao Previsto na Legislacao</xMotivo></infEvento></retEvento></retEnvEvento>';
    if (tp === '110111') S.notas.get(c).cancelada = true; return `<retEnvEvento xmlns="${X.NS}"><cStat>128</cStat><retEvento versao="1.00"><infEvento><chNFe>${c}</chNFe><cStat>135</cStat><xMotivo>Evento registrado</xMotivo></infEvento></retEvento></retEnvEvento>`;
  }
  if (servico === 'inutilizar') { S.inut.add(ler(xml, 'nNFIni')); return `<retInutNFe versao="4.00"><infInut><cStat>102</cStat><xMotivo>Inutilizacao de numero homologado</xMotivo></infInut></retInutNFe>`; }
  if (servico === 'status') return '<retConsStatServ><cStat>107</cStat><xMotivo>Servico em Operacao</xMotivo></retConsStatServ>';
  throw new Error('serviço ' + servico);
}

// ------------------------------------------------ loja de teste
const db = await abrirBanco('', ''); const produtos = JSON.parse(readFileSync(new URL('../public/dados/produtos.json', import.meta.url), 'utf8')); await instalar(db, { produtos, senha: 'teste1234', previa: true });
await db.q("update loja set endereco='RUA DOS PIONEIROS', numero='791', bairro='CENTRO', cidade='XINGUARA', uf='PA', cep='68555000' where id=1", []); await db.q("update produto set ncm='34053000' where coalesce(ncm,'')=''", []);
let desvio = 0; const relogio = () => new Date(Date.now() + desvio);
const op = (x = {}) => ({ ambiente: '1', cert, csc: 'CSCDEMENTIRA0001', cscId: '000001', enviar: sefaz, relogio, pausa: async () => {}, resp: { cnpj: CNPJ, contato: 'TESTE', email: 'a@b.com', fone: '9400000000' }, ...x });
const emissor = criarEmissor(db, op()); const chamar = criarApi(db, { previa: true, emissor });
const { token } = await chamar('login', { perfil: 'ADMINISTRADOR' }); const adm = (r, d) => chamar(r, d, { token });
await adm('config_gravar', { valores: { prox_nfce: 1500, prox_nfe: 380 } });
const cli = (await adm('gravar', { ent: 'cliente', reg: { razao: 'CLIENTE & FILHO DE TESTE', doc: '529.982.247-25', endereco: 'AV BRASIL', numero: '10', bairro: 'CENTRO', cidade: 'Xinguara', uf: 'PA', cep: '68555000' } })).id;
const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Belem' });
const nova = async (ent = 'nfce', extra = {}, item = {}) => (await adm('gravar', { ent, reg: { emissao: hoje, nome: 'CONSUMIDOR', forma_id: 1, ...extra }, subs: { itens: [{ produto_id: 1, descricao: 'CERA <TESTE> & CIA', ncm: '34053000', cst: '102', cfop: '5102', qtde: 3, und: 'UN', valor: 10.33, ...item }] } })).id;
const nfe55 = () => nova('nfe', { cliente_id: cli, nome: 'CLIENTE & FILHO DE TESTE', doc: '529.982.247-25', endereco: 'AV BRASIL', numero_end: '10', bairro: 'CENTRO', cidade: 'XINGUARA', uf: 'PA', cep: '68555000' });
const fazer = (ent, id, acao, dados) => adm('acao', { ent, id, acao, dados }); const ver = async (ent, id) => (await adm('obter', { ent, id })).reg;
const cfg = async () => (await db.q("select valor from config where chave='geral'", []))[0].valor;
const doc = async (id, tipo) => (await db.q('select xml from xml_doc where doc_id=$1 and tipo=$2', [id, tipo]))[0];
const envelhecer = async () => { await db.q("update nota_xml set quando=now()-interval '20 minutes'", []); await db.q("update nota_pendente set quando=now()-interval '20 minutes'", []); };
const conferirAssinatura = (nfe, el = 'infNFe') => {
  const m = new RegExp(`<${el} ([^>]*)>([\\s\\S]*?)</${el}>`).exec(nfe); const ver1 = / versao="[^"]*"/.exec(' ' + m[1]); const id = /Id="[^"]*"/.exec(m[1])[0]; const sig = bloco(nfe, 'Signature');
  assert.equal(createHash('sha1').update(`<${el} xmlns="${X.NS}" ${id}${ver1 ? ver1[0] : ''}>${m[2]}</${el}>`).digest('base64'), ler(sig, 'DigestValue'));
  const c = new X509Certificate(Buffer.from(ler(sig, 'X509Certificate'), 'base64')); assert.ok(createVerify('RSA-SHA1').update(bloco(sig, 'SignedInfo').replace('<SignedInfo>', '<SignedInfo xmlns="http://www.w3.org/2000/09/xmldsig#">')).verify(c.publicKey, ler(sig, 'SignatureValue'), 'base64'));
};

test('certificado: abre, acha o CNPJ e explica o erro', () => {
  assert.equal(cert.cnpj, CNPJ); assert.throws(() => abrirCertificado(arquivo, 'errada'), /senha/); assert.throws(() => abrirCertificado(join(pasta, 'nao.pfx'), 'x'), /Não achei/);
  assert.equal(configDoAmbiente({}), null); assert.equal(configDoAmbiente({ NFE_CERTIFICADO: 'x' }).ambiente, '2'); assert.equal(configDoAmbiente({ NFE_CERTIFICADO: 'x', NFE_AMBIENTE: 'producao' }).ambiente, '1');
});
test('contas: chave, CPF, código de barras e município', () => {
  assert.equal(X.montarChave({ uf: 'PA', dh: '2026-12-21T10:00:00-03:00', cnpj: CNPJ, modelo: '65', serie: 1, numero: 1500, tpEmis: '1', cNF: '12345678' }).length, 44);
  assert.ok(X.docValido('52998224725')); assert.ok(!X.docValido('52998224724')); assert.equal(X.gtin('7891234567895'), '7891234567895'); assert.equal(X.gtin('7891234567890'), 'SEM GTIN'); assert.equal(X.codigoMunicipio('Xinguára', 'pa'), 1508407);
});
test('NFC-e autorizada: número, assinatura, QR Code e XML guardado', async () => {
  const id = await nova(); const r = await fazer('nfce', id, 'enviar'); assert.match(r.msg, /1500 autorizada/); const reg = await ver('nfce', id);
  assert.equal(reg.situacao, 'ENVIADO'); assert.equal(reg.numero, 1500); assert.equal(reg.protocolo, '115260000000001'); assert.equal(reg.chave.length, 44); assert.equal(X.digitoChave(reg.chave.slice(0, 43)), +reg.chave[43]); assert.equal(reg.xml, undefined);
  const xml = (await doc(id, 'SAIDA')).xml; assert.match(xml, /^<\?xml.*<nfeProc/); conferirAssinatura(xml); assert.match(xml, /<xProd>CERA &lt;TESTE&gt; &amp; CIA<\/xProd>/); assert.match(xml, /<vNF>30.99<\/vNF>/);
  const p = `${reg.chave}|2|1|1`; assert.ok(reg.qrcode.endsWith(`p=${p}|${createHash('sha1').update(p + 'CSCDEMENTIRA0001').digest('hex').toUpperCase()}`));
  assert.equal((await adm('contabil', { de: hoje, ate: hoje })).xmls.filter((x) => x.chave === reg.chave).length, 1); assert.equal((await cfg()).prox_nfce, 1501);
});
test('nota errada nem sai: diz tudo o que falta e não gasta número', async () => {
  const id = await nova('nfce', { doc: '111.111.111-11' }, { ncm: '340' }); await assert.rejects(fazer('nfce', id, 'enviar'), (e) => /CPF do cliente inválido/.test(e.message) && /NCM errado/.test(e.message)); assert.equal((await ver('nfce', id)).numero, null); assert.equal((await cfg()).prox_nfce, 1501);
  const b = await nova('nfe', { nome: 'SEM ENDERECO' }); await assert.rejects(fazer('nfe', b, 'enviar'), /CPF ou CNPJ/);
});
test('SEFAZ recusa: volta para arrumar e sai com o mesmo número', async () => {
  const id = await nova(); S.modo = 'recusa'; await assert.rejects(fazer('nfce', id, 'enviar'), /778/); S.modo = 'normal'; let r = await ver('nfce', id); assert.equal(r.situacao, 'EM ABERTO'); assert.equal(r.numero, 1501); assert.match(r.retorno, /NCM/);
  await adm('gravar', { ent: 'nfce', reg: { id, obs: 'ARRUMADA' } }); await fazer('nfce', id, 'enviar'); r = await ver('nfce', id); assert.equal(r.situacao, 'ENVIADO'); assert.equal(r.numero, 1501);
});
test('sem internet: NFC-e sai em contingência e vai sozinha depois', async () => {
  S.modo = 'sem_rede'; const id = await nova(); const r = await fazer('nfce', id, 'enviar'); assert.ok(r.contingencia && r.imprimir); let reg = await ver('nfce', id); assert.equal(reg.situacao, 'CONTINGENCIA'); assert.equal(reg.numero, 1502); assert.equal(reg.chave[34], '9'); assert.equal(reg.qrcode.split('p=')[1].split('|').length, 8);
  await assert.rejects(adm('gravar', { ent: 'nfce', reg: { id, obs: 'X' } }), /CONTINGENCIA/); await emissor.servico(); assert.equal((await ver('nfce', id)).situacao, 'CONTINGENCIA'); assert.equal((await emissor.estado()).contingencia, 1); assert.equal((await adm('painel', {})).pend.notas_fila, 1);
  S.modo = 'normal'; assert.equal((await emissor.servico()).enviadas, 1); reg = await ver('nfce', id); assert.equal(reg.situacao, 'ENVIADO'); const x = (await doc(id, 'SAIDA')).xml; assert.match(x, /<tpEmis>9<\/tpEmis>/); assert.match(x, /<dhCont>/); conferirAssinatura(x);
});
test('SEFAZ parada também vai para contingência; recusa depois mantém a hora e o número', async () => {
  S.modo = 'parada'; const id = await nova(); await fazer('nfce', id, 'enviar'); const a = await ver('nfce', id); S.modo = 'recusa'; await emissor.servico(); const b = await ver('nfce', id); assert.equal(b.situacao, 'EM ABERTO');
  S.modo = 'normal'; desvio = 36e5; await fazer('nfce', id, 'enviar'); desvio = 0; const c = await ver('nfce', id); assert.equal(c.situacao, 'ENVIADO'); assert.equal(c.numero, a.numero); assert.equal(c.dh_emi, a.dh_emi); assert.equal(c.chave, a.chave);
});
test('resposta perdida: sai outra em contingência e o número antigo é acertado', async () => {
  // a) a SEFAZ não recebeu: inutiliza
  S.modo = 'perdida'; const id = await nova(); const r = await fazer('nfce', id, 'enviar'); assert.ok(r.contingencia); const reg = await ver('nfce', id); const velho = (await db.q('select * from nota_pendente order by id desc limit 1', []))[0]; assert.equal(reg.numero, velho.numero + 1);
  S.modo = 'normal'; await envelhecer(); await emissor.servico(); assert.ok(S.inut.has(String(velho.numero))); assert.equal((await ver('nfce', id)).situacao, 'ENVIADO');
  // b) a SEFAZ recebeu: cancela a repetida
  S.modo = 'recebe_e_cai'; const id2 = await nova(); await fazer('nfce', id2, 'enviar'); const v2 = (await db.q('select * from nota_pendente order by id desc limit 1', []))[0]; S.modo = 'normal'; await envelhecer(); await emissor.servico();
  assert.ok(S.notas.get(v2.chave).cancelada); assert.equal((await db.q("select count(*)::int k from nota_pendente where situacao<>'RESOLVIDA'", []))[0].k, 0); assert.ok(!S.notas.get((await ver('nfce', id2)).chave).cancelada);
});
test('NF-e: sem internet não sai; resposta perdida o sistema confere sozinho', async () => {
  const id = await nfe55(); S.modo = 'sem_rede'; await assert.rejects(fazer('nfe', id, 'enviar'), /não foi enviada/); let r = await ver('nfe', id); assert.equal(r.situacao, 'EM ABERTO'); assert.equal(r.numero, 380);
  S.modo = 'recebe_e_cai'; await assert.rejects(fazer('nfe', id, 'enviar'), /conferir sozinho/); assert.equal((await ver('nfe', id)).situacao, 'PROCESSANDO'); const antes = S.envios; S.modo = 'normal'; await envelhecer(); await emissor.servico(); r = await ver('nfe', id); assert.equal(r.situacao, 'ENVIADO'); assert.equal(S.envios, antes); assert.equal(r.numero, 380);
  await fazer('nfe', id, 'corrigir', { texto: 'O bairro certo é Centro Novo' }); assert.equal((await ver('nfe', id)).cce_seq, 1); conferirAssinatura(S.eventos.at(-1), 'infEvento'); await assert.rejects(fazer('nfe', id, 'corrigir', { texto: 'curto' }), /15 letras/);
});
test('cancelar, prazo vencido e estorno', async () => {
  const id = await nova('nfce', { cliente_id: cli, nome: 'CLIENTE', doc: '529.982.247-25' }); await fazer('nfce', id, 'enviar'); await assert.rejects(fazer('nfce', id, 'cancelar', { motivo: 'erro' }), /15 letras/);
  S.modo = 'prazo'; await assert.rejects(fazer('nfce', id, 'cancelar', { motivo: 'cliente desistiu da compra' }), /Estornar/); assert.equal((await ver('nfce', id)).situacao, 'ENVIADO'); S.modo = 'normal';
  const nf = (await fazer('nfce', id, 'estornar')).abrir[1]; assert.equal((await fazer('nfce', id, 'estornar')).abrir[1], nf); await fazer('nfe', nf, 'enviar'); const x = (await doc(nf, 'SAIDA')).xml;
  assert.match(x, /<natOp>999-ESTORNO/); assert.match(x, /<tpNF>0<\/tpNF>/); assert.match(x, /<finNFe>4<\/finNFe>/); assert.match(x, /<CFOP>1202<\/CFOP>/); assert.match(x, /<tPag>90<\/tPag>/); assert.ok(x.includes(`<DFeReferenciado><chaveAcesso>${(await ver('nfce', id)).chave}</chaveAcesso><nItem>1</nItem></DFeReferenciado>`));
  const id2 = await nova(); await fazer('nfce', id2, 'enviar'); await fazer('nfce', id2, 'cancelar', { motivo: 'cliente desistiu da compra' }); const r = await ver('nfce', id2); assert.equal(r.situacao, 'CANCELADO'); assert.ok(S.notas.get(r.chave).cancelada); assert.match((await doc(id2, 'CANCELAMENTO')).xml, /procEventoNFe/);
});
test('desistir de nota recusada inutiliza o número sozinho; inutilizar na hora também', async () => {
  S.modo = 'recusa'; const a = await nova(); await assert.rejects(fazer('nfce', a, 'enviar')); const b = await nova(); await assert.rejects(fazer('nfce', b, 'enviar')); S.modo = 'normal'; const na = (await ver('nfce', a)).numero; const nb = (await ver('nfce', b)).numero; assert.notEqual(na, nb);
  await fazer('nfce', a, 'cancelar', { motivo: 'venda desfeita no caixa' }); await envelhecer(); await emissor.servico(); assert.ok(S.inut.has(String(na))); await fazer('nfce', b, 'inutilizar'); assert.equal((await ver('nfce', b)).situacao, 'INUTILIZADO'); assert.ok(S.inut.has(String(nb)));
});
test('venda inteira: pagamento, parcelas e trava da venda com nota', async () => {
  const forma = (await db.q("select id from forma where tipo='PRAZO' order by id limit 1", []))[0].id; await db.q("update forma set dfe='15-Boleto', dias='30/60' where id=$1", [forma]); const vend = (await db.q('select id from funcionario order by id limit 1', []))[0].id;
  const prod = (await db.q("select e.produto_id id, p.preco from estoque e join produto p on p.id=e.produto_id where e.loja_id=1 and e.qtde>20 and p.preco>10 and p.situacao='ATIVO' order by 1 limit 1", []))[0];
  const v = (await adm('gravar', { ent: 'venda', reg: { data: hoje, cliente_id: cli, vendedor_id: vend, forma_id: forma }, subs: { itens: [{ produto_id: prod.id, qtde: 2, valor: prod.preco }] } })).id; await fazer('venda', v, 'baixar', {});
  const id = (await fazer('venda', v, 'nfe')).abrir[1]; await fazer('nfe', id, 'enviar'); const x = (await doc(id, 'SAIDA')).xml; assert.equal((x.match(/<dup>/g) || []).length, 2); assert.match(x, /<indPag>1<\/indPag><tPag>15<\/tPag>/); assert.match(x, new RegExp(`PEDIDO: ${v}`)); await assert.rejects(fazer('venda', v, 'reabrir'), /nota fiscal/);
});
test('dois envios juntos não repetem número', async () => {
  const ids = await Promise.all([nova(), nova(), nova()]); await Promise.all(ids.map((i) => fazer('nfce', i, 'enviar'))); const ns = await Promise.all(ids.map(async (i) => (await ver('nfce', i)).numero)); assert.equal(new Set(ns).size, 3);
});
test('teste (homologação) usa outra numeração e fica fora da contadora', async () => {
  const e2 = criarEmissor(db, op({ ambiente: '2', csc: '' })); const c2 = criarApi(db, { previa: true, emissor: e2 }); const antes = (await cfg()).prox_nfce; const id = await nova(); const r = await c2('acao', { ent: 'nfce', id, acao: 'enviar' }, { token }); assert.match(r.msg, /TESTE/);
  const reg = await ver('nfce', id); assert.equal(reg.numero, 1); assert.ok(reg.qrcode.endsWith(`p=${reg.chave}|3|2`)); assert.equal((await cfg()).prox_nfce, antes); assert.match(S.xmls.at(-1), /<xProd>NOTA FISCAL EMITIDA EM AMBIENTE DE HOMOLOGACAO/); assert.equal(await doc(id, 'SAIDA'), undefined);
  assert.ok(!(await adm('contabil', { de: hoje, ate: hoje })).saidas.some((x) => x.id === id));
});
test('certificado de outra empresa, vencido ou errado não deixa enviar (e não simula)', async () => {
  for (const [c, re] of [[{ ...cert, cnpj: '11222333000181' }, /outra empresa/], [{ ...cert, validade: new Date(0) }, /venceu/]]) { const a = criarApi(db, { previa: true, emissor: criarEmissor(db, op({ cert: c })) }); const id = await nova(); await assert.rejects(a('acao', { ent: 'nfce', id, acao: 'enviar' }, { token }), re); }
  const ruim = criarApi(db, { previa: true, emissor: criarEmissor(db, { ambiente: '1', arquivo, senha: 'errada' }) }); await assert.rejects(ruim('acao', { ent: 'nfce', id: await nova(), acao: 'enviar' }, { token }), /senha do certificado/);
});
test('conexão de verdade com certificado dos dois lados (servidor local)', async () => {
  let visto; const srv = https.createServer({ key: cert.chave, cert: cert.cert, ca: cert.cert, requestCert: true, rejectUnauthorized: true }, (req, res) => { let b = ''; req.on('data', (x) => { b += x; }); req.on('end', () => { visto = { b, ct: req.headers['content-type'], cn: req.socket.getPeerCertificate().subject.CN }; if (req.url === '/cai') return req.socket.destroy(); return res.end('<env:Envelope xmlns:env="x"><env:Body><nfeResultMsg><retConsStatServ versao="4.00"><cStat>107</cStat></retConsStatServ></nfeResultMsg></env:Body></env:Envelope>'); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const base = `https://localhost:${srv.address().port}`; const env = (url, o = {}) => criarEnvio(cert, { url: () => url, ca: [cert.cert], ...o });
  const r = await env(base)('status', '65', '2', X.consultaStatus('PA', '2')); assert.equal(ler(r, 'cStat'), '107'); assert.match(visto.cn, /CP DISTRIBUIDORA/); assert.match(visto.ct, /action="http:\/\/www\.portalfiscal\.inf\.br\/nfe\/wsdl\/NFeStatusServico4\/nfeStatusServicoNF"/); assert.match(visto.b, /<nfeDadosMsg xmlns="[^"]*NFeStatusServico4"><consStatServ/);
  await assert.rejects(env(base + '/cai')('status', '65', '2', '<x/>'), (e) => e.rede && e.enviado === true); await assert.rejects(env('https://localhost:1')('status', '65', '2', '<x/>'), (e) => e.rede && e.enviado === false);
  await assert.rejects(criarEnvio(cert, { url: () => base })('status', '65', '2', '<x/>'), (e) => e.rede && e.enviado === false); srv.closeAllConnections(); srv.close();
});
test('respostas da contadora: CST 04 na autopeça, 5405 no ST e valor aproximado dos tributos', async () => {
  const emitir = async (ent, f, item) => { const id = ent === 'nfe' ? await nfe55() : await nova('nfce', {}, item); if (ent === 'nfe') await db.q('update nota_item set ncm=$2, cst=$3, cfop=$4 where pai_id=$1', [id, item.ncm, item.cst, item.cfop]); await fazer(ent, id, 'enviar'); return [(await doc(id, 'SAIDA')).xml, await ver(ent, id)]; };
  const [x, r] = await emitir('nfe', 0, { ncm: '87083019', cst: '500', cfop: '5403' }); assert.match(x, /<PIS><PISNT><CST>04<\/CST><\/PISNT><\/PIS><COFINS><COFINSNT><CST>04</); assert.match(x, /<CFOP>5405</);
  assert.equal((x.match(/<vTotTrib>3\.34</g) || []).length, 2); assert.equal(r.tributos, 'VALOR APROXIMADO DOS TRIBUTOS: FEDERAL R$ 2,22, ESTADUAL R$ 1,12, MUNICIPAL R$ 0,00 (LEI 12.741/2012)'); assert.ok(x.includes(r.tributos));
  const [y] = await emitir('nfce', 0, { cst: '500', cfop: '5102' }); assert.match(y, /<PISOutr><CST>49</); assert.match(y, /<CFOP>5405</);
  await db.q('update produto set monofasico=true where id=1', []); const [z] = await emitir('nfce', 0, {}); assert.match(z, /<PISNT><CST>04</); assert.match(z, /<CFOP>5102</); await db.q('update produto set monofasico=false where id=1', []);
});
test('IBS/CBS do Simples: 2026 teste, até fevereiro de 2027 sem o grupo, de março em diante pelo DAS', async () => {
  const em = async (quando, id) => { desvio = new Date(`${quando}T12:00:00-03:00`) - Date.now(); try { const i = id || await nova('nfce', { cliente_id: cli, nome: 'CLIENTE', doc: '529.982.247-25' }); await fazer(id ? 'nfe' : 'nfce', i, 'enviar'); return [(await doc(i, 'SAIDA')).xml, i]; } finally { desvio = 0; } };
  assert.match((await em('2026-12-30'))[0], /<pCBS>0\.9000</); const [jan, idJan] = await em('2027-01-04'); assert.doesNotMatch(jan, /IBSCBS|gTribSN|vItem|cAtivSN/);
  await adm('config_gravar', { valores: { aliq_sn: 8.825 } }); const [mar, idMar] = await em('2027-03-01'); assert.match(mar, /<indTot>1<\/indTot><cAtivSN>01</); assert.match(mar, /<cClassTrib>000001<\/cClassTrib><gTribSN><gIBSSN><pIBSSN>0\.0150<\/pIBSSN><vIBSSN>0\.00<\/vIBSSN><\/gIBSSN><gCBSSN><pCBSSN>1\.3529<\/pCBSSN><vCBSSN>0\.42</); assert.match(mar, /<gTribSN><vIBSSN>0\.00<\/vIBSSN><vCBSSN>0\.42<\/vCBSSN><\/gTribSN><\/IBSCBSTot>/); assert.doesNotMatch(mar, /gIBSCBS/);
  // devolução em março repete a nota de origem: a de janeiro não tinha o grupo, a de março tinha
  await adm('config_gravar', { valores: { aliq_sn: 9.5 } }); const dv = async (i) => (await em('2027-03-20', (await fazer('nfce', i, 'estornar')).abrir[1]))[0]; assert.doesNotMatch(await dv(idJan), /IBSCBS/); assert.match(await dv(idMar), /<pCBSSN>1\.3529</);
  await adm('config_gravar', { valores: { aliq_sn: 0 } });
});
test('guarda os XML para conferir no esquema oficial (só quando pedido)', () => {
  const p = process.env.GUARDAR_XML; if (!p) return; mkdirSync(p, { recursive: true }); S.xmls.forEach((x, i) => writeFileSync(join(p, `nota${i}.xml`), x)); S.eventos.forEach((x, i) => writeFileSync(join(p, `evento${i}.xml`), x));
  writeFileSync(join(p, 'inut.xml'), X.inutilizacao({ uf: 'PA', ano: '26', cnpj: CNPJ, modelo: '65', serie: 1, numero: 9, ambiente: '1', motivo: 'NUMERO NAO UTILIZADO POR FALHA' }, cert));
});
