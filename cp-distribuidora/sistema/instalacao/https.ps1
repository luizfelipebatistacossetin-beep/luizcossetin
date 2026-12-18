# Liga o https (cadeado) na rede da loja. Sem ele o celular não abre a câmera. Rodar COMO ADMINISTRADOR, depois do instalar.ps1:
#   powershell -ExecutionPolicy Bypass -File .\https.ps1 -Ip <IP fixo do servidor>
# Cria um certificado só desta loja, que vale 10 anos. Se o IP do servidor mudar, rode de novo e reinstale o certificado nos celulares.
param([string]$Pasta = 'C:\SistemaCP', [string]$Ip = '', [switch]$Teste)
$ErrorActionPreference = 'Stop'
$adm = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $Teste -and -not $adm) { Write-Host 'Abra o PowerShell como Administrador e rode de novo.' -ForegroundColor Red; exit 1 }
if (-not (Test-Path "$Pasta\server.js")) { Write-Host "Não achei o sistema em $Pasta. Rode antes o instalar.ps1." -ForegroundColor Red; exit 1 }
if (-not $Ip) { $Ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.PrefixOrigin -in 'Dhcp','Manual' -and $_.IPAddress -notlike '169.*' } | Select-Object -First 1).IPAddress }
$Porta = 8443; if (Test-Path "$Pasta\config.cmd") { $m = Select-String -Path "$Pasta\config.cmd" -Pattern '^\s*set PORTA_HTTPS=(\d+)' | Select-Object -First 1; if ($m) { $Porta = [int]$m.Matches[0].Groups[1].Value } }
$ok = [System.Net.IPAddress]::None
if (-not [System.Net.IPAddress]::TryParse($Ip, [ref]$ok)) { Write-Host "IP inválido: $Ip" -ForegroundColor Red; exit 1 }

$loja = if ($Teste) { 'Cert:\CurrentUser\My' } else { 'Cert:\LocalMachine\My' }
$certs = "$Pasta\certs"; New-Item -ItemType Directory -Force -Path $certs | Out-Null
$ate = (Get-Date).AddYears(10); $raiz = $null; $srv = $null
try {
  $raiz = New-SelfSignedCertificate -Type Custom -Subject 'CN=Sistema CP - Loja' -KeyAlgorithm RSA -KeyLength 2048 -HashAlgorithm SHA256 -KeyUsage CertSign, CRLSign -CertStoreLocation $loja -NotAfter $ate -TextExtension @('2.5.29.19={critical}{text}ca=1&pathlength=0')
  $srv = New-SelfSignedCertificate -Type Custom -Subject "CN=$env:COMPUTERNAME" -Signer $raiz -KeyAlgorithm RSA -KeyLength 2048 -HashAlgorithm SHA256 -KeyExportPolicy Exportable -KeyUsage DigitalSignature, KeyEncipherment -CertStoreLocation $loja -NotAfter $ate.AddDays(-1) -TextExtension @("2.5.29.17={text}DNS=$env:COMPUTERNAME&DNS=localhost&IPAddress=$Ip&IPAddress=127.0.0.1", '2.5.29.37={text}1.3.6.1.5.5.7.3.1')
  # Senha sorteada, fica só nesta pasta do servidor
  $b = New-Object byte[] 24; $g = [Security.Cryptography.RandomNumberGenerator]::Create(); $g.GetBytes($b); $senha = [Convert]::ToBase64String($b)
  Export-PfxCertificate -Cert $srv -FilePath "$certs\servidor.pfx" -Password (ConvertTo-SecureString $senha -AsPlainText -Force) -ChainOption EndEntityCertOnly | Out-Null
  [IO.File]::WriteAllText("$certs\senha.txt", $senha)
  # Parte pública, para instalar nos celulares
  Export-Certificate -Cert $raiz -FilePath "$certs\loja.crt" -Type CERT | Out-Null
} finally {
  # A chave que assina é apagada: ninguém consegue criar outro certificado em nome da loja
  if ($srv) { Remove-Item -Path "$loja\$($srv.Thumbprint)" -DeleteKey }
  if ($raiz) { Remove-Item -Path "$loja\$($raiz.Thumbprint)" -DeleteKey }
  # O Windows guarda uma cópia do certificado (sem a chave) nas autoridades intermediárias
  if ($raiz) { $ca = $loja -replace 'My$', 'CA'; if (Test-Path "$ca\$($raiz.Thumbprint)") { Remove-Item -Path "$ca\$($raiz.Thumbprint)" } }
}
if (-not $Teste) {
  & icacls $certs /inheritance:r /grant '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' | Out-Null
  if (-not (Get-NetFirewallRule -DisplayName 'Sistema CP https' -ErrorAction SilentlyContinue)) { New-NetFirewallRule -DisplayName 'Sistema CP https' -Direction Inbound -Protocol TCP -LocalPort $Porta -Action Allow -Profile Private,Domain | Out-Null }
  . "$Pasta\instalacao\ligar-parar.ps1"; Stop-SistemaCP $Pasta; Start-SistemaCP $Pasta
}
$http = 8090; if (Test-Path "$Pasta\config.cmd") { $m = Select-String -Path "$Pasta\config.cmd" -Pattern '^\s*set PORTA=(\d+)' | Select-Object -First 1; if ($m) { $http = $m.Matches[0].Groups[1].Value } }
Write-Host ''
Write-Host 'Pronto.' -ForegroundColor Green
Write-Host "No celular, uma vez: abra http://${Ip}:$http/certificado.crt e instale como certificado de autoridade (CA)."
Write-Host "Depois use sempre:   https://${Ip}:$Porta"
Write-Host 'Os computadores continuam no endereço de antes.'
