// Pix copia e cola (BR Code estático, padrão do Banco Central). O QR Code é este mesmo texto.
// A chave, o nome e a cidade vêm das Configurações (não ficam no código).

const campo = (id, v) => `${id}${String(v.length).padStart(2, '0')}${v}`;
const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 .\-@/]/g, '').toUpperCase().trim();

export function crc16(s) {
  let c = 0xffff;
  for (const b of new TextEncoder().encode(s)) { c ^= b << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; }
  return c.toString(16).toUpperCase().padStart(4, '0');
}

export function pixCopiaECola({ chave, nome, cidade, valor, txid = '***', descricao = '' }) {
  const k = String(chave || '').trim(); if (!k) throw new Error('Falta a chave Pix nas Configurações.');
  const conta = campo('00', 'br.gov.bcb.pix') + campo('01', k) + (descricao ? campo('02', semAcento(descricao).slice(0, 40)) : '');
  const id = String(txid || '***').replace(/[^A-Za-z0-9*]/g, '').slice(0, 25) || '***';
  let s = campo('00', '01') + campo('26', conta) + campo('52', '0000') + campo('53', '986');
  if (+valor > 0) s += campo('54', (+valor).toFixed(2));
  s += campo('58', 'BR') + campo('59', semAcento(nome).slice(0, 25) || 'CP DISTRIBUIDORA') + campo('60', semAcento(cidade).slice(0, 15) || 'XINGUARA') + campo('62', campo('05', id)) + '6304';
  return s + crc16(s);
}
