// Ferramentas comuns do servidor: criar tabelas, gravar, consultar, estoque e caixa
import { ENT, TABELAS_EXTRA, CONFIG_PADRAO, camposDe, n, r2 } from './esquema.js';

export class Erro extends Error { constructor(m, status = 400) { super(m); this.status = status; this.aviso = true; } }

const FUSO = 'America/Belem';
export const hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: FUSO });
export const agora = () => new Date().toLocaleTimeString('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' });
export const dataBR = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : '');

const SQL = { texto: 'text', area: 'text', foto: 'text', sel: 'text', senha: 'text', hora: 'text', num: 'numeric(14,4)', dinheiro: 'numeric(14,2)', inteiro: 'int', ref: 'int', data: 'date', bool: 'boolean', json: 'jsonb' };
export const tab = (ent) => ENT[ent].tabela || ent;

export function ddl() {
  const t = {};
  const por = (nome) => (t[nome] = t[nome] || {});
  for (const [k, e] of Object.entries(ENT)) {
    const c = por(tab(k));
    Object.assign(c, { situacao: 'text', loja_id: 'int', criado_em: 'timestamptz default now()', criado_por: 'text', exemplo: 'boolean default false' });
    for (const x of Object.keys(e.fixo || {})) c[x] = 'text';
    for (const f of camposDe(e)) if (!(e.virtual || []).includes(f.n)) c[f.n] = SQL[f.t];
    for (const s of e.sub || []) {
      const i = por(s.tabela); i.pai_id = 'int not null'; i.ordem = 'int';
      for (const f of [...s.campos, ...(s.ocultos || [])]) i[f.n] = SQL[f.t];
    }
  }
  let sql = `create or replace function semacento(x text) returns text language sql immutable as $$ select translate(lower(coalesce(x,'')),'áàâãäéèêëíìîïóòôõöúùûüçñ','aaaaaeeeeiiiiooooouuuucn') $$;\n`;
  for (const [nome, cols] of Object.entries(t)) {
    const l = Object.entries(cols);
    sql += `create table if not exists "${nome}"(id serial primary key, ${l.map(([c, d]) => `"${c}" ${d}`).join(', ')});\n`;
    sql += `alter table "${nome}" ${l.map(([c, d]) => `add column if not exists "${c}" ${d.replace('not null', '')}`).join(', ')};\n`;
  }
  return sql + TABELAS_EXTRA;
}

// consulta com :nome no lugar de $1
export function q(t, sql, p = {}) {
  const v = []; const pos = {};
  const s = sql.replace(/(?<!:):([a-z_][a-z0-9_]*)/gi, (_, k) => {
    if (!(k in p)) throw new Error('Parâmetro faltando: ' + k);
    if (!pos[k]) { v.push(p[k] === undefined ? null : p[k]); pos[k] = v.length; }
    return '$' + pos[k];
  });
  return t.q(s, v);
}
export const um = async (t, sql, p) => (await q(t, sql, p))[0];
const valorSQL = (v) => (v === undefined || v === '' ? null : v !== null && typeof v === 'object' ? JSON.stringify(v) : v);

export async function ins(t, tabela, o) {
  const k = Object.keys(o).filter((c) => o[c] !== undefined);
  const r = await t.q(`insert into "${tabela}"(${k.map((c) => `"${c}"`).join(',')}) values(${k.map((_, i) => '$' + (i + 1)).join(',')}) returning *`, k.map((c) => valorSQL(o[c])));
  return r[0];
}
export async function upd(t, tabela, id, o) {
  const k = Object.keys(o).filter((c) => o[c] !== undefined && c !== 'id');
  if (!k.length) return;
  await t.q(`update "${tabela}" set ${k.map((c, i) => `"${c}"=$${i + 1}`).join(',')} where id=$${k.length + 1}`, [...k.map((c) => valorSQL(o[c])), id]);
}

export async function lerConfig(t) {
  const r = await t.q("select valor from config where chave='geral'", []);
  return { ...CONFIG_PADRAO, ...(r[0] ? r[0].valor : {}) };
}
export const registrar = (t, ctx, acao, tela, doc, detalhe = '') => ins(t, 'registro', { usuario: ctx.usuario.login, acao, tela, doc: doc == null ? null : String(doc), detalhe: String(detalhe).slice(0, 500) });

export async function mover(t, ctx, m) {
  if (!n(m.qtde)) return;
  const p = await um(t, 'select id,descricao,ctrl,custo_base from produto where id=:id', { id: m.produto_id });
  if (!p) throw new Erro(`Produto ${m.produto_id} não encontrado.`);
  if (p.ctrl === false) return;
  const loja = m.loja_id || ctx.loja_id;
  const r = await um(t, `insert into estoque(produto_id,loja_id,qtde) values(:p,:l,:q) on conflict(produto_id,loja_id) do update set qtde=estoque.qtde+excluded.qtde returning qtde`, { p: p.id, l: loja, q: m.qtde });
  if (n(r.qtde) < -0.0001 && n(m.qtde) < 0 && (ctx.cfg || (ctx.cfg = await lerConfig(t))).bloquear_negativo && !m.forcar)
    throw new Erro(`Estoque insuficiente: ${p.id} - ${p.descricao}. Tem ${r2(n(r.qtde) - n(m.qtde))}, precisa de ${r2(-n(m.qtde))}.`);
  await ins(t, 'mov_estoque', { produto_id: p.id, loja_id: loja, data: m.data || hoje(), hora: agora(), tipo: m.tipo, doc: String(m.doc ?? ''), qtde: m.qtde, saldo: r.qtde, custo: m.custo ?? p.custo_base, valor: m.valor, pessoa: m.pessoa, usuario: ctx.usuario.login });
}

export async function contaId(t, descricao, tipo = 'ENTRADA') {
  const r = await um(t, 'select id from conta where descricao=:d order by id limit 1', { d: descricao });
  return r ? r.id : (await ins(t, 'conta', { descricao, tipo })).id;
}
export async function caixaPadrao(t) {
  const r = await um(t, "select id from patrimonio order by (tipo='CAIXA') desc, id limit 1", {});
  return r && r.id;
}
export const lancar = async (t, ctx, o) => ins(t, 'caixa', {
  data: hoje(), hora: agora(), operador: ctx.usuario.nome, situacao: 'ATIVO', loja_id: ctx.loja_id, criado_por: ctx.usuario.login,
  ...o, patrimonio_id: o.patrimonio_id || (await caixaPadrao(t)), doc: String(o.doc ?? ''),
});

// divide um valor em parcelas sem perder centavo
export function dividir(total, partes) {
  const base = Math.floor((n(total) / partes) * 100 + 1e-6) / 100;
  return Array.from({ length: partes }, (_, i) => (i === partes - 1 ? r2(n(total) - base * (partes - 1)) : base));
}
export const lerDias = (s) => { const l = String(s || '').split(/[^0-9]+/).filter(Boolean).map(Number); return l.length ? l : [0]; };

export async function hashSenha(senha, sal) {
  const te = new TextEncoder();
  const s = sal || [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const k = await crypto.subtle.importKey('raw', te.encode(senha), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode(s), iterations: 120000 }, k, 256);
  return s + ':' + [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
// Código de liberação de desconto: o Wender gera no celular (liberar.html) com o mesmo segredo; o vendedor não consegue adivinhar.
export async function codigoLiberacao(segredo, id, pct) {
  const te = new TextEncoder();
  const k = await crypto.subtle.importKey('raw', te.encode(String(segredo)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const b = new DataView(await crypto.subtle.sign('HMAC', k, te.encode(`${Number(id)}|${Number(pct).toFixed(2)}`)));
  return String(b.getUint32(0) % 1000000).padStart(6, '0');
}
export async function segredoLiberacao(t, criar = false) {
  const r = (await t.q("select valor from config where chave='liberacao'", []))[0];
  if (r && r.valor.segredo) return r.valor.segredo;
  if (!criar) return null;
  const s = [...crypto.getRandomValues(new Uint8Array(20))].map((b) => b.toString(16).padStart(2, '0')).join('');
  await t.q("insert into config(chave,valor) values('liberacao',$1::jsonb) on conflict(chave) do update set valor=excluded.valor", [JSON.stringify({ segredo: s })]);
  return s;
}
export async function confereSenha(senha, guardada) {
  if (!guardada) return false;
  const h = await hashSenha(senha, guardada.split(':')[0]);
  let d = h.length ^ guardada.length;
  for (let i = 0; i < h.length; i++) d |= h.charCodeAt(i) ^ guardada.charCodeAt(i);
  return d === 0;
}
