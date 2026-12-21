// Nomes das colunas das planilhas exportadas do Noturno (C:\CopiaNoturno) → campos do sistema novo.
// O importador usa isto para ligar as colunas sozinho; o que não reconhecer, a pessoa escolhe na tela.

const nor = (x) => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

const COMUM = {
  razao: 'razao', razaosocial: 'razao', nome: 'razao', apelido: 'fantasia', fantasia: 'fantasia', nomefantasia: 'fantasia',
  cnpjcpf: 'doc', cpfcnpj: 'doc', cnpj: 'doc', cpf: 'doc', documento: 'doc', ie: 'ie', ierg: 'ie', rgie: 'ie', inscricaoestadual: 'ie', inscestadual: 'ie', im: 'im',
  endereco: 'endereco', logradouro: 'endereco', numero: 'numero', complemento: 'complemento', bairro: 'bairro', cidade: 'cidade', municipio: 'cidade', uf: 'uf', estado: 'uf', cep: 'cep',
  celular: 'celular', fonecelular: 'celular', whatsapp: 'celular', fone: 'telefone', telefone: 'telefone', fone1: 'telefone', email: 'email', contato: 'contato', obs: 'obs', observacao: 'obs',
};

export const COLUNAS_NOTURNO = {
  cliente: { ...COMUM, idcliente: 'id', codigo: 'id', limite: 'limite', limitecredito: 'limite', vlrlimite: 'limite', nascimento: 'nascimento', datanascimento: 'nascimento', diapagto: 'dia_pagto' },
  fornecedor: { ...COMUM, idfornecedor: 'id', codigo: 'id', prazo: 'prazo' },
  produto: {
    idproduto: 'id', codigo: 'id', descricao: 'descricao', produto: 'descricao', reforiginal: 'ref_original', referencia: 'ref_original', refparalela: 'ref_paralela',
    codbarra: 'barras', codbarras: 'barras', codigobarras: 'barras', ean: 'barras', gtin: 'barras', marca: 'marca_id', grupo: 'grupo_id', subgrupo: 'subgrupo_id',
    estoque: 'estoque', qtde: 'estoque', saldo: 'estoque', custobase: 'custo_base', custo: 'custo_base', customedio: 'custo_base', precovenda: 'preco', preco: 'preco', vlrvenda: 'preco', precorevenda: 'preco_revenda',
    locacao: 'locacao', unidade: 'und', und: 'und', ncm: 'ncm', cest: 'cest', minimo: 'minimo', estoqueminimo: 'minimo', maximo: 'maximo', peso: 'peso', aplicacao: 'aplicacao', fabricante: 'fabricante',
  },
  receber: { docto: 'docto', documento: 'docto', ndocto: 'docto', razao: 'cliente_id', cliente: 'cliente_id', idcliente: 'cliente_id', cnpjcpf: 'cliente_id', emissao: 'emissao', vencimento: 'vencimento', valor: 'valor', vlroriginal: 'valor', valororiginal: 'valor', haver: 'haver', vendedor: 'vendedor_id', custoprotesto: 'custo_protesto', nota: 'nota', notafiscal: 'nota', nossonumero: 'nosso_numero', tipodocto: 'tipo_doc', obs: 'obs' },
  pagar: { docto: 'docto', documento: 'docto', ndocto: 'docto', razao: 'fornecedor_id', fornecedor: 'fornecedor_id', idfornecedor: 'fornecedor_id', cnpjcpf: 'fornecedor_id', emissao: 'emissao', vencimento: 'vencimento', valor: 'valor', vlroriginal: 'valor', valororiginal: 'valor', haver: 'haver', nota: 'nota', notafiscal: 'nota', tipodocto: 'tipo_doc', obs: 'obs' },
};

// Colunas que o Noturno tem e que NÃO devem vir: a contadora vai revisar a tributação produto por produto
export const IGNORAR_NOTURNO = { produto: ['cst', 'csosn', 'cfop', 'icms', 'aliquota', 'aliqicms', 'cstpis', 'cstcofins', 'pis', 'cofins'] };

// Qual tela pelo nome do arquivo exportado
export function entidadeDoArquivo(nome) {
  const s = nor(nome);
  if (s.includes('cliente')) return 'cliente'; if (s.includes('fornecedor')) return 'fornecedor'; if (s.includes('receber')) return 'receber'; if (s.includes('pagar')) return 'pagar';
  if (s.includes('produto') || s.includes('inventario') || s.includes('estoque')) return 'produto'; return null;
}

export function ligarColunas(ent, titulos, campos) {
  const ap = COLUNAS_NOTURNO[ent] || {}; const ign = IGNORAR_NOTURNO[ent] || [];
  return titulos.map((t) => { const x = nor(t); if (ign.includes(x)) return ''; const c = campos.find((k) => nor(k.l) === x || k.n === x) || campos.find((k) => k.n === ap[x]); return c ? c.n : ''; });
}

// Célula da planilha → texto limpo (o Noturno exporta quebras como _x000D_)
export const limparCelula = (v) => (typeof v === 'string' ? v.replace(/_x000D_/g, ' ').replace(/\s+/g, ' ').trim() : v);

// As planilhas do Noturno começam com nome, endereço e telefone da loja: acha a linha que tem os títulos e corta o que vem antes.
// "acha" diz quantas colunas daquela linha o sistema reconhece.
export function cortarCabecalho(linhas, acha) {
  let k = 0; let mais = 0; for (const [i, l] of linhas.slice(0, 15).entries()) { const x = acha(l.map((c) => String(c ?? ''))); if (x > mais) { mais = x; k = i; } }
  // nenhum título conhecido: a primeira linha com três ou mais colunas preenchidas
  if (!mais) k = Math.max(0, linhas.slice(0, 15).findIndex((l) => l.filter((c) => String(c ?? '').trim()).length >= 3));
  return linhas.slice(k);
}
