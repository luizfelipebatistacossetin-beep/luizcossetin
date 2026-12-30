# Atualiza o sistema já instalado. Se a versão nova não abrir, a anterior volta sozinha, com os dados. Rodar COMO ADMINISTRADOR:
#   powershell -ExecutionPolicy Bypass -File .\atualizar.ps1
param([string]$Pasta = 'C:\SistemaCP', [switch]$SemTarefa, [int]$Espera = 90)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path "$Pasta\server.js")) { Write-Host "Não achei o sistema em $Pasta. Use o instalar.ps1." -ForegroundColor Red; exit 1 }
$Pasta = (Resolve-Path $Pasta).Path.TrimEnd('\'); $origem = Split-Path -Parent $PSScriptRoot; $antes = "$Pasta-anterior"
if ($origem -eq $Pasta) { Write-Host 'Rode o atualizar.ps1 da pasta da versão nova, não da pasta instalada.' -ForegroundColor Red; exit 1 }
. "$PSScriptRoot\ligar-parar.ps1"
function Copy-Pasta([string]$De, [string]$Para, [string[]]$Mais) { & robocopy $De $Para @Mais /NFL /NDL /NJH /NJS /NP /R:3 /W:2 | Out-Null; if ($LASTEXITCODE -ge 8) { throw "Erro ao copiar de $De para $Para." } }

Write-Host 'Parando o sistema...'
Stop-SistemaCP $Pasta -SemTarefa:$SemTarefa
$mexeu = $false; $erro = ''
Push-Location $Pasta
try {
  Write-Host 'Fazendo o backup...'
  if (Test-Path config.cmd) { cmd /c "call .\config.cmd && node scripts/backup.js agora" } else { & node scripts/backup.js agora }
  if ($LASTEXITCODE -ne 0) { throw 'o backup falhou' }
  # Cópia inteira da versão que está funcionando, com os dados
  Write-Host "Guardando a versão atual em $antes..."
  if (-not $SemTarefa) { Protect-Pasta $Pasta; Protect-Pasta $antes }
  Copy-Pasta $Pasta $antes @('/MIR', '/XD', "$Pasta\backup", "$Pasta\logs")
  $mexeu = $true
  Write-Host 'Colocando a versão nova...'
  Copy-Pasta $origem $Pasta @('/E', '/XD', 'node_modules', 'dados', 'backup', 'logs', 'certs', 'testes', '.vercel', '/XF', 'config.cmd')
  & npm ci --no-audit --no-fund; if ($LASTEXITCODE -ne 0) { throw 'npm ci falhou' }
  & npm run build; if ($LASTEXITCODE -ne 0) { throw 'build falhou' }
  Write-Host 'Ligando e conferindo...'
  Start-SistemaCP $Pasta -SemTarefa:$SemTarefa
  if (-not (Test-SistemaCP $Pasta $Espera)) { throw 'a versão nova não abriu' }
} catch { $erro = $_.Exception.Message } finally { Pop-Location }

if (-not $erro) { Write-Host "Atualizado e funcionando. A versão anterior ficou em $antes." -ForegroundColor Green; exit 0 }

Write-Host "Não deu certo: $erro." -ForegroundColor Yellow
if ($mexeu) {
  Write-Host 'Voltando para a versão anterior...'
  Stop-SistemaCP $Pasta -SemTarefa:$SemTarefa
  Copy-Pasta $antes $Pasta @('/MIR', '/XD', "$Pasta\backup", "$Pasta\logs")
}
Start-SistemaCP $Pasta -SemTarefa:$SemTarefa
if (Test-SistemaCP $Pasta $Espera) { Write-Host 'A versão anterior está funcionando de novo. Nada foi perdido. Avise a Next Level.' -ForegroundColor Yellow; exit 2 }
Write-Host "O sistema não abriu. Veja $Pasta\logs\servidor.log e chame a Next Level." -ForegroundColor Red; exit 3
