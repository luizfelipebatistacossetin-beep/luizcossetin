// Mapa de todas as telas do sistema. O banco, a API e as telas nascem daqui.
// Campo: 'nome|Rótulo|tipo|largura(1-12)|opções'   tipos: texto,num,dinheiro,inteiro,data,hora,bool,area,foto,sel:A,B,ref:entidade
// opções (separadas por ;): req = obrigatório, ro = só leitura, def=valor, custo = só quem pode ver custo, min = não deixa maiúsculo

const campo = (s) => {
  const [n, l, t = 'texto', w = '3', o = ''] = s.split('|');
  const f = { n, l, t, w: +w || 3 };
  if (t.startsWith('sel:')) { f.t = 'sel'; f.ops = t.slice(4).split(','); }
  if (t.startsWith('ref:')) { f.t = 'ref'; f.ref = t.slice(4); }
  for (const p of o.split(';').filter(Boolean)) { const [k, v] = p.split('='); f[k] = v === undefined ? true : v; }
  return f;
};
const ab = (t, ...c) => ({ t, campos: c.map(campo) });
const sub = (id, t, tabela, campos, o = {}) => ({ id, t, tabela, campos: campos.map(campo), ...o });
const sit = (def, ...ops) => ({ def, ops });
const ac = (id, l, quando, o = {}) => ({ id, l, quando: quando && quando.split(','), ...o });

const ENDERECO = ['cep|CEP|texto|2', 'endereco|Endereço|texto|5', 'numero|Nº|texto|1', 'complemento|Complemento|texto|4', 'bairro|Bairro|texto|4', 'cidade|Cidade|texto|4', 'uf|UF|texto|1|def=PA'];
const ITEM = ['produto_id|Código|ref:produto|2|req', 'descricao|Descrição|texto|5', 'qtde|QTDE|num|1|req;def=1', 'und|UND|texto|1|def=UN', 'valor|Valor|dinheiro|2|req', 'total|Total|dinheiro|2|ro'];
const TITULO = (pessoa, ref) => [
  ab('Dados Principais', `${pessoa}_id|${ref}|ref:${pessoa}|6`, 'emissao|Emissão|data|2|req;def=hoje', 'vencimento|Vencimento|data|2|req;def=hoje', 'docto|Nº Docto|texto|2|req',
    'nota|Nota Fiscal|texto|2', 'nosso_numero|Nosso Número|texto|2', 'tipo_doc|Tipo Docto|sel:DUPLICATA,BOLETO,CARTAO,CHEQUE,PIX,DINHEIRO,OUTROS|2|def=DUPLICATA',
    'valor|Vlr Original|dinheiro|2|req', 'forma_id|Forma|ref:forma|4', 'conta_id|Conta Movimento|ref:conta|4', 'patrimonio_id|Conta Patrimônio|ref:patrimonio|4', 'centro_id|Centro de Custo|ref:centro|4',
    'protestado|Protestado?|bool|2', 'custo_protesto|Custo Protesto|dinheiro|2', pessoa === 'cliente' ? 'vendedor_id|Vendedor|ref:funcionario|4' : 'pix|PIX copia e cola|texto|4|min',
    'obs|Observação|area|12'),
  ab('Dados da Baixa', 'haver|Haver (já pago)|dinheiro|2|ro', 'baixado_em|Data da baixa|data|2|ro', 'valor_pago|Valor pago|dinheiro|2|ro', 'juros_pago|Juros recebidos|dinheiro|2|ro', 'desconto_pago|Desconto dado|dinheiro|2|ro'),
];
const DESCR = (t, extra = []) => ({ t, rotulo: 'descricao', busca: ['descricao'], lista: ['id', 'descricao', ...extra.map((x) => x.split('|')[0])], abas: [ab('Dados', 'descricao|Descrição|texto|8|req', ...extra)] });
const NOTA = (t, modelo) => ({
  t, tabela: 'nota', fixo: { modelo }, rotulo: 'numero', mov: true, loja: true, filtroData: 'emissao', ordem: 'id desc', busca: ['nome', 'chave'],
  lista: ['numero', 'emissao', 'nome', 'total_produto', 'total_nota', 'venda_id', 'situacao'], soma: 'total_nota',
  situacao: sit('EM ABERTO', 'EM ABERTO', 'PROCESSANDO', 'CONTINGENCIA', 'ENVIADO', 'CANCELADO', 'INUTILIZADO', 'DENEGADO'),
  abas: [
    ab('Dados', 'numero|Número|inteiro|2|ro', 'serie|Série|inteiro|1|ro', 'emissao|Emissão|data|2|def=hoje', 'cfop|CFOP|texto|2|def=5102', 'forma_id|Forma Pagto|ref:forma|3', 'desconto|Desconto|dinheiro|2',
      'chave|Chave de Acesso|texto|6|ro', 'protocolo|Protocolo|texto|3|ro', 'venda_id|Pedido|inteiro|2|ro', 'retorno|Resposta da SEFAZ|texto|12|ro', 'obs|Observação / Complemento|area|12'),
    ab('Destinatário', 'cliente_id|Cliente|ref:cliente|6', 'nome|Nome na nota|texto|6', 'doc|CNPJ/CPF|texto|3', 'ie|Insc. Estadual|texto|3', ...ENDERECO.map((x) => x.replace('numero|', 'numero_end|').replace('|def=PA', ''))),
    ab('Totais', 'total_produto|Total produtos|dinheiro|2|ro', 'base_st|Base ST|dinheiro|2', 'valor_st|Valor ST|dinheiro|2', 'frete|Frete|dinheiro|2', 'seguro|Seguro|dinheiro|2', 'outros|Outros|dinheiro|2', 'total_nota|Total da nota|dinheiro|2|ro'),
    ab('Transporte', 'tipo_frete|Tipo Frete|sel:SEM FRETE,EMITENTE,DESTINATARIO,TERCEIROS|3|def=SEM FRETE', 'transportadora|Transportadora|texto|5', 'placa|Placa|texto|2', 'volumes|QTDE Volume|num|2', 'peso|Peso KG|num|2'),
    ab('Configurações', 'csosn|CSOSN|texto|2|def=102', 'finalidade|Finalidade|sel:1 - NORMAL,2 - COMPLEMENTAR,3 - AJUSTE,4 - DEVOLUCAO|3|def=1 - NORMAL', 'emissao_tipo|Emissão|sel:NORMAL,CONTINGENCIA|3|def=NORMAL', 'natureza|Natureza da operação (em branco = automática)|texto|6', 'chave_ref|Chave da nota de origem (só na devolução)|texto|6', 'cce|Carta de correção enviada (CC-e)|area|12|ro'),
  ],
  sub: [sub('itens', 'Produto', 'nota_item', ['produto_id|Código|ref:produto|2|req', 'descricao|Descrição|texto|4', 'cst|CST|texto|1|def=102', 'ncm|NCM|texto|1', 'cfop|CFOP|texto|1|def=5102', 'qtde|QTDE|num|1|req;def=1', 'und|UND|texto|1|def=UN', 'valor|Valor|dinheiro|1|req', 'total|Total|dinheiro|1|ro'], { produto: true, ocultos: ['item_ref|I|inteiro'].map(campo) })],
  ocultos: ['ambiente|A', 'cnf|C', 'dh_emi|D', 'cont_dh|D', 'cont_motivo|M', 'qrcode|Q', 'tributos|T', 'autorizado_em|A', 'pagos|P', 'cce_seq|S|inteiro'].map(campo),
  acoes: [ac('enviar', 'Enviar', 'EM ABERTO', { primario: true }), ac('consultar', 'Consultar', 'PROCESSANDO,CONTINGENCIA,ENVIADO'), ...(modelo === '55' ? [ac('corrigir', 'Carta de correção', 'ENVIADO', { form: ['texto|O que está errado e como é o certo (não vale para valor, quantidade nem cliente)|area|12|req'] })] : []),
    ac('estornar', 'Estornar', 'ENVIADO', { confirma: 'Passou do prazo de cancelar? O sistema cria uma NF-e de estorno para você conferir e enviar.' }), ac('cancelar', 'Cancelar', 'EM ABERTO,ENVIADO', { perigo: true, form: ['motivo|Motivo do cancelamento|texto|12|req'] }), ac('inutilizar', 'Inutilizar', 'EM ABERTO', { perigo: true, confirma: 'Inutilizar este número de nota?' })],
  grafico: { valor: 'total_nota', data: 'emissao', por: ['situacao'] },
});

export const ENT = {
  // ---------------------------------------------------------------- VENDAS
  cliente: {
    t: 'Cadastro de Cliente', rotulo: 'razao', busca: ['razao', 'fantasia', 'doc', 'celular', 'telefone'], ordem: 'razao',
    lista: ['id', 'razao', 'fantasia', 'doc', 'celular', 'cidade', 'situacao'], situacao: sit('ATIVO', 'ATIVO', 'BLOQUEADO', 'INATIVO'), livre: true,
    abas: [
      ab('Dados Principais', 'razao|Razão Social (Nome)|texto|6|req', 'fantasia|Nome Fantasia (Apelido)|texto|6', 'tipo|Tipo|sel:FISICA,JURIDICA|2|def=FISICA', 'doc|CNPJ/CPF|texto|3', 'ie|Insc. Estadual (RG)|texto|3', 'im|Insc. Municipal|texto|2', 'crt|CRT|sel:,1 - SIMPLES,2 - SIMPLES EXCESSO,3 - NORMAL|2',
        ...ENDERECO, 'celular|Celular (WhatsApp)|texto|3', 'telefone|Telefone fixo|texto|2', 'contato|Nome do contato|texto|3', 'email|E-mail|texto|4|min',
        'limite|Limite (crédito)|dinheiro|2', 'atraso|Atraso (dias tolerados)|inteiro|2', 'dia_pagto|Dia Pagto|inteiro|2', 'forma_id|Forma Pagto|ref:forma|3', 'segmento_id|Seguimento|ref:segmento|3',
        'revenda|Preço de revenda?|bool|2', 'price_list_id|Price List|ref:price_list|4', 'obs|Observação|area|12'),
      ab('Dados Adicionais', 'nascimento|Nascimento|data|2', 'naturalidade|Naturalidade|texto|4', 'mae|Nome da mãe|texto|6', 'pai|Nome do pai|texto|6', 'suframa|Suframa|texto|3', 'tributar|Tributar|bool|2|def=true', 'retencao|Retenção|bool|2'),
    ],
    sub: [sub('socios', 'Sócios', 'cliente_socio', ['nome|Nome|texto|6|req', 'cpf|CPF|texto|3', 'telefone|Telefone|texto|3']), sub('avalistas', 'Avalista', 'cliente_avalista', ['nome|Nome|texto|5|req', 'cpf|CPF|texto|3', 'telefone|Telefone|texto|2', 'endereco|Endereço|texto|4'])],
    extras: [['historico', 'Histórico']],
    grafico: { valor: null, data: 'criado_em', por: ['cidade', 'segmento_id', 'tipo'] },
  },
  orcamento: {
    t: 'Orçamento de Produto', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['nome'], lista: ['id', 'data', 'nome', 'vendedor_id', 'forma_id', 'total_liquido', 'situacao'], soma: 'total_liquido',
    situacao: sit('EM ABERTO', 'EM ABERTO', 'FATURADO', 'CANCELADO'),
    abas: [
      ab('Dados Principais', 'data|Data|data|2|req;def=hoje', 'cliente_id|Cliente|ref:cliente|5|vazio=CONSUMIDOR', 'nome|Nome no orçamento|texto|5', 'telefone|Telefone|texto|2', 'vendedor_id|Vendedor|ref:funcionario|3|req;def=eu', 'forma_id|Forma Pagamento|ref:forma|3', 'validade|Válido até|data|2', 'desconto_pct|Desconto %|num|2', 'desconto|Desconto em R$|dinheiro|2|ro', 'encargos|Encargos|dinheiro|2', 'obs|Observação|area|12'),
      ab('Dados Adicionais', 'laudo|Laudo Técnico|area|12', 'objetos|Objetos / Acessórios|area|12', 'ordem_compra|Ordem Compra|texto|3'),
    ],
    sub: [sub('itens', 'Produto', 'orcamento_item', ITEM, { produto: true, kit: true })],
    acoes: [ac('faturar', 'Faturar', 'EM ABERTO', { primario: true, confirma: 'Transformar este orçamento em venda?' }), ac('cancelar', 'Cancelar', 'EM ABERTO', { perigo: true, tecla: 'Delete', confirma: 'Cancelar este orçamento?' })],
    grafico: { valor: 'total_liquido', data: 'data', por: ['vendedor_id', 'forma_id', 'situacao'] },
  },
  venda: {
    t: 'Venda no Balcão', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['nome', 'fantasia'], lista: ['id', 'data', 'nome', 'vendedor_id', 'forma_id', 'total_liquido', 'nota_num', 'situacao'], soma: 'total_liquido',
    situacao: sit('EM ABERTO', 'EM ABERTO', 'BAIXADO', 'CANCELADO'),
    abas: [
      ab('Dados Principais', 'data|Data|data|2|req;def=hoje', 'cliente_id|Razão Social (Nome)|ref:cliente|5|vazio=CONSUMIDOR', 'nome|Nome no pedido|texto|5', 'vendedor_id|Vendedor|ref:funcionario|3|req;def=eu', 'forma_id|Forma Pagamento|ref:forma|3|req', 'desconto_pct|Desconto %|num|2', 'desconto|Desconto em R$|dinheiro|2|ro', 'encargos|Encargos|dinheiro|2', 'fechado_em|Data Fechamento|texto|2|ro', 'obs|Observação / Complemento|area|12'),
      ab('Dados Adicionais', 'tipo_frete|Tipo Frete|sel:SEM FRETE,EMITENTE,DESTINATARIO|3|def=SEM FRETE', 'frete|Frete|dinheiro|2', 'outros|Outros|dinheiro|2', 'seguro|Seguro|dinheiro|2', 'transportadora|Transportadora|texto|3', 'volume|Volume KG|num|2', 'volumes|QTDE Volume|num|2', 'peso|Peso KG|num|2', 'ordem_compra|Ordem Compra|texto|3', 'placa|Placa|texto|2', 'nsu|NSU / bandeira (Stone)|texto|3', 'nota_num|Nota Fiscal|texto|2|ro'),
    ],
    ocultos: ['fantasia|F', 'total_bruto|Total Bruto|dinheiro', 'total_liquido|Total Líquido|dinheiro', 'custo_total|C|dinheiro', 'hora|Hora|hora', 'operador|Operador', 'orcamento_id|O|inteiro', 'origem|Origem', 'pagamentos|P'].map(campo),
    sub: [sub('itens', 'Produto', 'venda_item', [...ITEM], { produto: true, kit: true, ocultos: ['custo|Custo|dinheiro', 'devolvido|Dev|num'].map(campo) })],
    acoes: [ac('baixar', 'Baixar', 'EM ABERTO', { primario: true, especial: 'pagamento' }), ac('separar', 'Separar', 'EM ABERTO'), ac('reabrir', 'Reabrir', 'BAIXADO', { confirma: 'Reabrir a venda? O estoque volta e o financeiro é estornado.' }), ac('entrega', 'Entrega', 'EM ABERTO,BAIXADO', { confirma: 'Programar a entrega desta venda?' }),
      ac('nfce', 'NFC-e', 'BAIXADO', { confirma: 'Gerar a NFC-e desta venda?' }), ac('nfe', 'NF-e', 'BAIXADO', { confirma: 'Gerar a NF-e desta venda?' }), ac('cancelar', 'Cancelar', 'EM ABERTO,BAIXADO', { perigo: true, tecla: 'Delete', form: ['motivo|Motivo do cancelamento|texto|12|req'] }),
      ac('pedir_lib', 'Pedir liberação', 'EM ABERTO', { form: ['pct|Desconto que quer dar %|num|4|req', 'motivo|Motivo|texto|8'] }), ac('codigo_lib', 'Código de liberação', 'EM ABERTO', { form: ['codigo|Código que o Wender mandou|texto|6|req'] })],
    grafico: { valor: 'total_liquido', data: 'data', por: ['forma_id', 'vendedor_id', 'situacao'] },
  },
  entrega: {
    t: 'Controle de Entrega', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['receptor', 'endereco', 'bairro'], lista: ['id', 'data', 'entregar_em', 'venda_id', 'receptor', 'bairro', 'cidade', 'entregador_id', 'situacao'],
    situacao: sit('EM ABERTO', 'EM ABERTO', 'EM ROTA', 'PARCIAL', 'ENTREGUE', 'CANCELADO'), livreSit: ['EM ABERTO', 'PARCIAL'],
    abas: [ab('Dados', 'data|Emissão|data|2|def=hoje', 'entregar_em|Dt. Entregar|data|2|def=hoje', 'periodo|Período|sel:DIA TODO,MANHÃ,TARDE|2|def=DIA TODO', 'venda_id|Nº Pedido|inteiro|2|ro', 'avisado|Cliente avisado em|texto|3|ro', 'receptor|Nome do receptor|texto|6|req', 'celular|Celular|texto|3', 'telefone|Telefone|texto|3', ...ENDERECO, 'entregador_id|Entregador|ref:funcionario|4', 'placa|Placa|texto|2', 'localizador|Localizador|texto|3', 'saida|Saída|texto|2|ro', 'entregue_em|Entrega|texto|2|ro', 'obs|Observação|area|12')],
    sub: [sub('itens', 'Produto', 'entrega_item', ['produto_id|Código|ref:produto|2|req', 'descricao|Descrição|texto|5', 'vendido|Vendido|num|1|ro', 'entregue|Entregue|num|1|ro', 'entregar|Entregar|num|2'], { semInserir: true })],
    acoes: [ac('avisar', 'Avisar cliente', 'EM ABERTO,ENTREGUE', { especial: 'avisar' }), ac('sair', 'Saiu p/ entrega', 'EM ABERTO,PARCIAL'), ac('baixar', 'Baixar', 'EM ABERTO,EM ROTA,PARCIAL', { primario: true, confirma: 'Confirmar a entrega das quantidades da coluna Entregar?' }), ac('cancelar', 'Cancelar', 'EM ABERTO,EM ROTA,PARCIAL', { perigo: true, tecla: 'Delete', confirma: 'Cancelar esta entrega?' })],
    grafico: { valor: null, data: 'data', por: ['situacao', 'entregador_id', 'bairro'] },
  },
  devolucao: {
    t: 'Devolução de Venda', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['nome', 'motivo'], lista: ['id', 'data', 'venda_id', 'nome', 'motivo', 'total', 'situacao'], soma: 'total', situacao: sit('EM ABERTO', 'EM ABERTO', 'BAIXADO', 'CANCELADO'),
    abas: [ab('Dados', 'data|Data|data|2|def=hoje', 'venda_id|Pedido (nº da venda)|inteiro|2|req', 'nome|Cliente|texto|5|ro', 'vendedor_id|Vendedor|ref:funcionario|3|def=eu', 'motivo|Motivo|texto|6|req', 'destino|Devolver como|sel:CREDITO PARA O CLIENTE,DINHEIRO DO CAIXA,ABATER DO CONTAS A RECEBER|4|def=CREDITO PARA O CLIENTE', 'total|Total Devolvido|dinheiro|2|ro')],
    ocultos: ['cliente_id|C|inteiro'].map(campo),
    sub: [sub('itens', 'Produto', 'devolucao_item', ITEM, { puxa: 'venda_itens', produto: true })],
    acoes: [ac('baixar', 'Baixar', 'EM ABERTO', { primario: true, confirma: 'Confirmar a devolução? O estoque volta.' }), ac('cancelar', 'Cancelar', 'EM ABERTO', { perigo: true, tecla: 'Delete', confirma: 'Cancelar esta devolução?' })],
    grafico: { valor: 'total', data: 'data', por: ['motivo', 'destino'] },
  },
  nfe: NOTA('Nota Fiscal (NF-e)', '55'),
  nfce: NOTA('Nota Fiscal Consumidor (NFC-e)', '65'),

  // ---------------------------------------------------------------- ESTOQUE
  produto: {
    t: 'Cadastro de Produto', rotulo: 'descricao', busca: ['descricao', 'ref_original', 'ref_paralela', 'barras'], ordem: 'descricao',
    lista: ['id', 'foto1', 'ref_original', 'ref_paralela', 'descricao', 'marca_id', 'preco', 'estoque', 'locacao'], situacao: sit('ATIVO', 'ATIVO', 'INATIVO'), livre: true,
    abas: [
      ab('Principal', 'descricao|Descrição do Produto|texto|6|req', 'ref_original|Referência Original|texto|3', 'ref_paralela|Referência Paralela|texto|3', 'barras|Código Barras|texto|3', 'marca_id|Marca|ref:marca|3', 'grupo_id|Grupo|ref:grupo|3', 'subgrupo_id|Sub-Grupo|ref:subgrupo|3', 'fabricante|Fabricante|texto|3',
        'custo_inicial|Custo inicial|dinheiro|2|custo', 'custo_frete|Frete|dinheiro|1|custo', 'custo_entrada|Custo entrada|dinheiro|2|custo', 'custo_base|Custo base|dinheiro|2|custo', 'lucro|Lucro %|num|2|custo', 'preco|Preço de venda|dinheiro|2|req', 'desconto|Desconto|bool|1|def=true',
        'locacao|Locação|texto|2', 'und|UND|texto|1|def=UN', 'qtde_und|QTDE UND|num|1|def=1', 'minimo|Mínimo|num|1', 'maximo|Máximo|num|1', 'miudeza|Miudeza|bool|1', 'estoque|Estoque|num|1|ro', 'reserva|Reserva|num|1|ro', 'aplicacao|Aplicação / Complemento|area|12'),
      ab('Tributação', 'ncm|NCM|texto|2', 'cest|CEST|texto|2', 'cst|CST/CSOSN|texto|2|def=102', 'cfop|CFOP|texto|2|def=5102', 'origem|Origem|sel:0 - NACIONAL,1 - IMPORTACAO DIRETA,2 - ESTRANGEIRA|3|def=0 - NACIONAL', 'icms|ICMS %|num|2', 'st|ST %|num|2', 'ipi|IPI %|num|2', 'pis|PIS %|num|2', 'cofins|COFINS %|num|2', 'ibs|IBS %|num|2', 'cbs|CBS %|num|2', 'cst_ibscbs|CST IBS/CBS (2027)|texto|2', 'cclass|cClassTrib (2027)|texto|2', 'anp|Código ANP (óleo e combustível)|texto|2', 'anp_desc|Descrição ANP|texto|4', 'monofasico|PIS/Cofins monofásico|bool|2', 'revisar_fiscal|Tributação a revisar (contadora)|bool|3', 'ctrl|Controla estoque|bool|2|def=true', 'fixo|Preço fixo|bool|2', 'serie|Nº de série|bool|2', 'faturar|Faturar|bool|2|def=true', 'conversao|Conversão|num|2|def=1', 'comissao|Comissão %|num|2'),
      ab('Adicional', 'lucro_min|Lucro Mín. %|num|2|custo', 'peso|Peso KG|num|2', 'repor|Repor|bool|2|def=true', 'altura|Altura|num|2', 'largura|Largura|num|2', 'espessura|Espessura|num|2', 'vida_util|Vida útil (dias)|inteiro|2', 'garantia|Garantia (dias)|inteiro|2', 'fardo_qtde|Fardo com (UN)|num|2', 'fardo_barras|Cód. barras do fardo|texto|3', 'fardo_preco|Preço do fardo|dinheiro|2', 'no_site|Mostrar no site|bool|2|def=true', 'foto1|Foto 01|foto|3', 'foto2|Foto 02|foto|3', 'foto3|Foto 03|foto|3', 'foto4|Foto 04|foto|3'),
      ab('Preço', 'preco_revenda|Preço de revenda|dinheiro|3', 'atacado_min|Atacado: qtde mínima|num|3', 'atacado_preco|Atacado: preço|dinheiro|3', 'promo_preco|Promoção: preço|dinheiro|3', 'promo_ini|Promoção: início|data|3', 'promo_fim|Promoção: fim|data|3'),
    ],
    virtual: ['estoque', 'reserva', 'locacao'],
    sub: [sub('similares', 'Similar', 'produto_similar', ['similar_id|Código|ref:produto|3|req', 'obs|Observação|texto|9']), sub('composicao', 'Composição', 'produto_composicao', ['insumo_id|Código|ref:produto|3|req', 'qtde|QTDE|num|2|def=1', 'obs|Observação|texto|7'])],
    extras: [['movimento', 'Movimento'], ['indicadores', 'Histórico']],
    grafico: { valor: null, data: 'criado_em', por: ['marca_id', 'grupo_id'] },
  },
  kit: {
    t: 'Kit de Produtos', rotulo: 'descricao', busca: ['descricao'], lista: ['id', 'descricao', 'preco', 'ativo'],
    abas: [ab('Dados', 'descricao|Descrição|texto|6|req', 'preco|Preço do kit|dinheiro|2|req', 'barras|Código Barras|texto|3', 'ativo|Ativo|bool|1|def=true', 'aplicacao|Aplicação|area|12')],
    sub: [sub('itens', 'Itens do kit', 'kit_item', ['produto_id|Código|ref:produto|3|req', 'descricao|Descrição|texto|6', 'qtde|QTDE|num|2|req;def=1'], { produto: true })],
  },
  price_list: {
    t: 'Price List', rotulo: 'descricao', busca: ['descricao'], lista: ['id', 'descricao', 'tipo', 'taxa', 'fixo'],
    abas: [ab('Dados', 'descricao|Descrição|texto|5|req', 'tipo|Tipo|sel:DESCONTO SOBRE O PRECO,LUCRO SOBRE O CUSTO|3|def=DESCONTO SOBRE O PRECO', 'taxa|Taxa %|num|2|req', 'fixo|Fixo?|bool|1', 'atualizar|Atualizar?|bool|1|def=true', 'obs|Observação|area|12')],
    sub: [sub('itens', 'Produtos com preço próprio', 'price_list_item', ['produto_id|Código|ref:produto|3|req', 'descricao|Descrição|texto|5', 'preco|Novo Preço|dinheiro|3|req'], { produto: true })],
  },
  grupo: DESCR('Cadastro de Grupo', ['lucro|Lucro padrão %|num|3']),
  subgrupo: DESCR('Cadastro de Sub-Grupo', ['grupo_id|Grupo|ref:grupo|4']),
  marca: DESCR('Cadastro de Marca', ['junto|Compra junto (mesmo nome = mesmo pedido)|texto|4']),
  acerto: {
    t: 'Acerto de Estoque', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['motivo'], lista: ['id', 'data', 'produto_id', 'qtde', 'operacao', 'motivo', 'situacao'], situacao: sit('EM ABERTO', 'EM ABERTO', 'BAIXADO', 'CANCELADO'), defSit: '',
    abas: [ab('Dados', 'data|Data|data|2|def=hoje', 'operacao|Operação|sel:ENTRADA,SAIDA|2|def=ENTRADA', 'produto_id|Produto|ref:produto|6|req', 'qtde|QTDE|num|2|req', 'motivo|Motivo do acerto|texto|8|req', 'locacao|Locação|texto|2', 'origem|Origem|texto|2|ro')],
    acoes: [ac('baixar', 'Baixar', 'EM ABERTO', { primario: true, confirma: 'Aplicar este acerto no estoque?' }), ac('cancelar', 'Cancelar', 'EM ABERTO', { perigo: true, tecla: 'Delete', confirma: 'Cancelar este acerto?' })],
  },
  balanco: {
    t: 'Balanço (Conferência do estoque)', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['motivo'], lista: ['id', 'data', 'motivo', 'situacao'], situacao: sit('EM ABERTO', 'EM ABERTO', 'BAIXADO', 'CANCELADO'), defSit: '',
    abas: [ab('Dados Principal', 'data|Data|data|2|def=hoje', 'motivo|Motivo do balanço|texto|10|req')],
    sub: [sub('itens', 'Produto', 'balanco_item', ['produto_id|Código|ref:produto|2|req', 'descricao|Descrição|texto|5', 'estoque_ant|Est. Ant.|num|2|ro', 'qtde|QTDE Atual (contada)|num|3|req'], { produto: true, lerDados: true })],
    acoes: [ac('baixar', 'Baixar', 'EM ABERTO', { primario: true, confirma: 'Gravar as quantidades contadas no estoque?' }), ac('cancelar', 'Cancelar', 'EM ABERTO', { perigo: true, tecla: 'Delete', confirma: 'Cancelar este balanço?' })],
  },
  consignacao: {
    t: 'Consignação', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['descricao'], lista: ['id', 'data', 'cliente_id', 'descricao', 'situacao'], situacao: sit('EM ABERTO', 'EM ABERTO', 'CONSIGNADO', 'ACERTADO', 'CANCELADO'), defSit: '',
    abas: [ab('Dados', 'data|Data|data|2|def=hoje', 'cliente_id|Cliente|ref:cliente|5|req', 'descricao|Descrição|texto|5', 'obs|Observação|area|12')],
    sub: [sub('itens', 'Produto', 'consignacao_item', ['produto_id|Código|ref:produto|2|req', 'descricao|Descrição|texto|3', 'fixo|Preço Fixo?|bool|1', 'valor|Vlr Consig|dinheiro|2|req', 'qtde|QTDE|num|1|req;def=1', 'vendida|Vendida|num|1', 'devolvida|Devolvida|num|1'], { produto: true })],
    acoes: [ac('consignar', 'Entregar ao cliente', 'EM ABERTO', { primario: true, confirma: 'Entregar em consignação? Sai do estoque.' }), ac('acertar', 'Acerto', 'CONSIGNADO', { primario: true, especial: 'acerto_consig' }), ac('cancelar', 'Cancelar', 'EM ABERTO,CONSIGNADO', { perigo: true, tecla: 'Delete', confirma: 'Cancelar? O que foi entregue volta ao estoque.' })],
  },
  liberacao: {
    t: 'Liberação de Desconto', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['pedido_por', 'motivo'], lista: ['id', 'data', 'hora', 'venda_id', 'pct', 'valor', 'pedido_por', 'liberado_em', 'situacao'], situacao: sit('PENDENTE', 'PENDENTE', 'LIBERADA', 'RECUSADA'),
    abas: [ab('Dados', 'data|Data|data|2|ro', 'hora|Hora|hora|1|ro', 'venda_id|Venda|inteiro|2|ro', 'pct|Desconto %|num|2|ro', 'valor|Desconto R$|dinheiro|2|ro', 'pedido_por|Pedido por|texto|3|ro', 'motivo|Motivo|texto|8|ro', 'liberado_em|Liberado em|texto|3|ro', 'liberado_por|Liberado por|texto|3|ro')],
    acoes: [ac('liberar', 'Liberar', 'PENDENTE', { primario: true, confirma: 'Liberar este desconto?' }), ac('recusar', 'Recusar', 'PENDENTE', { perigo: true, confirma: 'Recusar este pedido de desconto?' })],
  },
  reserva: {
    t: 'Reserva de Produto', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['obs'], lista: ['id', 'data', 'produto_id', 'qtde', 'tipo', 'cliente_id', 'entrega', 'situacao'], situacao: sit('ATIVA', 'ATIVA', 'LIBERADA'), livreSit: ['ATIVA'],
    abas: [ab('Dados', 'data|Data|data|2|def=hoje', 'produto_id|Produto|ref:produto|6|req', 'qtde|QTDE|num|2|req;def=1', 'tipo|Tipo|sel:RESERVA,O.S,MANUTENCAO,MANUAL,GARANTIA,DEVOLUCAO,ESTOQUE(CD),DEMONSTRACAO|2|def=RESERVA', 'cliente_id|Cliente|ref:cliente|6', 'entrega|Entrega|data|2', 'obs|Observação|texto|12')],
    acoes: [ac('liberar', 'Liberar', 'ATIVA', { primario: true, confirma: 'Liberar esta reserva?' })],
  },
  transferencia: {
    t: 'Transferência de Produto', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['docto', 'obs'], lista: ['id', 'data', 'loja_id', 'destino_id', 'docto', 'total', 'situacao'], situacao: sit('EM ABERTO', 'EM ABERTO', 'ENVIADA', 'RECEBIDA', 'CANCELADO'), defSit: '', duasLojas: true,
    abas: [ab('Dados Principal', 'data|Data|data|2|def=hoje', 'destino_id|Filial de destino|ref:loja|4|req', 'docto|Nº Docto|texto|2', 'enviada_em|Enviada em|texto|2|ro', 'recebida_em|Recebida em|texto|2|ro', 'obs|Observação|area|12')],
    ocultos: ['total|Total|dinheiro'].map(campo),
    sub: [sub('itens', 'Produto', 'transferencia_item', ['produto_id|Código|ref:produto|2|req', 'descricao|Descrição|texto|5', 'qtde|QTDE|num|2|req;def=1', 'recebida|Recebida|num|1|ro', 'valor|Custo base|dinheiro|2|ro;custo'], { produto: true })],
    acoes: [ac('enviar', 'Baixar (enviar)', 'EM ABERTO', { primario: true, confirma: 'Enviar a mercadoria? Sai do estoque desta loja. Não gera nota fiscal.' }), ac('receber', 'Receber', 'ENVIADA', { primario: true, especial: 'receber_transf' }), ac('nota', 'Nota', 'ENVIADA,RECEBIDA', { confirma: 'Gerar a NF-e de transferência? Só faça se a contadora pedir.' }), ac('cancelar', 'Cancelar', 'EM ABERTO,ENVIADA', { perigo: true, tecla: 'Delete', confirma: 'Cancelar? O que saiu volta ao estoque de origem.' })],
  },
  mva: { t: 'Tabela de ST / MVA por NCM', rotulo: 'ncm', busca: ['ncm', 'cest', 'descricao'], ordem: 'ncm', lista: ['ncm', 'cest', 'descricao', 'mva', 'tem_st'], abas: [ab('Dados', 'ncm|NCM (começa com)|texto|3|req', 'cest|CEST|texto|3', 'descricao|Descrição|texto|6', 'tem_st|Tem ST?|bool|2|def=true', 'mva|MVA %|num|2', 'aliquota|Alíquota interna %|num|3')] },
  endereco: { t: 'Endereços (locação)', rotulo: 'codigo', busca: ['codigo', 'descricao'], ordem: 'codigo', lista: ['codigo', 'descricao'], abas: [ab('Dados', 'codigo|Endereço (ex.: 35-01-A-06)|texto|4|req', 'descricao|Descrição|texto|8')] },

  // ---------------------------------------------------------------- COMPRA
  fornecedor: {
    t: 'Cadastro de Fornecedor', rotulo: 'razao', busca: ['razao', 'fantasia', 'doc'], ordem: 'razao', lista: ['id', 'razao', 'fantasia', 'doc', 'telefone', 'cidade', 'situacao'], situacao: sit('ATIVO', 'ATIVO', 'INATIVO'), livre: true,
    abas: [ab('Dados Principais', 'razao|Razão Social|texto|6|req', 'fantasia|Nome Fantasia|texto|6', 'doc|CNPJ/CPF|texto|3', 'ie|Insc. Estadual|texto|3', 'celular|WhatsApp|texto|3', 'telefone|Telefone|texto|3', ...ENDERECO, 'contato|Contato|texto|3', 'email|E-mail|texto|4|min', 'prazo|Prazo de entrega (dias)|inteiro|2', 'banco|Banco|texto|3', 'pix|Chave PIX|texto|3|min', 'obs|Observação|area|12')],
  },
  entrada: {
    t: 'Entrada de Nota Fiscal de Compra', rotulo: 'docto', mov: true, loja: true, filtroData: 'entrada', ordem: 'id desc', busca: ['nome', 'docto', 'chave'], lista: ['id', 'nome', 'emissao', 'entrada', 'docto', 'total_produto', 'total_nota', 'origem', 'situacao'], soma: 'total_nota', situacao: sit('EM ABERTO', 'EM ABERTO', 'BAIXADO', 'CANCELADO'), defSit: '',
    abas: [
      ab('Dados Principal', 'fornecedor_id|Fornecedor|ref:fornecedor|5|req', 'docto|Nº Docto|texto|2|req', 'serie|Série|texto|1', 'cfop|CFOP|texto|2|def=1403', 'emissao|Emissão|data|2|def=hoje', 'entrada|Entrada|data|2|def=hoje', 'total_produto|Total produto|dinheiro|2|ro', 'valor_ipi|Valor IPI|dinheiro|2', 'base_st|Base ST|dinheiro|2', 'valor_st|Valor ST na nota|dinheiro|2', 'valor_icms|Valor ICMS|dinheiro|2', 'desconto|Desconto|dinheiro|2', 'outros|Outros|dinheiro|2', 'frete_nf|Frete NF|dinheiro|2', 'frete_pago|Frete pago (guia à parte)|dinheiro|3', 'dare|DARE/GNRE|dinheiro|2', 'total_nota|Total nota|dinheiro|3|ro', 'origem|Origem|texto|2|ro', 'chave|Chave de acesso|texto|12|ro', 'pendencia|O que o administrador precisa ver|texto|12|ro'),
      ab('Pagamento', 'parcelas|Vencimentos em dias (ex.: 30/60/90)|texto|5|def=30', 'gera_pagar|Gerar contas a pagar|bool|3|def=true', 'obs|Observação|area|12'),
    ],
    ocultos: ['nome|Fornecedor', 'conferencia|Conf', 'conferente|Conf por', 'total_xml|Total no XML|dinheiro'].map(campo),
    sub: [sub('itens', 'Produto', 'entrada_item', ['produto_id|Código|ref:produto|1', 'descricao|Descrição|texto|3', 'ncm|NCM|texto|1', 'qtde|Quantidade|num|1|req;def=1', 'valor|Vlr unitário|dinheiro|1|req', 'ipi|IPI un.|dinheiro|1', 'icms|ICMS un.|dinheiro|1', 'mva|MVA %|num|1', 'st|ST un.|dinheiro|1|ro', 'frete|Frete un.|dinheiro|1|ro', 'custo|Custo un.|dinheiro|1|ro', 'lucro|Lucro %|num|1', 'preco|Preço Venda|dinheiro|1', 'lote|Lote|texto|1', 'validade|Validade|data|1'], { produto: true, entrada: true, ocultos: ['cod_fornecedor|CF', 'barras|CB', 'conferido|Q|num', 'und|U', 'fator|F|num', 'fator_xml|FX|num', 'barras_cx|CX', 'qtde_nf|QN|num', 'valor_nf|VN|num', 'ipi_nf|IN|num', 'icms_nf|CN|num'].map(campo) })],
    acoes: [ac('baixar', 'Baixar', 'EM ABERTO', { primario: true, confirma: 'Dar entrada no estoque, atualizar custo e preço e gerar o contas a pagar?' }), ac('estornar', 'Estornar', 'BAIXADO', { confirma: 'Estornar a entrada? O estoque sai e o contas a pagar é cancelado.' }), ac('acareacao', 'Acareação', 'EM ABERTO,BAIXADO', { especial: 'acareacao' }), ac('cancelar', 'Cancelar', 'EM ABERTO', { perigo: true, tecla: 'Delete', confirma: 'Cancelar esta entrada?' })],
    grafico: { valor: 'total_nota', data: 'entrada', por: ['fornecedor_id', 'situacao'] },
  },
  cotacao: {
    t: 'Cotação de Preço', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['descricao'], lista: ['id', 'data', 'fornecedor_id', 'descricao', 'total', 'situacao'], situacao: sit('EM ABERTO', 'EM ABERTO', 'FINALIZADA'), livre: true, defSit: '',
    abas: [ab('Dados', 'data|Data|data|2|def=hoje', 'fornecedor_id|Fornecedor|ref:fornecedor|5', 'descricao|Descrição|texto|5|req', 'total|Total|dinheiro|2|ro', 'obs|Observação|area|10')],
    sub: [sub('itens', 'Produto', 'cotacao_item', ['produto_id|Código|ref:produto|2|req', 'descricao|Descrição|texto|5', 'qtde|QTDE|num|1|req;def=1', 'und|UND|texto|1|def=UN', 'valor|Preço cotado|dinheiro|2', 'total|Total|dinheiro|1|ro'], { produto: true })],
  },
  lista_compra: {
    t: 'Lista de Compra', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['descricao'], lista: ['id', 'data', 'descricao', 'total', 'situacao'], situacao: sit('EM ABERTO', 'EM ABERTO', 'COMPRADA'), livre: true, defSit: '',
    abas: [ab('Dados', 'data|Data|data|2|def=hoje', 'descricao|Descrição|texto|8|req', 'total|Total|dinheiro|2|ro')],
    sub: [sub('itens', 'Produto', 'lista_compra_item', ['produto_id|Código|ref:produto|2|req', 'descricao|Descrição|texto|5', 'qtde|QTDE|num|2|req;def=1', 'valor|Custo base|dinheiro|2', 'total|Total|dinheiro|1|ro'], { produto: true, custo: true })],
    acoes: [ac('cotar', 'Gerar cotação', 'EM ABERTO', { confirma: 'Criar uma cotação com estes itens?' })],
  },

  // ---------------------------------------------------------------- FINANCEIRO
  caixa: {
    t: 'Fluxo de Caixa', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['historico'], lista: ['id', 'data', 'hora', 'operacao', 'conta_id', 'patrimonio_id', 'valor', 'historico', 'operador', 'situacao'], soma: 'valor', situacao: sit('ATIVO', 'ATIVO', 'CANCELADO'), livreSit: ['ATIVO'], somaSinal: true,
    abas: [ab('Dados', 'data|Data|data|2|def=hoje', 'operacao|Operação|sel:ENTRADA,SAIDA|2|def=ENTRADA', 'valor|Valor|dinheiro|2|req', 'patrimonio_id|Patrimônio (caixa/banco)|ref:patrimonio|3|req', 'conta_id|Conta Movimento|ref:conta|3|req', 'centro_id|Centro de Custo|ref:centro|4', 'historico|Histórico do lançamento|texto|8|req', 'operador|Operador|texto|3|ro', 'origem|Origem|texto|3|ro')],
    ocultos: ['hora|Hora|hora', 'doc|Doc', 'forma_id|Forma|ref:forma'].map(campo),
    acoes: [ac('cancelar', 'Cancelar', 'ATIVO', { perigo: true, tecla: 'Delete', confirma: 'Cancelar este lançamento?' })],
    grafico: { valor: 'valor', data: 'data', por: ['conta_id', 'patrimonio_id', 'operacao'] },
  },
  cheque: {
    t: 'Controle de Cheque', rotulo: 'numero', mov: true, loja: true, filtroData: 'vencimento', ordem: 'vencimento', busca: ['nome', 'numero'], lista: ['numero', 'nome', 'banco', 'emissao', 'vencimento', 'valor', 'situacao'], soma: 'valor', situacao: sit('EM CARTEIRA', 'EM CARTEIRA', 'DEPOSITADO', 'COMPENSADO', 'DEVOLVIDO', 'REPASSADO'), livre: true,
    abas: [ab('Dados', 'nome|Razão Social|texto|5|req', 'numero|Nº Cheque|texto|2|req', 'banco|Banco|texto|2', 'agencia|Agência|texto|1', 'conta|Conta|texto|2', 'emissao|Emissão|data|2|def=hoje', 'vencimento|Vencimento|data|2|req;def=hoje', 'valor|Valor|dinheiro|2|req', 'cliente_id|Cliente|ref:cliente|6', 'obs|Observação|area|12')],
    ocultos: ['venda_id|V|inteiro'].map(campo),
    acoes: [ac('compensar', 'Compensar', 'EM CARTEIRA,DEPOSITADO', { primario: true, form: ['patrimonio_id|Entrou em|ref:patrimonio|12|req'] }), ac('estornar', 'Estornar', 'COMPENSADO,DEPOSITADO,REPASSADO', { confirma: 'Voltar este cheque para a carteira?' })],
    grafico: { valor: 'valor', data: 'vencimento', por: ['situacao', 'banco'] },
  },
  pagar: {
    t: 'Contas a Pagar', rotulo: 'docto', mov: true, loja: true, filtroData: 'vencimento', ordem: 'vencimento, id', busca: ['docto', 'nota', 'obs'], buscaRef: { fornecedor_id: 'fornecedor' }, lista: ['docto', 'fornecedor_id', 'emissao', 'vencimento', 'valor', 'atraso', 'juros', 'haver', 'saldo', 'situacao'], soma: 'saldo', situacao: sit('EM ABERTO', 'EM ABERTO', 'BAIXADO', 'CANCELADO'), titulo: true, multi: true,
    abas: TITULO('fornecedor', 'Fornecedor'), ocultos: ['entrada_id|E|inteiro', 'grupo|G|inteiro'].map(campo),
    acoes: [ac('baixar', 'Baixar', 'EM ABERTO', { primario: true, especial: 'baixa' }), ac('parcelar', 'Parcelar', 'EM ABERTO', { form: ['parcelas|Vencimentos em dias a partir de hoje (ex.: 30/60/90)|texto|12|req'] }), ac('estornar', 'Estornar', 'BAIXADO,EM ABERTO', { confirma: 'Estornar o que já foi pago deste título?' }), ac('cancelar', 'Cancelar', 'EM ABERTO', { perigo: true, tecla: 'Delete', confirma: 'Cancelar este título?' })],
    extras: [['resumo', 'Resumo']], grafico: { valor: 'valor', data: 'vencimento', por: ['fornecedor_id', 'conta_id', 'situacao'] },
  },
  receber: {
    t: 'Contas a Receber', rotulo: 'docto', mov: true, loja: true, filtroData: 'vencimento', ordem: 'vencimento, id', busca: ['docto', 'nota', 'obs', 'nosso_numero'], buscaRef: { cliente_id: 'cliente' }, lista: ['docto', 'cliente_id', 'emissao', 'vencimento', 'tipo_doc', 'valor', 'atraso', 'juros', 'haver', 'saldo', 'situacao'], soma: 'saldo', situacao: sit('EM ABERTO', 'EM ABERTO', 'BAIXADO', 'CANCELADO'), titulo: true, multi: true,
    abas: TITULO('cliente', 'Cliente'), ocultos: ['venda_id|V|inteiro', 'grupo|G|inteiro', 'origem|O', 'boleto_valor|B|dinheiro', 'boleto_venc|B|data'].map(campo),
    acoes: [ac('baixar', 'Baixar', 'EM ABERTO', { primario: true, especial: 'baixa' }), ac('parcelar', 'Parcelar', 'EM ABERTO', { form: ['parcelas|Vencimentos em dias a partir de hoje (ex.: 30/60/90)|texto|12|req'] }), ac('boleto', 'Boleto', 'EM ABERTO', { especial: 'boleto' }), ac('estornar', 'Estornar', 'BAIXADO,EM ABERTO', { confirma: 'Estornar o que já foi pago deste título?' }), ac('cancelar', 'Cancelar', 'EM ABERTO', { perigo: true, tecla: 'Delete', confirma: 'Cancelar este título?' })],
    extras: [['resumo', 'Resumo']], grafico: { valor: 'valor', data: 'vencimento', por: ['tipo_doc', 'forma_id', 'situacao'] },
  },
  cobranca: {
    t: 'Gerenciamento de Cobranças', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['historico', 'contato'], buscaRef: { cliente_id: 'cliente' }, lista: ['data', 'hora', 'cliente_id', 'tipo', 'agendamento', 'contato', 'historico', 'situacao'], situacao: sit('PENDENTE', 'PENDENTE', 'PROMETEU PAGAR', 'PAGO', 'SEM RETORNO'), livre: true, defSit: '',
    abas: [ab('Dados', 'cliente_id|Cliente|ref:cliente|6|req', 'data|Data|data|2|def=hoje', 'hora|Hora|hora|1|def=agora', 'tipo|Tipo|sel:WHATSAPP,LIGACAO,VISITA,E-MAIL|3|def=WHATSAPP', 'contato|Contato|texto|4', 'agendamento|Agendamento|data|3', 'historico|Histórico|area|12|req')],
    extras: [['devedores', 'Carregar Cobrança']],
  },
  recibo: { t: 'Recibo Avulso', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['nome', 'referente'], lista: ['id', 'data', 'nome', 'valor', 'referente'], soma: 'valor', abas: [ab('Dados', 'data|Data|data|2|def=hoje', 'tipo|Tipo|sel:RECEBEMOS DE,PAGAMOS A|3|def=RECEBEMOS DE', 'nome|Nome|texto|5|req', 'valor|Valor|dinheiro|2|req', 'doc|CPF/CNPJ|texto|3', 'referente|Referente a|texto|9|req')] },
  requisicao: { t: 'Requisição', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['nome', 'obs'], lista: ['id', 'data', 'nome', 'obs', 'situacao'], situacao: sit('EM ABERTO', 'EM ABERTO', 'ATENDIDA', 'CANCELADO'), livre: true, defSit: '', abas: [ab('Dados', 'data|Data|data|2|def=hoje', 'nome|Para quem / empresa|texto|6|req', 'funcionario_id|Autorizado por|ref:funcionario|4|def=eu', 'obs|Observação|area|12')], sub: [sub('itens', 'Itens', 'requisicao_item', ['descricao|Descrição|texto|7|req', 'qtde|QTDE|num|2|def=1', 'valor|Valor|dinheiro|3'])] },
  conta: { ...DESCR('Conta Movimento (plano de contas)', ['tipo|Tipo|sel:ENTRADA,SAIDA|2|def=SAIDA', 'classificacao_id|Classificação|ref:classificacao|4']), ordem: 'descricao' },
  centro: DESCR('Centro de Custo'),
  patrimonio: DESCR('Conta Patrimônio (caixa e bancos)', ['tipo|Tipo|sel:CAIXA,BANCO,CARTAO,OUTROS|3|def=CAIXA', 'inicial|Saldo inicial|dinheiro|3']),
  operador: DESCR('Operador de Caixa', ['funcionario_id|Funcionário|ref:funcionario|4']),
  banco: DESCR('Banco', ['numero|Nº do banco|texto|2']),
  classificacao: DESCR('Classificação de Conta'),
  tipo_documento: DESCR('Tipo de Documento', ['sigla|Sigla|texto|2']),
  forma: {
    t: 'Forma de Pagamento', rotulo: 'descricao', busca: ['descricao'], ordem: 'descricao', lista: ['id', 'descricao', 'tipo', 'dias', 'patrimonio_id', 'visivel'],
    abas: [ab('Dados', 'descricao|Descrição|texto|5|req', 'tipo|Tipo|sel:A VISTA,PRAZO,CARTAO,CHEQUE,CREDITO CLIENTE|3|def=A VISTA', 'dias|Dias das parcelas (ex.: 30/60)|texto|4', 'conta_id|Conta Movimento|ref:conta|4', 'patrimonio_id|Conta Patrimônio|ref:patrimonio|4', 'tipo_doc|Tipo Docto|sel:DUPLICATA,BOLETO,CARTAO,CHEQUE,PIX,DINHEIRO,OUTROS|2|def=DINHEIRO', 'sigla|Sigla|texto|2', 'visivel|Visível na venda|bool|2|def=true', 'exige_cadastro|Exigir Cadastro|bool|2', 'permite_desconto|Permitir Desconto|bool|2|def=true', 'max_desconto|Desconto máx. %|num|2', 'taxa|Taxa da operadora %|num|2', 'dfe|Código DF-e|sel:01-Dinheiro,02-Cheque,03-CartaoCredito,04-CartaoDebito,05-CreditoLoja,15-Boleto,17-Pix,18-Transferencia,99-Outros|3|def=01-Dinheiro', 'bandeira|Bandeira|texto|2')],
  },

  // ---------------------------------------------------------------- PESSOAL
  funcionario: { t: 'Funcionário', rotulo: 'nome', busca: ['nome', 'cargo', 'cpf'], ordem: 'nome', lista: ['id', 'nome', 'cargo', 'celular', 'vendedor', 'situacao'], situacao: sit('ATIVO', 'ATIVO', 'INATIVO'), livre: true, abas: [ab('Dados', 'nome|Nome|texto|5|req', 'cargo|Cargo|texto|3', 'departamento_id|Departamento|ref:departamento|4', 'cpf|CPF|texto|3', 'celular|Celular|texto|3', 'admissao|Admissão|data|2', 'vendedor|É vendedor|bool|2|def=true', 'entregador|É entregador|bool|2', 'comissao|Comissão %|num|2', 'meta|Meta de venda do mês|dinheiro|3', 'obs|Observação|area|12')] },
  departamento: DESCR('Departamento'),
  conta_corrente: { t: 'Conta Corrente do Funcionário', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['historico'], lista: ['data', 'funcionario_id', 'operacao', 'valor', 'historico'], soma: 'valor', abas: [ab('Dados', 'data|Data|data|2|def=hoje', 'funcionario_id|Funcionário|ref:funcionario|5|req', 'operacao|Operação|sel:VALE,DESCONTO,CREDITO|2|def=VALE', 'valor|Valor|dinheiro|3|req', 'historico|Histórico|texto|12')] },
  uniforme: { t: 'Entrega de Uniforme / EPI', rotulo: 'id', mov: true, loja: true, filtroData: 'data', ordem: 'id desc', busca: ['descricao'], lista: ['data', 'funcionario_id', 'descricao', 'qtde', 'ca'], abas: [ab('Dados', 'data|Data|data|2|def=hoje', 'funcionario_id|Funcionário|ref:funcionario|5|req', 'descricao|Uniforme / EPI|texto|5|req', 'qtde|QTDE|num|2|def=1', 'ca|C.A.|texto|2', 'devolver|Troca prevista|data|2')] },

  // ---------------------------------------------------------------- SISTEMA
  agenda: { t: 'Agenda de Compromisso', rotulo: 'titulo', mov: true, loja: true, filtroData: 'data', ordem: 'data, hora', busca: ['titulo', 'descricao'], lista: ['data', 'hora', 'titulo', 'descricao', 'situacao'], situacao: sit('PENDENTE', 'PENDENTE', 'FEITO', 'CANCELADO'), livre: true, defSit: '', abas: [ab('Dados', 'data|Data|data|2|def=hoje', 'hora|Hora|hora|2|def=agora', 'titulo|Compromisso|texto|8|req', 'descricao|Descrição|area|12')] },
  telefone: { t: 'Agenda Telefônica', rotulo: 'nome', busca: ['nome', 'telefone', 'celular'], ordem: 'nome', lista: ['nome', 'telefone', 'celular', 'email'], abas: [ab('Dados', 'nome|Nome|texto|6|req', 'telefone|Telefone|texto|3', 'celular|Celular|texto|3', 'email|E-mail|texto|6|min', 'obs|Observação|texto|6')] },
  cidade: { ...DESCR('Cidade', ['uf|UF|texto|1|def=PA', 'ibge|Código IBGE|texto|3']), ordem: 'descricao' },
  segmento: DESCR('Seguimento'),
  feriado: { ...DESCR('Feriados', ['data|Data|data|3|req']), ordem: 'data' },
  contador: { t: 'Contador', rotulo: 'nome', busca: ['nome'], lista: ['nome', 'escritorio', 'telefone', 'email'], abas: [ab('Dados', 'nome|Nome|texto|6|req', 'escritorio|Escritório|texto|6', 'crc|CRC|texto|3', 'doc|CPF/CNPJ|texto|3', 'telefone|Telefone|texto|3', 'email|E-mail|texto|3|min')] },
  loja: { t: 'Empresa', rotulo: 'fantasia', busca: ['razao', 'fantasia'], lista: ['id', 'fantasia', 'razao', 'doc', 'cidade', 'matriz'], admin: true, abas: [ab('Dados', 'fantasia|Nome da loja|texto|4|req', 'razao|Razão Social|texto|5|req', 'doc|CNPJ|texto|3', 'ie|Insc. Estadual|texto|2', 'cnae|CNAE|texto|2', 'crt|CRT|sel:1 - SIMPLES NACIONAL,2 - SIMPLES EXCESSO,3 - NORMAL|3|def=1 - SIMPLES NACIONAL', 'matriz|Matriz|bool|1', 'emite_nota|Emite nota fiscal|bool|2|def=true', ...ENDERECO, 'telefone|Telefone|texto|3', 'email|E-mail|texto|4|min')] },
  perfil: { t: 'Perfil de Usuário', rotulo: 'descricao', busca: ['descricao'], lista: ['id', 'descricao', 'admin', 'ver_custo', 'desconto_max'], admin: true, abas: [ab('Dados', 'descricao|Perfil|texto|4|req', 'admin|Administrador (pode tudo)|bool|3', 'ver_custo|Vê custo e lucro|bool|2', 'desconto_max|Desconto máx. %|num|3')], ocultos: ['permissoes|P|json'].map(campo), extras: [['permissoes', 'Permissões por tela']] },
  usuario: { t: 'Cadastro de Usuário', rotulo: 'nome', busca: ['login', 'nome'], lista: ['id', 'login', 'nome', 'perfil_id', 'loja_id', 'ativo'], admin: true, abas: [ab('Dados', 'login|Login|texto|3|req', 'nome|Nome|texto|5|req', 'perfil_id|Perfil|ref:perfil|4|req', 'funcionario_id|Funcionário|ref:funcionario|4', 'loja_id|Empresa|ref:loja|4|req', 'todas_lojas|Vê todas as lojas|bool|2', 'ativo|Ativo|bool|2|def=true', 'hora_ini|Entra a partir de|hora|2', 'hora_fim|Até|hora|2', 'email|E-mail|texto|4|min', 'nova_senha|Nova senha|senha|4')], ocultos: ['senha|S'].map(campo), virtual: ['nova_senha'] },
};

// Tabelas internas, sem tela própria
export const TABELAS_EXTRA = `
create table if not exists estoque(produto_id int not null, loja_id int not null, qtde numeric(14,4) not null default 0, locacao text, preco numeric(14,2), primary key(produto_id,loja_id));
create table if not exists mov_estoque(id serial primary key, produto_id int not null, loja_id int not null, data date not null, hora text, tipo text, doc text, qtde numeric(14,4), saldo numeric(14,4), custo numeric(14,4), valor numeric(14,2), pessoa text, usuario text, exemplo boolean default false);
create table if not exists config(chave text primary key, valor jsonb);
create table if not exists registro(id serial primary key, quando timestamptz default now(), usuario text, acao text, tela text, doc text, detalhe text);
create table if not exists sessao(token text primary key, usuario_id int, expira timestamptz);
create table if not exists credito(id serial primary key, cliente_id int, data date, valor numeric(14,2), origem text, exemplo boolean default false);
create table if not exists lote(id serial primary key, produto_id int, loja_id int, lote text, validade date, qtde numeric(14,4), entrada_id int);
create table if not exists produto_fornecedor(fornecedor_id int, codigo text, produto_id int, primary key(fornecedor_id,codigo));
alter table produto_fornecedor add column if not exists fator numeric(14,4);
create table if not exists separacao(id serial primary key, loja_id int, tipo text, doc_id int, data date, situacao text default 'FILA', gondola text, estoquista text, conferente text, ini_sep timestamptz, fim_sep timestamptz, ini_exp timestamptz, fim_exp timestamptz, erros int default 0, exemplo boolean default false);
create table if not exists separacao_item(id serial primary key, separacao_id int, produto_id int, qtde numeric(14,4), separado numeric(14,4) default 0, expedido numeric(14,4) default 0, erro text);
create table if not exists contagem(id serial primary key, loja_id int, data date, produto_id int, sistema numeric(14,4), contado numeric(14,4), usuario text, quando timestamptz default now(), prejuizo numeric(14,2) default 0, exemplo boolean default false);
create table if not exists xml_doc(id serial primary key, loja_id int, tipo text, modelo text, chave text, doc_id int, data date, xml text, quando timestamptz default now());
create unique index if not exists ix_xml_chave on xml_doc(chave, tipo);
create table if not exists nota_xml(nota_id int primary key, xml text, quando timestamptz default now());
create table if not exists nota_pendente(id serial primary key, nota_id int, loja_id int, modelo text, serie int, numero int, ambiente text, chave text, dh_emi text, xml text, motivo text, situacao text default 'ABERTA', retorno text, quando timestamptz default now());
create table if not exists historico_parte(chave text primary key, tipo text, arquivo text, linhas int, quando timestamptz default now());
create table if not exists pedido_site(id serial primary key, recebido timestamptz default now(), codigo text unique, orcamento_id int, dados jsonb);
create index if not exists ix_mov_prod on mov_estoque(produto_id,loja_id,data);
create index if not exists ix_vi_venda on venda_item(pai_id);
create index if not exists ix_vi_prod on venda_item(produto_id);
create index if not exists ix_venda_data on venda(data);
create index if not exists ix_devolucao_venda on devolucao(venda_id);
create index if not exists ix_receber_venc on receber(vencimento);
create index if not exists ix_prod_barras on produto(barras);
`;

// ------------------------------------------------------------------ MENU (mesma ordem do Noturno)
// [botão, ícone, atalho, destino]; destino 'ent:x' tela padrão, 'tela:x' tela especial, 'rel:x' relatório, [..] submenu
export const MENU = [
  ['Sistema', [['Agenda', [['Agenda de Compromisso', 'calendario', '', 'ent:agenda'], ['Agenda Telefônica', 'telefone', '', 'ent:telefone']]],
    ['Cadastros', [['Usuário', 'usuario', '', 'ent:usuario'], ['Perfil de usuário', 'escudo', '', 'ent:perfil'], ['Empresa', 'loja', '', 'ent:loja'], ['Configurações', 'engrenagem', '', 'tela:config'], ['Diversos', 'lista', '', [['Cidade', 'ent:cidade'], ['Contador', 'ent:contador'], ['Feriados', 'ent:feriado'], ['Seguimento', 'ent:segmento'], ['Tabela de ST / MVA', 'ent:mva'], ['Importar dados (planilha)', 'tela:importar']]]]],
    ['Controle', [['Escrituração Fiscal', 'livro', '', 'tela:fiscal'], ['Registro de Ações', 'relogio', '', 'tela:registro']]],
    ['Ferramentas', [['Calculadora', 'calculadora', '', 'tela:calculadora'], ['Calendário', 'calendario', '', 'tela:calendario']]]]],
  ['Vendas', [['Movimentos', [['Cliente', 'cliente', 'Ctrl+C', 'ent:cliente'], ['Orçamento', 'orcamento', 'Ctrl+O', 'ent:orcamento'], ['Venda', 'carrinho', 'Ctrl+V', 'ent:venda'], ['Entrega', 'caminhao', 'Ctrl+Alt+E', 'ent:entrega'], ['Frente de Caixa', 'caixa', 'Ctrl+X', 'tela:frente'], ['Devolução', 'devolver', 'Ctrl+D', 'ent:devolucao']]],
    ['DF-e', [['NF-e', 'nota', 'Ctrl+N', 'ent:nfe'], ['NFC-e', 'cupom', 'Ctrl+Alt+C', 'ent:nfce'], ['Certificado', 'certificado', '', 'tela:certificado']]],
    ['Auxiliar', [['Liberação de desconto', 'porcento', '', 'ent:liberacao'], ['Expedição', 'pacote', '', 'tela:estoquista'], ['Fechamento', 'cadeado', '', 'rel:fechamento']]]]],
  ['Estoque', [['Cadastros', [['Produto', 'produto', 'Ctrl+P', 'ent:produto'], ['Kit', 'kit', 'Ctrl+K', 'ent:kit'], ['Price List', 'etiqueta', 'Ctrl+Alt+P', 'ent:price_list']]],
    ['Complemento', [['Grupo', 'grupo', 'Ctrl+G', 'ent:grupo'], ['Sub-Grupo', 'subgrupo', 'Ctrl+Alt+G', 'ent:subgrupo'], ['Marca', 'marca', 'Ctrl+M', 'ent:marca']]],
    ['Movimento', [['Acerto', 'acerto', 'Ctrl+A', 'ent:acerto'], ['Balanço', 'balanca', 'Ctrl+B', 'ent:balanco'], ['Consignação', 'consignacao', '', 'ent:consignacao'], ['Reserva', 'reserva', 'Ctrl+R', 'ent:reserva'], ['Transferência', 'transferir', 'Ctrl+T', 'ent:transferencia']]],
    ['Manutenção', [['Ajustar Preço', 'porcento', '', 'tela:ajustar'], ['Etiqueta', 'barras', 'Ctrl+Alt+T', 'tela:etiqueta'], ['Locar produto', 'local', 'Ctrl+Alt+L', 'tela:locar'], ['Stock', 'estoquista', '', [['Stock Manager', 'tela:stock'], ['Separação / Expedição (celular)', 'tela:estoquista']]]]]]],
  ['Compra', [['Reposição', [['Fornecedor', 'fornecedor', 'Ctrl+F', 'ent:fornecedor'], ['Entrada', 'entrada', 'Ctrl+E', 'ent:entrada'], ['Cotação', 'cotacao', '', 'ent:cotacao'], ['Lista de Compra', 'lista', 'Ctrl+L', 'ent:lista_compra'], ['O que comprar', 'repor', '', 'tela:reposicao']]],
    ['Auxiliar', [['Dar entrada na nota', 'entrada', '', 'tela:nota'], ['Importar XML', 'baixar', '', 'tela:xml'], ['Tabela ST', 'porcento', '', 'ent:mva']]]]],
  ['Financeiro', [['Movimento', [['Caixa', 'dinheiro', 'F2', 'ent:caixa'], ['Cheque', 'cheque', 'F9', 'ent:cheque'], ['Pagamento', 'pagar', 'F7', 'ent:pagar'], ['Recebimento', 'receber', 'F8', 'ent:receber']]],
    ['Ferramentas', [['Cobrança', 'cobranca', '', 'ent:cobranca'], ['Duplicata', 'duplicata', '', 'rel:duplicatas'], ['Recibo', 'recibo', 'F3', 'ent:recibo'], ['Boleto Bradesco', 'barras', '', 'tela:boleto_banco'], ['Requisição', 'requisicao', 'F10', 'ent:requisicao'], ['Diversos', 'lista', '', [['Crédito CF (crédito do cliente)', 'rel:creditos'], ['Dashboard', 'tela:inicio'], ['Mapa Financeiro', 'rel:mapa_financeiro'], ['Receitas x Despesas', 'rel:receitas_despesas']]]]],
    ['Cadastros', [['Conta', 'conta', '', 'ent:conta'], ['Centro de Custo', 'centro', '', 'ent:centro'], ['Conta Patrimônio', 'banco', '', 'ent:patrimonio'], ['Operador', 'operador', '', 'ent:operador'], ['Diversos', 'lista', '', [['Banco', 'ent:banco'], ['Classificação de Conta', 'ent:classificacao'], ['Forma de Pagamento', 'ent:forma'], ['Tipo de Documento', 'ent:tipo_documento']]]]]]],
  ['Pessoal', [['Cadastros', [['Funcionário', 'usuario', '', 'ent:funcionario'], ['Departamento', 'grupo', '', 'ent:departamento']]], ['Movimento', [['Conta corrente', 'dinheiro', '', 'ent:conta_corrente'], ['Uniforme / EPI', 'escudo', '', 'ent:uniforme']]]]],
  ['Relatórios', [['Gestão', [['Todos os relatórios', 'grafico', '', 'tela:relatorios'], ['Curva ABC', 'abc', '', 'rel:curva_abc'], ['Mais vendidos', 'trofeu', '', 'rel:mais_vendidos'], ['Parados', 'relogio', '', 'rel:parados'], ['Clientes', 'cliente', '', 'rel:clientes_sumidos'], ['Compras', 'entrada', '', 'rel:compras'], ['Financeiro', 'dinheiro', '', 'rel:receitas_despesas']]]]],
];

// ------------------------------------------------------------------ CONTAS usadas na tela e no servidor
export const r2 = (v) => Math.round((+v || 0) * 100 + 1e-7) / 100;
export const n = (v) => +v || 0;

// Substituição tributária por unidade (planilha "Cálculo ST" da contabilidade)
export function calcST({ valor, ipi = 0, frete = 0, icms = 0, mva = 0, aliquota = 19 }) {
  if (!n(mva)) return 0;
  return Math.max(0, r2((n(valor) + n(ipi) + n(frete)) * (1 + n(mva) / 100) * n(aliquota) / 100 - n(icms)));
}
// Preço de venda (planilha "CP SN MED"): percentuais sobre o preço
export function precificar({ custo, simples = 10.75, despesa = 18, comissao = 0, lucro = 5, desconto = 5 }) {
  const p = (n(simples) + n(despesa) + n(comissao) + n(lucro)) / 100;
  if (p >= 1) return { liquido: 0, bruto: 0 };
  const liquido = n(custo) / (1 - p);
  return { liquido: r2(liquido), bruto: r2(liquido / (1 - n(desconto) / 100)) };
}
// Juros e multa do Noturno: multa única + juros ao mês proporcionais aos dias
export function encargos(valor, dias, cfg) {
  if (dias <= n(cfg.atraso)) return 0;
  return r2(n(valor) * (n(cfg.multa) / 100 + (n(cfg.juros) / 100 / 30) * dias));
}
export const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const somaDias = (d, k) => new Date(Date.parse(d) + k * 864e5).toISOString().slice(0, 10);
export const somaMeses = (d, k) => { const [a, m, dia] = String(d).slice(0, 10).split('-').map(Number); const fim = new Date(Date.UTC(a, m + k, 0)).getUTCDate(); return new Date(Date.UTC(a, m - 1 + k, Math.min(dia, fim))).toISOString().slice(0, 10); };
// Crédito de devolução vale só por um prazo (2 meses, resposta do Wender em 18/12; 0 = sem prazo).
// Recebe as linhas em ordem de data. Cada uso gasta primeiro o crédito mais antigo que ainda valia no dia.
export function creditoValido(linhas, meses, dia) {
  const lotes = []; const ate = (x) => (n(meses) > 0 ? somaMeses(x.data, n(meses)) : '9999-12-31');
  for (const x of linhas) {
    if (n(x.valor) >= 0) { lotes.push({ resta: n(x.valor), vence: ate(x) }); continue; }
    let usa = -n(x.valor);
    for (const l of [...lotes.filter((y) => y.vence >= x.data), ...lotes.filter((y) => y.vence < x.data)]) { const k = Math.min(usa, l.resta); l.resta = r2(l.resta - k); usa = r2(usa - k); }
  }
  const bons = lotes.filter((l) => l.resta > 0 && l.vence >= dia); const soma = (a) => r2(a.reduce((s, l) => s + l.resta, 0));
  return { saldo: soma(bons), vencido: soma(lotes.filter((l) => l.vence < dia)), vence: bons.length && n(meses) > 0 ? bons[0].vence : null };
}

const totalItens = (its) => { let t = 0; for (const i of its || []) { i.total = r2(n(i.qtde) * n(i.valor)); t += i.total; } return r2(t); };
// Desconto da venda e do orçamento é digitado em % (Wender, 22/12/2026); o valor em R$ sai daqui
const descontoPct = (r) => { r.desconto = r2((n(r.total_bruto) * n(r.desconto_pct)) / 100); };
export const CALC = {
  venda(r, s) { r.total_bruto = totalItens(s.itens); descontoPct(r); r.total_liquido = r2(r.total_bruto - n(r.desconto) + n(r.encargos) + n(r.frete) + n(r.outros) + n(r.seguro)); },
  orcamento(r, s) { r.total_bruto = totalItens(s.itens); descontoPct(r); r.total_liquido = r2(r.total_bruto - n(r.desconto) + n(r.encargos)); },
  devolucao(r, s) { r.total = totalItens(s.itens); },
  cotacao(r, s) { r.total = totalItens(s.itens); },
  lista_compra(r, s) { r.total = totalItens(s.itens); },
  nfe(r, s) { r.total_produto = totalItens(s.itens); r.total_nota = r2(r.total_produto - n(r.desconto) + n(r.valor_st) + n(r.frete) + n(r.seguro) + n(r.outros)); },
  transferencia(r, s) { r.total = r2((s.itens || []).reduce((t, i) => t + n(i.qtde) * n(i.valor), 0)); },
  entrada(r, s, cfg = {}) {
    const its = s.itens || []; const prod = its.reduce((t, i) => t + n(i.qtde) * n(i.valor), 0);
    const rateio = n(r.frete_nf) + n(r.frete_pago) + n(r.outros) - n(r.desconto);
    for (const i of its) {
      const parte = prod ? (n(i.qtde) * n(i.valor)) / prod : 0;
      i.frete = n(i.qtde) ? r2((rateio * parte) / n(i.qtde)) : 0;
      // ST: se a nota já trouxe o valor, rateia; senão calcula pela tabela de MVA
      i.st = n(r.valor_st) ? (n(i.qtde) ? r2((n(r.valor_st) * parte) / n(i.qtde)) : 0) : calcST({ valor: i.valor, ipi: i.ipi, frete: i.frete, icms: i.icms, mva: i.mva, aliquota: cfg.icms });
      i.custo = r2(n(i.valor) + n(i.ipi) + i.frete + i.st);
      if (i.lucro === null || i.lucro === undefined || i.lucro === '') i.lucro = n(cfg.lucro);
      if (!i.preco_manual) i.preco = precificar({ custo: i.custo, simples: cfg.simples, despesa: cfg.despesa, comissao: cfg.comissao, lucro: i.lucro, desconto: cfg.desconto_venda }).bruto;
    }
    r.total_produto = r2(prod);
    r.total_nota = r2(prod + its.reduce((t, i) => t + n(i.qtde) * n(i.ipi), 0) + n(r.valor_st) + n(r.frete_nf) + n(r.outros) - n(r.desconto));
  },
};
CALC.nfce = CALC.nfe;
ENT.orcamento.ocultos = ['total_bruto|Total Bruto|dinheiro', 'total_liquido|Total Líquido|dinheiro'].map(campo);

// Preço que vale para o cliente: promoção > price list > revenda > atacado > normal
export function precoPara(p, { revenda, qtde = 1, hoje, lista } = {}) {
  const promo = n(p.promo_preco) > 0 && (!p.promo_ini || p.promo_ini <= hoje) && (!p.promo_fim || p.promo_fim >= hoje);
  const cand = [n(p.preco_loja) || n(p.preco)];
  if (promo) cand.push(n(p.promo_preco));
  if (revenda && n(p.preco_revenda)) cand.push(n(p.preco_revenda));
  if (n(p.atacado_min) && qtde >= n(p.atacado_min) && n(p.atacado_preco)) cand.push(n(p.atacado_preco));
  if (lista) cand.push(lista.preco ? n(lista.preco) : lista.tipo === 'LUCRO SOBRE O CUSTO' && n(p.custo_base) ? r2(n(p.custo_base) * (1 + n(lista.taxa) / 100)) : r2(cand[0] * (1 - n(lista.taxa) / 100)));
  return Math.min(...cand.filter((x) => x > 0), Infinity) === Infinity ? 0 : Math.min(...cand.filter((x) => x > 0));
}

export const camposDe = (e) => [...e.abas.flatMap((a) => a.campos), ...(e.ocultos || [])];
export const CAMPO_EXTRA = { atraso: { n: 'atraso', l: 'Atraso', t: 'inteiro' }, juros: { n: 'juros', l: 'Juros', t: 'dinheiro' }, saldo: { n: 'saldo', l: 'Saldo', t: 'dinheiro' }, situacao: { n: 'situacao', l: 'Situação', t: 'sit' }, id: { n: 'id', l: 'Código', t: 'codigo' }, loja_id: { n: 'loja_id', l: 'Loja', t: 'ref', ref: 'loja' } };
export const campoDe = (e, nome) => camposDe(e).find((c) => c.n === nome) || CAMPO_EXTRA[nome] || { n: nome, l: nome, t: 'texto' };
export const lerCampos = (l) => l.map(campo);

export const CONFIG_PADRAO = {
  multa: 3, juros: 5, atraso: 1, desconto_max: 10, desconto_revenda: 10, credito_meses: 2, whatsapp_dono: '', alertar: 30, texto_nota: 'AGRADECEMOS SUA PREFERENCIA. VOLTE SEMPRE',
  icms: 19, simples: 10.75, despesa: 18, comissao: 0, lucro: 5, desconto_venda: 5, forma_custo: 'MEDIO',
  bloquear_negativo: true, bloquear_lucro_min: true, vendedor_cadastra_cliente: true, alterar_preco_venda: true, gerar_separacao: true, exigir_conferencia: false, estoquista_entrada: true, entrada_preco_max: 30, bloquear_limite: true,
  prox_nfe: 379, serie_nfe: 1, prox_nfce: 0, serie_nfce: 1, prox_nfe_teste: 1, prox_nfce_teste: 1,
  // Reforma tributária: alíquotas de teste, só valem para nota de 2026. Em 2027 as fases estão em sefaz/xml.js (fasesIBS).
  enviar_ibscbs: true, ibs_uf: 0.1, ibs_mun: 0, cbs: 0.9,
  boleto_banco: '237 - BRADESCO', boleto_carteira: '09 - REGISTRADA', boleto_layout: 'CNAB 400', boleto_instrucao: 'PROTESTAR APOS 10 DIAS DO VENCIMENTO', boleto_baixar: 150,
  // Dados do banco e do Pix: a loja preenche no dia da instalação (não ficam no código)
  boleto_codigo_empresa: '', boleto_agencia: '', boleto_conta: '', boleto_conta_dv: '', boleto_protesto: 0, prox_remessa: 0, prox_nosso_numero: 0,
  pix_chave: '', pix_nome: 'CP DISTRIBUIDORA', pix_cidade: 'XINGUARA',
  regime_ibscbs: 'SIMPLES (IBS/CBS NO DAS)', aliq_sn: 0, trib_fed: 6.3175, trib_est: 3.1825, trib_mun: 0, credito_sn: 0, texto_credito_sn: true, contabil_dia: 10,
  etiqueta_larg: 50, etiqueta_alt: 30, etiqueta_colunas: 2, etiqueta_vao: 3, etiqueta_margem: 2, papel: '80mm',
};
export const CONFIG_ROTULO = {
  Financeiro: [['multa', 'Multa por atraso %', 'num'], ['juros', 'Juros ao mês %', 'num'], ['atraso', 'Dias de tolerância', 'num'], ['desconto_max', 'Desconto máximo %', 'num'], ['desconto_revenda', 'Desconto máximo para cliente de revenda %', 'num'], ['credito_meses', 'Crédito de devolução vale por quantos meses (0 = sem prazo)', 'num'], ['whatsapp_dono', 'WhatsApp do dono (pedido de liberação de desconto)', 'texto'], ['alertar', 'Alertar com quantos dias', 'num'], ['bloquear_limite', 'Bloquear venda acima do limite de crédito', 'bool']],
  'Preço e tributação': [['icms', 'ICMS interno % (usado na ST)', 'num'], ['simples', 'Simples Nacional %', 'num'], ['despesa', 'Despesas fixas %', 'num'], ['comissao', 'Comissão %', 'num'], ['lucro', 'Lucro líquido padrão %', 'num'], ['desconto_venda', 'Desconto já embutido no preço %', 'num'], ['forma_custo', 'Forma de custo', 'sel:MEDIO,ULTIMA ENTRADA']],
  'Regras da loja': [['bloquear_negativo', 'Não deixar o estoque ficar negativo', 'bool'], ['bloquear_lucro_min', 'Bloquear preço menor que o lucro mínimo', 'bool'], ['alterar_preco_venda', 'Pode alterar o preço na venda', 'bool'], ['vendedor_cadastra_cliente', 'Vendedor pode cadastrar cliente', 'bool'], ['gerar_separacao', 'Mandar a venda para a separação ao baixar', 'bool'], ['exigir_conferencia', 'Exigir conferência antes de dar entrada na nota', 'bool'], ['estoquista_entrada', 'Estoquista dá entrada na nota sozinho quando tudo bate', 'bool'], ['entrada_preco_max', 'Entrada: chamar o administrador se o preço mudar mais de % (0 = nunca)', 'num']],
  Fiscal: [['serie_nfe', 'Série NF-e', 'num'], ['prox_nfe', 'Próxima NF-e', 'num'], ['serie_nfce', 'Série NFC-e', 'num'], ['prox_nfce', 'Próxima NFC-e (preencher no dia da virada)', 'num'], ['texto_nota', 'Texto da nota e do cupom', 'texto'], ['enviar_ibscbs', 'Mandar IBS/CBS na nota', 'bool'], ['ibs_uf', 'IBS do estado % (só notas de 2026)', 'num'], ['ibs_mun', 'IBS do município % (só notas de 2026)', 'num'], ['cbs', 'CBS % (só notas de 2026)', 'num'],
    ['regime_ibscbs', 'IBS/CBS a partir de 2027', 'sel:SIMPLES (IBS/CBS NO DAS),REGIME REGULAR (HIBRIDO)'], ['aliq_sn', 'Alíquota do Simples no mês % (a contadora informa; vale para o IBS/CBS a partir de 03/2027; 0 = usa o Simples de Preço e tributação)', 'num'], ['trib_fed', 'Tributos aproximados na nota: federal %', 'num'], ['trib_est', 'Tributos aproximados na nota: estadual %', 'num'], ['trib_mun', 'Tributos aproximados na nota: municipal %', 'num'], ['credito_sn', 'Crédito de ICMS do Simples % (a contadora informa todo mês)', 'num'], ['texto_credito_sn', 'Pôr o texto do crédito de ICMS na NF-e para empresa', 'bool'], ['contabil_dia', 'Dia do mês do pacote da contadora', 'num']],
  Boleto: [['boleto_banco', 'Banco', 'texto'], ['boleto_carteira', 'Carteira', 'texto'], ['boleto_layout', 'Layout', 'texto'], ['boleto_instrucao', 'Instrução', 'texto'], ['boleto_baixar', 'Baixar após (dias)', 'num'],
    ['boleto_codigo_empresa', 'Código da empresa no Bradesco', 'texto'], ['boleto_agencia', 'Agência (sem dígito)', 'texto'], ['boleto_conta', 'Conta (sem dígito)', 'texto'], ['boleto_conta_dv', 'Dígito da conta', 'texto'], ['boleto_protesto', 'O banco protesta sozinho após (dias, 0 = não)', 'num'], ['prox_remessa', 'Próxima remessa nº (continuar a do Noturno)', 'num'], ['prox_nosso_numero', 'Próximo nosso número (acima do último do Noturno)', 'num']],
  Pix: [['pix_chave', 'Chave Pix (CNPJ, e-mail, telefone ou aleatória)', 'texto'], ['pix_nome', 'Nome que aparece no Pix', 'texto'], ['pix_cidade', 'Cidade', 'texto']],
  Impressão: [['papel', 'Papel do cupom', 'sel:80mm,58mm,A4'], ['etiqueta_larg', 'Etiqueta: largura mm', 'num'], ['etiqueta_alt', 'Etiqueta: altura mm', 'num'], ['etiqueta_colunas', 'Etiqueta: quantas por linha', 'num'], ['etiqueta_vao', 'Etiqueta: espaço entre as colunas mm', 'num'], ['etiqueta_margem', 'Etiqueta: beirada do papel de cada lado mm', 'num']],
};
