# Usado pelo atualizar.ps1 e pelo https.ps1: liga, para e confere só o sistema da CP (pelo número do processo).
# Não mexe no Noturno nem na PonteCP, que também usam o node.
# So o Windows (SYSTEM) e os administradores abrem a pasta: ali ficam o banco, os backups e a senha do certificado
function Protect-Pasta([string]$Pasta) {
  New-Item -ItemType Directory -Force -Path $Pasta | Out-Null
  & icacls $Pasta /inheritance:r /grant:r '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Nao consegui proteger a pasta $Pasta." }
}
function Stop-SistemaCP([string]$Pasta, [switch]$SemTarefa) {
  # Avisa o iniciar.cmd que é para parar mesmo (senão ele liga de novo)
  if (Test-Path "$Pasta\logs") { [IO.File]::WriteAllText("$Pasta\logs\parar", '') }
  if (-not $SemTarefa) { Stop-ScheduledTask -TaskName 'SistemaCP' -ErrorAction SilentlyContinue }
  $arq = "$Pasta\logs\servidor.pid"; if (-not (Test-Path $arq)) { return }
  $num = [int](Get-Content $arq -Raw).Trim(); $p = Get-Process -Id $num -ErrorAction SilentlyContinue
  if ($p -and $p.ProcessName -eq 'node') { Stop-Process -Id $num -Force; $p.WaitForExit(10000) | Out-Null }
  Remove-Item $arq -Force
  Start-Sleep -Seconds 1
}
function Start-SistemaCP([string]$Pasta, [switch]$SemTarefa) {
  if ($SemTarefa) { Start-Process -FilePath 'cmd.exe' -ArgumentList "/c `"$Pasta\instalacao\iniciar.cmd`"" -WorkingDirectory $Pasta -WindowStyle Hidden } else { Start-ScheduledTask -TaskName 'SistemaCP' }
}
# Espera o sistema responder com o banco aberto
function Test-SistemaCP([string]$Pasta, [int]$Segundos = 90) {
  $porta = 8090; if (Test-Path "$Pasta\config.cmd") { $m = Select-String -Path "$Pasta\config.cmd" -Pattern '^\s*set PORTA=(\d+)' | Select-Object -First 1; if ($m) { $porta = $m.Matches[0].Groups[1].Value } }
  $fim = (Get-Date).AddSeconds($Segundos)
  while ((Get-Date) -lt $fim) {
    try { if ((Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 -Uri "http://127.0.0.1:$porta/saude").StatusCode -eq 200) { return $true } } catch { }
    Start-Sleep -Seconds 2
  }
  return $false
}
