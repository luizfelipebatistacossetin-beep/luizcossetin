# Roteiro da troca do Noturno pelo sistema novo

Sem senhas, IPs ou dados de cliente neste arquivo. O que for sensível é digitado direto no servidor, na hora.

## Antes (semana da troca)
1. **Servidor**: Windows ligado 24h. Instalar o Node.js LTS (`winget install OpenJS.NodeJS.LTS`).
2. **Instalar o sistema** (PowerShell como Administrador, dentro da pasta `instalacao`):
   `powershell -ExecutionPolicy Bypass -File .\instalar.ps1`
   - Copia para `C:\SistemaCP`, cria a tarefa **SistemaCP** (liga junto com o Windows), libera a porta 8090 só na rede da loja.
   - Mostra a **senha do primeiro acesso** do usuário `admin`: anotar e trocar no primeiro login.
   - Não mexe no Noturno, nem nas tarefas PonteCP / PonteCPFotos.
3. **Backup**: já fica ligado (todo dia 22h, guarda 30 dias em `C:\SistemaCP\backup`).
   Colocar em `C:\SistemaCP\config.cmd` a linha `set BACKUP_COPIA=` apontando para outro disco ou para a pasta do Google Drive.
   Para testar na hora: `node scripts\backup.js agora`.
4. **Configurações** (Sistema › Configurações), com o Wender:
   - Loja: razão social, CNPJ, IE, endereço, telefone.
   - Fiscal: regime, crédito do Simples (% da contadora), dia do pacote da contadora.
   - Boleto: código da empresa, agência e conta do Bradesco (o gerente passa). Pix: chave da loja.
5. **Usuários**: criar os 6 com o perfil de cada um (ver `MANUAL.md`). Cada pessoa troca a própria senha.
6. **Testar com dados de mentira** num dia calmo: uma venda à vista, uma a prazo, uma entrada de nota (XML), um recebimento.
   Depois: Sistema › Configurações › **Apagar os exemplos** (só o admin).

## Dia da troca (melhor fazer à noite ou num sábado à tarde)
1. **Parar de vender no Noturno** (fechar o caixa normalmente).
2. **Exportar do Noturno** (só leitura, sem salvar nada): clientes, fornecedores, produtos com estoque e custo, contas a receber e a pagar em aberto. O Noturno exporta em `.xlsx`.
3. **Importar no sistema novo**: Sistema › Importar › "Abrir planilha do Noturno (.xlsx)". Ordem: fornecedores → clientes → produtos → a receber → a pagar.
   - Os produtos entram marcados **"tributação a revisar"**: a contadora confere em Relatórios › Fiscal › Revisão da tributação.
4. **Conferir**: total do estoque, total a receber e total a pagar batem com o Noturno? Saldo do caixa e do banco do dia.
5. **Numeração das notas**: conferir no Noturno o último número de NF-e e NFC-e e colocar o próximo no sistema novo (Configurações: próximo número da NF-e e da NFC-e).
6. **Certificado A1 e CSC**: a loja instala na tela Fiscal › Certificado (a senha não passa por nós).

## Depois (primeiras 2 semanas)
- O Noturno fica **só para consulta** (não vende mais nele).
- Todo dia: conferir se o backup das 22h apareceu na pasta.
- Dia 10 (ou o combinado): Escrituração Fiscal › **Gerar o pacote (.zip)** do mês anterior e mandar para a contadora.
- Boleto: o gerente do Bradesco valida o primeiro arquivo de remessa antes de usar de verdade.

## Se algo der errado
- **Sistema não abre**: no servidor, Agendador de Tarefas › SistemaCP › Executar. O erro aparece em `C:\SistemaCP\logs\servidor.log`.
- **Voltar um backup** (com o sistema parado): `node scripts\backup.js restaurar backup\backup-cp-AAAA-MM-DD.json.gz`.
- **Atualizar o sistema**: `powershell -ExecutionPolicy Bypass -File .\atualizar.ps1` (faz backup antes, sozinho).
- **Voltar para o Noturno** em caso extremo: ele continua instalado e com os dados até o dia da troca.
