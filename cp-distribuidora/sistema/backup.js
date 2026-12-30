// Backup do banco da loja: todas as tabelas num arquivo .json.gz (serve para PGlite e PostgreSQL).
// O servidor faz um por dia (BACKUP_HORA, padrão 22h), guarda 30 dias em backup/ e copia para BACKUP_COPIA (outro disco ou pasta do Google Drive).
import { gzipSync, gunzipSync } from 'node:zlib';
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync, existsSync } from 'node:fs';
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

// Cópia que sai do servidor: com BACKUP_SENHA no config.cmd ela vai trancada (AES-256). Sem a senha não abre.
const chave = (senha, sal) => scryptSync(senha, sal, 32);
export function trancar(b, senha) { const sal = randomBytes(16); const iv = randomBytes(12); const c = createCipheriv('aes-256-gcm', chave(senha, sal), iv); const d = Buffer.concat([c.update(b), c.final()]); return Buffer.concat([Buffer.from('CPB1'), sal, iv, c.getAuthTag(), d]); }
export function destrancar(b, senha) { if (!senha) throw new Error('Este backup tem senha: preencha BACKUP_SENHA no config.cmd.'); try { const c = createDecipheriv('aes-256-gcm', chave(senha, b.subarray(4, 20)), b.subarray(20, 32)); c.setAuthTag(b.subarray(32, 48)); return Buffer.concat([c.update(b.subarray(48)), c.final()]); } catch { throw new Error('Senha do backup errada ou arquivo estragado.'); } }

const NOME = /^backup-cp-\d{4}-\d\d-\d\d\.json\.gz(\.trancado)?$/;
// Grava com outro nome e só troca no fim: se a luz cair no meio, não fica backup pela metade
const gravarInteiro = (arq, b) => { writeFileSync(arq + '.tmp', b); renameSync(arq + '.tmp', arq); };
const limpar = (pasta) => { for (const f of readdirSync(pasta).filter((x) => NOME.test(x)).sort().slice(0, -30)) rmSync(join(pasta, f)); };
let erroCopia = '';
export async function fazerBackup(db, pasta, copia = '', senha = '') {
  mkdirSync(pasta, { recursive: true }); const dia = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Belem' });
  const nome = `backup-cp-${dia}.json.gz`; const arq = join(pasta, nome); const b = gzipSync(Buffer.from(JSON.stringify(await exportar(db))));
  gravarInteiro(arq, b); limpar(pasta); erroCopia = '';
  if (copia) { try { mkdirSync(copia, { recursive: true }); gravarInteiro(join(copia, senha ? nome + '.trancado' : nome), senha ? trancar(b, senha) : b); limpar(copia); } catch (e) { erroCopia = e.message; console.error('Backup: não copiou para', copia, '-', e.message); } }
  return arq;
}

export const lerBackup = (arq, senha = '') => { if (!existsSync(arq)) throw new Error(`Não achei ${arq}`); let b = readFileSync(arq); if (b.subarray(0, 4).toString() === 'CPB1') b = destrancar(b, senha); return JSON.parse(gunzipSync(b).toString('utf8')); };

// Hora do último backup que deu certo (a tela inicial do administrador avisa quando está atrasado)
export function estadoBackup(pasta) { let quando = 0; if (existsSync(pasta)) for (const f of readdirSync(pasta)) if (NOME.test(f)) quando = Math.max(quando, statSync(join(pasta, f)).mtimeMs); return { quando: Math.round(quando) || null, erro: erroCopia }; }
// O último horário em que devia ter backup (Belém é sempre 3 horas a menos que o horário mundial)
export function devido(hora, agora = Date.now()) { const d = new Date(agora - 3 * 36e5); d.setUTCHours(hora, 0, 0, 0); const h = d.getTime() + 3 * 36e5; return h > agora ? h - 864e5 : h; }
// Confere a cada 10 minutos. Servidor desligado na hora do backup: faz assim que ligar.
export function agendarBackup(db, { pasta, copia = '', hora = 22, senha = '' }) {
  let fazendo = false;
  const ver = async () => {
    if (fazendo || (estadoBackup(pasta).quando || 0) >= devido(hora)) return; fazendo = true;
    try { console.log('Backup feito:', await fazerBackup(db, pasta, copia, senha)); } catch (e) { console.error('Backup falhou:', e.message); } finally { fazendo = false; }
  };
  setInterval(ver, 6e5); setTimeout(ver, 6e4);
}
