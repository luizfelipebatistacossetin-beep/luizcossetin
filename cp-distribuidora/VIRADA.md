# Virada (troca do Noturno pelo sistema novo) – perguntas e o que dá para puxar do Noturno

Nada sensível (senha, CSC, certificado) vai para este repositório: é entregue na hora, direto no sistema novo.

## Acesso aos dados antigos
- A ponte do catálogo usa a **apimacro** (macro feita pelo Brenndo) com o `client_id`. Ela só devolve **produtos**
  (nome, preço, estoque, grupo, marca, foto).
- A API do Noturno tem rota para **tudo** (clientes, vendas, financeiro, usuários, séries de nota, caixa…), ver `noturno/api-noturno.txt`.
  Falta testar no servidor (só leitura) se o mesmo `client_id` abre essas rotas. A rota `/catalogo` já deu "Acesso negado".
- Se não abrir: a API aceita **login com um usuário do Noturno** (`/SistemaService/Login`). Com um usuário só de consulta,
  digitado pela loja (a senha não passa por nós), dá para ler tudo pela API. Assim não depende do Brenndo.

## Perguntas da virada
| # | Pergunta | Dá para puxar do Noturno? |
|---|---|---|
| 1 | Quem vai entregar o **certificado A1** (arquivo .pfx) e digitar a senha no sistema novo? Já tem a renovação prevista? | Não: arquivo e senha ficam com a loja/contadora. A **validade** dá para ver no Noturno. |
| 2 | Confirmam que o **CSC da NFC-e** é o mesmo cadastrado no Noturno? | Sim: está na configuração fiscal do Noturno (copiado na hora, não vai para o repositório). |
| 3 | Qual a **série** usada na NF-e e na NFC-e? Tem mais de uma série/caixa emitindo? | Sim: tabela de séries (`tserie`) e configuração. O **último número** é conferido no dia da troca. |
| 4 | Quem são os **6 usuários**, a função de cada um e o que cada um pode ver/fazer? | Sim: usuários, perfis e permissões (`tusuario`, `tperfilusuario`, `tacaousuario`). Só confirmar com o Wender se continua igual. |
| 5 | O **limite de crédito** dos clientes já está cadastrado no Noturno ou vão definir agora? Qual o limite padrão para cliente novo? | Sim: o limite fica no cadastro do cliente. O padrão para cliente novo é decisão do Wender. |
| 6 | Qual o **saldo do caixa** e de cada conta (banco, Bradesco, Pix) no dia da troca? | Sim: saldo de caixa e contas (`SaldoCaixa`). Conferir com o extrato do banco no dia. |
| 7 | Os **títulos em aberto** (a receber e a pagar) vêm todos do Noturno? Tem algum controlado fora do sistema (caderno, planilha)? | Sim para o que está no Noturno. O que estiver fora, só eles sabem. |
| 8 | **Estoque** de partida: usar o do Noturno no dia ou fazer uma contagem geral antes? | Sim: estoque do Noturno (já vem pela ponte). A contagem é decisão deles. |
| 9 | Quanto tempo querem rodar o sistema novo **junto com o Noturno** antes de desligar? (sugestão: 1 a 2 semanas) | Não: decisão deles. |
| 10 | **Treinamento**: quem aprende primeiro, em que horário (fora do movimento?) e se treina todos juntos ou por função? | Não: decisão deles. |
| 11 | Qual a melhor **data** para a troca (início de mês ajuda no fechamento da contadora)? | Não: decisão deles com a contadora. |

## Texto para mandar ao cliente
```
1. Quem vai cuidar do certificado digital A1 na troca? Ele já tem renovação prevista?
2. O código CSC da NFC-e é o mesmo que está no Noturno?
3. Vocês usam só uma série de nota (NF-e e NFC-e) ou mais de uma?
4. Os 6 usuários continuam os mesmos? O que cada um pode ver e fazer?
5. O limite de crédito dos clientes já está no Noturno? Qual limite para cliente novo?
6. Tem alguma conta a receber ou a pagar controlada fora do Noturno (caderno, planilha)?
7. Querem fazer uma contagem geral do estoque antes da troca ou usar o do Noturno?
8. Por quanto tempo querem usar o sistema novo junto com o Noturno antes de desligar?
9. Treinamento: todos juntos ou por função? Qual horário é melhor?
10. Qual a melhor data para a troca?
```
