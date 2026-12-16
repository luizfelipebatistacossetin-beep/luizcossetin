# Lições da Universo para a CP (16/12/2026)

O que mais deu trabalho na instalação da Universo (26/11 a 15/12/2026), virado em perguntas e passos para a CP.
Fonte: anotações e conversas do projeto Universo. Sem nomes de funcionários, senhas, IDs ou IPs.

Em números, na Universo:
- Foram mais de 150 pacotes de atualização em 2 semanas depois da virada, quase todos pedidos por vídeo ou áudio.
- Só a etiqueta da Zebra levou uns 12 pacotes.
- O sistema ficou fora do ar 13 minutos numa atualização.
- Uma "lentidão" levou 2 dias para achar a causa.

## 1. O que deu trabalho e como evitar na CP

### Antes da instalação (servidor, rede, PCs)
| Problema na Universo | Como evitar na CP |
|---|---|
| Servidor com 8 GB de RAM; o banco do sistema antigo comia 4,4 GB e o sistema novo ficou sem memória. Uma exportação travou o servidor de noite. | Ver CPU, RAM, disco e o que roda no servidor **antes** de marcar a instalação. Abaixo de 16 GB, pedir RAM antes. Exportar dados pesados só de noite. |
| Servidor sem senha no Windows e sem senha no acesso remoto. Pastas do sistema antigo compartilhadas na rede. | Na instalação: senha do Windows e do acesso remoto criadas pelo dono, e lista do que está compartilhado. |
| AnyDesk grátis caía a cada 5 min e tinha espera de 15 min. Colar comando falhava. Instalar cada pacote virou uma novela. | Decidir **antes** a ferramenta de acesso ao servidor (RustDesk, AnyDesk pago ou Tailscale) e deixar a atualização em **1 clique, com backup e volta automática**. |
| O PC do escritório estava em outra rede (outro roteador). As impressoras pelo nome não funcionavam. | Mapear a rede: todos os PCs na mesma faixa, IP fixo no servidor e nos PCs que compartilham impressora. |
| PCs diferentes: sem PowerShell, só Chrome, um PC de 2 núcleos que travava. | Fazer a **lista dos PCs** antes: quem usa, Windows, navegador, se é fraco, qual impressora. |
| Câmera do celular só funciona com https. | Se o estoque for usar câmera do celular, já instalar com https na rede da loja. |
| Backup na nuvem (Google Drive) nunca foi ligado, porque dependia do dono entrar na conta. | Ligar o backup na nuvem **no dia da instalação**, com o dono junto. |
| Tailscale no plano grátis, que não é para uso comercial. | Escolher o plano certo antes de liberar o acesso de fora. |

### Impressoras e etiquetas (o que mais gerou retrabalho)
| Problema | Como evitar |
|---|---|
| Etiqueta da Zebra: tamanho do rolo, 2 por linha, driver com papel errado, "Cópias = 2" imprimindo em dobro, código de barras grande, texto cortado. Mais ou menos 12 pacotes. | Pedir **foto da etiqueta atual colada na peça**, modelo da impressora, tamanho do rolo e quantas por linha. Calibrar com a loja numa ligação só, antes da virada. |
| Impressora compartilhada de outro PC ficava "offline" quando o PC estava desligado ou mudava de IP. | Saber qual PC "empresta" cada impressora e fixar o IP dele. |
| Fonte da tela confundia 6, 8 e 0 nos preços. Botão de excluir ficava escondido no monitor pequeno. | Testar as telas no **monitor real da loja** antes da virada. |

### Virada (troca do sistema antigo)
| Problema | Como evitar |
|---|---|
| Pedidos e OS **abertos** no sistema antigo não vieram, e foi preciso trazer às pressas. | Puxar também o que está aberto: orçamentos, pedidos, entregas pendentes, reservas e consignações. |
| Só vieram as contas em aberto. Depois quiseram ver os **pagos antigos** e o histórico. | Trazer **tudo** do Noturno desde o início (a CP já pediu "tudo"): pagos, compras, vendas e devoluções. |
| Limpeza do financeiro decidida na hora: vencidos antigos (qual ano corta?), renegociados, cheques "já pagos" que estavam abertos. | Perguntar antes o **corte**: conta vencida até que ano sai? Conferir com o financeiro a lista de abertos antes de gravar. |
| A licença do sistema antigo expirou logo depois da virada. | Fazer a **cópia completa** do Noturno (backup e todas as tabelas) antes de desligar. Saber até quando o Noturno fica liberado. |
| O treino em paralelo foi zerado na virada e levou junto cadastros feitos no treino (condições de pagamento). | O que for configurado no treino tem que ser marcado para **ficar** na virada. |
| Último número da nota e do boleto (nosso número) foram conferidos na hora. | Anotar na véspera e conferir de novo no momento da troca. |

### Depois da virada
| Problema | Como evitar |
|---|---|
| Regras de senha e permissão mudaram várias vezes: desconto, quem libera, quem diminui estoque, quem cancela. | Fechar **antes** a tabela de "quem pode o quê" e "até quanto de desconto sem senha". O Wender assina em cima. |
| Regra de comissão mudou 3 vezes. | CP diz que não tem comissão: confirmar para que usam a tela Comissão. |
| Travamentos com muitos itens (53 mil peças, cotação com 36 mil itens). | Já construir com listas paginadas e limite. Testar com a base real do Noturno antes de entregar. |
| Pedidos chegando por vídeo e áudio, sem detalhe, de várias pessoas. | Um canal só para pedidos e **um responsável na loja** que junta e prioriza. |
| Atualização em horário de loja derrubou o sistema por 13 minutos. | Atualizar fora do horário, com teste antes e volta automática. |
| Uma parte do trabalho ficou numa conta do Claude que se perdeu. | Todo código no repositório git, sempre. |
| Chave de API colada no chat e no PowerShell. | Segredos só digitados pelo dono na tela do sistema, nunca por chat. |

## 2. Perguntas novas para a CP (por causa das lições)
Juntar com as que já estão em `FALTA-PERGUNTAR.md`.

### Para o Wender
```
1. Pode me passar o modelo do computador que vai ser o servidor (ou foto da etiqueta dele)? Quanto de memória ele tem?
2. Esse servidor roda mais alguma coisa além do Noturno?
3. Todos os computadores da loja estão na mesma internet/roteador? Tem mais de um roteador?
4. Manda uma lista dos computadores: quem usa cada um e qual impressora sai dele.
5. Manda foto de uma etiqueta colada na peça e da impressora de etiqueta (com o modelo). Quantas etiquetas tem por linha no rolo?
6. Quem pode dar desconto e até quantos %? Acima disso, quem libera?
7. Quem pode cancelar venda, mexer no estoque e dar baixa em conta?
8. Conta vencida muito antiga: até que ano pode ficar fora do sistema novo?
9. Tem orçamento, pedido, entrega ou reserva em aberto no Noturno que precisa continuar no sistema novo?
10. Até quando o Noturno fica liberado depois da troca (para consulta)?
11. Quem da loja vai ser o responsável por juntar os pedidos de mudança e falar com a gente?
12. Qual horário a loja fecha, para fazermos atualização sem atrapalhar?
```

### Do nosso lado (Next Level), antes de instalar
- [ ] Ver CPU, RAM, disco e serviços do servidor da CP. Isso também escolhe o modelo da IA grátis.
- [ ] Definir a ferramenta de acesso remoto e a atualização em 1 clique, com backup e volta automática.
- [ ] Mapa da rede e lista dos PCs, impressoras e celulares.
- [ ] Calibrar etiqueta e cupom com a loja numa chamada, antes da virada.
- [ ] Testar o sistema com a base real (todos os produtos e clientes) e no monitor da loja.
- [ ] Tabela de permissões e descontos aprovada pelo Wender.
- [ ] Backup na nuvem ligado no dia da instalação.
- [ ] Cópia completa do Noturno antes de desligar.
- [ ] Puxar os abertos e o histórico completo, com a lista de abertos conferida pelo financeiro.
- [ ] Na virada: último número de NF-e, NFC-e e boleto conferido; primeira nota real acompanhada.
