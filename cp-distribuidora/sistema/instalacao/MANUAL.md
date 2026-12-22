# Manual rápido por função

Folhas de uma página para imprimir e treinar: `treinamento.html` (vendedor, caixa, estoque e financeiro).

Os menus, botões e atalhos estão no mesmo lugar do Noturno. A tela inicial é o painel (vendas do dia, contas, estoque baixo).
Atalhos do Financeiro, iguais ao Noturno: **F2** Caixa, **F3** Recibo, **F7** Pagamento, **F8** Recebimento, **F9** Cheque, **F10** Requisição. Na Frente de Caixa: **F4** gaveta, **F11** localizar, **F12** calculadora. Os botões da barra de baixo mostram a tecla de cada um.
O assistente (botão no canto) responde dúvidas e faz buscas: "quanto vendi hoje?", "clientes com conta vencida".

## Administrador (Wender)
- Tudo do sistema. Único que libera desconto acima de 10%, apaga registros e muda Configurações e usuários.
- Sistema › Usuários: criar usuário, escolher o perfil, zerar senha.
- Sistema › Registro de Ações: quem fez o quê e quando.
- Configurações › Catálogo do site: mostra quando foi o último envio para o site e se deu erro.
- Vendas e contas que vieram do Noturno aparecem nas telas, mas só para consulta.
- Relatórios: vendas, lucro, financeiro, estoque, compras e fiscal.

## Operador de caixa
- **Frente de Caixa**: escolher na lista a venda em aberto (feita pelo vendedor), Baixar, escolher a forma de pagamento, dar troco.
- Venda a prazo: escolher o cliente. Se ele tem conta vencida ou passa do limite, ao baixar o sistema pede a senha do administrador.
- Desconto é em **%** (o sistema mostra quanto dá em reais). Até 10% é livre. Acima disso, ao gravar, o sistema pede o usuário e a senha do supervisor. Se o supervisor não estiver na loja: gravar com o desconto permitido e usar **Pedir liberação** (WhatsApp).
- Recebimento (F8): consultar e lançar conta de cliente. Quem dá baixa é o financeiro (auxiliar administrativo).
- Devolução: pela venda; vira crédito para o cliente ou dinheiro de volta. O crédito vale 2 meses e só esse cliente pode usar.
- NFC-e / NF-e: abrir a partir da venda e clicar em **Enviar**. Recusou: o motivo aparece na tela; corrigir e enviar de novo.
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
- **Boleto Bradesco**: Financeiro › Boleto Bradesco › Gerar remessa (manda pelo Net Empresa). Depois abre o retorno do banco para ver quem pagou.
- Duplicata impressa sai com o **QR Code do Pix** quando a chave Pix está nas Configurações.
- Escrituração Fiscal: **Gerar o pacote (.zip)** do mês para a contadora (notas, compras, CFOP, ST, inventário, XMLs e Sintegra).
- Relatórios de vendas, financeiro, clientes, compras e fiscal.

## Estoquista
- Mercadoria que chegou: conferir pelo celular (Conferir entrada). A nota é lançada em Compra › Importar XML e baixada pelo administrador.
- Acerto, balanço (contagem), transferência entre lojas, endereço na prateleira.
- Câmera do celular: abrir pelo endereço que começa com **https**.
- Etiquetas, entrega de mercadoria, Stock Manager (o que comprar).

## Gerente de RH
- Funcionários, departamentos, conta corrente do funcionário, uniformes, feriados e recibos.
