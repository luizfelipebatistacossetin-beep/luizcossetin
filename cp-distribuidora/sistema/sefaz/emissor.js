// Emissão direta na SEFAZ, do servidor da loja, com o certificado da empresa (sem emissor pago).
// Cada envio tem 3 partes: 1) grava a nota já assinada, com número e chave; 2) fala com a SEFAZ; 3) grava a resposta.
// Assim, se cair a luz ou a internet no meio, a nota não se perde nem sai duas vezes.
import { hoje, q, um, ins, upd, lerConfig, registrar } from '../public/core/base.js';
import { exigeNota } from '../public/core/acoes.js';
import { n } from '../public/core/esquema.js';
import { abrirCertificado } from './certificado.js';
import { criarEnvio, FalhaRede } from './envio.js';
import * as X from './xml.js';

const { ErroNota, ler, bloco, digitos } = X;
const AUTORIZADA = ['100', '150']; const CANCELADA = ['101', '151', '155']; const DENEGADA = ['110', '301', '302', '303']; const FORA_DO_AR = ['108', '109'];
const DICA = {
  501: 'Passou do prazo de cancelar. Use o botão Estornar: ele cria a NF-e de estorno.', 539: 'Esse número já foi usado por outro sistema. Confira o próximo número em Configurações › Fiscal e envie de novo.',
  280: 'Confira o certificado digital.', 281: 'O certificado digital venceu.', 407: 'A SEFAZ não aceitou o QR Code. Confira o CSC no config.cmd do servidor.', 462: 'O número do CSC não existe na SEFAZ. Confira no config.cmd.', 464: 'O CSC está errado. Confira no config.cmd.', 463: 'O CSC foi revogado. Peça um novo para a contadora.',
  703: 'O relógio do servidor está adiantado. Acerte a hora do Windows.', 704: 'O relógio do servidor está atrasado. Acerte a hora do Windows.', 972: 'Falta o responsável técnico (RESP_CNPJ no config.cmd).',
};
const frase = (stat, motivo) => `${stat} - ${motivo}${DICA[stat] ? `\n${DICA[stat]}` : ''}`;
const recusa = (stat, motivo) => new ErroNota(`A SEFAZ não aceitou: ${frase(stat, motivo)}`);
const nomeNota = (m) => (m === '65' ? 'NFC-e' : 'NF-e');

/** Lê as variáveis do config.cmd. Sem o arquivo do certificado devolve null: o sistema continua só simulando a nota. */
export function configDoAmbiente(env) {
  if (!env.NFE_CERTIFICADO) return null;
  return {
    ambiente: /^prod/i.test(env.NFE_AMBIENTE || '') ? '1' : '2', arquivo: env.NFE_CERTIFICADO, senha: env.NFE_SENHA || '', csc: (env.NFCE_CSC || '').trim(), cscId: (env.NFCE_CSC_ID || '').trim(),
    resp: { cnpj: env.RESP_CNPJ, contato: env.RESP_CONTATO, email: env.RESP_EMAIL, fone: env.RESP_FONE },
  };
}

export function criarEmissor(db, op) {
  if (!op) return null;
  const amb = op.ambiente; const relogio = op.relogio || (() => new Date()); const espera = op.pausa || ((ms) => new Promise((ok) => setTimeout(ok, ms)));
  let cert = null; let erroCert = ''; let enviar = op.enviar;
  try { cert = op.cert || abrirCertificado(op.arquivo, op.senha); enviar = enviar || criarEnvio(cert, op.rede); } catch (e) { erroCert = e.message; }
  const ocupadas = new Set(); // notas sendo enviadas agora
  const pronto = () => { if (erroCert) throw new ErroNota(`Certificado digital: ${erroCert}`); if (cert.validade < relogio()) throw new ErroNota('O certificado digital venceu. Instale o novo no servidor.'); };
  const agoraSefaz = () => X.dataHora(relogio());

  // ------------------------------------------------------------ 1ª parte: montar e gravar
  async function dadosDaNota(t, ctx, reg) {
    const loja = await um(t, 'select * from loja where id=:id', { id: reg.loja_id });
    const cnpj = digitos(loja.doc); if (cert.cnpj && cert.cnpj.slice(0, 8) !== cnpj.slice(0, 8)) throw new ErroNota('O certificado digital é de outra empresa (CNPJ diferente do cadastro da loja).');
    const itens = await q(t, `select i.*, p.barras, p.cest, p.origem, p.ref_original codigo, p.cst_ibscbs, p.cclass, p.monofasico, p.anp, p.anp_desc from nota_item i left join produto p on p.id=i.produto_id where i.pai_id=:id order by i.ordem, i.id`, { id: reg.id });
    let pagamentos = []; let parcelas = []; const total = n(reg.total_nota);
    if (reg.venda_id) {
      const v = await um(t, 'select pagamentos, nsu from venda where id=:id', { id: reg.venda_id }); let l = []; try { l = JSON.parse((v && v.pagamentos) || '[]') || []; } catch { l = []; }
      for (const p of l) { const f = await um(t, 'select tipo, dfe from forma where id=:id', { id: p.forma_id }); pagamentos.push({ tpag: (f && f.dfe || '').slice(0, 2), descricao: p.descricao, valor: n(p.valor), prazo: (f || p).tipo === 'PRAZO', nsu: v.nsu }); }
      // nota mexida depois da venda, com um pagamento só: vale o total da nota
      if (pagamentos.length === 1) pagamentos[0].valor = total;
      if (pagamentos.some((p) => p.prazo)) parcelas = await q(t, "select vencimento, valor from receber where venda_id=:id and coalesce(situacao,'')<>'CANCELADO' and coalesce(tipo_doc,'')<>'CARTAO' order by vencimento, id", { id: reg.venda_id });
    }
    if (!pagamentos.length && reg.forma_id) { const f = await um(t, 'select * from forma where id=:id', { id: reg.forma_id }); if (f) pagamentos = [{ tpag: (f.dfe || '').slice(0, 2), descricao: f.descricao, valor: total, prazo: f.tipo === 'PRAZO' }]; }
    // devolução repete a alíquota do IBS/CBS que saiu na nota de origem
    const o = digitos(reg.chave_ref).length === 44 ? await um(t, "select substring(xml from '<pIBSSN>([0-9.]+)<') i, substring(xml from '<pCBSSN>([0-9.]+)<') c from xml_doc where chave=:c and tipo in ('SAIDA','ENTRADA') limit 1", { c: digitos(reg.chave_ref) }) : null;
    const origemSN = o && o.c ? { pI: n(o.i), pC: n(o.c) } : null;
    return { loja, itens, pagamentos, origemSN, parcelas: parcelas.map((p) => ({ vencimento: String(p.vencimento).slice(0, 10), valor: p.valor })) };
  }

  async function montar(t, ctx, reg, { contingencia, motivo } = {}) {
    pronto();
    const d = await dadosDaNota(t, ctx, reg); const m55 = reg.modelo === '55';
    // a linha das configurações fica travada até gravar: dois caixas nunca pegam o mesmo número
    await q(t, "insert into config(chave,valor) values('geral','{}'::jsonb) on conflict(chave) do nothing", {});
    const cfg = { ...ctx.cfg, ...((await um(t, "select valor from config where chave='geral' for update", {})) || { valor: {} }).valor };
    const chaveNum = (m55 ? 'prox_nfe' : 'prox_nfce') + (amb === '2' ? '_teste' : ''); const mesma = reg.numero && reg.ambiente === amb;
    const serie = mesma ? n(reg.serie) : n(m55 ? cfg.serie_nfe : cfg.serie_nfce) || 1; let numero = mesma ? n(reg.numero) : n(cfg[chaveNum]);
    if (!mesma) {
      if (numero < 1) { if (amb === '1') throw new ErroNota(`Preencha o próximo número da ${nomeNota(reg.modelo)} em Configurações › Fiscal.`); numero = 1; }
      while (await um(t, "select 1 from nota where modelo=:m and serie=:s and numero=:k and ambiente=:a and id<>:id union all select 1 from nota_pendente where modelo=:m and serie=:s and numero=:k and ambiente=:a limit 1", { m: reg.modelo, s: serie, k: numero, a: amb, id: reg.id })) numero += 1;
    }
    const agora = agoraSefaz(); const jaCont = mesma && !!reg.cont_dh; const cont = contingencia || jaCont;
    // nota que já saiu em contingência guarda a hora em que foi entregue ao cliente
    const dh = jaCont ? reg.dh_emi : agora; const cont_dh = jaCont ? reg.cont_dh : cont ? agora : null; const cont_motivo = jaCont ? reg.cont_motivo : cont ? motivo || 'SEM CONEXAO COM A SEFAZ' : null;
    const cnf = (mesma && reg.cnf) || X.sortearCodigo(numero);
    const nota = X.notaAssinada({ nota: reg, ...d, numero, serie, cNF: cnf, dh, ambiente: amb, contingencia: cont ? { dh: cont_dh, motivo: cont_motivo } : null, resp: op.resp, cfg: { icms: n(cfg.icms), ibs_uf: n(cfg.ibs_uf), ibs_mun: n(cfg.ibs_mun), cbs: n(cfg.cbs), enviar_ibscbs: cfg.enviar_ibscbs, credito_sn: n(cfg.credito_sn), aliq_sn: n(cfg.aliq_sn) || n(cfg.simples), hibrido: /^REGIME REGULAR/.test(cfg.regime_ibscbs || ''), trib_fed: n(cfg.trib_fed), trib_est: n(cfg.trib_est), trib_mun: n(cfg.trib_mun) } }, cert, { csc: op.csc, cscId: op.cscId });
    const muda = { situacao: cont ? 'CONTINGENCIA' : 'PROCESSANDO', numero, serie, chave: nota.chave, ambiente: amb, cnf, dh_emi: dh, emissao: dh.slice(0, 10), cont_dh, cont_motivo, qrcode: nota.qrcode || null, tributos: nota.tributos || null, pagos: JSON.stringify(d.pagamentos.map((p) => ({ descricao: p.descricao, valor: p.valor }))), protocolo: null, autorizado_em: null, retorno: cont ? 'Saiu sem internet. O sistema envia sozinho quando a SEFAZ voltar.' : 'Enviando para a SEFAZ...' };
    await upd(t, 'nota', reg.id, muda);
    await q(t, 'insert into nota_xml(nota_id,xml) values(:i,:x) on conflict(nota_id) do update set xml=excluded.xml, quando=now()', { i: reg.id, x: nota.xml });
    if (!mesma) await q(t, "insert into config(chave,valor) values('geral',:v::jsonb) on conflict(chave) do update set valor=config.valor||excluded.valor", { v: JSON.stringify({ [chaveNum]: numero + 1 }) });
    if (reg.venda_id) await upd(t, 'venda', reg.venda_id, { nota_num: String(numero) });
    return { ...reg, ...muda, xml: nota.xml, digest: nota.digest, cont: !!cont, novaCont: !!contingencia && !jaCont, ctx };
  }

  // ------------------------------------------------------------ 2ª parte: falar com a SEFAZ
  const lerProt = (r) => { const prot = bloco(r, 'protNFe'); return prot ? { stat: ler(prot, 'cStat'), motivo: ler(prot, 'xMotivo'), prot } : { stat: ler(r, 'cStat'), motivo: ler(r, 'xMotivo') }; };
  async function autorizar(p) {
    let r = await enviar('autorizar', p.modelo, p.ambiente, X.loteNota(p.xml, String(relogio().getTime()).slice(0, 15))); const rec = ler(r, 'nRec');
    for (let k = 0; k < 6 && !bloco(r, 'protNFe') && ['103', '105'].includes(ler(r, 'cStat')) && rec; k++) { await espera(2000); r = await enviar('recibo', p.modelo, p.ambiente, X.consultaRecibo(rec, p.ambiente)); }
    if (['103', '105'].includes(ler(r, 'cStat')) && !bloco(r, 'protNFe')) throw new FalhaRede('A SEFAZ ainda está processando.', true);
    return lerProt(r);
  }
  async function consultar(p) {
    const r = await enviar('consultar', p.modelo, p.ambiente, X.consultaChave(p.chave, p.ambiente)); const stat = ler(r, 'cStat');
    const cancel = CANCELADA.includes(stat) || /<tpEvento>110111<\/tpEvento>/.test(r); return { stat, motivo: ler(r, 'xMotivo'), prot: bloco(r, 'protNFe'), cancelada: cancel };
  }
  /** Tenta enviar. Nunca deixa dúvida: se a resposta se perdeu, consulta a chave antes de mandar de novo. */
  async function tentar(p) {
    const falha = (e) => { if (!e.rede) throw e; return { falha: e }; }; let r;
    try { r = await autorizar(p); } catch (e) { r = falha(e); }
    if (r.falha && r.falha.enviado) {
      try { const c = await consultar(p); if (AUTORIZADA.includes(c.stat)) return c; if (c.stat === '217') r = await autorizar(p).catch(falha); } catch (e) { falha(e); }
    }
    // 204 = a SEFAZ já tem esta mesma nota
    if (r.stat === '204') { const c = await consultar(p).catch(falha); if (c.falha) return { falha: new FalhaRede(c.falha.message, true) }; return c.cancelada ? { ...c, stat: '101' } : c; }
    return r;
  }

  // ------------------------------------------------------------ 3ª parte: gravar a resposta
  const guardarXml = (t, p, tipo, xml, data) => (p.ambiente === '1' ? q(t, 'insert into xml_doc(loja_id,tipo,modelo,chave,doc_id,data,xml) values(:l,:t,:m,:c,:i,:d,:x) on conflict(chave,tipo) do update set xml=excluded.xml, doc_id=excluded.doc_id', { l: p.loja_id, t: tipo, m: p.modelo, c: p.chave, i: p.id, d: data || String(p.dh_emi).slice(0, 10), x: xml }) : null);
  const anotar = (t, p, oque, msg) => registrar(t, p.ctx, oque, p.modelo === '65' ? 'nfce' : 'nfe', p.id, String(msg).slice(0, 400));
  async function gravarAutorizada(p, prot) {
    if (ler(prot, 'chNFe') !== p.chave) throw new ErroNota('A SEFAZ respondeu sobre outra nota. Clique em Consultar.');
    const dig = ler(prot, 'digVal'); const meu = p.digest || ler(p.xml, 'DigestValue');
    if (dig && dig !== meu) { await db.tx((t) => upd(t, 'nota', p.id, { retorno: 'A SEFAZ tem outra versão desta nota. Chame o suporte.' })); throw new ErroNota('A SEFAZ já tem esta nota com dados diferentes. Chame o suporte antes de mexer.'); }
    const nProt = ler(prot, 'nProt'); const quando = ler(prot, 'dhRecbto');
    await db.tx(async (t) => {
      await upd(t, 'nota', p.id, { situacao: 'ENVIADO', protocolo: nProt, autorizado_em: quando, retorno: `${ler(prot, 'cStat')} - ${ler(prot, 'xMotivo')}` });
      const xml = X.xmlAutorizado(p.xml, prot); await q(t, 'update nota_xml set xml=:x where nota_id=:i', { x: xml, i: p.id }); await guardarXml(t, p, 'SAIDA', xml);
      await anotar(t, p, 'NOTA AUTORIZADA', `${p.numero} protocolo ${nProt}`);
    });
    return { msg: `${nomeNota(p.modelo)} ${p.numero} autorizada pela SEFAZ.${p.ambiente === '2' ? ' (TESTE, sem valor fiscal)' : ''}`, imprimir: true, autorizada: true };
  }
  const gravarCancelada = (p, retorno, xml) => db.tx(async (t) => {
    await upd(t, 'nota', p.id, { situacao: 'CANCELADO', retorno }); if (p.venda_id) await upd(t, 'venda', p.venda_id, { nota_num: null });
    if (xml) await guardarXml(t, p, 'CANCELAMENTO', xml, hoje()); await anotar(t, p, 'NOTA CANCELADA', `${p.numero} ${retorno}`);
  });

  async function transmitir(p) {
    if (ocupadas.has(p.id)) throw new ErroNota('Esta nota já está sendo enviada. Aguarde.'); ocupadas.add(p.id);
    try {
      const r = await tentar(p); const fora = r.falha || FORA_DO_AR.includes(r.stat);
      if (!fora) {
        if (AUTORIZADA.includes(r.stat) && r.prot) return await gravarAutorizada(p, r.prot);
        if (r.stat === '101') { await gravarCancelada(p, 'A nota já estava cancelada na SEFAZ.'); throw new ErroNota('Esta nota já estava cancelada na SEFAZ.'); }
        const negada = DENEGADA.includes(r.stat); const texto = `${r.stat} - ${r.motivo}`;
        // recusada: volta para EM ABERTO com o mesmo número, para arrumar e enviar de novo
        await db.tx(async (t) => { await upd(t, 'nota', p.id, { situacao: negada ? 'DENEGADO' : 'EM ABERTO', retorno: texto, ...(r.stat === '539' ? { numero: null, chave: null, cnf: null } : {}) }); await anotar(t, p, 'NOTA RECUSADA', `${p.numero} ${texto}`); });
        throw recusa(r.stat, r.motivo);
      }
      const duvida = !!(r.falha && r.falha.enviado); const porque = r.falha ? r.falha.message : r.motivo;
      if (p.modelo === '55') {
        await db.tx((t) => upd(t, 'nota', p.id, duvida ? { situacao: 'PROCESSANDO', retorno: 'A resposta da SEFAZ se perdeu. O sistema confere sozinho.' } : { situacao: 'EM ABERTO', retorno: `Não foi enviada: ${porque}` }));
        throw new ErroNota(duvida ? 'A internet caiu no meio do envio. O sistema vai conferir sozinho se a SEFAZ recebeu. Não faça outra nota.' : `Sem conexão com a SEFAZ (${porque}). A NF-e não foi enviada. Tente de novo daqui a pouco.`);
      }
      if (p.cont) { await db.tx((t) => upd(t, 'nota', p.id, { situacao: 'CONTINGENCIA', retorno: `Ainda não foi enviada: ${porque}` })); return { msg: `NFC-e ${p.numero} continua em contingência. O sistema envia sozinho.`, semRede: true }; }
      return await emContingencia(p, duvida);
    } finally { ocupadas.delete(p.id); }
  }
  // NFC-e sem internet: sai na hora em contingência e vai para a SEFAZ depois (prazo de 24 horas)
  async function emContingencia(p, duvida) {
    const c = await db.tx(async (t) => {
      const reg = await um(t, 'select * from nota where id=:id for update', { id: p.id });
      // não dá para saber se o número anterior chegou na SEFAZ: usa outro e resolve o anterior depois
      if (duvida) { await pendencia(t, { ...reg, xml: p.xml }, 'ENVIO SEM RESPOSTA'); reg.numero = null; }
      const x = await montar(t, { ...p.ctx, cfg: await lerConfig(t) }, reg, { contingencia: true }); await anotar(t, x, 'NFC-E EM CONTINGENCIA', x.numero); return x;
    });
    return { msg: `Sem conexão com a SEFAZ. A NFC-e ${c.numero} saiu em contingência: pode imprimir e entregar. O sistema envia sozinho quando voltar.`, imprimir: true, contingencia: true };
  }
  const pendencia = (t, reg, motivo) => ins(t, 'nota_pendente', { nota_id: reg.id, loja_id: reg.loja_id, modelo: reg.modelo, serie: reg.serie, numero: reg.numero, ambiente: reg.ambiente, chave: reg.chave, dh_emi: reg.dh_emi, xml: reg.xml, motivo, situacao: 'ABERTA' });

  // ------------------------------------------------------------ eventos e números
  async function cancelarNaSefaz(p, motivo) {
    const agora = agoraSefaz(); const dh = p.autorizado_em && p.autorizado_em > agora ? p.autorizado_em : agora;
    const e = X.evento({ tipo: 'cancelar', chave: p.chave, cnpj: p.chave.slice(6, 20), ambiente: p.ambiente, dh, protocolo: p.protocolo, motivo }, cert);
    const ret = bloco(await enviar('evento', p.modelo, p.ambiente, e.envio), 'retEvento'); const stat = ler(ret, 'cStat');
    if (['135', '136', '155'].includes(stat)) return { ok: true, xml: X.xmlEvento(e.ev, ret) };
    if (stat === '573' || stat === '218') { const c = await consultar(p); if (c.cancelada) return { ok: true }; }
    return { ok: false, stat, motivo: ler(ret, 'xMotivo') || 'Sem resposta' };
  }
  async function inutilizarNaSefaz(p, motivo) {
    const ped = X.inutilizacao({ uf: Object.keys(X.UFS).find((u) => X.UFS[u] === +p.chave.slice(0, 2)), ano: p.chave.slice(2, 4), cnpj: p.chave.slice(6, 20), modelo: p.modelo, serie: n(p.serie), numero: n(p.numero), ambiente: p.ambiente, motivo }, cert);
    const ret = await enviar('inutilizar', p.modelo, p.ambiente, ped); const stat = ler(ret, 'cStat');
    // 563 e 256: esse número já estava inutilizado
    return { ok: ['102', '563', '256'].includes(stat), stat, motivo: ler(ret, 'xMotivo'), xml: stat === '102' ? X.xmlInutilizado(ped, ret) : '' };
  }
  const semResposta = (e) => { throw e.rede ? new ErroNota(`Sem conexão com a SEFAZ (${e.message}). Nada mudou. Tente de novo.`) : e; };

  const ACOES = {
    async enviar(abrir) {
      const p = await abrir(async (t, ctx, reg) => {
        await exigeNota(t, ctx); return montar(t, ctx, reg, { contingencia: reg.modelo === '65' && reg.emissao_tipo === 'CONTINGENCIA', motivo: 'PROBLEMAS TECNICOS NA CONEXAO COM A SEFAZ' });
      });
      if (p.novaCont) return { msg: `NFC-e ${p.numero} saiu em contingência. O sistema envia sozinho.`, imprimir: true, contingencia: true };
      return transmitir(p);
    },
    async cancelar(abrir, d) {
      const motivo = String(d.motivo || '').trim();
      const p = await abrir(async (t, ctx, reg, padrao) => {
        if (!reg.ambiente || !reg.numero) return { fim: await padrao() };
        if (motivo.length < 15) throw new ErroNota('O motivo precisa ter pelo menos 15 letras (regra da SEFAZ).');
        if (reg.situacao === 'ENVIADO') { pronto(); return { ...reg, ctx }; }
        const x = await um(t, 'select xml from nota_xml where nota_id=:id', { id: reg.id }); await pendencia(t, { ...reg, xml: x && x.xml }, 'NOTA DESISTIDA');
        await upd(t, 'nota', reg.id, { situacao: 'CANCELADO', retorno: `Não chegou a ser autorizada. Número ${reg.numero} vai ser inutilizado.`, obs: `${reg.obs || ''}\nCANCELADA: ${motivo}` }); if (reg.venda_id) await upd(t, 'venda', reg.venda_id, { nota_num: null });
        await anotar(t, { ...reg, ctx }, 'NOTA CANCELADA', `${reg.numero} sem autorização`); return { fim: { msg: `Nota cancelada. O sistema inutiliza o número ${reg.numero} na SEFAZ sozinho.` } };
      });
      if (p.fim) return p.fim;
      const r = await cancelarNaSefaz(p, motivo).catch(semResposta); if (!r.ok) throw recusa(r.stat, r.motivo);
      await gravarCancelada(p, `CANCELADA: ${motivo}`, r.xml); return { msg: `${nomeNota(p.modelo)} ${p.numero} cancelada na SEFAZ.` };
    },
    async inutilizar(abrir) {
      const p = await abrir(async (t, ctx, reg) => { if (!reg.numero || !reg.ambiente) throw new ErroNota('Esta nota ainda não tem número. Use Cancelar.'); pronto(); return { ...reg, ctx }; });
      const r = await inutilizarNaSefaz(p, 'NUMERO NAO UTILIZADO POR FALHA NO ENVIO DA NOTA').catch(semResposta); if (!r.ok) throw recusa(r.stat, r.motivo);
      await db.tx(async (t) => { await upd(t, 'nota', p.id, { situacao: 'INUTILIZADO', retorno: `${r.stat} - ${r.motivo}` }); if (p.venda_id) await upd(t, 'venda', p.venda_id, { nota_num: null }); if (r.xml) await guardarXml(t, p, 'INUTILIZACAO', r.xml, hoje()); await anotar(t, p, 'NUMERO INUTILIZADO', p.numero); });
      return { msg: `Número ${p.numero} inutilizado na SEFAZ.` };
    },
    async corrigir(abrir, d) {
      const texto = String(d.texto || '').trim(); if (texto.length < 15) throw new ErroNota('A correção precisa ter pelo menos 15 letras (regra da SEFAZ).');
      const p = await abrir(async (t, ctx, reg, padrao) => { if (!reg.ambiente) return { fim: await padrao() }; if (n(reg.cce_seq) >= 20) throw new ErroNota('A SEFAZ aceita no máximo 20 correções por nota.'); pronto(); return { ...reg, ctx }; });
      if (p.fim) return p.fim;
      const seq = n(p.cce_seq) + 1; const e = X.evento({ tipo: 'corrigir', chave: p.chave, cnpj: p.chave.slice(6, 20), ambiente: p.ambiente, seq, dh: agoraSefaz(), texto }, cert);
      const ret = bloco(await enviar('evento', p.modelo, p.ambiente, e.envio).catch(semResposta), 'retEvento'); const stat = ler(ret, 'cStat');
      if (stat === '573') await db.tx((t) => upd(t, 'nota', p.id, { cce_seq: seq }));
      if (!['135', '136'].includes(stat)) throw recusa(stat, ler(ret, 'xMotivo') || 'Sem resposta');
      await db.tx(async (t) => { await upd(t, 'nota', p.id, { cce: texto.toUpperCase(), cce_seq: seq }); await guardarXml(t, p, `CCE ${seq}`, X.xmlEvento(e.ev, ret), hoje()); await anotar(t, p, 'CARTA DE CORRECAO', texto); });
      return { msg: `Carta de correção ${seq} registrada na SEFAZ.` };
    },
    async consultar(abrir) {
      const p = await abrir(async (t, ctx, reg, padrao) => { if (!reg.ambiente || !reg.chave) return { fim: await padrao() }; pronto(); const x = await um(t, 'select xml from nota_xml where nota_id=:id', { id: reg.id }); return { ...reg, xml: x && x.xml, cont: !!reg.cont_dh, ctx }; });
      return p.fim || conferir(p).catch(semResposta);
    },
  };
  /** Acerta a nota com o que a SEFAZ tem. */
  async function conferir(p) {
    const c = await consultar(p);
    if (c.cancelada) { if (p.situacao !== 'CANCELADO') await gravarCancelada(p, 'Cancelada na SEFAZ.'); return { msg: 'Na SEFAZ esta nota está CANCELADA.' }; }
    if (AUTORIZADA.includes(c.stat)) { if (['PROCESSANDO', 'CONTINGENCIA', 'EM ABERTO'].includes(p.situacao)) return gravarAutorizada(p, c.prot); return { msg: `Na SEFAZ esta nota está AUTORIZADA (protocolo ${ler(c.prot, 'nProt')}).` }; }
    if (c.stat === '217' && p.situacao === 'CONTINGENCIA') return transmitir(p);
    if (c.stat === '217' && p.situacao === 'PROCESSANDO') { await db.tx((t) => upd(t, 'nota', p.id, { situacao: 'EM ABERTO', retorno: 'A SEFAZ não recebeu. Pode enviar de novo.' })); return { msg: 'A SEFAZ não recebeu esta nota. Pode enviar de novo.' }; }
    return { msg: `SEFAZ: ${c.stat} - ${c.motivo}` };
  }

  // ------------------------------------------------------------ serviço automático (a cada minuto)
  let rodando = false;
  async function servico() {
    if (rodando || erroCert) return { enviadas: 0 }; rodando = true; let enviadas = 0;
    try {
      const sistema = { usuario: { login: 'sistema', nome: 'SISTEMA' }, cfg: await db.tx((t) => lerConfig(t)) }; const antes = (min) => new Date(relogio().getTime() - min * 6e4).toISOString();
      const fila = await db.q("select n.*, x.xml, x.quando from nota n join nota_xml x on x.nota_id=n.id where n.situacao='CONTINGENCIA' or (n.situacao='PROCESSANDO' and x.quando < $1) order by n.id limit 40", [antes(3)]);
      for (const r of fila) {
        if (ocupadas.has(r.id)) continue; const p = { ...r, cont: !!r.cont_dh, ctx: { ...sistema, loja_id: r.loja_id } };
        try { const x = r.situacao === 'CONTINGENCIA' ? await transmitir(p) : await conferir(p); if (x.semRede) return { enviadas }; if (x.autorizada) enviadas += 1; } catch (e) { if (e.rede) return { enviadas }; if (!e.aviso) console.error('Nota', r.id, e.message); }
      }
      // números que sobraram: descobre na SEFAZ se foi usado; usado = cancela, não usado = inutiliza
      for (const r of await db.q("select * from nota_pendente where situacao='ABERTA' and quando < $1 order by id limit 20", [antes(10)])) {
        try {
          const p = { ...r, id: r.nota_id, ctx: sistema }; const c = await consultar(p); let ok = c.cancelada; let msg = 'Já estava cancelada.'; let doc = '';
          if (!ok && AUTORIZADA.includes(c.stat)) {
            const x = await cancelarNaSefaz({ ...p, protocolo: ler(c.prot, 'nProt'), autorizado_em: ler(c.prot, 'dhRecbto') }, 'NOTA REPETIDA POR FALHA DE COMUNICACAO COM A SEFAZ'); ok = x.ok; msg = x.ok ? 'Foi autorizada e o sistema cancelou.' : `Foi autorizada e não deu para cancelar: ${x.stat} - ${x.motivo}`;
            await db.tx(async (t) => { if (r.xml) await guardarXml(t, p, 'SAIDA', X.xmlAutorizado(r.xml, c.prot)); if (x.xml) await guardarXml(t, p, 'CANCELAMENTO', x.xml, hoje()); });
          } else if (!ok && c.stat === '217') { const x = await inutilizarNaSefaz(p, 'NUMERO NAO UTILIZADO POR FALHA NO ENVIO DA NOTA'); ok = x.ok; doc = x.xml; msg = x.ok ? 'Número inutilizado.' : `Não deu para inutilizar: ${x.stat} - ${x.motivo}`; } else if (!ok) msg = `${c.stat} - ${c.motivo}`;
          await db.tx(async (t) => { await upd(t, 'nota_pendente', r.id, { situacao: ok ? 'RESOLVIDA' : c.stat === '217' || AUTORIZADA.includes(c.stat) ? 'ERRO' : 'ABERTA', retorno: msg }); if (doc) await guardarXml(t, p, 'INUTILIZACAO', doc, hoje()); if (ok) await registrar(t, sistema, 'NUMERO ACERTADO', r.modelo === '65' ? 'nfce' : 'nfe', r.nota_id, `${r.numero} ${msg}`); });
        } catch (e) { if (e.rede) break; console.error('Número pendente', r.numero, e.message); }
      }
      return { enviadas };
    } finally { rodando = false; }
  }

  return {
    ambiente: amb,
    faz: (d) => ['nfe', 'nfce'].includes(d.ent) && Object.prototype.hasOwnProperty.call(ACOES, d.acao),
    acao: (abrir, d) => ACOES[d.acao](abrir, d.dados || {}),
    servico,
    agendar() { setTimeout(() => servico().catch((e) => console.error('Notas:', e.message)), 15000).unref(); setInterval(() => servico().catch((e) => console.error('Notas:', e.message)), 60000).unref(); },
    async estado() {
      const k = (await db.q("select count(*) filter (where situacao='CONTINGENCIA')::int cont, min(dh_emi) filter (where situacao='CONTINGENCIA') desde, count(*) filter (where situacao='PROCESSANDO')::int proc from nota", []))[0]; const pend = await db.q("select modelo, serie, numero, situacao, retorno, motivo from nota_pendente where situacao<>'RESOLVIDA' order by id", []);
      return { ligado: true, erro: erroCert, producao: amb === '1', nome: cert && cert.nome, cnpj: cert && cert.cnpj, validade: cert && cert.validade.toISOString().slice(0, 10), dias: cert && Math.floor((cert.validade - relogio()) / 864e5), csc: !!op.csc, resp: digitos((op.resp || {}).cnpj).length === 14, contingencia: k.cont, contingencia_desde: k.desde, processando: k.proc, pendentes: pend };
    },
    /** Só pergunta se a SEFAZ está no ar. Não envia nota. */
    async testar() {
      pronto(); const o = {}; const uf = String(((await db.q('select uf from loja order by coalesce(matriz,false) desc, id limit 1', []))[0] || {}).uf || 'PA').toUpperCase();
      for (const m of ['55', '65']) { try { const r = await enviar('status', m, amb, X.consultaStatus(uf, amb)); o[m] = { ok: ler(r, 'cStat') === '107', msg: `${ler(r, 'cStat')} - ${ler(r, 'xMotivo')}` }; } catch (e) { o[m] = { ok: false, msg: e.message }; } }
      return o;
    },
  };
}
