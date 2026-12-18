@echo off
rem Configurac~ao do sistema NESTE servidor. O instalador copia este arquivo para C:\SistemaCP\config.cmd.
rem Senhas e chaves ficam s'o aqui no servidor: nunca no GitHub nem no WhatsApp.

set PORTA=8090

rem Backup di'ario: hora (0 desliga) e uma c'opia extra (outro disco, pen drive fixo ou pasta do Google Drive)
set BACKUP_HORA=22
set BACKUP_COPIA=

rem Banco: em branco usa o banco interno (pasta dados). Para PostgreSQL: postgres://usuario:senha@localhost:5432/cp
set DATABASE_URL=

rem Cat'alogo do site: endereco e chave do Supabase. Preencher s'o no dia da troca, aqui no servidor.
rem Depois ligar em Configurac~oes, Cat'alogo do site, com a tarefa PonteCP DESLIGADA.
set CATALOGO_URL=
set CATALOGO_CHAVE=
set CATALOGO_MINUTOS=5

rem IA gr'atis no servidor (Ollama)
set OLLAMA_MODELO=qwen2.5:3b
