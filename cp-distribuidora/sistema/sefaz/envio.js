// Conversa com a SEFAZ (SVRS): SOAP 1.2 com o certificado da empresa. Endereços conferidos em dfe-portal.svrs.rs.gov.br em 21/12/2026.
import https from 'node:https';
import { readFileSync } from 'node:fs';
import { rootCertificates } from 'node:tls';
import { bloco, ler } from './xml.js';

const SERVICO = {
  autorizar: ['NfeAutorizacao/NFeAutorizacao4', 'NFeAutorizacao4/nfeAutorizacaoLote', 'retEnviNFe'],
  recibo: ['NfeRetAutorizacao/NFeRetAutorizacao4', 'NFeRetAutorizacao4/nfeRetAutorizacaoLote', 'retConsReciNFe'],
  consultar: ['NfeConsulta/NfeConsulta4', 'NFeConsultaProtocolo4/nfeConsultaNF', 'retConsSitNFe'],
  status: ['NfeStatusServico/NfeStatusServico4', 'NFeStatusServico4/nfeStatusServicoNF', 'retConsStatServ'],
  evento: ['recepcaoevento/recepcaoevento4', 'NFeRecepcaoEvento4/nfeRecepcaoEvento', 'retEnvEvento'],
  inutilizar: ['nfeinutilizacao/nfeinutilizacao4', 'NFeInutilizacao4/nfeInutilizacaoNF', 'retInutNFe'],
};
const WSDL = 'http://www.portalfiscal.inf.br/nfe/wsdl/';
export const endereco = (servico, modelo, ambiente) => `https://${modelo === '65' ? 'nfce' : 'nfe'}${ambiente === '2' ? '-homologacao' : ''}.svrs.rs.gov.br/ws/${SERVICO[servico][0]}.asmx`;

/** Falha de rede. enviado=false: com certeza nada chegou na SEFAZ. enviado=true: pode ter chegado, precisa consultar. */
export class FalhaRede extends Error { constructor(msg, enviado) { super(msg); this.enviado = enviado; this.rede = true; } }

// O site da SEFAZ usa certificado da ICP-Brasil, que o Node não traz de fábrica
const CA = [...rootCertificates, readFileSync(new URL('./icp-brasil-v10.pem', import.meta.url), 'utf8')];

export function criarEnvio(cert, { url = endereco, ca = CA, espera = 30000 } = {}) {
  const agente = new https.Agent({ key: cert.chave, cert: cert.cert, ca, keepAlive: true, maxSockets: 4, minVersion: 'TLSv1.2' });
  return function enviar(servico, modelo, ambiente, xml) {
    const [, acao, ret] = SERVICO[servico]; const [ns] = acao.split('/');
    const corpo = Buffer.from(`<?xml version="1.0" encoding="utf-8"?><soap12:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap12="http://www.w3.org/2003/05/soap-envelope"><soap12:Body><nfeDadosMsg xmlns="${WSDL}${ns}">${xml}</nfeDadosMsg></soap12:Body></soap12:Envelope>`, 'utf8');
    return new Promise((ok, erro) => {
      let ligou = false; let fim = false; const acabar = (f, v) => { if (!fim) { fim = true; clearTimeout(relogio); f(v); } };
      const req = https.request(url(servico, modelo, ambiente), { method: 'POST', agent: agente, headers: { 'Content-Type': `application/soap+xml; charset=utf-8; action="${WSDL}${acao}"`, 'Content-Length': corpo.length } }, (res) => {
        const p = []; res.on('data', (b) => p.push(b)); res.on('error', (e) => acabar(erro, new FalhaRede(e.message, true)));
        res.on('end', () => {
          const t = Buffer.concat(p).toString('utf8'); const r = bloco(t, ret); if (r) return acabar(ok, r);
          const f = ler(t, 'Text') || ler(t, 'faultstring'); return acabar(erro, new FalhaRede(res.statusCode === 403 ? 'A SEFAZ não aceitou o certificado (403).' : `Resposta estranha da SEFAZ (${res.statusCode}). ${f}`.trim(), true));
        });
      });
      // conexão reaproveitada também conta como ligada
      req.on('socket', (s) => { if (!s.connecting && s.authorized !== undefined && req.reusedSocket) ligou = true; s.once('secureConnect', () => { ligou = true; }); });
      req.on('error', (e) => acabar(erro, new FalhaRede(e.code || e.message, ligou)));
      const relogio = setTimeout(() => { acabar(erro, new FalhaRede('A SEFAZ demorou demais para responder.', ligou)); req.destroy(); }, espera);
      req.end(corpo);
    });
  };
}
