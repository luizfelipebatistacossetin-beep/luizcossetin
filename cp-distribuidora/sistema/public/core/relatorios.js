// Relatórios. Cada um devolve linhas prontas; a tela, a impressão e o Excel usam a mesma saída.
import { n, r2, creditoValido, somaDias, diasEntre, encargos } from './esquema.js';
import { q, um, hoje, dataBR } from './base.js';

const c = (s) => { const [k, l, t = 'texto'] = s.split('|'); return { n: k, l, t }; };
const V = "v.situacao='BAIXADO' and (:loja::int is null or v.loja_id=:loja) and v.data between :de and :ate";
const PER = ['de', 'ate'];
// já sem o que foi devolvido e com o desconto da venda dividido pelos produtos (as vendas do Noturno ficam como vieram)
const liq = "((i.total - coalesce(i.devolvido,0)*i.valor) * case when v.total_bruto>0 and coalesce(v.criado_por,'')<>'HISTORICO NOTURNO' then 1-coalesce(v.desconto,0)/v.total_bruto else 1 end)";
const qliq = '(i.qtde - coalesce(i.devolvido,0))';
// Total da venda já sem as devoluções dela. A devolução desconta no dia e no vendedor da venda, não no dia em que o produto voltou.
const DEV = "coalesce((select sum(d.total) from devolucao d where d.venda_id=v.id and d.situacao='BAIXADO'),0)";
export const vliq = `(v.total_liquido - ${DEV})`;
// Quem escolhe "não descontar" vê a mesma conta com a devolução zerada
export const comDev = (sql, dev) => (dev === false ? sql.split(DEV).join('0').split('coalesce(i.devolvido,0)').join('0') : sql);

export async function curvaABC(t, p) {
  const l = await q(t, comDev(`select i.produto_id cod, max(p.descricao) descricao, max(m.descricao) marca, sum(${qliq}) qtde, sum(${liq}) total, max(coalesce(e.qtde,0)) estoque
    from venda_item i join venda v on v.id=i.pai_id join produto p on p.id=i.produto_id left join marca m on m.id=p.marca_id left join (select produto_id, sum(qtde) qtde from estoque where (:loja::int is null or loja_id=:loja) group by 1) e on e.produto_id=p.id
    where ${V} group by i.produto_id having sum(${liq})>0 order by total desc`, p.dev), p);
  const total = l.reduce((s, x) => s + n(x.total), 0); let ac = 0;
  for (const [k, x] of l.entries()) { const antes = total ? ac / total : 0; ac += n(x.total); x.pos = k + 1; x.pct = r2((n(x.total) / total) * 100); x.acum = r2((ac / total) * 100); x.classe = antes < 0.8 ? 'A' : antes < 0.95 ? 'B' : 'C'; }
  const classes = ['A', 'B', 'C'].map((k) => { const f = l.filter((x) => x.classe === k); const v = f.reduce((s, x) => s + n(x.total), 0); return { classe: k, itens: f.length, total: r2(v), pct: total ? r2((v / total) * 100) : 0 }; });
  return { linhas: l, classes, total: r2(total) };
}

// O que comprar (áudios do Wender, 22/12/2026): cobre 30, 60 ou 90 dias, diz o motivo e o que dá para incluir no mesmo pedido para fechar o frete.
export async function oQueComprar(t, p) {
  const dias = n(p.dias) || 30; const H = hoje(); const arg = { loja: p.loja || null, marca: p.marca || null, d30: somaDias(H, -30), d60: somaDias(H, -60), d90: somaDias(H, -90) };
  const l = await q(t, `with s as (select i.produto_id, sum(case when v.data>=:d30 then ${qliq} else 0 end) v30, sum(case when v.data>=:d60 then ${qliq} else 0 end) v60, sum(case when v.data>=:d90 then ${qliq} else 0 end) v90, min(v.data) prim, max(v.data) ult from venda_item i join venda v on v.id=i.pai_id where v.situacao='BAIXADO' and (:loja::int is null or v.loja_id=:loja) group by 1),
      u as (select distinct on (ei.produto_id) ei.produto_id, ei.valor, en.fornecedor_id, en.entrada from entrada_item ei join entrada en on en.id=ei.pai_id where en.situacao='BAIXADO' order by ei.produto_id, en.entrada desc, en.id desc),
      e as (select produto_id, sum(qtde) qtde from estoque where (:loja::int is null or loja_id=:loja) group by 1), c as (select i.produto_id, max(k.id) id, max(k.data) data from cotacao_item i join cotacao k on k.id=i.pai_id where k.data>=:d30 and (:loja::int is null or k.loja_id=:loja) group by 1),
      x as (select produto_id, max(fator) fator from produto_fornecedor group by 1)
    select p.id cod, p.descricao, p.foto1, p.preco, p.custo_base custo, p.marca_id, m.descricao marca, coalesce(e.qtde,0) estoque, coalesce(p.minimo,0) minimo, coalesce(s.v30,0) v30, coalesce(s.v60,0) v60, coalesce(s.v90,0) vendido, s.prim, s.ult, coalesce(nullif(u.valor,0),p.custo_base) ultimo, u.fornecedor_id, f.razao fornecedor, coalesce(x.fator,1) fator, case when u.entrada is null or c.data>u.entrada then c.id end pedido
    from produto p left join marca m on m.id=p.marca_id left join s on s.produto_id=p.id left join u on u.produto_id=p.id left join fornecedor f on f.id=u.fornecedor_id left join e on e.produto_id=p.id left join c on c.produto_id=p.id left join x on x.produto_id=p.id
    where p.situacao='ATIVO' and coalesce(p.repor,true) and (:marca::int is null or p.marca_id=:marca) and (coalesce(s.v90,0)>0 or coalesce(e.qtde,0)<>0 or coalesce(p.minimo,0)>0)`, arg);
  const outras = new Map(); if (arg.loja) for (const x of await q(t, `select e.produto_id, e.qtde, lj.fantasia, coalesce((select sum(${qliq}) from venda_item i join venda v on v.id=i.pai_id where i.produto_id=e.produto_id and v.loja_id=e.loja_id and v.situacao='BAIXADO' and v.data>=:d90),0) v90 from estoque e join loja lj on lj.id=e.loja_id where e.loja_id<>:loja and e.qtde>0`, { loja: arg.loja, d90: arg.d90 })) { const sobra = Math.floor(n(x.qtde) - (n(x.v90) / 90) * dias); const a = outras.get(x.produto_id); if (sobra > 0 && (!a || sobra > a.sobra)) outras.set(x.produto_id, { sobra, loja: x.fantasia }); }
  // "vende bem" = os produtos que somam 80% da venda dos 90 dias (classe A)
  const ord = l.filter((x) => n(x.vendido) > 0).sort((a, b) => b.vendido * n(b.preco) - a.vendido * n(a.preco)); const tot = ord.reduce((s, x) => s + x.vendido * n(x.preco), 0); let ac = 0; for (const x of ord) { x.bem = ac < tot * 0.8; ac += x.vendido * n(x.preco); }
  for (const x of l) {
    const est = Math.max(0, n(x.estoque)); const v = Math.max(0, n(x.vendido)); const per = x.prim ? Math.min(90, Math.max(30, diasEntre(x.prim, H))) : 90; const dia = v / per; const cx = n(x.fator) > 1 ? n(x.fator) : 1;
    const caixa = (k) => Math.ceil(Math.ceil(k - 1e-6) / cx) * cx; const falta = Math.ceil(Math.max(dia * dias, n(x.minimo)) - est - 1e-6); const o = outras.get(x.cod);
    x.media = r2(dia * 30); x.dura = dia ? Math.floor(est / dia) : null; const pago = n(x.custo) || n(x.ultimo); x.margem = n(x.preco) > 0 && pago > 0 ? Math.round((1 - pago / n(x.preco)) * 100) : null; x.comprar = 0;
    if (falta > 0 && x.pedido) { x.sug = 'PEDIDO'; x.comprar = caixa(falta); x.motivo = `Já está no pedido ${x.pedido}`; }
    else if (falta > 0 && o && o.sobra >= falta) { x.sug = 'TRANSFERIR'; x.comprar = caixa(falta); x.motivo = `Sobram ${o.sobra} em ${o.loja}`; }
    else if (falta > 0) { x.sug = 'COMPRAR'; x.comprar = caixa(falta); x.motivo = !dia ? 'Abaixo do estoque mínimo' : est <= 0 ? (x.bem ? 'Vende bem e acabou' : 'Acabou') : x.dura <= 15 ? `Acaba em ${x.dura} dia(s)` : dia * dias - est <= 0 ? 'Abaixo do estoque mínimo' : `Só dura ${x.dura} dias`; if (cx > 1) x.motivo += ` · caixa com ${cx}`; }
    else if (!dia) { x.sug = 'PARADO'; x.motivo = x.ult ? `Sem venda há ${diasEntre(x.ult, H)} dias` : 'Nunca vendeu'; }
    else if (x.bem && x.dura < dias + 30) { x.sug = 'INCLUIR'; x.comprar = caixa(Math.max(1, dia * (dias + 30) - est)); x.motivo = `Vende bem e dura ${x.dura} dias`; }
    else { x.sug = 'ESPERAR'; x.motivo = `Ainda tem para ${x.dura} dias`; }
    x.total = r2(x.comprar * n(x.ultimo));
  }
  const peso = { COMPRAR: 0, PEDIDO: 1, TRANSFERIR: 2, INCLUIR: 3, ESPERAR: 4, PARADO: 5 };
  return l.filter((x) => x.sug !== 'PARADO' || n(x.estoque) > 0).sort((a, b) => peso[a.sug] - peso[b.sug] || (a.dura ?? 1e9) - (b.dura ?? 1e9) || b.vendido - a.vendido);
}
export const sugestaoCompra = async (t, p) => (await oQueComprar(t, p)).filter((x) => x.sug === 'COMPRAR');

const TITULOS = (ent, pes) => async (t, p) => {
  const l = await q(t, `select r.*, x.razao pessoa from ${ent} r left join ${pes} x on x.id=r.${pes}_id where r.situacao='EM ABERTO' and (:loja::int is null or r.loja_id=:loja) and r.vencimento between :de and :ate order by r.vencimento`, p);
  for (const x of l) { x.atraso = Math.max(0, diasEntre(x.vencimento, hoje())); x.saldo = r2(n(x.valor) - n(x.haver)); x.juros = encargos(x.saldo, x.atraso, p.cfg); x.atual = r2(x.saldo + x.juros); }
  return { linhas: l };
};
const COL_TIT = ['docto|Docto', 'pessoa|Nome', 'emissao|Emissão|data', 'vencimento|Vencimento|data', 'atraso|Atraso|inteiro', 'valor|Valor|dinheiro', 'saldo|Saldo|dinheiro', 'juros|Juros/multa|dinheiro', 'atual|Atualizado|dinheiro'];

// g: grupo; f: filtros da tela; tot: colunas somadas; barra: gráfico [rótulo, valor]
export const REL = {
  vendas_dia: { g: 'Vendas', t: 'Vendas por dia', f: PER, cols: ['data|Dia|data', 'qtd|Vendas|inteiro', 'total|Total|dinheiro', 'ticket|Ticket médio|dinheiro'], tot: ['qtd', 'total'], barra: ['data', 'total'],
    sql: `select v.data, count(*) qtd, sum(${vliq}) total, round(avg(${vliq}),2) ticket from venda v where ${V} group by 1 order by 1` },
  vendas_lista: { g: 'Vendas', t: 'Relação de vendas', f: PER, cols: ['id|Código|codigo', 'data|Data|data', 'nome|Cliente', 'vendedor|Vendedor', 'forma|Forma', 'nota_num|Nota', 'desconto|Desconto|dinheiro', 'devolvido|Devolvido|dinheiro', 'total|Total|dinheiro'], tot: ['desconto', 'devolvido', 'total'],
    sql: `select v.id, v.data, v.nome, f.nome vendedor, fp.descricao forma, v.nota_num, v.desconto, ${DEV} devolvido, ${vliq} total from venda v left join funcionario f on f.id=v.vendedor_id left join forma fp on fp.id=v.forma_id where ${V} order by v.id` },
  vendas_vendedor: { g: 'Vendas', t: 'Vendas e comissão por vendedor', f: PER, cols: ['nome|Vendedor', 'qtd|Vendas|inteiro', 'total|Total|dinheiro', 'ticket|Ticket médio|dinheiro', 'pct|Comissão %|num', 'comissao|Comissão|dinheiro', 'meta|Meta do mês|dinheiro', 'ating|% da meta|num'], tot: ['qtd', 'total', 'comissao'], barra: ['nome', 'total'],
    sql: `select coalesce(f.nome,'SEM VENDEDOR') nome, count(*) qtd, sum(${vliq}) total, round(avg(${vliq}),2) ticket, coalesce(max(f.comissao),0) pct, round(sum(${vliq})*coalesce(max(f.comissao),0)/100,2) comissao, max(f.meta) meta, case when max(f.meta)>0 then round(sum(${vliq})/max(f.meta)*100,1) end ating from venda v left join funcionario f on f.id=v.vendedor_id where ${V} group by f.id, f.nome order by total desc` },
  vendas_forma: { g: 'Vendas', t: 'Vendas por forma de pagamento', f: PER, cols: ['forma|Forma de pagamento', 'qtd|Vendas|inteiro', 'total|Total|dinheiro'], tot: ['total'], barra: ['forma', 'total'],
    sql: `select x->>'descricao' forma, count(*) qtd, sum((x->>'valor')::numeric) total from venda v, jsonb_array_elements(case when coalesce(v.pagamentos,'')='' then '[]'::jsonb else v.pagamentos::jsonb end) x where ${V} group by 1 order by total desc` },
  mais_vendidos: { g: 'Vendas', t: 'Produtos mais vendidos', f: [...PER, 'marca'], cols: ['cod|Código|codigo', 'descricao|Produto', 'marca|Marca', 'qtde|QTDE|num', 'total|Total|dinheiro', 'estoque|Estoque|num'], tot: ['total'], barra: ['descricao', 'qtde'],
    sql: `select i.produto_id cod, p.descricao, m.descricao marca, sum(${qliq}) qtde, sum(${liq}) total, (select coalesce(sum(e.qtde),0) from estoque e where e.produto_id=i.produto_id and (:loja::int is null or e.loja_id=:loja)) estoque from venda_item i join venda v on v.id=i.pai_id join produto p on p.id=i.produto_id left join marca m on m.id=p.marca_id where ${V} and (:marca::int is null or p.marca_id=:marca) group by 1,2,3 order by qtde desc limit 300` },
  vendas_marca: { g: 'Vendas', t: 'Vendas por marca', f: PER, cols: ['marca|Marca', 'qtde|QTDE|num', 'total|Total|dinheiro'], tot: ['qtde', 'total'], barra: ['marca', 'total'],
    sql: `select coalesce(m.descricao,'SEM MARCA') marca, sum(${qliq}) qtde, sum(${liq}) total from venda_item i join venda v on v.id=i.pai_id join produto p on p.id=i.produto_id left join marca m on m.id=p.marca_id where ${V} group by 1 order by total desc` },
  vendas_grupo: { g: 'Vendas', t: 'Vendas por grupo', f: PER, cols: ['grupo|Grupo', 'qtde|QTDE|num', 'total|Total|dinheiro'], tot: ['qtde', 'total'], barra: ['grupo', 'total'],
    sql: `select coalesce(m.descricao,'SEM GRUPO') grupo, sum(${qliq}) qtde, sum(${liq}) total from venda_item i join venda v on v.id=i.pai_id join produto p on p.id=i.produto_id left join grupo m on m.id=p.grupo_id where ${V} group by 1 order by total desc` },
  lucro_venda: { g: 'Vendas', t: 'Lucro por produto vendido', custo: true, f: PER, cols: ['cod|Código|codigo', 'descricao|Produto', 'qtde|QTDE|num', 'total|Venda|dinheiro', 'custo|Custo|dinheiro', 'lucro|Lucro bruto|dinheiro', 'margem|Margem %|num'], tot: ['total', 'custo', 'lucro'], nota: 'Só entram produtos com custo cadastrado.',
    sql: `select i.produto_id cod, p.descricao, sum(${qliq}) qtde, sum(${liq}) total, sum(${qliq}*i.custo) custo, sum(${liq}-${qliq}*i.custo) lucro, round(sum(${liq}-${qliq}*i.custo)/nullif(sum(${liq}),0)*100,1) margem from venda_item i join venda v on v.id=i.pai_id join produto p on p.id=i.produto_id where ${V} and i.custo>0 group by 1,2 order by lucro desc` },
  fechamento: { g: 'Vendas', t: 'Fechamento de caixa', f: PER, cols: ['patrimonio|Conta', 'forma|Forma / origem', 'entrada|Entradas|dinheiro', 'saida|Saídas|dinheiro', 'saldo|Saldo|dinheiro'], tot: ['entrada', 'saida', 'saldo'],
    sql: `select coalesce(p.descricao,'-') patrimonio, coalesce(f.descricao,c.origem,'MANUAL') forma, sum(case when c.operacao='ENTRADA' then c.valor else 0 end) entrada, sum(case when c.operacao='SAIDA' then c.valor else 0 end) saida, sum(case when c.operacao='SAIDA' then -c.valor else c.valor end) saldo from caixa c left join patrimonio p on p.id=c.patrimonio_id left join forma f on f.id=c.forma_id where c.situacao='ATIVO' and (:loja::int is null or c.loja_id=:loja) and c.data between :de and :ate group by 1,2 order by 1,2` },
  devolucoes: { g: 'Vendas', t: 'Devoluções', f: PER, cols: ['id|Código|codigo', 'data|Data|data', 'venda_id|Venda|codigo', 'nome|Cliente', 'motivo|Motivo', 'destino|Destino', 'total|Total|dinheiro'], tot: ['total'],
    sql: `select * from devolucao v where ${V} order by id` },
  entregas: { g: 'Vendas', t: 'Entregas', f: PER, cols: ['id|Código|codigo', 'data|Data|data', 'receptor|Cliente', 'bairro|Bairro', 'entregador|Entregador', 'saida|Saída', 'entregue_em|Entregue', 'situacao|Situação|sit'],
    sql: `select v.*, f.nome entregador from entrega v left join funcionario f on f.id=v.entregador_id where (:loja::int is null or v.loja_id=:loja) and v.data between :de and :ate order by v.id` },

  curva_abc: { g: 'Estoque', t: 'Curva ABC', f: PER, cols: ['pos|#|inteiro', 'classe|Classe|classe', 'cod|Código|codigo', 'descricao|Produto', 'marca|Marca', 'qtde|QTDE|num', 'total|Venda|dinheiro', 'pct|% do total|num', 'acum|% acumulado|num', 'estoque|Estoque|num'], tot: ['total'], nota: 'Classe A: até 80% da venda. B: de 80% a 95%. C: o resto.',
    fn: async (t, p) => { const r = await curvaABC(t, p); return { linhas: r.linhas, resumo: r.classes.map((x) => ({ l: `Classe ${x.classe}`, v: `${x.itens} itens`, s: `${String(x.pct).replace('.', ',')}% da venda` })) }; } },
  minimo: { g: 'Estoque', t: 'Abaixo do mínimo', f: ['marca'], cols: ['cod|Código|codigo', 'descricao|Produto', 'marca|Marca', 'estoque|Estoque|num', 'minimo|Mínimo|num', 'maximo|Máximo|num', 'falta|Falta|num'],
    sql: `select p.id cod, p.descricao, m.descricao marca, coalesce(sum(e.qtde),0) estoque, p.minimo, p.maximo, p.minimo-coalesce(sum(e.qtde),0) falta from produto p left join marca m on m.id=p.marca_id left join estoque e on e.produto_id=p.id and (:loja::int is null or e.loja_id=:loja) where p.situacao='ATIVO' and coalesce(p.minimo,0)>0 and (:marca::int is null or p.marca_id=:marca) group by p.id,m.descricao having coalesce(sum(e.qtde),0)<p.minimo order by falta desc` },
  estoque_valor: { g: 'Estoque', t: 'Estoque valorizado por marca', f: [], cols: ['marca|Marca', 'itens|Produtos|inteiro', 'qtde|Unidades|num', 'custo|Valor de custo|dinheiro', 'venda|Valor de venda|dinheiro'], tot: ['itens', 'qtde', 'custo', 'venda'], barra: ['marca', 'venda'], nota: 'Conta só o que tem estoque maior que zero. Produto sem custo soma zero no custo.',
    sql: `select coalesce(m.descricao,'SEM MARCA') marca, count(distinct p.id) itens, sum(e.qtde) qtde, sum(e.qtde*coalesce(p.custo_base,0)) custo, sum(e.qtde*coalesce(e.preco,p.preco,0)) venda from estoque e join produto p on p.id=e.produto_id left join marca m on m.id=p.marca_id where e.qtde>0 and (:loja::int is null or e.loja_id=:loja) group by 1 order by venda desc` },
  parados: { g: 'Estoque', t: 'Produtos parados', f: ['dias'], cols: ['cod|Código|codigo', 'descricao|Produto', 'marca|Marca', 'estoque|Estoque|num', 'ultima|Última venda|data', 'venda|Valor parado (venda)|dinheiro'], tot: ['venda'], nota: 'Com estoque e sem venda no período escolhido.',
    sql: `select p.id cod, p.descricao, m.descricao marca, sum(e.qtde) estoque, (select max(v.data) from venda_item i join venda v on v.id=i.pai_id where i.produto_id=p.id and v.situacao='BAIXADO') ultima, sum(e.qtde*coalesce(e.preco,p.preco,0)) venda from produto p join estoque e on e.produto_id=p.id and (:loja::int is null or e.loja_id=:loja) left join marca m on m.id=p.marca_id where e.qtde>0 and not exists(select 1 from venda_item i join venda v on v.id=i.pai_id where i.produto_id=p.id and v.situacao='BAIXADO' and v.data >= current_date - :dias::int) group by p.id,m.descricao order by venda desc` },
  inventario: { g: 'Estoque', t: 'Folha de inventário', f: ['marca'], cols: ['locacao|Locação', 'cod|Código|codigo', 'barras|Cód. barras', 'descricao|Produto', 'marca|Marca', 'estoque|Sistema|num', 'contado|Contado'],
    sql: `select e.locacao, p.id cod, p.barras, p.descricao, m.descricao marca, coalesce(sum(e.qtde),0) estoque, '' contado from produto p left join estoque e on e.produto_id=p.id and (:loja::int is null or e.loja_id=:loja) left join marca m on m.id=p.marca_id where p.situacao='ATIVO' and (:marca::int is null or p.marca_id=:marca) group by 1,2,3,4,5 order by e.locacao nulls last, p.descricao` },
  movimento: { g: 'Estoque', t: 'Movimento de estoque', f: PER, cols: ['data|Data|data', 'hora|Hora', 'cod|Código|codigo', 'descricao|Produto', 'tipo|Movimento', 'doc|Documento', 'qtde|QTDE|num', 'saldo|Saldo|num', 'usuario|Usuário'],
    sql: `select m.*, m.produto_id cod, p.descricao from mov_estoque m join produto p on p.id=m.produto_id where (:loja::int is null or m.loja_id=:loja) and m.data between :de and :ate order by m.id desc limit 2000` },
  sem_local: { g: 'Estoque', t: 'Produtos sem locação', f: ['marca'], cols: ['cod|Código|codigo', 'descricao|Produto', 'marca|Marca', 'estoque|Estoque|num'],
    sql: `select p.id cod, p.descricao, m.descricao marca, sum(e.qtde) estoque from produto p join estoque e on e.produto_id=p.id and (:loja::int is null or e.loja_id=:loja) left join marca m on m.id=p.marca_id where e.qtde>0 and coalesce(e.locacao,'')='' and (:marca::int is null or p.marca_id=:marca) group by 1,2,3 order by p.descricao` },
  validade: { g: 'Estoque', t: 'Validade e lote', f: [], cols: ['validade|Validade|data', 'dias|Faltam (dias)|inteiro', 'lote|Lote', 'cod|Código|codigo', 'descricao|Produto', 'qtde|QTDE que entrou|num', 'estoque|Estoque hoje|num'],
    sql: `select l.validade, l.validade-current_date dias, l.lote, p.id cod, p.descricao, l.qtde, (select coalesce(sum(qtde),0) from estoque e where e.produto_id=p.id and e.loja_id=l.loja_id) estoque from lote l join produto p on p.id=l.produto_id where l.validade is not null and (:loja::int is null or l.loja_id=:loja) order by l.validade` },
  separacoes: { g: 'Estoque', t: 'Desempenho da separação', f: PER, cols: ['estoquista|Estoquista', 'qtd|Pedidos|inteiro', 'itens|Itens|num', 'tempo|Tempo médio (min)|num', 'erros|Bips errados|inteiro'], tot: ['qtd', 'itens', 'erros'],
    sql: `select coalesce(s.estoquista,'-') estoquista, count(*) qtd, sum((select sum(qtde) from separacao_item x where x.separacao_id=s.id)) itens, round(avg(extract(epoch from s.fim_sep-s.ini_sep)/60)::numeric,1) tempo, sum(coalesce(s.erros,0)) erros from separacao s where s.fim_sep is not null and (:loja::int is null or s.loja_id=:loja) and s.data between :de and :ate group by 1 order by qtd desc` },
  contagens: { g: 'Estoque', t: 'Contagem diária e prejuízo', f: PER, cols: ['data|Data|data', 'cod|Código|codigo', 'descricao|Produto', 'sistema|Sistema|num', 'contado|Contado|num', 'dif|Diferença|num', 'prejuizo|Prejuízo|dinheiro', 'usuario|Quem contou'], tot: ['prejuizo'],
    sql: `select c.*, c.produto_id cod, p.descricao, c.contado-c.sistema dif from contagem c join produto p on p.id=c.produto_id where (:loja::int is null or c.loja_id=:loja) and c.data between :de and :ate order by c.id desc` },

  compras: { g: 'Compra', t: 'Compras por fornecedor', f: PER, cols: ['nome|Fornecedor', 'notas|Notas|inteiro', 'total|Total|dinheiro'], tot: ['notas', 'total'], barra: ['nome', 'total'],
    sql: `select v.nome, count(*) notas, sum(v.total_nota) total from entrada v where v.situacao='BAIXADO' and (:loja::int is null or v.loja_id=:loja) and v.entrada between :de and :ate group by 1 order by total desc` },
  compras_produto: { g: 'Compra', t: 'Compras por produto', f: PER, cols: ['cod|Código|codigo', 'descricao|Produto', 'qtde|QTDE|num', 'custo|Custo médio|dinheiro', 'total|Total|dinheiro'], tot: ['total'],
    sql: `select i.produto_id cod, p.descricao, sum(i.qtde) qtde, round(sum(i.qtde*i.custo)/nullif(sum(i.qtde),0),2) custo, sum(i.qtde*i.custo) total from entrada_item i join entrada v on v.id=i.pai_id join produto p on p.id=i.produto_id where v.situacao='BAIXADO' and (:loja::int is null or v.loja_id=:loja) and v.entrada between :de and :ate group by 1,2 order by total desc` },
  reposicao: { g: 'Compra', t: 'Sugestão de compra', f: ['dias', 'marca'], cols: ['cod|Código|codigo', 'descricao|Produto', 'marca|Marca', 'fornecedor|Último fornecedor', 'estoque|Estoque|num', 'media|Vende por mês|num', 'dura|Dura (dias)|inteiro', 'comprar|Comprar|num', 'total|Custo previsto|dinheiro'], tot: ['total'], nota: 'Média dos últimos 90 dias, para cobrir a quantidade de dias escolhida.',
    fn: async (t, p) => ({ linhas: await sugestaoCompra(t, p) }) },

  duplicatas: { g: 'Financeiro', t: 'Contas a receber em aberto', f: PER, futuro: true, cols: COL_TIT, tot: ['valor', 'saldo', 'juros', 'atual'], fn: TITULOS('receber', 'cliente') },
  a_pagar: { g: 'Financeiro', t: 'Contas a pagar em aberto', f: PER, futuro: true, cols: COL_TIT.filter((x) => !/juros|atual/.test(x)), tot: ['valor', 'saldo'], fn: TITULOS('pagar', 'fornecedor') },
  inadimplentes: { g: 'Financeiro', t: 'Clientes em atraso', f: [], cols: ['nome|Cliente', 'celular|Celular', 'titulos|Títulos|inteiro', 'antigo|Vencido desde|data', 'saldo|Saldo vencido|dinheiro'], tot: ['titulos', 'saldo'],
    sql: `select c.razao nome, c.celular, count(*) titulos, min(r.vencimento) antigo, sum(r.valor-coalesce(r.haver,0)) saldo from receber r join cliente c on c.id=r.cliente_id where r.situacao='EM ABERTO' and r.vencimento<current_date and (:loja::int is null or r.loja_id=:loja) group by 1,2 order by saldo desc` },
  receitas_despesas: { g: 'Financeiro', t: 'Receitas x Despesas', f: PER, cols: ['operacao|Tipo', 'conta|Conta', 'classificacao|Classificação', 'total|Total|dinheiro', 'pct|% da receita|num'],
    fn: async (t, p) => {
      const l = await q(t, `select c.operacao, coalesce(k.descricao,'SEM CONTA') conta, x.descricao classificacao, sum(c.valor) total from caixa c left join conta k on k.id=c.conta_id left join classificacao x on x.id=k.classificacao_id where c.situacao='ATIVO' and (:loja::int is null or c.loja_id=:loja) and c.data between :de and :ate group by 1,2,3 order by 1,4 desc`, p);
      const s = (o) => r2(l.filter((x) => x.operacao === o).reduce((a, x) => a + n(x.total), 0)); const rec = s('ENTRADA'); const des = s('SAIDA');
      for (const x of l) x.pct = rec ? r2((n(x.total) / rec) * 100) : null;
      return { linhas: l, resumo: [{ l: 'Receitas', v: rec, t: 'dinheiro' }, { l: 'Despesas', v: des, t: 'dinheiro' }, { l: 'Resultado', v: r2(rec - des), t: 'dinheiro' }] };
    } },
  mapa_financeiro: { g: 'Financeiro', t: 'Mapa financeiro (previsão)', f: PER, futuro: true, cols: ['data|Vencimento|data', 'receber|A receber|dinheiro', 'pagar|A pagar|dinheiro', 'saldo|Saldo do dia|dinheiro', 'acum|Acumulado|dinheiro'], tot: ['receber', 'pagar', 'saldo'],
    fn: async (t, p) => {
      const l = await q(t, `select data, sum(receber) receber, sum(pagar) pagar from (select vencimento data, valor-coalesce(haver,0) receber, 0 pagar from receber where situacao='EM ABERTO' and (:loja::int is null or loja_id=:loja) union all select vencimento, 0, valor-coalesce(haver,0) from pagar where situacao='EM ABERTO' and (:loja::int is null or loja_id=:loja)) x where data between :de and :ate group by 1 order by 1`, p);
      let a = 0; for (const x of l) { x.saldo = r2(n(x.receber) - n(x.pagar)); a = r2(a + x.saldo); x.acum = a; } return { linhas: l };
    } },
  saldo_contas: { g: 'Financeiro', t: 'Saldo das contas', f: [], cols: ['descricao|Conta', 'tipo|Tipo', 'entrada|Entradas|dinheiro', 'saida|Saídas|dinheiro', 'saldo|Saldo atual|dinheiro'], tot: ['saldo'],
    sql: `select p.descricao, p.tipo, coalesce(sum(case when c.operacao='ENTRADA' then c.valor end),0) entrada, coalesce(sum(case when c.operacao='SAIDA' then c.valor end),0) saida, case when :loja::int is null or :loja=(select id from loja order by coalesce(matriz,false) desc, id limit 1) then coalesce(max(p.inicial),0) else 0 end+coalesce(sum(case when c.operacao='SAIDA' then -c.valor else c.valor end),0) saldo from patrimonio p left join caixa c on c.patrimonio_id=p.id and c.situacao='ATIVO' and coalesce(c.criado_por,'')<>'HISTORICO NOTURNO' and (:loja::int is null or c.loja_id=:loja) group by p.id order by p.id` },
  creditos: { g: 'Financeiro', t: 'Crédito de clientes', f: [], cols: ['nome|Cliente', 'celular|Celular', 'saldo|Crédito|dinheiro', 'vence|Usar até|data', 'vencido|Passou do prazo|dinheiro'], tot: ['saldo', 'vencido'],
    fn: async (t, p) => {
      const por = new Map(); for (const x of await q(t, 'select x.*, c.razao nome, c.celular from credito x join cliente c on c.id=x.cliente_id order by x.data,x.id', {})) { if (!por.has(x.cliente_id)) por.set(x.cliente_id, []); por.get(x.cliente_id).push(x); }
      return { linhas: [...por.values()].map((l) => ({ nome: l[0].nome, celular: l[0].celular, ...creditoValido(l, p.cfg.credito_meses, hoje()) })).filter((x) => x.saldo || x.vencido).sort((a, b) => b.saldo - a.saldo) };
    } },

  clientes_melhores: { g: 'Clientes', t: 'Melhores clientes', f: PER, cols: ['nome|Cliente', 'celular|Celular', 'qtd|Compras|inteiro', 'total|Total|dinheiro', 'ultima|Última compra|data'], tot: ['qtd', 'total'], barra: ['nome', 'total'],
    sql: `select c.razao nome, c.celular, count(*) qtd, sum(${vliq}) total, max(v.data) ultima from venda v join cliente c on c.id=v.cliente_id where ${V} group by 1,2 order by total desc limit 200` },
  clientes_sumidos: { g: 'Clientes', t: 'Clientes que pararam de comprar', f: ['dias'], cols: ['nome|Cliente', 'celular|Celular', 'ultima|Última compra|data', 'sem|Dias sem comprar|inteiro', 'qtd|Compras|inteiro', 'total|Já comprou|dinheiro'], tot: ['total'],
    sql: `select c.razao nome, c.celular, max(v.data) ultima, current_date-max(v.data) sem, count(*) qtd, sum(${vliq}) total from venda v join cliente c on c.id=v.cliente_id where v.situacao='BAIXADO' and (:loja::int is null or v.loja_id=:loja) group by 1,2 having current_date-max(v.data) >= :dias::int order by total desc` },
  aniversariantes: { g: 'Clientes', t: 'Aniversariantes do mês', f: [], cols: ['dia|Dia|inteiro', 'nome|Cliente', 'celular|Celular', 'cidade|Cidade'],
    sql: `select extract(day from nascimento)::int dia, razao nome, celular, cidade from cliente where nascimento is not null and extract(month from nascimento)=extract(month from current_date) and (:loja::int is null or true) order by 1` },
  notas: { g: 'Fiscal', t: 'Notas emitidas', f: PER, cols: ['modelo|Modelo', 'numero|Número|inteiro', 'serie|Série|inteiro', 'emissao|Emissão|data', 'nome|Destinatário', 'cfop|CFOP', 'total_nota|Total|dinheiro', 'situacao|Situação|sit'], tot: ['total_nota'],
    sql: `select v.*, case when v.modelo='55' then 'NF-e' else 'NFC-e' end modelo from nota v where coalesce(v.ambiente,'1')<>'2' and (:loja::int is null or v.loja_id=:loja) and v.emissao between :de and :ate order by v.modelo, v.numero` },
  sem_ncm: { g: 'Fiscal', t: 'Produtos sem NCM', f: ['marca'], cols: ['cod|Código|codigo', 'descricao|Produto', 'marca|Marca'],
    sql: `select p.id cod, p.descricao, m.descricao marca from produto p left join marca m on m.id=p.marca_id where p.situacao='ATIVO' and coalesce(p.ncm,'')='' and (:loja::int is null or true) and (:marca::int is null or p.marca_id=:marca) order by p.descricao` },
  // Pedidos da contadora (16/12/2026)
  revisao_fiscal: { g: 'Fiscal', t: 'Revisão da tributação (contadora)', f: ['marca'], cols: ['cod|Código|codigo', 'descricao|Produto', 'marca|Marca', 'ncm|NCM', 'cest|CEST', 'cst|CST/CSOSN', 'cfop|CFOP', 'icms|ICMS %|num', 'mva|MVA da tabela %|num', 'monofasico|Monofásico', 'cclass|cClassTrib', 'revisar|Situação'],
    nota: 'A contadora preenche NCM por NCM; o que vier do Noturno não é copiado.',
    sql: `select p.id cod, p.descricao, m.descricao marca, p.ncm, p.cest, p.cst, p.cfop, p.icms, (select x.mva from mva x where coalesce(p.ncm,'')<>'' and replace(p.ncm,'.','') like replace(x.ncm,'.','')||'%' order by length(x.ncm) desc limit 1) mva, case when p.monofasico then 'SIM' else '' end monofasico, p.cclass, case when coalesce(p.revisar_fiscal,false) or coalesce(p.ncm,'')='' or coalesce(p.cst,'')='' or coalesce(p.cfop,'')='' then 'A REVISAR' else 'REVISADO' end revisar from produto p left join marca m on m.id=p.marca_id where p.situacao='ATIVO' and (:loja::int is null or true) and (:marca::int is null or p.marca_id=:marca) order by 12, p.descricao` },
  cfop_resumo: { g: 'Fiscal', t: 'Compras e vendas por CFOP', f: PER, cols: ['tipo|Tipo', 'cfop|CFOP', 'notas|Notas|inteiro', 'total|Total|dinheiro'], tot: ['notas', 'total'],
    sql: `select case when coalesce(i.cfop,v.cfop) ~ '^[12]' then 'ESTORNO' else 'SAIDA' end tipo, coalesce(i.cfop,v.cfop) cfop, count(distinct v.id) notas, sum(i.total) total from nota v join nota_item i on i.pai_id=v.id where v.situacao='ENVIADO' and coalesce(v.ambiente,'1')<>'2' and (:loja::int is null or v.loja_id=:loja) and v.emissao between :de and :ate group by 1,2
      union all select 'ENTRADA', coalesce(v.cfop,'1403'), count(*), sum(v.total_nota) from entrada v where v.situacao='BAIXADO' and (:loja::int is null or v.loja_id=:loja) and v.entrada between :de and :ate group by 1,2 order by 1 desc, 2` },
  st_monofasico: { g: 'Fiscal', t: 'Vendas de produtos com ST e monofásicos', f: PER, cols: ['cod|Código|codigo', 'descricao|Produto', 'ncm|NCM', 'cst|CST/CSOSN', 'grupo|Tipo', 'qtde|QTDE|num', 'total|Total|dinheiro'], tot: ['qtde', 'total'],
    sql: `select p.id cod, p.descricao, p.ncm, p.cst, concat_ws(' + ', case when p.cst in ('500','060','60') or coalesce(p.st,0)>0 then 'ST' end, case when p.monofasico then 'MONOFASICO' end) grupo, sum(${qliq}) qtde, sum(${liq}) total from venda_item i join venda v on v.id=i.pai_id join produto p on p.id=i.produto_id where ${V} and (p.cst in ('500','060','60') or coalesce(p.st,0)>0 or coalesce(p.monofasico,false)) group by p.id order by 5, p.descricao` },
  entradas_periodo: { g: 'Fiscal', t: 'Notas de entrada (compras)', f: PER, cols: ['entrada|Entrada|data', 'emissao|Emissão|data', 'nome|Fornecedor', 'docto|Nota', 'serie|Série', 'cfop|CFOP', 'total_produto|Produtos|dinheiro', 'valor_st|ST|dinheiro', 'valor_ipi|IPI|dinheiro', 'total_nota|Total|dinheiro', 'chave|Chave de acesso'], tot: ['total_produto', 'valor_st', 'valor_ipi', 'total_nota'],
    sql: `select v.* from entrada v where v.situacao='BAIXADO' and (:loja::int is null or v.loja_id=:loja) and v.entrada between :de and :ate order by v.entrada, v.id` },
};
for (const r of Object.values(REL)) r.cols = r.cols.map(c);

const usaDev = (id, r) => id === 'curva_abc' || (r.sql && comDev(r.sql, false) !== r.sql);
export const listaRel = () => Object.entries(REL).map(([id, r]) => ({ id, g: r.g, t: r.t, f: r.f, futuro: !!r.futuro, custo: !!r.custo, dev: !!usaDev(id, r) }));

export async function rodar(t, ctx, id, f) {
  const r = REL[id]; if (!r) return null;
  const p = { loja: f.todas && ctx.usuario.todas_lojas ? null : ctx.loja_id };
  if (r.f.includes('de')) { p.de = f.de || hoje().slice(0, 8) + '01'; p.ate = f.ate || hoje(); }
  if (r.f.includes('marca')) p.marca = n(f.marca) || null;
  if (r.f.includes('dias')) p.dias = n(f.dias) || (id === 'reposicao' ? 30 : 60);
  const dev = !['NAO', false].includes(f.dev); const tem = usaDev(id, r); if (tem) p.dev = dev;
  let o;
  if (r.fn) o = await r.fn(t, { ...p, cfg: ctx.cfg });
  else o = { linhas: await q(t, comDev(r.sql, dev), p) };
  const tot = {}; for (const k of r.tot || []) tot[k] = r2(o.linhas.reduce((s, x) => s + n(x[k]), 0));
  if (tot.ticket !== undefined) delete tot.ticket;
  const loja = p.loja ? (await um(t, 'select fantasia from loja where id=:id', { id: p.loja })).fantasia : 'TODAS AS LOJAS';
  const base = dev ? r.cols : r.cols.filter((x) => x.n !== 'devolvido'); const cols = ctx.perfil.admin || ctx.perfil.ver_custo ? base : base.filter((x) => !['custo', 'lucro', 'margem', 'prejuizo'].includes(x.n));
  if (!(ctx.perfil.admin || ctx.perfil.ver_custo)) { for (const k of ['custo', 'lucro', 'margem', 'prejuizo']) { delete tot[k]; for (const x of o.linhas) delete x[k]; } }
  return { id, t: r.t, cols, linhas: o.linhas, tot, resumo: o.resumo || [], barra: r.barra, nota: r.nota, filtro: [loja, p.de ? `${dataBR(p.de)} a ${dataBR(p.ate)}` : '', p.dias ? `${p.dias} dias` : '', tem ? (dev ? 'devoluções descontadas' : 'sem descontar devoluções') : ''].filter(Boolean).join(' · ') };
}
