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

Testes: `npm test`.

## Simulado até ligar de verdade

NF-e e NFC-e (sem valor fiscal), boleto (só o modelo), gaveta do caixa. O WhatsApp só abre a conversa com o texto pronto.
