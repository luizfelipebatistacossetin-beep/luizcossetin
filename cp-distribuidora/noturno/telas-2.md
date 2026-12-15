# Noturno – segunda visita (15/12/2026, 19:37–19:50, só leitura)

Nada foi gravado, alterado ou impresso. Nomes de clientes/funcionários e dados bancários completos **não** vão para este arquivo.

## API: a chave da ponte não abre o resto
- Testei, só com GET, ~150 tabelas (`tcliente`, `tpedido`, `treceber`, `tusuario`, `tserie`…) com o mesmo `client_id` da ponte:
  **todas deram 401 (não autorizado).** A chave só serve para a consulta `macro/query/apimacro` (produtos).
- Caminhos para tirar o histórico:
  1. **Usuário só de consulta no Noturno** (a loja já disse que pode): a loja digita a senha em `/SistemaService/Login`, a API
     devolve um token e com ele dá para ler as tabelas (só GET).
  2. **Novas macros** (consultas salvas no Noturno, como a `apimacro`) para clientes, vendas, financeiro etc. – feitas pelo
     Brenndo ou com autorização da loja.

## Vendas
- **Orçamento** – usado (10 em aberto em dez/26, ~R$ 16,7 mil). Busca por parâmetro, período e situação (EM ABERTO).
  Ficha: Código, Data, Razão Social, Telefone, Vendedor, Forma de pagamento, Desconto, Observação, botões Price List e Encargos,
  itens (Código, Referência, Descrição, QTDE, UND, Valor, Total). Aba Dados Adicionais: Laudo técnico, Objetos/acessórios,
  Ordem de compra, Observação. Botões: Novo, Modificar, Gravar, Abortar, Apagar, Imprimir, **Faturar** (vira venda).
  Cliente sem cadastro aparece como "CLIENTE CONSUMIDOR".
- **Entrega (Controle de Entrega)** – usado (entregas em aberto, inclusive para Tucumã). Abas Busca, Cadastro, Relatório,
  Resumo, **Conferência**, **Mapa**. Ficha: Código, Emissão, Data a entregar, Nº pedido, Nome do receptor, Celular, Telefone,
  Endereço, Nº, Bairro, Cidade, CEP, **Placa**, **Entregador**, Localizador, Observação, Situação (EM ABERTO), hora de **Saída** e de
  **Entrega**. Itens com Vendido / Entregue / Entregar / Restante (**entrega parcial**). Botões Baixar e Multi Baixas.
  → Já existe romaneio no Noturno: o sistema novo precisa ter isso.
- **Devolução** – Código, Data, Pedido, Cliente, Vendedor, **Motivo**, itens, Total devolvido, botão Nota Fiscal (devolução com nota).
- **NFC-e** – emitida todo dia (100+ em dezembro, números na casa de 1.600). Situações: EM ABERTO, ENVIADO, CANCELADO,
  INUTILIZADO, DENEGADO. Colunas: Código, Emissão, Razão Social, Total produto, Total nota, Conf., Pedido, Situação.
- **Certificado** – um certificado A1 da CP, **válido até 27/03/2027**, instalado no Windows do servidor.
- **Comissão** – não é cadastro: é o **relatório de vendas por vendedor** (período + vendedor; tela, e-mail, ToChat, Excel).

## Estoque
- **Kit** – nenhum kit encontrado na busca (tela: kit + itens que compõem o kit, preço, aplicação).
- **Consignação** – Cadastro (cliente + descrição + produtos com Preço fixo?, Valor consignado, Qtde estoque, Preço venda) e **Acerto**.
- **Reserva de estoque** – tipos: RESERVA, O.S, MANUTENÇÃO, MANUAL, GARANTIA, DEVOLUÇÃO, ESTOQUE(CD), DEMONSTRAÇÃO;
  filtro por entrega.
- **Price List** – tabelas de preço: Código, Descrição, Fixo?, Tipo, **Taxa**, Atualizar?, Observação; produtos com Custo base,
  Taxa, Novo preço, Preço venda; botão **Ajustar preço**. (Base para o "preço de revenda".)

## Compra
- Menu: Fornecedor, Entrada, Cotação, Lista de Compra, Reposição, **Download XML** (baixa as notas de compra emitidas contra o
  CNPJ), PrintDANFE.
- **Cotação** – Fornecedor, Descrição, Observação, itens (Código, Referência, Descrição, Marca, QTDE, UND); Exportar e E-mail.
- **Lista de Compra** – nenhuma em dezembro. Cores: dentro do limite / abaixo do mínimo / acima do máximo / não marcado;
  colunas Ref. original, Ref. paralela, Estoque, Est. máx, Est. mín, QTDE, Valor, Custo base; Imprimir, Exportar, Importar, ToChat.
- **Reposição de estoque** (relatório) – tipos: Todos, **Curva ABC**, Estoque mínimo, Estoque máximo, Nota de compra; ordenar,
  origem (VENDA), filtros marca, grupo, subgrupo, fornecedor, fabricante, locação inicial/final; exporta Excel.

## Financeiro
- Menu: Caixa, Cheque, Pagamento, Recebimento | Cobrança, Duplicata, Recibo, Requisição, Diversos (Carregar medição, Correios,
  Crédito CF, **Dashboard**, **Mapa financeiro**, **Receitas x Despesas**) | Conta, Centro de Custo, Conta Patrimônio, Operador,
  Diversos (Banco, Classificação de conta, **Forma de pagamento**, Tipo de documento).
- **Cheque** – Razão social, Nº cheque, Conta, Banco, Emissão, Vencimento, Valor, Fase; abas Busca, Cadastro, Relatório, Resumo.
- **Cobrança** – controle de cobrança de clientes: cobrador, contato, resumo dos débitos (em aberto, vencido, maior atraso,
  total recebido, último acerto), histórico de contatos com data/hora/tipo/agendamento/situação; botão Carregar cobrança.
- **Conta (plano de contas)** – ~170 contas de ENTRADA/SAÍDA (ajustes, aluguel, aplicação, aporte de capital, brindes…).
- **Formas de pagamento (58 cadastradas)**:
  - Dinheiro (venda dinheiro, recebimento dinheiro, pagamento dinheiro).
  - **Pix**: Banco do Brasil, Bradesco, Stone, QR Code Stone; recebimento Pix Bradesco/Stone; Transferência Bradesco.
  - **Boleto** à vista e a prazo com várias condições: 7, 7/14, 15, 15/30, 15/30/45, 15/30/45/60, 20, 20/40, 20/40/60…,
    30, 30/45, 30/60, 30/60/90, 30/60/90/120, 35/35, 45… (crédito).
  - **Cartão**: Visa, Master, Elo – crédito e débito; cartão crédito/débito avulso.
  - **Cheque** à vista e pré-datado; **Duplicata** (30 e 60 inativas); Crédito CF; Ajuste diversos.
  - Bancos/contas: Bradesco, Banco do Brasil, Itaú, Stone.
  - Ficha: conta de movimento, conta patrimônio (ex.: Banco Stone), tipo (crédito/débito), tipo de documento, sigla, visível,
    exigir cadastro, **qtde de parcelas e dias**, fixo, permitir desconto, desconto, comissão, NSU, código DF-e (meio de pagamento
    da nota), bandeira, CNPJ da operadora.

## Terceira passada (15/12, 20:19–20:21)
- **Etiqueta**: dois tipos, Matricial e **Térmica**. Na térmica: código do produto + QTDE, mostra nome, preço grande e
  o nome "CENTRALSUL" no topo; grade com Código, Cód. barras, Descrição, **Locação** (ex.: 35-01-A-18), Preço venda, Estoque, QTDE.
  Botões Novo, **Nota Fiscal** (puxa os itens de uma nota de compra), "Iniciar na coluna", Imprimir.
  Dois modelos salvos: `ETQ_Configuration.ini` e `ETQ_Configuration02.ini`.
- **Ajustar Preço** (reajuste em massa): ajustar em TODOS / Código / Descrição / Marca / Grupo / Fabricante / Subgrupo /
  Preço custo…; taxa %; operação − / + / =; aplica sobre Preço de custo, Lucro % ou Lucro mínimo %.
- **NF-e**: **série 1**, CSOSN 102, finalidade 1 (normal), emissão normal. **Última NF-e: nº 378 (15/12/2026)**.
  17 NF-e em dezembro (~R$ 9,1 mil), quase todas para oficinas/autopeças. CFOP 5102 e 5403 (ST), CST 500 nos itens com ST.
  Abas da nota: Dados, Destinatário, Totais, Fatura, Transporte, Adicional, **CC-e**, Exterior, Configurações (DIFAL).
  Botões Cancelar e Inutilizar.
- **NFC-e**: **série 1**, números na casa de 1.620. **Atenção: 9 NFC-e de dezembro estão "EM ABERTO" em contingência
  (emitidas offline e ainda não transmitidas à SEFAZ)**, de 03/12 a 14/12, total ~R$ 761. Em contingência a nota tem que ser
  transmitida em até 24 h; avisar a loja para mandar (botão Enviar no Noturno). Nada foi enviado por nós.

## Sistema
- Menu: Agenda de compromisso, Agenda telefônica, Cadastro de usuário, Configurações, Configurar porta serial, Diversos (Cidade,
  **Contador**, Feriados, Estado, Exportar VCard, País, Recover Image, Segmento, Supervisor), Empresa, Meu computador,
  Perfil de usuário, Registro do sistema, **Escrituração fiscal (Sintegra, SPED PIS/Cofins, SPED Fiscal)**, Registro de ações;
  ferramentas Calculadora, Calendário, Database Manager, E-mail Express, Registrar DLL.
- **Usuários** – ~40 logins cadastrados (muitos devem ser antigos; hoje são 6 em uso). Ficha: login, senha, operador de caixa
  (sim/não), tipo de operador (ex.: LIMITADO), acesso remoto, nome do operador, funcionário, empresa, e-mail, **horários** e
  uma grade de permissões por tela: Abrir, Novo, Modificar, Buscar, Apagar, Imprimir, Gráfico, Relatório…
- **Empresa** – só **uma** empresa cadastrada (matriz de Xinguara). **Tucumã ainda não existe no Noturno.**
  CNPJ 65.446.458/0001-14, IE 750933852, CNAE 4530-7/01, **CRT 1 (Simples Nacional)**, IBS/CBS: recolhe, Rua dos Pioneiros 791,
  Centro, Xinguara-PA, CEP 68555-545. Campos para várias lojas: Matriz, Sincronizar dados, consolidação entre lojas
  (preços, débitos, relatórios, reservas).
- **Configurações › Boleto** – banco **237 Bradesco**, carteira **9 – registrada**, cobrança Bradesco, **CNAB 400** na remessa e no
  retorno (pastas `\\financeiro\Remessa` e `\\financeiro\Retorno`), espécie DM, aceite não, baixa em 150 dias, dias corridos,
  instrução "protestar após 10 dias do vencimento". Agência, conta, cedente e convênio estão preenchidos (não copiados aqui).
- **Configurações › Contas do sistema** – conta padrão de cada movimento: caixa de venda e de O.S. = VENDAS; centro de custo
  de venda/O.S./boleto = RECEITAS OPERACIONAIS; entrada de nota = MERCADORIA P/ REVENDA; estornos de entrada e saída;
  pedido a prazo = RECEBIMENTO TRANSF/PIX; caixa de baixa de boleto = ADMINISTRAÇÃO; conta de baixa de boleto =
  RECEBIMENTO BOLETOS BANCÁRIOS.
- **Configurações › Catálogos** – catálogo interno mostra referência, marca, preço, estoque e aplicação; o externo **não mostra
  preço nem estoque**.
- **Configurações › API** – integrações cartão de crédito, Pix, BolePix, AWS, Google, Marketplace, Stone, Zero um Desk:
  **cartão de crédito sem configuração** (Stone não integrada, confere com o que disseram).
- **Configurações › QRCode** – QR para configurar o app de celular (conexão local ou remota).
- **Validações** (já vistas antes) – destaque: "Bloquear preço menor que lucro mínimo", "Auto estorno transação PIX",
  "Permitir entrega sem expedição", "Ignorar separação em OS", "Vendedor pode cadastrar cliente".
