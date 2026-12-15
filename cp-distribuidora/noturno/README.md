# Levantamento do Noturno ERP

Coletado no servidor da loja (SERVIDOR-WL) em 15/12/2026, pelo RustDesk, só lendo (nada gravado no Noturno).

## Arquivos
- `api-noturno.txt` – resumo da documentação da API `noturno1` (swagger de 1,29 MB): todas as rotas (`#PATHS`)
  e todas as entidades com seus campos (`#SCHEMAS`). **É o modelo de dados do Noturno** e a base do nosso banco.

## O que a API mostra
- **1.773 rotas** e **510 entidades**.
- **~230 tabelas** do banco (`Noturno.XData.Entidades.Database.*`), cada uma com rotas GET/POST/PUT/DELETE
  (ex.: `tproduto`, `tcliente`, `tpedido`, `titenspedido`, `treceber`, `tpagar`, `tcaixa`, `tnotafiscal`, `ttransferencia`).
  → A migração do histórico pode ser feita lendo essas rotas (só GET).
- Serviços de alto nível: Stock (50), Sales (44), Estoque (42), Sistema (34), Venda (32), Financeiro (28),
  Delivery (16), Compra (13), Almoxarifado (12), Serviço (10), Frota (8), Stone (7), Pessoal (6), Mobile (6),
  Pix, Maps, ChatBot, SpedFiscal, Marketplace, `noturnoai`.
- ⚠️ Existe `POST /DataBaseService/Script` (roda script no banco) – **nunca usar**.

## Pontos importantes para o sistema novo
- **Multi-loja já existe no Noturno:** tabela `tlojasestoque` (estoque por loja), `ttransferencia`,
  `titenstransferencia`, `treservatransferencia`, `ttransferenciarastreio` → modelo para **Tucumã**.
- **Produto (`T_PRODUTO`)**: código de barras, locação, custo (entrada/base/inicial), preço de venda e atacado,
  qtde atacado, promoção (valor, início, fim), estoque/disponível/reservado/mín/máx, controla estoque, grupo,
  subgrupo, marca, unidade, peso, referências (original/paralela), aplicação, similares, grade, campos da
  reforma tributária (IBS/CBS).
- Outras áreas: orçamento, pedido, consignação, price list, kit, balanço, conferência de estoque, acerto,
  etiqueta, gôndola, separação/expedição, entrega (app de entregador, Stone, PIX), contas a pagar/receber,
  cheque, boleto, carnê, caixa, crédito/haver, cobrança, NF-e, NFC-e (ECF), CT-e, MDF-e, SPED, nota de serviço,
  ordem de serviço/agenda, frota/abastecimento, almoxarifado (insumos/ferramentas), funcionários/usuários/perfis
  e permissões (ações, supervisor, bloqueio, horários).

## Servidor
- **Windows Server 2022 Standard Evaluation – licença válida por mais 57 dias** (em 15/12/2026). ⚠️ Avisar o Wender:
  versão de avaliação expira; o Noturno e a ponte rodam nele.
- Área de trabalho: Noturno, PDV, Suporte-NOTURNO, SQL Manager for PostgreSQL (o banco é PostgreSQL),
  TeamViewer, AnyDesk, PonteCP, planilhas (boletos em aberto, sistema de endereçamento, produtos com locação, marcas).
- O Noturno pede login (empresa CP DISTRIBUIDORA AUTOMOTIVA LTDA, código e senha do usuário).
