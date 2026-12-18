@echo off
rem Liga o sistema da CP. Quem chama 'e a tarefa "SistemaCP" do Agendador (ao ligar o servidor).
cd /d "%~dp0.."
if exist config.cmd call .\config.cmd
if not exist logs mkdir logs
set ARQ_PID=%CD%\logs\servidor.pid
node server.js >> logs\servidor.log 2>&1
