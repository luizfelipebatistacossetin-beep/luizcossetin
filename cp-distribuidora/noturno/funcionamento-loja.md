# Como a CP funciona hoje (vídeos e áudios de 15/12/2026)

Fonte: 9 vídeos + 4 áudios gravados na loja e enviados pelo WhatsApp, a foto do Stock Manager no PC do dono,
e o que foi visto no servidor (ver `telas.md`). Nomes de funcionários e clientes foram deixados de fora de propósito.
Objetivo do dono: **o sistema novo tem de fazer tudo isso igual ou melhor**.

---

## 1. Fluxo completo de uma venda

```
Vendedor lança a venda (Venda no Balcão)
  → cai na Frente de Caixa ("Pedidos em aberto")
  → caixa recebe e dá baixa (tecla End)
  → nasce a SEPARAÇÃO (app no celular do estoquista)
  → depois a EXPEDIÇÃO da mesma venda (conferência por código de barras)
  → depois o BALANÇO dos itens que saíram (contagem na prateleira)
  → se a contagem diverge, nasce um ACERTO DE ESTOQUE automático
```
Tudo isso alimenta o **Stock Manager** (Stockometro: Separação 14, Expedição 14, Balanço "9 de 29" no dia da foto)
e os painéis de desempenho (fila, tempo médio, erros, prejuízo).

**Descoberta importante:** separação, expedição e balanço **não são feitos no computador**, e sim num **app de celular**
(tema escuro, botões laranja) que conversa com o Noturno. O estoquista anda pela loja com o celular e lê os códigos com a câmera.
O sistema novo precisa ter esse app (pode ser um site que abre no celular, com leitor de código pela câmera).

---

## 2. Separação (vídeo 1)
1. Depois da venda baixada no caixa, o pedido aparece no app em **"Fila de Separação"**: cartão com **DOC** (nº da venda, ex. 12405),
   **Produtos** (qtd de itens), **Fila** (posição), etiqueta **"Pedido de Venda"** (ou Transferência). Botão **"Iniciar Separação"**.
2. Só se faz **um pedido por vez**.
3. Ao iniciar, o app pede **"Informe a Gôndola"**: o estoquista lê o código da gôndola/cesto que vai usar. Serve para "liberar" e
   amarrar aquele cesto ao pedido.
4. O app mostra **cronômetros** (tempo do pedido e do item) e vai guiando **endereço por endereço** (ex.: 258B2, C3, 10B5 —
   o endereço é a "locação" do produto): mostra o produto (foto, referência, descrição, marca) e **"Você deve separar N unidades"**.
5. O estoquista lê o **código de barras do produto** para confirmar que pegou o item certo, informa a quantidade, e o app
   leva para o **próximo endereço**. Ao final o pedido vai para a expedição.
6. Erros contam no painel: **Erro Locação** (produto não estava no endereço) e **Erro Estoque** (não tinha a quantidade).

## 3. Expedição (vídeo 2)
1. Terminada a separação, a **mesma venda** aparece na expedição, com o mesmo número e a mesma quantidade de produtos.
2. Pede a **mesma gôndola** da separação — se ler outra gôndola, **não aceita**.
3. Pede para ler o **código de barras de cada item**, conferindo item por item. Item errado é **recusado**.
4. Quando o produto não tem código de barras próprio, usam uma etiqueta colada na mesa/balcão para ler.
5. No computador existe a tela "Expedição – Pacote" (Tipo Doc, Docto, Conferencista, itens por código de barras, botão Entrega).

## 4. Balanço diário / contagem (vídeo 3)
1. Depois da expedição aparece o **balanço** dos produtos que saíram.
2. Diferente da separação/expedição: é **por item, não por venda**. Se o mesmo produto saiu em 3 vendas, conta-se **uma vez só**.
3. O estoquista **escolhe por onde começar** (na separação e expedição a ordem é imposta). A tela "Movimento 15 Dez" lista
   os produtos do dia com o endereço de cada um.
4. Vai ao endereço (ex. 10, 5, C3), **conta tudo** o que tem (ex. 5 na prateleira + 2 de fora = 7) e confirma.
5. O sistema compara com o estoque dele (ex. item 315: sistema 7, contado 7 → ok).
6. Se a contagem for diferente (ex. digita 8), ao sair do balanço o sistema **gera sozinho um Acerto de Estoque** (+1) que aparece
   na tela de Acerto. O painel "Balanço Diário" mostra **Acertos × Erros** e o **Prejuízo** em R$.

## 5. Conferência de mercadoria que chega (vídeo 5)
1. A nota do fornecedor é lançada no computador (Compra › Entrada, normalmente importando o XML).
2. No estoque, o conferente **lê o código de barras de cada produto** recebido e o app mostra **a quantidade que veio na nota**.
3. Ele só confere se a quantidade física (caixa) bate. Painel "Conferência": Fila, Processo, Concluído, **Locar**, Cancelado.

## 6. Locação (endereçamento) do produto (vídeo 4)
1. Depois de conferido, o produto precisa ser **guardado num endereço** (locação).
2. O estoquista lê o código do produto: se ele **já tem locação**, o sistema **manda para aquele endereço**.
3. Se não tem, aparece como **"Diversos"** (sem lugar) e ele escolhe um endereço **vazio** (que não tem nada) e lê o código do endereço.
4. Formatos de endereço vistos: `258B2`, `C3`, `10B5`, `35-01-A-06`. No cadastro do produto fica no campo **Locação**.

---

## 7. Parte fiscal da compra: Substituição Tributária (vídeos 6, 7, 8)
Hoje isso é feito **fora do sistema, em planilhas da contabilidade** — o dono disse que demora demais e quer **dentro do sistema**.

**Como ele descobre se o produto tem ST:** consulta o **NCM** do produto numa tabela (ex. NCM **3402.90.39** = material de limpeza →
**tem substituição tributária**). Como a CP vende material de limpeza, a maioria tem ST.

**Cálculo da ST (planilha "Cálculo ST"), por item da nota:**
| Coluna | O que é |
|---|---|
| Quantidade | qtd na nota (ex. 36 = 3 caixas de 12) |
| MVA | margem de valor agregado tirada da **tabela que a contabilidade passou** (lista por NCM/CEST) – ex. **20%** |
| Base inicial | valor do produto (+ IPI + frete) |
| Valor total c/ subst. | base × (1 + MVA) |
| Alíquota | ICMS interno (19% na planilha) |
| ICMS nota | ICMS destacado na nota do fornecedor |
| Valor ST | (valor c/ subst. × alíquota) − ICMS da nota |
| ST unit. | valor ST ÷ quantidade (ex. 259,77 ÷ 36 ≈ **7,21**) |
| Custo unit. c/ reposição / Preço venda | levados para a precificação |

## 8. Precificação (vídeo 9 – planilha da contabilidade "CP SN MED", regime Simples Nacional)
**Dados da compra:** Preço de compra (R$), IPI %, Frete %, Retenção ST (R$, vindo do cálculo acima) → **Custo bruto da compra = CMV**.
**Dados da venda (percentuais sobre o preço):** alíquota do **Simples Nacional** (~10,75%), IRPJ/CSLL (0 no Simples),
**comissões %**, **despesas fixas %** (~18%), **lucro líquido pretendido %** (ex. 5% ou 3%), **desconto na venda %** (5%).
**Resultados:** Preço de venda bruto, **preço de venda líquido (com desconto)**, ponto de equilíbrio bruto e líquido, markup sobre o custo.
**DRE gerencial do item:** venda bruta → (−) desconto → venda líquida → (−) impostos SN → receita líquida → (−) CMV → … → lucro.

Fórmula equivalente:
```
CMV            = preço compra + IPI + frete + ST unitária
Preço líquido  = CMV ÷ (1 − (SN% + despesas fixas% + comissão% + lucro%))
Preço bruto    = Preço líquido ÷ (1 − desconto%)
```
Exemplo do vídeo: CMV R$ 53,38 → preço líquido R$ 81,79 → preço bruto R$ 86,10 (desconto 5%).
Com lucro 5% o produto ficou R$ 79,04; com 3% ficou R$ 76,57 — o dono ganha ~R$ 2,30 por unidade.

**O que o dono pediu (áudios 1 e 2):**
- Tabela de MVA/ST da contabilidade **embutida no sistema** (pode precisar da contabilidade liberar/enviar).
- Na **entrada da nota**, ao ir para a precificação, o sistema **detecta pelo NCM que é ST** e **puxa a % sozinho**.
- **Frete** é digitado à mão (vem em guia separada), rateado e somado por produto.
- O sistema calcula a ST final, soma no custo e **já sugere o preço de venda** com a margem.
- **Margem de lucro, desconto, % do Simples (~10%) e % de despesas fixas** ficam **fixos como padrão, mas editáveis**
  (despesa fixa sobe e desce conforme o mês).

## 9. Gestão de compras (áudios 3 e 4)
- Hoje a análise de compra é **toda manual** e a compra "está um pouco bagunçada".
- Quer um **relatório de compra**: o que precisa comprar, **quanto comprar para X dias** (escolher 1 mês, 2 meses — foco em 2 meses),
  produtos com **pouco estoque**, e quanto tem de **"gordura" (dinheiro) para comprar**.
- **Curva ABC**: a do Noturno é ruim, quase não usa. Gostou do estilo do **Universo** — fazer parecido.

## 9b. Respostas do dono sobre o dia a dia (WhatsApp, 15/12/2026)
- **6 pessoas** usam: venda, estoque e análise financeira. Vende **no balcão e com entrega**, para **consumidor final e empresas**.
- **5 a 20 vendas por dia.** Telas mais usadas: **venda**. Maior problema: **entrada de nota fiscal**. Muita coisa do Noturno não é usada.
- Quer **todos os extras**: pedido pelo WhatsApp, app do vendedor, entregas, comissão, metas, cobrança automática.
- **Combo rápido (áudio):** juntar itens vendidos separados (ex. bico + conector + registro da mangueira) num combo e vender os três
  juntos, sem criar um produto novo como hoje no Noturno ("igual lá" – no Universo é assim).
- **Relatórios que quer** (os do Noturno ele acha ruins): compras (o que já comprou), financeiro, produtos de todas as marcas com filtro
  (mais vendidos, parados há mais tempo), clientes com filtro (o que comprou, quem não compra há 1 mês, há quanto tempo não compra).
- **Fiscal:** emite **NF-e e NFC-e**, regime **Simples Nacional**, certificado **A1** (arquivo). A contabilidade tira os arquivos
  (XML/SPED) do Noturno e leva para o sistema dela → o sistema novo precisa exportar isso fácil (ex. botão "arquivos do mês para o contador").
- **Pagamento:** maquininha **Stone, não integrada** (oportunidade: integrar ou ao menos registrar a bandeira/NSU na venda).
- **Financeiro:** usa contas a pagar/receber, fiado, boleto e PIX pelo sistema.
- **Compras:** entrada pelo XML da nota, puxada pelo sistema.
- **Estoque:** vende **por unidade e por fardo** (conversão de embalagem) e **quer controle de validade** (lote/vencimento – novo).
- **Equipamentos:** usa leitor de código de barras, balança e/ou impressora de etiqueta/cupom (modelos a confirmar).

---

## 10. Como fazer igual ou melhor no sistema novo
| Hoje no Noturno | No sistema novo |
|---|---|
| App de celular para separação/expedição/balanço | Mesmo fluxo em app web no celular, leitor pela câmera, funciona com coletor também |
| Gôndola amarra o pedido | Igual: ler gôndola no início, exigir a mesma na expedição |
| Endereços livres (258B2, C3…) | Cadastro de endereços (rua/prateleira/nível) + "endereços vazios" sugeridos na locação |
| Balanço só de quem saiu, por item | Igual + balanço programado por rua/grupo; acerto automático com motivo e foto |
| Painéis Stockometro/Stockboard | Mesmos contadores + ranking de estoquista, tempos e prejuízo, também no celular do dono |
| ST e preço em 3 planilhas | Tudo na entrada da nota: NCM → tabela MVA → ST unitária → CMV → preço sugerido |
| Margens fixas na planilha | Parâmetros da loja (Simples, despesa fixa, lucro, desconto) com padrão e ajuste por produto/grupo |
| Compra manual | Sugestão de compra por giro (vendas dos últimos N dias × dias de cobertura), por fornecedor, com orçamento disponível |
| Curva ABC fraca | Curva ABC estilo Universo (por faturamento, lucro e quantidade) |
| Sem validade | Lote e data de validade na entrada da nota, alerta de produtos vencendo, saída do mais antigo primeiro |
| Unidade × fardo | Produto com embalagens (UN, fardo com N un.), cada uma com código de barras e preço próprio |
| Kit/combo só criando produto novo | Combo rápido na tela de venda: escolher itens, preço do combo, baixa cada item do estoque |
| Relatórios fracos | Relatórios com filtros: produtos (mais vendidos, parados), clientes (sem comprar há X dias), compras, financeiro |
| Tucumã | Transferência sem nota fiscal entre estoques (confirmar com a contabilidade) usando o mesmo fluxo de separação/expedição |

## Pendências / perguntas
- Pedir à contabilidade a **tabela de MVA/NCM** em planilha (e se ela muda — quem atualiza).
- Confirmar alíquota interna usada (planilha 19% × configuração do Noturno 21%).
- Ver o app de celular do Noturno por dentro (nome, se é instalado ou web) — pedir print das telas de Locação e Conferência.
- Saber se usam coletor de dados ou só celular.
