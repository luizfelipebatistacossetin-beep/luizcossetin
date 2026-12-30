# Sistema novo – CP Distribuidora (produtos de limpeza)

Anotações para continuar o projeto em qualquer sessão. **Não guardar senhas nem chaves aqui**
(senhas do AnyDesk/Windows, `client_id` do Noturno e chave secreta do Supabase ficam fora do repositório).

## Objetivo
Fazer um sistema próprio para a CP Distribuidora, com o nosso layout, para substituir o
sistema atual deles, o **Noturno ERP**:
1. Levantar todas as funções do Noturno (acesso ao servidor da loja pelo AnyDesk, **só quando o Luiz/Gabriel pedir**).
2. Copiar essas funções para o sistema novo.
3. Ajustar com o que o cliente quer a mais e a menos.
4. Aproveitar o que já foi montado para o catálogo (Supabase, pontes, site) para migrar os dados
   do Noturno para o sistema novo, do mesmo jeito que foi feito para o catálogo.

Fonte principal: doc "CP Distribuidora – Tudo sobre o Noturno e o servidor" (15/12/2026).

## Decisões já tomadas (Luiz, 15/12/2026)
- **Funcionamento:** roda pela internet e é instalado na loja, do mesmo jeito que o sistema da **Universo**
  (usar a Universo como modelo). A internet da loja é estável.
- **Aparelhos:** computador e celular.
- **Histórico:** trazer o histórico do Noturno (clientes, produtos, vendas antigas).
- **Quem aprova:** o dono da CP; o Luiz fala direto com ele.
- **AnyDesk:** a loja libera qualquer horário, mas o acesso só acontece quando o Luiz/Gabriel pedir.
- Contrato, valor e prazo do Noturno não fazem parte do nosso levantamento.

## Regra principal (Luiz, 15/12/2026, noite)
- **Funções: exatamente as mesmas do Noturno.** Tudo o que eles usam hoje tem que existir e funcionar do mesmo jeito,
  para a loja não pedir para acrescentar nem tirar nada na virada. Nada de cortar função "porque não usam muito".
- **Aparência: mais bonita (padrão Next Level/Universo), mas com tudo NO MESMO LUGAR do Noturno.** Mesmos menus na mesma
  ordem (Sistema, Vendas, Serviço, Estoque, Compra, Financeiro…), mesmos botões dentro de cada menu, mesmas abas nas telas
  (Busca, Cadastro, Relatório…), mesmos botões embaixo (Novo, Modificar, Gravar, Abortar, Apagar, Imprimir, Sair) e
  **mesmos atalhos de teclado** (ex.: Ctrl+Alt+T etiqueta matricial, Home = modificar, Esc fecha). O funcionário tem que achar
  tudo sem treinamento. Muda só o visual (cores, ícones, fontes, espaçamento).
- Atalhos e posição de cada botão: ver `noturno/atalhos.md`.
- **Não vamos ver a Universo por dentro** (Luiz, 15/12). O visual segue o padrão Next Level: moderno, letras e botões
  grandes e bem visíveis, fácil para funcionário novo, mas com a mesma organização do Noturno.
- **Tela inicial = dashboard** (no lugar da logo do Noturno): vendas do dia/mês, ticket médio, contas a receber e a pagar
  do dia e vencidas, estoque abaixo do mínimo, **curva ABC**, produtos mais vendidos, vendas por vendedor, NFC-e pendentes
  de envio, entregas em aberto e atalhos para os relatórios. Tudo com os dados que o Noturno já tem.
- **Logo da CP**: `marca/logo-cp.png` (recortada da arte de stories da CP; vermelho e preto, fundo branco).
  Identidade visual da CP nas artes: fundo grafite escuro, vermelho forte, branco, faixa quadriculada de corrida,
  letras itálicas grossas. Usar a logo e esse vermelho no sistema (tela de login, topo, cupom, etiqueta, relatórios).
  Pedir à loja a logo original em alta resolução quando for imprimir em nota/etiqueta.
- **Extras vêm depois, aos poucos, quando o Luiz pedir**: IA, relatórios novos etc. Não inventar extra antes disso.
- Os módulos que a CP não usa (Frota, Serviço/OS, Almoxarifado, DoctorCar, Marketplace) ficam de fora.

## O que o dono pediu (áudio de 15/12/2026)
- Quer que o Luiz vá até a loja com uma **pauta** para conversarem pessoalmente.
- **Prioridade 1:** o sistema novo rodando normal, fazendo o que o Noturno faz hoje. O resto vai sendo
  acrescentado com o uso ("a gente vai mexendo e vai acrescentando").
- **Prioridade 2 – Tucumã como segundo estoque:**
  - Uma operação em Tucumã com **estoque separado**: o dono vê daqui o estoque de lá, o que estão fazendo,
    a agenda da pessoa de lá e tira relatórios.
  - Lá vende desse estoque, **sem mexer no estoque da loja de Xinguara** (a loja faz conferência diária e
    não pode bagunçar).
  - Conferência diária em Tucumã também? Ainda a decidir com a pessoa de lá.
  - Levar produtos da loja para Tucumã **não pode gerar nada fiscal** (só movimento interno, para não gerar despesa);
    lá é venda normal. ⚠️ Confirmar com o contador como fazer isso sem risco fiscal.

## O que já existe (até 15/12/2026)

### Caminho dos dados hoje
- **Produtos, preço e estoque:** Noturno (API local no servidor) → ponte do servidor → Supabase → site.
- **Fotos:** Noturno → pasta `C:\NoturnoSysUtils\Photos` (servidor, PC do Wender, PC do Estoque) → pontes de fotos → Supabase → site.
- Nada volta do site para o Noturno: o pedido sai pelo WhatsApp e a loja lança a venda à mão.

### Site / catálogo
- Endereço: `cpdistribuidorapa.com.br` (o antigo `cp-distribuidora.vercel.app` continua no ar).
- Código: GitHub `luizfelipebatistacossetin-beep/cp-distribuidora`, branch `main`
  (`index.html`, `api/produtos.js`, pasta `instalar/`).
- Hospedagem: Vercel, time next-level24, projeto cp-distribuidora (publica sozinho a cada push).
- Domínio no Registro.br: A → 216.198.79.1, CNAME www → Vercel, TXT do Google. Search Console verificado, sitemap enviado.
- `/api/produtos` lê o Supabase em páginas de 1.000 e guarda a resposta por 5 min.
- `/instalar/` serve `ponte.js`, `fotos.ps1`, `robo.ps1`, `recover.ps1`, `diag.ps1`, `diag2.ps1`,
  `teste-foto.ps1`, `apagar-foto.js`, `sonda.ps1`.
- Catálogo com carrinho que fecha pelo WhatsApp; sem pagamento online.
- Regras de exibição: categorias Limpeza e estética / Equipamentos e acessórios / Óleos e fluidos;
  peças automotivas (~1.347) e grupo DIVERSOS escondidos; ordem: em estoque com foto → em estoque sem foto →
  esgotado com foto → esgotado sem foto (Limpeza primeiro); limita o pedido ao estoque; preço zero = "Preço sob consulta";
  fotos inteiras em fundo branco, sem foto mostra a marca.
- Dados da loja no site: Rua Pioneiro, 791, Marajoara, Xinguara – PA; WhatsApp (94) 98410-2520; 08h–11h e 13h–18h.

### Supabase (banco do site)
- Projeto `cp-distribuidora` (twuanfncbxidvpixkfez), região São Paulo.
- Tabela `produtos`: `id_interno` (chave), `codigo`, `nome`, `descricao`, `categoria`, `marca`, `preco`,
  `estoque`, `foto_url`, `ativo`, `atualizado_em`. O site só lê os ativos.
- Tabela `ocultos`: `tipo` (`grupo`, `palavra`, `produto`) e `valor` – esconde itens sem apagar.
- Armazenamento público `fotos`: `PRODUTO_*`, `C_PRODUTO_*`, `K_PRODUTO_*`.
- Chave publicável no site (só leitura); chave secreta só nos `config.txt` das três máquinas.

### Computadores da loja (todos por AnyDesk; IDs e senhas fora deste arquivo – ver o doc de 15/12)
| Computador | Windows / usuário | Papel |
|---|---|---|
| Servidor | SERVIDOR-WL / administrator | Noturno + API na porta 30051; ponte de produtos (`C:\PonteCP`) |
| PC do Wender | Wender / user | Uso da loja; robô do Recover e ponte de fotos (`C:\PonteCPFotos`, prefixo `C_`) |
| PC do Estoque | "NoPC: ESTOQUE" | Cadastro de fotos; ponte de fotos (`C:\PonteCPFotos`, prefixo `K_`) |

- Um quarto AnyDesk apareceu nos recentes; não identificado.
- AnyDesk gratuito: derruba a sessão em ~5 min, uma sessão por vez. Digitar em pedaços curtos (letras se perdem; Caps Lock passa).
- O servidor desliga nos fins de semana; a ponte volta sozinha.
- **Não fechar/desligar:** Noturno do servidor, tarefas PonteCP/PonteCPFotos, PC do Wender em horário comercial,
  tela "Recover Image" quando aparecer sozinha. **Não mexer** em `C:\PonteCP`, `C:\PonteCPFotos`, `C:\NoturnoSysUtils\Photos`.
  **Não liberar** acesso de convidado não autenticado no Windows.

### API do Noturno
- Base `http://127.0.0.1:30051/noturno1/` – só responde dentro do servidor.
- Swagger: `/noturno1/swaggerui` e `/noturno1/openapi/swagger.json`.
- Rota usada: `GET /noturno1/macro/query/apimacro`, autenticação pelo cabeçalho `client_id` (feito pelo Brenndo).
- Outras rotas vistas: `/catalogo/{tipo}/produto` (deu "Acesso negado"), `/SistemaService/Login` (usuário numérico + senha → JWT),
  `/SalesService/Produtos`, `/EstoqueService/Produto`. Tabela citada: `tprodutomarketplace`.
- `apimacro` devolve por produto: `produto`, `preco_venda`, `estoque_disponivel`, `id_produto`, grupo, marca, `nome_arquivo_foto`
  (2.787 produtos em 25/11).
- `Catalogo.Entidades.TProduto` tem mais: descrição, código, preço, estoque, marca, referência, aplicação, unidade, promoção, fotos.
- A API não recebe vendas.
- No PC do Wender a porta 30051 só tem o serviço CHATBOT.

### Pontes (Node.js, `ponte.js`)
- **Servidor** (tarefa PonteCP, SYSTEM): a cada 5 min chama a apimacro, grava `produtos` em lotes de 500 por `id_interno`,
  marca inativo o que sumiu, envia fotos e escolhe a foto de cada produto. Log em `C:\PonteCP\ponte.log`.
  Modos: `teste`, `uma-vez`, sem argumento, `fotos`, `fotos-uma-vez`.
- **Fotos** (Wender e Estoque, tarefa PonteCPFotos): envia `PRODUTO_*.jpg` novos/alterados, guarda em `fotos-enviadas.json`.
- **Regra da foto do produto N:** candidatos `PRODUTO_N`, `C_PRODUTO_N` e, se não existir produto de id "N0",
  `K_PRODUTO_N0`/`C_PRODUTO_N0`; vence o mais novo.

### Fotos no Noturno
- A foto vai para o banco do Noturno quando o produto é **salvo** (Estoque › Produto, "Foto 01"; o site usa só a Foto 01).
- Cache local por PC: `PRODUTO_<id><posição>.jpg` (posição 0 = Foto 01). Colide com o Recover (`PRODUTO_<id>.jpg`) –
  causou troca de fotos.
- **Recover Image** (Sistema › Diversos): exporta todas as fotos do banco para a pasta Photos (~1.025 fotos em 10 s).
  No servidor dá "Computador não registrado"; só funciona no PC do Wender.
- **Robô RoboRecoverCP** (PC do Wender, 11:15 e 18:05, usuário logado, limite 10 min): `robo-recover.ps1` baixa o
  `recover.ps1` mais novo do site e roda o Recover; se falhar, repete a cada 20 min (até 4×/dia). Log em `recover.log`.

### Telas do Noturno já vistas
- Versão: Noturno ERP Cloud v.2026.10.27.01 – ADVANCED x64 (chave de liberação renovada pelo suporte).
- Menu: Sistema · Vendas · Serviço · Estoque · Almoxarifado · Compra · Financeiro · Fiscal · Pessoal · Expedição.
- Estoque: Produto, Kit, Price List, Grupo, Sub-Grupo, Marca, Diversos, Acerto, Balanço, Consignação, Reserva,
  Transferência, Ajustar Preço, Etiqueta, Locar produto, Stock.
- Estoque › Produto: lista com busca por nome/código (código com zeros, ex. 003111 = id da foto); ficha com várias fotos; grupo e marca.
- Estoque › Etiqueta (térmica): colunas Código, Cód. Barras, Descrição, Locação, Preço Venda, Estoque, QTDE; modelos de etiqueta.
- Financeiro › Contas a Receber: títulos por número/parcela (ex. 11797/2), marcação "débito para baixa".

### Pessoas
- **Gabriel (Next Level):** fez site, pontes e robô; cuida de GitHub, Vercel, Supabase.
- **Brenndo:** suporte do Noturno (acesso ao servidor, `client_id`, apimacro, Recover).
- **Ramon:** contato do Noturno no início; ia mandar a doc da API.
- **Wender – dono da CP:** usa o PC "Wender" (Noturno, WhatsApp Business); decide o que aparece no site,
  autoriza instalações e aprova o sistema novo.
- **Equipe do estoque:** cadastra produtos e fotos.

### Outros
- Guia da ponte: artefato "Ponte CP Distribuidora – Passo a passo da instalação".
- PDF "Manual fotos no site CP".
- Outros artefatos da CP: "Avalie e Ganhe", "Feriado Consciência Negra", "Relatório de Campanha (14 a 24/10)".

## Requisitos para o sistema novo (lições do Noturno)
- **Fotos num lugar só:** armazenamento central com link e data de alteração; nada de pasta local nem nome montado com o id.
- **API aberta e documentada:** produtos, preço, estoque, grupo, marca e foto, com chave simples, acessível de fora.
- **Receber pedidos/vendas do site** e baixar o estoque sozinho.
- **Campos a ter:** código/id, descrição, grupo, subgrupo, marca, preço de venda, estoque disponível, locação,
  código de barras, unidade, referência, aplicação, promoção, várias fotos.
- **Telas do dia a dia:** cadastro de produto, etiqueta térmica, grupos e marcas, ajuste de preço, acerto e balanço,
  transferência, contas a receber.
- **Rodar na nuvem** (ou servidor que não desliga), sem depender de AnyDesk com limite de 5 min.
- **Esconder itens do site sem apagar** (hoje: tabela `ocultos`).

## Migração dos dados (mesmo caminho do catálogo)
- Produtos, preço, estoque, grupo e marca **já estão no Supabase** e atualizam a cada 5 min pela ponte → ponto de partida do sistema novo.
- Para trazer mais campos (código de barras, locação, unidade, referência, aplicação, subgrupo, promoção) e outros cadastros
  (clientes, fornecedores, contas a receber, vendas), pedir ao Brenndo novas macros/colunas e estender a ponte.
- Fotos: usar as do armazenamento `fotos` como carga inicial.

## Acesso ao AnyDesk
Só quando o Luiz/Gabriel pedir. O Claude na nuvem não abre o AnyDesk; no app de desktop dá para usar o controle
do computador (computer use) com o AnyDesk aberto, ou o Luiz manda prints/vídeo das telas.

## Pendências herdadas do catálogo
- [ ] Trocar a chave secreta do Supabase (vazou em prints) e atualizar os três `config.txt`.
- [ ] Trocar senhas do AnyDesk e do `administrator` do servidor (circularam por mensagem).
- [ ] Fotos do Extractus: recadastrar na Foto 01, salvar e conferir no site.
- [ ] Pedir ao Brenndo que a apimacro traga a foto (ou data da troca da foto).
- [ ] Resolver "Computador não registrado" do Recover no servidor (técnico).
- [ ] Apagar `C:\PonteCP` que sobrou no PC do Wender.
- [ ] Restaurar o filtro "Parâmetro para pesquisa" do Contas a Receber no PC do Wender, se tiver valor fixo.
- [ ] Registrar vendas do site (hoje lançadas à mão).

## Sem confirmação
- Se o Recover exporta só a Foto 01.
- Quem é o quarto AnyDesk dos recentes.
- Dias de funcionamento da loja e se o endereço do site é o atual.
- Se o robô consegue agendar a repetição com o usuário comum do Windows.

## Plano (definido com o Luiz em 15/12/2026)
Pedido do Wender: **igual ao Noturno de hoje, com o nosso layout.** O Claude levanta o máximo sozinho,
testando e usando o Noturno, para não depender de perguntas.

### Regras de segurança no Noturno (base real da loja)
- Pode: abrir todas as telas, menus, abas e relatórios (só visualizar na tela), pesquisar, preencher campos
  **sem gravar** e cancelar.
- Não pode: gravar, alterar ou excluir cadastro; fechar venda, caixa ou pedido; baixar título; emitir NF-e/NFC-e,
  boleto ou qualquer coisa fiscal; imprimir; mexer em configurações, usuários e permissões.
- Teste que precise gravar → só numa **base de testes/treinamento** do Noturno (pedir ao Brenndo) ou com o Luiz junto,
  num registro combinado e desfeito em seguida.
- Usar o **servidor** de preferência; no PC do Wender evitar 11:15 e 18:05 (robô de fotos).

### Fase 1 – Levantamento do Noturno (AnyDesk + controle do computador)
1. API: baixar no servidor o `swagger.json` da `noturno1` → lista completa de entidades e campos (base do nosso banco).
2. Percorrer as 10 abas (Sistema, Vendas, Serviço, Estoque, Almoxarifado, Compra, Financeiro, Fiscal, Pessoal, Expedição),
   botão por botão: print de cada tela, campos, obrigatórios, listas, filtros, atalhos, relatórios.
3. Simular os fluxos principais sem gravar: cadastro de produto/cliente, venda/PDV, orçamento, compra/entrada de nota,
   contas a receber/pagar, caixa, transferência, acerto/balanço, etiqueta.
4. Registrar tudo em `cp-distribuidora/noturno/` (um arquivo por módulo + prints).

### Fase 2 – Mapa de funções
Tabela Noturno × sistema novo: cada tela com prioridade (1 = dia 1, 2 = depois, 3 = não precisa) e o que muda.

### Fase 3 – Banco e migração
Modelo no Supabase baseado nas entidades do Noturno; estender a ponte para trazer clientes, fornecedores,
contas, vendas e histórico (via novas macros do Brenndo ou API).

### Fase 4 – Layout e protótipo
Layout no padrão da Universo; protótipo das telas principais para o Wender aprovar.

### Fase 5 – Construção por módulos
Cadastros e estoque → vendas/PDV → financeiro → fiscal → Tucumã (segundo estoque) → relatórios.

### Fase 6 – Virada
Rodar em paralelo com o Noturno, conferir números, migrar o histórico e desligar o Noturno.

## Status
- [ ] Respostas do cliente às perguntas (ver PERGUNTAS.md)
  - 16/12: Wender respondeu 1 a 7 (ver `FALTA-PERGUNTAR.md`): 5 PCs na mesma rede (2 vendas: cupom e A4; financeiro A4; estoque etiqueta; servidor só para o sistema), 1 celular Android, DANFE em A4, desconto até 5% livre e acima disso só o Wender, não colam etiqueta no produto.
  - 17/12: respondeu 8 a 28 (ver `FALTA-PERGUNTAR.md`, com o que muda no sistema). Faltam 13 (Windows), 21, 24, 29 e as novas 30 a 32.
- [ ] Fase 1 – Levantamento do Noturno – parcial: ver "Telas do Noturno já vistas"
- [ ] Fase 2 – Mapa de funções
- [ ] Fase 3 – Banco e migração
- [ ] Fase 4 – Layout e protótipo

## Sistema – primeira versão (15/12/2026)
Código em `sistema/` (ver `sistema/README.md`). Prévia: https://cp-sistema-red.vercel.app (projeto `cp-sistema` na Vercel).

**Pronto:** menus, abas, botões e atalhos na ordem do Noturno; tela inicial com vendas, financeiro, pendências e curva ABC;
venda, orçamento, Frente de Caixa com troco e várias formas, entrega, devolução com crédito; produtos, kit, acerto, balanço, reserva,
consignação, transferência em duas etapas, separação/conferência/contagem no celular; entrada por XML, cotação, reposição;
pagar, receber, baixa parcial e em lote, cheque, cobrança, fluxo de caixa; permissões por perfil; relatórios com impressão e Excel;
importação de planilha.

**Dados carregados:** 1.340 produtos do catálogo (nome, marca, categoria, preço, estoque e foto; 24 sem preço). Clientes, vendas e contas são de exemplo.

**Simulado:** NF-e, NFC-e, boleto e gaveta. WhatsApp só abre a conversa.

**Falta:**
- [ ] Banco central (na prévia cada navegador tem o seu; o `server.js` já aceita PostgreSQL)
- [ ] Usuário "consulta" do Noturno: custo, código de barras, NCM, locação, mínimo, clientes, títulos e histórico
- [ ] Tabela de MVA da contabilidade
- [ ] Certificado, CSC e homologação das notas; convênio do boleto; impressora e gaveta
- [ ] SPED/Sintegra e download de XML pela SEFAZ
- [ ] Wender olhar a prévia e apontar diferenças para o Noturno

No navegador, Ctrl+N e Ctrl+T são dele: usar Alt+N e Alt+T, ou instalar o sistema como aplicativo.

## Assistente com IA (15/12/2026)
Pedido do Luiz: IA dentro do sistema, para todos, sem API paga. Botão **Assistente** no topo.
- Faz: preço/estoque de produto, dados e dívida de cliente, resumo do dia, contas a pagar/receber, qualquer relatório, orçamento (com confirmação antes de gravar) e abrir telas.
- Usa a permissão de quem pergunta: a IA só pede o comando; a tela executa pelas rotas normais.
- Trava contra número inventado: valor que não veio do sistema não aparece.
- Loja: Ollama no servidor (`qwen2.5:7b` por padrão). Prévia: Qwen2.5 3B no navegador (baixa ~2 GB uma vez; precisa de placa de vídeo). Sem IA, entende os pedidos mais comuns.
- [ ] Ver processador, RAM e placa de vídeo do servidor da CP para escolher o modelo
- [ ] Instalar o Ollama no servidor quando o sistema for para lá

### IA paga – escolha do Luiz (15/12/2026): opção B (misto)
- Perguntas simples na IA econômica (Haiku); cotação, orçamento e busca de fornecedor na internet na IA mais esperta (Sonnet).
- Estimativa para os 4 da CP (vendas, financeiro, administrador, estoque): cerca de R$ 90/mês no uso normal, R$ 180 se usarem o dobro. Dólar a R$ 5,50 e IOF incluídos.
- Pesquisa grande de fornecedores feita uma vez: R$ 50 a R$ 150, cobrada uma vez. Depois, buscas avulsas pelo chat.
- Limite de gasto sugerido na conta da API: R$ 150/mês.
- Valor é só o custo da Anthropic, sem o que a Next Level cobrar.
- [ ] Conta da API aberta pela CP ou Next Level (com cartão), com o limite de gasto
- [ ] Modelo de cotação da Casa do Parafuso (PDF ou print) para a IA seguir o mesmo padrão
- [ ] Ligar a IA paga no sistema (hoje está o Ollama/grátis)

## Lições da Universo (16/12/2026)
Pedido do Luiz: olhar o que deu trabalho na Universo (instalação, virada e depois) e já colocar no plano da CP.
Tudo em `LICOES-UNIVERSO.md`: problemas, como evitar e 12 perguntas novas para o Wender.
- [ ] Mandar as 12 perguntas ao Wender (junto com as de `FALTA-PERGUNTAR.md`)
- [ ] Seguir o checklist "Do nosso lado" antes de instalar

## Áudios do Wender (16/12/2026) – pedidos e o que era ruim no Noturno

**1. Entrega – avisar o cliente.** Hoje o aviso é feito na mão. Regra da loja: pedido que sai de manhã é entregue à tarde; pedido da tarde, no outro dia. Quer 1 clique (ou automático) para avisar o cliente.
- Feito: botão **Avisar cliente** na tela Entrega. Abre o WhatsApp com a mensagem pronta (nº do pedido, quando chega, itens e endereço). Anota "Cliente avisado em" com data e hora.
- Feito: ao programar a entrega pela venda, antes das 12h fica "hoje à tarde"; depois das 12h fica "amanhã". Novo campo **Período** (dia todo / manhã / tarde).
- A mensagem muda sozinha: "vai ser entregue hoje à tarde / amanhã", "acabou de sair para entrega" (depois do Saiu p/ entrega) e "foi entregue".
- Se a entrega não tem celular, o sistema avisa e não marca como avisado.
- Envio 100% automático (sem clicar) só com a API oficial do WhatsApp (já está nas perguntas).

**2. Devolução vira crédito sem bagunçar o caixa.** No Noturno o "crédito CF" da devolução bagunça o caixa. Quer: devolveu, o estoque volta e o crédito fica no nome do cliente, sem passar pelo caixa. Na próxima venda (30–40 dias depois), o sistema tem que lembrar.
- Feito: o padrão da devolução é "CREDITO PARA O CLIENTE". Não mexe no caixa (tem teste automático que confere isso). A mensagem diz quanto ficou de crédito.
- Feito: na venda e no orçamento, ao escolher o cliente, aparece um quadro **verde grande** com o crédito. Na janela de receber, botão **Usar o crédito do cliente**.

**3. "Paia" no Noturno: dívida e limite em letra pequena na hora de faturar.** Quer grande e vermelho: "cliente está devendo R$ X". Passou do limite: aviso grande com o limite e quanto passou.
- Feito: faixa grande no topo da venda, do orçamento e da janela de receber:
  - **Vencido** (vermelho) – o que já está atrasado;
  - **Cliente está devendo** (vermelho) – tudo em aberto;
  - **Passou do limite** (vermelho, mostra quanto passou e qual é o limite) ou **Limite de crédito** (mostra quanto está livre);
  - **Crédito do cliente** (verde).
- A trava de limite continua: só o administrador libera.

**Dúvidas que ficaram (para o Wender ou o financeiro):**
- O crédito da devolução deve vencer (perder a validade) depois de um tempo?
- Quem pode usar o crédito numa venda: qualquer vendedor ou só o caixa?
- O aviso de entrega deve sair também quando o pedido sai para a rua (motorista saiu)?

## Servidor da CP – configuração vista (16/12/2026, pelo RustDesk, só leitura)
- **Máquina:** Dell PowerEdge T320, processador Intel Xeon E5-2470 v2 (2,4 GHz, 10 núcleos / 20 threads, de 2013).
- **Memória:** 48 GB (cerca de 43 GB livres com o Noturno aberto).
- **Disco:** 500 GB (controladora RAID Dell PERC H310), cerca de 410 GB livres.
- **Vídeo:** sem placa de vídeo (adaptador básico da Microsoft).
- **Windows:** Windows Server 2022 Standard **Evaluation** (versão de teste). Em 15/12 faltavam 57 dias (vence por volta de **10/02/2027**). Precisa ativar uma licença de verdade antes disso. Windows de teste vencido desliga sozinho de hora em hora.
- **Noturno:** aberto no servidor com o usuário **TESTE DE API**. A barra diz **"Chave de liberação vence em 21 dia(s)"** (por volta de 06/01/2027).

**O que isso muda no plano**
- O sistema novo roda tranquilo nesse servidor: a memória e o disco sobram.
- IA grátis (Ollama): sem placa de vídeo e com processador antigo (sem AVX2), um modelo de 7B fica lento, uns poucos segundos por frase. Usar um modelo pequeno (3B) para perguntas simples, ou a IA paga (opção B) para cotação e orçamento.
- Pergunta 13 (usuário só de consulta): **não precisa criar.** Usar o usuário do próprio servidor (TESTE DE API), que a loja não usa no dia a dia. Pela tela do Noturno já dá para ler, porque ele está logado. Para puxar tudo pela API (`/SistemaService/Login`), a senha dele é digitada na hora por quem tem (nunca no repositório).
- Cópia: script `noturno/copia-noturno.ps1` (só GET na API, login digitado na hora, arquivos ficam no servidor em `C:\CopiaNoturno`).
- **Urgente:** tirar a cópia completa dos dados do Noturno antes da chave vencer (lição da Universo).

### Teste da cópia pela API (16/12/2026) – não deu
- Login testado com o usuário 40 e a senha digitada pelo Luiz: **"Acesso negado"** (2 vezes; dispositivo `servidor-wl/administrator` e `SERVIDOR-WL`).
- Motivo (lido no swagger do servidor): a API toda exige uma **chave no cabeçalho `Authorization`** (`securityDefinitions.jwt`, tipo apiKey), **inclusive** em `/SistemaService/Login`. Sem a chave, nega antes de olhar usuário e senha.
- O login (`Usuario`, `Senha`, `Dispositivo`, `UnicaInstancia`, `descricao`) devolve `TLOGIN` (dados do usuário: ações, horários, validade), **não** um token. A anotação antiga "login → JWT" estava errada.
- Nada foi lido nem mudado no Noturno.

**Caminhos para a cópia (decidir com o Luiz):**
1. **Brenndo** gera uma chave de API só de leitura (ou macros de consulta por tabela, como a `apimacro`). O script `noturno/copia-noturno.ps1` passa a usar a chave.
2. **Backup do banco PostgreSQL** (o Noturno usa PostgreSQL; tem o SQL Manager for PostgreSQL no servidor): `pg_dump` com um usuário só de leitura. É a cópia mais completa. Precisa da senha do banco (Brenndo ou loja).
3. Exportar pelos relatórios do Noturno (Excel), tela por tela. Mais lento e incompleto.

### Cópia pelos relatórios do Noturno (16/12/2026) – FEITA (sem Brenndo, sem chave de API)
Usada a opção 3 (exportar pela tela de Relatório → botão Excel, com a sessão já logada do usuário TESTE DE API). Só leitura, nada foi alterado no Noturno. Arquivos salvos no servidor em `C:\CopiaNoturno`:
- `clientes.xlsx` – todos os clientes (situação TODOS: ativo, inativo, cancelado, bloqueado), com razão, fantasia, CNPJ/CPF, endereço, etc.
- `contas-a-receber.xlsx` – contas a receber EM ABERTO (período alargado 01/01/2010 a 31/12/2035), por cliente, com documento, emissão, vencimento, valor, juros, saldo.
- `contas-a-pagar.xlsx` – contas a pagar EM ABERTO (mesmo período), por fornecedor.
- `fornecedores.xlsx` – todos os fornecedores (1.383), com razão, fantasia, CNPJ, endereço, cidade, telefone.
- `vendas-ultimos-90-dias.xlsx` – vendas de balcão BAIXADAS de 18/09 a 16/12/2026 (nível de pedido: id, data, cliente, total geral, total líquido, desconto).
- `contas-financeiras.xlsx` – plano de contas de movimento (classes: vendas em dinheiro/cartão/pix, recebimentos, pagamentos, sangria, despesas), com tipo ENTRADA/SAIDA.

**Limite achado:** o relatório de **Vendas** só exporta no máximo **90 dias por vez** ("Intervalo máximo de dias permitido é: 90"). Então o histórico completo de vendas não sai de uma vez por aqui – teria que repetir por blocos de 90 dias, ou vir do backup do banco (caminho 2). As outras telas (clientes, contas, fornecedores) não têm esse limite.

**O que ainda falta para a migração completa:** ver a seção seguinte (2ª rodada) – quase tudo já saiu.

### Cópia pelos relatórios – 2ª rodada, histórico completo (16/12/2026) – FEITA
Mesmo jeito (Relatório → Excel, só leitura, usuário TESTE DE API). Como quase todo relatório só aceita **90 dias por vez**, o histórico saiu em blocos de 89 dias, de 30/06/2024 até 16/12/2026. Antes de 30/06/2024 não há registro (a CP começou a usar o Noturno por volta de ago/2024). Total na pasta `C:\CopiaNoturno`: 68 arquivos. Nomes no padrão `tipo-AAAA-MM-DD_AAAA-MM-DD.xlsx` (início_fim do bloco).
- `vendas-itens-*.xlsx` (10 blocos) – **itens de cada venda** (Vendas → Relatório, tipo LISTA PRODUTO / SERVICO, filtro EMISSAO, tipo de pedido TODOS, situação TODOS): pedido, data, cliente, placa, produto, descrição, quantidade, valores. Serve para a curva ABC de período longo.
- `produtos-inventario-custo-estoque-ativos.xlsx` – produtos ativos com marca, estoque atual e custo base (Estoque → Produto → Relatório, tipo INVENTARIO). Não há produtos inativos. Os tipos Analítico e Lista de preço pedem um filtro (marca/grupo) e não saem "todos de uma vez".
- `recebidas-*.xlsx` (10 blocos) – contas a receber **BAIXADAS** (recebidas), analítico, por vencimento.
- `pagas-*.xlsx` (10 blocos) – contas a pagar **BAIXADAS** (pagas), analítico, por vencimento.
- `compras-*.xlsx` (10 blocos) – entradas de compra (Compra → Entrada → Relatório, analítico, situação TODOS): fornecedor, emissão, entrada, documento, total produtos, desconto, total nota. Só cabeçalho da nota, sem os itens.
- `devolucoes-2026-09-18_2026-12-16.xlsx` – devoluções de venda. A primeira devolução (nº 1) é de 27/10/2026, então esse arquivo já é o histórico todo.
- `entregas-*.xlsx` (9 blocos) – controle de entregas (situação TODOS), de out/2024 em diante.
- `caixa-*.xlsx` (10 blocos) – movimento de caixa analítico (situação ATIVO): id, data, ocorrência, conta de movimento, conta patrimonial, centro de custo, operador, histórico, valor.

- `orcamentos-*.xlsx` (10 blocos, 3ª rodada) – orçamentos de balcão (Vendas → Orçamento → Relatório, analítico, situação TODOS): id, data, vendedor, cliente, total geral, total líquido, desconto, placa. Antes de 30/06/2024 não há orçamento. Total na pasta agora: 78 arquivos.

**Não saiu / observações:**
- Cheques: **não há nenhum cheque** no Noturno (busca de 01/01/2024 a hoje, situação TODOS, vazia). O erro do relatório vem daí.
- Itens das notas de compra: o Noturno não tem relatório por item (Compra → Entrada só agrupa por fornecedor/segmento/cidade; Estoque → Produto "Movimento do estoque" mostra só a posição numa data). Os itens estão nos XML das notas.
- **XML das notas de compra (16/12/2026):** salvos pelo Compra → Download XML → botão direito → **Salvar XML** (só grava em disco o XML que já está no Noturno; **não** usar "Download XML" nem "Manifestar", que falam com a SEFAZ). O Noturno grava em `C:\NoturnoSysUtils\DFe\Processed` e esvazia essa pasta logo depois, por isso a cópia tem que ser feita na hora. Copiados **134 XML** para `C:\CopiaNoturno\Processed` (as ~140 notas mais recentes, sobretudo 2026). As notas mais antigas (jul/2024 até ~fim de 2025) **não** ficaram salvas: nas tentativas seguintes a pasta já aparecia vazia. Notas em vermelho na lista não têm XML no Noturno. Para o resto: pedir ao Brenndo o backup do banco, ou à contadora os XML de compra.
- Grupos: o relatório de grupo está bloqueado ("Recurso desabilitado") e a busca não acha grupos – a CP não usa grupo de produto.
- Vendedores: não há cadastro separado exportável; o nome do vendedor já vem em cada linha de vendas e orçamentos.
- Os arquivos têm dados de clientes e fornecedores: ficam só no servidor da CP, **não** vão para o repositório.
- O Excel do servidor mostrou "Falha na Ativação do Produto" no fim, mas ainda salvou normalmente.

## Telas do Noturno que faltavam (16/12/2026, só olhando)
| Tela | O que tem | Usam? | No sistema novo |
|---|---|---|---|
| Estoque › Price List | tabela de preços por lista | **Não** (nenhuma cadastrada) | não precisa |
| Estoque › Locar produto | código → locação atual → nova locação | Sim (endereçamento) | já tem campo locação; fazer tela rápida "trocar locação" |
| Estoque › Diversos (cadastro) | CEST/enquadramento, CFOP, CST, Fabricante, Gôndola, Impressora de pré-separação, Locação, NCM, Origem, Tributação, Unidade | Sim | tabelas auxiliares do cadastro de produto |
| Estoque › Diversos › Locação | locações no formato `20-01-A-01`, com tamanho, alocado e espaço livre | Sim (centenas) | importar a lista; mostrar espaço livre |
| Financeiro › Duplicata mercantil | duplicata por fatura | Quase nada (1 desde 2024) | simples, baixa prioridade |
| Financeiro › Recibo avulso | recibo com data, hora, nome, valor e referente | **Sim** (58 desde 2024: salário, vale, bonificação) | fazer tela de recibo avulso com impressão |
| Financeiro › Requisição | requisição de compra a prazo (ex.: diesel no posto), situação aberto/baixado/cancelado | Pouco (~27 desde 2024, 5 em aberto) | fazer tela simples |
| Financeiro › Centro de Custo | cadastro | **Não** (só o código 0, sem nome) | não precisa |
| Sistema › Escrituração Fiscal | Sintegra, SPED PIS/Cofins, SPED Fiscal | Sim (contadora pega) | gerar os três arquivos |
| Sistema › Perfil de usuário | 6 perfis: Administrador, Estoquista, Vendedor, Auxiliar Administrativo, Operador de Caixa, Gerente de RH. Cada perfil tem uma grade por tela: Abrir, Novo, Modificar, Buscar, Apagar, Imprimir, Gráfico, Relatório | Sim | criar os mesmos 6 perfis; o relatório de perfil está "Recurso desabilitado", então a grade de cada perfil é conferida com o Wender |
| Sistema › Cadastro de usuário | usuários com login (código + nome) | Sim | recriar na virada (nomes fora do repositório) |

Obs.: não existe menu "Fiscal" no topo nesta versão; o fiscal fica em Sistema › Escrituração Fiscal.

## Prévia atualizada (16/12/2026)
- Perfis iguais aos 6 do Noturno: Administrador, Estoquista, Vendedor, Auxiliar Administrativo, Operador de Caixa, Gerente de RH. A prévia já aberta antes troca os perfis antigos sozinha.
- Desconto: até 10% para vendedor, caixa e auxiliar (era 5% até 22/12/2026), digitado em %; acima disso o sistema pede a senha do supervisor.
- Estoque › Locar produto (Ctrl+Alt+L) igual ao Noturno: código → descrição e locação atual → nova locação → Confirmar.
- Recibo avulso, Requisição e o cadastro de locações já existiam.
- **Dados reais (clientes, vendas, contas) NÃO vão para a prévia**, que é aberta na internet. Eles entram quando o sistema for instalado no servidor da loja, a partir de `C:\CopiaNoturno`.
- Teste novo: perfis, desconto de 5% e locar produto (15 testes passando).

## Pendências da virada e da contadora (16/12/2026)
Pedido do Luiz: fazer o que dá sem resposta de ninguém. Tudo com teste automático (23 testes passando).
- **Importar do Noturno:** botão "Abrir planilha do Noturno (.xlsx)" em Sistema › Importar. Reconhece as colunas do Noturno (RAZAO, APELIDO, CNPJ_CPF, CUSTOBASE…) e limpa o lixo das células. Produto entra **sem** CST/CFOP do Noturno e marcado "tributação a revisar" (pedido da contadora).
- **Fiscal (contadora):** campos novos no produto (CST IBS/CBS, cClassTrib, monofásico, revisar); regime IBS/CBS e % do crédito do Simples nas Configurações; texto do crédito de ICMS (LC 123, art. 23) sai sozinho na NF-e para CNPJ. Relatórios novos: Revisão da tributação (com MVA por NCM), Compras e vendas por CFOP, ST e monofásicos, Notas de entrada. Todo XML de compra fica guardado.
- **Pacote do mês para a contadora:** Escrituração Fiscal › "Gerar o pacote (.zip)": planilhas, XMLs, Sintegra e um LEIA-ME. Padrão: mês anterior, dia 10.
- **Sintegra:** gera o arquivo (registros 10, 11, 50, 54, 75, 90). A contadora confere antes de transmitir.
- **Boleto Bradesco (CNAB 400):** tela nova (menu Financeiro): gera a remessa e lê o retorno (quem pagou). Falta o código da empresa, agência e conta (o gerente passa) e o banco validar um arquivo de teste.
- **Pix:** duplicata sai com QR Code e copia e cola quando a chave Pix está nas Configurações.
- **DANFE A4** (NF-e) e **cupom NFC-e 80mm**, com "sem valor fiscal" enquanto a emissão for simulada.
- **Pedidos do site:** NÃO vai ser usado (Luiz, 16/12/2026): o site e a prévia servem só para o cliente ver as funções do sistema, não recebem pedido. O código ficou desligado (só liga se puser SUPABASE_URL/SUPABASE_KEY no servidor).
- **Instalação no servidor da loja:** pasta `sistema/instalacao/`: `instalar.ps1` (liga junto com o Windows, porta só na rede da loja; não mexe no Noturno nem nas pontes), `atualizar.ps1` (faz backup antes), `config-exemplo.cmd`.
- **Backup:** todo dia 22h, 30 dias guardados, cópia opcional para outro disco/Google Drive. Restaurar: `node scripts/backup.js restaurar <arquivo>`.
- **Documentos:** `instalacao/ROTEIRO-TROCA.md` (passo a passo da troca), `instalacao/MANUAL.md` (o que cada função faz), `instalacao/EMISSOR-NFE.md` (como a emissão funciona, instalar e testar).
- [x] Emissor de NF-e/NFC-e: feito dentro do sistema, sem serviço pago (21/12/2026, ver no fim)
- [ ] Respostas da contadora às 10 perguntas

## Catálogo, histórico, https e atualização (18/12/2026)
Pedido do Luiz. 30 testes automáticos passando.
- **Catálogo do site** (`sistema/catalogo.js`): o sistema novo alimenta a mesma tabela e as mesmas fotos que a ponte alimenta hoje; o site não muda. Preço, estoque da matriz (menos o reservado; Tucumã não conta) e fotos, a cada 5 min. Começa **desligado**: liga em Configurações no dia da troca, com a PonteCP desligada. Para se mais de 20% dos produtos fosse sumir do site.
- **Histórico do Noturno** (`public/core/historico.js`): importa todas as planilhas de uma vez, só para consulta. As de **compras** foram testadas com os arquivos reais (69 notas); as outras só com planilhas inventadas, porque os arquivos estão no servidor. Se a coluna tiver outro nome, a tela pede para escolher.
- As planilhas do Noturno começam com 3 linhas de nome e endereço da loja: a importação de cadastros também passou a pular essas linhas (antes daria erro).
- **Https na rede da loja** (`instalacao/https.ps1`): para a câmera do celular. Precisa de IP fixo no servidor. Testado no PC, ainda não num celular.
- **Atualização que volta sozinha** (`instalacao/atualizar.ps1`): testada com uma versão quebrada de propósito; voltou com os dados. Falta testar com a tarefa do Windows no servidor.
- **Ponte do catálogo parada desde 15/12, 18h02** (visto no servidor em 18/12, só leitura): o programa roda, mas o Noturno recusa toda leitura com "ClientID inválido" (792 tentativas seguidas). O último envio certo foi às 17h57 de 15/12, com 2.815 produtos. A configuração da ponte não muda desde 20/10, então a chave deixou de valer do lado do Noturno. Falta o suporte reativar ou mandar outra. Nada foi ajustado. O teste das ~150 tabelas (15/12, 19h37) foi feito com a chave já recusada: não prova que ela só abre produtos.
- **MDF-e:** o Noturno tem e o nosso não. A CP não usa (Wender, 18/12) → não fazer.
- **Respostas do Wender de 18/12:** crédito de devolução vale 2 meses e só para o dono; Tucumã não emite nota; todas as contas antigas vão para o sistema novo; sem aviso de "saiu para entrega". Feito no sistema. Lista em `FALTA-PERGUNTAR.md`.
- **XML de saídas para a contadora:** no Noturno, Vendas › NFC-e (e também NF-e) › 3.Relatório › período, Situação TODOS, "Enviar XML: SIM" › E-Mail. A tela mostra o zip em `C:\NoturnoSysUtils\Temp`: copiar com a tela aberta e sair **sem enviar**. O mesmo arquivo serve às duas telas, então copiar um antes de gerar o outro. Set a nov/2026 retirado em 18/12: 683 NFC-e e 90 NF-e, mais 17 cancelamentos. Os 23 números que faltam estão "EM ABERTO" no Noturno (20 NFC-e e 3 NF-e, nunca transmitidas).
- **Impressoras da loja (fotos do Wender, 18/12):** financeiro e caixa têm HP LaserJet M1132 MFP (A4); a frente tem uma Epson de cupom. A NFC-e só sai do computador do caixa, que tem impressora A4: por isso o papel do cupom agora é escolhido por computador e a NFC-e também sai em A4. Falta a impressora de etiqueta.
- **Respostas do Wender (21/12):** a Epson da frente é a TM-T20X com papel de 80 mm; a NFC-e do caixa sai na HP em folha A4; desconto de revenda em 10% por enquanto; Tucumã provavelmente sem impressora de etiqueta.
- **Respostas do Wender (22/12):** etiqueta do estoque é uma Elgin L42 PRO (até 108 mm de largura, driver do Windows); certificado A1; contas do caixa: Stone e Bradesco. Etiqueta de 50 x 30 mm, duas por linha: o sistema já imprime assim, falta testar na Elgin. O Banco do Brasil não é mais usado: saiu da venda e a conta ficou como "INATIVO", só para o histórico.

## Emissão direta na SEFAZ, igual ao Noturno (21/12/2026)
Pedido do Luiz: sem emissor pago. Fica em `sistema/sefaz/` e só liga com o certificado da loja no servidor; na prévia a nota continua simulada.
- **Faz:** NF-e e NFC-e com QR Code, cancelamento, carta de correção, inutilização, consulta, estorno (NF-e de devolução) e contingência da NFC-e com reenvio sozinho.
- **Conferido:** 772 de 773 notas reais refeitas passaram no esquema oficial, com chave e QR Code iguais aos do Noturno. O resto foi testado com uma SEFAZ de mentira. **Nenhuma nota foi enviada para a SEFAZ.**
- **Cuidado na troca:** o Noturno e o sistema novo não podem emitir na mesma série ao mesmo tempo.
- [ ] Teste em homologação com o certificado e o CSC da loja
- [ ] CNPJ e contato da Next Level para o responsável técnico
- [x] Contadora respondeu em 23/12 (PIS/COFINS, CFOP, IBS/CBS, Lei 12.741) e gerou os CSC de teste e produção. Regras em `EMISSOR-NFE.md`; CST 49 fora das autopeças e IBS/CBS a partir de 01/03/2027 confirmados (ela manda a alíquota efetiva todo mês); NF-e e NFC-e liberadas para homologação; percentuais da Lei 12.741 respondidos em 30/12 (6,3175% federal e 3,1825% estadual). Falta a lista de MVA do estado, que ela vai mandar.
Passo a passo: `sistema/instalacao/EMISSOR-NFE.md`.

## Ensaio da instalação (21/12/2026, em um PC da Next Level)
- Instalação do zero: 19 s. Atualização: 13 s. Volta do backup: 18 s. Versão estragada de propósito: a anterior voltou sozinha em 31 s, com os dados.
- Importados 1.488 produtos (estoque conferido). Clientes, fornecedores e contas foram inventados: as planilhas reais estão só no servidor da loja. Histórico ensaiado com vendas inventadas: 36.000 itens de 12.000 pedidos em 20 s, sem mexer no estoque; a venda seguinte seguiu a numeração.
- Venda à vista e a prazo, recebimento, entrada, NFC-e simulada, 40 relatórios, fechamento de caixa e cupom na tela: tudo certo.
- **Corrigido:** o sistema não voltava depois de cair (o Agendador do Windows não religa nesse caso). Agora o `iniciar.cmd` liga de novo em cerca de 10 s.
- **Corrigido:** o instalador confere se o sistema abriu mesmo e avisa se a rede do Windows está como Pública.
- Tela do estoquista em tamanho de celular: separação de um pedido completa. Leitor de código de barras testado com câmera simulada.
- **Planilhas reais (21/12):** as 77 planilhas foram importadas em um banco temporário e apagadas do PC no fim. Todas as quantidades e valores bateram com o Noturno (contas, caixa, compras, vendas, orçamentos, entregas, estoque e custo); nas vendas só houve centavos de arredondamento. Tempo total: 51 s.
- **Corrigido com as planilhas reais:** o caixa não entrava (valor na coluna SALDO, conta, banco e centro só com número, transferência em duas linhas com o mesmo número); o já pago das contas em aberto se perdia; APELIDO nas vendas e orçamentos é o vendedor; o pago das baixas é saldo + haver, na data do pagamento; importar cadastro ou conta de novo duplicava. Virou teste em `testes/virada.test.js`.
- Cerca de um quarto dos itens vendidos é de produto que não está mais ativo: entra com a descrição, sem ligar ao cadastro.
- **Servidor da loja:** sobra memória, processador e disco; rede Privada e IP fixo; Node.js instalado; porta 8090 livre. **Atenção:** o Windows é de avaliação e vence por volta de 06/02/2027.
- Folhas de treinamento por função: `sistema/instalacao/treinamento.html`.
- [ ] Falta: celular de verdade na rede (certificado e câmera), reiniciar o Windows e ver ligar sozinho, impressoras da loja, nota em homologação.

## Instalação na loja: 28 e 29/12/2026 (provável)
- Folha do passo a passo: `sistema/instalacao/segunda-e-terca.html`. É instalação e teste; a troca do Noturno é outro dia.
- Versão nova ensaiada em 23/12: instalação do zero e atualização do ensaio (10 s, com os dados) sem falhas; venda, recebimento, entrada, NFC-e simulada e 40 relatórios.
- `servidor.ps1` (reiniciar, guardar e voltar): guarda um ponto antes dos testes e tira tudo depois. Testado.

## Compra e entrada de nota (22/12/2026, pedidos do Wender)
- **Entrada pelo estoquista** (`core/nota.js`, tela no `estoquista.js`): XML › ligar produto (sugere parecidos e lembra na próxima) › unidades por caixa › contagem às cegas › concluir. Substitui as 3 planilhas: ST, frete, custo e preço saem de `CALC.entrada`. Fica para o administrador, com o motivo, se a contagem não bater, o NCM não tiver MVA (e a nota não trouxer ST) ou o preço mudar mais de 30%.
- **O que comprar** (`oQueComprar` em `core/relatorios.js`): 30/60/90 dias, motivo, transferência entre lojas, caixa fechada e pedido por fornecedor. O Wender compra de um fornecedor só, com várias marcas: campo `junto` no Cadastro de Marca.
- Baixar a nota sozinho da SEFAZ depende do certificado digital da loja: não foi feito.

## Boleto Bradesco com código de barras (28/12/2026)
- O boleto sai impresso com código de barras depois da remessa. O gerador foi conferido com arquivos de verdade, que não entram no repositório.
- Boleto importado do Noturno não vai de novo para o banco; o retorno acha ele pelo documento e valor.
- O banco só protesta sozinho se isso for ligado em Configurações › Boleto (começa desligado, igual à remessa do Noturno).
- 29/12: conferido com a remessa atual da loja. Cada boleto leva também a linha tipo 2 com a instrução de Configurações › Boleto.
- O número da próxima remessa é o da última do Noturno + 1, visto **no dia da troca** (o Noturno continua gerando até lá). Os números ficam só no computador do Luiz.
- **Falta:** o banco aceitar o primeiro arquivo.

## Revisão geral antes da instalação (30/12/2026)
- Dia da loja simulado com os quatro usuários, sem dados de exemplo, e todas as telas abertas por perfil no computador e no celular. 69 testes automáticos passando (novo: `testes/dinheiro.test.js`).
- **Corrigido:** devolução pagava sem o desconto da venda; devolução em dinheiro de venda a prazo não paga tirava do caixa; pagamento parcial não tinha estorno; estorno apagava o que já vinha pago do Noturno; título parcelado e estornado dobrava a dívida; troco saía do Pix; NFC-e e NF-e na mesma venda; venda com nota estornada não faturava de novo; custo médio errado ao refazer entrada; cheque compensado sem volta; dois cliques em Gravar gravavam duas vezes; lucro sem o desconto; saldo inicial contado nas duas lojas.
- **Avisos novos:** boleto que já está no banco e foi mudado aqui; produto reservado para outro cliente.
- **Devoluções nos relatórios e na tela inicial:** duas opções, descontar (padrão) ou não. Desconta no dia e no vendedor da venda; a comissão acompanha a opção. "Vendas por forma de pagamento" não tem a opção.
- A remessa só registra boleto novo. Baixa e alteração de boleto são pedidas no Net Empresa.
- Venda feita num dia e recebida no outro conta na venda do primeiro e no caixa do segundo.
- **Revisão de segurança (30/12/2026):** 13 pontos; corrigidos todos menos o http dos PCs (abaixo) e dois menores (sessão de 16 h; horário de acesso só conferido ao entrar). Testes em (`testes/seguranca.test.js`), 77 testes no total. Mudou no uso: senha com 8 ou mais, só administrador mexe em usuários e perfis, vendedor vê a fila mas não faz contagem, `C:\SistemaCP` só abre para administradores, aviso de backup atrasado, cópia extra com senha (`BACKUP_SENHA`).
- [ ] PCs usam http na rede da loja: a rede do sistema tem que ser separada do Wi-Fi de clientes. O https já existe para o celular.
- [ ] Decidir com a loja: vendedor pode baixar o preço direto no item (hoje pode; o limite de 10% vale só para o desconto).
