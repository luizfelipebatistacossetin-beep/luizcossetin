# Manual rápido por função

Folhas de uma página para imprimir e treinar: `treinamento.html` (vendedor, caixa, estoque e financeiro).

Os menus, botões e atalhos estão no mesmo lugar do Noturno. A tela inicial é o painel (vendas do dia, contas, estoque baixo).
Atalhos do Financeiro, iguais ao Noturno: **F2** Caixa, **F3** Recibo, **F7** Pagamento, **F8** Recebimento, **F9** Cheque, **F10** Requisição. Na Frente de Caixa: **F4** gaveta, **F11** localizar, **F12** calculadora. Os botões da barra de baixo mostram a tecla de cada um.
O assistente (botão no canto) responde dúvidas e faz buscas: "quanto vendi hoje?", "clientes com conta vencida".

## Administrador (Wender)
- Tudo do sistema. Único que libera desconto acima de 10%, apaga registros e muda Configurações e usuários.
- Sistema › Usuários: criar usuário, escolher o perfil, zerar senha. Só o administrador. Senha com 8 letras ou números, no mínimo. Errou 8 vezes no mesmo aparelho: esperar 5 minutos.
- Se o backup atrasar, aparece um aviso na tela inicial do administrador.
- Sistema › Registro de Ações: quem fez o quê e quando.
- Configurações › Catálogo do site: mostra quando foi o último envio para o site e se deu erro.
- Vendas e contas que vieram do Noturno aparecem nas telas, mas só para consulta.
- Relatórios: vendas, lucro, financeiro, estoque, compras e fiscal.

## Operador de caixa
- **Frente de Caixa**: escolher na lista a venda em aberto (feita pelo vendedor), Baixar, escolher a forma de pagamento, dar troco.
- Venda a prazo: escolher o cliente. Se ele tem conta vencida ou passa do limite, ao baixar o sistema pede a senha do administrador.
- Desconto é em **%** (o sistema mostra quanto dá em reais). Até 10% é livre. Acima disso, ao gravar, o sistema pede o usuário e a senha do supervisor. Se o supervisor não estiver na loja: gravar com o desconto permitido e usar **Pedir liberação** (WhatsApp).
- Recebimento (F8): consultar e lançar conta de cliente. Quem dá baixa é o financeiro (auxiliar administrativo).
- Devolução: pela venda; vira crédito para o cliente ou dinheiro de volta. O crédito vale 2 meses e só esse cliente pode usar. O valor já vem com o desconto da venda. Em dinheiro, sai do caixa só o que o cliente já pagou: o que ele ainda deve daquela venda é abatido.
- NFC-e / NF-e: abrir a partir da venda e clicar em **Enviar**. Recusou: o motivo aparece na tela; corrigir e enviar de novo.
- Relatórios de venda e tela inicial têm duas opções: **descontar** ou **não descontar** as devoluções. A devolução desconta no dia e no vendedor da venda.
- Cada venda tem uma nota só. Fez NFC-e e o cliente quer NF-e: cancele a NFC-e (ou **Estornar**, se passou do prazo) e faça a NF-e.
- Sem internet, a NFC-e sai em **contingência**: imprimir e entregar; o sistema envia sozinho depois. A NF-e espera a internet voltar.
- Cancelar: até 30 minutos na NFC-e e 24 horas na NF-e. Depois disso, **Estornar**.
- Fechar o caixa no fim do dia.

## Vendedor
- Clientes: cadastrar e consultar (limite, contas em aberto).
- **Orçamento**: montar, mandar pelo WhatsApp, virar venda.
- Venda (sem receber), reserva de produto, agenda e telefones.
- **Separar**: manda a venda em aberto para o estoquista antes de faturar, enquanto o cliente decide a forma de pagamento. A tela mostra se está na fila, separando ou separado. Ao baixar, não separa de novo. Se a venda mudar, a mesma separação é acertada.
- Ao escolher um cliente que deve, abre um quadro com o vencido, o total, o limite e cada conta. **Vermelho**: tem conta vencida, passou do limite ou está bloqueado. **Amarelo**: só tem conta a vencer.
- Consultar produto: preço, estoque, local na prateleira.

## Auxiliar administrativo
- Contas a pagar e a receber, cobrança, cheques, caixa e bancos.
- **Boleto Bradesco**: Financeiro › Boleto Bradesco › Gerar remessa, mandar o arquivo pelo Net Empresa e imprimir os boletos (com código de barras). Depois abre o retorno do banco para ver quem pagou. Boleto feito no Noturno não vai de novo na remessa: a segunda via dele sai no Net Empresa.
- Mudou, cancelou ou recebeu por fora um boleto que já foi na remessa: o sistema avisa. O banco continua cobrando até pedir a baixa no Net Empresa.
- Lançou um pagamento errado, mesmo parcial: abrir a conta e clicar em **Estornar**.
- Duplicata impressa sai com o **QR Code do Pix** quando a chave Pix está nas Configurações.
- Escrituração Fiscal: **Gerar o pacote (.zip)** do mês para a contadora (notas, compras, CFOP, ST, inventário, XMLs e Sintegra).
- Relatórios de vendas, financeiro, clientes, compras e fiscal.

## O que comprar (Compra › O que comprar)
- Escolha 30, 60 ou 90 dias. A tela mostra o que vendeu, quanto dura o estoque, o último preço pago, a margem e o motivo de cada sugestão.
- Escolha a marca: as do mesmo fornecedor vêm juntas. Tire no **×** ou use **Incluir outra marca**.
- **Pode incluir**: vende bem e vai faltar logo depois do prazo. Serve para completar o pedido e o frete.
- **Montar pedido** cria um pedido em Compra › Cotação, com a quantidade e o último preço. O produto fica como **Já pedido** até a nota entrar.
- As marcas que vão no mesmo pedido são ligadas no Cadastro de Marca, campo **Compra junto** (mesmo nome = mesmo pedido).

## Estoquista
- Mercadoria que chegou: **Dar entrada na nota** (no celular ou em Compra › Dar entrada na nota). Abre o XML, liga os produtos novos, conta e conclui. ST, frete, custo e preço saem sozinhos. Se a contagem não bater, o NCM não estiver na tabela de ST ou o preço mudar mais de 30%, a nota fica em Compra › Entrada para o administrador, com o motivo escrito. Os limites ficam em Configurações › Regras da loja.
- Acerto, balanço (contagem), transferência entre lojas, endereço na prateleira.
- Câmera do celular: abrir pelo endereço que começa com **https**.
- Etiquetas, entrega de mercadoria, Stock Manager (andamento da separação).

## Gerente de RH
- Funcionários, departamentos, conta corrente do funcionário, uniformes, feriados e recibos.
