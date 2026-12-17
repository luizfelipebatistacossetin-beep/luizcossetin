// Monta um arquivo .zip sem compressão (o Windows abre normal). Roda no navegador e no Node.
// arquivos: [{ nome: 'pasta/arquivo.csv', dados: 'texto' ou Uint8Array }]

const TAB = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
export function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TAB[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

const dosData = (d) => {
  const t = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff;
  const x = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;
  return [t, x];
};

export function criarZip(arquivos, quando = new Date()) {
  const enc = new TextEncoder(); const partes = []; const central = []; let pos = 0;
  const [hora, data] = dosData(quando);
  for (const a of arquivos) {
    const nome = enc.encode(a.nome); const dados = typeof a.dados === 'string' ? enc.encode(a.dados) : a.dados; const crc = crc32(dados);
    const loc = new DataView(new ArrayBuffer(30));
    loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true); loc.setUint16(8, 0, true);
    loc.setUint16(10, hora, true); loc.setUint16(12, data, true); loc.setUint32(14, crc, true); loc.setUint32(18, dados.length, true); loc.setUint32(22, dados.length, true);
    loc.setUint16(26, nome.length, true); loc.setUint16(28, 0, true);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true); cen.setUint16(10, 0, true);
    cen.setUint16(12, hora, true); cen.setUint16(14, data, true); cen.setUint32(16, crc, true); cen.setUint32(20, dados.length, true); cen.setUint32(24, dados.length, true);
    cen.setUint16(28, nome.length, true); cen.setUint32(42, pos, true);
    partes.push(new Uint8Array(loc.buffer), nome, dados); central.push(new Uint8Array(cen.buffer), nome);
    pos += 30 + nome.length + dados.length;
  }
  const tamCentral = central.reduce((s, b) => s + b.length, 0);
  const fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, arquivos.length, true); fim.setUint16(10, arquivos.length, true); fim.setUint32(12, tamCentral, true); fim.setUint32(16, pos, true);
  const tudo = [...partes, ...central, new Uint8Array(fim.buffer)]; const out = new Uint8Array(tudo.reduce((s, b) => s + b.length, 0)); let k = 0;
  for (const b of tudo) { out.set(b, k); k += b.length; }
  return out;
}

// Tabela → CSV que o Excel abre direto (ponto e vírgula, vírgula decimal, BOM)
export function csv(cols, linhas) {
  const cel = (v, t) => { if (v === null || v === undefined) return ''; if (typeof v === 'number' && ['dinheiro', 'num'].includes(t)) v = v.toFixed(2).replace('.', ','); else if (t === 'data' && /^\d{4}-\d\d-\d\d/.test(v)) v = v.slice(8, 10) + '/' + v.slice(5, 7) + '/' + v.slice(0, 4); const s = String(v); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '﻿' + [cols.map((c) => cel(c.l)).join(';'), ...linhas.map((l) => cols.map((c) => cel(l[c.n], c.t)).join(';'))].join('\r\n') + '\r\n';
}
