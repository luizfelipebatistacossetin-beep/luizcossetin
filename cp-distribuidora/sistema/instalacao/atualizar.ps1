# Atualiza o sistema já instalado: faz backup, troca os arquivos e liga de novo. Rodar COMO ADMINISTRADOR.
#   powershell -ExecutionPolicy Bypass -File .\atualizar.ps1
param([string]$Pasta = 'C:\SistemaCP')
$ErrorActionPreference = 'Stop'
if (-not (Test-Path "$Pasta\server.js")) { Write-Host "Não achei o sistema em $Pasta. Use o instalar.ps1." -ForegroundColor Red; exit 1 }

Write-Host 'Parando o sistema...'
Stop-ScheduledTask -TaskName 'SistemaCP' -ErrorAction SilentlyContinue
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*server.js*' -and $_.CommandLine -notlike '*Ponte*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }

Push-Location $Pasta
try {
  if (Test-Path config.cmd) { cmd /c "call config.cmd && node scripts/backup.js agora" } else { & node scripts/backup.js agora }
  $origem = Split-Path -Parent $PSScriptRoot
  robocopy $origem $Pasta /E /XD node_modules dados backup logs testes .vercel /XF config.cmd /NFL /NDL /NJH /NJS /NP | Out-Null
  if ($LASTEXITCODE -ge 8) { throw 'Erro ao copiar os arquivos.' }
  & npm ci --no-audit --no-fund; if ($LASTEXITCODE -ne 0) { throw 'npm ci falhou' }
  & npm run build; if ($LASTEXITCODE -ne 0) { throw 'build falhou' }
} finally { Pop-Location }

Start-ScheduledTask -TaskName 'SistemaCP'
Write-Host 'Atualizado e ligado de novo.' -ForegroundColor Green
