# Telas do Noturno (levantamento no servidor, 15/12/2026)

Noturno ERP Cloud v.2026.12.03.02 – ADVANCED x64. Usuário de login: "TESTE DE API". Rodapé: "Chave de liberação vence em 21 dia(s)".
Avisos que aparecem sozinhos no canto: **SpyNF-e** ("NF-e de compra emitida para seu CNPJ – clique para ler o lote")
e **Contas a Receber** ("existem R$ … débito(s) a receber vencendo hoje").

## Padrão de todas as janelas
Toda tela de cadastro/movimento tem 4 abas:
1. **Busca** – parâmetro de pesquisa (texto), filtros (datas, situação), botões Pesquisar e Incluir, grade de resultados e total.
2. **Cadastro** – o formulário; barra de botões embaixo: **Novo, Modificar, Gravar, Abortar, Cancelar, Imprimir, Baixar, Reabrir, Entrega, Sair**.
3. **Relatório** – filtros obrigatórios (*) + botões **Visualizar, E-mail, ToChat (WhatsApp), Excel, Macro, Stop**.
4. **Gráfico** – "Gerar gráfico por" + período + tipo (Pizza, Barra, Linha) + Imprimir.

## Menu (abas do topo)
Sistema · Vendas · Serviço · Estoque · Almoxarifado · Compra · Financeiro · Frota · Pessoal · EspaçoN

### Mapa completo dos botões (faixa de cada aba)
| Aba | Grupo | Botões |
|---|---|---|
| **Sistema** (menu suspenso) | – | Agenda de Compromisso, Agenda Telefônica, Cadastro de Usuário, Configurações do Sistema, Configurar porta serial, Diversos ▸, Empresa, Meu Computador, Perfil de usuário, Registro do Sistema, Escrituração Fiscal ▸, Registro de Ações ▸; rodapé Sair, Logoff, Login |
| Sistema › Diversos | – | Cidade, Contador, Feriados, Estado, Exportar VCard, País, Recover Image, Seguimento, Supervisor |
| Sistema › Escrituração Fiscal | – | Sintegra, SPED PIS/Cofins, SPED Fiscal |
| Sistema › Registro de Ações | – | Supervisor, Usuário (log de ações) |
| Sistema › Ferramentas | – | Calculadora, Calendário, Database Manager, E-Mail Express, Registrar DLL |
| **Vendas** | Movimentos | Cliente, Orçamento, Venda, Entrega, Frente de Caixa, Devolução |
| | DF-e | NF-e, NFC-e, MDF-e, Certificado |
| | Auxiliar | Comissão, Expedição, Fechamento, ZW |
| **Serviço** | Cadastros | Grupo, Tipo, Serviço |
| | Movimentos | Orçamento, Ordem de Serviço, NFS-e |
| | Controle | Agendamento, Atendimento |
| | Auxiliar | Ajustar Preços, Comissão |
| **Estoque** | Cadastros | Produto, Kit, Price List |
| | Complemento | Grupo, Sub-Grupo, Marca, Diversos |
| | Movimento | Acerto, Balanço, Consignação, Reserva, Transferência |
| | Manutenção | Ajustar Preço, Etiqueta, Locar produto, Stock (Stock Manager), Diversos |
| **Almoxarifado** | Cadastros | Grupo, Marca |
| | Ferramentas | Ferramenta, Entrada, Saída |
| | Insumos | Insumo, Entrada, Saída |
| **Compra** | – | Fornecedor |
| | Reposição | Entrada, Cotação, Lista de Compra, Reposição |
| | Auxiliar | Download XML, PrintDANFE |
| **Financeiro** | Movimento | Caixa, Cheque, Pagamento, Recebimento |
| | Ferramentas | Cobrança, Duplicata, Recibo, Requisição, Diversos |
| | Cadastros | Conta, Centro de Custo, Conta Patrimônio, Operador, Diversos |
| **Frota** | Cadastros | Veículo, Combustível, Entrada de Combustível |
| | Movimento | Abastecimento, Troca de Óleo, Manutenção |
| **Pessoal** | Cadastros | Funcionário, Departamento |
| | Movimento | Conta corrente, Entrega de Uniforme / EPI |
| **EspaçoN** | – | Ajuda, Portal, Suporte |

### Vendas
Faixa: **Movimentos**: Cliente, Orçamento, Venda, Entrega, Frente de Caixa, Devolução · **DF-e**: NF-e, NFC-e, MDF-e, Certificado ·
**Auxiliar**: Comissão, Expedição, Fechamento, ZW.

#### Vendas › Venda (Venda no Balcão)
- Busca: parâmetro, Data inicial/final, Situação (ex.: EM ABERTO); colunas Código, Data, Razão Social, Nome Fantasia, Total Líquido, NF, CF.
- Cadastro › 5.Dados Principais: Código (9 dígitos), Data, Razão Social (cliente, com busca "…"), Vendedor, Forma de Pagamento,
  Desconto, Observação/Complemento; botões Orçamento, Infor, **Price List**; campos Data Fechamento, Encargos, Nota Fiscal;
  quadros **Total Bruto** e **Total Líquido**.
- Cadastro › 6.Dados Adicionais: Tipo Frete, Frete, Outros, Seguro, Transportadora, Volume KG, QTDE Volume, Peso KG,
  Abatimento, Ordem Compra, Placa, KM, Capacidade.
- 7.Produto: Código (busca), Referência, Descrição, QTDE, Valor (com "…"), Total, Itens; grade Código, Referência, Descrição,
  QTDE, UND, Valor, Total, Pedido.
- Relatório: Tipo (ANALITICO…), Filtrar por (BAIXA…), Ordenar por (CLIENTE…), Agrupar por (CLIENTE…), Sub-total,
  Tipo de pedido (VENDA BALCAO…), Pessoa, Faturado, Conferido, Situação (BAIXADO…), datas, cliente, vendedor,
  forma de pagamento, cidade, seguimento, tipo de serviço, placa.
- Gráfico: "Demonstrativo gráfico de pedido", gerar por FORMA DE PAGTO (e outros), período, pizza/barra/linha.

#### Vendas › Frente de Caixa ("F5 – Atualizar")
Tela do caixa que recebe as vendas lançadas no balcão: lista **Pedidos em aberto [qtd] [R$ total]** (Código, Data, Hora,
Cliente – ex. "*** CLIENTE CONSUMIDOR ***", Placa, Veículo); ao selecionar mostra **Venda Balcão nº, Total, Desconto, A Pagar**
e a forma (ex. VENDA DINHEIRO); grade "Itens do pedido selecionado" (Código, Descrição, QTDE, Valor, Total).
Rodapé: Operador, **F4-Gaveta** (abre gaveta), **F11-Localizar**, **F12-Calculadora**, **End-Baixar** (recebe/fecha a venda), Saldo.
Avisos: "Certificado digital vence em 101 dia(s)" e aviso legal sobre faturar nota.
→ Fluxo: vendedor lança a venda (Venda no Balcão) → ela cai na fila do caixa → caixa baixa (End) → vira separação/expedição.

#### Vendas › Expedição ("Expedição – Pacote")
Busca: parâmetro, datas; colunas TP.Doc, Docto, Data, Nome, **Conferencista**.
Cadastro: Data, Tipo Documento, Documento, Conferencista; 6.Produto: **Código Barras** (bipa), Descrição, QTDE, Itens;
grade Código, Referência, Descrição, UND/QTDE, Marca; Aplicação/Complemento. Botões Novo, Gravar, Abortar, **Entrega**.

#### Vendas › Fechamento ("RZ – Fechamento")
Data inicial/final + "Gerar RZ" (redução Z / fechamento do período).

#### Vendas › NF-e (Nota Fiscal)
Busca: parâmetro, datas, Situação (EM ABERTO); colunas Código, Emissão, Razão Social, Total produto, Total nota, Situação.
Cadastro com abas: 5.Dados (Código, Emissão, CFOP, Código OP, Local OP, Forma pagto, Desconto, Chave de acesso, Protocolo
autorização/cancelamento, Observação; botões **Vendas** e **O.S** para importar), 6.Destinatário, 7.Totais, 8.Fatura,
9.Transporte, Adicional, **CC-e** (carta de correção), Exterior, Configurações. Itens: Código, Descrição, CST, NCM, CFOP, QTDE,
UND, Valor, Total. Botões Novo, **Importar**, Modificar, Gravar, Abortar, Apagar, **Enviar** (SEFAZ), Imprimir, Cancelar, **Inutilizar**.

#### Vendas › Cliente (Cadastro de Cliente)
Abas: 1.Busca, 2.Cadastro, 3.Relatório, 4.Gráfico, **5.Mapa** (localização dos clientes).
Busca: Empresa, parâmetro (código, razão social, fantasia…), Situação (ATIVO); colunas Código, Razão Social, Nome Fantasia, CNPJ/CPF, Telefone.
Cadastro › 5.Dados Principais: Código, Razão Social, Nome Fantasia, Tipo, CNPJ/CPF (com consulta "…"), Insc. Estadual (RG),
Insc. Municipal, Suframa, Tributar, ISS, Retenção, CRT, Endereço (com busca), Nº, Complemento, Bairro, Cidade, UF, CEP (com busca),
Celular, Telefone fixo, Fax, Nome do contato, E-mail, Nascimento, Nome da mãe, Nome do pai, Naturalidade, UF,
**Limite (crédito), Atraso (dias tolerados), Dia Pagto, Forma Pagto, Seguimento**, Situação, Observação.
Sub-abas: 6.Dados Adicionais, 7.Sócios, 8.Avalista, 9.Controle de Cheque, 10.Histórico, (mais à direita).
Botões: Novo, Modificar, Gravar, Abortar, Apagar, Imprimir, Sair.

### Estoque › Produto (Cadastro de Produto) – a tela mais importante
**1.Busca**
- Empresa (combo, multi-loja), Ordem (Descrição…), "Do Maior", Parâmetro para pesquisa (obrigatório; busca em
  código, referência, descrição e código de barras; destaca em azul o trecho achado), "Avançado", "Inativo", Pesquisar, Incluir.
- Legenda de cores da linha: **preto = estoque normal, vermelho = estoque zerado, rosa = abaixo do mínimo,
  verde = acima do máximo, azul = promoção**.
- Colunas: Código (6 dígitos, ex. 003280), Ref. Original, Ref. Paralela, Descrição, Preço Venda, Estoque, Preço Final.
- Rodapé ao selecionar: título grande "código ref descrição", Aplicação/Complemento, **Marca, Locação (ex. 35-01-A-06),
  Estoque, Reserva, Disponível**. Barra: "24 registros listados. Rolagem para carregar mais." (paginação por rolagem), Filtro, Total R$.

**2.Cadastro › 5.Principal**
- Especificações: Código, Referência Original, Referência Paralela, Descrição, Código Barras, Marca, Grupo, Sub-Grupo, Fabricante.
- Custo: Inicial, Frete, **Entrada** (custo+frete+impostos), **Base**.
- Preços Balcão: **Lucro %** (ex. 63,1695), **Preço** (36,86), Desconto (SIM/NÃO). Preço = Base × (1+Lucro%).
- Estoque: Locação, UND, QTDE UND, Mínimo, Máximo, "Miudeza" (check), **Disponível**.
- Tributação: Descrição/NCM (ex. 102-33074900), Origem, ICMS, ST, IPI, Deduções, Outros, **IBS, CBS** (reforma), PIS, COFINS.
- Configurações: CTRL (controla estoque), Fixo, Série, Faturar, Conversão, Comissão.
- Aplicação/Complemento (texto livre).
- Botões: Novo, Modificar, Gravar, Abortar, Apagar + faixa "Atualize o produto com fotos em alta qualidade".

**6.Adicional**: Lucro Mín., Peso, Balança, Repor, Comissionar, Altura/Largura/Espessura, Vida útil, Ativo;
Garantia (sim/não, tipo DIA, tempo); Sucata (valor, saldo); Marketplace (desconto, acréscimo, ativo, novo);
**Grade** (grade, descrição, detalhe, estoque); **4 fotos** (Foto 01–04) + "Carregar do Mercado Livre".

**7.Similar**: produtos similares/equivalentes.

**8.Preço**: Preços Atacado (desconto, quantidade mínima, lucro, preço venda); **Preço Promoção** (valor, início, fim,
desconto, lucro); Preços Balcão (custo base, preço venda, lucro); **Price List** (tabelas de preço: nome, OP, taxa %, preço).

**9.Movimento**: abas laterais Compra, Transferência, Venda, Manutenção, Acerto, Devolução, Balanço – grade Código, Data,
Razão Social, Placa, Veículo, Qtde, Vlr líquido, Vlr total, Custo base; resumo "QTDE movimento / soma QTDE / soma total";
filtros fornecedor, datas, situação.

**Histórico** (indicadores do produto): Estoque, Estoque máx/mín, Custo estoque, Custo base, Preço estoque, Impacto estoque,
Total vendas, Custo vendas, Lucro %, Maior/Menor/Média/Última venda, Tempo sem vender, Total compra, Maior/Menor/Média compra,
Tempo sem comprar, Impacto grupo, Impacto faturamento, **Data cadastro**. Botão Imprimir.

**7.Similar**: grade Inverso, Código, Ref. Original, Descrição, Preço Venda, Estoque, Marca.
**Série**: "Controle de Nº de Série" – Docto, Emissão, Cliente, Qtde, Nº de Série, Tipo.
**Composição**: insumo, marca, UND, QTDE, Vlr custo, Custo total; grade "Itens da Composição" (código, insumo, marca, QTDE,
UND, Vlr custo, Conversão, Custo total); "Usar KIT na industrialização/Montagem".
### Estoque › Stock (menu: Manager, Separação)
**Stock Manager** – rodapé comum: Empresa, Data inicial, Data final, Atualizar.
- **1.Stockometro**: círculos com contadores – Separação, Expedição, Conferência, Balanço (no PC do Wender: "9 de 29"),
  Devolução, Demonstração, **Reservas** (círculo grande verde); barra "Estoquista" com número.
  (No servidor hoje tudo 0; na foto do PC do Wender: Separação 14, Expedição 14, Balanço 9 de 29.)
- **2.Stockboard** (painéis de desempenho, com sub-abas):
  - Separação – "Análise de Separações": cartões Separações, Itens, **Tempo médio**, destaque (medalha = melhor estoquista);
    círculos Fila, Processo, Concluído, Entregue, Cancelado; % de conclusão; divisão Pedido × Transferência; cronômetro.
  - Expedição – "Análise de Expedições": Expedições, Itens, Tempo médio; Fila, Processo, Entregue, Cancelado; %;
    Pedido × Devolução × Transferência.
  - Conferência – "Análise de Conferências" (entrada de mercadoria): Conferências, Itens, Tempo médio; Fila, Processo,
    Concluído, **Locar** (produto a endereçar), Cancelado.
  - Balanço Diário – "Análise de Balanço Diário": Balanços, Itens, (polegar p/ baixo = pior); Fila, Processo, Finalizado;
    **Acertos × Erros**; cartão vermelho **Prejuízo** (R$ das diferenças).
- **3.StockReport**: Loja, Tipo de relatório* (SEPARACAO…), datas, Situação* (FILA…), Descrição do produto, Estoquista, Tipo;
  Visualizar, ToChat, Excel, Macro.
- **4.StockChart**: "Recurso desabilitado" no plano atual.

**Stock › Separação ("Controle de Separação de Produto")** – painel de fila em tempo real: coluna **Estoquista**
(lista de estoquistas, 1 cadastrado hoje), **Na Fila**, **Em andamento** (Número, Duração, Itens, QTDE, Produto);
**Resumo**: Fila, Separação, Duração média (ex. 00:02:32), **Erro Locação** (6), **Erro Estoque**.

### Estoque › Acerto (Acerto de Estoque)
Busca: parâmetro (código, ref. original, ref. paralela ou descrição – obrigatório), datas, Situação (ATIVO);
colunas Data, Código, Ref. Original, Ref. Paralela, Descrição, QTDE, OP, Situação.
Cadastro: Código, Data, **Operação** (entrada/saída), Código Produto, Descrição, QTDE, **Motivo do acerto**, Locação, Situação;
botões Novo, Gravar, Abortar, Baixar.

### Estoque › Balanço
Busca: parâmetro, datas; colunas Código, Data, Motivo.
Cadastro › 5.Dados Principal: Código, Data, **Motivo do balanço**; 6.Produto: Código, Descrição, Estoque, **QTDE Atual** (contada),
Itens; grade Código, Ref. Original, Ref. Paralela, Descrição, Estoque, **Est. Ant.**, Locação. Botões Novo, Gravar, Abortar,
**Ler Dados** (importa contagem de coletor/arquivo).

### Estoque › Transferência (Transferência de Produto) – base para Tucumã
Busca: parâmetro (código, docto ou filial), datas, Situação (EM ABERTO); colunas Código, Data, **Tipo**, **Filial**, Nº Docto, Situação.
Cadastro › 5.Dados Principal: Código, Data, Tipo, Razão Social (filial destino), Nº Docto, Observação; quadros Total Geral e Peso Total.
6.Produto: Código, Descrição, QTDE, **Locação**, Custo base, Itens; grade Código, Ref. Original, Ref. Paralela, Descrição, QTDE, Estoque.
Botões: Novo, Modificar, Gravar, Abortar, Cancelar, Imprimir, **Baixar** (efetiva), Entrega, **Nota** (gera NF de transferência).
→ O Noturno trata a transferência como documento com status (EM ABERTO → BAIXADO) e opção de emitir nota.

### Financeiro › Caixa
Busca: parâmetro, datas, **Operador Caixa**, Situação (ATIVO); colunas Código, C.Id, P.E, P.S, C.C, OP, Data, Valor, Histórico.
Cadastro: Código, Data/Hora, Ocorrência, **Conta Movimento**, Operação, **Patrimônio de Entrada / de Saída** (contas: caixa,
banco…), **Centro de Custo**, Operador (Caixa), Valor, Conta Corrente (funcionário), Placa, Crédito (cliente), Situação, Origem,
Histórico do lançamento; painel **"Saldo Patrimonial atual"** por operador (Mostrar Saldo). Botões: Novo, Modificar, Gravar,
Abortar, Cancelar, Recibo, **Extrato**, **Pix**, Sair.

### Financeiro › Recebimento (Contas a Receber)
Busca: parâmetro, datas, Situação (EM ABERTO); colunas Nº Docto, Emissão, Vencimento, Vlr Original, Atraso, Juros, Haver,
Saldo a pagar, Razão Social; totais Valor, Juros, Total, Baixar.
Cadastro › 5.Dados Principais: Razão Social, Emissão, Nº Docto, **Nosso Número**, Nota Fiscal, Tipo Docto, Vencimento, Dias,
Conta Movimento, Conta Patrimônio, Centro de Custo, Vlr Original, **Faturado?**, **Protestado?**, Custo Protesto, Vendedor,
Observação; "Histórico do Débito": Dias atrasados, Origem, Juros, Haver, **Saldo a pagar**; Dados da Baixa (data/hora,
desconto, pagamento, histórico). Sub-abas: 6.Haver, **7.Junção** (juntar títulos), **8.Boleto**.
Botões: **Parcelar**, Novo, Modificar, Gravar, Abortar, Cancelar, Baixar, **Baixas** (parciais), Estornar, Recibo, **EDI** (remessa banco).
**4.Resumo**: calendário do mês com bolinha vermelha = quantidade de títulos vencendo por dia; ao clicar no dia lista
QTDE, Total, Nome e o total do dia (é o mesmo valor do aviso "Contas a Receber" que aparece ao abrir o sistema).

### Compra › Entrada (Entrada de Produto)
Busca: parâmetro, datas, Situação (EM ABERTO); colunas Razão Social, Fantasia, Emissão, Docto, Total produto, Total nota, Situação, Estoque.
Cadastro › 5.Dados Principal: CFOP, Pedido, Emissão, Entrada, Fornecedor, Nº Docto, Base ST, Valor ST, ICMS, Valor ICMS,
Valor IPI, Outros, Frete NF, Frete pago, DARE/GNRE, Desconto, Pedido, (%), Total produto, Total nota, Origem (LANC.MANUAL / XML).
6.Produto: Código, Descrição, CST, Quantidade, Valor unitário, Valor total, **Lucro** → **Preço Venda** calculado na hora;
mostra Qtde atual, Custo atual, Preço atual, Custo entrada, Custo base, Somado.
Botões: Novo, **NF-e** (importa XML), Modificar, Gravar, Abortar, Imprimir, **Baixar** (entra no estoque), Estornar, **CT-e**,
**Acareação** (confere nota × pedido).
→ Ao dar entrada já se ajusta custo e preço de venda de cada item.

### Financeiro › Pagamento (Contas a Pagar)
Igual ao Contas a Receber: Fornecedor, Emissão, Nº Docto, Nosso Número, Nota Fiscal, Tipo Docto, Vencimento, Dias,
Conta Movimento, Conta Patrimônio, Centro de Custo, Vlr original, Juros R$, Multa %, Protestado?, Custo protesto,
Observação, **PIX copia-e-cola**; Histórico do débito; Dados da baixa. Sub-abas 6.Haver, 7.Junção; aba 4.Resumo (calendário).
Botões: Parcelar, Novo, Modificar, Gravar, Abortar, Cancelar, Baixar, **Multi Baixas**, Estornar, Recibo.

### Sistema › Configurações do Sistema (só olhei, nada alterado)
Abas: 1.Boleto, 2.Carnê, 3.Contas do sistema, 4.Geral, 5.Horários, 6.Serviço, 7.Tributação, 8.Validações (e mais à direita).
- **Geral**: Atraso (dias de tolerância) 1, **Multa 3%**, **Juros 5%**, **Desconto máx. 10%**, Alertar 30, Tipo papel PICOTADO,
  Cópias 1, Notificar cancelamento, PriceList mobile, Texto da nota ("Agradecemos sua preferência. Volte sempre."),
  servidor de chat interno (IP público do servidor, portas 30053/30051 – não registrar o IP aqui).
- **Horários**: fechamento do caixa seg–sex 20:00 / sáb 13:00; expediente seg–sex 08:00–18:00, sáb 08:00–13:00; almoço 12:00–14:00.
- **Tributação**: ICMS alíquota 21%; forma tributo ANTECIPADO; forma lucro NORMAL; **forma de custo MÉDIO**; ISS 5%;
  Reforma Tributária: IBS 0,1%, CBS 0,9%, início cobrança 01/01/27.
- **Validações** (liga/desliga regras): mudar data após horário de expediente; inserir várias quantidades; imprimir referências;
  bloquear alteração/exclusão de item; aceitar item repetido na nota; controlar horários de serviço; exibir valor unitário/detalhes
  no orçamento; exibir notificações sobre o cliente; alteração de QTDE na expedição; expedição de registro em aberto;
  imprimir documento não fiscal; nota promissória; validar celular; **alterar preço de venda**; **ignorar separação em OS**;
  **devolver sem expedir**; gerar financeiro na entrada de nota; validar entrada de nota; bloquear estoque para balanço;
  exigir aplicação na lista de compra; ajustar leitura de EAN de balança; **bloquear preço menor que lucro mínimo**;
  exibir desconto na NF-e; auto estorno transação PIX; **vendedor pode cadastrar cliente**; mostrar custo na pesquisa;
  permitir entrega sem expedição; validar exclusão de item com EAN.
→ No sistema novo isso vira uma tela de "Regras da loja" com os mesmos interruptores.

**Marketplace › Mercado Livre**: Anúncio, Envio, Retirar, Grátis, Desconto, Acréscimo, Vlr mínimo, Ativo, Custo, Categorias,
Atributos (nome, valor, código); botões Confirmar, Remover, Mostrar erros.
