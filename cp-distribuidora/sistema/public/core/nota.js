// Entrada da nota de compra feita pelo estoquista (pedido do Wender, 22/12/2026: hoje são 3 planilhas para uma nota).
// O estoquista só liga produto, diz quantas unidades vem na caixa e conta. ST, frete, custo e preço saem sozinhos (CALC.entrada).
// Tudo certo: dá a entrada na hora. Alguma coisa estranha: a nota fica para o administrador, com o motivo escrito.
import { CALC, n, r2 } from './esquema.js';
import { Erro, q, um, ins, upd, registrar } from './base.js';
import { ACOES } from './acoes.js';

const limpo = (v) => String(v ?? '').trim();
const itensDe = (t, id) => q(t, 'select * from entrada_item where pai_id=:id order by ordem,id', { id });
const aberta = async (t, ctx, id) => { const r = await um(t, 'select * from entrada where id=:id and loja_id=:l for update', { id: n(id), l: ctx.loja_id }); if (!r) throw new Erro('Nota não encontrada.'); if (r.situacao !== 'EM ABERTO') throw new Erro(`Esta nota está ${r.situacao}.`); return r; };

// Caixa com N unidades: a nota vem em caixa, o estoque é em unidade. Sempre parte dos números originais da nota.
export function porFator(i, fator) {
  const f = n(fator) > 0 ? n(fator) : 1;
  if (i.qtde_nf == null) Object.assign(i, { qtde_nf: n(i.qtde), valor_nf: n(i.valor), ipi_nf: n(i.ipi), icms_nf: n(i.icms) });
  return Object.assign(i, { fator: f, qtde: Math.round(n(i.qtde_nf) * f * 1e4) / 1e4, valor: r2(n(i.valor_nf) / f), ipi: r2(n(i.ipi_nf) / f), icms: r2(n(i.icms_nf) / f) });
}

const palavras = (s) => [...new Set(limpo(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/(\d),(\d)/g, '$1.$2').replace(/(\d)\s+(ml|l|lt|kg|g|un)\b/g, '$1$2').split(/[^a-z0-9.]+/).filter((x) => x.length > 1))];
export function parecidos(desc, prods) {
  const a = palavras(desc); if (!a.length) return [];
  return prods.map((p) => { const b = palavras(p.descricao); const k = a.filter((x) => b.includes(x)).length; return { id: p.id, descricao: p.descricao, foto1: p.foto1, nota: k / Math.max(1, Math.min(a.length, b.length)), k }; }).filter((x) => x.k >= 2 && x.nota >= 0.5).sort((x, y) => y.nota - x.nota || y.k - x.k).slice(0, 3);
}

// Refaz ST, frete, custo e preço de todos os itens. Preço que o administrador digitou continua (menos no item que mudou).
async function refazer(t, ctx, r, its, mudou) {
  const auto = its.map((i) => ({ ...i })); CALC.entrada({ ...r }, { itens: auto }, ctx.cfg);
  for (const [k, i] of its.entries()) if (i.id !== mudou && n(i.preco) && Math.abs(n(i.preco) - n(auto[k].preco)) > 0.01) i.preco_manual = true;
  CALC.entrada(r, { itens: its }, ctx.cfg);
  for (const i of its) await upd(t, 'entrada_item', i.id, { qtde: i.qtde, valor: i.valor, ipi: i.ipi, icms: i.icms, mva: i.mva, st: i.st, frete: i.frete, custo: i.custo, lucro: i.lucro, preco: i.preco, fator: i.fator, qtde_nf: i.qtde_nf, valor_nf: i.valor_nf, ipi_nf: i.ipi_nf, icms_nf: i.icms_nf });
  await upd(t, 'entrada', r.id, { total_produto: r.total_produto, total_nota: r.total_nota, frete_pago: r.frete_pago });
}

async function abrir(t, ctx, d) {
  const r = await um(t, 'select id,nome,docto,emissao,situacao,frete_pago,pendencia,conferente from entrada where id=:id and loja_id=:l', { id: n(d.id), l: ctx.loja_id }); if (!r) throw new Erro('Nota não encontrada.');
  // sem custo e sem a quantidade da nota: a contagem é às cegas, de propósito
  const itens = await q(t, 'select i.id,i.produto_id,i.descricao,i.und,i.barras,i.fator,i.fator_xml,i.conferido,i.cod_fornecedor,p.descricao produto,p.foto1,p.und und_produto from entrada_item i left join produto p on p.id=i.produto_id where i.pai_id=:id order by i.ordem,i.id', { id: r.id });
  if (itens.some((i) => !i.produto_id)) { const prods = await q(t, "select id,descricao,foto1 from produto where situacao='ATIVO'", {}); for (const i of itens) if (!i.produto_id) i.parecidos = parecidos(i.descricao, prods); }
  return { r, itens };
}

async function guardarItem(t, ctx, d) {
  const r = await aberta(t, ctx, d.id); const its = await itensDe(t, r.id); const i = its.find((x) => x.id === n(d.item)); if (!i) throw new Erro('Item não encontrado.');
  if (d.conferido !== undefined) { const c = d.conferido === null || d.conferido === '' ? null : Number(d.conferido); if (c !== null && !(c >= 0 && c < 1e7)) throw new Erro('Quantidade inválida.'); await upd(t, 'entrada_item', i.id, { conferido: c }); return abrir(t, ctx, d); }
  if (d.novo) {
    if (i.produto_id) throw new Erro('Item já ligado.'); const cod = i.barras && await um(t, 'select id,descricao from produto where barras=:b limit 1', { b: i.barras }); if (cod) throw new Erro(`Já existe: ${cod.id} - ${cod.descricao}. Ligue a ele.`);
    const p = await ins(t, 'produto', { descricao: i.descricao, ncm: i.ncm, barras: i.barras, und: n(i.fator) > 1 ? 'UN' : i.und || 'UN', preco: 0, ref_original: i.cod_fornecedor, cst: '102', cfop: '5102', ctrl: true, faturar: true, repor: true, desconto: true, revisar_fiscal: true, situacao: 'ATIVO', criado_por: ctx.usuario.login });
    i.produto_id = p.id; await registrar(t, ctx, 'INCLUIR', 'produto', p.id, `${i.descricao} (entrada ${r.id})`);
  } else if (d.produto_id !== undefined) {
    const p = d.produto_id === null ? null : await um(t, "select id,lucro from produto where id=:id and situacao='ATIVO'", { id: n(d.produto_id) }); if (d.produto_id !== null && !p) throw new Erro('Produto não encontrado.');
    i.produto_id = p ? p.id : null; if (p) i.lucro = p.lucro ?? ctx.cfg.lucro;
  }
  if (d.fator !== undefined) { const f = Number(d.fator); if (!(f > 0 && f <= 10000)) throw new Erro('Diga quantas unidades vem em cada embalagem.'); porFator(i, f); }
  await upd(t, 'entrada_item', i.id, { produto_id: i.produto_id }); await refazer(t, ctx, r, its, i.id); return abrir(t, ctx, d);
}

async function bipar(t, ctx, d) {
  const r = await aberta(t, ctx, d.id); const c = limpo(d.codigo); if (!c) throw new Erro('Bipe o produto.');
  const p = await um(t, "select id,barras,fardo_barras,fardo_qtde from produto where barras=:c or fardo_barras=:c or id::text=ltrim(:c,'0') order by (barras=:c or fardo_barras=:c) desc nulls last limit 1", { c });
  const i = await um(t, 'select * from entrada_item where pai_id=:id and (barras=:c or barras_cx=:c or produto_id=:p) order by (coalesce(conferido,0)<qtde) desc, ordem limit 1', { id: r.id, c, p: p ? p.id : 0 });
  if (!i) return { errado: true, msg: 'Este produto não está na nota.' };
  const vezes = i.barras_cx === c && i.barras_cx !== i.barras ? n(i.fator) || 1 : p && p.fardo_barras === c ? n(p.fardo_qtde) || 1 : 1;
  await upd(t, 'entrada_item', i.id, { conferido: n(i.conferido) + vezes }); return { ...(await abrir(t, ctx, d)), msg: `${i.descricao} (+${vezes})` };
}

async function concluir(t, ctx, d) {
  const r = await aberta(t, ctx, d.id); const its = await itensDe(t, r.id); if (!its.length) throw new Erro('A nota não tem produtos.');
  const solto = its.filter((i) => !i.produto_id); if (solto.length) throw new Erro(`Falta dizer qual é o produto: ${solto[0].descricao}`);
  const sem = its.filter((i) => i.conferido == null); if (sem.length) throw new Erro(`Falta contar: ${sem[0].descricao}`);
  if (d.frete_pago !== undefined && d.frete_pago !== null && d.frete_pago !== '') { const f = Number(d.frete_pago); if (!(f >= 0 && f < 1e6)) throw new Erro('Valor do frete inválido.'); r.frete_pago = r2(f); }
  await refazer(t, ctx, r, its);
  const falta = []; const dif = its.filter((i) => Math.abs(n(i.conferido) - n(i.qtde)) > 0.0001); const antes = {};
  if (dif.length) falta.push(`CONTAGEM DIFERENTE: ${dif.map((i) => `${i.descricao} (nota ${n(i.qtde)}, contou ${n(i.conferido)})`).join('; ')}`);
  if (!n(r.valor_st)) { const f = new Set(); for (const i of its) { const c = String(i.ncm || '').replace(/\D/g, ''); if (!n(i.mva) && !(c && await um(t, "select 1 from mva where :n like replace(ncm,'.','')||'%' limit 1", { n: c }))) f.add(c || 'SEM NCM'); } if (f.size) falta.push(`NCM FORA DA TABELA DE ST: ${[...f].join(', ')}`); }
  const lim = n(ctx.cfg.entrada_preco_max); const salto = [];
  for (const i of its) { const p = await um(t, 'select id,preco,fixo from produto where id=:id', { id: i.produto_id }); antes[i.produto_id] = n(p.preco); if (!p.fixo && lim > 0 && n(p.preco) > 0 && Math.abs(n(i.preco) / n(p.preco) - 1) * 100 > lim) salto.push(`${i.descricao} (de ${n(p.preco).toFixed(2)} para ${n(i.preco).toFixed(2)})`.replace(/(\d)\.(\d\d)/g, '$1,$2')); }
  if (salto.length) falta.push(`PREÇO MUDOU MAIS DE ${lim}%: ${salto.join('; ')}`);
  if (!ctx.cfg.estoquista_entrada && !ctx.perfil.admin) falta.push('CONFERIR E BAIXAR');
  await upd(t, 'entrada', r.id, { conferencia: dif.length ? 'DIVERGENTE' : 'CONFERIDA', conferente: ctx.usuario.nome, pendencia: falta.join(' · ') || null });
  if (falta.length) { await registrar(t, ctx, 'ENTRADA PARA CONFERIR', 'entrada', r.id, falta.join(' · ').slice(0, 900)); return { pronto: false, motivos: [dif.length && `${dif.length} produto(s) com quantidade diferente da nota: ${dif.map((i) => i.descricao).join(', ')}`, falta.some((x) => x.startsWith('NCM')) && 'Produto fora da tabela de ST', salto.length && `${salto.length} preço(s) mudaram demais`, falta.includes('CONFERIR E BAIXAR') && 'A loja pede a conferência do administrador'].filter(Boolean) }; }
  const x = await ACOES.entrada.baixar(t, ctx, await um(t, 'select * from entrada where id=:id', { id: r.id })); await registrar(t, ctx, 'BAIXAR', 'entrada', r.id, `ESTOQUISTA: ${ctx.usuario.nome}`);
  const g = await q(t, 'select p.id,p.descricao,p.preco,p.foto1,e.locacao from entrada_item i join produto p on p.id=i.produto_id left join estoque e on e.produto_id=p.id and e.loja_id=:l where i.pai_id=:id group by p.id,p.descricao,p.preco,p.foto1,e.locacao order by e.locacao nulls first,p.descricao', { id: r.id, l: ctx.loja_id });
  return { pronto: true, msg: ctx.perfil.admin ? x.msg : 'Entrada feita. Estoque e preço atualizados.', guardar: g.map((p) => ({ ...p, mudou: n(p.preco) !== antes[p.id], antes: antes[p.id] })) };
}

export const NOTA = {
  lista: async (t, ctx) => ({ linhas: await q(t, "select e.id,e.nome,e.docto,e.entrada,e.pendencia,(select count(*) from entrada_item i where i.pai_id=e.id) itens from entrada e where e.situacao='EM ABERTO' and e.loja_id=:l order by e.id desc", { l: ctx.loja_id }) }),
  abrir, item: guardarItem, bipar, concluir,
};
