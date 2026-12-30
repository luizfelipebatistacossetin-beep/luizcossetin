# O que ainda falta perguntar para o sistema funcionar 100%

## Contadora (23/12/2026)
- Respondido em 30/12: percentuais da Lei 12.741 (6,3175% e 3,1825%). Falta a lista de MVA do estado.

## Compra e entrada de nota (22/12/2026)
- Wender/contadora: tabela de MVA por NCM. Sem ela, nota que não traz a ST vai para o administrador.
- Respondido em 29/12: ver abaixo.

## Respostas do Wender (29/12/2026)
- **Instalação:** marcada para 06/01/2027, com ele na loja para digitar a senha. Acha que o certificado A1 e a senha estão com ele: confirmar antes.
- **Entrada pelo estoquista:** no começo ele confere; depois que estiver tudo certo, o estoque dá entrada sozinho (Configurações › Regras da loja: começa desligado na instalação).
- **Marcas do pedido da Vonixx:** só Vonixx, Vintex, Zacs e Razux. Já está assim.
- **Quem usa na loja:** financeiro (1), estoque (1) e vendas (2, contando com ele).
- **Nota fiscal e caixa:** quem emite é a outra pessoa de vendas. Perfil Operador de Caixa com Orçamento e Reserva liberados (testado).
- **Bradesco:** sem resposta do gerente. Combinado: no dia da troca vai um boleto só na primeira remessa, para ver se o banco aceita.

## LISTA FINAL (16/12/2026) – é esta que vale
Junta a lista de 15/12 com as perguntas novas de `LICOES-UNIVERSO.md`, sem repetir.

### Wender
```
Equipamentos e rede
1. Qual computador vai ser o servidor? Manda foto da etiqueta dele ou o modelo, e quanto de memória tem. Ele roda mais alguma coisa além do Noturno?
2. Quantos computadores vão usar o sistema? Manda uma lista: onde fica, quem usa e qual impressora sai dele.
3. Todos os computadores estão na mesma internet/roteador, ou tem mais de um roteador?
4. Quantos celulares o estoque usa e são Android ou iPhone?
5. Foto da impressora de cupom e da de etiqueta, com o modelo aparecendo. E foto de uma etiqueta colada na peça: quantas etiquetas tem por linha no rolo?
6. A nota fiscal (DANFE) é impressa em folha A4 ou só na impressora de cupom?

Regras da loja
7. Quem pode dar desconto e até quantos %? Acima disso, quem libera?
8. Quem pode cancelar venda, mexer no estoque e dar baixa em conta?
9. A tela de Comissão do Noturno é usada para quê, se não tem comissão de vendedor?
10. Quem faz as entregas hoje?
11. Querem que o sistema reconheça o Pix pago sozinho, sem conferir na mão?
12. Qual número de WhatsApp vai ser usado para pedido e cobrança automática?

Troca do Noturno
13. ~~Usuário só de consulta~~ **Resolvido (Luiz, 16/12):** usar o usuário do próprio servidor (TESTE DE API), que a loja não usa. No lugar, perguntar: **a chave do Noturno vence em 21 dias: vão renovar? Até quando o Noturno fica liberado?** E: **o Windows do servidor é versão de teste (Evaluation): tem licença para ativar?**
14. Conta vencida muito antiga: até que ano pode ficar fora do sistema novo?
15. Tem orçamento, pedido, entrega ou reserva em aberto no Noturno que precisa continuar no sistema novo?
16. Depois da troca, até quando o Noturno fica liberado para consulta?
17. Quem da loja vai ser o responsável por juntar os pedidos de mudança e falar com a gente?
18. Que horas a loja fecha? (para atualizar o sistema sem atrapalhar)

Tucumã
19. Quantas pessoas vão usar o sistema lá?
20. Lá vai emitir nota pelo CNPJ da filial, com certificado próprio?
21. Lá vai ter impressora de cupom e de etiqueta?
22. Lá também vai fazer o balanço diário pelo celular?
```

### Respostas do Wender (16/12/2026) – perguntas 1 a 7
1. **Servidor:** só serve para o sistema, mais nada. (Modelo e memória ainda não vieram – ver pelo acesso remoto.)
2. **Computadores (5):** 2 de vendas (um com impressora de cupom fiscal, outro com impressora de folha A4), 1 do financeiro (impressora A4), 1 do estoque (impressora de etiqueta) e o servidor.
3. **Rede:** todos na mesma internet.
4. **Celular do estoque:** 1, Android.
5. **Etiqueta:** **não colam etiqueta no produto.** Vai mandar a foto (das impressoras/etiqueta) – ainda não veio.
6. **DANFE:** impressa em folha **A4**.
7. **Desconto:** até **5%** o vendedor dá normal; **acima disso, só o Wender** libera.

Ainda sem resposta: 8 a 22. → respondidas em 17/12 (abaixo).

### Respostas do Wender (17/12/2026) – perguntas 8 a 28
(Nomes de funcionários e o número de WhatsApp ficam fora deste arquivo, que é público. Aqui vai só a função.)
8. **Cancelar venda:** o Wender e o vendedor do caixa. **Mexer no estoque:** o funcionário do estoque. **Baixa de conta:** a funcionária do financeiro.
9. **Tela de Comissão:** não serve para nada → tirar do menu.
10. **Entregas:** quem faz é o funcionário do estoque.
11. **Pix:** sim, querem que o sistema reconheça o Pix pago sozinho (depende da API do Bradesco).
12. **WhatsApp para pedido e cobrança:** o número do financeiro (guardado fora do repositório).
13. **Chave do Noturno:** "provavelmente" vão renovar. **Windows de teste no servidor:** não sabe, vai verificar.
14. **Conta vencida antiga:** não entendeu → perguntar de outro jeito (ver 30).
15. **Orçamento/pedido/entrega/reserva em aberto para levar:** não tem.
16. **Noturno liberado para consulta depois da troca:** um mês, no máximo.
17. **Quem junta os pedidos de mudança:** o Wender ou o vendedor do caixa.
18. **Loja fecha:** 18h. (Atualizar o sistema depois das 18h.)
19. **Tucumã – usuários:** 1 pessoa.
20. **Tucumã – nota pela filial com certificado próprio:** não.
21. **Tucumã – impressora de cupom e etiqueta:** vai verificar.
22. **Tucumã – balanço diário pelo celular:** sim.
23. **Etiqueta:** de prateleira, e do produto quando ele não tem código de barras.
24. Fotos/modelos das impressoras: ainda não vieram.
25. **NFC-e:** só o computador de vendas do caixa emite.
26. **Desconto acima de 5%:** liberar por aviso no WhatsApp do Wender.
27. **5% vale para todos** os produtos e clientes; **para revenda o desconto é maior.**
28. **Financeiro:** imprime também (boleto e DANFE).
29. Modelo e memória do servidor: ainda não veio.

### O que muda no sistema com essas respostas
- Perfis: cancelar venda só administrador e o vendedor do caixa; acerto/balanço/transferência no perfil do estoque; baixa de conta no perfil do financeiro.
- Tirar **Comissão** do menu.
- Entregador padrão = funcionário do estoque.
- Pedido de liberação de desconto acima de 5% vai por **WhatsApp para o Wender** (aprovar por link/código).
- Limite de desconto maior para cliente marcado como **revenda** (falta o %: ver 31).
- NFC-e liberada só no computador do caixa.
- Etiqueta: modelos de **prateleira** e de **produto sem código de barras**.
- Tucumã: sem nota própria → só movimento interno de estoque (como já planejado), 1 usuário, balanço pelo celular.
- Virada: não precisa migrar orçamento/pedido/entrega/reserva em aberto; Noturno só para consulta por até 1 mês; atualizações depois das 18h.

**Feito no sistema em 17/12/2026:** perfis (cancelar venda virou permissão própria: administrador e operador de caixa), Comissão saiu do menu (entrou Liberação de desconto), entrega já vem com o funcionário marcado como entregador, desconto de revenda é uma configuração (Financeiro › "Desconto máximo para cliente de revenda", começa em 5% até o Wender responder a 31), pedido de liberação pelo WhatsApp do dono com código de 6 dígitos gerado no celular (página /liberar.html; a chave fica em Configurações › Liberação de desconto e o número do WhatsApp em Configurações › Financeiro, preenchido no dia da instalação), NFC-e só no computador marcado como caixa (Configurações › Este computador) e etiqueta com os modelos Prateleira e Produto sem código de barras.

### Perguntas para o Wender e para o Bradesco (18/12/2026) – 1 a 10 respondidas, menos a 4
```
1. A chave do Noturno vence por volta de 06/01/2027. Vocês vão renovar?
2. O Windows do servidor é versão de teste e vence por volta de 10/02/2027. Quem vai comprar a licença?
3. Vocês usam MDF-e (manifesto de carga) hoje? É o documento que acompanha a mercadoria quando sai em carro próprio para outra cidade.
4. Manda foto ou modelo das impressoras: a de cupom, as duas A4 e a de etiqueta. E o tamanho da etiqueta.
5. Em Tucumã vai ter impressora de cupom e de etiqueta?
6. Quando vender em Tucumã, a nota sai pelo CNPJ daqui ou lá não emite nota?
7. Conta a receber vencida há muitos anos: levar todas para o sistema novo ou só de um ano para cá? Qual ano?
8. Para revenda, o desconto vai até quantos %? Acima disso também é só você que libera?
9. Crédito de devolução do cliente: tem prazo para usar? Outra pessoa pode usar?
10. O cliente recebe aviso no WhatsApp também quando o pedido sai para entrega?

Para perguntar ao gerente do Bradesco:
11. Qual o código da empresa (convênio), a carteira, a agência e a conta da cobrança?
12. O arquivo de boleto continua no formato CNAB 400? Como mandamos um arquivo de teste para o banco validar?
13. O banco tem API de boleto e de Pix, para o sistema dar baixa sozinho quando o cliente paga?
```
MDF-e: o Noturno tem, o sistema novo não. Só fazer se a resposta da 3 for sim. Os dados da 11 não entram neste repositório.
Servidor (antiga 29): já visto pelo acesso remoto, tem folga para o sistema.

### Respostas do Wender (18/12/2026) – perguntas 1 a 10 da lista acima
1. **Chave do Noturno:** sim, ainda vão renovar.
2. **Windows do servidor:** se vencer, a loja compra a licença.
3. **MDF-e:** não usam → **não fazer.**
4. **Impressoras** (fotos de 18/12): **Financeiro** HP LaserJet M1132 MFP (folha A4); **Caixa** HP LaserJet M1132 MFP (folha A4); **Frente** Epson de cupom (a foto não mostra o modelo, fica na etiqueta embaixo). **Não veio** a de etiqueta (estoque) nem o tamanho da etiqueta.
5. **Tucumã, impressoras:** cupom sim; etiqueta não sabe ainda.
6. **Tucumã, nota:** não vai emitir nota.
7. **Contas vencidas antigas:** levar **todas.**
8. **Desconto de revenda:** só o Wender libera, mas está reavaliando. O **%** não veio → continua 5% até ele decidir.
9. **Crédito de devolução:** só o cliente dono do crédito usa, prazo máximo de **2 meses.**
10. **Aviso no WhatsApp quando sai para entrega:** não precisa.

**Feito no sistema em 18/12/2026:** crédito vence em 2 meses (Configurações › Financeiro, dá para mudar), a venda mostra até quando usar e o relatório de crédito separa o que venceu; botão "Avisar cliente" saiu da entrega que já está em rota; loja sem nota não cria nem envia NF-e/NFC-e (Empresa › Emite nota fiscal, Tucumã desligada). A importação de contas a receber já leva todas, sem corte por data.

**Feito em 18/12/2026:** o papel do cupom pode ser escolhido em cada computador (Configurações › Este computador): 80mm na frente, A4 no caixa.

### Respostas do Wender (21/12/2026)
- **Impressora de cupom da frente:** Epson TM-T20X (modelo M352A), papel de 80 mm (ele acha que é 80, não mediu; pela foto parece ser).
- **NFC-e do caixa:** sai na HP, em folha A4.
- **Desconto de revenda:** 10% por enquanto; acima disso só o Wender libera.
- **Tucumã:** provavelmente não vai ter impressora de etiqueta.

**Feito no sistema em 21/12/2026:** desconto de revenda começa em 10% (Configurações › Financeiro) e o cupom foi ajustado para caber na área que a Epson imprime (72 mm).

### Respostas do Wender (22/12/2026)
- **Impressora de etiqueta do estoque:** Elgin L42 PRO (foto). Imprime até 108 mm de largura; aceita etiqueta de 20 a 111 mm. O sistema já imprime nela pelo driver do Windows: é só pôr a medida em Configurações › Impressão.
- **Certificado digital:** A1 (arquivo no computador).
- **Contas do caixa:** respondeu "Stone e Bradesco". O Banco do Brasil não foi citado: confirmar se ainda é usado.

- **Etiqueta (foto):** 50 x 30 mm, duas por linha, cerca de 3 mm entre as colunas e 2 mm de beirada (os dois últimos medidos pela foto).

**Feito no sistema em 22/12/2026:** a etiqueta já sai nesse tamanho, duas por linha, com código, nome, preço e barras (Configurações › Impressão muda as medidas). Lida na tela na resolução da Elgin; falta testar na impressora.

- **Banco do Brasil:** a loja não usa mais. Saiu das formas da venda; a conta ficou como "INATIVO", só para o histórico.

**Do Wender não falta mais nenhuma resposta.**

### Desconto (vídeos da loja, 22/12/2026)
- Limite de **10%** (antes 5%). Acima disso, **senha do supervisor**. O campo é em **%**, não em reais.
- **Feito no sistema em 22/12/2026:** venda e orçamento. O valor em reais aparece calculado, ninguém digita; mais de 100% não passa. A liberação pelo WhatsApp continua, para quando o supervisor não está na loja. Cada liberação fica registrada em Vendas › Auxiliar › Liberação de desconto.
### Separação e cliente devendo (vídeos da loja, 22/12/2026)
- Mandar a venda para a separação antes de faturar; ao baixar depois, não gerar outra separação. Ao escolher o cliente, abrir um quadro grande, em vermelho claro, com o que deve e o que está vencido.
- **Feito no sistema em 22/12/2026:** botão **Separar** na venda e na Frente de Caixa; uma separação por venda; a entrega só é liberada depois de baixar. Quadro do cliente na venda e no orçamento. No caixa, cliente vencido ou acima do limite pede a senha do administrador na hora, como no Noturno.

**Conferir com a contadora:** venda feita em Tucumã sem nota (6).
**Falta do Bradesco:** 11, 12 e 13.

### Perguntas que ainda faltam (17/12/2026, substituída pela de cima)
```
13. (continua) O Windows do servidor é versão de teste? Quando verificar, me avisa.
21. (continua) Em Tucumã vai ter impressora de cupom e de etiqueta?
24. Manda foto ou o modelo das impressoras: a de cupom, as duas A4 e a de etiqueta.
29. Qual o modelo do servidor e quanta memória ele tem? (foto da etiqueta atrás dele)
30. (era a 14) No Noturno tem conta a receber vencida há muitos anos que ninguém vai pagar mais. Quer levar todas para o sistema novo, ou só as vencidas de um certo ano para cá? Se for só de um ano para cá, qual ano?
31. Para cliente de revenda, o desconto vai até quantos %? E acima disso também é só você que libera?
32. Em Tucumã, se não emite nota pela filial, quando vender lá a nota sai pelo CNPJ daqui (matriz) ou lá não emite nota?
```

### Novas perguntas (surgiram das respostas 1 a 7)
```
23. O computador do estoque imprime etiqueta de quê, se não colam no produto? (prateleira, caixa, volume de entrega?) Qual o modelo da impressora e o tamanho da etiqueta?
24. Manda foto (ou o modelo) das impressoras: a de cupom, as duas A4 e a de etiqueta.
25. Qual dos 2 computadores de vendas é o caixa que emite a nota de cupom (NFC-e)? O outro só faz pedido/orçamento ou também emite nota (NF-e)?
26. Desconto acima de 5%: quando você não estiver na loja, alguém mais pode liberar? Prefere liberar com sua senha na tela ou por um aviso no seu WhatsApp?
27. O desconto de 5% vale para todos os produtos e clientes, ou tem produto/cliente com limite diferente?
28. O financeiro também imprime boleto e DANFE, ou só relatório?
29. O servidor: qual o modelo e quanta memória tem? (pode mandar foto da etiqueta atrás dele)
```

### Contadora (Player Contabilidade)
```
1. No Noturno a alíquota de ICMS está 21%, mas vocês passaram 19%. Qual é a certa?
2. Tucumã é filial com CNPJ e inscrição estadual próprios?
3. Se Tucumã for filial, a transferência de mercadoria entre as lojas precisa de nota (CFOP 5152/5409) sempre, ou só quando pedir?
4. Podem mandar a tabela de MVA por NCM em planilha? Quando ela mudar, vocês avisam?
5. Os CFOP e CSOSN que estão cadastrados hoje no Noturno estão certos para continuar no sistema novo? E o CST de PIS/COFINS?
6. Para 2027 (IBS/CBS): quais percentuais e regras vamos usar na nota?
7. Vocês guardam os XML das notas dos últimos 5 anos, ou eles ficam só no Noturno?
8. Quais arquivos vocês pegam todo mês (XML, SPED, Sintegra) e em que dia precisam deles?
```

### Gerente do Bradesco
```
1. O Bradesco tem API de boleto e de Pix para dar baixa automática?
2. Se não tiver: como mandamos o arquivo de teste da remessa (CNAB 400) para validar?
```

---
## Lista de 15/12 (substituída pela de cima)
Wender:
1. Querem que o sistema reconheça o Pix pago sozinho, sem conferir na mão? (Pix hoje: BB, Bradesco e Stone)
2. Quantos computadores vão usar o sistema e onde ficam?
3. Quantos celulares o estoque usa e são Android ou iPhone?
4. A nota fiscal (DANFE) é impressa em folha A4 ou só na impressora de cupom?
5. Foto da impressora de cupom e da impressora de etiqueta, com o modelo aparecendo.
6. Quem faz as entregas hoje?
7. Qual número de WhatsApp vai ser usado para pedido e cobrança automática?
8. Podem criar no Noturno o usuário só de consulta? A pessoa digita a senha na hora, eu só leio os dados.
Tucumã: 1) quantas pessoas; 2) nota pelo CNPJ da filial (certificado próprio)?; 3) impressora de cupom e etiqueta?; 4) balanço diário pelo celular?
Contadora: 1) ICMS 19% ou 21%?; 2) Tucumã com CNPJ e IE próprios?; 3) regras IBS/CBS 2027; 4) guardam os XML de 5 anos?
Bradesco: o Bradesco tem API de boleto e de Pix para dar baixa automática?

---
(histórico abaixo)

Junta tudo o que ficou em aberto em PERGUNTAS.md, REVISAO-O-QUE-FALTA.md e VIRADA.md.
Fora daqui (o Luiz conversa direto com o Wender): tempo em paralelo com o Noturno, treinamento, agenda de Tucumã.

## Para o Wender – geral
```
1. Quais formas de pagamento vocês aceitam (dinheiro, Pix, débito, crédito, boleto, cheque, fiado/crediário)? Tem parcelamento? Até quantas vezes?
2. O Pix cai em qual banco? Querem que o sistema dê baixa no Pix sozinho (se o banco permitir)?
3. Querem ligar a maquininha Stone ao sistema mais pra frente, ou continua separada?
4. Quantos computadores vão usar o sistema (balcão, caixa, estoque, escritório)?
5. Quantos celulares o estoque usa e de que tipo (Android ou iPhone)?
6. Imprimem a nota (DANFE) em impressora comum A4 ou só na térmica?
7. Mandem foto da impressora de cupom e da impressora de etiqueta (com o modelo aparecendo).
8. As etiquetas de endereço e de gôndola que já estão coladas na loja continuam as mesmas? (o sistema novo usa os mesmos códigos)
9. Qual e-mail da loja vai mandar a nota fiscal para os clientes?
10. Vendem no Mercado Livre ou em outro site além do de vocês?
11. Entrega: quem entrega? Precisa de lista de entregas do dia (romaneio) e de saber o que foi entregue?
12. Pedido pelo WhatsApp e cobrança automática pelo WhatsApp: querem? (tem custo mensal do WhatsApp oficial)
13. Existe ou pode ser criado um usuário do Noturno só de consulta, para tirarmos os dados antigos sem mexer em nada?
```

### Respostas recebidas
- 8. Etiquetas de endereço e gôndola: **continuam as mesmas** → manter os códigos atuais.
- 10. Mercado Livre / outro site: **não** → integração com marketplace fora do escopo.
- 11. Entrega: pediram explicação (reenviada de forma mais simples).
- 12. Pedido e cobrança automática pelo WhatsApp: **querem** → precisa da API oficial do WhatsApp Business (custo mensal,
  verificação da empresa na Meta) e definir o número.
- 13. Usuário do Noturno só de consulta: **pode** → a loja cria e digita a senha; usar para tirar os dados antigos.

### Respondido pelo próprio Noturno (visita de 15/12, ver `noturno/telas-2.md`)
- Formas de pagamento: dinheiro, Pix (BB, Bradesco, Stone), boleto com várias condições (7 a 120 dias), cartão Visa/Master/Elo
  crédito e débito, cheque à vista e pré, duplicata → **pergunta 1 respondida**.
- Pix cai em Banco do Brasil, Bradesco e Stone → **pergunta 2 respondida em parte** (falta só: querem baixa automática?).
- Boleto Bradesco: carteira 9 registrada, CNAB 400, protesto após 10 dias → **perguntas 1 e 2 do Bradesco respondidas**
  (falta só se o banco tem API de boleto/Pix).
- Certificado A1 válido até 27/03/2027. Empresa: Simples Nacional (CRT 1), CNAE 4530-7/01. Tucumã ainda não cadastrada.
- Entrega: o Noturno já tem controle de entrega com entregador, placa, horário de saída/entrega e entrega parcial →
  o sistema novo vai ter isso; a pergunta 11 vira só "quem entrega".

## Tucumã
```
1. Quantas pessoas vão usar o sistema em Tucumã?
2. Lá vai emitir nota (NFC-e/NF-e) pelo CNPJ da filial? Se sim, vai precisar de certificado digital próprio da filial.
3. Lá vai ter impressora de cupom e de etiqueta?
4. Lá também vai fazer o balanço diário pelo celular, igual aqui?
```

## Para a contadora
```
1. No Noturno a alíquota de ICMS está 21%, na planilha de vocês é 19%. Qual é a certa?
2. Tucumã é filial com CNPJ e inscrição estadual próprios?
3. Para 2027 (IBS/CBS): quais percentuais e regras vamos usar na nota?
4. Vocês guardam os XML das notas dos últimos 5 anos ou eles ficam só no Noturno?
```

## Para o gerente do Bradesco (boleto)
```
1. Número do convênio e da carteira de cobrança.
2. Tipo de arquivo de remessa e retorno (CNAB 240 ou 400) ou se tem API de boleto.
3. Se tem API de Pix para dar baixa automática.
```

## O que eu puxo do Noturno (não precisa perguntar)
Dados da empresa (CNPJ, IE, CNAE, regime, endereço, logo), série e numeração das notas, CSC (copiado na hora),
usuários e permissões, clientes com limite, fornecedores, produtos (preços, promoção, atacado, locação, impostos),
estoque, títulos a receber e a pagar, caixa e contas, plano de contas e centro de custo, formas de pagamento cadastradas,
vendas, compras, transferências e histórico.

## Do nosso lado (Next Level)
- Testar se a chave da ponte do catálogo lê clientes, vendas e financeiro na API do Noturno (só leitura).
- Ver o sistema Universo por dentro (layout e instalação).
- Testar a emissão direta na SEFAZ em homologação (emissor próprio, sem serviço pago).
- Trocar a chave do Supabase que vazou antes de guardar dados de clientes.
- Abrir no Noturno os módulos que eles usam e ainda não vi (Orçamento, Entrega, Devolução, Comissão, Consignação, Reserva,
  Kit, Cheque, Cotação, Lista de Compra, NFC-e, Etiqueta, Price List, usuários).
