// Abre o certificado A1 (.pfx) da empresa. O arquivo e a senha ficam só no servidor da loja.
import forge from 'node-forge';
import { readFileSync } from 'node:fs';

export function abrirCertificado(arquivo, senha) {
  let bin; try { bin = readFileSync(arquivo).toString('latin1'); } catch { throw new Error('Não achei o arquivo do certificado no servidor.'); }
  let p12; try { p12 = forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(bin), false, senha); } catch (e) { throw new Error(/password|MAC/i.test(e.message) ? 'A senha do certificado está errada.' : 'O arquivo do certificado não é um .pfx válido (A1).'); }
  const pegar = (t) => (p12.getBags({ bagType: t })[t] || []);
  const ch = pegar(forge.pki.oids.pkcs8ShroudedKeyBag)[0] || pegar(forge.pki.oids.keyBag)[0]; if (!ch || !ch.key) throw new Error('O certificado veio sem a chave. Exporte de novo com a chave privada (A1).');
  const certs = pegar(forge.pki.oids.certBag).map((b) => b.cert).filter(Boolean); const meu = certs.find((c) => c.publicKey.n && c.publicKey.n.equals(ch.key.n)); if (!meu) throw new Error('A chave não combina com o certificado.');
  const pem = (c) => forge.pki.certificateToPem(c); const nome = (meu.subject.getField('CN') || {}).value || '';
  return {
    chave: forge.pki.privateKeyToPem(ch.key), cert: [meu, ...certs.filter((c) => c !== meu)].map(pem).join(''), x509: pem(meu).replace(/-----[^-]+-----|\s/g, ''),
    nome: nome.replace(/:\d{11,14}$/, ''), cnpj: (/:(\d{14})$/.exec(nome) || [])[1] || '', validade: meu.validity.notAfter,
  };
}
