// O que cada botão faz: baixar, reabrir, cancelar, transferir, dar entrada, receber...
import { n, r2, somaDias, precificar, creditoValido, somaMeses, CALC } from './esquema.js';
import { Erro, hoje, agora, dataBR, q, um, ins, upd, mover, contaId, lancar, dividir, lerDias, registrar, caixaPadrao, codigoLiberacao, segredoLiberacao } from './base.js';

const carimbo = () => `${dataBR(hoje())} ${agora()}`;
const itensDe = (t, tabela, id) => q(t, `select * from "${tabela}" where pai_id=:id order by ordem,id`, { id });

export const creditoDe = async (t, ctx, cliente_id) => creditoValido(await q(t, 'select * from credito where cliente_id=:c order by data,id', { c: cliente_id }), ctx.cfg.credito_meses, hoje());

// Loja que não emite nota (Tucumã, resposta do Wender em 18/12). Liga em Empresa › Emite nota fiscal.
export async function exigeNota(t, ctx) {
  const l = await um(t, 'select fantasia,emite_nota from loja where id=:id', { id: ctx.loja_id });
  if (l && l.emite_nota === false) throw new Erro(`${l.fantasia} não emite nota fiscal. Para emitir, use a loja de Xinguara.`);
}

// Cada venda tem uma separação só (vídeo da loja, 22/12/2026): pode ir para o estoquista antes de faturar e, ao baixar, não vai de novo.
// Se a venda mudou depois, a mesma separação é acertada. O que já foi entregue (CONCLUIDA) conta: só o que faltar vira outra.
export async function separarVenda(t, ctx, v, criar) {
  const quer = new Map(); for (const i of await itensDe(t, 'venda_item', v.id)) quer.set(i.produto_id, r2(n(quer.get(i.produto_id)) + n(i.qtde)));
  for (const i of await q(t, "select i.produto_id, i.qtde from separacao_item i join separacao s on s.id=i.separacao_id where s.tipo='VENDA' and s.doc_id=:id and s.situacao='CONCLUIDA'", { id: v.id })) if (quer.has(i.produto_id)) quer.set(i.produto_id, r2(n(quer.get(i.produto_id)) - n(i.qtde)));
  for (const [k, x] of quer) if (x <= 0) quer.delete(k);
  let s = await um(t, "select * from separacao where tipo='VENDA' and doc_id=:id and situacao not in ('CONCLUIDA','CANCELADA') order by id desc limit 1 for update", { id: v.id });
  if (!s) { if (!criar || !quer.size) return null; s = await ins(t, 'separacao', { loja_id: v.loja_id || ctx.loja_id, tipo: 'VENDA', doc_id: v.id, data: hoje(), situacao: 'FILA' }); }
  let falta = false; const total = quer.size;
  for (const i of await q(t, 'select * from separacao_item where separacao_id=:id order by id', { id: s.id })) {
    const k = quer.get(i.produto_id); quer.delete(i.produto_id);
    if (!k) { await q(t, 'delete from separacao_item where id=:id', { id: i.id }); continue; }
    if (n(i.separado) < k) falta = true;
    if (k !== n(i.qtde)) await upd(t, 'separacao_item', i.id, { qtde: k, separado: Math.min(n(i.separado), k), expedido: Math.min(n(i.expedido), k) });
  }
  for (const [produto_id, qtde] of quer) { falta = true; await ins(t, 'separacao_item', { separacao_id: s.id, produto_id, qtde }); }
  if (!total) await upd(t, 'separacao', s.id, { situacao: 'CANCELADA' });
  else if (falta && ['SEPARADO', 'EXPEDINDO'].includes(s.situacao)) await upd(t, 'separacao', s.id, { situacao: 'SEPARANDO', fim_sep: null });
  return s;
}

// Boleto que já foi na remessa continua valendo no banco: quem mexe no título tem que pedir a baixa (ou a mudança) lá.
export const avisoBoleto = (titulos) => { const l = titulos.filter((x) => x && x.nosso_numero); return l.length ? `ATENÇÃO: o banco continua cobrando ${l.map((x) => `o boleto ${x.nosso_numero} (${x.docto})`).join(', ')}. Peça a baixa ou a alteração no Net Empresa do Bradesco.` : undefined; };

async function estornarVenda(t, ctx, v) {
  if (await um(t, "select id from cheque where venda_id=:id and situacao in ('COMPENSADO','DEPOSITADO','REPASSADO') limit 1", { id: v.id })) throw new Erro('O cheque desta venda já saiu da carteira. Estorne o cheque em Financeiro › Cheque primeiro.');
  if (await um(t, "select id from devolucao where venda_id=:id and situacao='BAIXADO' limit 1", { id: v.id })) throw new Erro('Esta venda já tem devolução baixada.');
  if (await um(t, "select id from nota where venda_id=:id and situacao in ('ENVIADO','CONTINGENCIA','PROCESSANDO') and not exists (select 1 from nota e where e.chave_ref=nota.chave and e.situacao='ENVIADO') limit 1", { id: v.id })) throw new Erro('Esta venda tem nota fiscal enviada. Cancele a nota primeiro (ou estorne, se passou do prazo).');
  if (await um(t, "select id from nota where venda_id=:id and situacao='EM ABERTO' and ambiente is not null and numero is not null limit 1", { id: v.id })) throw new Erro('A nota desta venda já tem número na SEFAZ. Abra a nota e clique em Cancelar primeiro.');
  if (await um(t, "select id from receber where venda_id=:id and haver>0 limit 1", { id: v.id })) throw new Erro('Já entrou pagamento nas parcelas desta venda. Estorne o recebimento primeiro.');
  for (const i of await itensDe(t, 'venda_item', v.id)) await mover(t, ctx, { produto_id: i.produto_id, qtde: n(i.qtde), tipo: 'ESTORNO VENDA', doc: v.id, pessoa: v.nome });
  await q(t, "update caixa set situacao='CANCELADO' where origem='VENDA' and doc=:d", { d: String(v.id) });
  const boletos = await q(t, "select docto, nosso_numero from receber where venda_id=:id and situacao='EM ABERTO' and coalesce(nosso_numero,'')<>'' order by id", { id: v.id });
  await q(t, "update receber set situacao='CANCELADO' where venda_id=:id", { id: v.id });
  await q(t, "delete from cheque where venda_id=:id and situacao='EM CARTEIRA'", { id: v.id });
  await q(t, "delete from credito where origem=:o", { o: 'VENDA ' + v.id });
  await q(t, "update nota set situacao='CANCELADO' where venda_id=:id and situacao='EM ABERTO'", { id: v.id });
  return avisoBoleto(boletos);
}

// LC 123/2006, art. 23: venda do Simples para empresa pode dar crédito de ICMS. Fica fora o que tem ST (CSOSN 500/CST 60).
export function textoCreditoSN(cfg, doc, itens, modelo = '55', fator = 1) {
  if (modelo !== '55' || !cfg.texto_credito_sn || !(n(cfg.credito_sn) > 0) || String(doc || '').replace(/\D/g, '').length !== 14) return '';
  const base = itens.filter((i) => !/^(500|060|60)$/.test(String(i.cst || ''))).reduce((s, i) => s + n(i.total || n(i.qtde) * n(i.valor)), 0);
  const v = r2((base * fator * n(cfg.credito_sn)) / 100); if (!v) return '';
  return `PERMITE O APROVEITAMENTO DO CREDITO DE ICMS NO VALOR DE R$ ${v.toFixed(2).replace('.', ',')}, CORRESPONDENTE A ALIQUOTA DE ${String(n(cfg.credito_sn)).replace('.', ',')}%, NOS TERMOS DO ART. 23 DA LEI COMPLEMENTAR 123/2006.`;
}

async function gerarNota(t, ctx, v, modelo) {
  await exigeNota(t, ctx);
  const ja = await um(t, "select id from nota where venda_id=:id and modelo=:m and situacao in ('EM ABERTO','PROCESSANDO','CONTINGENCIA','ENVIADO') and not exists (select 1 from nota e where e.chave_ref=nota.chave and e.situacao='ENVIADO') limit 1", { id: v.id, m: modelo });
  if (ja) return { abrir: [modelo === '55' ? 'nfe' : 'nfce', ja.id], msg: 'Esta venda já tem nota.' };
  // Uma venda, uma nota: NFC-e e NF-e juntas cobram o imposto duas vezes. A outra que ainda não saiu é descartada; a que já saiu tem que ser cancelada ou estornada (é assim que a loja faz).
  const outra = await um(t, "select id,numero,situacao from nota where venda_id=:id and modelo<>:m and (situacao in ('PROCESSANDO','CONTINGENCIA','ENVIADO') or (situacao='EM ABERTO' and numero is not null)) and not exists (select 1 from nota e where e.chave_ref=nota.chave and e.situacao='ENVIADO') limit 1", { id: v.id, m: modelo });
  if (outra) throw new Erro(`Esta venda já tem a ${modelo === '55' ? 'NFC-e' : 'NF-e'} ${outra.numero || ''} (${outra.situacao}). Cancele essa nota primeiro. Se passou do prazo, use Estornar.`);
  await q(t, "update nota set situacao='CANCELADO' where venda_id=:id and modelo<>:m and situacao='EM ABERTO'", { id: v.id, m: modelo });
  const c = v.cliente_id ? await um(t, 'select * from cliente where id=:id', { id: v.cliente_id }) : {};
  if (modelo === '55' && !v.cliente_id) throw new Erro('A NF-e precisa de um cliente cadastrado. Para consumidor, use a NFC-e.');
  const reg = { modelo, serie: modelo === '55' ? ctx.cfg.serie_nfe : ctx.cfg.serie_nfce, emissao: hoje(), cfop: '5102', forma_id: v.forma_id, desconto: v.desconto, venda_id: v.id, cliente_id: v.cliente_id, nome: c.razao || v.nome, doc: c.doc, ie: c.ie, cep: c.cep, endereco: c.endereco, numero_end: c.numero, bairro: c.bairro, cidade: c.cidade, uf: c.uf, frete: v.frete, outros: r2(n(v.outros) + n(v.encargos)), seguro: v.seguro, csosn: '102', obs: ctx.cfg.texto_nota, situacao: 'EM ABERTO', loja_id: ctx.loja_id, criado_por: ctx.usuario.login };
  const its = (await q(t, 'select i.*, p.ncm, p.cst, p.cfop from venda_item i join produto p on p.id=i.produto_id where pai_id=:id order by i.ordem', { id: v.id })).map((i) => ({ produto_id: i.produto_id, descricao: i.descricao, ncm: i.ncm, cst: i.cst || '102', cfop: i.cfop || '5102', qtde: i.qtde, und: i.und, valor: i.valor, total: i.total }));
  CALC.nfe(reg, { itens: its });
  reg.obs = [reg.obs, textoCreditoSN(ctx.cfg, c.doc, its, modelo, n(v.total_bruto) ? 1 - n(v.desconto) / n(v.total_bruto) : 1)].filter(Boolean).join('\n');
  const nota = await ins(t, 'nota', reg);
  for (const [k, i] of its.entries()) await ins(t, 'nota_item', { ...i, pai_id: nota.id, ordem: k });
  return { abrir: [modelo === '55' ? 'nfe' : 'nfce', nota.id], msg: 'Nota criada. Confira e clique em Enviar.' };
}

const NOTA = {
  async enviar(t, ctx, r) {
    await exigeNota(t, ctx);
    // Só simula. Com o certificado no servidor, quem atende este botão é o sefaz/emissor.js.
    const chave = r.modelo === '55' ? 'prox_nfe' : 'prox_nfce';
    const numero = n(ctx.cfg[chave]) || 1;
    const sem = (await q(t, "select coalesce(descricao,'') d from nota_item where pai_id=:id and coalesce(ncm,'')=''", { id: r.id })).length;
    await upd(t, 'nota', r.id, { situacao: 'ENVIADO', numero, protocolo: 'SIMULADO', chave: 'SIMULACAO - SEM VALOR FISCAL' });
    ctx.cfg[chave] = numero + 1;
    await q(t, "insert into config(chave,valor) values('geral',:v::jsonb) on conflict(chave) do update set valor=config.valor||excluded.valor", { v: JSON.stringify({ [chave]: numero + 1 }) });
    if (r.venda_id) await upd(t, 'venda', r.venda_id, { nota_num: String(numero) });
    return { msg: `Nota ${numero} simulada (sem valor fiscal).${sem ? ` Atenção: ${sem} item(ns) sem NCM; na nota de verdade isso trava.` : ''}` };
  },
  async cancelar(t, ctx, r, d) {
    if (r.situacao === 'ENVIADO' && String(d.motivo || '').length < 15) throw new Erro('O motivo precisa ter pelo menos 15 letras (regra da SEFAZ).');
    await upd(t, 'nota', r.id, { situacao: 'CANCELADO', obs: `${r.obs || ''}\nCANCELADA: ${d.motivo}` });
    if (r.venda_id) await upd(t, 'venda', r.venda_id, { nota_num: null });
    return { msg: 'Nota cancelada.' };
  },
  async corrigir(t, ctx, r, d) { if (String(d.texto || '').trim().length < 15) throw new Erro('A correção precisa ter pelo menos 15 letras (regra da SEFAZ).'); await upd(t, 'nota', r.id, { cce: d.texto }); return { msg: 'Carta de correção simulada (sem valor fiscal).' }; },
  async consultar() { return { msg: 'Nota simulada: não está na SEFAZ.' }; },
  // Passou do prazo de cancelar: NF-e de entrada que desfaz a nota (é assim que a loja já faz e a SEFAZ do Pará aceita)
  async estornar(t, ctx, r) {
    await exigeNota(t, ctx); if (String(r.finalidade || '')[0] === '4') throw new Erro('Esta nota já é uma devolução.');
    const ja = await um(t, "select id from nota where chave_ref=:c and situacao not in ('CANCELADO','INUTILIZADO','DENEGADO') limit 1", { c: r.chave }); if (ja) return { abrir: ['nfe', ja.id], msg: 'O estorno desta nota já foi criado.' };
    const c = r.cliente_id ? await um(t, 'select * from cliente where id=:id', { id: r.cliente_id }) : {}; const volta = (cf) => ({ 5405: '1411', 5403: '1411', 6404: '2411', 6403: '2411', 5102: '1202', 6102: '2202' }[cf] || '1202');
    const its = await itensDe(t, 'nota_item', r.id); const cfop = volta(its[0] && its[0].cfop);
    const reg = { modelo: '55', emissao: hoje(), cfop, finalidade: '4 - DEVOLUCAO', natureza: '999-ESTORNO DE NF-E NAO CANCELADA NO PRAZO LEGAL.', chave_ref: r.chave, cliente_id: r.cliente_id, nome: r.nome, doc: r.doc || c.doc, ie: r.ie || c.ie, cep: r.cep || c.cep, endereco: r.endereco || c.endereco, numero_end: r.numero_end || c.numero, complemento: r.complemento || c.complemento, bairro: r.bairro || c.bairro, cidade: r.cidade || c.cidade, uf: r.uf || c.uf, desconto: r.desconto, frete: r.frete, seguro: r.seguro, outros: r.outros, csosn: r.csosn, tipo_frete: 'SEM FRETE', emissao_tipo: 'NORMAL', obs: `ESTORNO DA ${r.modelo === '65' ? 'NFC-E' : 'NF-E'} ${r.numero}`, situacao: 'EM ABERTO', loja_id: ctx.loja_id, criado_por: ctx.usuario.login };
    CALC.nfe(reg, { itens: its }); const nf = await ins(t, 'nota', reg);
    for (const [k, i] of its.entries()) await ins(t, 'nota_item', { produto_id: i.produto_id, descricao: i.descricao, ncm: i.ncm, cst: i.cst, cfop: volta(i.cfop), qtde: i.qtde, und: i.und, valor: i.valor, total: i.total, item_ref: k + 1, pai_id: nf.id, ordem: k });
    return { abrir: ['nfe', nf.id], msg: 'NF-e de estorno criada. Confira o cliente e clique em Enviar.' };
  },
  async inutilizar(t, ctx, r) { await upd(t, 'nota', r.id, { situacao: 'INUTILIZADO' }); return { msg: 'Número inutilizado.' }; },
};

// Devolução: quanto o cliente pagou de cada real da venda (desconto no total) e de qual linha sai o produto quando ele está em duas
export const fatorVenda = (v) => (n(v.total_bruto) > 0 ? 1 - n(v.desconto) / n(v.total_bruto) : 1);
export const ordemDevolver = (linhas, i, fator) => { const d = (l) => Math.abs(n(l.valor) * fator - n(i.valor)); return [...linhas].sort((a, b) => r2(d(a) - d(b)) || a.id - b.id); };

const simplesCancelar = (tabela) => async (t, ctx, r) => { await upd(t, tabela, r.id, { situacao: 'CANCELADO' }); return { msg: 'Cancelado.' }; };

async function baixarTitulo(t, ctx, ent, r, d) {
  if (r.situacao !== 'EM ABERTO') throw new Erro(`O título ${r.docto} não está em aberto.`);
  const saldo = r2(n(r.valor) - n(r.haver)); const juros = r2(d.juros); const desc = r2(d.desconto);
  const recebido = d.valor === undefined || d.valor === null || d.valor === '' ? r2(saldo + juros - desc) : r2(d.valor);
  const principal = r2(recebido - juros + desc);
  if (recebido < 0 || principal <= 0) throw new Erro('Valor inválido.');
  if (principal > saldo + 0.004) throw new Erro(`Valor maior que o saldo do título (${saldo.toFixed(2)}).`);
  const haver = r2(n(r.haver) + principal); const quitou = haver >= n(r.valor) - 0.004;
  await upd(t, ent, r.id, { haver, valor_pago: r2(n(r.valor_pago) + recebido), juros_pago: r2(n(r.juros_pago) + juros), desconto_pago: r2(n(r.desconto_pago) + desc), baixado_em: d.data || hoje(), situacao: quitou ? 'BAIXADO' : 'EM ABERTO' });
  const rec = ent === 'receber';
  const pessoa = await um(t, `select razao from ${rec ? 'cliente' : 'fornecedor'} where id=:id`, { id: rec ? r.cliente_id : r.fornecedor_id });
  if (recebido > 0) await lancar(t, ctx, { data: d.data || hoje(), operacao: rec ? 'ENTRADA' : 'SAIDA', valor: recebido, patrimonio_id: d.patrimonio_id || r.patrimonio_id, conta_id: r.conta_id || (await contaId(t, rec ? 'RECEITAS OPERACIONAIS' : 'MERCADORIA P/ REVENDA', rec ? 'ENTRADA' : 'SAIDA')), centro_id: r.centro_id, forma_id: d.forma_id, origem: rec ? 'RECEBER' : 'PAGAR', doc: r.id, historico: `${rec ? 'RECEBIMENTO' : 'PAGAMENTO'} ${r.docto} - ${pessoa ? pessoa.razao : ''}${quitou ? '' : ' (PARCIAL)'}` });
  return { quitou, recebido };
}
export const baixarVarios = async (t, ctx, ent, ids, d) => {
  let total = 0; let k = 0; const fora = [];
  const pat = d.patrimonio_id ? await um(t, 'select descricao from patrimonio where id=:id', { id: d.patrimonio_id }) : null;
  for (const id of ids) {
    const r = await um(t, `select * from ${ent} where id=:id and loja_id=:l for update`, { id, l: ctx.loja_id });
    if (!r) throw new Erro('Título não encontrado.');
    const x = await baixarTitulo(t, ctx, ent, r, ids.length === 1 ? d : { ...d, valor: undefined, desconto: 0, juros: d.juros_por ? d.juros_por[id] : 0 });
    total += x.recebido; k += 1; if (ent === 'receber' && pat && !/BRADESCO/.test(pat.descricao)) fora.push(r); // boleto pago fora do banco
  }
  await registrar(t, ctx, 'BAIXAR', ent, ids.join(','), `total ${r2(total)}`);
  return { msg: `${k} título(s) baixado(s). Total ${r2(total).toFixed(2).replace('.', ',')}`, alerta: avisoBoleto(fora) };
};

const TITULO = (ent) => ({
  async baixar(t, ctx, r, d) { const x = await baixarTitulo(t, ctx, ent, r, d); return { msg: x.quitou ? 'Título baixado.' : 'Baixa parcial gravada.' }; },
  async estornar(t, ctx, r) {
    // só volta o que foi baixado aqui: o que já tinha sido pago no Noturno continua pago
    const aqui = r2(n(r.valor_pago) - n(r.juros_pago) + n(r.desconto_pago));
    if (!(aqui > 0)) throw new Erro(n(r.haver) > 0 ? 'O pagamento deste título veio do Noturno. Não dá para estornar aqui.' : 'Este título não tem pagamento para estornar.');
    await q(t, "update caixa set situacao='CANCELADO' where origem=:o and doc=:d", { o: ent === 'receber' ? 'RECEBER' : 'PAGAR', d: String(r.id) });
    await upd(t, ent, r.id, { situacao: 'EM ABERTO', haver: Math.max(0, r2(n(r.haver) - aqui)), valor_pago: 0, juros_pago: 0, desconto_pago: 0, baixado_em: null });
    return { msg: 'Baixa estornada.' };
  },
  async parcelar(t, ctx, r, d) {
    const dias = lerDias(d.parcelas); const partes = dividir(n(r.valor) - n(r.haver), dias.length);
    for (const [k, dia] of dias.entries()) {
      const { id, criado_em, haver, valor_pago, juros_pago, desconto_pago, baixado_em, nosso_numero, origem, boleto_valor, boleto_venc, ...resto } = r; // parcela nova é boleto novo no banco
      await ins(t, ent, { ...resto, docto: `${r.docto}-${k + 1}`, emissao: hoje(), vencimento: somaDias(hoje(), dia), valor: partes[k], haver: 0, situacao: 'EM ABERTO', criado_por: ctx.usuario.login });
    }
    await upd(t, ent, r.id, { situacao: n(r.haver) > 0 ? 'BAIXADO' : 'CANCELADO', ...(n(r.haver) > 0 ? { valor: r.haver } : {}), obs: `${r.obs || ''} PARCELADO EM ${dias.length}X EM ${carimbo()}`.trim() });
    return { msg: `Parcelado em ${dias.length}x.`, lista: true, alerta: avisoBoleto([r]) };
  },
  async cancelar(t, ctx, r) {
    if (n(r.haver) > 0) throw new Erro('Este título já tem baixa. Estorne primeiro.');
    await upd(t, ent, r.id, { situacao: 'CANCELADO' }); return { msg: 'Título cancelado.', alerta: ent === 'receber' ? avisoBoleto([r]) : undefined };
  },
});

export const ACOES = {
  orcamento: {
    async faturar(t, ctx, r) {
      const its = await itensDe(t, 'orcamento_item', r.id);
      if (!its.length) throw new Erro('O orçamento não tem produtos.');
      const v = await ins(t, 'venda', { data: hoje(), hora: agora(), cliente_id: r.cliente_id, nome: r.nome, vendedor_id: r.vendedor_id, forma_id: r.forma_id, desconto: r.desconto, desconto_pct: r.desconto_pct, encargos: r.encargos, obs: r.obs, total_bruto: r.total_bruto, total_liquido: r.total_liquido, orcamento_id: r.id, origem: 'ORCAMENTO', ordem_compra: r.ordem_compra, operador: ctx.usuario.nome, situacao: 'EM ABERTO', loja_id: ctx.loja_id, criado_por: ctx.usuario.login });
      for (const i of its) {
        const p = await um(t, 'select custo_base from produto where id=:id', { id: i.produto_id });
        await ins(t, 'venda_item', { pai_id: v.id, ordem: i.ordem, produto_id: i.produto_id, descricao: i.descricao, qtde: i.qtde, und: i.und, valor: i.valor, total: i.total, custo: p && p.custo_base, devolvido: 0 });
      }
      await upd(t, 'orcamento', r.id, { situacao: 'FATURADO' });
      return { msg: `Venda ${v.id} criada.`, abrir: ['venda', v.id] };
    },
    cancelar: simplesCancelar('orcamento'),
  },
  venda: {
    async baixar(t, ctx, r, d) {
      const its = await itensDe(t, 'venda_item', r.id);
      if (!its.length) throw new Erro('A venda não tem produtos.');
      const total = n(r.total_liquido);
      const pags = (d.pagamentos && d.pagamentos.length ? d.pagamentos : [{ forma_id: r.forma_id, valor: total }]).filter((p) => n(p.valor) > 0);
      if (!pags.length && total > 0) throw new Erro('Informe o pagamento.');
      const pago = r2(pags.reduce((s, p) => s + n(p.valor), 0));
      if (pago < total - 0.004) throw new Erro(`Falta receber ${r2(total - pago).toFixed(2)}.`);
      // O troco sai do dinheiro. Só tira de outra forma à vista se o dinheiro não der.
      let troco = r2(pago - total); const tirar = new Map();
      for (const so of [true, false]) for (const p of pags) {
        const f = await um(t, 'select tipo,dfe from forma where id=:id', { id: p.forma_id }); if (!f || f.tipo !== 'A VISTA' || String(f.dfe || '').startsWith('01') !== so) continue;
        const k = r2(Math.min(troco, n(p.valor) - n(tirar.get(p)))); if (k > 0) { tirar.set(p, r2(n(tirar.get(p)) + k)); troco = r2(troco - k); }
      }
      let liberado = ''; const usados = []; const cliente = r.cliente_id ? await um(t, 'select * from cliente where id=:id', { id: r.cliente_id }) : null;
      for (const p of pags) {
        const f = await um(t, 'select * from forma where id=:id', { id: p.forma_id });
        if (!f) throw new Erro('Escolha a forma de pagamento.');
        const valor = r2(n(p.valor) - n(tirar.get(p)));
        if (valor <= 0) continue;
        usados.push({ forma_id: f.id, descricao: f.descricao, tipo: f.tipo, valor });
        if ((f.exige_cadastro || f.tipo === 'PRAZO' || f.tipo === 'CREDITO CLIENTE') && !cliente) throw new Erro(`"${f.descricao}" precisa de um cliente cadastrado na venda.`);
        const base = { loja_id: ctx.loja_id, criado_por: ctx.usuario.login };
        if (f.tipo === 'PRAZO') {
          if (cliente.situacao === 'BLOQUEADO') throw new Erro('Cliente bloqueado para venda a prazo.');
          const dev = await um(t, "select coalesce(sum(valor-coalesce(haver,0)),0) aberto, coalesce(sum(case when vencimento < :lim then 1 else 0 end),0) venc from receber where cliente_id=:c and situacao='EM ABERTO'", { c: cliente.id, lim: somaDias(hoje(), -(n(cliente.atraso) || n(ctx.cfg.atraso))) });
          const barrar = (msg) => {
            if (ctx.perfil.admin) throw new Erro(`${msg} Para vender assim mesmo, marque "Liberar cliente acima do limite ou em atraso".`);
            if (!ctx.supervisor) throw new Erro(`${msg} Precisa da senha do supervisor.`, 428);
            liberado = msg;
          };
          if (ctx.cfg.bloquear_limite && !(d.liberar && ctx.perfil.admin)) {
            const tol = n(cliente.atraso) || n(ctx.cfg.atraso); if (n(dev.venc)) barrar(`Cliente com ${dev.venc} conta(s) vencida(s)${tol > 0 ? ` há mais de ${tol} dia(s)` : ''}.`);
            if (n(cliente.limite) && n(dev.aberto) + valor > n(cliente.limite) + 0.004) barrar(`Passa do limite de crédito (limite R$ ${n(cliente.limite).toFixed(2).replace('.', ',')}, já deve R$ ${n(dev.aberto).toFixed(2).replace('.', ',')}).`);
          }
          const dias = lerDias(p.dias || f.dias); const partes = dividir(valor, dias.length);
          for (const [k, dia] of dias.entries()) await ins(t, 'receber', { ...base, cliente_id: cliente.id, venda_id: r.id, emissao: hoje(), vencimento: somaDias(hoje(), dia), docto: `${r.id}-${k + 1}/${dias.length}`, tipo_doc: f.tipo_doc || 'DUPLICATA', valor: partes[k], haver: 0, forma_id: f.id, conta_id: f.conta_id, patrimonio_id: f.patrimonio_id, vendedor_id: r.vendedor_id, situacao: 'EM ABERTO' });
        } else if (f.tipo === 'CHEQUE') {
          await ins(t, 'cheque', { ...base, nome: r.nome, numero: p.numero || 'A PREENCHER', banco: p.banco, emissao: hoje(), vencimento: p.vencimento || somaDias(hoje(), lerDias(f.dias)[0]), valor, cliente_id: r.cliente_id, venda_id: r.id, situacao: 'EM CARTEIRA' });
        } else if (f.tipo === 'CREDITO CLIENTE') {
          const cr = await creditoDe(t, ctx, cliente.id);
          if (cr.saldo < valor - 0.004) throw new Erro(`O cliente não tem crédito suficiente.${cr.vencido > 0 ? ` R$ ${cr.vencido.toFixed(2).replace('.', ',')} passou do prazo de uso.` : ''}`);
          await ins(t, 'credito', { cliente_id: cliente.id, data: hoje(), valor: -valor, origem: 'VENDA ' + r.id });
        } else {
          await lancar(t, ctx, { operacao: 'ENTRADA', valor, patrimonio_id: f.patrimonio_id, conta_id: f.conta_id || (await contaId(t, 'VENDAS')), forma_id: f.id, origem: 'VENDA', doc: r.id, historico: `VENDA ${r.id} - ${r.nome || 'CONSUMIDOR'} - ${f.descricao}` });
        }
      }
      if (troco > 0.004) throw new Erro('Só dá troco quando há pagamento à vista suficiente.');
      let custo = 0;
      for (const i of its) { await mover(t, ctx, { produto_id: i.produto_id, qtde: -n(i.qtde), tipo: 'VENDA', doc: r.id, pessoa: r.nome, valor: i.valor, custo: i.custo }); custo += n(i.custo) * n(i.qtde); }
      await upd(t, 'venda', r.id, { situacao: 'BAIXADO', fechado_em: carimbo(), custo_total: r2(custo), pagamentos: JSON.stringify(usados), operador: ctx.usuario.nome, forma_id: usados[0] ? usados[0].forma_id : r.forma_id });
      await separarVenda(t, ctx, r, ctx.cfg.gerar_separacao);
      if (liberado) await registrar(t, ctx, 'VENDA A PRAZO LIBERADA', 'venda', r.id, `${liberado} Por ${ctx.supervisor.nome}`);
      const res = await q(t, "select p.descricao, sum(x.qtde) reservado, coalesce(max(e.qtde),0) tem from reserva x join produto p on p.id=x.produto_id left join estoque e on e.produto_id=x.produto_id and e.loja_id=x.loja_id where x.loja_id=:l and x.situacao='ATIVA' and x.produto_id in (select produto_id from venda_item where pai_id=:id) and (:c::int is null or x.cliente_id is distinct from :c::int) group by p.id, p.descricao having sum(x.qtde)>coalesce(max(e.qtde),0)", { l: ctx.loja_id, id: r.id, c: r.cliente_id || null });
      return { msg: `Venda ${r.id} baixada.`, troco: r2(pago - total), imprimir: true, alerta: res.length ? `Produto reservado para outro cliente: ${res.map((x) => `${x.descricao} (reservado ${n(x.reservado)}, sobrou ${n(x.tem)})`).join(', ')}.` : undefined };
    },
    async separar(t, ctx, r) {
      if (!(await itensDe(t, 'venda_item', r.id)).length) throw new Erro('A venda não tem produtos.');
      if (await um(t, "select id from separacao where tipo='VENDA' and doc_id=:id and situacao not in ('CONCLUIDA','CANCELADA') limit 1", { id: r.id })) throw new Erro('Esta venda já está na separação.');
      if (!(await separarVenda(t, ctx, r, true))) throw new Erro('Os produtos desta venda já foram separados e entregues.');
      const sem = await q(t, 'select p.descricao, coalesce(max(e.qtde),0) tem from venda_item i join produto p on p.id=i.produto_id left join estoque e on e.produto_id=i.produto_id and e.loja_id=:l where i.pai_id=:id group by p.id, p.descricao having sum(i.qtde)>coalesce(max(e.qtde),0) order by p.descricao', { id: r.id, l: ctx.loja_id });
      return { msg: `Venda ${r.id} mandada para a separação. Pode faturar depois: não vai separar de novo.`, alerta: sem.length ? `Falta estoque: ${sem.map((x) => `${x.descricao} (tem ${n(x.tem)})`).join(', ')}.` : undefined };
    },
    async reabrir(t, ctx, r) { const alerta = await estornarVenda(t, ctx, r); await upd(t, 'venda', r.id, { situacao: 'EM ABERTO', fechado_em: null, pagamentos: null }); return { msg: 'Venda reaberta. O estoque voltou.', alerta }; },
    async cancelar(t, ctx, r, d) {
      const alerta = r.situacao === 'BAIXADO' ? await estornarVenda(t, ctx, r) : undefined;
      await q(t, "update separacao set situacao='CANCELADA' where tipo='VENDA' and doc_id=:id and situacao<>'CONCLUIDA'", { id: r.id });
      await upd(t, 'venda', r.id, { situacao: 'CANCELADO', obs: `${r.obs || ''} CANCELADA: ${d.motivo || ''}`.trim() });
      await q(t, "update entrega set situacao='CANCELADO' where venda_id=:id and situacao in ('EM ABERTO','EM ROTA')", { id: r.id });
      return { msg: 'Venda cancelada.', alerta };
    },
    async entrega(t, ctx, r) {
      const ja = await um(t, "select id from entrega where venda_id=:id and situacao<>'CANCELADO' limit 1", { id: r.id });
      if (ja) return { abrir: ['entrega', ja.id], msg: 'Esta venda já tem entrega.' };
      const c = r.cliente_id ? await um(t, 'select * from cliente where id=:id', { id: r.cliente_id }) : {};
      // Regra do Wender: pedido fechado de manhã sai à tarde; fechado à tarde sai no outro dia.
      const manha = agora() < '12:00';
      // Quem entrega é o funcionário do estoque (Wender, 17/12/2026): vem o primeiro funcionário ativo marcado como entregador
      const ent = await um(t, "select id from funcionario where entregador and coalesce(situacao,'ATIVO')='ATIVO' order by id limit 1", {});
      const e = await ins(t, 'entrega', { data: hoje(), entregar_em: manha ? hoje() : somaDias(hoje(), 1), periodo: manha ? 'TARDE' : 'DIA TODO', venda_id: r.id, entregador_id: ent ? ent.id : null, receptor: r.nome || 'CONSUMIDOR', celular: c.celular, telefone: c.telefone, cep: c.cep, endereco: c.endereco, numero: c.numero, complemento: c.complemento, bairro: c.bairro, cidade: c.cidade, uf: c.uf, placa: r.placa, situacao: 'EM ABERTO', loja_id: ctx.loja_id, criado_por: ctx.usuario.login });
      for (const i of await itensDe(t, 'venda_item', r.id)) await ins(t, 'entrega_item', { pai_id: e.id, ordem: i.ordem, produto_id: i.produto_id, descricao: i.descricao, vendido: i.qtde, entregue: 0, entregar: i.qtde });
      return { msg: 'Entrega programada.', abrir: ['entrega', e.id] };
    },
    nfce: (t, ctx, r) => gerarNota(t, ctx, r, '65'),
    nfe: (t, ctx, r) => gerarNota(t, ctx, r, '55'),
    // Desconto acima do limite: o vendedor pede, o Wender manda um código pelo WhatsApp (gerado no celular dele)
    async pedir_lib(t, ctx, r, d) {
      const pct = r2(n(d.pct)); if (pct <= 0 || pct > 100) throw new Erro('Desconto inválido.');
      const cel = String(ctx.cfg.whatsapp_dono || '').replace(/\D/g, ''); if (cel.length < 10) throw new Erro('Falta o WhatsApp do dono em Configurações › Financeiro.');
      const bruto = (await q(t, 'select coalesce(sum(valor*qtde),0) b from venda_item where pai_id=:id', { id: r.id }))[0].b;
      const l = await ins(t, 'liberacao', { loja_id: ctx.loja_id, data: hoje(), hora: agora(), venda_id: r.id, pct, valor: r2((n(bruto) * pct) / 100), pedido_por: ctx.usuario.nome, motivo: d.motivo || null, situacao: 'PENDENTE', criado_por: ctx.usuario.login });
      const texto = `Pedido de desconto nº ${l.id}\nVenda ${r.id} - ${r.nome || 'CONSUMIDOR'}\nTotal ${n(bruto).toFixed(2)} | Desconto ${pct}% (R$ ${l.valor.toFixed(2)})\nPedido por: ${ctx.usuario.nome}${d.motivo ? `\nMotivo: ${d.motivo}` : ''}\n\nPara liberar, gere o código no app Liberar com o nº ${l.id} e ${pct}% e mande de volta.`;
      return { msg: `Pedido ${l.id} criado. Mande a mensagem para o Wender e espere o código.`, whats: { cel, texto } };
    },
    async codigo_lib(t, ctx, r, d) {
      const l = await um(t, "select * from liberacao where venda_id=:v and situacao='PENDENTE' order by id desc limit 1", { v: r.id });
      if (!l) throw new Erro('Não tem pedido de liberação aberto para esta venda.');
      const s = await segredoLiberacao(t); if (!s) throw new Erro('O Wender ainda não configurou o celular para liberar (Configurações › Liberação de desconto).');
      if (String(d.codigo || '').replace(/\D/g, '') !== (await codigoLiberacao(s, l.id, l.pct))) throw new Erro('Código errado. Confira com o Wender.');
      await upd(t, 'liberacao', l.id, { situacao: 'LIBERADA', liberado_em: `${dataBR(hoje())} ${agora()}`, liberado_por: 'CÓDIGO (WHATSAPP)' });
      return { msg: `Desconto de até ${n(l.pct)}% liberado. Agora pode pôr o desconto e gravar.` };
    },
  },
  liberacao: {
    async liberar(t, ctx, r) { await upd(t, 'liberacao', r.id, { situacao: 'LIBERADA', liberado_em: `${dataBR(hoje())} ${agora()}`, liberado_por: ctx.usuario.nome }); return { msg: 'Desconto liberado.' }; },
    async recusar(t, ctx, r) { await upd(t, 'liberacao', r.id, { situacao: 'RECUSADA', liberado_em: `${dataBR(hoje())} ${agora()}`, liberado_por: ctx.usuario.nome }); return { msg: 'Pedido recusado.' }; },
  },
  nfe: NOTA, nfce: NOTA,
  entrega: {
    async avisar(t, ctx, r) { await upd(t, 'entrega', r.id, { avisado: carimbo() }); return { msg: 'Aviso ao cliente anotado.' }; },
    async sair(t, ctx, r) { if (!r.entregador_id) throw new Erro('Escolha o entregador antes.'); await upd(t, 'entrega', r.id, { situacao: 'EM ROTA', saida: carimbo() }); return { msg: 'Saiu para entrega.' }; },
    async baixar(t, ctx, r) {
      const its = await itensDe(t, 'entrega_item', r.id); let falta = 0; let foi = 0;
      for (const i of its) {
        const q1 = n(i.entregar); const resta = r2(n(i.vendido) - n(i.entregue) - q1);
        if (q1 < 0 || resta < -0.0001) throw new Erro(`Quantidade a entregar maior que a vendida: ${i.descricao}`);
        foi += q1; falta += resta; await upd(t, 'entrega_item', i.id, { entregue: r2(n(i.entregue) + q1), entregar: resta });
      }
      if (!foi) throw new Erro('Informe as quantidades na coluna Entregar.');
      await upd(t, 'entrega', r.id, { situacao: falta > 0 ? 'PARCIAL' : 'ENTREGUE', entregue_em: carimbo() });
      return { msg: falta > 0 ? 'Entrega parcial gravada.' : 'Entrega concluída.' };
    },
    cancelar: simplesCancelar('entrega'),
  },
  devolucao: {
    async baixar(t, ctx, r) {
      const v = await um(t, 'select * from venda where id=:id', { id: r.venda_id });
      if (!v || v.situacao !== 'BAIXADO') throw new Erro('A venda precisa estar baixada.');
      const its = (await itensDe(t, 'devolucao_item', r.id)).filter((i) => n(i.qtde) > 0);
      if (!its.length) throw new Erro('Informe os produtos devolvidos.');
      for (const i of its) {
        let resta = n(i.qtde);
        for (const l of ordemDevolver(await q(t, 'select * from venda_item where pai_id=:v and produto_id=:p order by id', { v: v.id, p: i.produto_id }), i, fatorVenda(v))) {
          const k = Math.min(resta, n(l.qtde) - n(l.devolvido)); if (k <= 0) continue;
          await upd(t, 'venda_item', l.id, { devolvido: n(l.devolvido) + k }); resta = r2(resta - k);
        }
        if (resta > 0) throw new Erro(`Quantidade devolvida maior que a vendida: ${i.descricao}`);
        await mover(t, ctx, { produto_id: i.produto_id, qtde: n(i.qtde), tipo: 'DEVOLUCAO', doc: r.id, pessoa: v.nome, valor: i.valor });
      }
      // Volta o que o cliente pagou (com o desconto da venda). Conta pelo acumulado: em várias devoluções a soma não passa do pago nem perde centavo.
      const bruto = n((await um(t, 'select coalesce(sum(devolvido*valor),0) b from venda_item where pai_id=:v', { v: v.id })).b);
      const antes = n((await um(t, "select coalesce(sum(total),0) s from devolucao where venda_id=:v and situacao='BAIXADO' and id<>:id", { v: v.id, id: r.id })).s);
      const total = Math.max(0, r2(r2(bruto * fatorVenda(v)) - antes)); if (total !== n(r.total)) await upd(t, 'devolucao', r.id, { total });
      const abatidos = [];
      const abater = async () => {
        let resta = total;
        for (const p of await q(t, "select * from receber where venda_id=:v and situacao='EM ABERTO' order by vencimento desc", { v: v.id })) {
          const k = Math.min(resta, r2(n(p.valor) - n(p.haver))); if (k <= 0) continue; const novo = r2(n(p.valor) - k); abatidos.push(p);
          await upd(t, 'receber', p.id, { valor: novo, situacao: novo <= 0.004 ? 'CANCELADO' : novo <= n(p.haver) + 0.004 ? 'BAIXADO' : 'EM ABERTO', obs: `${p.obs || ''} ABATIDO ${k.toFixed(2)} DEVOLUCAO ${r.id}`.trim() }); resta = r2(resta - k);
        }
        return resta;
      };
      let nota = '';
      if (r.destino === 'DINHEIRO DO CAIXA') {
        // Venda a prazo ainda não paga: primeiro abate o que o cliente deve dela; do caixa só sai o que ele já pagou
        const sai = await abater();
        if (sai > 0.004) await lancar(t, ctx, { operacao: 'SAIDA', valor: sai, conta_id: await contaId(t, 'ESTORNOS', 'SAIDA'), origem: 'DEVOLUCAO', doc: r.id, historico: `DEVOLUCAO DA VENDA ${v.id} - ${v.nome || ''}` });
        nota = ` Devolver em dinheiro: ${Math.max(0, sai).toFixed(2).replace('.', ',')}.${total - sai > 0.004 ? ` Abatido do que o cliente devia: ${r2(total - sai).toFixed(2).replace('.', ',')}.` : ''}`;
      }
      else if (r.destino === 'CREDITO PARA O CLIENTE') {
        if (!v.cliente_id) throw new Erro('Venda sem cliente cadastrado: escolha devolver em dinheiro.');
        await ins(t, 'credito', { cliente_id: v.cliente_id, data: hoje(), valor: total, origem: 'DEVOLUCAO ' + r.id });
      } else {
        const resta = await abater();
        if (resta > 0.004) { if (!v.cliente_id) throw new Erro('Não há parcelas em aberto para abater.'); await ins(t, 'credito', { cliente_id: v.cliente_id, data: hoje(), valor: resta, origem: 'DEVOLUCAO ' + r.id }); }
      }
      await upd(t, 'devolucao', r.id, { situacao: 'BAIXADO' });
      // Crédito vai direto para o nome do cliente, sem passar pelo caixa (pedido do Wender, 16/12).
      const cred = n((await um(t, "select coalesce(sum(valor),0) v from credito where origem=:o", { o: 'DEVOLUCAO ' + r.id })).v);
      if (cred > 0) return { alerta: avisoBoleto(abatidos), msg: `Devolução baixada. O estoque voltou e ${cred.toFixed(2).replace('.', ',')} ficou de crédito para ${v.nome || 'o cliente'}. Aparece na próxima venda dele.${n(ctx.cfg.credito_meses) ? ` Só esse cliente pode usar, até ${dataBR(somaMeses(hoje(), n(ctx.cfg.credito_meses)))}.` : ''}` };
      return { msg: `Devolução baixada. O estoque voltou.${nota}`, alerta: avisoBoleto(abatidos) };
    },
    cancelar: simplesCancelar('devolucao'),
  },
  acerto: {
    async baixar(t, ctx, r) { await mover(t, ctx, { produto_id: r.produto_id, qtde: r.operacao === 'SAIDA' ? -n(r.qtde) : n(r.qtde), tipo: 'ACERTO', doc: r.id, pessoa: r.motivo }); await upd(t, 'acerto', r.id, { situacao: 'BAIXADO' }); return { msg: 'Estoque acertado.' }; },
    cancelar: simplesCancelar('acerto'),
  },
  balanco: {
    async baixar(t, ctx, r) {
      let k = 0;
      for (const i of await itensDe(t, 'balanco_item', r.id)) {
        const e = await um(t, 'select qtde from estoque where produto_id=:p and loja_id=:l', { p: i.produto_id, l: ctx.loja_id });
        const dif = r2(n(i.qtde) - n(e && e.qtde)); await upd(t, 'balanco_item', i.id, { estoque_ant: n(e && e.qtde) });
        if (dif) { await mover(t, ctx, { produto_id: i.produto_id, qtde: dif, tipo: 'BALANCO', doc: r.id, pessoa: r.motivo, forcar: true }); k += 1; }
      }
      await upd(t, 'balanco', r.id, { situacao: 'BAIXADO' }); return { msg: `Balanço gravado. ${k} produto(s) corrigido(s).` };
    },
    cancelar: simplesCancelar('balanco'),
  },
  consignacao: {
    async consignar(t, ctx, r) { for (const i of await itensDe(t, 'consignacao_item', r.id)) await mover(t, ctx, { produto_id: i.produto_id, qtde: -n(i.qtde), tipo: 'CONSIGNACAO', doc: r.id }); await upd(t, 'consignacao', r.id, { situacao: 'CONSIGNADO' }); return { msg: 'Entregue em consignação.' }; },
    async acertar(t, ctx, r, d) {
      const its = await itensDe(t, 'consignacao_item', r.id); const vend = [];
      for (const i of its) {
        const dev = n((d.devolvida || {})[i.id]); const venda = r2(n(i.qtde) - dev);
        if (dev < 0 || venda < 0) throw new Erro('Quantidade devolvida maior que a entregue.');
        await upd(t, 'consignacao_item', i.id, { devolvida: dev, vendida: venda });
        await mover(t, ctx, { produto_id: i.produto_id, qtde: n(i.qtde), tipo: 'VOLTA CONSIGNACAO', doc: r.id }); // a venda gerada tira de novo o que foi vendido
        if (venda > 0) vend.push({ ...i, qtde: venda });
      }
      await upd(t, 'consignacao', r.id, { situacao: 'ACERTADO' });
      if (!vend.length) return { msg: 'Tudo devolvido ao estoque.' };
      const c = await um(t, 'select razao from cliente where id=:id', { id: r.cliente_id }); const total = r2(vend.reduce((s, i) => s + n(i.valor) * n(i.qtde), 0));
      const v = await ins(t, 'venda', { data: hoje(), hora: agora(), cliente_id: r.cliente_id, nome: c && c.razao, vendedor_id: ctx.usuario.funcionario_id, total_bruto: total, total_liquido: total, desconto: 0, origem: 'CONSIGNACAO ' + r.id, situacao: 'EM ABERTO', loja_id: ctx.loja_id, criado_por: ctx.usuario.login, operador: ctx.usuario.nome });
      for (const [k, i] of vend.entries()) { const p = await um(t, 'select und,custo_base from produto where id=:id', { id: i.produto_id }); await ins(t, 'venda_item', { pai_id: v.id, ordem: k, produto_id: i.produto_id, descricao: i.descricao, qtde: i.qtde, und: p.und, valor: i.valor, total: r2(n(i.valor) * n(i.qtde)), custo: p.custo_base, devolvido: 0 }); }
      return { msg: `Acerto feito. Venda ${v.id} criada com o que foi vendido.`, abrir: ['venda', v.id] };
    },
    async cancelar(t, ctx, r) { if (r.situacao === 'CONSIGNADO') for (const i of await itensDe(t, 'consignacao_item', r.id)) await mover(t, ctx, { produto_id: i.produto_id, qtde: n(i.qtde), tipo: 'VOLTA CONSIGNACAO', doc: r.id }); await upd(t, 'consignacao', r.id, { situacao: 'CANCELADO' }); return { msg: 'Cancelado.' }; },
  },
  reserva: { async liberar(t, ctx, r) { await upd(t, 'reserva', r.id, { situacao: 'LIBERADA' }); return { msg: 'Reserva liberada.' }; } },
  transferencia: {
    async enviar(t, ctx, r) {
      if (r.loja_id !== ctx.loja_id) throw new Erro('Só a loja de origem envia.');
      const its = await itensDe(t, 'transferencia_item', r.id); if (!its.length) throw new Erro('Inclua os produtos.');
      const d = await um(t, 'select fantasia from loja where id=:id', { id: r.destino_id });
      for (const i of its) await mover(t, ctx, { produto_id: i.produto_id, qtde: -n(i.qtde), tipo: 'TRANSF. SAIDA', doc: r.id, pessoa: d && d.fantasia });
      await upd(t, 'transferencia', r.id, { situacao: 'ENVIADA', enviada_em: carimbo() });
      if (ctx.cfg.gerar_separacao) { const s = await ins(t, 'separacao', { loja_id: ctx.loja_id, tipo: 'TRANSFERENCIA', doc_id: r.id, data: hoje(), situacao: 'FILA' }); for (const i of its) await ins(t, 'separacao_item', { separacao_id: s.id, produto_id: i.produto_id, qtde: i.qtde }); }
      return { msg: 'Enviada. A outra loja confirma em Receber.' };
    },
    async receber(t, ctx, r, d) {
      if (r.destino_id !== ctx.loja_id) throw new Erro('Só a loja de destino recebe. Troque a loja no topo.');
      const o = await um(t, 'select fantasia from loja where id=:id', { id: r.loja_id }); let dif = 0;
      for (const i of await itensDe(t, 'transferencia_item', r.id)) {
        const k = d.recebida && d.recebida[i.id] !== undefined ? n(d.recebida[i.id]) : n(i.qtde);
        if (k < 0 || k > n(i.qtde)) throw new Erro(`Quantidade recebida maior que a enviada: ${i.descricao}`);
        if (k !== n(i.qtde)) dif += 1;
        await upd(t, 'transferencia_item', i.id, { recebida: k });
        await mover(t, ctx, { produto_id: i.produto_id, qtde: k, tipo: 'TRANSF. ENTRADA', doc: r.id, pessoa: o && o.fantasia });
      }
      await upd(t, 'transferencia', r.id, { situacao: 'RECEBIDA', recebida_em: carimbo(), obs: dif ? `${r.obs || ''} RECEBIDA COM DIFERENCA EM ${dif} ITEM(NS)`.trim() : r.obs });
      return { msg: dif ? `Recebida com diferença em ${dif} item(ns).` : 'Recebida. Estoque atualizado.' };
    },
    async nota(t, ctx, r) {
      const d = await um(t, 'select * from loja where id=:id', { id: r.destino_id });
      const its = (await q(t, 'select i.*, p.ncm, p.und pund from transferencia_item i join produto p on p.id=i.produto_id where pai_id=:id', { id: r.id })).map((i) => ({ produto_id: i.produto_id, descricao: i.descricao, ncm: i.ncm, cst: '400', cfop: '5152', qtde: i.qtde, und: i.pund, valor: n(i.valor) }));
      const reg = { modelo: '55', serie: ctx.cfg.serie_nfe, emissao: hoje(), cfop: '5152', nome: d.razao, doc: d.doc, ie: d.ie, endereco: d.endereco, cidade: d.cidade, uf: d.uf, csosn: '400', obs: `TRANSFERENCIA ${r.id} ENTRE LOJAS`, situacao: 'EM ABERTO', loja_id: ctx.loja_id, criado_por: ctx.usuario.login };
      CALC.nfe(reg, { itens: its }); const nf = await ins(t, 'nota', reg);
      for (const [k, i] of its.entries()) await ins(t, 'nota_item', { ...i, pai_id: nf.id, ordem: k });
      return { msg: 'NF-e de transferência criada.', abrir: ['nfe', nf.id] };
    },
    async cancelar(t, ctx, r) { if (r.loja_id !== ctx.loja_id) throw new Erro('Só a loja de origem cancela.'); if (r.situacao === 'ENVIADA') for (const i of await itensDe(t, 'transferencia_item', r.id)) await mover(t, ctx, { produto_id: i.produto_id, qtde: n(i.qtde), tipo: 'TRANSF. CANCELADA', doc: r.id }); await q(t, "update separacao set situacao='CANCELADA' where tipo='TRANSFERENCIA' and doc_id=:id and situacao<>'CONCLUIDA'", { id: r.id }); await upd(t, 'transferencia', r.id, { situacao: 'CANCELADO' }); return { msg: 'Cancelada.' }; },
  },
  entrada: {
    async baixar(t, ctx, r) {
      const its = await itensDe(t, 'entrada_item', r.id); if (!its.length) throw new Erro('A nota não tem produtos.');
      const solto = its.filter((i) => !i.produto_id); if (solto.length) throw new Erro(`${solto.length} item(ns) sem produto ligado. Ex.: ${solto[0].descricao}`);
      if (ctx.cfg.exigir_conferencia && r.conferencia !== 'CONFERIDA') throw new Erro('Falta conferir a mercadoria no celular (Stock > Conferência).');
      for (const i of its) {
        const p = await um(t, 'select * from produto where id=:id', { id: i.produto_id });
        const est = n((await um(t, 'select coalesce(sum(greatest(qtde,0)),0) q from estoque where produto_id=:id', { id: p.id })).q);
        const medio = ctx.cfg.forma_custo === 'MEDIO' && n(p.custo_base) > 0 && est > 0 ? r2((est * n(p.custo_base) + n(i.qtde) * n(i.custo)) / (est + n(i.qtde))) : n(i.custo);
        await mover(t, ctx, { produto_id: p.id, qtde: n(i.qtde), tipo: 'ENTRADA', doc: r.id, pessoa: r.nome, custo: i.custo, valor: i.valor });
        await upd(t, 'produto', p.id, { custo_inicial: i.valor, custo_frete: i.frete, custo_entrada: i.custo, custo_base: medio, lucro: i.lucro, preco: n(i.preco) > 0 && !p.fixo ? i.preco : p.preco, ncm: p.ncm || i.ncm, barras: p.barras || i.barras });
        if (i.lote || i.validade) await ins(t, 'lote', { produto_id: p.id, loja_id: ctx.loja_id, lote: i.lote, validade: i.validade, qtde: i.qtde, entrada_id: r.id });
        if (i.cod_fornecedor) await q(t, 'insert into produto_fornecedor(fornecedor_id,codigo,produto_id,fator) values(:f,:c,:p,:x) on conflict(fornecedor_id,codigo) do update set produto_id=excluded.produto_id, fator=excluded.fator', { f: r.fornecedor_id, c: i.cod_fornecedor, p: p.id, x: n(i.fator) || 1 });
      }
      let parc = 0;
      if (r.gera_pagar !== false && n(r.total_nota) > 0) {
        const dias = lerDias(r.parcelas); const xml = n(r.total_xml); // o valor da nota manda: o preço por unidade é arredondado
        const partes = dividir(xml && Math.abs(xml - n(r.total_nota)) <= Math.max(1, xml * 0.005) ? xml : r.total_nota, dias.length); parc = dias.length;
        const conta_id = await contaId(t, 'MERCADORIA P/ REVENDA', 'SAIDA');
        for (const [k, d] of dias.entries()) await ins(t, 'pagar', { fornecedor_id: r.fornecedor_id, entrada_id: r.id, emissao: r.emissao || hoje(), vencimento: somaDias(r.emissao || hoje(), d), docto: `${r.docto}-${k + 1}/${dias.length}`, nota: r.docto, tipo_doc: 'BOLETO', valor: partes[k], haver: 0, conta_id, situacao: 'EM ABERTO', loja_id: ctx.loja_id, criado_por: ctx.usuario.login });
      }
      await upd(t, 'entrada', r.id, { situacao: 'BAIXADO', pendencia: null });
      return { msg: `Entrada feita. Estoque, custo e preço atualizados${parc ? ` e ${parc} conta(s) a pagar criada(s)` : ''}.` };
    },
    async estornar(t, ctx, r) {
      if (await um(t, 'select id from pagar where entrada_id=:id and haver>0 limit 1', { id: r.id })) throw new Erro('Já tem pagamento desta nota. Estorne o pagamento primeiro.');
      for (const i of await itensDe(t, 'entrada_item', r.id)) {
        // tira esta compra do custo médio; senão, dar entrada de novo conta a mesma compra duas vezes
        const p = await um(t, 'select custo_base from produto where id=:id', { id: i.produto_id }); const est = n((await um(t, 'select coalesce(sum(greatest(qtde,0)),0) q from estoque where produto_id=:id', { id: i.produto_id })).q); const fica = r2(est - n(i.qtde));
        if (ctx.cfg.forma_custo === 'MEDIO' && fica > 0) { const c = r2((est * n(p.custo_base) - n(i.qtde) * n(i.custo)) / fica); if (c > 0) await upd(t, 'produto', i.produto_id, { custo_base: c }); }
        await mover(t, ctx, { produto_id: i.produto_id, qtde: -n(i.qtde), tipo: 'ESTORNO ENTRADA', doc: r.id, pessoa: r.nome });
      }
      await q(t, "update pagar set situacao='CANCELADO' where entrada_id=:id", { id: r.id }); await q(t, 'delete from lote where entrada_id=:id', { id: r.id });
      await upd(t, 'entrada', r.id, { situacao: 'EM ABERTO' }); return { msg: 'Entrada estornada. O preço de venda não volta sozinho: confira.' };
    },
    cancelar: simplesCancelar('entrada'),
  },
  lista_compra: {
    async cotar(t, ctx, r) {
      const c = await ins(t, 'cotacao', { data: hoje(), descricao: r.descricao, total: 0, situacao: 'EM ABERTO', loja_id: ctx.loja_id, criado_por: ctx.usuario.login });
      for (const i of await itensDe(t, 'lista_compra_item', r.id)) await ins(t, 'cotacao_item', { pai_id: c.id, ordem: i.ordem, produto_id: i.produto_id, descricao: i.descricao, qtde: i.qtde, und: 'UN', valor: 0, total: 0 });
      return { msg: 'Cotação criada.', abrir: ['cotacao', c.id] };
    },
  },
  caixa: { async cancelar(t, ctx, r) { if (r.origem && r.origem !== 'MANUAL') throw new Erro(`Este lançamento veio de ${r.origem} ${r.doc}. Estorne por lá.`); await upd(t, 'caixa', r.id, { situacao: 'CANCELADO' }); return { msg: 'Lançamento cancelado.' }; } },
  cheque: { async estornar(t, ctx, r) { await q(t, "update caixa set situacao='CANCELADO' where origem='CHEQUE' and doc=:d", { d: String(r.id) }); await upd(t, 'cheque', r.id, { situacao: 'EM CARTEIRA' }); return { msg: 'Cheque voltou para a carteira. O lançamento do caixa foi cancelado.' }; },
    async compensar(t, ctx, r, d) { await lancar(t, ctx, { operacao: 'ENTRADA', valor: r.valor, patrimonio_id: d.patrimonio_id, conta_id: await contaId(t, 'RECEITAS OPERACIONAIS'), origem: 'CHEQUE', doc: r.id, historico: `CHEQUE ${r.numero} - ${r.nome}` }); await upd(t, 'cheque', r.id, { situacao: 'COMPENSADO' }); return { msg: 'Cheque compensado.' }; } },
  pagar: TITULO('pagar'), receber: TITULO('receber'),
};
void precificar; void caixaPadrao;
