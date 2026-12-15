# Atalhos e posição das coisas no Noturno (lido em 15/12/2026)

Regra: o sistema novo tem que ter **os mesmos menus, na mesma ordem, com os mesmos botões e os mesmos atalhos**.
Lido nas dicas (tooltip) de cada botão, só passando o mouse.

## Abas do menu principal (nessa ordem)
Sistema · Vendas · Serviço · Estoque · Almoxarifado · Compra · Financeiro · Frota · Pessoal · EspaçoN
(A CP não usa Serviço, Almoxarifado, Frota e EspaçoN.)

## Vendas
| Botão | Atalho | Dica |
|---|---|---|
| Cliente | **Ctrl+C** | Cadastro de cliente |
| Orçamento | **Ctrl+O** | Orçamento de produto |
| Venda | **Ctrl+V** | Vendas de produto |
| Entrega | **Ctrl+Alt+E** | Controle de entrega |
| Frente de Caixa | **Ctrl+X** | Controle de pedidos em aberto |
| Devolução | **Ctrl+D** | |
| NF-e | **Ctrl+N** | Nota fiscal eletrônica |
| NFC-e | **Ctrl+Alt+C** | Nota fiscal consumidor eletrônica |
| MDF-e | – | |
| Certificado | – | Selecionar o certificado digital |
| Comissão | – | Comissão de vendedor |
| Expedição | – | Expedição / Pacote |
| Fechamento | – | Imprime Redução Z |
| ZW | – | |
Grupos: Movimento (Cliente → Devolução) · DF-e (NF-e, NFC-e, MDF-e, Certificado) · Auxiliar (Comissão → ZW).

## Estoque
| Botão | Atalho | Dica |
|---|---|---|
| Produto | **Ctrl+P** | Cadastro de produto |
| Kit | **Ctrl+K** | Kit de produtos |
| Price List | **Ctrl+Alt+P** | Tabela de preço especial |
| Grupo | **Ctrl+G** | Cadastro de grupo |
| Sub-Grupo | **Ctrl+Alt+G** | Cadastro de subgrupo |
| Marca | **Ctrl+M** | Cadastro de marca |
| Diversos | – | |
| Acerto | **Ctrl+A** | Acerto de estoque |
| Balanço | **Ctrl+B** | Conferência do estoque |
| Consignação | – | (abre submenu: Acerto, Cadastro) |
| Reserva | **Ctrl+R** | Reserva de produto |
| Transferência | **Ctrl+T** | Transferência de produto |
| Ajustar Preço | – | Ajustar preço dos produtos |
| Etiqueta | submenu: Matricial **Ctrl+Alt+T**, Térmica | |
| Locar produto | **Ctrl+Alt+L** | Marcar endereço (locação) do produto |
| Stock | – | Controle de separação |
| Diversos | – | |
Grupos: Cadastros (Produto, Kit, Price List) · Complemento (Grupo → Diversos) · Movimento (Acerto → Transferência) ·
Manutenção (Ajustar Preço → Diversos).

## Compra
| Botão | Atalho | Dica |
|---|---|---|
| Fornecedor | **Ctrl+F** | Cadastro de fornecedor |
| Entrada | **Ctrl+E** | Entrada de nota fiscal de compra |
| Cotação | – | Cotação de preço |
| Lista de Compra | **Ctrl+L** | Montar lista de compra |
| Reposição | – | Relatório de reposição de estoque |
| Download XML | – | Monitora emissão de NF-e para o CNPJ |
| PrintDANFE | – | Gerar DANFE de NF-e |
Grupos: Reposição (Fornecedor → Reposição) · Auxiliar (Download XML, PrintDANFE).

## Financeiro
| Botão | Atalho | Dica |
|---|---|---|
| Caixa | **F2** | Fluxo de caixa |
| Cheque | **F9** | Controle de cheque da empresa |
| Pagamento | **F7** | Contas a pagar |
| Recebimento | **F8** | Contas a receber |
| Cobrança | – | Gerenciamento de cobranças |
| Duplicata | – | Emissão de duplicata mercantil |
| Recibo | **F3** | Emissão de recibo avulso |
| Requisição | **F10** | Emissão de requisição |
| Diversos | – | Carregar medição, Correios, Crédito CF, Dashboard, Mapa financeiro, Receitas x Despesas |
| Conta | – | Cadastro de conta movimento |
| Centro de Custo | – | Cadastro de centro de custo |
| Conta Patrimônio | – | Cadastro de conta patrimônio |
| Operador | – | Cadastro de operador de caixa |
| Diversos | – | Banco, Classificação de conta, Forma de pagamento, Tipo de documento |
Grupos: Movimento (Caixa → Recebimento) · Ferramentas (Cobrança → Diversos) · Cadastros (Conta → Diversos).

## Sistema (menu suspenso, sem atalhos)
Coluna esquerda: Agenda de Compromisso, Agenda Telefônica, Cadastro de Usuário, Configurações do Sistema,
Configurar porta serial, Diversos ▸, Empresa, Meu Computador, Perfil de usuário, Registro do Sistema, Escrituração Fiscal ▸,
Registro de Ações ▸. Coluna Ferramentas: Calculadora, Calendário, Database Manager, E-mail Express, Registrar DLL.
Rodapé: botões **Sair**, **Logoff**, **Login**.

## Dentro das telas (igual em todas)
- Abas no topo: **1.Busca · 2.Cadastro · 3.Relatório · 4.Gráfico** (algumas têm Resumo, Conferência, Mapa…).
  Dentro do Cadastro, sub-abas numeradas seguindo (ex.: produto 5.Principal, 6.Adicional, 7.Similar, 8.Preço, 9.Movimento,
  Histórico, Série, Composição, Marketplace; venda 5.Dados Principais, 6.Dados Adicionais, 7.Produto).
- Busca: campo "Parâmetro para pesquisa", datas inicial/final, Situação, botões **Pesquisar** e **Incluir**.
  **Enter** no campo pesquisa. **Duplo clique** na linha abre o cadastro. Rodapé "N registros listados. Rolagem para carregar mais."
- Barra de botões embaixo: **Novo (Insert)** · **Modificar (Home)** · Gravar · Abortar · **Apagar / Cancelar (Delete)** ·
  Imprimir (visualizar impressão) · botões extras da tela (ex.: Baixar, Rebrir, Entrega) · **Sair (Esc)**.
  Gravar e Abortar só acendem em edição (atalho deles não aparece com o botão apagado – conferir depois).
- Na venda: botões Orçamento, **Infor** (mostra custo/margens do pedido ao passar o mouse), **Price List**, Encargos;
  "Entrega" = carregar venda para programação de entrega.
- Cores na busca de produto: estoque normal, zerado, abaixo do mínimo, acima do máximo, promoção.
- Barra de status embaixo: tela aberta, usuário logado, aviso de licença, nome do computador.
