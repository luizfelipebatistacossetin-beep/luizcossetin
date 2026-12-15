# Sistema novo â€“ CP Distribuidora (produtos de limpeza)

AnotaÃ§Ãµes para continuar o projeto em qualquer sessÃ£o. **NÃ£o guardar senhas nem chaves aqui**
(senhas do AnyDesk/Windows, `client_id` do Noturno e chave secreta do Supabase ficam fora do repositÃ³rio).

## Objetivo
Fazer um sistema prÃ³prio para a CP Distribuidora, com o nosso layout, para substituir o
sistema atual deles, o **Noturno ERP**:
1. Levantar todas as funÃ§Ãµes do Noturno (acesso ao servidor da loja pelo AnyDesk, **sÃ³ quando o Luiz/Gabriel pedir**).
2. Copiar essas funÃ§Ãµes para o sistema novo.
3. Ajustar com o que o cliente quer a mais e a menos.
4. Aproveitar o que jÃ¡ foi montado para o catÃ¡logo (Supabase, pontes, site) para migrar os dados
   do Noturno para o sistema novo, do mesmo jeito que foi feito para o catÃ¡logo.

Fonte principal: doc "CP Distribuidora â€“ Tudo sobre o Noturno e o servidor" (15/12/2026).

## DecisÃµes jÃ¡ tomadas (Luiz, 15/12/2026)
- **Funcionamento:** roda pela internet e Ã© instalado na loja, do mesmo jeito que o sistema da **Universo**
  (usar a Universo como modelo). A internet da loja Ã© estÃ¡vel.
- **Aparelhos:** computador e celular.
- **HistÃ³rico:** trazer o histÃ³rico do Noturno (clientes, produtos, vendas antigas).
- **Quem aprova:** o dono da CP; o Luiz fala direto com ele.
- **AnyDesk:** a loja libera qualquer horÃ¡rio, mas o acesso sÃ³ acontece quando o Luiz/Gabriel pedir.
- Contrato, valor e prazo do Noturno nÃ£o fazem parte do nosso levantamento.

## Regra principal (Luiz, 15/12/2026, noite)
- **FunÃ§Ãµes: exatamente as mesmas do Noturno.** Tudo o que eles usam hoje tem que existir e funcionar do mesmo jeito,
  para a loja nÃ£o pedir para acrescentar nem tirar nada na virada. Nada de cortar funÃ§Ã£o "porque nÃ£o usam muito".
- **AparÃªncia: mais bonita (padrÃ£o Next Level/Universo), mas com tudo NO MESMO LUGAR do Noturno.** Mesmos menus na mesma
  ordem (Sistema, Vendas, ServiÃ§o, Estoque, Compra, Financeiroâ€¦), mesmos botÃµes dentro de cada menu, mesmas abas nas telas
  (Busca, Cadastro, RelatÃ³rioâ€¦), mesmos botÃµes embaixo (Novo, Modificar, Gravar, Abortar, Apagar, Imprimir, Sair) e
  **mesmos atalhos de teclado** (ex.: Ctrl+Alt+T etiqueta matricial, Home = modificar, Esc fecha). O funcionÃ¡rio tem que achar
  tudo sem treinamento. Muda sÃ³ o visual (cores, Ã­cones, fontes, espaÃ§amento).
- Falta levantar: a lista completa dos atalhos de teclado do Noturno (estÃ£o nos menus e nas dicas dos botÃµes).
- **Extras vÃªm depois, aos poucos, quando o Luiz pedir**: IA, relatÃ³rios novos etc. NÃ£o inventar extra antes disso.
- Os mÃ³dulos que a CP nÃ£o usa (Frota, ServiÃ§o/OS, Almoxarifado, DoctorCar, Marketplace) ficam de fora.

## O que o dono pediu (Ã¡udio de 15/12/2026)
- Quer que o Luiz vÃ¡ atÃ© a loja com uma **pauta** para conversarem pessoalmente.
- **Prioridade 1:** o sistema novo rodando normal, fazendo o que o Noturno faz hoje. O resto vai sendo
  acrescentado com o uso ("a gente vai mexendo e vai acrescentando").
- **Prioridade 2 â€“ TucumÃ£ como segundo estoque:**
  - Uma operaÃ§Ã£o em TucumÃ£ com **estoque separado**: o dono vÃª daqui o estoque de lÃ¡, o que estÃ£o fazendo,
    a agenda da pessoa de lÃ¡ e tira relatÃ³rios.
  - LÃ¡ vende desse estoque, **sem mexer no estoque da loja de Xinguara** (a loja faz conferÃªncia diÃ¡ria e
    nÃ£o pode bagunÃ§ar).
  - ConferÃªncia diÃ¡ria em TucumÃ£ tambÃ©m? Ainda a decidir com a pessoa de lÃ¡.
  - Levar produtos da loja para TucumÃ£ **nÃ£o pode gerar nada fiscal** (sÃ³ movimento interno, para nÃ£o gerar despesa);
    lÃ¡ Ã© venda normal. âš ï¸ Confirmar com o contador como fazer isso sem risco fiscal.

## O que jÃ¡ existe (atÃ© 15/12/2026)

### Caminho dos dados hoje
- **Produtos, preÃ§o e estoque:** Noturno (API local no servidor) â†’ ponte do servidor â†’ Supabase â†’ site.
- **Fotos:** Noturno â†’ pasta `C:\NoturnoSysUtils\Photos` (servidor, PC do Wender, PC do Estoque) â†’ pontes de fotos â†’ Supabase â†’ site.
- Nada volta do site para o Noturno: o pedido sai pelo WhatsApp e a loja lanÃ§a a venda Ã  mÃ£o.

### Site / catÃ¡logo
- EndereÃ§o: `cpdistribuidorapa.com.br` (o antigo `cp-distribuidora.vercel.app` continua no ar).
- CÃ³digo: GitHub `luizfelipebatistacossetin-beep/cp-distribuidora`, branch `main`
  (`index.html`, `api/produtos.js`, pasta `instalar/`).
- Hospedagem: Vercel, time next-level24, projeto cp-distribuidora (publica sozinho a cada push).
- DomÃ­nio no Registro.br: A â†’ 216.198.79.1, CNAME www â†’ Vercel, TXT do Google. Search Console verificado, sitemap enviado.
- `/api/produtos` lÃª o Supabase em pÃ¡ginas de 1.000 e guarda a resposta por 5 min.
- `/instalar/` serve `ponte.js`, `fotos.ps1`, `robo.ps1`, `recover.ps1`, `diag.ps1`, `diag2.ps1`,
  `teste-foto.ps1`, `apagar-foto.js`, `sonda.ps1`.
- CatÃ¡logo com carrinho que fecha pelo WhatsApp; sem pagamento online.
- Regras de exibiÃ§Ã£o: categorias Limpeza e estÃ©tica / Equipamentos e acessÃ³rios / Ã“leos e fluidos;
  peÃ§as automotivas (~1.347) e grupo DIVERSOS escondidos; ordem: em estoque com foto â†’ em estoque sem foto â†’
  esgotado com foto â†’ esgotado sem foto (Limpeza primeiro); limita o pedido ao estoque; preÃ§o zero = "PreÃ§o sob consulta";
  fotos inteiras em fundo branco, sem foto mostra a marca.
- Dados da loja no site: Rua Pioneiro, 791, Marajoara, Xinguara â€“ PA; WhatsApp (94) 98410-2520; 08hâ€“11h e 13hâ€“18h.

### Supabase (banco do site)
- Projeto `cp-distribuidora` (twuanfncbxidvpixkfez), regiÃ£o SÃ£o Paulo.
- Tabela `produtos`: `id_interno` (chave), `codigo`, `nome`, `descricao`, `categoria`, `marca`, `preco`,
  `estoque`, `foto_url`, `ativo`, `atualizado_em`. O site sÃ³ lÃª os ativos.
- Tabela `ocultos`: `tipo` (`grupo`, `palavra`, `produto`) e `valor` â€“ esconde itens sem apagar.
- Armazenamento pÃºblico `fotos`: `PRODUTO_*`, `C_PRODUTO_*`, `K_PRODUTO_*`.
- Chave publicÃ¡vel no site (sÃ³ leitura); chave secreta sÃ³ nos `config.txt` das trÃªs mÃ¡quinas.

### Computadores da loja (todos por AnyDesk; IDs e senhas fora deste arquivo â€“ ver o doc de 15/12)
| Computador | Windows / usuÃ¡rio | Papel |
|---|---|---|
| Servidor | SERVIDOR-WL / administrator | Noturno + API na porta 30051; ponte de produtos (`C:\PonteCP`) |
| PC do Wender | Wender / user | Uso da loja; robÃ´ do Recover e ponte de fotos (`C:\PonteCPFotos`, prefixo `C_`) |
| PC do Estoque | "NoPC: ESTOQUE" | Cadastro de fotos; ponte de fotos (`C:\PonteCPFotos`, prefixo `K_`) |

- Um quarto AnyDesk apareceu nos recentes; nÃ£o identificado.
- AnyDesk gratuito: derruba a sessÃ£o em ~5 min, uma sessÃ£o por vez. Digitar em pedaÃ§os curtos (letras se perdem; Caps Lock passa).
- O servidor desliga nos fins de semana; a ponte volta sozinha.
- **NÃ£o fechar/desligar:** Noturno do servidor, tarefas PonteCP/PonteCPFotos, PC do Wender em horÃ¡rio comercial,
  tela "Recover Image" quando aparecer sozinha. **NÃ£o mexer** em `C:\PonteCP`, `C:\PonteCPFotos`, `C:\NoturnoSysUtils\Photos`.
  **NÃ£o liberar** acesso de convidado nÃ£o autenticado no Windows.

### API do Noturno
- Base `http://127.0.0.1:30051/noturno1/` â€“ sÃ³ responde dentro do servidor.
- Swagger: `/noturno1/swaggerui` e `/noturno1/openapi/swagger.json`.
- Rota usada: `GET /noturno1/macro/query/apimacro`, autenticaÃ§Ã£o pelo cabeÃ§alho `client_id` (feito pelo Brenndo).
- Outras rotas vistas: `/catalogo/{tipo}/produto` (deu "Acesso negado"), `/SistemaService/Login` (usuÃ¡rio numÃ©rico + senha â†’ JWT),
  `/SalesService/Produtos`, `/EstoqueService/Produto`. Tabela citada: `tprodutomarketplace`.
- `apimacro` devolve por produto: `produto`, `preco_venda`, `estoque_disponivel`, `id_produto`, grupo, marca, `nome_arquivo_foto`
  (2.787 produtos em 25/11).
- `Catalogo.Entidades.TProduto` tem mais: descriÃ§Ã£o, cÃ³digo, preÃ§o, estoque, marca, referÃªncia, aplicaÃ§Ã£o, unidade, promoÃ§Ã£o, fotos.
- A API nÃ£o recebe vendas.
- No PC do Wender a porta 30051 sÃ³ tem o serviÃ§o CHATBOT.

### Pontes (Node.js, `ponte.js`)
- **Servidor** (tarefa PonteCP, SYSTEM): a cada 5 min chama a apimacro, grava `produtos` em lotes de 500 por `id_interno`,
  marca inativo o que sumiu, envia fotos e escolhe a foto de cada produto. Log em `C:\PonteCP\ponte.log`.
  Modos: `teste`, `uma-vez`, sem argumento, `fotos`, `fotos-uma-vez`.
- **Fotos** (Wender e Estoque, tarefa PonteCPFotos): envia `PRODUTO_*.jpg` novos/alterados, guarda em `fotos-enviadas.json`.
- **Regra da foto do produto N:** candidatos `PRODUTO_N`, `C_PRODUTO_N` e, se nÃ£o existir produto de id "N0",
  `K_PRODUTO_N0`/`C_PRODUTO_N0`; vence o mais novo.

### Fotos no Noturno
- A foto vai para o banco do Noturno quando o produto Ã© **salvo** (Estoque â€º Produto, "Foto 01"; o site usa sÃ³ a Foto 01).
- Cache local por PC: `PRODUTO_<id><posiÃ§Ã£o>.jpg` (posiÃ§Ã£o 0 = Foto 01). Colide com o Recover (`PRODUTO_<id>.jpg`) â€“
  causou troca de fotos.
- **Recover Image** (Sistema â€º Diversos): exporta todas as fotos do banco para a pasta Photos (~1.025 fotos em 10 s).
  No servidor dÃ¡ "Computador nÃ£o registrado"; sÃ³ funciona no PC do Wender.
- **RobÃ´ RoboRecoverCP** (PC do Wender, 11:15 e 18:05, usuÃ¡rio logado, limite 10 min): `robo-recover.ps1` baixa o
  `recover.ps1` mais novo do site e roda o Recover; se falhar, repete a cada 20 min (atÃ© 4Ã—/dia). Log em `recover.log`.

### Telas do Noturno jÃ¡ vistas
- VersÃ£o: Noturno ERP Cloud v.2026.10.27.01 â€“ ADVANCED x64 (chave de liberaÃ§Ã£o renovada pelo suporte).
- Menu: Sistema Â· Vendas Â· ServiÃ§o Â· Estoque Â· Almoxarifado Â· Compra Â· Financeiro Â· Fiscal Â· Pessoal Â· ExpediÃ§Ã£o.
- Estoque: Produto, Kit, Price List, Grupo, Sub-Grupo, Marca, Diversos, Acerto, BalanÃ§o, ConsignaÃ§Ã£o, Reserva,
  TransferÃªncia, Ajustar PreÃ§o, Etiqueta, Locar produto, Stock.
- Estoque â€º Produto: lista com busca por nome/cÃ³digo (cÃ³digo com zeros, ex. 003111 = id da foto); ficha com vÃ¡rias fotos; grupo e marca.
- Estoque â€º Etiqueta (tÃ©rmica): colunas CÃ³digo, CÃ³d. Barras, DescriÃ§Ã£o, LocaÃ§Ã£o, PreÃ§o Venda, Estoque, QTDE; modelos de etiqueta.
- Financeiro â€º Contas a Receber: tÃ­tulos por nÃºmero/parcela (ex. 11797/2), marcaÃ§Ã£o "dÃ©bito para baixa".

### Pessoas
- **Gabriel (Next Level):** fez site, pontes e robÃ´; cuida de GitHub, Vercel, Supabase.
- **Brenndo:** suporte do Noturno (acesso ao servidor, `client_id`, apimacro, Recover).
- **Ramon:** contato do Noturno no inÃ­cio; ia mandar a doc da API.
- **Wender â€“ dono da CP:** usa o PC "Wender" (Noturno, WhatsApp Business); decide o que aparece no site,
  autoriza instalaÃ§Ãµes e aprova o sistema novo.
- **Equipe do estoque:** cadastra produtos e fotos.

### Outros
- Guia da ponte: artefato "Ponte CP Distribuidora â€“ Passo a passo da instalaÃ§Ã£o".
- PDF "Manual fotos no site CP".
- Outros artefatos da CP: "Avalie e Ganhe", "Feriado ConsciÃªncia Negra", "RelatÃ³rio de Campanha (14 a 24/10)".

## Requisitos para o sistema novo (liÃ§Ãµes do Noturno)
- **Fotos num lugar sÃ³:** armazenamento central com link e data de alteraÃ§Ã£o; nada de pasta local nem nome montado com o id.
- **API aberta e documentada:** produtos, preÃ§o, estoque, grupo, marca e foto, com chave simples, acessÃ­vel de fora.
- **Receber pedidos/vendas do site** e baixar o estoque sozinho.
- **Campos a ter:** cÃ³digo/id, descriÃ§Ã£o, grupo, subgrupo, marca, preÃ§o de venda, estoque disponÃ­vel, locaÃ§Ã£o,
  cÃ³digo de barras, unidade, referÃªncia, aplicaÃ§Ã£o, promoÃ§Ã£o, vÃ¡rias fotos.
- **Telas do dia a dia:** cadastro de produto, etiqueta tÃ©rmica, grupos e marcas, ajuste de preÃ§o, acerto e balanÃ§o,
  transferÃªncia, contas a receber.
- **Rodar na nuvem** (ou servidor que nÃ£o desliga), sem depender de AnyDesk com limite de 5 min.
- **Esconder itens do site sem apagar** (hoje: tabela `ocultos`).

## MigraÃ§Ã£o dos dados (mesmo caminho do catÃ¡logo)
- Produtos, preÃ§o, estoque, grupo e marca **jÃ¡ estÃ£o no Supabase** e atualizam a cada 5 min pela ponte â†’ ponto de partida do sistema novo.
- Para trazer mais campos (cÃ³digo de barras, locaÃ§Ã£o, unidade, referÃªncia, aplicaÃ§Ã£o, subgrupo, promoÃ§Ã£o) e outros cadastros
  (clientes, fornecedores, contas a receber, vendas), pedir ao Brenndo novas macros/colunas e estender a ponte.
- Fotos: usar as do armazenamento `fotos` como carga inicial.

## Acesso ao AnyDesk
SÃ³ quando o Luiz/Gabriel pedir. O Claude na nuvem nÃ£o abre o AnyDesk; no app de desktop dÃ¡ para usar o controle
do computador (computer use) com o AnyDesk aberto, ou o Luiz manda prints/vÃ­deo das telas.

## PendÃªncias herdadas do catÃ¡logo
- [ ] Trocar a chave secreta do Supabase (vazou em prints) e atualizar os trÃªs `config.txt`.
- [ ] Trocar senhas do AnyDesk e do `administrator` do servidor (circularam por mensagem).
- [ ] Fotos do Extractus: recadastrar na Foto 01, salvar e conferir no site.
- [ ] Pedir ao Brenndo que a apimacro traga a foto (ou data da troca da foto).
- [ ] Resolver "Computador nÃ£o registrado" do Recover no servidor (tÃ©cnico).
- [ ] Apagar `C:\PonteCP` que sobrou no PC do Wender.
- [ ] Restaurar o filtro "ParÃ¢metro para pesquisa" do Contas a Receber no PC do Wender, se tiver valor fixo.
- [ ] Registrar vendas do site (hoje lanÃ§adas Ã  mÃ£o).

## Sem confirmaÃ§Ã£o
- Se o Recover exporta sÃ³ a Foto 01.
- Quem Ã© o quarto AnyDesk dos recentes.
- Dias de funcionamento da loja e se o endereÃ§o do site Ã© o atual.
- Se o robÃ´ consegue agendar a repetiÃ§Ã£o com o usuÃ¡rio comum do Windows.

## Plano (definido com o Luiz em 15/12/2026)
Pedido do Wender: **igual ao Noturno de hoje, com o nosso layout.** O Claude levanta o mÃ¡ximo sozinho,
testando e usando o Noturno, para nÃ£o depender de perguntas.

### Regras de seguranÃ§a no Noturno (base real da loja)
- Pode: abrir todas as telas, menus, abas e relatÃ³rios (sÃ³ visualizar na tela), pesquisar, preencher campos
  **sem gravar** e cancelar.
- NÃ£o pode: gravar, alterar ou excluir cadastro; fechar venda, caixa ou pedido; baixar tÃ­tulo; emitir NF-e/NFC-e,
  boleto ou qualquer coisa fiscal; imprimir; mexer em configuraÃ§Ãµes, usuÃ¡rios e permissÃµes.
- Teste que precise gravar â†’ sÃ³ numa **base de testes/treinamento** do Noturno (pedir ao Brenndo) ou com o Luiz junto,
  num registro combinado e desfeito em seguida.
- Usar o **servidor** de preferÃªncia; no PC do Wender evitar 11:15 e 18:05 (robÃ´ de fotos).

### Fase 1 â€“ Levantamento do Noturno (AnyDesk + controle do computador)
1. API: baixar no servidor o `swagger.json` da `noturno1` â†’ lista completa de entidades e campos (base do nosso banco).
2. Percorrer as 10 abas (Sistema, Vendas, ServiÃ§o, Estoque, Almoxarifado, Compra, Financeiro, Fiscal, Pessoal, ExpediÃ§Ã£o),
   botÃ£o por botÃ£o: print de cada tela, campos, obrigatÃ³rios, listas, filtros, atalhos, relatÃ³rios.
3. Simular os fluxos principais sem gravar: cadastro de produto/cliente, venda/PDV, orÃ§amento, compra/entrada de nota,
   contas a receber/pagar, caixa, transferÃªncia, acerto/balanÃ§o, etiqueta.
4. Registrar tudo em `cp-distribuidora/noturno/` (um arquivo por mÃ³dulo + prints).

### Fase 2 â€“ Mapa de funÃ§Ãµes
Tabela Noturno Ã— sistema novo: cada tela com prioridade (1 = dia 1, 2 = depois, 3 = nÃ£o precisa) e o que muda.

### Fase 3 â€“ Banco e migraÃ§Ã£o
Modelo no Supabase baseado nas entidades do Noturno; estender a ponte para trazer clientes, fornecedores,
contas, vendas e histÃ³rico (via novas macros do Brenndo ou API).

### Fase 4 â€“ Layout e protÃ³tipo
Layout no padrÃ£o da Universo; protÃ³tipo das telas principais para o Wender aprovar.

### Fase 5 â€“ ConstruÃ§Ã£o por mÃ³dulos
Cadastros e estoque â†’ vendas/PDV â†’ financeiro â†’ fiscal â†’ TucumÃ£ (segundo estoque) â†’ relatÃ³rios.

### Fase 6 â€“ Virada
Rodar em paralelo com o Noturno, conferir nÃºmeros, migrar o histÃ³rico e desligar o Noturno.

## Status
- [ ] Respostas do cliente Ã s perguntas (ver PERGUNTAS.md)
- [ ] Fase 1 â€“ Levantamento do Noturno â€“ parcial: ver "Telas do Noturno jÃ¡ vistas"
- [ ] Fase 2 â€“ Mapa de funÃ§Ãµes
- [ ] Fase 3 â€“ Banco e migraÃ§Ã£o
- [ ] Fase 4 â€“ Layout e protÃ³tipo
