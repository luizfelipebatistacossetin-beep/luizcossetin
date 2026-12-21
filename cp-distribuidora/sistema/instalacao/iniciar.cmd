@echo off
rem Liga o sistema da CP. Quem chama 'e a tarefa "SistemaCP" do Agendador (ao ligar o servidor).
cd /d "%~dp0.."
if exist config.cmd call .\config.cmd
if not exist logs mkdir logs
set ARQ_PID=%CD%\logs\servidor.pid
if exist logs\parar del logs\parar
rem Se o sistema cair, liga de novo em 10 segundos. O arquivo logs\parar (criado pelo ligar-parar.ps1) avisa que foi parado de prop'osito.
:ligar
node server.js >> logs\servidor.log 2>&1
if exist logs\parar exit /b 0
echo %DATE% %TIME% O sistema caiu. Ligando de novo... >> logs\servidor.log
ping -n 11 127.0.0.1 > nul
if exist logs\parar exit /b 0
goto ligar
