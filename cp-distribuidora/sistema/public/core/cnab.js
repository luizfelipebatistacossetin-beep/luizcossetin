// Boleto Bradesco, CNAB 400: arquivo de remessa (registrar os boletos no banco) e leitura do retorno (quem pagou).
// Feito pelo layout público do Bradesco. Antes de usar de verdade, mandar um arquivo de teste para o gerente
// validar (o banco exige homologação da remessa). Agência, conta e código da empresa ficam nas Configurações.

const so = (v) => String(v ?? '').replace(/\D/g, '');
const num = (v, k) => so(v).slice(-k).padStart(k, '0');
const alfa = (v, k) => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 .,/\-&]/g, ' ').toUpperCase().slice(0, k).padEnd(k, ' ');
const valor = (v, k = 13) => String(Math.round((+v || 0) * 100)).padStart(k, '0');
const ddmmaa = (d) => (d ? `${d.slice(8, 10)}${d.slice(5, 7)}${d.slice(2, 4)}` : '000000');

// Dígito do nosso número: módulo 11, base 7, sobre carteira (2) + nosso número (11). Resto 1 = 'P'.
export function dvNossoNumero(carteira, nosso) {
  const s = num(carteira, 2) + num(nosso, 11); let soma = 0; let p = 2;
  for (let i = s.length - 1; i >= 0; i--) { soma += +s[i] * p; p = p === 7 ? 2 : p + 1; }
  const r = soma % 11; return r === 0 ? '0' : r === 1 ? 'P' : String(11 - r);
}

const linha = (s, seq) => { if (s.length !== 394) throw new Error(`Linha do CNAB com ${s.length} posições.`); return s + num(seq, 6); };

// cfg: { codigo_empresa, nome, agencia, conta, conta_dv, carteira, multa, juros, protesto_dias, remessa }
// titulos: [{ docto, nosso_numero, emissao, vencimento, valor, doc, nome, endereco, cep, controle }]
export function remessaBradesco(cfg, titulos, hoje) {
  const cart = num(String(cfg.carteira || '09').split(' ')[0], 3); const ls = [];
  if (!so(cfg.codigo_empresa) || !so(cfg.agencia) || !so(cfg.conta)) throw new Error('Preencha código da empresa, agência e conta do Bradesco nas Configurações.');
  ls.push(linha('01REMESSA01' + alfa('COBRANCA', 15) + num(cfg.codigo_empresa, 20) + alfa(cfg.nome, 30) + '237' + alfa('BRADESCO', 15) + ddmmaa(hoje) + ' '.repeat(8) + 'MX' + num(cfg.remessa, 7) + ' '.repeat(277), 1));
  for (const t of titulos) {
    const doc = so(t.doc); const multa = +cfg.multa > 0;
    const s = '1' + '0'.repeat(19)
      + '0' + cart + num(cfg.agencia, 5) + num(cfg.conta, 7) + num(cfg.conta_dv, 1)
      + alfa(t.controle || t.docto, 25) + '000' + (multa ? '2' : '0') + valor(multa ? cfg.multa : 0, 4)
      + num(t.nosso_numero, 11) + dvNossoNumero(cart.slice(1), t.nosso_numero)
      + '0'.repeat(10) + '2' + 'N' + ' '.repeat(10) + ' ' + '2' + '  '
      + '01' + alfa(t.docto, 10) + ddmmaa(t.vencimento) + valor(t.valor) + '000' + '00000' + '01' + 'N' + ddmmaa(t.emissao)
      + (+cfg.protesto_dias > 0 ? '06' + num(cfg.protesto_dias, 2) : '0000')
      + valor((+t.valor * (+cfg.juros || 0)) / 100 / 30) + '000000' + valor(0) + valor(0) + valor(0)
      + (doc.length > 11 ? '02' : '01') + num(doc, 14) + alfa(t.nome, 40) + alfa(t.endereco, 40) + ' '.repeat(12)
      + num(so(t.cep).slice(0, 5), 5) + num(so(t.cep).slice(5, 8), 3) + ' '.repeat(60);
    ls.push(linha(s, ls.length + 1));
  }
  ls.push(linha('9' + ' '.repeat(393), ls.length + 1));
  return ls.join('\r\n') + '\r\n';
}

const OCORRENCIA = { '02': 'ENTRADA CONFIRMADA', '03': 'ENTRADA REJEITADA', '06': 'PAGO', '09': 'BAIXADO', 10: 'BAIXADO PELO BANCO', 15: 'PAGO EM CARTORIO', 17: 'PAGO APOS BAIXA', 23: 'ENVIADO A CARTORIO', 28: 'TARIFA' };
const data6 = (s) => (/^\d{6}$/.test(s) && s !== '000000' ? `20${s.slice(4, 6)}-${s.slice(2, 4)}-${s.slice(0, 2)}` : null);

// Arquivo de retorno do banco → lista de ocorrências por título
export function lerRetorno(texto) {
  const ls = String(texto).split(/\r?\n/).filter((l) => l.length >= 400);
  if (!ls.length || ls[0][0] !== '0' || ls[0].slice(1, 2) !== '2' || ls[0].slice(76, 79) !== '237') throw new Error('Não é um arquivo de retorno CNAB 400 do Bradesco.');
  return ls.filter((l) => l[0] === '1').map((l) => {
    const oc = l.slice(108, 110);
    return { nosso_numero: l.slice(70, 81).replace(/^0+/, ''), ocorrencia: oc, descricao: OCORRENCIA[oc] || `OCORRENCIA ${oc}`, data: data6(l.slice(110, 116)), docto: l.slice(116, 126).trim(), vencimento: data6(l.slice(146, 152)), valor: +l.slice(152, 165) / 100, pago: +l.slice(253, 266) / 100, juros: +l.slice(266, 279) / 100, credito: data6(l.slice(295, 301)), pagou: ['06', '15', '17'].includes(oc) };
  });
}
