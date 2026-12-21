# Instala o sistema da CP no servidor da loja. Rodar no PowerShell COMO ADMINISTRADOR, dentro da pasta "instalacao":
#   powershell -ExecutionPolicy Bypass -File .\instalar.ps1
# Não mexe no Noturno nem nas tarefas PonteCP / PonteCPFotos.
param([string]$Pasta = 'C:\SistemaCP', [int]$Porta = 8090)
$ErrorActionPreference = 'Stop'

if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Write-Host 'Abra o PowerShell como Administrador e rode de novo.' -ForegroundColor Red; exit 1
}

# 1) Node.js 20 ou mais novo
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { Write-Host 'Falta o Node.js. Instale a versão LTS (winget install OpenJS.NodeJS.LTS ou nodejs.org), feche e abra o PowerShell e rode de novo.' -ForegroundColor Red; exit 1 }
$ver = [int]((& node -v).TrimStart('v').Split('.')[0])
if ($ver -lt 20) { Write-Host "O Node.js é a versão $ver. Precisa da 20 ou mais nova." -ForegroundColor Red; exit 1 }

# 2) Copia o sistema (sem dados, backups e testes)
$origem = Split-Path -Parent $PSScriptRoot
Write-Host "Copiando o sistema para $Pasta..."
New-Item -ItemType Directory -Force -Path $Pasta | Out-Null
robocopy $origem $Pasta /E /XD node_modules dados backup logs certs testes .vercel /XF config.cmd /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { Write-Host 'Erro ao copiar os arquivos.' -ForegroundColor Red; exit 1 }

Push-Location $Pasta
try {
  Write-Host 'Instalando as bibliotecas (precisa de internet)...'
  & npm ci --no-audit --no-fund; if ($LASTEXITCODE -ne 0) { throw 'npm ci falhou' }
  & npm run build; if ($LASTEXITCODE -ne 0) { throw 'build falhou' }

  # 3) Configuração local (fica só neste servidor)
  if (-not (Test-Path "$Pasta\config.cmd")) { Copy-Item "$Pasta\instalacao\config-exemplo.cmd" "$Pasta\config.cmd"; (Get-Content "$Pasta\config.cmd") -replace 'PORTA=8090', "PORTA=$Porta" | Set-Content -Encoding ascii "$Pasta\config.cmd" }

  # 4) Banco e senha do primeiro acesso
  cmd /c "call .\config.cmd && node scripts/backup.js primeiro-acesso"
} finally { Pop-Location }

# 5) Liga sozinho quando o servidor liga (e volta se cair)
$acao = New-ScheduledTaskAction -Execute 'cmd.exe' -Argument "/c `"$Pasta\instalacao\iniciar.cmd`"" -WorkingDirectory $Pasta
$gat = New-ScheduledTaskTrigger -AtStartup
$cfg = New-ScheduledTaskSettingsSet -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
$quem = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName 'SistemaCP' -Action $acao -Trigger $gat -Settings $cfg -Principal $quem -Description 'Sistema de gestão da CP Distribuidora (Next Level)' -Force | Out-Null

# 6) Libera a porta só na rede da loja
if (-not (Get-NetFirewallRule -DisplayName 'Sistema CP' -ErrorAction SilentlyContinue)) {
  New-NetFirewallRule -DisplayName 'Sistema CP' -Direction Inbound -Protocol TCP -LocalPort $Porta -Action Allow -Profile Private,Domain | Out-Null
}

Start-ScheduledTask -TaskName 'SistemaCP'
. "$PSScriptRoot\ligar-parar.ps1"
if (-not (Test-SistemaCP $Pasta 60)) { Write-Host "Instalou, mas o sistema não abriu. Veja $Pasta\logs\servidor.log." -ForegroundColor Red; exit 1 }
$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.PrefixOrigin -in 'Dhcp','Manual' -and $_.IPAddress -notlike '169.*' } | Select-Object -First 1).IPAddress
Write-Host ''
Write-Host 'Pronto.' -ForegroundColor Green
Write-Host "Neste servidor:     http://localhost:$Porta"
Write-Host "Nos outros PCs:     http://${ip}:$Porta"
$publica = Get-NetConnectionProfile -ErrorAction SilentlyContinue | Where-Object { $_.NetworkCategory -eq 'Public' }
if ($publica) { Write-Host "ATENÇÃO: a rede '$($publica[0].Name)' está como Pública no Windows. Assim os outros PCs e celulares NÃO abrem o sistema. Se for a rede da loja, mude para Privada: Configurações > Rede e Internet > propriedades da rede." -ForegroundColor Yellow }
Write-Host "Backup todo dia às 22h em $Pasta\backup (30 dias). Para copiar também para outro disco, edite BACKUP_COPIA em $Pasta\config.cmd."
Write-Host "Log do sistema:     $Pasta\logs\servidor.log"
