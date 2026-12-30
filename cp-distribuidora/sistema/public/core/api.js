// Todas as chamadas do sistema. Roda igual no servidor (Node) e na prévia (dentro do navegador).
import { HIST, importarHistorico } from './historico.js';
import { ENT, CALC, camposDe, campoDe, n, r2, calcST, precificar, precoPara, encargos, diasEntre, somaDias } from './esquema.js';
import { Erro, hoje, agora, q, um, ins, upd, tab, lerConfig, registrar, mover, hashSenha, confereSenha, segredoLiberacao } from './base.js';
import { ACOES, baixarVarios, creditoDe, exigeNota, separarVenda, fatorVenda, ordemDevolver, avisoBoleto } from './acoes.js';
import { listaRel, rodar, curvaABC, oQueComprar, REL, vliq, comDev } from './relatorios.js';
import { NOTA, porFator } from './nota.js';
import { gerarExemplos, limparExemplos } from './exemplos.js';

const E = (ent) => { if (!Object.prototype.hasOwnProperty.call(ENT, ent)) throw new Erro('Tela não existe.'); return ENT[ent]; };
// v = ver, g = gravar, x = ações (baixar, cancelar, apagar)
export function pode(ctx, tela, letra) { return !!(ctx.perfil.admin || String((ctx.perfil.permissoes || {})[tela] || '').includes(letra)); }
// Usuário e Perfil: só o administrador muda, mesmo que alguém marque a permissão por engano (senão a pessoa viraria administrador)
function exige(ctx, tela, letra) { if (['usuario', 'perfil'].includes(tela) && letra !== 'v' && !ctx.perfil.admin) throw new Erro('Só o administrador muda usuários e perfis.', 403); if (!pode(ctx, tela, letra)) throw new Erro('Seu usuário não tem permissão para isso.', 403); }
const verCusto = (ctx) => ctx.perfil.admin || ctx.perfil.ver_custo;
const TELA_ACAO = { 'venda.baixar': 'frente', 'venda.reabrir': 'frente', 'venda.nfce': 'nfce', 'venda.nfe': 'nfe', 'venda.entrega': 'entrega', 'venda.cancelar': 'cancelar_venda', 'venda.pedir_lib': 'liberacao', 'venda.codigo_lib': 'liberacao', 'liberacao.liberar': 'liberar_desconto', 'liberacao.recusar': 'liberar_desconto' };
const limpo = (v) => String(v ?? '').trim();

function converter(f, v) {
  if (v === undefined) return undefined;
  if (v === null || v === '') return f.t === 'bool' ? false : null;
  switch (f.t) {
    case 'num': case 'dinheiro': { const x = Number(v); if (!Number.isFinite(x)) throw new Erro(`${f.l}: número inválido.`); if (Math.abs(x) > 99999999) throw new Erro(`${f.l}: número grande demais.`); return f.t === 'dinheiro' ? r2(x) : x; }
    case 'inteiro': case 'ref': { const x = Number(v); if (!Number.isInteger(x) || Math.abs(x) > 2147483647) throw new Erro(`${f.l}: valor inválido.`); return x; }
    case 'data': if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) throw new Erro(`${f.l}: data inválida.`); return v;
    case 'bool': return v === true || v === 'true' || v === 'S';
    case 'foto': if (!/^(https:\/\/|data:image\/)/.test(v)) throw new Erro('Foto inválida.'); return v;
    case 'sel': if (!f.ops.includes(v)) throw new Erro(`${f.l}: opção inválida.`); return v;
    default: { const s = String(v).trim(); return f.min || f.t === 'hora' ? s : s.toUpperCase(); }
  }
}
const ROTULOS = (c, alias) => { const r = E(c.ref); return `(select z."${r.rotulo}"::text from "${tab(c.ref)}" z where z.id=${alias}."${c.n}") as "${c.n}_r"`; };
const ESTOQUE = { estoque: '(select e.qtde from estoque e where e.produto_id=t.id and e.loja_id=:loja)', locacao: '(select e.locacao from estoque e where e.produto_id=t.id and e.loja_id=:loja)', reserva: "(select sum(r.qtde) from reserva r where r.produto_id=t.id and r.loja_id=:loja and r.situacao='ATIVA')" };

function condicoes(ctx, ent, e, d) {
  const w = []; const p = { loja: ctx.loja_id, hoje: hoje() };
  for (const [k, v] of Object.entries(e.fixo || {})) { w.push(`t."${k}"=:fx_${k}`); p['fx_' + k] = v; }
  if (e.loja) w.push(e.duasLojas ? '(t.loja_id=:loja or (t.destino_id=:loja and t.situacao<>\'EM ABERTO\'))' : 't.loja_id=:loja');
  if (d.situacao && e.situacao) { w.push('t.situacao=:sit'); p.sit = d.situacao; }
  if (e.filtroData && d.de) { w.push(`t."${e.filtroData}">=:de`); p.de = d.de; }
  if (e.filtroData && d.ate) { w.push(`t."${e.filtroData}"<=:ate`); p.ate = d.ate; }
  for (const [k, v] of Object.entries(d.filtros || {})) {
    if (v === '' || v == null) continue;
    if (ent === 'produto' && k === 'estoque') {
      const s = `coalesce(${ESTOQUE.estoque},0)`;
      w.push({ COM: `${s}>0`, ZERADO: `${s}<=0`, MINIMO: `coalesce(t.minimo,0)>0 and ${s}<t.minimo`, PROMOCAO: 'coalesce(t.promo_preco,0)>0 and coalesce(t.promo_ini,:hoje)<=:hoje and coalesce(t.promo_fim,:hoje)>=:hoje' }[v] || 'true');
    } else if (camposDe(e).some((c) => c.n === k && !(e.virtual || []).includes(k) && c.t !== 'json' && k !== 'senha' && (!c.custo || verCusto(ctx)))) { w.push(`t."${k}"=:f_${k}`); p['f_' + k] = v; }
  }
  const termo = limpo(d.busca);
  if (termo) {
    const alvo = [...e.busca.map((b) => `coalesce(t."${b}"::text,'')`), ...Object.entries(ent === 'produto' ? { marca_id: 'marca' } : e.buscaRef || {}).map(([c, r]) => `coalesce((select z."${E(r).rotulo}" from "${r}" z where z.id=t."${c}"),'')`)].join("||' '||");
    const ors = []; const ps = termo.split(/\s+/).slice(0, 8).map((x, i) => { p['b' + i] = `%${x.replace(/[%_\\]/g, '\\$&')}%`; return `semacento(${alvo}) like semacento(:b${i})`; });
    ors.push('(' + ps.join(' and ') + ')');
    if (/^\d{1,9}$/.test(termo)) { ors.push('t.id=:cod'); p.cod = +termo; if (ent === 'nfe' || ent === 'nfce') ors.push('t.numero=:cod'); if (e.abas[0].campos.some((c) => c.n === 'venda_id')) ors.push('t.venda_id=:cod'); }
    w.push('(' + ors.join(' or ') + ')');
  }
  return { w: w.length ? 'where ' + w.join(' and ') : '', p };
}

async function listar(t, ctx, d) {
  const e = E(d.ent); exige(ctx, d.ent, 'v'); const { w, p } = condicoes(ctx, d.ent, e, d);
  const cols = new Set(['id', ...(e.situacao ? ['situacao'] : [])]); const extras = [];
  const lista = e.lista.filter((c) => verCusto(ctx) || !campoDe(e, c).custo);
  for (const c of lista) {
    if (['atraso', 'juros', 'saldo'].includes(c)) continue;
    if ((e.virtual || []).includes(c)) { extras.push(`${ESTOQUE[c]} as "${c}"`); continue; }
    cols.add(c); const f = campoDe(e, c); if (f.t === 'ref') extras.push(ROTULOS(f, 't'));
  }
  if (e.titulo) ['valor', 'haver', 'vencimento'].forEach((c) => cols.add(c));
  if (d.ent === 'produto') { ['minimo', 'maximo', 'promo_preco', 'promo_ini', 'promo_fim', 'aplicacao', 'und', 'preco_revenda', 'barras'].forEach((c) => cols.add(c)); extras.push(`${ESTOQUE.reserva} as reserva`, '(select e.preco from estoque e where e.produto_id=t.id and e.loja_id=:loja) as preco_loja'); }
  const of = Math.max(0, n(d.offset)); const lim = Math.min(500, n(d.limite) || 60);
  const ordem = d.ordem && lista.includes(d.ordem) && cols.has(d.ordem) ? `t."${d.ordem}" ${d.desc ? 'desc' : 'asc'} nulls last, t.id` : (e.ordem || 'id').split(',').map((x) => 't.' + x.trim()).join(',');
  const prim = d.busca && /^\d{1,9}$/.test(limpo(d.busca)) ? '(t.id=:cod) desc,' : '';
  const linhas = await q(t, `select ${[...cols].map((c) => `t."${c}"`).join(',')}${extras.length ? ',' + extras.join(',') : ''} from "${tab(d.ent)}" t ${w} order by ${prim}${ordem} limit ${lim} offset ${of}`, p);
  const somaExp = !e.soma ? '0' : e.soma === 'saldo' ? 'sum(t.valor-coalesce(t.haver,0))' : e.somaSinal ? "sum(case when t.operacao='SAIDA' then -t.valor else t.valor end)" : `sum(t."${e.soma}")`;
  const tt = of ? {} : await um(t, `select count(*) k, ${somaExp} s from "${tab(d.ent)}" t ${w}`, p);
  for (const l of linhas) {
    if (e.titulo) titulo(l, ctx);
    if (d.ent === 'produto' && l.preco_loja) l.preco = l.preco_loja;
  }
  return { linhas, total: tt.k, soma: tt.s };
}
function titulo(l, ctx) { const ab = l.situacao === 'EM ABERTO'; l.saldo = ab ? r2(n(l.valor) - n(l.haver)) : 0; l.atraso = ab ? Math.max(0, diasEntre(l.vencimento, hoje())) : 0; l.juros = ab ? encargos(l.saldo, l.atraso, ctx.cfg) : 0; }

async function lerReg(t, ctx, ent, id, trava) {
  const e = E(ent);
  const refs = camposDe(e).filter((c) => c.t === 'ref').map((c) => ROTULOS(c, 't'));
  const virt = (e.virtual || []).filter((v) => ESTOQUE[v]).map((v) => `${ESTOQUE[v]} as "${v}"`);
  const fx = Object.entries(e.fixo || {}).map(([k, v]) => ` and t."${k}"='${v}'`).join('');
  const loja = e.loja ? (e.duasLojas ? ' and (t.loja_id=:loja or t.destino_id=:loja)' : ' and t.loja_id=:loja') : ' and :loja::int is not null';
  const r = await um(t, `select t.*${[...refs, ...virt].map((x) => ',' + x).join('')} from "${tab(ent)}" t where t.id=:id${fx}${loja}${trava ? ' for update of t' : ''}`, { id: n(id), loja: ctx.loja_id });
  if (!r) throw new Erro('Registro não encontrado.', 404);
  const subs = {};
  for (const s of e.sub || []) {
    const rr = s.campos.filter((c) => c.t === 'ref').map((c) => ',' + ROTULOS(c, 't')).join('');
    subs[s.id] = await q(t, `select t.*${rr}${s.produto ? `,(select e.qtde from estoque e where e.produto_id=t.produto_id and e.loja_id=${+ctx.loja_id}) as est,(select e.locacao from estoque e where e.produto_id=t.produto_id and e.loja_id=${+ctx.loja_id}) as loc` : ''} from "${s.tabela}" t where t.pai_id=:id order by t.ordem,t.id`, { id: r.id });
  }
  return { reg: r, subs };
}
async function obter(t, ctx, d) {
  const e = E(d.ent); exige(ctx, d.ent, 'v'); const o = await lerReg(t, ctx, d.ent, d.id);
  delete o.reg.senha; if (e.titulo) titulo(o.reg, ctx);
  if (d.ent === 'venda') { const s = await um(t, "select situacao, gondola from separacao where tipo='VENDA' and doc_id=:id and situacao not in ('CONCLUIDA','CANCELADA') order by id desc limit 1", { id: o.reg.id }); if (s) { o.reg.separacao = s.situacao; o.reg.gondola = s.gondola || '-'; } }
  if (d.ent === 'receber') o.reg.titulo_de = o.reg.cliente_id_r;
  if (!verCusto(ctx)) { for (const c of camposDe(e)) if (c.custo) delete o.reg[c.n]; delete o.reg.custo_total; for (const s of e.sub || []) for (const l of o.subs[s.id]) { delete l.custo; for (const c of s.campos) if (c.custo) delete l[c.n]; } }
  return o;
}

// ---------------------------------------------------------------- conferências antes de gravar
const nomeCliente = async (t, r) => { if (r.cliente_id) { const c = await um(t, 'select razao,fantasia from cliente where id=:id', { id: r.cliente_id }); if (!c) throw new Erro('Cliente não encontrado.'); r.nome = r.nome && r.nome !== 'CONSUMIDOR' ? r.nome : c.razao; r.fantasia = c.fantasia; } else { r.nome = r.nome || 'CONSUMIDOR'; r.fantasia = null; } };
async function itensVenda(t, ctx, r, its, antes, ehVenda = false) {
  if (['frete', 'outros', 'seguro'].some((k) => n(r[k]) < 0)) throw new Erro('Frete, outros e seguro não podem ser negativos. Para baixar o valor, use o desconto.');
  let bruto = 0;
  for (const i of its) {
    const p = await um(t, 'select p.*, e.preco preco_loja from produto p left join estoque e on e.produto_id=p.id and e.loja_id=:l where p.id=:id', { id: i.produto_id, l: ctx.loja_id });
    if (!p) throw new Erro('Produto não encontrado.');
    if (n(i.qtde) <= 0) throw new Erro(`Quantidade inválida: ${p.descricao}`);
    if (n(i.valor) < 0) throw new Erro(`Valor inválido: ${p.descricao}`);
    i.descricao = i.descricao || p.descricao; i.und = i.und || p.und; i.custo = p.custo_base; i.devolvido = 0;
    const veio = antes.find((a) => a.id === i.id);
    if (!(veio && n(veio.valor) === n(i.valor) && veio.produto_id === i.produto_id && n(veio.qtde) === n(i.qtde)) && !ctx.perfil.admin) {
      if (!ctx.cfg.alterar_preco_venda && n(i.valor) < (await precoCliente(t, p, r, n(i.qtde))) - 0.004) throw new Erro(`Preço abaixo da tabela: ${p.descricao}`);
      const min = n(p.custo_base) * (1 + n(p.lucro_min) / 100);
      if (ctx.cfg.bloquear_lucro_min && min > 0 && n(i.valor) < min - 0.004) throw new Erro(`Preço abaixo do lucro mínimo: ${p.descricao}`);
    }
    bruto += n(i.valor) * n(i.qtde);
  }
  let max = ctx.perfil.admin ? 100 : n(ctx.perfil.desconto_max) || n(ctx.cfg.desconto_max);
  // Cliente de revenda tem desconto maior (Wender, 17/12/2026)
  if (!ctx.perfil.admin && r.cliente_id && n(ctx.cfg.desconto_revenda) > max && (await um(t, 'select 1 from cliente where id=:c and revenda', { c: r.cliente_id }))) max = n(ctx.cfg.desconto_revenda);
  const pct = n(r.desconto_pct); if (pct < 0 || n(r.encargos) < 0) throw new Erro('Desconto e encargos não podem ser negativos.'); if (pct > 100) throw new Erro('O desconto não pode passar de 100%.');
  if (pct > max + 0.01) {
    const lib = ehVenda && r.id ? await um(t, "select max(pct) pct from liberacao where venda_id=:v and situacao='LIBERADA'", { v: r.id }) : null;
    // acima do limite: senha do supervisor na hora (a tela pede quando vem 428) ou o código do WhatsApp
    if (!(lib && n(lib.pct) + 0.01 >= pct)) { if (!ctx.supervisor) throw new Erro(`Desconto acima de ${max}%: precisa da senha do supervisor.`, 428); ctx.liberou = pct; }
  }
}
async function listaPreco(t, cliente_id, produto_id) {
  if (!cliente_id) return null;
  const c = await um(t, 'select c.revenda, l.tipo, l.taxa, (select preco from price_list_item i where i.pai_id=l.id and i.produto_id=:p limit 1) preco, l.id lista from cliente c left join price_list l on l.id=c.price_list_id where c.id=:c', { c: cliente_id, p: produto_id });
  return c && { revenda: c.revenda, lista: c.lista ? { tipo: c.tipo, taxa: c.taxa, preco: c.preco } : null };
}
async function precoCliente(t, p, r, qtde) { const l = await listaPreco(t, r.cliente_id, p.id); return precoPara(p, { revenda: l && l.revenda, lista: l && l.lista, qtde, hoje: hoje() }); }

// Item que já estava gravado não passa de novo na conferência de preço, só se for o mesmo produto, a mesma quantidade e o mesmo cliente
const mesmoCliente = (r, a) => (a && (a.reg.cliente_id || null) === (r.cliente_id || null) ? a.subs.itens : []);
export const SENHA_MIN = 8;
const ANTES = {
  async venda(t, ctx, r, s, a) { await nomeCliente(t, r); await itensVenda(t, ctx, r, s.itens, mesmoCliente(r, a), true); if (!r.id) { r.hora = agora(); r.operador = ctx.usuario.nome; r.origem = 'BALCAO'; } },
  async orcamento(t, ctx, r, s, a) { await nomeCliente(t, r); delete r.fantasia; await itensVenda(t, ctx, r, s.itens, mesmoCliente(r, a)); s.itens.forEach((i) => { delete i.custo; delete i.devolvido; }); },
  async nfe(t, ctx, r) { await exigeNota(t, ctx); if (r.cliente_id) { const c = await um(t, 'select * from cliente where id=:id', { id: r.cliente_id }); r.nome = r.nome || c.razao; for (const k of ['doc', 'ie', 'cep', 'endereco', 'bairro', 'cidade', 'uf']) r[k] = r[k] || c[k]; r.numero_end = r.numero_end || c.numero; } r.nome = r.nome || 'CONSUMIDOR'; },
  async entrada(t, ctx, r, s) {
    const f = await um(t, 'select razao from fornecedor where id=:id', { id: r.fornecedor_id }); if (!f) throw new Erro('Escolha o fornecedor.'); r.nome = f.razao; r.origem = r.origem || 'MANUAL';
    for (const i of s.itens) { if (i.produto_id) { const p = await um(t, 'select descricao,ncm from produto where id=:id', { id: i.produto_id }); if (!p) throw new Erro('Produto não encontrado.'); i.descricao = i.descricao || p.descricao; i.ncm = i.ncm || p.ncm; } if ((i.mva === null || i.mva === undefined) && i.ncm) i.mva = await mvaDe(t, i.ncm); }
  },
  async transferencia(t, ctx, r, s) { if (r.id && r.loja_id !== ctx.loja_id) throw new Erro('Só a loja de origem altera.'); if (r.destino_id === ctx.loja_id) throw new Erro('A loja de destino tem que ser outra.'); for (const i of s.itens) { const p = await um(t, 'select descricao,custo_base from produto where id=:id', { id: i.produto_id }); i.descricao = i.descricao || p.descricao; i.valor = p.custo_base || 0; if (n(i.qtde) <= 0) throw new Erro('Quantidade inválida.'); } },
  async devolucao(t, ctx, r, s) {
    const v = await um(t, 'select * from venda where id=:id and loja_id=:l', { id: r.venda_id, l: ctx.loja_id }); if (!v) throw new Erro('Venda não encontrada.'); if (v.situacao !== 'BAIXADO') throw new Erro('A venda precisa estar baixada.');
    r.nome = v.nome; r.cliente_id = v.cliente_id; const vi = await q(t, 'select * from venda_item where pai_id=:id', { id: v.id });
    for (const i of s.itens) { const ls = ordemDevolver(vi.filter((x) => x.produto_id === i.produto_id), i, fatorVenda(v)); const l = ls[0]; if (!l) throw new Erro(`O produto ${i.produto_id} não está na venda.`); if (n(i.qtde) <= 0) throw new Erro('Quantidade inválida.'); i.descricao = l.descricao; i.und = l.und;
      let resta = n(i.qtde); let soma = 0; for (const x of ls) { const k = Math.min(resta, n(x.qtde) - n(x.devolvido)); if (k > 0) { soma += k * n(x.valor); resta = r2(resta - k); } } i.valor = r2(((soma + resta * n(l.valor)) * fatorVenda(v)) / n(i.qtde)); }
  },
  async balanco(t, ctx, r, s) { for (const i of s.itens) { const p = await um(t, 'select p.descricao, e.qtde from produto p left join estoque e on e.produto_id=p.id and e.loja_id=:l where p.id=:id', { id: i.produto_id, l: ctx.loja_id }); i.descricao = p.descricao; i.estoque_ant = n(p.qtde); } },
  async acerto(t, ctx, r) { if (n(r.qtde) <= 0) throw new Erro('Quantidade inválida.'); r.origem = r.origem || 'MANUAL'; },
  async caixa(t, ctx, r) { if (r.id && r.origem !== 'MANUAL') throw new Erro('Este lançamento veio de outra tela. Estorne por lá.'); if (n(r.valor) <= 0) throw new Erro('Valor inválido.'); r.operador = ctx.usuario.nome; r.hora = r.hora || agora(); r.origem = 'MANUAL'; },
  async receber(t, ctx, r) { if (n(r.valor) <= 0) throw new Erro('Valor inválido.'); if (!r.cliente_id) throw new Erro('Escolha o cliente.'); r.haver = r.haver || 0; if (n(r.valor) < n(r.haver) - 0.004) throw new Erro(`Este título já tem ${n(r.haver).toFixed(2).replace('.', ',')} pago. O valor não pode ficar menor.`); },
  async pagar(t, ctx, r) { if (n(r.valor) <= 0) throw new Erro('Valor inválido.'); if (!r.fornecedor_id) throw new Erro('Escolha o fornecedor.'); r.haver = r.haver || 0; if (n(r.valor) < n(r.haver) - 0.004) throw new Erro(`Este título já tem ${n(r.haver).toFixed(2).replace('.', ',')} pago. O valor não pode ficar menor.`); },
  async produto(t, ctx, r, s, a, d) {
    if (r.barras) { const o = await um(t, 'select id,descricao from produto where barras=:b and id<>:id limit 1', { b: r.barras, id: r.id || 0 }); if (o) throw new Erro(`Código de barras já usado no produto ${o.id} - ${o.descricao}.`); }
    const min = n(r.custo_base) * (1 + n(r.lucro_min) / 100); if (ctx.cfg.bloquear_lucro_min && min > 0 && n(r.preco) < min - 0.004) throw new Erro('Preço de venda menor que o lucro mínimo.');
    void d;
  },
  async usuario(t, ctx, r, s, a, d) {
    r.login = limpo(r.login).toLowerCase(); if (await um(t, 'select id from usuario where login=:l and id<>:id', { l: r.login, id: r.id || 0 })) throw new Erro('Este login já existe.');
    if (d.reg.nova_senha) { if (String(d.reg.nova_senha).length < SENHA_MIN) throw new Erro(`A senha precisa de pelo menos ${SENHA_MIN} letras ou números.`); r.senha = await hashSenha(String(d.reg.nova_senha)); if (r.id) await q(t, 'delete from sessao where usuario_id=:id', { id: r.id }); } else if (!r.id) throw new Erro('Informe a senha do novo usuário.');
    if (r.id === ctx.usuario.id && r.ativo === false) throw new Erro('Você não pode desativar o próprio usuário.');
  },
};
ANTES.nfce = ANTES.nfe;
const DEPOIS = {
  async venda(t, ctx, r, s, a) { if (a) await separarVenda(t, ctx, r, false); if (ctx.liberou) await ins(t, 'liberacao', { loja_id: ctx.loja_id, data: hoje(), hora: agora(), venda_id: r.id, pct: ctx.liberou, valor: r.desconto, pedido_por: ctx.usuario.nome, situacao: 'LIBERADA', liberado_em: `${hoje().split('-').reverse().join('/')} ${agora()}`, liberado_por: `${ctx.supervisor.nome} (SENHA)`, criado_por: ctx.usuario.login }); },
  async orcamento(t, ctx, r) { if (ctx.liberou) await registrar(t, ctx, 'DESCONTO LIBERADO', 'orcamento', r.id, `${ctx.liberou}% por ${ctx.supervisor.nome}`); },
  async produto(t, ctx, r, s, a, d) { if (d.reg.locacao !== undefined) await q(t, 'insert into estoque(produto_id,loja_id,qtde,locacao) values(:p,:l,0,:c) on conflict(produto_id,loja_id) do update set locacao=excluded.locacao', { p: r.id, l: ctx.loja_id, c: limpo(d.reg.locacao).toUpperCase() || null }); },
  async cotacao(t) { void t; },
};
async function mvaDe(t, ncm) { const m = await um(t, "select mva,tem_st from mva where :n like replace(ncm,'.','')||'%' order by length(replace(ncm,'.','')) desc limit 1", { n: String(ncm).replace(/\D/g, '') }); return m && m.tem_st !== false ? n(m.mva) : 0; }

const SO_CONSULTA = 'Este registro veio do Noturno e serve só para consulta.';
async function gravar(t, ctx, d) {
  const e = E(d.ent); const novo = !d.reg.id;
  if (!(d.ent === 'cliente' && novo && ctx.cfg.vendedor_cadastra_cliente && pode(ctx, 'venda', 'g'))) exige(ctx, d.ent, 'g');
  const tb = tab(d.ent); const antes = novo ? null : await lerReg(t, ctx, d.ent, d.reg.id, true);
  if (antes && antes.reg.criado_por === HIST && e.mov) throw new Erro(SO_CONSULTA);
  if (antes && e.situacao && !e.livre && !(e.livreSit || [e.situacao.def]).includes(antes.reg.situacao)) throw new Erro(`Está ${antes.reg.situacao}. Não dá para alterar.`);
  const r = novo ? { ...(e.fixo || {}), situacao: e.situacao ? e.situacao.def : undefined, loja_id: e.loja ? ctx.loja_id : undefined, criado_por: ctx.usuario.login } : { ...antes.reg };
  const campos = e.abas.flatMap((a) => a.campos).filter((c) => !(e.virtual || []).includes(c.n));
  for (const c of campos) {
    if (c.ro || (c.custo && !verCusto(ctx))) continue;
    const v = converter(c, d.reg[c.n]); if (v !== undefined) r[c.n] = v;
    if (c.req && (r[c.n] === null || r[c.n] === undefined || r[c.n] === '')) throw new Erro(`Preencha o campo "${c.l}".`);
  }
  if (e.livre && d.reg.situacao && e.situacao.ops.includes(d.reg.situacao)) r.situacao = d.reg.situacao;
  const subs = {};
  for (const s of e.sub || []) {
    const ant = antes ? antes.subs[s.id] : [];
    subs[s.id] = ((d.subs || {})[s.id] || (d.subs ? [] : ant)).map((l) => {
      const o = ant.find((x) => x.id === l.id); const x = o ? { ...o } : {};
      for (const c of s.campos) { if (c.ro || (c.custo && !verCusto(ctx))) continue; const v = converter(c, l[c.n]); if (v !== undefined) x[c.n] = v; if (c.req && (x[c.n] === null || x[c.n] === undefined || x[c.n] === '')) throw new Erro(`${s.t}: preencha "${c.l}".`); }
      if (d.ent === 'entrada') { for (const k of ['cod_fornecedor', 'barras', 'und']) if (l[k]) x[k] = String(l[k]); if (l.preco_manual) x.preco_manual = true; else if (o && n(o.preco) && n(o.preco) === n(x.preco)) x.preco_manual = false; }
      return x;
    });
    if (s.semInserir) subs[s.id] = subs[s.id].filter((x) => x.id);
  }
  if (ANTES[d.ent]) await ANTES[d.ent](t, ctx, r, subs, antes, d);
  if (CALC[d.ent]) CALC[d.ent](r, subs, ctx.cfg);
  const cols = new Set([...camposDe(e).filter((c) => !(e.virtual || []).includes(c.n)).map((c) => c.n), 'situacao', 'loja_id', ...(novo ? ['criado_por', ...Object.keys(e.fixo || {})] : [])]);
  const dados = {}; for (const c of cols) if (r[c] !== undefined) dados[c] = r[c];
  const salvo = novo ? await ins(t, tb, dados) : (await upd(t, tb, r.id, dados), r);
  r.id = salvo.id;
  for (const s of e.sub || []) {
    const val = [...s.campos, ...(s.ocultos || [])].map((c) => c.n); const fica = subs[s.id].map((x) => x.id).filter(Boolean);
    await q(t, `delete from "${s.tabela}" where pai_id=:p and not (id = any(:f::int[]))`, { p: r.id, f: `{${fica.join(',')}}` });
    for (const [k, l] of subs[s.id].entries()) { const o = { pai_id: r.id, ordem: k }; for (const c of val) if (l[c] !== undefined) o[c] = l[c]; if (l.id) await upd(t, s.tabela, l.id, o); else await ins(t, s.tabela, o); }
  }
  if (DEPOIS[d.ent]) await DEPOIS[d.ent](t, ctx, r, subs, antes, d);
  await registrar(t, ctx, novo ? 'INCLUIR' : 'ALTERAR', d.ent, r.id, r[e.rotulo]);
  const mudou = d.ent === 'receber' && antes && (n(antes.reg.valor) !== n(r.valor) || String(antes.reg.vencimento) !== String(r.vencimento));
  return { id: r.id, alerta: mudou ? avisoBoleto([r]) : undefined };
}

async function apagar(t, ctx, d) {
  const e = E(d.ent); exige(ctx, d.ent, 'x'); const { reg } = await lerReg(t, ctx, d.ent, d.id);
  if (e.acoes && e.acoes.some((a) => a.id === 'cancelar')) throw new Erro('Use Cancelar: movimento não é apagado.');
  if (d.ent === 'usuario' && reg.id === ctx.usuario.id) throw new Erro('Você não pode apagar o próprio usuário.');
  for (const [k, o] of Object.entries(ENT)) {
    for (const c of camposDe(o)) if (c.t === 'ref' && c.ref === d.ent && await um(t, `select 1 from "${tab(k)}" where "${c.n}"=:id limit 1`, { id: reg.id })) throw new Erro(`Já foi usado em "${o.t}". ${e.situacao ? 'Mude a situação para INATIVO.' : 'Não dá para apagar.'}`);
    for (const s of o.sub || []) for (const c of s.campos) if (c.t === 'ref' && c.ref === d.ent && k !== d.ent && await um(t, `select 1 from "${s.tabela}" where "${c.n}"=:id limit 1`, { id: reg.id })) throw new Erro(`Já foi usado em "${o.t}". Mude a situação para INATIVO.`);
  }
  if (d.ent === 'produto' && await um(t, 'select 1 from mov_estoque where produto_id=:id limit 1', { id: reg.id })) throw new Erro('O produto já tem movimento. Mude a situação para INATIVO.');
  if (d.ent === 'loja' && await um(t, 'select 1 from estoque where loja_id=:id and qtde<>0 limit 1', { id: reg.id })) throw new Erro('A loja tem estoque.');
  for (const s of e.sub || []) await q(t, `delete from "${s.tabela}" where pai_id=:id`, { id: reg.id });
  await q(t, `delete from "${tab(d.ent)}" where id=:id`, { id: reg.id });
  await registrar(t, ctx, 'APAGAR', d.ent, reg.id, reg[e.rotulo]); return { msg: 'Apagado.' };
}

// Confere permissão e situação e trava o registro. Devolve o registro e a função do botão.
async function prepararAcao(t, ctx, d) {
  const e = E(d.ent); const a = (e.acoes || []).find((x) => x.id === d.acao); const fn = ACOES[d.ent] && ACOES[d.ent][d.acao];
  if (!a || !fn) throw new Erro('Ação não existe.'); exige(ctx, TELA_ACAO[`${d.ent}.${d.acao}`] || d.ent, d.ent === 'venda' && d.acao === 'separar' ? 'g' : 'x');
  const { reg } = await lerReg(t, ctx, d.ent, d.id, true); for (const k of Object.keys(reg)) if (k.endsWith('_r')) delete reg[k]; for (const k of e.virtual || []) delete reg[k];
  if (reg.criado_por === HIST && e.mov) throw new Erro(SO_CONSULTA);
  if (a.quando && !a.quando.includes(reg.situacao)) throw new Erro(`Está ${reg.situacao}. Não dá para fazer isso agora.`);
  return { reg, fazer: async () => { const s = await fn(t, ctx, reg, d.dados || {}); await registrar(t, ctx, a.l.toUpperCase(), d.ent, reg.id, s.msg); return s; } };
}
const acao = async (t, ctx, d) => (await prepararAcao(t, ctx, d)).fazer();

async function buscarProduto(t, ctx, d) {
  const termo = limpo(d.termo); const p = { l: ctx.loja_id }; let w = "p.situacao='ATIVO'"; let ord = 'p.descricao';
  if (d.id) { w = 'p.id=:id'; p.id = n(d.id); } else if (termo) {
    const ps = termo.split(/\s+/).slice(0, 8).map((x, i) => { p['b' + i] = `%${x.replace(/[%_\\]/g, '\\$&')}%`; return `semacento(concat_ws(' ',p.descricao,p.ref_original,p.ref_paralela,p.barras,m.descricao)) like semacento(:b${i})`; });
    let ex = ''; if (/^\d{1,14}$/.test(termo)) { p.bar = termo; ex = ' or p.barras=:bar or p.fardo_barras=:bar'; ord = '(p.barras=:bar or p.fardo_barras=:bar) desc nulls last, p.descricao'; if (termo.length < 10) { p.cod = +termo; ex += ' or p.id=:cod'; ord = '(p.id=:cod) desc, ' + ord; } }
    w += ` and ((${ps.join(' and ')})${ex})`;
  }
  const l = await q(t, `select p.id,p.descricao,p.ref_original,p.ref_paralela,p.barras,p.und,p.preco,p.preco_revenda,p.atacado_min,p.atacado_preco,p.promo_preco,p.promo_ini,p.promo_fim,p.fardo_qtde,p.fardo_barras,p.fardo_preco,p.custo_base,p.foto1,p.aplicacao,p.ncm,p.minimo,p.ctrl, m.descricao marca, e.preco preco_loja, coalesce(e.qtde,0) estoque, e.locacao,(select coalesce(sum(r.qtde),0) from reserva r where r.produto_id=p.id and r.loja_id=:l and r.situacao='ATIVA') reserva,(select string_agg(lj.fantasia||' '||trim(to_char(x.qtde,'FM999990.##'),'.'),' · ') from estoque x join loja lj on lj.id=x.loja_id where x.produto_id=p.id and x.loja_id<>:l and x.qtde>0) outras
    from produto p left join marca m on m.id=p.marca_id left join estoque e on e.produto_id=p.id and e.loja_id=:l where ${w} order by ${ord} limit ${Math.min(80, n(d.limite) || 40)}`, p);
  for (const x of l) {
    x.preco_final = await precoCliente(t, x, { cliente_id: n(d.cliente_id) || null }, 1);
    if (termo && x.fardo_barras && x.fardo_barras === termo) { x.fardo = true; }
    if (!verCusto(ctx)) delete x.custo_base;
  }
  return { linhas: l };
}

async function painel(t, ctx, d = {}) {
  const h = hoje(); const mes = h.slice(0, 8) + '01'; const [a, m] = h.split('-').map(Number); const antIni = `${m === 1 ? a - 1 : a}-${String(m === 1 ? 12 : m - 1).padStart(2, '0')}-01`;
  const ultAnt = somaDias(mes, -1); const antFim = [antIni.slice(0, 8) + h.slice(8), ultAnt].sort()[0];
  const p = { loja: ctx.loja_id, h, mes, ant: antIni, antf: antFim, ontem: somaDias(h, -1), d30: somaDias(h, -29) };
  const dev = d.dev !== 'NAO'; const o = { hoje: h, dev, vendas: pode(ctx, 'rel_vendas', 'v'), financeiro: pode(ctx, 'rel_financeiro', 'v'), estoque: pode(ctx, 'rel_estoque', 'v') };
  if (o.vendas) {
    o.v = await um(t, comDev(`select coalesce(sum(case when data=:h then ${vliq} end),0) hoje, count(case when data=:h then 1 end) qhoje, coalesce(sum(case when data=:ontem then ${vliq} end),0) ontem, coalesce(sum(case when data>=:mes then ${vliq} end),0) mes, count(case when data>=:mes then 1 end) qmes, coalesce(sum(case when data between :ant and :antf then ${vliq} end),0) ant from venda v where situacao='BAIXADO' and loja_id=:loja and data>=:ant and data<=:h`, dev), { loja: p.loja, h, mes, ant: p.ant, antf: p.antf, ontem: p.ontem });
    o.serie = await q(t, comDev(`select data, sum(${vliq}) total, count(*) qtd from venda v where situacao='BAIXADO' and loja_id=:loja and data between :d30 and :h group by 1 order by 1`, dev), { loja: p.loja, d30: p.d30, h });
    o.vendedores = (await rodar(t, ctx, 'vendas_vendedor', { de: mes, ate: h, dev })).linhas.slice(0, 8);
    o.formas = (await rodar(t, ctx, 'vendas_forma', { de: mes, ate: h, dev })).linhas.slice(0, 8);
    const abc = await curvaABC(t, { loja: p.loja, de: somaDias(h, -89), ate: h, dev }); o.abc = { classes: abc.classes, total: abc.total, top: abc.linhas.slice(0, 8) };
    o.vendidos = (await rodar(t, ctx, 'mais_vendidos', { de: mes, ate: h, dev })).linhas.slice(0, 8);
    o.sumidos = (await rodar(t, ctx, 'clientes_sumidos', { dias: 60 })).linhas.length;
  }
  if (o.financeiro) for (const k of ['receber', 'pagar']) o[k] = await um(t, `select coalesce(sum(case when vencimento=:h then valor-coalesce(haver,0) end),0) hoje, count(case when vencimento=:h then 1 end) qhoje, coalesce(sum(case when vencimento<:h then valor-coalesce(haver,0) end),0) venc, count(case when vencimento<:h then 1 end) qvenc, coalesce(sum(valor-coalesce(haver,0)),0) total from ${k} where situacao='EM ABERTO' and loja_id=:loja`, { h, loja: p.loja });
  if (o.estoque) { o.minimo = (await rodar(t, ctx, 'minimo', {})).linhas.length; o.zerados = n((await um(t, "select count(*) k from produto p where p.situacao='ATIVO' and coalesce((select qtde from estoque e where e.produto_id=p.id and e.loja_id=:loja),0)<=0", { loja: p.loja })).k); o.ativos = n((await um(t, "select count(*) k from produto where situacao='ATIVO'", {})).k); }
  const ct = (sql) => um(t, `select count(*) k from ${sql}`, { loja: p.loja });
  o.pend = {
    vendas: n((await ct("venda where situacao='EM ABERTO' and loja_id=:loja")).k), nfce: n((await ct("nota where modelo='65' and situacao='EM ABERTO' and loja_id=:loja")).k), notas_fila: n((await ct("nota where situacao in ('CONTINGENCIA','PROCESSANDO') and loja_id=:loja")).k), notas_erro: n((await ct("nota_pendente where situacao='ERRO' and loja_id=:loja")).k), nfe: n((await ct("nota where modelo='55' and situacao='EM ABERTO' and loja_id=:loja")).k),
    entregas: n((await ct("entrega where situacao in ('EM ABERTO','EM ROTA','PARCIAL') and loja_id=:loja")).k), orcamentos: n((await ct("orcamento where situacao='EM ABERTO' and loja_id=:loja")).k), separacao: n((await ct("separacao where situacao not in ('CONCLUIDA','CANCELADA') and loja_id=:loja")).k),
    transf: n((await ct("transferencia where situacao='ENVIADA' and destino_id=:loja")).k), entradas: n((await ct("entrada where situacao='EM ABERTO' and loja_id=:loja")).k),
  };
  o.agenda = await q(t, "select id,hora,titulo from agenda where situacao='PENDENTE' and data<=:h and loja_id=:loja order by data,hora limit 5", { h, loja: p.loja });
  o.exemplo = n((await um(t, 'select count(*) k from venda where exemplo', {})).k) > 0;
  return o;
}

// ---------------------------------------------------------------- estoquista (celular)
const FILA = `select s.*, case when s.tipo='VENDA' then (select nome from venda where id=s.doc_id) else (select 'PARA '||l.fantasia from transferencia x join loja l on l.id=x.destino_id where x.id=s.doc_id) end nome, (select count(*) from separacao_item i where i.separacao_id=s.id) itens, (select sum(qtde) from separacao_item i where i.separacao_id=s.id) pecas, (s.tipo='VENDA' and exists(select 1 from venda v where v.id=s.doc_id and v.situacao='EM ABERTO')) falta_baixar from separacao s`;
const soBaixada = async (t, s) => { if (s.tipo === 'VENDA' && await um(t, "select 1 from venda where id=:id and situacao='EM ABERTO'", { id: s.doc_id })) throw new Erro(`A venda ${s.doc_id} ainda não foi baixada no caixa. Espere baixar para entregar.`); };
async function produtoPorCodigo(t, cod) {
  const c = limpo(cod); const r = await um(t, "select id,descricao,barras,fardo_barras,fardo_qtde from produto where barras=:c or fardo_barras=:c or id::text=ltrim(:c,'0') order by (barras=:c or fardo_barras=:c) desc nulls last limit 1", { c });
  return r && { ...r, vezes: r.fardo_barras === c ? n(r.fardo_qtde) || 1 : 1 };
}
const SEP = {
  fila: async (t, ctx) => ({ linhas: await q(t, `${FILA} where s.loja_id=:l and s.situacao not in ('CONCLUIDA','CANCELADA') order by s.id`, { l: ctx.loja_id }) }),
  abrir: async (t, ctx, d) => { const s = await um(t, `${FILA} where s.id=:id and s.loja_id=:l`, { id: d.id, l: ctx.loja_id }); if (!s) throw new Erro('Pedido não encontrado.'); return { s, itens: await q(t, 'select i.*, p.descricao, p.foto1, p.barras, p.und, m.descricao marca, e.locacao from separacao_item i join produto p on p.id=i.produto_id left join marca m on m.id=p.marca_id left join estoque e on e.produto_id=p.id and e.loja_id=:l where separacao_id=:id order by e.locacao nulls last, p.descricao', { id: s.id, l: ctx.loja_id }) }; },
  iniciar: async (t, ctx, d) => {
    const s = await um(t, 'select * from separacao where id=:id and loja_id=:l for update', { id: d.id, l: ctx.loja_id });
    if (s.situacao === 'FILA') { if (!limpo(d.gondola)) throw new Erro('Informe a gôndola.'); const oc = await um(t, "select doc_id from separacao where loja_id=:l and gondola=:g and situacao in ('SEPARANDO','SEPARADO','EXPEDINDO') limit 1", { l: ctx.loja_id, g: limpo(d.gondola).toUpperCase() }); if (oc) throw new Erro(`A gôndola já está com o pedido ${oc.doc_id}.`); await q(t, "update separacao set situacao='SEPARANDO', gondola=:g, estoquista=:u, ini_sep=now() where id=:id", { id: s.id, g: limpo(d.gondola).toUpperCase(), u: ctx.usuario.nome }); } else if (s.situacao === 'SEPARADO') { if (limpo(d.gondola).toUpperCase() !== s.gondola) throw new Erro(`Gôndola errada. Este pedido está na ${s.gondola}.`); await soBaixada(t, s); await q(t, "update separacao set situacao='EXPEDINDO', conferente=:u, ini_exp=now() where id=:id", { id: s.id, u: ctx.usuario.nome }); }
    return SEP.abrir(t, ctx, d);
  },
  bipar: async (t, ctx, d) => {
    const s = await um(t, 'select * from separacao where id=:id and loja_id=:l for update', { id: d.id, l: ctx.loja_id }); const col = { SEPARANDO: 'separado', EXPEDINDO: 'expedido' }[s && s.situacao]; if (!col) throw new Erro('Pedido não está em separação.');
    const p = await produtoPorCodigo(t, d.codigo); const i = p && await um(t, `select * from separacao_item where separacao_id=:id and produto_id=:p order by (${col}<qtde) desc limit 1`, { id: s.id, p: p.id });
    if (!i) { await q(t, 'update separacao set erros=coalesce(erros,0)+1 where id=:id', { id: s.id }); return { errado: true, msg: p ? `ERRADO: ${p.descricao} não é deste pedido.` : 'Código não encontrado.' }; }
    const k = n(d.qtde) || p.vezes; if (n(i[col]) + k > n(i.qtde) + 0.0001) return { errado: true, msg: `Já completou: ${p.descricao} (${n(i.qtde)}).` };
    await upd(t, 'separacao_item', i.id, { [col]: n(i[col]) + k }); return { ok: true, msg: p.descricao, ...(await SEP.abrir(t, ctx, d)) };
  },
  concluir: async (t, ctx, d) => {
    const s = await um(t, 'select * from separacao where id=:id and loja_id=:l for update', { id: d.id, l: ctx.loja_id }); const col = { SEPARANDO: 'separado', EXPEDINDO: 'expedido' }[s.situacao]; if (!col) throw new Erro('Nada para concluir.');
    const f = await um(t, `select count(*) k from separacao_item where separacao_id=:id and ${col}<qtde`, { id: s.id }); if (n(f.k)) throw new Erro(`Ainda faltam ${f.k} produto(s).`); if (col === 'expedido') await soBaixada(t, s);
    await q(t, col === 'separado' ? "update separacao set situacao='SEPARADO', fim_sep=now() where id=:id" : "update separacao set situacao='CONCLUIDA', fim_exp=now() where id=:id", { id: s.id }); return { msg: col === 'separado' ? `Separado. Deixe na gôndola ${s.gondola}.` : 'Expedição concluída. Pode entregar.' };
  },
  contar_lista: async (t, ctx, d) => ({ linhas: await q(t, `select p.id, p.descricao, p.foto1, p.barras, m.descricao marca, e.locacao, (select max(c.data) from contagem c where c.produto_id=p.id and c.loja_id=:l) ultima from produto p join estoque e on e.produto_id=p.id and e.loja_id=:l left join marca m on m.id=p.marca_id where p.situacao='ATIVO' and (e.qtde>0 or exists(select 1 from mov_estoque x where x.produto_id=p.id and x.loja_id=:l)) and not exists(select 1 from contagem c where c.produto_id=p.id and c.loja_id=:l and c.data=:h) order by ultima nulls first, (select count(*) from venda_item i where i.produto_id=p.id) desc, p.id limit ${Math.min(50, n(d.qtd) || 10)}`, { l: ctx.loja_id, h: hoje() }) }),
  contar: async (t, ctx, d) => {
    const p = await um(t, 'select p.id,p.descricao,p.custo_base,coalesce(e.qtde,0) qtde from produto p left join estoque e on e.produto_id=p.id and e.loja_id=:l where p.id=:id', { id: d.produto_id, l: ctx.loja_id }); if (!p) throw new Erro('Produto não encontrado.'); if (d.contado === '' || d.contado == null || n(d.contado) < 0) throw new Erro('Informe a quantidade contada.');
    const dif = r2(n(d.contado) - n(p.qtde)); await ins(t, 'contagem', { loja_id: ctx.loja_id, data: hoje(), produto_id: p.id, sistema: p.qtde, contado: n(d.contado), usuario: ctx.usuario.nome, prejuizo: dif < 0 ? r2(-dif * n(p.custo_base)) : 0 });
    if (dif) { const a = await ins(t, 'acerto', { data: hoje(), operacao: dif > 0 ? 'ENTRADA' : 'SAIDA', produto_id: p.id, qtde: Math.abs(dif), motivo: 'CONTAGEM DIARIA', origem: 'CONTAGEM', situacao: 'BAIXADO', loja_id: ctx.loja_id, criado_por: ctx.usuario.login }); await mover(t, ctx, { produto_id: p.id, qtde: dif, tipo: 'CONTAGEM', doc: a.id, forcar: true }); }
    return { msg: dif ? `Diferença de ${dif > 0 ? '+' : ''}${dif}. Estoque corrigido.` : 'Bateu certinho.', dif };
  },
  conf_lista: async (t, ctx) => ({ linhas: await q(t, "select e.id,e.nome,e.docto,e.entrada,e.conferencia,(select count(*) from entrada_item i where i.pai_id=e.id) itens from entrada e where e.situacao='EM ABERTO' and e.loja_id=:l order by e.id desc", { l: ctx.loja_id }) }),
  conf_abrir: async (t, ctx, d) => { const r = await um(t, 'select id,nome,docto,conferencia from entrada where id=:id and loja_id=:l', { id: d.id, l: ctx.loja_id }); if (!r) throw new Erro('Nota não encontrada.'); return { r, itens: await q(t, 'select i.id,i.produto_id,i.descricao,i.barras,coalesce(i.conferido,0) conferido,p.foto1 from entrada_item i left join produto p on p.id=i.produto_id where i.pai_id=:id order by i.ordem', { id: r.id }) }; },
  conf_bipar: async (t, ctx, d) => {
    await SEP.conf_abrir(t, ctx, d); const p = await produtoPorCodigo(t, d.codigo); const i = d.item ? await um(t, 'select * from entrada_item where id=:i and pai_id=:id', { i: d.item, id: d.id }) : await um(t, 'select * from entrada_item where pai_id=:id and (barras=:c or produto_id=:p) limit 1', { id: d.id, c: limpo(d.codigo), p: p ? p.id : 0 });
    if (!i) return { errado: true, msg: 'Este produto não está na nota.' }; const novo = d.total !== undefined ? n(d.total) : n(i.conferido) + (p ? p.vezes : 1); await upd(t, 'entrada_item', i.id, { conferido: Math.max(0, novo) }); return { ok: true, msg: i.descricao, ...(await SEP.conf_abrir(t, ctx, d)) };
  },
  conf_concluir: async (t, ctx, d) => { await SEP.conf_abrir(t, ctx, d); const f = await q(t, 'select descricao,qtde,coalesce(conferido,0) conferido from entrada_item where pai_id=:id and coalesce(conferido,0)<>qtde', { id: d.id }); await upd(t, 'entrada', d.id, { conferencia: f.length ? 'DIVERGENTE' : 'CONFERIDA', conferente: ctx.usuario.nome }); return { msg: f.length ? `Conferência com ${f.length} diferença(s). O gerente vê na Acareação.` : 'Conferência certa.', dif: f.length }; },
  locar: async (t, ctx, d) => { const p = await produtoPorCodigo(t, d.codigo); if (!p) throw new Erro('Produto não encontrado.'); await q(t, 'insert into estoque(produto_id,loja_id,qtde,locacao) values(:p,:l,0,:c) on conflict(produto_id,loja_id) do update set locacao=excluded.locacao', { p: p.id, l: ctx.loja_id, c: limpo(d.locacao).toUpperCase() || null }); return { msg: `${p.descricao} → ${limpo(d.locacao).toUpperCase()}` }; },
  consulta: async (t, ctx, d) => buscarProduto(t, ctx, { termo: d.codigo, limite: 12 }),
};

// Telas especiais fora do mapa de cadastros
export const TELAS = [['frente', 'Frente de Caixa (baixar venda)'], ['cancelar_venda', 'Cancelar venda'], ['liberar_desconto', 'Liberar desconto (dono)'], ['estoquista', 'Separação / Expedição (celular)'], ['stock', 'Stock Manager'], ['ajustar', 'Ajustar Preço'], ['etiqueta', 'Etiqueta'], ['reposicao', 'Reposição'], ['nota', 'Dar entrada na nota'], ['xml', 'Importar XML'], ['importar', 'Importar planilha'], ['fiscal', 'Escrituração Fiscal'], ['registro', 'Registro de Ações'], ['certificado', 'Certificado'], ['boleto_banco', 'Boleto Bradesco (remessa e retorno)'], ['config', 'Configurações'], ['rel_vendas', 'Relatórios de Vendas'], ['rel_estoque', 'Relatórios de Estoque'], ['rel_compra', 'Relatórios de Compra'], ['rel_financeiro', 'Relatórios do Financeiro'], ['rel_clientes', 'Relatórios de Clientes'], ['rel_fiscal', 'Relatórios Fiscais']];
const telaRel = (g) => 'rel_' + g.toLowerCase();

// Lista de escolha (cliente, forma…): só o que aparece em alguma tela que a pessoa abre
const REF_LIVRE = new Set(['marca', 'grupo', 'subgrupo', 'forma', 'funcionario']);
const REFS = Object.fromEntries(Object.entries(ENT).map(([k, e]) => [k, new Set([...e.abas.flatMap((a) => a.campos), ...(e.sub || []).flatMap((s) => s.campos), ...(e.acoes || []).flatMap((a) => a.form || [])].filter((c) => c.t === 'ref').map((c) => c.ref))]));
const podeRef = (ctx, ent) => REF_LIVRE.has(ent) || pode(ctx, ent, 'v') || Object.keys(ENT).some((k) => REFS[k].has(ent) && pode(ctx, k, 'v'));
const exigeCliente = (ctx) => { if (!['cliente', 'venda', 'orcamento', 'receber', 'frente'].some((k) => pode(ctx, k, 'v'))) throw new Erro('Seu usuário não tem permissão para isso.', 403); };

const ROTAS = {
  listar, obter, gravar, apagar, acao, painel,
  eu: async (t, ctx) => ({ usuario: ctx.usuario, perfil: { descricao: ctx.perfil.descricao, admin: ctx.perfil.admin, ver_custo: verCusto(ctx), desconto_max: ctx.perfil.desconto_max, permissoes: ctx.perfil.permissoes || {} }, loja_id: ctx.loja_id, lojas: await q(t, 'select id,fantasia,razao,doc,ie,endereco,numero,bairro,cidade,uf,cep,telefone from loja order by id', {}), config: ctx.cfg, hoje: hoje(), telas: TELAS, rel: listaRel().filter((r) => pode(ctx, telaRel(r.g), 'v') && (!r.custo || verCusto(ctx))) }),
  ref: async (t, ctx, d) => {
    const e = E(d.ent); if (['usuario'].includes(d.ent) && !ctx.perfil.admin) throw new Erro('Sem permissão.', 403); if (!podeRef(ctx, d.ent)) throw new Erro('Seu usuário não tem permissão para isso.', 403);
    const { w, p } = condicoes(ctx, d.ent, { ...e, fixo: {} }, { busca: d.termo, situacao: e.situacao && e.situacao.ops.includes('ATIVO') ? 'ATIVO' : '' });
    const ex = { cliente: 't.doc, t.celular, t.cidade, t.revenda, t.forma_id, t.limite', fornecedor: 't.doc, t.cidade', forma: 't.tipo, t.dias, t.visivel, t.patrimonio_id', funcionario: 't.cargo, t.vendedor, t.entregador', conta: 't.tipo', subgrupo: 't.grupo_id' }[d.ent];
    p.loja = ctx.loja_id; p.hoje = hoje(); const sql = `select t.id, t."${e.rotulo}" rotulo${ex ? ',' + ex : ''} from "${tab(d.ent)}" t ${w} order by t."${e.rotulo}" limit ${Math.min(500, n(d.limite) || 50)}`;
    return { linhas: await q(t, sql, p) };
  },
  produtos: buscarProduto,
  kits: async (t, ctx, d) => { const l = await q(t, "select * from kit where coalesce(ativo,true) and (:b='' or semacento(descricao) like semacento('%'||:b||'%')) order by descricao limit 40", { b: limpo(d.termo) }); for (const k of l) k.itens = await q(t, 'select i.produto_id,i.descricao,i.qtde,p.preco,p.und,p.descricao pd from kit_item i join produto p on p.id=i.produto_id where i.pai_id=:id order by i.ordem', { id: k.id }); return { linhas: l }; },
  venda_itens: async (t, ctx, d) => { exige(ctx, 'devolucao', 'g'); const v = await um(t, 'select id,nome,situacao,total_liquido,total_bruto,desconto from venda where id=:id and loja_id=:l', { id: n(d.id), l: ctx.loja_id }); if (!v) throw new Erro('Venda não encontrada.'); if (v.situacao !== 'BAIXADO') throw new Erro(`Esta venda está ${v.situacao}.`); return { v, itens: await q(t, 'select produto_id,descricao,und,round(valor*:f::numeric,2) valor,qtde-coalesce(devolvido,0) qtde from venda_item where pai_id=:id and qtde>coalesce(devolvido,0) order by ordem', { id: v.id, f: fatorVenda(v) }) }; },
  grafico: async (t, ctx, d) => {
    const e = E(d.ent); exige(ctx, d.ent, 'v'); const g = e.grafico; if (!g) throw new Erro('Sem gráfico.'); const { w, p } = condicoes(ctx, d.ent, e, { de: g.data === 'criado_em' ? '' : d.de, ate: g.data === 'criado_em' ? '' : d.ate, situacao: d.situacao });
    const c = g.por.includes(d.por) ? d.por : g.por[0]; const f = campoDe(e, c); const rot = f.t === 'ref' ? `(select z."${E(f.ref).rotulo}" from "${tab(f.ref)}" z where z.id=t."${c}")` : `t."${c}"`;
    const val = g.valor ? `sum(t."${g.valor}")` : 'count(*)'; const por = (await q(t, `select coalesce(${rot}::text,'NÃO INFORMADO') rotulo, ${val} valor, count(*) qtd from "${tab(d.ent)}" t ${w} group by 1 order by 2 desc nulls last limit 12`, p));
    const tempo = g.data === 'criado_em' ? [] : await q(t, `select t."${g.data}" data, ${val} valor from "${tab(d.ent)}" t ${w ? w + ' and' : 'where'} t."${g.data}" is not null group by 1 order by 1 desc limit 62`, p);
    return { por, tempo: tempo.reverse(), dinheiro: !!g.valor };
  },
  relatorio: async (t, ctx, d) => { const r = Object.prototype.hasOwnProperty.call(REL, d.id) && REL[d.id]; if (!r) throw new Erro('Relatório não existe.'); exige(ctx, telaRel(r.g), 'v'); if (r.custo && !verCusto(ctx)) throw new Erro('Sem permissão.', 403); return rodar(t, ctx, d.id, d.f || {}); },
  baixa: async (t, ctx, d) => { if (!['receber', 'pagar'].includes(d.ent)) throw new Erro('Tela não existe.'); exige(ctx, d.ent, 'x'); if (!d.ids || !d.ids.length) throw new Erro('Escolha os títulos.'); return baixarVarios(t, ctx, d.ent, d.ids, d); },
  resumo: async (t, ctx, d) => { if (!['receber', 'pagar'].includes(d.ent)) throw new Erro('Tela não existe.'); exige(ctx, d.ent, 'v'); const pes = d.ent === 'receber' ? 'cliente' : 'fornecedor'; return { linhas: await q(t, `select x.razao nome, count(*) titulos, sum(case when r.vencimento<:h then r.valor-coalesce(r.haver,0) else 0 end) vencido, sum(case when r.vencimento>=:h then r.valor-coalesce(r.haver,0) else 0 end) vencer, sum(r.valor-coalesce(r.haver,0)) total from ${d.ent} r left join ${pes} x on x.id=r.${pes}_id where r.situacao='EM ABERTO' and r.loja_id=:l group by 1 order by total desc`, { h: hoje(), l: ctx.loja_id }) }; },
  historico_cliente: async (t, ctx, d) => { exige(ctx, 'cliente', 'v'); const id = n(d.id); return { vendas: await q(t, 'select id,data,total_liquido,situacao from venda where cliente_id=:id order by id desc limit 100', { id }), titulos: await q(t, 'select id,docto,vencimento,valor,coalesce(haver,0) haver,situacao from receber where cliente_id=:id order by vencimento desc limit 100', { id }), credito: (await creditoDe(t, ctx, id)).saldo, produtos: await q(t, "select i.produto_id cod, max(i.descricao) descricao, sum(i.qtde) qtde, max(v.data) ultima from venda_item i join venda v on v.id=i.pai_id where v.cliente_id=:id and v.situacao='BAIXADO' group by 1 order by 3 desc limit 30", { id }) }; },
  credito: async (t, ctx, d) => { exigeCliente(ctx); return creditoDe(t, ctx, n(d.id)); },
  // Faixa grande na venda: quanto deve, vencido, limite e crédito (pedido do Wender, 16/12)
  situacao_cliente: async (t, ctx, d) => {
    exigeCliente(ctx);
    const id = n(d.id); const c = await um(t, 'select razao,limite,situacao from cliente where id=:id', { id }); if (!c) return { nada: true };
    const s = await um(t, "select coalesce(sum(valor-coalesce(haver,0)),0) deve, coalesce(sum(case when vencimento<:h then valor-coalesce(haver,0) else 0 end),0) vencido from receber where cliente_id=:id and situacao='EM ABERTO'", { id, h: hoje() });
    const cr = await creditoDe(t, ctx, id); const contas = await q(t, "select docto, vencimento, valor-coalesce(haver,0) saldo from receber where cliente_id=:id and situacao='EM ABERTO' and valor-coalesce(haver,0)>0 order by vencimento, id", { id });
    for (const x of contas) { x.saldo = n(x.saldo); x.atraso = Math.max(0, diasEntre(x.vencimento, hoje())); }
    return { bloqueado: c.situacao === 'BLOQUEADO', contas: contas.slice(0, 8), qtd: contas.length, qtd_vencidas: contas.filter((x) => x.atraso > 0).length, atraso: contas.length ? contas[0].atraso : 0, nome: c.razao, limite: n(c.limite), deve: r2(n(s.deve)), vencido: r2(n(s.vencido)), credito: cr.saldo, credito_vence: cr.vence, credito_vencido: cr.vencido };
  },
  historico_produto: async (t, ctx, d) => {
    exige(ctx, 'produto', 'v'); const p = { id: n(d.id) }; const h = hoje(); const ind = await um(t, "select coalesce(sum(case when v.data>=:d30 then i.qtde-coalesce(i.devolvido,0) end),0) v30, coalesce(sum(case when v.data>=:d90 then i.qtde-coalesce(i.devolvido,0) end),0) v90, coalesce(sum(case when v.data>=:d365 then i.qtde-coalesce(i.devolvido,0) end),0) v365, max(v.data) ultima from venda_item i join venda v on v.id=i.pai_id where i.produto_id=:id and v.situacao='BAIXADO'", { ...p, d30: somaDias(h, -30), d90: somaDias(h, -90), d365: somaDias(h, -365) });
    const abc = await curvaABC(t, { loja: null, de: somaDias(h, -89), ate: h }); const x = abc.linhas.find((l) => l.cod === p.id);
    return { ind: { ...ind, classe: x ? x.classe : '-', pct: x ? x.pct : 0 }, lojas: await q(t, 'select l.fantasia, coalesce(e.qtde,0) qtde, e.locacao, e.preco from loja l left join estoque e on e.loja_id=l.id and e.produto_id=:id order by l.id', p), mov: (await q(t, 'select m.*, l.fantasia loja from mov_estoque m join loja l on l.id=m.loja_id where produto_id=:id order by m.id desc limit 200', p)).map((x) => { if (!verCusto(ctx)) delete x.custo; return x; }), compras: verCusto(ctx) ? await q(t, "select e.entrada,e.nome,e.docto,i.qtde,i.valor,i.custo from entrada_item i join entrada e on e.id=i.pai_id where i.produto_id=:id and e.situacao='BAIXADO' order by e.id desc limit 30", p) : [] };
  },
  devedores: async (t, ctx) => { exige(ctx, 'cobranca', 'v'); const l = await q(t, "select c.id,c.razao nome,c.celular,count(*) titulos,min(r.vencimento) antigo,sum(r.valor-coalesce(r.haver,0)) saldo,(select max(data) from cobranca k where k.cliente_id=c.id) ultimo from receber r join cliente c on c.id=r.cliente_id where r.situacao='EM ABERTO' and r.vencimento<:h and r.loja_id=:l group by c.id order by saldo desc", { h: hoje(), l: ctx.loja_id }); for (const x of l) x.atraso = diasEntre(x.antigo, hoje()); return { linhas: l }; },
  acareacao: async (t, ctx, d) => { exige(ctx, 'entrada', 'v'); await lerReg(t, ctx, 'entrada', d.id); return { linhas: await q(t, 'select i.produto_id cod,i.descricao,i.qtde nota,coalesce(i.conferido,0) conferido,coalesce(i.conferido,0)-i.qtde dif from entrada_item i where pai_id=:id order by abs(coalesce(i.conferido,0)-i.qtde) desc, i.ordem', { id: n(d.id) }) }; },
  reposicao: async (t, ctx, d) => { exige(ctx, 'reposicao', 'v'); const linhas = await oQueComprar(t, { loja: d.todas ? null : ctx.loja_id, dias: d.dias }); if (!verCusto(ctx)) for (const x of linhas) for (const k of ['custo', 'ultimo', 'margem', 'total']) delete x[k]; return { linhas, marcas: await q(t, 'select id,descricao,junto from marca order by descricao', {}) }; },
  // Um pedido, um fornecedor (não é cotação com vários). Preço: o último pago, posto aqui para não depender da tela.
  reposicao_pedido: async (t, ctx, d) => {
    exige(ctx, 'reposicao', 'v'); exige(ctx, 'cotacao', 'g'); const quer = new Map((d.itens || []).filter((i) => n(i.qtde) > 0).map((i) => [n(i.produto_id), n(i.qtde)])); if (!quer.size) throw new Erro('Marque os produtos.');
    const l = (await oQueComprar(t, { loja: ctx.loja_id, dias: d.dias })).filter((x) => quer.has(x.cod)); if (l.length !== quer.size) throw new Erro('A lista mudou. Atualize e marque de novo.');
    const conta = new Map(); for (const x of l) if (x.fornecedor_id) conta.set(x.fornecedor_id, (conta.get(x.fornecedor_id) || 0) + 1); const forn = [...conta].sort((a, b) => b[1] - a[1])[0]; const marcas = [...new Set(l.map((x) => x.marca).filter(Boolean))].join(', ');
    return { ...(await gravar(t, ctx, { ent: 'cotacao', reg: { data: hoje(), fornecedor_id: forn ? forn[0] : null, descricao: `PEDIDO ${marcas}`.slice(0, 200) }, subs: { itens: l.map((x) => ({ produto_id: x.cod, descricao: x.descricao, qtde: quer.get(x.cod), und: 'UN', valor: x.ultimo || 0 })) } })), msg: 'Pedido montado. Confira e mande ao fornecedor.' };
  },
  ajustar: async (t, ctx, d) => {
    exige(ctx, 'ajustar', d.aplicar ? 'x' : 'v'); const pct = n(d.pct); const p = { marca: n(d.marca) || null, grupo: n(d.grupo) || null, b: `%${limpo(d.termo)}%` };
    if (!p.marca && !p.grupo && !limpo(d.termo) && !d.todos) throw new Erro('Escolha a marca, o grupo ou digite um nome.');
    const l = await q(t, "select p.id,p.descricao,m.descricao marca,p.preco,p.preco_revenda,p.custo_base,p.lucro,p.fixo from produto p left join marca m on m.id=p.marca_id where p.situacao='ATIVO' and coalesce(p.fixo,false)=false and (:marca::int is null or p.marca_id=:marca) and (:grupo::int is null or p.grupo_id=:grupo) and semacento(p.descricao) like semacento(:b) order by p.descricao", p); const campo = d.campo === 'preco_revenda' ? 'preco_revenda' : 'preco'; const o = [];
    for (const x of l) {
      const base = n(x[campo]) || (campo === 'preco_revenda' ? n(x.preco) : 0); let novo = d.modo === 'custo' ? (n(x.custo_base) ? precificar({ custo: x.custo_base, simples: ctx.cfg.simples, despesa: ctx.cfg.despesa, comissao: ctx.cfg.comissao, lucro: n(d.lucro) || n(x.lucro) || ctx.cfg.lucro, desconto: ctx.cfg.desconto_venda }).bruto : 0) : r2(base * (1 + pct / 100)); if (d.arredondar && novo) novo = r2(Math.ceil(novo * 10 - 1e-6) / 10);
      if (!novo || novo === n(x[campo])) continue; if (ctx.cfg.bloquear_lucro_min && n(x.custo_base) && novo < n(x.custo_base)) continue; o.push({ id: x.id, descricao: x.descricao, marca: x.marca, atual: n(x[campo]), novo }); if (d.aplicar) await upd(t, 'produto', x.id, { [campo]: novo });
    }
    if (d.aplicar) await registrar(t, ctx, 'AJUSTAR PRECO', 'ajustar', null, `${o.length} produtos, ${d.modo === 'custo' ? 'pelo custo' : pct + '%'}`); return { linhas: o, msg: d.aplicar ? `${o.length} preço(s) alterado(s).` : undefined };
  },
  preco_loja: async (t, ctx, d) => { exige(ctx, 'ajustar', 'x'); await q(t, 'insert into estoque(produto_id,loja_id,qtde,preco) values(:p,:l,0,:v) on conflict(produto_id,loja_id) do update set preco=excluded.preco', { p: n(d.produto_id), l: ctx.loja_id, v: n(d.preco) || null }); await registrar(t, ctx, 'PRECO DA LOJA', 'produto', d.produto_id, d.preco); return { msg: 'Preço desta loja gravado.' }; },
  xml_entrada: async (t, ctx, d) => {
    if (!pode(ctx, 'nota', 'x')) exige(ctx, 'xml', 'x'); const x = d.nota || {}; const dig = (v) => limpo(v).replace(/\D/g, ''); if (!/^\d{44}$/.test(x.chave || '')) throw new Erro('XML de NF-e inválido.'); const ja = await um(t, "select id from entrada where chave=:c and situacao<>'CANCELADO' limit 1", { c: x.chave }); if (ja) throw new Erro(`Esta nota já foi importada (entrada ${ja.id}).`);
    const lj = await um(t, 'select doc from loja where id=:l', { l: ctx.loja_id }); if (!ctx.perfil.admin && x.destino && dig(lj && lj.doc) && dig(x.destino).slice(0, 8) !== dig(lj.doc).slice(0, 8)) throw new Erro('Esta nota não foi emitida para o CNPJ da loja. Chame o administrador.');
    const f = x.fornecedor || {}; let fo = await um(t, "select id,razao from fornecedor where regexp_replace(coalesce(doc,''),'[^0-9]','','g')=:d limit 1", { d: dig(f.doc) || '-' }); const S = (v, k = 120) => limpo(v).toUpperCase().slice(0, k) || null;
    if (!fo) fo = await ins(t, 'fornecedor', { razao: S(f.razao), fantasia: S(f.fantasia), doc: S(f.doc), ie: S(f.ie), endereco: S(f.endereco), numero: S(f.numero), bairro: S(f.bairro), cidade: S(f.cidade), uf: S(f.uf), cep: S(f.cep), telefone: S(f.telefone), situacao: 'ATIVO', criado_por: ctx.usuario.login });
    const r = { fornecedor_id: fo.id, nome: fo.razao, docto: S(x.numero), serie: S(x.serie), cfop: '1403', emissao: /^\d{4}-\d\d-\d\d$/.test(x.emissao) ? x.emissao : hoje(), entrada: hoje(), base_st: n(x.base_st), valor_st: n(x.valor_st), valor_icms: n(x.valor_icms), valor_ipi: n(x.valor_ipi), desconto: n(x.desconto), outros: r2(n(x.outros) + n(x.seguro)), frete_nf: n(x.frete), chave: x.chave, total_xml: n(x.total) || null, origem: 'XML', gera_pagar: true, parcelas: (x.dias || []).map(Number).filter((k) => k >= 0).join('/') || '30', situacao: 'EM ABERTO', loja_id: ctx.loja_id, criado_por: ctx.usuario.login }; const itens = []; let solto = 0;
    for (const i of x.itens || []) {
      let p = await um(t, 'select produto_id id, fator from produto_fornecedor where fornecedor_id=:f and codigo=:c', { f: fo.id, c: limpo(i.codigo) }); const ean = (v) => (/^\d{8,14}$/.test(v || '') ? v : null); const fx = n(i.fator) > 1 ? n(i.fator) : null; for (const b of [ean(i.barras_un), ean(i.barras)]) if (!p && b) { const a = await um(t, 'select id,fardo_barras,fardo_qtde from produto where barras=:b or fardo_barras=:b limit 1', { b }); if (a) p = { id: a.id, fator: a.fardo_barras === b && n(a.fardo_qtde) > 1 ? a.fardo_qtde : null }; } if (!p) solto += 1; const pr = p && await um(t, 'select lucro from produto where id=:id', { id: p.id }); const qt = n(i.qtde) || 1;
      itens.push(porFator({ fator_xml: fx, barras_cx: ean(i.barras), produto_id: p ? p.id : null, descricao: S(i.descricao, 200), ncm: S(i.ncm, 10), qtde: qt, und: S(i.und, 6), valor: n(i.valor), ipi: r2(n(i.ipi) / qt), icms: r2(n(i.icms) / qt), mva: n(x.valor_st) ? 0 : await mvaDe(t, i.ncm || ''), lucro: (pr && pr.lucro) ?? ctx.cfg.lucro, cod_fornecedor: limpo(i.codigo), barras: (n(p && p.fator) || fx || 1) > 1 ? ean(i.barras_un) : ean(i.barras), lote: S(i.lote, 40), validade: /^\d{4}-\d\d-\d\d$/.test(i.validade || '') ? i.validade : null }, n(p && p.fator) || fx || 1));
    }
    CALC.entrada(r, { itens }, ctx.cfg); const e = await ins(t, 'entrada', r); for (const [k, i] of itens.entries()) await ins(t, 'entrada_item', { ...i, pai_id: e.id, ordem: k }); await registrar(t, ctx, 'IMPORTAR XML', 'entrada', e.id, x.chave);
    // Guarda o XML original: a contadora pede todos (prazo legal de 5 anos)
    if (typeof d.xml === 'string' && d.xml.includes(x.chave)) await q(t, "insert into xml_doc(loja_id,tipo,modelo,chave,doc_id,data,xml) values(:l,'ENTRADA','55',:c,:id,:d,:x) on conflict(chave,tipo) do update set doc_id=excluded.doc_id, xml=excluded.xml", { l: ctx.loja_id, c: x.chave, id: e.id, d: r.entrada, x: d.xml.slice(0, 5e6) }); return { id: e.id, msg: `Nota importada com ${itens.length} item(ns)${solto ? `. ${solto} precisam ser ligados a um produto` : ''}.` };
  },
  item_novo_produto: async (t, ctx, d) => { exige(ctx, 'produto', 'g'); const i = await um(t, "select i.* from entrada_item i join entrada e on e.id=i.pai_id where i.id=:id and e.loja_id=:l and e.situacao='EM ABERTO'", { id: n(d.item), l: ctx.loja_id }); if (!i || i.produto_id) throw new Erro('Item já ligado.'); const p = await ins(t, 'produto', { descricao: i.descricao, ncm: i.ncm, barras: i.barras, und: i.und || 'UN', preco: i.preco, ref_original: i.cod_fornecedor, cst: '102', cfop: '5102', ctrl: true, faturar: true, repor: true, desconto: true, situacao: 'ATIVO', criado_por: ctx.usuario.login }); await upd(t, 'entrada_item', i.id, { produto_id: p.id }); await registrar(t, ctx, 'INCLUIR', 'produto', p.id, i.descricao); return { msg: `Produto ${p.id} cadastrado.` }; },
  importar: async (t, ctx, d) => {
    exige(ctx, 'importar', 'x'); if (!['cliente', 'fornecedor', 'produto', 'receber', 'pagar'].includes(d.ent)) throw new Erro('Não dá para importar nesta tela.'); if ((d.linhas || []).length > 50000) throw new Erro('Planilha com mais de 50.000 linhas: divida em partes.'); const e = E(d.ent); const cs = camposDe(e); let k = 0; let alt = 0; let ja = 0; const criados = new Set(); const dobro = new Set(); const semVend = new Set(); const erros = [];
    // contas: a pessoa vem só pelo nome. Quem não está no cadastro entra só com o nome (a dívida não pode sumir) e nome repetido é avisado.
    const conta = ['receber', 'pagar'].includes(d.ent); const pes = d.ent === 'receber' ? 'cliente' : 'fornecedor';
    for (const [ln, l] of (d.linhas || []).entries()) try {
      const o = {}; for (const c of cs) if (l[c.n] !== undefined && l[c.n] !== '' && !(e.virtual || []).includes(c.n) && c.t !== 'ref') o[c.n] = converter(c, l[c.n]);
      for (const c of cs.filter((x) => x.t === 'ref' && l[x.n])) {
        if (c.n === 'vendedor_id' && conta) { const v = await q(t, `select id from funcionario where ${/^\d+$/.test(limpo(l[c.n])) ? 'id::text=:v or ' : ''}semacento(nome)=semacento(:v)`, { v: limpo(l[c.n]) }); if (v.length === 1) o[c.n] = v[0].id; else semVend.add(limpo(l[c.n])); continue; }
        const re = E(c.ref); const v = limpo(l[c.n]); let x = await um(t, `select id from "${c.ref}" where ${/^\d+$/.test(v) ? 'id::text=:v or ' : ''}semacento("${re.rotulo}")=semacento(:v)${re.busca.includes('doc') ? " or (doc is not null and regexp_replace(doc,'[^0-9]','','g')=nullif(regexp_replace(:v,'[^0-9]','','g'),''))" : ''} limit 1`, { v }); if (!x && ['marca', 'grupo', 'subgrupo'].includes(c.ref)) x = await ins(t, c.ref, { descricao: v.toUpperCase() }); if (conta && c.ref === pes) { if (!x && !/^\d+$/.test(v)) { x = await ins(t, pes, { razao: v.toUpperCase(), situacao: 'ATIVO', obs: 'SEM CADASTRO NO NOTURNO: COMPLETAR', criado_por: ctx.usuario.login }); criados.add(v); } else if (x && (await q(t, `select id from "${pes}" where semacento(razao)=semacento(:v) limit 2`, { v })).length > 1) dobro.add(v); }
        if (!x) throw new Erro(`${c.l} "${v}" não encontrado`); o[c.n] = x.id; }
      // Contadora (16/12): CFOP, CST/CSOSN e alíquotas do Noturno não vêm; o produto entra para ela revisar
      if (d.ent === 'produto') { for (const k of ['cst', 'cfop', 'icms', 'pis', 'cofins', 'st']) delete o[k]; o.revisar_fiscal = true; }
      if (['cliente', 'fornecedor'].includes(d.ent) && o.doc && !o.tipo && d.ent === 'cliente') o.tipo = String(o.doc).replace(/\D/g, '').length > 11 ? 'JURIDICA' : 'FISICA';
      const falta = cs.find((c) => c.req && !l.id && (o[c.n] === undefined || o[c.n] === null) && !c.def); if (falta) throw new Erro(`falta ${falta.l}`); if (conta && n(o.haver) >= n(o.valor)) throw new Erro('o que já foi pago é maior ou igual ao valor da conta');
      // planilha sem código: importar de novo não pode duplicar
      if (conta && !l.id && await um(t, `select 1 from "${d.ent}" where loja_id=:l and docto=:d and vencimento=:v and valor=:x and ${pes}_id=:p limit 1`, { l: ctx.loja_id, d: o.docto || '', v: o.vencimento, x: o.valor, p: o[`${pes}_id`] })) { ja += 1; continue; }
      if (['cliente', 'fornecedor'].includes(d.ent) && !l.id && o.razao) { const x = await um(t, `select id from "${d.ent}" where semacento(razao)=semacento(:r) and regexp_replace(coalesce(doc,''),'[^0-9]','','g')=:d order by id limit 1`, { r: o.razao, d: String(o.doc || '').replace(/\D/g, '') }); if (x) l.id = x.id; }
      const id = n(l.id); const tem = id && await um(t, `select id from "${d.ent}" where id=:id`, { id });
      if (tem) { await upd(t, d.ent, id, o); alt += 1; } else { const x = await ins(t, d.ent, { situacao: e.situacao.def, criado_por: ctx.usuario.login, ...(e.loja ? { loja_id: ctx.loja_id, haver: 0, emissao: o.emissao || hoje() } : {}), ...(d.ent === 'receber' ? { origem: 'NOTURNO' } : {}), ...(d.ent === 'produto' ? { ctrl: true, faturar: true, und: 'UN' } : {}), ...o, ...(id ? { id } : {}) }); l.id = x.id; k += 1; }
      if (d.ent === 'produto' && (l.estoque !== undefined || l.locacao)) { const at = await um(t, 'select qtde from estoque where produto_id=:p and loja_id=:l', { p: l.id, l: ctx.loja_id }); if (l.estoque !== undefined && l.estoque !== '') await mover(t, ctx, { produto_id: n(l.id), qtde: n(l.estoque) - n(at && at.qtde), tipo: 'IMPORTACAO', doc: '', forcar: true }); if (l.locacao) await SEP.locar(t, ctx, { codigo: String(l.id), locacao: l.locacao }); }
    } catch (x) { if (!x.aviso) throw x; erros.push(`Linha ${ln + 2}: ${x.message}`); if (erros.length > 30) break; }
    if (erros.length && !d.parcial) throw new Erro(`Nada foi gravado. ${erros.slice(0, 6).join(' | ')}`); await q(t, `select setval(pg_get_serial_sequence('"${d.ent}"','id'), greatest((select max(id) from "${d.ent}"),1))`, {}); await registrar(t, ctx, 'IMPORTAR', d.ent, null, `${k} novos, ${alt} alterados`); const lista = (x) => [...x].slice(0, 15).join(', ') + (x.size > 15 ? '…' : '');
    const avisos = [ja && `${ja} já estavam no sistema e não foram repetidas.`, criados.size && `Sem cadastro, entraram só com o nome: ${lista(criados)}.`, dobro.size && `Nome repetido no cadastro, confira de quem é a conta: ${lista(dobro)}.`, semVend.size && `Vendedor não cadastrado, conta ficou sem vendedor: ${lista(semVend)}.`].filter(Boolean);
    return { msg: `${k} incluído(s) e ${alt} atualizado(s).`, erros: [...erros, ...avisos], avisos };
  },
  // Histórico do Noturno: cada parte é gravada inteira ou nada
  historico: async (t, ctx, d) => { exige(ctx, 'importar', 'x'); if (!ctx.perfil.admin) throw new Erro('Só o administrador importa o histórico.', 403); const r = await importarHistorico(t, ctx, d); if (d.fim) await registrar(t, ctx, 'IMPORTAR HISTORICO', 'importar', null, limpo(d.arquivo)); return r; },
  config_gravar: async (t, ctx, d) => { exige(ctx, 'config', 'x'); const o = {}; for (const [k, v] of Object.entries(d.valores || {})) if (k in ctx.cfg) o[k] = typeof ctx.cfg[k] === 'number' ? n(v) : typeof ctx.cfg[k] === 'boolean' ? !!v : String(v); await q(t, "insert into config(chave,valor) values('geral',:v::jsonb) on conflict(chave) do update set valor=config.valor||excluded.valor", { v: JSON.stringify(o) }); await registrar(t, ctx, 'CONFIGURAR', 'config', null, Object.keys(o).join(',')); return { msg: 'Configurações gravadas.', config: await lerConfig(t) }; },
  segredo_liberacao: async (t, ctx, d) => { if (!ctx.perfil.admin) throw new Erro('Só o administrador.', 403); if (d.novo) await t.q("delete from config where chave='liberacao'", []); const s = await segredoLiberacao(t, true); await registrar(t, ctx, d.novo ? 'NOVO SEGREDO LIBERACAO' : 'VER SEGREDO LIBERACAO', 'config', null, ''); return { segredo: s }; },
  perfil_permissoes: async (t, ctx, d) => { exige(ctx, 'perfil', 'g'); if (!ctx.perfil.admin) throw new Erro('Só o administrador muda permissões.', 403); const o = {}; const ok = new Set([...Object.keys(ENT), ...TELAS.map((x) => x[0])]); for (const [k, v] of Object.entries(d.permissoes || {})) if (ok.has(k)) o[k] = String(v).replace(/[^vgx]/g, ''); await upd(t, 'perfil', n(d.id), { permissoes: o }); await registrar(t, ctx, 'PERMISSOES', 'perfil', d.id); return { msg: 'Permissões gravadas.' }; },
  registro: async (t, ctx, d) => { exige(ctx, 'registro', 'v'); return { linhas: await q(t, "select id,to_char(quando at time zone 'America/Belem','DD/MM/YYYY HH24\"h\"MI') quando,usuario,acao,tela,doc,detalhe from registro where (:b='' or semacento(concat_ws(' ',usuario,acao,tela,doc,detalhe)) like semacento('%'||:b||'%')) order by id desc limit 300", { b: limpo(d.busca) }) }; },
  stock: async (t, ctx, d) => { exige(ctx, 'stock', 'v'); const p = { l: ctx.loja_id, de: d.de || hoje(), ate: d.ate || hoje() }; return { linhas: await q(t, `${FILA} where s.loja_id=:l and s.data between :de and :ate order by s.id desc`, p), rank: (await rodar(t, ctx, 'separacoes', { de: p.de, ate: p.ate })).linhas }; },
  trocar_senha: async (t, ctx, d) => { const u = await um(t, 'select senha from usuario where id=:id', { id: ctx.usuario.id }); if (!(await confereSenha(String(d.atual || ''), u.senha))) throw new Erro('Senha atual errada.'); if (String(d.nova || '').length < SENHA_MIN) throw new Erro(`A senha nova precisa de pelo menos ${SENHA_MIN} letras ou números.`); await upd(t, 'usuario', ctx.usuario.id, { senha: await hashSenha(String(d.nova)) }); await q(t, 'delete from sessao where usuario_id=:id and token<>:k', { id: ctx.usuario.id, k: ctx.token }); return { msg: 'Senha trocada. Outros aparelhos com este usuário vão pedir a senha nova.' }; },
  exemplos_gerar: async (t, ctx) => { if (!ctx.perfil.admin) throw new Erro('Só o administrador.', 403); await limparExemplos(t); await gerarExemplos(t, ctx); return { msg: 'Exemplos criados.' }; },
  exemplos_limpar: async (t, ctx) => { if (!ctx.perfil.admin) throw new Erro('Só o administrador.', 403); await limparExemplos(t); return { msg: 'Exemplos apagados. Ficaram só os produtos.' }; },

  // Pacote do mês para a contadora e Sintegra: notas de saída, de entrada, XMLs guardados e produtos usados
  contabil: async (t, ctx, d) => {
    exige(ctx, 'fiscal', 'v'); const p = { l: ctx.loja_id, de: d.de || hoje().slice(0, 8) + '01', ate: d.ate || hoje() };
    const saidas = await q(t, "select * from nota where loja_id=:l and emissao between :de and :ate and situacao in ('ENVIADO','CANCELADO') and coalesce(ambiente,'1')<>'2' order by modelo, numero", p);
    for (const x of saidas) x.itens = await q(t, 'select * from nota_item where pai_id=:id order by ordem', { id: x.id });
    const entradas = await q(t, "select e.*, f.doc, f.ie, f.uf from entrada e left join fornecedor f on f.id=e.fornecedor_id where e.loja_id=:l and e.situacao='BAIXADO' and e.entrada between :de and :ate order by e.entrada, e.id", p);
    for (const x of entradas) x.itens = await q(t, 'select * from entrada_item where pai_id=:id order by ordem', { id: x.id });
    const xmls = await q(t, 'select tipo, modelo, chave, data, xml from xml_doc where loja_id=:l and data between :de and :ate order by data, id', p);
    const ids = [...new Set([...saidas, ...entradas].flatMap((x) => x.itens.map((i) => n(i.produto_id))).filter(Boolean))];
    const produtos = ids.length ? await q(t, `select id, descricao, ncm, und from produto where id in (${ids.join(',')})`, {}) : [];
    const loja = await um(t, 'select * from loja where id=:l', p); await registrar(t, ctx, 'PACOTE CONTADORA', 'fiscal', null, `${p.de} a ${p.ate}`);
    return { ...p, loja, saidas, entradas, xmls, produtos };
  },
  // Boleto Bradesco: dá o nosso número aos boletos em aberto e devolve os títulos para o arquivo de remessa
  remessa: async (t, ctx, d) => {
    exige(ctx, 'receber', 'x'); const cfg = ctx.cfg;
    if (!limpo(cfg.boleto_codigo_empresa) || !limpo(cfg.boleto_agencia) || !limpo(cfg.boleto_conta)) throw new Erro('Preencha em Configurações › Boleto: código da empresa, agência e conta do Bradesco.');
    if (!(n(cfg.prox_nosso_numero) > 0) || !(n(cfg.prox_remessa) > 0)) throw new Erro('Preencha em Configurações › Boleto: próximo nosso número e próxima remessa, continuando depois dos últimos do Noturno.');
    const l = await q(t, `select r.*, c.razao, c.doc, c.endereco, c.numero, c.bairro, c.cidade, c.uf, c.cep from receber r left join cliente c on c.id=r.cliente_id where r.loja_id=:l and r.situacao='EM ABERTO' and r.tipo_doc='BOLETO' and coalesce(r.nosso_numero,'')='' and coalesce(r.origem,'')<>'NOTURNO' ${Array.isArray(d.ids) && d.ids.length ? `and r.id in (${d.ids.map(n).filter(Boolean).join(',') || 0})` : ''} order by r.vencimento, r.id limit 500`, { l: ctx.loja_id });
    if (!l.length) throw new Erro('Nenhum boleto novo para mandar ao banco.');
    let nn = n(cfg.prox_nosso_numero); const titulos = [];
    for (const r of l) { if (!r.doc) throw new Erro(`Cliente do título ${r.docto} sem CPF/CNPJ.`); await upd(t, 'receber', r.id, { nosso_numero: String(nn), boleto_valor: r2(n(r.valor) - n(r.haver)), boleto_venc: r.vencimento }); titulos.push({ id: r.id, docto: r.docto, nosso_numero: nn, emissao: r.emissao, vencimento: r.vencimento, valor: r2(n(r.valor) - n(r.haver)), doc: r.doc, nome: r.razao, endereco: [r.endereco, r.numero, r.bairro, r.cidade, r.uf].filter(Boolean).join(' '), cep: r.cep, controle: String(r.id) }); nn += 1; }
    const seq = n(cfg.prox_remessa); const loja = await um(t, 'select razao from loja where id=:l', { l: ctx.loja_id });
    await q(t, "insert into config(chave,valor) values('geral',:v::jsonb) on conflict(chave) do update set valor=config.valor||excluded.valor", { v: JSON.stringify({ prox_nosso_numero: nn, prox_remessa: seq + 1 }) });
    await registrar(t, ctx, 'REMESSA BOLETO', 'receber', null, `remessa ${seq}, ${titulos.length} boleto(s)`);
    return { titulos, cfg: { codigo_empresa: cfg.boleto_codigo_empresa, nome: loja.razao, agencia: cfg.boleto_agencia, conta: cfg.boleto_conta, conta_dv: cfg.boleto_conta_dv, carteira: cfg.boleto_carteira, multa: cfg.multa, juros: cfg.juros, protesto_dias: cfg.boleto_protesto, instrucao: cfg.boleto_instrucao, remessa: seq }, hoje: hoje(), msg: `${titulos.length} boleto(s) na remessa ${seq}.` };
  },
  // Dados para imprimir o boleto: só depois da remessa, com o valor e o vencimento que foram para o banco
  boletos: async (t, ctx, d) => {
    exige(ctx, 'receber', 'v'); const ids = (d.ids || []).map(n).filter(Boolean); if (!ids.length) throw new Erro('Escolha o boleto.');
    const l = await q(t, `select r.id, r.docto, r.situacao, r.tipo_doc, r.origem, r.nosso_numero, r.emissao, r.boleto_valor valor, r.boleto_venc vencimento, c.razao nome, c.doc, c.endereco, c.numero, c.bairro, c.cidade, c.uf, c.cep from receber r left join cliente c on c.id=r.cliente_id where r.loja_id=:l and r.id in (${ids.join(',')}) order by r.boleto_venc, r.id`, { l: ctx.loja_id });
    for (const r of l) {
      if (r.situacao !== 'EM ABERTO') throw new Erro(`O título ${r.docto} não está em aberto.`); if (r.origem === 'NOTURNO') throw new Erro(`O boleto ${r.docto} foi feito no Noturno: tire a segunda via no Net Empresa do Bradesco.`);
      if (r.tipo_doc !== 'BOLETO') throw new Erro(`O título ${r.docto} não é boleto: mude o Tipo Docto para BOLETO.`); if (!r.nosso_numero || !r.vencimento) throw new Erro(`O boleto ${r.docto} ainda não foi para o banco. Gere a remessa em Financeiro › Boleto Bradesco e depois imprima.`);
    }
    return { linhas: l };
  },
  // Retorno do banco: acha os títulos pelo nosso número (ou pelo documento e valor, nos que vieram do Noturno)
  retorno: async (t, ctx, d) => {
    exige(ctx, 'receber', 'v'); const o = [];
    const doNoturno = async (x) => { if (!limpo(x.docto)) return null; const a = await q(t, "select r.id, r.docto, r.situacao, r.valor-coalesce(r.haver,0) saldo, c.razao from receber r left join cliente c on c.id=r.cliente_id where r.loja_id=:l and r.origem='NOTURNO' and r.docto=:d and r.valor=:v limit 2", { l: ctx.loja_id, d: limpo(x.docto), v: n(x.valor) }); return a.length === 1 ? a[0] : null; };
    for (const x of d.linhas || []) { const r = await um(t, "select r.id, r.docto, r.situacao, r.valor-coalesce(r.haver,0) saldo, c.razao from receber r left join cliente c on c.id=r.cliente_id where r.loja_id=:l and ltrim(coalesce(r.nosso_numero,''),'0')=:nn limit 1", { l: ctx.loja_id, nn: String(x.nosso_numero || '').replace(/^0+/, '') }) || await doNoturno(x); o.push({ ...x, titulo_id: r && r.id, cliente: r ? r.razao : 'NÃO ACHADO', situacao: r ? r.situacao : '', saldo: r ? n(r.saldo) : 0 }); }
    return { linhas: o };
  },
  pedido_site: async (t, ctx, d) => { exige(ctx, 'orcamento', 'g'); return receberPedidoSite(t, ctx, d); },
};

// Pedido feito no site vira orçamento EM ABERTO (a loja confere e fatura). O mesmo código do site não entra duas vezes.
async function receberPedidoSite(t, ctx, d) {
  const cod = limpo(d.codigo); if (!cod) throw new Erro('Pedido sem código.');
  const ja = await um(t, 'select orcamento_id from pedido_site where codigo=:c', { c: cod }); if (ja) return { orcamento: ja.orcamento_id, repetido: true, msg: 'Pedido já recebido.' };
  const cl = d.cliente || {}; const doc = limpo(cl.doc).replace(/\D/g, ''); const cel = limpo(cl.celular).replace(/\D/g, '');
  const c = (doc && await um(t, "select id, razao from cliente where regexp_replace(coalesce(doc,''),'[^0-9]','','g')=:d limit 1", { d: doc })) || (cel.length >= 10 && await um(t, "select id, razao from cliente where right(regexp_replace(coalesce(celular,''),'[^0-9]','','g'),9)=right(:c,9) limit 1", { c: cel })) || null;
  const itens = [];
  for (const i of (d.itens || []).slice(0, 200)) { const p = await um(t, "select id, descricao, und, preco from produto where id=:id and situacao='ATIVO'", { id: n(i.produto_id) }); if (!p) throw new Erro(`Produto ${i.produto_id} não existe no sistema.`); if (!(n(i.qtde) > 0)) throw new Erro(`Quantidade inválida no produto ${p.id}.`); itens.push({ produto_id: p.id, descricao: p.descricao, qtde: n(i.qtde), und: p.und || 'UN', valor: n(p.preco) }); }
  if (!itens.length) throw new Erro('Pedido sem produtos.');
  const reg = { data: hoje(), cliente_id: c ? c.id : null, nome: (c ? c.razao : limpo(cl.nome).toUpperCase().slice(0, 120)) || 'CLIENTE DO SITE', telefone: cel || null, obs: [`PEDIDO DO SITE Nº ${cod}`, limpo(cl.cidade) && `CIDADE: ${limpo(cl.cidade).toUpperCase()}`, limpo(d.obs).slice(0, 500)].filter(Boolean).join(' · '), situacao: 'EM ABERTO', loja_id: ctx.loja_id, criado_por: ctx.usuario.login };
  CALC.orcamento(reg, { itens }); const o = await ins(t, 'orcamento', reg);
  for (const [k, i] of itens.entries()) await ins(t, 'orcamento_item', { ...i, pai_id: o.id, ordem: k });
  await q(t, 'insert into pedido_site(codigo, orcamento_id, dados) values(:c,:o,:d::jsonb)', { c: cod, o: o.id, d: JSON.stringify(d).slice(0, 2e5) });
  await registrar(t, ctx, 'PEDIDO DO SITE', 'orcamento', o.id, cod); return { orcamento: o.id, total: reg.total_liquido, msg: `Pedido ${cod} virou o orçamento ${o.id}.` };
}
for (const [k, f] of Object.entries(NOTA)) ROTAS['nota_' + k] = async (t, ctx, d) => { exige(ctx, 'nota', 'x'); return f(t, ctx, d); };
// Contar corrige o estoque na hora: só quem pode gravar. Ver a fila e separar pedido continua com "ver".
const SEP_GRAVA = new Set(['contar', 'locar', 'conf_bipar', 'conf_concluir']);
for (const [k, f] of Object.entries(SEP)) ROTAS['sep_' + k] = async (t, ctx, d) => { exige(ctx, 'estoquista', 'v'); if (SEP_GRAVA.has(k) && !(k === 'locar' && pode(ctx, 'locar', 'v'))) exige(ctx, 'estoquista', 'g'); return f(t, ctx, d); };

// emissor (sefaz/emissor.js): só existe no servidor da loja, com o certificado. Sem ele a nota é simulada.
export function criarApi(db, { previa = false, emissor = null } = {}) {
  // Senha errada: conta ANTES de conferir (várias ao mesmo tempo também contam). Por pessoa e aparelho, e por aparelho.
  const tentativas = new Map();
  const contar = (k, max, min) => {
    const g = Date.now(); if (tentativas.size > 5000) for (const [c, x] of tentativas) if (x.ate < g && x.fim < g) tentativas.delete(c);
    let x = tentativas.get(k); if (x && x.ate > g) throw new Erro(`Muitas tentativas. Espere ${min} minutos.`, 429);
    if (!x || x.fim < g) x = { c: 0, ate: 0, fim: g + 9e5 }; x.c += 1; tentativas.set(k, x);
    if (x.c > max) { x.c = 0; x.ate = g + min * 6e4; throw new Erro(`Muitas tentativas. Espere ${min} minutos.`, 429); }
  };
  const limitado = async (k, max, min, f) => { contar(k, max, min); const r = await f(); tentativas.delete(k); return r; };
  async function abrirSessao(u) {
    const token = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
    await db.q("delete from sessao where expira<now()", []); await db.q("insert into sessao(token,usuario_id,expira) values($1,$2,now()+interval '16 hours')", [token, u.id]); return { token };
  }
  async function conferirLogin(l, senha, erro = 401, ip = '') {
    const k = limpo(l).toLowerCase().slice(0, 80); const ki = 'ip ' + ip; const kl = `login ${k} ${ip}`; if (ip) contar(ki, 30, 5); contar(kl, 8, 5);
    const u = (await db.q('select * from usuario where login=$1 and coalesce(ativo,true)', [k]))[0]; const ok = await confereSenha(String(senha || ''), u ? u.senha : 'x:0');
    if (!ok) throw new Erro('Usuário ou senha errados.', erro); tentativas.delete(kl); const x = tentativas.get(ki); if (x && x.c > 0) x.c -= 1; return u;
  }
  // Quem pode liberar desconto na tela de outra pessoa: administrador ou perfil com "Liberar desconto". 403 e não 401: senha errada não pode derrubar quem está vendendo.
  async function supervisor({ login: l, senha }, ip, soAdmin) {
    const u = await conferirLogin(l, senha, 403, ip); const p = (await db.q('select admin, permissoes from perfil where id=$1', [u.perfil_id]))[0];
    if (!p || !(p.admin || String((p.permissoes || {}).liberar_desconto || '').includes('x'))) throw new Erro('Este usuário não pode liberar desconto.', 403); if (soAdmin && !p.admin) throw new Erro('Só o administrador libera venda a prazo para este cliente.', 403); return { login: u.login, nome: u.nome };
  }
  async function login({ login: l, senha, perfil }, ip) {
    if (previa && perfil) { const u = (await db.q('select u.* from usuario u join perfil p on p.id=u.perfil_id where p.descricao=$1 and coalesce(u.ativo,true) order by u.id limit 1', [perfil]))[0]; if (!u) throw new Erro('Perfil não encontrado.'); return abrirSessao(u); }
    const u = await conferirLogin(l, senha, 401, ip);
    const h = agora(); if ((u.hora_ini && h < u.hora_ini) || (u.hora_fim && h > u.hora_fim)) throw new Erro('Fora do seu horário de acesso.', 403); return abrirSessao(u);
  }
  async function contexto(t, token, loja) {
    const r = token && (await t.q('select u.id,u.login,u.nome,u.funcionario_id,u.loja_id,u.todas_lojas,p.descricao pd,p.admin,p.ver_custo,p.desconto_max,p.permissoes from sessao s join usuario u on u.id=s.usuario_id join perfil p on p.id=u.perfil_id where s.token=$1 and s.expira>now() and coalesce(u.ativo,true)', [token]))[0];
    if (!r) throw new Erro('Entre de novo no sistema.', 401); const lj = r.todas_lojas && n(loja) && (await t.q('select id from loja where id=$1', [n(loja)]))[0] ? n(loja) : r.loja_id;
    return { token, usuario: { id: r.id, login: r.login, nome: r.nome, funcionario_id: r.funcionario_id, todas_lojas: !!r.todas_lojas }, perfil: { descricao: r.pd, admin: !!r.admin, ver_custo: !!r.ver_custo, desconto_max: r.desconto_max, permissoes: r.permissoes }, loja_id: lj, cfg: await lerConfig(t) };
  }
  return async function chamar(rota, dados = {}, sessao = {}) {
    const ip = sessao.ip || ''; if (rota === 'login') return login(dados || {}, ip);
    if (rota === 'sair') { await db.q('delete from sessao where token=$1', [sessao.token || '']); return {}; }
    // Site da loja (servidor confere a chave SITE_TOKEN antes de chegar aqui): só cria orçamento
    if (rota === 'pedido_site' && sessao.site === true) return db.tx(async (t) => receberPedidoSite(t, { usuario: { id: 0, login: 'site', nome: 'SITE' }, perfil: { admin: false, permissoes: {} }, loja_id: 1, cfg: await lerConfig(t) }, dados || {}));
    if (!Object.prototype.hasOwnProperty.call(ROTAS, rota)) throw new Erro('Rota não existe.', 404);
    if (emissor && rota === 'acao' && emissor.faz(dados || {})) return emissor.acao((f) => db.tx(async (t) => { const ctx = await contexto(t, sessao.token, sessao.loja); const { reg, fazer } = await prepararAcao(t, ctx, dados); return f(t, ctx, reg, fazer); }), dados);
    if (rota === 'gravar' && dados && dados.supervisor) { await contexto(db, sessao.token, sessao.loja); const sup = await supervisor(dados.supervisor, ip); return db.tx(async (t) => ROTAS.gravar(t, { ...(await contexto(t, sessao.token, sessao.loja)), supervisor: sup }, { ent: dados.ent, reg: dados.reg, subs: dados.subs })); }
    if (rota === 'acao' && dados && dados.supervisor && dados.ent === 'venda' && dados.acao === 'baixar') { await contexto(db, sessao.token, sessao.loja); const sup = await supervisor(dados.supervisor, ip, true); return db.tx(async (t) => ROTAS.acao(t, { ...(await contexto(t, sessao.token, sessao.loja)), supervisor: sup }, dados)); }
    const roda = () => db.tx(async (t) => ROTAS[rota](t, await contexto(t, sessao.token, sessao.loja), dados || {}));
    if (rota === 'trocar_senha') return limitado(`troca ${(await contexto(db, sessao.token, sessao.loja)).usuario.id}`, 8, 5, roda);
    if (rota === 'acao' && dados && dados.acao === 'codigo_lib') { await contexto(db, sessao.token, sessao.loja); return limitado(`codigo ${n(dados.id)}`, 5, 30, roda); }
    return db.tx(async (t) => ROTAS[rota](t, await contexto(t, sessao.token, sessao.loja), dados || {}));
  };
}
void calcST;
