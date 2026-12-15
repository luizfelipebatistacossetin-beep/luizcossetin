# Sistema novo – CP Distribuidora (produtos de limpeza)

Anotações para continuar o projeto em qualquer sessão. **Não guardar senhas aqui.**

## Objetivo
Fazer um sistema próprio para a CP Distribuidora, com o nosso layout, para substituir o
sistema atual deles, o **Noturno**:
1. Levantar todas as funções do Noturno (acesso ao servidor da loja pelo AnyDesk, **só quando o Luiz/Gabriel pedir**).
2. Copiar essas funções para o sistema novo.
3. Ajustar com o que o cliente quer a mais e a menos.

## O que já existe (até 15/12/2026)
- Site/catálogo: `cp-distribuidora.vercel.app` (Vercel) lendo produtos do Supabase.
- "Ponte" (`C:\PonteCP` no servidor da loja): programa Node.js que lê a API do Noturno
  a cada 5 min e manda os produtos (nome, preço, estoque, fotos) para o Supabase.
  Guia: artefato "Ponte CP Distribuidora – Passo a passo da instalação".
- Servidor da loja: Windows, usuário `administrator`, acesso por AnyDesk. Contato técnico do Noturno: Brenndo.
- Robô de fotos: às 11:15 e 18:05 manda as fotos dos produtos para o site, a partir do PC do Wender
  (ligado, desbloqueado, Noturno aberto e sem outras telas abertas). A foto vai em Estoque › Produto,
  campo "Foto 01", e o produto precisa ser salvo. A tela "Recover Image" não deve ser fechada.
  Telas do Noturno já vistas: Estoque › Produto, Etiqueta Térmica.
  Existe um PDF "Manual fotos no site CP" (feito na conversa "Servidor e inf…" do app Claude).
- Outros artefatos da CP: "Avalie e Ganhe", "Feriado Consciência Negra", "Relatório de Campanha (14 a 24/10)".

## Acesso ao AnyDesk
O Claude na nuvem (Claude Code web) **não consegue abrir o AnyDesk**: é um programa de desktop
e a rede deste ambiente não deixa. Caminhos possíveis quando chegar a hora:
- Luiz abre o AnyDesk no computador dele e grava a tela / manda prints de cada tela do Noturno; ou
- usar o Claude no app de desktop com controle do computador (computer use), com o AnyDesk aberto.

## Status
- [ ] Respostas do cliente às perguntas (ver PERGUNTAS.md)
- [ ] Levantamento das funções do Noturno (via AnyDesk)
- [ ] Mapa de funções: Noturno × sistema novo
- [ ] Protótipo do layout
