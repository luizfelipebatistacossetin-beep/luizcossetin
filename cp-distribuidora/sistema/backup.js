// Backup do banco da loja: todas as tabelas num arquivo .json.gz (serve para PGlite e PostgreSQL).
// O servidor faz um por dia (BACKUP_HORA, padrão 22h), guarda 30 dias em backup/ e copia para BACKUP_COPIA (outro disco ou pasta do Google Drive).
import { gzipSync, gunzipSync } from 'node:zlib';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const tabelas = async (t) => (await t.q("select table_name n from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by 1", [])).map((x) => x.n);

export async function exportar(db) {
  return db.tx(async (t) => {
    const o = { sistema: 'cp-sistema', versao: 1, quando: new Date().toISOString(), tabelas: {} };
    for (const n of await tabelas(t)) if (n !== 'sessao') o.tabelas[n] = await t.q(`select * from "${n}"`, []);
    return o;
  });
}

export async function restaurar(db, o) {
  if (!o || o.sistema !== 'cp-sistema' || !o.tabelas) throw new Error('Arquivo não é um backup do sistema da CP.');
  await db.tx(async (t) => {
    const existe = new Set(await tabelas(t));
    const seq = new Set((await t.q("select table_name n from information_schema.columns where table_schema='public' and column_name='id' and column_default like 'nextval%'", [])).map((x) => x.n));
    for (const [n, linhas] of Object.entries(o.tabelas)) {
      if (!existe.has(n) || !/^[a-z_0-9]+$/.test(n)) continue;
      await t.q(`delete from "${n}"`, []);
      if (linhas.length) await t.q(`insert into "${n}" select * from jsonb_populate_recordset(null::"${n}", $1::jsonb)`, [JSON.stringify(linhas)]);
      if (seq.has(n)) await t.q(`select setval(pg_get_serial_sequence('"${n}"','id'), greatest((select coalesce(max(id),0) from "${n}"),1))`, []);
    }
  });
}

export async function fazerBackup(db, pasta, copia = '') {
  mkdirSync(pasta, { recursive: true }); const dia = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Belem' });
  const nome = `backup-cp-${dia}.json.gz`; const arq = join(pasta, nome);
  writeFileSync(arq, gzipSync(Buffer.from(JSON.stringify(await exportar(db)))));
  const velhos = readdirSync(pasta).filter((f) => /^backup-cp-\d{4}-\d\d-\d\d\.json\.gz$/.test(f)).sort().slice(0, -30); for (const f of velhos) rmSync(join(pasta, f));
  if (copia) { try { mkdirSync(copia, { recursive: true }); copyFileSync(arq, join(copia, nome)); } catch (e) { console.error('Backup: não copiou para', copia, '-', e.message); } }
  return arq;
}

export const lerBackup = (arq) => { if (!existsSync(arq)) throw new Error(`Não achei ${arq}`); return JSON.parse(gunzipSync(readFileSync(arq)).toString('utf8')); };

// Agenda: confere a cada 10 minutos se já passou da hora e ainda não fez o de hoje
export function agendarBackup(db, { pasta, copia = '', hora = 22 }) {
  let feito = '';
  const ver = async () => {
    const z = new Date(); const dia = z.toLocaleDateString('en-CA', { timeZone: 'America/Belem' }); const h = +z.toLocaleString('en-US', { timeZone: 'America/Belem', hour: '2-digit', hour12: false }) % 24;
    if (h < hora || feito === dia || existsSync(join(pasta, `backup-cp-${dia}.json.gz`))) return;
    try { feito = dia; console.log('Backup feito:', await fazerBackup(db, pasta, copia)); } catch (e) { feito = ''; console.error('Backup falhou:', e.message); }
  };
  setInterval(ver, 6e5); setTimeout(ver, 6e4);
}
