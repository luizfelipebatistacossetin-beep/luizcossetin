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
- **Wender:** usa o PC "Wender" (Noturno, WhatsApp Business).
- **Equipe do estoque:** cadastra produtos e fotos.
- **Dono da CP:** decide o que aparece no site e autoriza instalações.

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
- A função do Wender na loja.

## Status
- [ ] Respostas do cliente às perguntas (ver PERGUNTAS.md)
- [ ] Levantamento das funções do Noturno (via AnyDesk) – parcial: ver "Telas do Noturno já vistas"
- [ ] Mapa de funções: Noturno × sistema novo
- [ ] Protótipo do layout
