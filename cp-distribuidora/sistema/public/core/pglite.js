// Adaptador do PGlite (o Postgres que roda dentro do navegador ou do Node)
const parsers = { 1700: (v) => (v === null ? null : parseFloat(v)), 20: (v) => (v === null ? null : Number(v)), 1082: (v) => v, 1184: (v) => v };
export async function adaptar(pg) {
  await pg.exec("set timezone='America/Belem'");
  return {
    q: async (s, p) => (await pg.query(s, p, { parsers })).rows,
    exec: (s) => pg.exec(s),
    tx: (f) => pg.transaction(async (t) => f({ q: async (s, p) => (await t.query(s, p, { parsers })).rows })),
    fechar: () => pg.close(),
  };
}
