# Reinicia o sistema, guarda um ponto limpo antes dos testes ou volta para ele. Rodar COMO ADMINISTRADOR, na pasta "instalacao":
#   powershell -ExecutionPolicy Bypass -File .\servidor.ps1 reiniciar
#   powershell -ExecutionPolicy Bypass -File .\servidor.ps1 guardar     (antes de testar)
#   powershell -ExecutionPolicy Bypass -File .\servidor.ps1 voltar      (apaga o que foi feito depois do "guardar")
# Não mexe no Noturno nem na PonteCP.
param([Parameter(Mandatory = $true)][ValidateSet('reiniciar', 'guardar', 'voltar')][string]$Fazer, [string]$Pasta = 'C:\SistemaCP', [switch]$SemTarefa, [switch]$Sim)
$ErrorActionPreference = 'Stop'
$adm = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $SemTarefa -and -not $adm) { Write-Host 'Abra o PowerShell como Administrador e rode de novo.' -ForegroundColor Red; exit 1 }
if (-not (Test-Path "$Pasta\server.js")) { Write-Host "Não achei o sistema em $Pasta." -ForegroundColor Red; exit 1 }
$Pasta = (Resolve-Path $Pasta).Path.TrimEnd('\'); $ponto = "$Pasta\backup\ponto-limpo.json.gz"
if ($Fazer -eq 'voltar') {
  if (-not (Test-Path $ponto)) { Write-Host 'Não tem ponto guardado. Nada foi mudado.' -ForegroundColor Red; exit 1 }
  $quando = (Get-Item $ponto).LastWriteTime.ToString('dd/MM/yyyy HH:mm')
  Write-Host "Vai voltar o sistema para como estava em $quando. Tudo o que foi lançado depois sai." -ForegroundColor Yellow
  if (-not $Sim -and (Read-Host 'Escreva VOLTAR para continuar') -ne 'VOLTAR') { Write-Host 'Nada foi mudado.'; exit 0 }
}
. "$PSScriptRoot\ligar-parar.ps1"
# Faz o backup na hora e guarda com outro nome (o do dia continua saindo às 22h)
function Save-Ponto([string]$Destino) {
  $antes = Get-Date
  cmd /c "(if exist config.cmd call .\config.cmd) & set BACKUP_COPIA=& set BACKUP_PASTA=$Pasta\backup\ponto& node scripts/backup.js agora" | Out-Host
  $novo = Get-ChildItem "$Pasta\backup\ponto\backup-cp-*.json.gz" -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -ge $antes.AddSeconds(-2) } | Select-Object -First 1
  if (-not $novo) { throw 'o backup falhou' }
  Move-Item $novo.FullName $Destino -Force
}
$erro = ''
Write-Host 'Parando o sistema...'
Stop-SistemaCP $Pasta -SemTarefa:$SemTarefa
Push-Location $Pasta
try {
  if ($Fazer -eq 'guardar') { Save-Ponto $ponto }
  if ($Fazer -eq 'voltar') {
    Save-Ponto "$Pasta\backup\antes-de-voltar-$(Get-Date -Format 'yyyyMMdd-HHmmss').json.gz"
    cmd /c "(if exist config.cmd call .\config.cmd) & node scripts/backup.js restaurar `"$ponto`"" | Out-Host
    if ($LASTEXITCODE -ne 0) { throw 'não consegui voltar o ponto' }
  }
} catch { $erro = $_.Exception.Message } finally { Pop-Location }
Write-Host 'Ligando...'
Start-SistemaCP $Pasta -SemTarefa:$SemTarefa
$abriu = Test-SistemaCP $Pasta 90
if ($erro) { Write-Host "Não deu certo: $erro." -ForegroundColor Red }
if (-not $abriu) { Write-Host "O sistema não abriu. Veja $Pasta\logs\servidor.log." -ForegroundColor Red }
if ($erro -or -not $abriu) { exit 1 }
$fim = @{ reiniciar = 'Reiniciado e funcionando.'; guardar = 'Ponto guardado. Pode testar à vontade.'; voltar = 'Voltou para o ponto limpo e está funcionando.' }
Write-Host $fim[$Fazer] -ForegroundColor Green
