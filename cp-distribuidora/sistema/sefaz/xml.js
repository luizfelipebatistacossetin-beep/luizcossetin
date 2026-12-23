// Monta, assina e lê os XML da NF-e/NFC-e 4.00 (SEFAZ do Pará, atendida pela SVRS). Só texto e contas: não abre internet nem banco.
// O formato segue as notas reais da CP que a SEFAZ autorizou entre setembro e novembro de 2026.
import { createHash, createSign, randomInt } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const NS = 'http://www.portalfiscal.inf.br/nfe';
const DS = 'http://www.w3.org/2000/09/xmldsig#';
const C14N = 'http://www.w3.org/TR/2001/REC-xml-c14n-20010315';
export const VERSAO = 'NEXTLEVEL 1.0';
export const UFS = { RO: 11, AC: 12, AM: 13, RR: 14, PA: 15, AP: 16, TO: 17, MA: 21, PI: 22, CE: 23, RN: 24, PB: 25, PE: 26, AL: 27, SE: 28, BA: 29, MG: 31, ES: 32, RJ: 33, SP: 35, PR: 41, SC: 42, RS: 43, MS: 50, MT: 51, GO: 52, DF: 53 };
const MUN = JSON.parse(readFileSync(new URL('./municipios.json', import.meta.url), 'utf8'));
const TESTE = 'EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL';

export class ErroNota extends Error {
  constructor(lista) { const l = [].concat(lista); super(l.length > 1 ? 'Falta arrumar antes de enviar:\n• ' + l.join('\n• ') : l[0]); this.status = 400; this.aviso = true; }
}

const n = (v) => Number(v) || 0;
const r2 = (v) => { const x = n(v); return (Math.sign(x) * Math.round((Math.abs(x) + 1e-9) * 100)) / 100; };
const cent = (v) => Math.round(r2(v) * 100);
export const digitos = (v) => String(v ?? '').replace(/\D/g, '');
const semAcento = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const limpo = (s, max) => semAcento(s).replace(/[^\x20-\x7e]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim();
export const escapar = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const desescapar = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
// <tag>valor</tag>; vazio não sai
const T = (tag, v) => (v === undefined || v === null || v === '' ? '' : `<${tag}>${escapar(v)}</${tag}>`);
const G = (tag, dentro) => (dentro ? `<${tag}>${dentro}</${tag}>` : '');
const D2 = (tag, v) => `<${tag}>${r2(v).toFixed(2)}</${tag}>`;
const D4 = (tag, v) => `<${tag}>${n(v).toFixed(4)}</${tag}>`;
const achar = (xml, tag) => new RegExp(`<(?:\\w+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${tag}>`).exec(xml || '');
/** Primeiro valor de uma tag no XML de resposta. */
export const ler = (xml, tag) => { const m = achar(xml, tag); return m ? desescapar(m[1].trim()) : ''; };
export const bloco = (xml, tag) => { const m = achar(xml, tag); return m ? m[0] : ''; };

const nomeCidade = (c) => semAcento(c).toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
export const codigoMunicipio = (cidade, uf) => (MUN[String(uf || '').toUpperCase()] || {})[nomeCidade(cidade)] || null;

// ---------------------------------------------------------------- conferências
const mod11 = (s, pesos) => { let t = 0; for (let i = 0; i < pesos.length; i++) t += +s[i] * pesos[i]; const r = t % 11; return r < 2 ? 0 : 11 - r; };
export function docValido(d) {
  if (/^(\d)\1*$/.test(d)) return false;
  if (d.length === 11) return mod11(d, [10, 9, 8, 7, 6, 5, 4, 3, 2]) === +d[9] && mod11(d, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]) === +d[10];
  if (d.length === 14) return mod11(d, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === +d[12] && mod11(d, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === +d[13];
  return false;
}
// O campo de IE do cliente também guarda RG. Para pessoa física só vale como IE se fechar com o dígito do Pará (produtor rural).
const iePara = (ie) => /^(15|7[5-9])\d{7}$/.test(ie) && mod11(ie, [9, 8, 7, 6, 5, 4, 3, 2]) === +ie[8];
export function gtin(cod) {
  const s = String(cod ?? '').trim(); if (!/^(\d{8}|\d{12,14})$/.test(s) || /^0+$/.test(s)) return 'SEM GTIN';
  const p = s.padStart(14, '0'); let t = 0; for (let i = 0; i < 13; i++) t += +p[i] * (i % 2 ? 1 : 3);
  if ((10 - (t % 10)) % 10 !== +p[13]) return 'SEM GTIN';
  return s.length === 13 && s[0] === '2' ? 'SEM GTIN' : s; // começando com 2 é código interno de loja
}

// ---------------------------------------------------------------- chave
export function digitoChave(c43) { let p = 2; let s = 0; for (let i = 42; i >= 0; i--) { s += +c43[i] * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return r < 2 ? 0 : 11 - r; }
export function montarChave({ uf, dh, cnpj, modelo, serie, numero, tpEmis, cNF }) {
  const c = `${UFS[uf]}${dh.slice(2, 4)}${dh.slice(5, 7)}${digitos(cnpj).padStart(14, '0')}${modelo}${String(serie).padStart(3, '0')}${String(numero).padStart(9, '0')}${tpEmis}${String(cNF).padStart(8, '0')}`;
  return c + digitoChave(c);
}
export function sortearCodigo(numero) { let c; do c = randomInt(1, 99999999); while (c === Number(numero) || /^(\d)\1{7}$/.test(String(c).padStart(8, '0'))); return String(c).padStart(8, '0'); }
/** Data e hora no fuso do Pará, do jeito da SEFAZ: 2026-12-21T10:00:00-03:00 */
export const dataHora = (d = new Date()) => new Date(d.getTime() - 3 * 36e5).toISOString().slice(0, 19) + '-03:00';

// ---------------------------------------------------------------- regras
// divide um valor (frete, desconto...) entre os itens sem perder centavo
function ratear(total, pesos) {
  const t = cent(total); const soma = pesos.reduce((a, b) => a + b, 0); if (!t || !soma) return pesos.map(() => 0);
  let ac = 0; let dado = 0; return pesos.map((p) => { ac += p; const ate = Math.round((t * ac) / soma); const v = ate - dado; dado = ate; return v / 100; });
}
const CSOSN = ['101', '102', '103', '300', '400', '500', '900'];
// cadastro antigo com CST de 2 números vira o CSOSN do Simples
const csosn = (cst) => { const s = digitos(cst); return CSOSN.includes(s) ? s : { '00': '102', 40: '300', 41: '400', 60: '500' }[s.slice(-2)] || s; };
// para outro estado o CFOP troca o 5 pelo 6 (e o 1 pelo 2)
const cfopFora = (c) => (c === '5405' ? '6404' : c.replace(/^5/, '6').replace(/^1/, '2'));
function natureza(c, fora) {
  const f = c.slice(1);
  if (['102', '101', '403', '404', '405'].includes(f) && /^[56]/.test(c)) return `VENDA DE MERCADORIA ${fora ? 'FORA' : 'DENTRO'} DO ESTADO`;
  if (['202', '201', '411', '410'].includes(f)) return /^[56]/.test(c) ? 'DEVOLUCAO DE COMPRA' : 'DEVOLUCAO DE VENDA';
  if (['152', '409'].includes(f)) return 'TRANSFERENCIA DE MERCADORIA';
  if (f === '910') return 'BONIFICACAO, DOACAO OU BRINDE';
  return 'OUTRAS OPERACOES';
}
/** Nota autorizada que passou do prazo de cancelar: a loja faz uma NF-e de entrada com esta natureza (é o que a SEFAZ do Pará já aceita da CP). */
export const ESTORNO = '999-ESTORNO DE NF-E NAO CANCELADA NO PRAZO LEGAL.';
const FRETE = { 'SEM FRETE': '9', EMITENTE: '0', DESTINATARIO: '1', TERCEIROS: '2' };

function icms(i, cfg, consumidor) {
  const o = T('orig', i.origem) + T('CSOSN', i.csosn);
  if (i.csosn === '500') return G('ICMSSN500', o + (consumidor ? D4('pRedBCEfet', 0) + D2('vBCEfet', 0) + D4('pICMSEfet', cfg.icms) + D2('vICMSEfet', 0) : ''));
  if (i.csosn === '101') return G('ICMSSN101', o + D4('pCredSN', cfg.credito_sn) + D2('vCredICMSSN', (i.base * n(cfg.credito_sn)) / 100));
  if (i.csosn === '900') return G('ICMSSN900', o);
  return G('ICMSSN102', o);
}
// Autopeças com PIS/COFINS monofásico: anexo I da Lei 10.485/2002, só os NCM que entram inteiros (os "Ex" e os do anexo II dependem do uso: marcar no produto)
const MONO = ['40161010', '6813', '70071100', '70072100', '70091000', '83012000', '83023000', '84073390', '84073490', '840820', '840991', '840999', '841330', '84148021', '84148022', '841520', '84212300', '84213100', '84314100', '84314200', '84339090', '848310', '84832000', '848330', '848340', '848350', '850520', '85071000', '8511', '851220', '85123000', '851240', '85129000', '85272', '853910', '85443000', '8706', '8707', '8708', '90292010', '90299010', '90303921', '90318040', '9032892', '91040000', '94012000'];
export const ehMonofasico = (ncm, marcado) => !!marcado || MONO.some((p) => digitos(ncm).startsWith(p));
// Monofásico sai com CST 04 (contadora, 23/12/2026). O resto leva CST 49 zerado: no Simples o PIS e a COFINS vão no DAS
const pisCofins = (t, mono) => G(t, mono ? G(t + 'NT', T('CST', '04')) : G(t + 'Outr', T('CST', '49') + D2('vBC', 0) + D4('p' + t, 0) + D2('v' + t, 0)));
/**
 * IBS/CBS de quem é do Simples. 2026: alíquotas de teste (0,1 e 0,9). Janeiro e fevereiro de 2027: não vai na nota, porque as de teste deixam de valer.
 * De 01/03/2027 em diante (Ato Conjunto RFB/CGIBS 7/2026): grupo gTribSN, com a parte do IBS e da CBS dentro do DAS (NT 2026.005).
 */
const INICIO_SN = '2027-03';
export function fasesIBS(dh, fin, ref) {
  const mes = String(dh).slice(0, 7); if (mes < '2027-01') return 'TESTE'; if (mes < INICIO_SN) return '';
  // devolução repete o que a nota de origem tinha; o mês dela está na chave
  return fin === '4' && ref.length === 44 && `20${ref.slice(2, 4)}-${ref.slice(4, 6)}` < INICIO_SN ? '' : 'SIMPLES';
}
const PARTE = { cbs: 0.1533, ibs: 0.0017 }; // repartição do Anexo I em 2027 e 2028, da 1ª à 5ª faixa (LC 214/2025, anexo XVIII)
const ibscbsSN = (i, s) => G('IBSCBS', T('CST', i.cst_ibscbs || '000') + T('cClassTrib', i.cclass || '000001') + G('gTribSN', G('gIBSSN', D4('pIBSSN', s.pI) + D2('vIBSSN', i.vI)) + G('gCBSSN', D4('pCBSSN', s.pC) + D2('vCBSSN', i.vC))));
const ibscbs = (i, cfg) => G('IBSCBS', T('CST', i.cst_ibscbs || '000') + T('cClassTrib', i.cclass || '000001') + G('gIBSCBS', D2('vBC', 0)
  + G('gIBSUF', D4('pIBSUF', cfg.ibs_uf) + D2('vIBSUF', 0)) + G('gIBSMun', D4('pIBSMun', cfg.ibs_mun) + D2('vIBSMun', 0)) + D2('vIBS', 0) + G('gCBS', D4('pCBS', cfg.cbs) + D2('vCBS', 0))));

/**
 * Confere tudo e monta o <infNFe>. Se algo estiver errado, para e diz o que arrumar (nada é enviado).
 * d = { nota, itens, loja, pagamentos:[{tpag,valor,nsu,prazo}], parcelas:[{vencimento,valor}], cfg, ambiente:'1'|'2', dh, numero, serie, cNF, contingencia:{dh,motivo}, resp }
 */
export function montarNota(d) {
  const { nota, loja, cfg, ambiente, dh, numero, serie } = d; const er = []; const m55 = nota.modelo === '55'; const teste = ambiente === '2'; const fin = String(nota.finalidade || '1')[0]; const ref = digitos(nota.chave_ref);
  const fase = cfg.enviar_ibscbs === false ? '' : fasesIBS(dh, fin, ref); const comIBS = fase === 'TESTE'; const comSN = fase === 'SIMPLES'; const das = n(cfg.aliq_sn);
  const sn = { pI: Number((das * PARTE.ibs).toFixed(4)), pC: Number((das * PARTE.cbs).toFixed(4)), ...(fin === '4' ? d.origemSN : null), vI: 0, vC: 0 };

  // loja
  const cnpj = digitos(loja.doc); const ufL = String(loja.uf || '').toUpperCase(); const munL = codigoMunicipio(loja.cidade, ufL);
  if (cnpj.length !== 14 || !docValido(cnpj)) er.push('CNPJ da loja inválido (Empresa).');
  if (!digitos(loja.ie)) er.push('Falta a Inscrição Estadual da loja (Empresa).');
  if (String(loja.crt || '1')[0] !== '1') er.push('A emissão está pronta só para o Simples Nacional (CRT 1).');
  if (!munL) er.push('Cidade da loja não encontrada no IBGE (Empresa).');
  if (!loja.endereco || !loja.bairro || digitos(loja.cep).length !== 8) er.push('Endereço da loja incompleto (Empresa): rua, bairro e CEP.');

  if (fase === 'SIMPLES' && cfg.hibrido) er.push('IBS/CBS no regime regular (híbrido) ainda não sai por aqui. Fale com a Next Level.');
  if (comSN && !(das > 0)) er.push('Falta a alíquota do Simples do mês (Configurações › Fiscal).');

  // cliente
  const doc = digitos(nota.doc); const uf = String(nota.uf || ufL).toUpperCase(); const temEnd = !!(nota.endereco && nota.cidade); const mun = codigoMunicipio(nota.cidade, uf); let dest = ''; let ie = '';
  if (doc && !docValido(doc)) er.push(`${doc.length > 11 ? 'CNPJ' : 'CPF'} do cliente inválido.`);
  if (m55) {
    if (!doc) er.push('A NF-e precisa do CPF ou CNPJ do cliente.');
    if (!limpo(nota.nome, 60)) er.push('Falta o nome do cliente.');
    if (!temEnd || !nota.bairro) er.push('A NF-e precisa do endereço do cliente (rua, bairro e cidade).'); else if (!mun) er.push(`Cidade do cliente não encontrada: ${nota.cidade}/${uf}. Escreva o nome do município, não o da vila.`);
    ie = digitos(nota.ie); if (ie.length < 8 || (doc.length === 11 && !iePara(ie))) ie = '';
  }
  const fora = m55 && uf !== ufL; const consumidor = !ie; // quem não tem IE compra como consumidor final
  if (doc) {
    const cep = digitos(nota.cep); const fone = digitos(nota.fone);
    const ender = temEnd && mun ? G('enderDest', T('xLgr', limpo(nota.endereco, 60)) + T('nro', limpo(nota.numero_end, 60) || 'S/N') + T('xCpl', limpo(nota.complemento, 60)) + T('xBairro', limpo(nota.bairro, 60) || 'CENTRO') + T('cMun', mun) + T('xMun', limpo(nota.cidade, 60)) + T('UF', uf)
      + T('CEP', cep.length === 8 ? cep : '') + T('cPais', '1058') + T('xPais', 'BRASIL') + T('fone', /^\d{10,11}$/.test(fone) ? fone : '')) : '';
    dest = G('dest', T(doc.length === 14 ? 'CNPJ' : 'CPF', doc) + T('xNome', teste ? `NF-E ${TESTE}` : limpo(nota.nome, 60)) + ender + T('indIEDest', ie ? '1' : '9') + T('IE', ie));
  } else if (!m55 && r2(nota.total_nota) >= 10000) er.push('NFC-e de R$ 10.000 ou mais precisa do CPF ou CNPJ do cliente.');

  // itens
  const its = d.itens; if (!its.length) er.push('A nota não tem produto.'); if (its.length > 990) er.push('A nota passa de 990 itens.');
  if (n(nota.valor_st) || n(nota.base_st)) er.push('Nota com ST destacada ainda não sai por aqui. Zere o Valor ST e a Base ST ou fale com a contadora.');
  if (!m55 && n(nota.frete)) er.push('NFC-e não leva frete. Use a NF-e.');
  const brutos = its.map((i) => r2(n(i.qtde) * n(i.valor))); const pesos = brutos.map(cent);
  const desc = ratear(nota.desconto, pesos); const frete = ratear(nota.frete, pesos); const seg = ratear(nota.seguro, pesos); const out = ratear(nota.outros, pesos);
  const dev = fin === '4' && ref.length === 44;
  const soma = { prod: 0, desc: 0, frete: 0, seg: 0, out: 0 }; const cfops = []; const trib = { fed: 0, est: 0, mun: 0 };
  // Lei 12.741: só na venda para quem consome (percentuais aproximados das Configurações)
  const comTrib = consumidor && fin === '1' && ['trib_fed', 'trib_est', 'trib_mun'].some((k) => n(cfg[k]) > 0);
  const det = its.map((i, k) => {
    const nome = `Item ${k + 1} (${i.descricao || i.produto_id})`; const ncm = digitos(i.ncm); const cs = csosn(i.cst || nota.csosn || '102'); const refIt = dev ? G('DFeReferenciado', T('chaveAcesso', ref) + T('nItem', i.item_ref)) : '';
    if (ncm.length !== 8) er.push(`${nome}: NCM ${ncm ? 'errado' : 'em branco'}.`);
    if (!limpo(i.descricao, 120)) er.push(`Item ${k + 1} sem descrição.`);
    if (!(n(i.qtde) > 0) || !(brutos[k] > 0)) er.push(`${nome}: quantidade ou valor zerado.`); else if (desc[k] >= brutos[k]) er.push(`${nome}: desconto maior que o valor.`);
    if (!CSOSN.includes(cs)) er.push(`${nome}: CSOSN ${cs || 'em branco'} não serve para o Simples.`);
    let cfop = digitos(i.cfop) || digitos(nota.cfop) || (cs === '500' ? '5405' : '5102'); if (cfop === '5403' || (cs === '500' && cfop === '5102')) cfop = '5405'; // produto com ST: sempre 5405 (contadora, 23/12/2026)
    if (cfop.length !== 4) er.push(`${nome}: CFOP errado.`); else if (!m55 && cfop[0] !== '5') er.push(`${nome}: CFOP ${cfop} não pode na NFC-e.`);
    if (fora) cfop = cfopFora(cfop); cfops.push(cfop);
    soma.prod += brutos[k]; soma.desc += desc[k]; soma.frete += frete[k]; soma.seg += seg[k]; soma.out += out[k];
    const ean = gtin(i.barras); const und = limpo(i.und, 6).toUpperCase() || 'UN'; const cest = digitos(i.cest); const vUn = n(i.valor).toFixed(10); const anp = digitos(i.anp); const anpD = limpo(i.anp_desc, 95);
    const x = { origem: String(i.origem || '0')[0], csosn: cs, base: r2(brutos[k] - desc[k]), cst_ibscbs: digitos(i.cst_ibscbs), cclass: digitos(i.cclass) }; const vItem = r2(brutos[k] - desc[k] + frete[k] + seg[k] + out[k]); const mono = ehMonofasico(ncm, i.monofasico);
    if (comSN) { x.vI = r2((vItem * sn.pI) / 100); x.vC = r2((vItem * sn.pC) / 100); sn.vI += x.vI; sn.vC += x.vC; }
    const tr = comTrib ? ['fed', 'est', 'mun'].map((e) => { const v = r2((vItem * n(cfg['trib_' + e])) / 100); trib[e] += v; return v; }).reduce((a, b) => a + b, 0) : 0;
    const prod = T('cProd', limpo(i.codigo, 60) || String(i.produto_id ?? k + 1)) + T('cEAN', ean) + T('xProd', teste && !m55 && k === 0 ? `NOTA FISCAL ${TESTE}` : limpo(i.descricao, 120)) + T('NCM', ncm) + T('CEST', cest.length === 7 ? cest : '') + T('CFOP', cfop)
      + T('uCom', und) + D4('qCom', i.qtde) + T('vUnCom', vUn) + D2('vProd', brutos[k]) + T('cEANTrib', ean) + T('uTrib', und) + D4('qTrib', i.qtde) + T('vUnTrib', vUn)
      + (frete[k] ? D2('vFrete', frete[k]) : '') + (seg[k] ? D2('vSeg', seg[k]) : '') + (desc[k] ? D2('vDesc', desc[k]) : '') + (out[k] ? D2('vOutro', out[k]) : '') + T('indTot', '1') + (comSN ? T('cAtivSN', /^[56](15|910)/.test(cfop) ? '90' : '01') : '')
      + (anp.length === 9 && anpD ? G('comb', T('cProdANP', anp) + T('descANP', anpD) + T('UFCons', uf)) : '');
    const imp = (comTrib ? D2('vTotTrib', tr) : '') + G('ICMS', icms(x, cfg, consumidor)) + (m55 ? G('IPI', T('cEnq', '999') + G('IPINT', T('CST', '53'))) : '') + pisCofins('PIS', mono) + pisCofins('COFINS', mono) + (comIBS ? ibscbs(x, cfg) : comSN ? ibscbsSN(x, sn) : '');
    return `<det nItem="${k + 1}">${G('prod', prod)}${G('imposto', imp)}${comIBS || comSN ? D2('vItem', vItem) : ''}${refIt}</det>`;
  }).join('');
  const total = r2(soma.prod - soma.desc + soma.frete + soma.seg + soma.out);
  if (its.length && cent(total) !== cent(nota.total_nota)) er.push(`O total da nota (${n(nota.total_nota).toFixed(2)}) não bate com a soma dos itens (${total.toFixed(2)}).`);

  // finalidade
  const c0 = cfops[0] || ''; const entrada = /^[12]/.test(c0); const natOp = limpo(nota.natureza, 60) || natureza(c0, fora);
  if (cfops.some((c) => /^[12]/.test(c) !== entrada)) er.push('A nota mistura CFOP de entrada e de saída.');
  if (!m55 && fin !== '1') er.push('A NFC-e só pode ter finalidade normal.');
  if (fin === '4' && ref.length !== 44) er.push('Nota de devolução precisa da chave da nota de origem (44 números).');
  if (m55 && fin !== '4' && entrada) er.push('CFOP de entrada só na nota de devolução (finalidade 4).');

  // pagamento
  const semPag = fin === '3' || fin === '4' || /^[56](15|910)/.test(c0); let pag;
  if (semPag) pag = G('detPag', T('tPag', '90') + D2('vPag', 0));
  else {
    const pg = (d.pagamentos || []).filter((p) => n(p.valor) > 0); const pago = r2(pg.reduce((a, p) => a + n(p.valor), 0));
    if (!pg.length) er.push('Falta a forma de pagamento.');
    else if (cent(pago) < cent(total)) er.push(`Os pagamentos (${pago.toFixed(2)}) são menores que a nota (${total.toFixed(2)}).`);
    else if (cent(pago) > cent(total) && !pg.some((p) => p.tpag === '01')) er.push(`Os pagamentos (${pago.toFixed(2)}) são maiores que a nota (${total.toFixed(2)}).`);
    pag = pg.map((p) => {
      const t = /^\d\d$/.test(p.tpag || '') ? p.tpag : '99'; const nsu = limpo(p.nsu, 20);
      // tpIntegra 2 = maquininha que não conversa com o sistema, que é o caso da Stone aqui
      const card = ['03', '04', '17'].includes(t) ? G('card', T('tpIntegra', '2') + T('cAut', /^\d{4,20}$/.test(nsu) ? nsu : '')) : '';
      return G('detPag', T('indPag', p.prazo ? '1' : '0') + T('tPag', t) + T('xPag', t === '99' ? limpo(p.descricao, 60) || 'OUTROS' : '') + D2('vPag', p.valor) + card);
    }).join('') + (cent(pago) > cent(total) ? D2('vTroco', pago - total) : '');
  }
  // parcelas; parcela única no mesmo dia é venda à vista e a SEFAZ recusa a cobrança (rejeição 853)
  const parc = m55 && !semPag ? (d.parcelas || []).filter((p) => n(p.valor) > 0).sort((a, b) => (a.vencimento < b.vencimento ? -1 : 1)) : []; const somaP = r2(parc.reduce((a, p) => a + n(p.valor), 0)); const dia = dh.slice(0, 10);
  const cobrar = parc.length && cent(somaP) <= cent(total) && !parc.some((p) => p.vencimento < dia) && !(parc.length === 1 && parc[0].vencimento === dia);
  const cobr = cobrar ? G('cobr', G('fat', T('nFat', String(numero).padStart(9, '0')) + D2('vOrig', somaP) + D2('vDesc', 0) + D2('vLiq', somaP)) + parc.map((p, k) => G('dup', T('nDup', String(k + 1).padStart(3, '0')) + T('dVenc', p.vencimento) + D2('vDup', p.valor))).join('')) : '';
  // transporte
  const mf = m55 ? FRETE[nota.tipo_frete || 'SEM FRETE'] || '9' : '9';
  const vol = m55 && (n(nota.volumes) || n(nota.peso)) ? G('vol', T('qVol', n(nota.volumes) ? String(Math.round(n(nota.volumes))) : '') + T('pesoB', n(nota.peso) ? n(nota.peso).toFixed(3) : '')) : '';
  const transp = G('transp', T('modFrete', mf) + (mf !== '9' ? G('transporta', T('xNome', limpo(nota.transportadora, 60))) : '') + vol);
  if (er.length) throw new ErroNota(er);

  const tpEmis = d.contingencia ? '9' : '1'; const chave = montarChave({ uf: ufL, dh, cnpj, modelo: nota.modelo, serie, numero, tpEmis, cNF: d.cNF });
  const ide = G('ide', T('cUF', UFS[ufL]) + T('cNF', d.cNF) + T('natOp', natOp) + T('mod', nota.modelo) + T('serie', serie) + T('nNF', numero) + T('dhEmi', dh) + T('dhSaiEnt', m55 ? dh : '') + T('tpNF', entrada ? '0' : '1') + T('idDest', fora ? '2' : '1') + T('cMunFG', munL)
    + T('tpImp', m55 ? '1' : '4') + T('tpEmis', tpEmis) + T('cDV', chave[43]) + T('tpAmb', ambiente) + T('finNFe', fin) + T('indFinal', consumidor ? '1' : '0') + T('indPres', '1') + T('procEmi', '0') + T('verProc', VERSAO)
    + (d.contingencia ? T('dhCont', d.contingencia.dh) + T('xJust', limpo(d.contingencia.motivo, 256)) : ''));
  const foneL = digitos(loja.telefone);
  const emit = G('emit', T('CNPJ', cnpj) + T('xNome', limpo(loja.razao, 60)) + T('xFant', limpo(loja.fantasia, 60)) + G('enderEmit', T('xLgr', limpo(loja.endereco, 60)) + T('nro', limpo(loja.numero, 60) || 'S/N') + T('xCpl', limpo(loja.complemento, 60)) + T('xBairro', limpo(loja.bairro, 60)) + T('cMun', munL) + T('xMun', limpo(loja.cidade, 60))
    + T('UF', ufL) + T('CEP', digitos(loja.cep)) + T('cPais', '1058') + T('xPais', 'BRASIL') + T('fone', /^\d{10,11}$/.test(foneL) ? foneL : '')) + T('IE', digitos(loja.ie)) + T('CRT', '1'));
  const zero = (l) => l.map((t) => D2(t, 0)).join('');
  const tot = G('total', G('ICMSTot', zero(['vBC', 'vICMS', 'vICMSDeson', 'vFCP', 'vBCST', 'vST', 'vFCPST', 'vFCPSTRet']) + D2('vProd', soma.prod) + D2('vFrete', soma.frete) + D2('vSeg', soma.seg) + D2('vDesc', soma.desc) + zero(['vII', 'vIPI', 'vIPIDevol', 'vPIS', 'vCOFINS']) + D2('vOutro', soma.out) + D2('vNF', total) + (comTrib ? D2('vTotTrib', trib.fed + trib.est + trib.mun) : ''))
    + (comIBS ? G('IBSCBSTot', D2('vBCIBSCBS', 0)) + D2('vNFTot', total) : comSN ? G('IBSCBSTot', D2('vBCIBSCBS', 0) + G('gTribSN', D2('vIBSSN', sn.vI) + D2('vCBSSN', sn.vC))) + D2('vNFTot', total) : ''));
  const real = (v) => r2(v).toFixed(2).replace('.', ',');
  const tributos = comTrib ? `VALOR APROXIMADO DOS TRIBUTOS: FEDERAL R$ ${real(trib.fed)}, ESTADUAL R$ ${real(trib.est)}, MUNICIPAL R$ ${real(trib.mun)} (LEI 12.741/2012)` : '';
  const obs = [nota.venda_id ? `PEDIDO: ${nota.venda_id}` : '', ...String(nota.obs || '').split('\n'), tributos, 'DOCUMENTO EMITIDO POR ME OU EPP OPTANTE PELO SIMPLES NACIONAL. NAO GERA DIREITO A CREDITO FISCAL DE IPI.'].map((x) => limpo(x, 2000)).filter(Boolean).join(' | ').slice(0, 5000).trim();
  const rc = digitos((d.resp || {}).cnpj); const resp = docValido(rc) ? G('infRespTec', T('CNPJ', rc) + T('xContato', limpo(d.resp.contato, 60)) + T('email', limpo(d.resp.email, 60)) + T('fone', digitos(d.resp.fone))) : '';
  const inf = `<infNFe xmlns="${NS}" Id="NFe${chave}" versao="4.00">${ide}${emit}${dest}${det}${tot}${transp}${cobr}${G('pag', pag)}${G('infAdic', T('infAdFisco', natOp === ESTORNO ? 'ESTORNO DE NF-E/NFC-E NAO CANCELADA NO PRAZO LEGAL' : '') + T('infCpl', obs))}${resp}</infNFe>`;
  return { chave, inf, total, tributos, doc, dia: dh.slice(8, 10) };
}

// ---------------------------------------------------------------- assinatura (XMLDSig, RSA-SHA1, igual às notas de hoje)
const sha1 = (s, f = 'base64') => createHash('sha1').update(s, 'utf8').digest(f);
const rsaSha1 = (s, chave) => createSign('RSA-SHA1').update(s, 'utf8').sign(chave, 'base64');
const semNs = (s) => s.replace(` xmlns="${NS}"`, '');
/** texto = o elemento já na forma canônica, com o xmlns dentro da própria tag. */
export function assinar(texto, id, cert) {
  const vazio = (t, alg) => `<${t} Algorithm="${alg}"></${t}>`;
  const info = vazio('CanonicalizationMethod', C14N) + vazio('SignatureMethod', DS + 'rsa-sha1')
    + `<Reference URI="#${id}"><Transforms>${vazio('Transform', DS + 'enveloped-signature')}${vazio('Transform', C14N)}</Transforms>${vazio('DigestMethod', DS + 'sha1')}<DigestValue>${sha1(texto)}</DigestValue></Reference>`;
  const valor = rsaSha1(`<SignedInfo xmlns="${DS}">${info}</SignedInfo>`, cert.chave);
  return `<Signature xmlns="${DS}"><SignedInfo>${info}</SignedInfo><SignatureValue>${valor}</SignatureValue><KeyInfo><X509Data><X509Certificate>${cert.x509}</X509Certificate></X509Data></KeyInfo></Signature>`;
}

// ---------------------------------------------------------------- QR Code da NFC-e
const QR = { 1: 'https://appnfc.sefa.pa.gov.br/portal/view/consultas/nfce/nfceForm.seam', 2: 'https://appnfc.sefa.pa.gov.br/portal-homologacao/view/consultas/nfce/nfceForm.seam' };
export const URL_CHAVE = 'www.sefa.pa.gov.br/nfce/consulta';
/** Com CSC usa a versão 2 (a mesma do Noturno). Sem CSC usa a versão 3, que não precisa dele: na contingência é assinada pelo certificado. */
export function qrCode({ chave, ambiente, contingencia, dia, total, doc, digest, csc, cscId, cert }) {
  const v = n(total).toFixed(2); let p;
  if (csc) {
    const id = String(Number(cscId) || 1); p = contingencia ? [chave, 2, ambiente, dia, v, Buffer.from(digest, 'utf8').toString('hex'), id].join('|') : [chave, 2, ambiente, id].join('|');
    p += '|' + sha1(p + csc, 'hex').toUpperCase();
  } else if (contingencia) { p = [chave, 3, ambiente, dia, v, doc ? (doc.length === 14 ? 1 : 2) : '', doc || ''].join('|'); p += '|' + rsaSha1(p, cert.chave); } else p = [chave, 3, ambiente].join('|');
  return `${QR[ambiente]}?p=${p}`;
}

/** <NFe> pronta para enviar, com os dados que vão para o banco e para a impressão. */
export function notaAssinada(d, cert, { csc, cscId } = {}) {
  const m = montarNota(d); const ass = assinar(m.inf, 'NFe' + m.chave, cert); const digest = ler(ass, 'DigestValue'); let supl = ''; let qrcode = '';
  if (d.nota.modelo === '65') { qrcode = qrCode({ ...m, ambiente: d.ambiente, contingencia: !!d.contingencia, digest, csc, cscId, cert }); supl = G('infNFeSupl', T('qrCode', qrcode) + T('urlChave', URL_CHAVE)); }
  return { chave: m.chave, total: m.total, tributos: m.tributos, qrcode, digest, xml: `<NFe xmlns="${NS}">${semNs(m.inf)}${supl}${ass}</NFe>` };
}

// ---------------------------------------------------------------- mensagens
export const loteNota = (xml, id) => `<enviNFe xmlns="${NS}" versao="4.00"><idLote>${id}</idLote><indSinc>1</indSinc>${xml}</enviNFe>`;
export const consultaChave = (chave, amb) => `<consSitNFe xmlns="${NS}" versao="4.00"><tpAmb>${amb}</tpAmb><xServ>CONSULTAR</xServ><chNFe>${chave}</chNFe></consSitNFe>`;
export const consultaRecibo = (rec, amb) => `<consReciNFe xmlns="${NS}" versao="4.00"><tpAmb>${amb}</tpAmb><nRec>${rec}</nRec></consReciNFe>`;
export const consultaStatus = (uf, amb) => `<consStatServ xmlns="${NS}" versao="4.00"><tpAmb>${amb}</tpAmb><cUF>${UFS[uf]}</cUF><xServ>STATUS</xServ></consStatServ>`;
const USO_CCE = 'A Carta de Correcao e disciplinada pelo paragrafo 1o-A do art. 7o do Convenio S/N, de 15 de dezembro de 1970 e pode ser utilizada para regularizacao de erro ocorrido na emissao de documento fiscal, desde que o erro nao esteja relacionado com: I - as variaveis que determinam o valor do imposto tais como: base de calculo, aliquota, diferenca de preco, quantidade, valor da operacao ou da prestacao; II - a correcao de dados cadastrais que implique mudanca do remetente ou do destinatario; III - a data de emissao ou de saida.';
/** tipo: 'cancelar' ou 'corrigir' (carta de correção) */
export function evento({ tipo, chave, cnpj, ambiente, seq = 1, dh, protocolo, motivo, texto }, cert) {
  const tp = tipo === 'cancelar' ? '110111' : '110110'; const id = `ID${tp}${chave}${String(seq).padStart(2, '0')}`;
  const det = tipo === 'cancelar' ? T('descEvento', 'Cancelamento') + T('nProt', protocolo) + T('xJust', limpo(motivo, 255)) : T('descEvento', 'Carta de Correcao') + T('xCorrecao', limpo(texto, 1000)) + T('xCondUso', USO_CCE);
  const inf = `<infEvento xmlns="${NS}" Id="${id}">${T('cOrgao', chave.slice(0, 2))}${T('tpAmb', ambiente)}${T('CNPJ', cnpj)}${T('chNFe', chave)}${T('dhEvento', dh)}${T('tpEvento', tp)}${T('nSeqEvento', seq)}${T('verEvento', '1.00')}<detEvento versao="1.00">${det}</detEvento></infEvento>`;
  const ev = `<evento xmlns="${NS}" versao="1.00">${semNs(inf)}${assinar(inf, id, cert)}</evento>`;
  return { ev, envio: `<envEvento xmlns="${NS}" versao="1.00"><idLote>${Date.now()}</idLote>${ev}</envEvento>` };
}
export function inutilizacao({ uf, ano, cnpj, modelo, serie, numero, ambiente, motivo }, cert) {
  const nn = String(numero).padStart(9, '0'); const id = `ID${UFS[uf]}${ano}${cnpj}${modelo}${String(serie).padStart(3, '0')}${nn}${nn}`;
  const inf = `<infInut xmlns="${NS}" Id="${id}">${T('tpAmb', ambiente)}${T('xServ', 'INUTILIZAR')}${T('cUF', UFS[uf])}${T('ano', ano)}${T('CNPJ', cnpj)}${T('mod', modelo)}${T('serie', serie)}${T('nNFIni', numero)}${T('nNFFin', numero)}${T('xJust', limpo(motivo, 255))}</infInut>`;
  return `<inutNFe xmlns="${NS}" versao="4.00">${semNs(inf)}${assinar(inf, id, cert)}</inutNFe>`;
}
const CAB = '<?xml version="1.0" encoding="UTF-8"?>';
/** Arquivo que a loja guarda por 5 anos: a nota junto com o protocolo da SEFAZ. */
export const xmlAutorizado = (nfe, prot) => `${CAB}<nfeProc xmlns="${NS}" versao="4.00">${nfe}${semNs(prot)}</nfeProc>`;
export const xmlEvento = (ev, ret) => `${CAB}<procEventoNFe xmlns="${NS}" versao="1.00">${ev}${semNs(ret)}</procEventoNFe>`;
export const xmlInutilizado = (ped, ret) => `${CAB}<procInutNFe xmlns="${NS}" versao="4.00">${ped}${semNs(ret)}</procInutNFe>`;
