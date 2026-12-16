// Conexão com o banco no servidor. As duas opções têm a mesma cara: q, exec e tx.
import { adaptar } from './public/core/pglite.js';

export async function abrirBanco(url, pasta) {
  if (!url) {
    const { PGlite } = await import('@electric-sql/pglite');
    if (pasta) { const { mkdirSync } = await import('node:fs'); mkdirSync(pasta, { recursive: true }); }
    return adaptar(await PGlite.create(pasta || 'memory://'));
  }
  const pg = (await import('pg')).default;
  pg.types.setTypeParser(1700, parseFloat); pg.types.setTypeParser(20, Number); pg.types.setTypeParser(1082, (v) => v);
  const pool = new pg.Pool({ connectionString: url, max: 10, options: '-c timezone=America/Belem' });
  return {
    q: async (s, p) => (await pool.query(s, p)).rows,
    exec: (s) => pool.query(s),
    async tx(f) { const c = await pool.connect(); try { await c.query('begin'); const r = await f({ q: async (s, p) => (await c.query(s, p)).rows }); await c.query('commit'); return r; } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); } },
    fechar: () => pool.end(),
  };
}
