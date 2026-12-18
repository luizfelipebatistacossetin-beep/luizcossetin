# Sistema da CP Distribuidora

Mesmas telas, menus, abas, botões e atalhos do Noturno, com a cara da CP.

## Dois jeitos de rodar

| | Prévia | Loja |
|---|---|---|
| Comando | `npm run build` e `npm run previa` (porta 8091), ou Vercel | `npm start` (porta 8090) |
| Banco | dentro do navegador de quem abre (cada aparelho tem o seu) | PostgreSQL em `DATABASE_URL`, ou PGlite na pasta `dados/` |
| Login | botão por perfil, sem senha | usuário e senha (`ADMIN_SENHA` define a primeira senha do `admin`) |
| Dados | produtos reais + movimento de EXEMPLO | só os produtos (com `EXEMPLO=1` cria o movimento de exemplo) |

A tela é a mesma nos dois: ela pergunta `/modo.json` para saber se há servidor.

## Onde fica cada coisa

- `public/core/esquema.js`: todas as telas, campos, abas, botões, menus e atalhos. Campo novo se põe aqui.
- `public/core/acoes.js`: o que cada botão faz (baixar, estornar, faturar, transferir…).
- `public/core/relatorios.js`: relatórios e curva ABC.
- `public/core/api.js`: rotas e permissões. `instalar.js` cria as tabelas, `exemplos.js` os dados de exemplo.
- `public/js/tela.js`: a tela padrão (Busca, Cadastro, Relatório, Gráfico). `especiais.js`: Frente de Caixa, XML, importação, etiqueta etc. `estoquista.js`: celular do estoque.
- `scripts/produtos.js`: recria `public/dados/produtos.json` a partir do catálogo.

- `public/js/ia.js`: assistente com IA (botão Assistente no topo). `server.js` liga a IA no Ollama.
- `public/core/noturno.js` + `xlsx.js`: leitura das planilhas do Noturno. `zip.js`: .zip e CSV do pacote da contadora. `sintegra.js`, `cnab.js` (boleto Bradesco CNAB 400), `pix.js` (Pix copia e cola).
- `backup.js`: backup diário do banco (`scripts/backup.js agora | primeiro-acesso | restaurar <arquivo>`).
- `instalacao/`: instalar e atualizar no servidor da loja, roteiro da troca, manual por função e guia do emissor de nota.

No servidor, variáveis opcionais: `BACKUP_HORA` (22; 0 desliga), `BACKUP_COPIA`, `CATALOGO_URL`/`CATALOGO_CHAVE`/`CATALOGO_MINUTOS` (catálogo do site, `catalogo.js`), `PORTA_HTTPS` (8443, com a pasta `certs/`), `SUPABASE_URL`/`SUPABASE_KEY`/`SITE_TABELA` (pedidos do site, **não usar**), `SITE_TOKEN` (POST `/site/pedido`).

Testes: `npm test`.

## Assistente com IA (sem API paga)

A IA lê o pedido e escolhe um comando: produto, cliente, resumo, contas, relatório, orçamento ou abrir tela.
Quem executa o comando é a tela, pelas mesmas rotas das outras telas. Por isso a IA só vê e faz o que o usuário pode.
Orçamento só é gravado depois que a pessoa confirma na janela.

| | Prévia | Loja |
|---|---|---|
| Onde a IA roda | no navegador de quem abre (Qwen2.5 3B, baixa ~2 GB uma vez; precisa de placa de vídeo) | no servidor, com o [Ollama](https://ollama.com) |
| Celular e PC fraco | não roda: fica o modo simples | usa a IA do servidor |

No servidor:

1. Instale o Ollama e baixe o modelo: `ollama pull qwen2.5:7b`.
2. Rode o sistema normalmente (`npm start`). Ele procura o Ollama em `http://127.0.0.1:11434`.
3. Para trocar: `OLLAMA_URL` (outro endereço) e `OLLAMA_MODELO` (outro modelo).

Qual modelo usar:

- Com placa de vídeo de 8 GB ou mais: `qwen2.5:7b` responde em poucos segundos; com 16 GB, dá para `qwen2.5:14b`.
- Só processador, 16 GB de RAM: `qwen2.5:7b` leva de 10 a 30 segundos por resposta; `qwen2.5:3b` é mais rápido e erra mais.

Se o Ollama estiver desligado, o assistente avisa e entende os pedidos mais comuns sem IA.

## Simulado até ligar de verdade

NF-e e NFC-e (sem valor fiscal; DANFE e cupom já no formato final), gaveta do caixa. O boleto gera a remessa CNAB 400, mas o banco precisa validar antes de usar. O WhatsApp só abre a conversa com o texto pronto.
