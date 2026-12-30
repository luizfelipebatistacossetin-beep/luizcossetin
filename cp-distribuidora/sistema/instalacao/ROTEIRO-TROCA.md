# Roteiro da troca do Noturno pelo sistema novo

Sem senhas, IPs ou dados de cliente neste arquivo. O que for sensível é digitado direto no servidor, na hora.

## Antes (semana da troca)
Folha para levar na instalação (28 e 29/12/2026): `segunda-e-terca.html`.
1. **Servidor**: Windows ligado 24h. O Node.js já está instalado no servidor da loja (visto em 21/12/2026).
   - O Windows do servidor é a versão de **avaliação** (Server 2022 Evaluation) e vencia em cerca de 47 dias, contados de 21/12/2026. Precisa de licença antes disso: vencido, ele desliga sozinho.
2. **Instalar o sistema** (PowerShell como Administrador, dentro da pasta `instalacao`):
   `powershell -ExecutionPolicy Bypass -File .\instalar.ps1`
   - Copia para `C:\SistemaCP`, cria a tarefa **SistemaCP** (liga junto com o Windows), libera a porta 8090 só na rede da loja.
   - A rede da loja tem que estar como **Privada** no Windows do servidor. Se estiver como Pública, os outros PCs não abrem o sistema (o instalador avisa).
   - Mostra a **senha do primeiro acesso** do usuário `admin`: anotar e trocar no primeiro login.
   - Não mexe no Noturno, nem nas tarefas PonteCP / PonteCPFotos.
3. **Backup**: já fica ligado (todo dia 22h, guarda 30 dias em `C:\SistemaCP\backup`).
   Colocar em `C:\SistemaCP\config.cmd` a linha `set BACKUP_COPIA=` apontando para outro disco ou para a pasta do Google Drive. Se a cópia sai do servidor, preencher também `BACKUP_SENHA` (a loja escolhe e guarda): sem ela a cópia não abre.
   Servidor desligado às 22h: o backup sai logo que ligar. O certificado e o `config.cmd` não entram no backup: a loja guarda o arquivo do certificado à parte.
   A pasta `C:\SistemaCP` só abre para administradores: abrir o Bloco de Notas **como administrador** para mudar o `config.cmd`.
   Para testar na hora: `node scripts\backup.js agora`.
4. **Configurações** (Sistema › Configurações), com o Wender:
   - Loja: razão social, CNPJ, IE, endereço, telefone.
   - Fiscal: regime, crédito do Simples (% da contadora), dia do pacote da contadora.
   - Regras da loja: **desligar** "Estoquista dá entrada na nota sozinho quando tudo bate". No começo Wender confere cada nota; quando estiver batendo tudo, ligar e o estoque segue sozinho.
   - Boleto: código da empresa, agência, conta e dígito (estão na remessa e no boleto do Noturno). Próxima remessa: a seguinte à última do Noturno. Próximo nosso número: bem acima do último do Noturno, para não repetir. Depois disso, não gerar mais boleto no Noturno. Pix: chave da loja.
5. **Funcionários e usuários**: cadastrar os funcionários em Pessoal › Funcionário com o **nome igual ao do Noturno** (é por ele que as vendas e contas antigas acham o vendedor). Criar os 4 usuários: dono (Administrador), financeiro (Auxiliar Administrativo), estoque (Estoquista) e quem vende e emite nota (Operador de Caixa, marcando tudo em Orçamento e Reserva nas Permissões por tela). Ver `MANUAL.md`. Cada pessoa troca a própria senha.
6. **IP fixo e https** (a câmera do celular do estoque só abre com https): deixar o IP do servidor fixo e rodar `https.ps1 -Ip <IP>` como Administrador.
   No celular, uma vez: abrir `http://<IP>:8090/certificado.crt`, instalar como certificado de autoridade (CA) e usar sempre `https://<IP>:8443`. Os computadores continuam no endereço de antes.
   Etiqueta: no driver da Elgin L42 PRO do computador do estoque, papel de 107 x 30 mm (a linha com as duas etiquetas), sem margem e escala 100%. Se sair fora do lugar, acertar o espaço e a beirada em Configurações › Impressão.
7. **Testar com dados de mentira** num dia calmo: uma venda à vista, uma a prazo, uma entrada de nota (XML), um recebimento.
   Antes de testar: `servidor.ps1 guardar`. Depois dos testes: `servidor.ps1 voltar` (tira tudo o que foi lançado depois do ponto).

## Dia da troca (melhor fazer à noite ou num sábado à tarde)
1. **Parar de vender no Noturno** (fechar o caixa normalmente).
2. **Exportar do Noturno** (só leitura, sem salvar nada): clientes, fornecedores, produtos com estoque e custo, contas a receber e a pagar em aberto. O Noturno exporta em `.xlsx`. Exportar de novo no dia, também o último bloco do histórico: o que está em `C:\CopiaNoturno` vai só até 16/12/2026.
3. **Importar no sistema novo**: Sistema › Importar › "Abrir planilha do Noturno (.xlsx)". Ordem: fornecedores → clientes → produtos → a receber → a pagar.
   - Ler os avisos no fim: quem não está no cadastro entra só com o nome, e nome repetido precisa ser conferido (são poucos). Importar de novo não duplica.
   - Os produtos entram marcados **"tributação a revisar"**: a contadora confere em Relatórios › Fiscal › Revisão da tributação.
4. **Importar o histórico** (vendas, itens, orçamentos, devoluções, entregas, contas pagas e recebidas, compras e caixa): mesma tela, "Escolher as planilhas do histórico", todas de uma vez, **junto com a `contas-financeiras.xlsx`** (é ela que dá nome às contas do caixa). Tem que ser **antes da primeira venda no sistema novo**, para a numeração não bater.
   - Entra só para consulta: não muda estoque nem saldo do caixa. Importar o mesmo arquivo de novo não repete.
   - Contas do caixa: 1, 16, 17 e 18 entram como Caixa, Banco do Brasil, Bradesco e Stone (conferido com o Wender em 22/12/2026; o Banco do Brasil a loja não usa mais e entra como "INATIVO", só para o histórico). As poucas outras entram como "CONTA nn (NOTURNO)": renomear em Financeiro › Conta Patrimônio.
   - Conferir a coluna Resultado e, depois, o total de vendas de um mês com o Noturno. Se a planilha de vendas não tiver a situação, venda cancelada entra como vendida.
   - Planilha sem custo: o lucro das vendas antigas usa o custo de hoje do produto (é estimado).
5. **Conferir**: total do estoque, total a receber e total a pagar batem com o Noturno? Saldo do caixa e do banco do dia.
6. **Numeração das notas**: conferir no Noturno o último número de NF-e e NFC-e e colocar o próximo no sistema novo (Configurações: próximo número da NF-e e da NFC-e).
7. **Nota fiscal**: parar de emitir no Noturno, pôr o CSC de produção e `NFE_AMBIENTE=producao` no `config.cmd` (a senha do certificado quem digita é a loja). Antes disso, testar em homologação. Passo a passo em `EMISSOR-NFE.md`.
8. **Catálogo do site**, só depois dos produtos importados e conferidos:
   - Preencher `CATALOGO_URL` e `CATALOGO_CHAVE` no `C:\SistemaCP\config.cmd` (direto no servidor) e reiniciar a tarefa SistemaCP.
   - Configurações › Catálogo do site › **Conferir**: mostra o que entra, sai e muda, sem enviar nada.
   - **Desligar a tarefa PonteCP (e a PonteCPFotos)** e só então clicar em **Ligar**. As duas ligadas juntas apagam uma o que a outra mandou.
   - Para voltar atrás: Desligar aqui e ligar a PonteCP de novo.

## Depois (primeiras 2 semanas)
- O Noturno fica **só para consulta** (não vende mais nele).
- Todo dia: ver se a tela inicial do administrador não mostra aviso de backup atrasado.
- Dia 10 (ou o combinado): Escrituração Fiscal › **Gerar o pacote (.zip)** do mês anterior e mandar para a contadora.
- Boleto: a primeira remessa vai com **um boleto só**. Esperar o retorno do banco: se aceitou, mandar os outros; se recusou, parar e a loja fala com o banco.

## Se algo der errado
- **O sistema caiu**: ele liga de novo sozinho em cerca de 10 segundos.
- **Sistema não abre**: no servidor, Agendador de Tarefas › SistemaCP › Executar. O erro aparece em `C:\SistemaCP\logs\servidor.log`.
- **Voltar um backup** (com o sistema parado): `node scripts\backup.js restaurar backup\backup-cp-AAAA-MM-DD.json.gz`.
- **Atualizar o sistema**: `powershell -ExecutionPolicy Bypass -File .\atualizar.ps1` na pasta da versão nova. Faz backup, guarda a versão atual em `C:\SistemaCP-anterior` e, se a nova não abrir, volta a anterior com os dados, sozinho. Com PostgreSQL a volta é só do programa; os dados voltam pelo backup.
- **Voltar para o Noturno** em caso extremo: ele continua instalado e com os dados até o dia da troca.
