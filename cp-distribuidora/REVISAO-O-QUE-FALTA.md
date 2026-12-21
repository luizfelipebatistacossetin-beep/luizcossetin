# Revisão: o que falta para o sistema funcionar por completo (15/12/2026)

Pergunta do Luiz: com o que já temos, o sistema funcionaria com **tudo** igual ao Noturno, e com coisas a mais?
**Resposta curta: ainda não.** A parte de **como a loja trabalha** está bem levantada. O que falta é quase tudo
**dependência de terceiros** (contadora, SEFAZ, banco, suporte do Noturno) e alguns **módulos do Noturno que ainda não abri**.

## 1. O que já está coberto (dá para construir)
| Área | Situação |
|---|---|
| Cadastro de produto (todos os campos, preços, promoção, atacado, fotos, locação, impostos) | ✅ visto campo a campo |
| Cadastro de cliente (dados, limite, atraso, forma pagto) | ✅ |
| Venda no balcão → Frente de Caixa → baixa | ✅ |
| Separação, expedição, balanço diário, acerto automático (app no celular) | ✅ vídeos + telas |
| Conferência de mercadoria e locação | ✅ vídeos |
| Entrada de nota (XML), ST e precificação | ✅ vídeos + planilhas (falta a tabela de MVA – vem da contadora) |
| Caixa, contas a receber, contas a pagar | ✅ telas |
| Stock Manager (painéis) | ✅ |
| Transferência entre lojas / Tucumã | ✅ regra de negócio; ⚠️ regra fiscal "depende" |
| Configurações e regras da loja (multa, juros, horários, ~30 travas) | ✅ |
| Modelo de dados completo do Noturno (~230 tabelas) | ✅ `noturno/api-noturno.txt` |
| Desejos do dono (combo, relatórios, compra inteligente, curva ABC, validade, unidade×fardo, preço revenda, preço por loja, perfis de acesso) | ✅ registrados |

## 2. Dependências de terceiros (sem isso não liga)

### Contadora (Player Contabilidade)
- [ ] **Tabela de MVA por NCM** em planilha (ela disse que pode mandar; ela atualiza).
- [ ] **Regra da transferência Xinguara ↔ Tucumã**: quando precisa de nota (CFOP de transferência) e quando pode ser só interna.
- [ ] Tucumã terá **CNPJ/inscrição estadual próprios (filial)** ou é o mesmo CNPJ? → muda nota, estoque fiscal e caixa.
- [ ] Quais **arquivos ela tira do Noturno** todo mês (só XML de NF-e/NFC-e? Sintegra? SPED?) e em que formato/periodicidade.
- [ ] Precisa de **MDF-e** quando a mercadoria vai para Tucumã ou em entregas para outra cidade?
- [ ] **Reforma tributária (IBS/CBS a partir de 01/01/27)**: os percentuais e a regra que ela vai usar.

### Fiscal / SEFAZ-PA (para emitir nota no sistema novo)
- [ ] **Certificado A1** (arquivo .pfx + senha) – vence em ~101 dias; renovar e entregar na virada. *(senha: entregar pessoalmente, nunca por mensagem)*
- [ ] **CSC (token) e ID do CSC da NFC-e** – gerado no portal da SEFAZ-PA (a contadora ou o Noturno sabem).
- [ ] **Série e último número usado** de NF-e e NFC-e no dia da virada (a numeração tem de continuar, sem pular nem repetir).
- [ ] Inscrição estadual, CNAE, CRT, endereço fiscal exatos (dá para tirar da configuração do Noturno).
- [x] **Emissor** de NF-e/NFC-e: próprio, direto na SEFAZ (21/12/2026). Falta testar em homologação.

### Banco / pagamentos
- [ ] **Boleto**: qual banco, convênio, carteira e layout de remessa/retorno (CNAB 240/400) – o Noturno tem Boleto, Carnê e EDI. Usam hoje?
- [ ] **PIX**: o botão Pix do Caixa gera QR dinâmico integrado a banco (qual?) ou é só a chave? Querem baixa automática do PIX?
- [ ] **Stone**: hoje não integrada. Integrar é opcional (fase 2); se quiserem, precisa do contrato/credencial Stone.

### Suporte do Noturno (Brenndo) / migração do histórico ("trazer tudo")
- [ ] Hoje só temos a `apimacro` (produtos). Para trazer **tudo** precisamos de **um** destes:
  - acesso de **leitura ao banco PostgreSQL** do Noturno (o SQL Manager está no servidor; falta usuário/senha de leitura), ou
  - novas macros/rotas do Brenndo para clientes, fornecedores, vendas, compras, financeiro, notas.
- [ ] **XML das notas emitidas e recebidas** dos últimos 5 anos (guarda obrigatória) – onde estão e como exportar.
- [ ] **Fotos de todos os produtos** (Recover já exporta; ok).
- [ ] Atenção a prazos: Noturno "liberado até 05/01/27" e Windows Server de avaliação com ~57 dias – a extração dos dados
  depende do Noturno e do servidor ligados.

### WhatsApp (pedido pelo WhatsApp e cobrança automática)
- [ ] Número que vai ser usado e se aceitam usar a **API oficial do WhatsApp Business** (tem custo por conversa e precisa
  verificar a empresa no Facebook/Meta). Sem isso, dá para fazer só com link/QR, sem envio automático.

### Equipamentos (para a instalação)
- [ ] **Impressora de cupom:** Epson TM-T20X, papel 80 mm (confirmado em 21/12). Falta a **impressora de etiqueta** (marca/modelo, tamanho da etiqueta).
- [ ] **Balança**: vendem algo por peso? Se não, a balança não entra.
- [ ] Gaveta de dinheiro ligada na impressora? (F4-Gaveta no Noturno.)
- [ ] Celulares do estoque: Android? quantos? (o app novo roda no navegador, mas a câmera precisa ser boa para ler código).
- [ ] Etiquetas de **endereço** (258B2, C3…) e de **gôndola** já impressas: manter os mesmos códigos.

### Nosso lado (Next Level)
- [ ] Ver o **sistema Universo** por dentro (modelo de layout e de instalação "pela internet e instalado na loja").
- [ ] Hospedagem do sistema novo (Supabase atual + Vercel, ou outro) e backup diário.
- [ ] Trocar a chave secreta do Supabase que vazou antes de usar esse projeto para dados de clientes.

## 3. Módulos do Noturno que ainda não abri
Ver no servidor (só olhando) **ou** perguntar se usam – o dono disse que "muita coisa não usa", então não vale copiar o que ninguém usa:
- **Vendas:** Orçamento, Entrega, Devolução, NFC-e, MDF-e, Comissão, ZW, Certificado.
- **Estoque:** Kit, Price List, Consignação, Reserva, Ajustar Preço, Etiqueta, Locar produto, Diversos.
- **Financeiro:** Cheque, Cobrança, Duplicata, Recibo, Requisição, Conta, Centro de Custo, Conta Patrimônio, Operador.
- **Compra:** Cotação, Lista de Compra, Reposição, Fornecedor.
- **Serviço** (OS, NFS-e, agendamento), **Almoxarifado**, **Frota**, **Pessoal** – provavelmente não usam.
- **Sistema:** Cadastro de usuário e Perfil (permissões) – vistos em 16/12 (ver PROJETO.md). Configurações › Boleto/Carnê/Contas/Serviço.

## 4. Informações que só vão ser necessárias depois de pronto (na virada)
- Lista dos **6 usuários** e o que cada um pode ver/fazer (perfil por função).
- **Regras de comissão** dos vendedores (% por venda, por produto?) e **metas**, se quiserem.
- **Entregas**: quem entrega, taxa de entrega, região.
- **Limite de crédito** por cliente (estão começando) – valores iniciais.
- **Saldo inicial** do caixa e das contas no dia da virada; títulos em aberto (vêm do Noturno).
- **Contagem/estoque** no dia da virada (vem do Noturno, conferido pelo balanço diário).
- Dia da virada e período rodando **em paralelo** com o Noturno.
- Treinamento: quem treina os 6 usuários e o pessoal de Tucumã.

## Atualização 18:51 (respostas do cliente)
- Boleto: **Bradesco** → pedir ao banco/gerente: convênio, carteira, layout CNAB (240 ou 400) e se tem API de boleto.
- PIX: **conferem na mão** → baixa automática fica como melhoria (precisa API PIX do banco).
- Tucumã: **"afiliado" = filial** (a confirmar com a contadora) → provável CNPJ/IE próprios e **NF-e de transferência**.
- Balança: **não usam**. Gaveta: **não é ligada na impressora**. Entrega: **sem taxa**. Comissão: **não tem**.
- Módulos Orçamento, Entrega, Devolução, Comissão, Consignação, Reserva, Kit, Cheque, Cotação, Lista de Compra: **usam todos** →
  entram no sistema novo e precisam ser vistos no servidor.

## Atualização 18:53 (contadora)
- MVA: **o Wender manda a tabela.** Arquivos para a contadora: **tudo** (XML, Sintegra, SPED) → gerar no sistema novo.
- Transferência para Tucumã: **nota só quando pedirem** → padrão interno, com botão para emitir NF-e de transferência.
- MDF-e para Tucumã: **não precisa.** CSC da NFC-e: **está no Noturno** → copiar na virada (não vai para o repositório).

## 5. Conclusão
- **Funciona igual ao Noturno no dia a dia** (cadastro, venda, caixa, separação/expedição/balanço, compra, financeiro): **sim, o
  levantamento já basta para construir.**
- **Funciona com TUDO** (nota fiscal, boleto/PIX, histórico completo, Tucumã fiscal, WhatsApp automático): **ainda não** – depende
  dos itens da seção 2, principalmente **contadora**, **CSC/certificado/numeração** e **acesso de leitura ao banco do Noturno**.
- **Coisas a mais** já previstas: combo rápido, ST e preço automáticos na entrada, sugestão de compra, curva ABC, validade,
  unidade×fardo, preço de revenda e por loja, relatórios de clientes/produtos, app de estoque próprio, pedidos do site no sistema.
