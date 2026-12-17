// Lê planilhas .xlsx (Excel) sem biblioteca de fora. Roda no navegador e no Node 20+.
// Devolve a primeira aba como lista de linhas: [[célula, célula...], ...]

const u16 = (b, i) => b[i] | (b[i + 1] << 8);
const u32 = (b, i) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;

async function inflar(bytes) {
  const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

// Abre o zip e devolve { 'xl/worksheets/sheet1.xml': texto, ... }
export async function abrirZip(dados) {
  const b = dados instanceof Uint8Array ? dados : new Uint8Array(dados);
  let fim = -1; for (let i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) if (u32(b, i) === 0x06054b50) { fim = i; break; }
  if (fim < 0) throw new Error('Não é uma planilha .xlsx válida.');
  const qtd = u16(b, fim + 10); let p = u32(b, fim + 16); const arq = {}; const dec = new TextDecoder();
  for (let k = 0; k < qtd; k++) {
    if (u32(b, p) !== 0x02014b50) throw new Error('Planilha corrompida.');
    const metodo = u16(b, p + 10); const tam = u32(b, p + 20); const ln = u16(b, p + 28); const le = u16(b, p + 30); const lc = u16(b, p + 32); const off = u32(b, p + 42);
    const nome = dec.decode(b.subarray(p + 46, p + 46 + ln)); p += 46 + ln + le + lc;
    if (!/\.(xml|rels)$/.test(nome)) continue;
    const ini = off + 30 + u16(b, off + 26) + u16(b, off + 28); const cru = b.subarray(ini, ini + tam);
    arq[nome] = dec.decode(metodo === 8 ? await inflar(cru) : cru);
  }
  return arq;
}

const ent = (s) => s.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-f]+);/gi, (_, x) => ({ lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }[x.toLowerCase()] ?? String.fromCodePoint(x[1] === 'x' || x[1] === 'X' ? parseInt(x.slice(2), 16) : +x.slice(1))));
const textoDe = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => ent(m[1])).join('');
const colNum = (ref) => { let n = 0; for (const c of ref.replace(/\d/g, '')) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };

// Número de série do Excel (dias desde 1900) → 'AAAA-MM-DD'
export const dataExcel = (v) => { const d = new Date(Math.round((+v - 25569) * 864e5)); return d.toISOString().slice(0, 10); };

export async function lerXlsx(dados) {
  const z = await abrirZip(dados);
  const comp = (z['xl/sharedStrings.xml'] || '').match(/<si>[\s\S]*?<\/si>/g) || [];
  const textos = comp.map(textoDe);
  // estilos de data: numFmtId 14-22 e formatos com d/m/y
  const est = z['xl/styles.xml'] || ''; const fmts = {}; for (const m of est.matchAll(/<numFmt [^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g)) fmts[m[1]] = m[2];
  const xfs = ((/<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/.exec(est) || [])[1] || '').match(/<xf [^>]*\/?>/g) || [];
  const ehData = xfs.map((x) => { const id = +((/numFmtId="(\d+)"/.exec(x) || [])[1] || 0); return (id >= 14 && id <= 22) || (fmts[id] && /[dy]/i.test(fmts[id].replace(/"[^"]*"/g, ''))); });
  const nomeAba = Object.keys(z).filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => parseInt(a.slice(19)) - parseInt(b.slice(19)))[0];
  if (!nomeAba) throw new Error('A planilha não tem nenhuma aba.');
  const linhas = [];
  for (const lin of z[nomeAba].matchAll(/<row[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const l = [];
    for (const c of (lin[1] || '').matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const at = c[1]; const ref = (/r="([A-Z]+)\d+"/.exec(at) || [])[1]; const tipo = (/t="(\w+)"/.exec(at) || [])[1]; const s = +((/s="(\d+)"/.exec(at) || [])[1] || 0);
      const corpo = c[2] || ''; const v = (/<v>([\s\S]*?)<\/v>/.exec(corpo) || [])[1];
      let x = '';
      if (tipo === 's') x = textos[+v] ?? ''; else if (tipo === 'inlineStr') x = textoDe(corpo); else if (tipo === 'str' || tipo === 'e') x = ent(v || ''); else if (tipo === 'b') x = v === '1';
      else if (v !== undefined) x = ehData[s] && +v > 1000 && +v < 80000 ? dataExcel(v) : +v;
      l[ref ? colNum(ref) : l.length] = x;
    }
    linhas.push(Array.from(l, (x) => (x === undefined ? '' : x)));
  }
  return linhas.filter((l) => l.some((x) => x !== '' && x !== null));
}
