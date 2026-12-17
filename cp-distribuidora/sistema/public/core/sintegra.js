// Arquivo do Sintegra (Convênio ICMS 57/95): registros 10, 11, 50, 54, 75 e 90, todos com 126 posições.
// Empresa do Simples: ICMS próprio zerado, o valor vai em "outras". A contadora confere antes de transmitir.

const so = (v) => String(v ?? '').replace(/\D/g, '');
const N = (v, k) => so(v).slice(-k).padStart(k, '0');
const X = (v, k) => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 .,/\-&]/g, ' ').toUpperCase().slice(0, k).padEnd(k, ' ');
const V = (v, k, dec = 2) => String(Math.round(Math.abs(+v || 0) * 10 ** dec)).slice(-k).padStart(k, '0');
const D = (d) => so(d).slice(0, 8).padEnd(8, '0');
const ok = (s) => { if (s.length !== 126) throw new Error(`Registro ${s.slice(0, 2)} com ${s.length} posições.`); return s; };

// dados: { loja, de, ate, saidas: [nota com itens], entradas: [entrada com itens], produtos: [{ id, descricao, ncm, und }] }
export function sintegra({ loja, de, ate, saidas = [], entradas = [], produtos = [] }) {
  const R = []; const cnpj = N(loja.doc, 14); const ie = X(so(loja.ie) || 'ISENTO', 14);
  R.push(ok('10' + cnpj + ie + X(loja.razao, 35) + X(loja.cidade, 30) + X(loja.uf, 2) + N('', 10) + D(de) + D(ate) + '3' + '3' + '1'));
  R.push(ok('11' + X(loja.endereco, 34) + N(loja.numero, 5) + X(loja.complemento, 22) + X(loja.bairro, 15) + N(loja.cep, 8) + X(loja.contato || loja.razao, 28) + N(loja.telefone, 12)));
  const r50 = []; const r54 = []; const usados = new Set();
  const nota = (x, emit, itens, cancelada) => {
    const doc = so(x.doc); const pj = doc.length === 14; const cpfDoc = pj ? doc : doc.padStart(14, '0');
    const porCfop = {}; for (const i of itens) { const c = so(i.cfop || x.cfop).slice(0, 4) || '5102'; porCfop[c] = (porCfop[c] || 0) + (+i.total || +i.qtde * +i.valor || 0); }
    const tot = Object.values(porCfop).reduce((s, v) => s + v, 0) || 1;
    for (const [cfop, v] of Object.entries(porCfop)) {
      const total = (+x.total || 0) * (v / tot);
      r50.push(ok('50' + N(cpfDoc, 14) + X(pj ? so(x.ie) || 'ISENTO' : 'ISENTO', 14) + D(x.data) + X(x.uf || loja.uf, 2) + '55' + X(x.serie || '1', 3) + N(x.numero, 6) + N(cfop, 4) + emit + V(total, 13) + V(0, 13) + V(0, 13) + V(0, 13) + V(total, 13) + V(0, 4) + (cancelada ? 'S' : 'N')));
    }
    if (cancelada) return;
    itens.forEach((i, k) => {
      usados.add(String(i.produto_id || i.codigo));
      r54.push(ok('54' + N(cpfDoc, 14) + '55' + X(x.serie || '1', 3) + N(x.numero, 6) + N(i.cfop || x.cfop || '5102', 4) + X(String(i.cst || '102').slice(-3), 3) + N(k + 1, 3) + X(i.produto_id || i.codigo, 14) + V(i.qtde, 11, 3) + V(+i.total || +i.qtde * +i.valor, 12) + V(0, 12) + V(0, 12) + V(0, 12) + V(0, 12) + V(0, 4)));
    });
  };
  for (const x of saidas) nota({ ...x, data: x.emissao, total: x.total_nota }, 'P', x.itens || [], x.situacao === 'CANCELADO');
  for (const x of entradas) nota({ ...x, data: x.entrada || x.emissao, numero: x.docto, total: x.total_nota, cfop: x.cfop || '1403' }, 'T', (x.itens || []).map((i) => ({ ...i, cfop: x.cfop || '1403', cst: '060' })), false);
  R.push(...r50, ...r54);
  for (const p of produtos.filter((y) => usados.has(String(y.id)))) R.push(ok('75' + D(de) + D(ate) + X(p.id, 14) + X(so(p.ncm), 8) + X(p.descricao, 53) + X(p.und || 'UN', 6) + V(0, 5) + V(0, 4) + V(0, 5) + V(0, 13)));
  // Registro 90: totais por tipo
  const cont = {}; for (const l of R) { const t = l.slice(0, 2); if (!['10', '11'].includes(t)) cont[t] = (cont[t] || 0) + 1; }
  const pares = Object.entries(cont).map(([t, k]) => t + N(k, 8)); const total = R.length + 1; // + a própria linha 90
  pares.push('99' + N(total, 8));
  const l90 = []; for (let i = 0; i < pares.length; i += 9) l90.push(pares.slice(i, i + 9).join(''));
  if (l90.length > 1) { pares[pares.length - 1] = '99' + N(R.length + l90.length, 8); l90.length = 0; for (let i = 0; i < pares.length; i += 9) l90.push(pares.slice(i, i + 9).join('')); }
  for (const p of l90) R.push(ok(('90' + cnpj + ie + p).padEnd(125, ' ') + String(l90.length)));
  return R.join('\r\n') + '\r\n';
}
