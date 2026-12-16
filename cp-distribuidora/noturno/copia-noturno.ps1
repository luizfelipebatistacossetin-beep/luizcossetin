# Cópia dos dados do Noturno (SÓ LEITURA)
# - Só faz GET na API local do Noturno. Não grava, não altera e não apaga nada no Noturno.
# - A senha é digitada na hora por quem tem; não fica salva em lugar nenhum.
# - Os arquivos ficam no próprio servidor, em C:\CopiaNoturno\<data-hora>\ (dados de clientes não saem da loja).
# Uso:  powershell -ExecutionPolicy Bypass -File C:\CopiaNoturno\copia.ps1            (cópia completa)
#       powershell -ExecutionPolicy Bypass -File C:\CopiaNoturno\copia.ps1 -Teste     (só confere o login e conta 1 tabela)
param([switch]$Teste, [string]$Base = 'http://127.0.0.1:30051/noturno1')

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8

# Tabelas copiadas. Ficam de fora as que guardam senha, chave ou certificado
# (tusuario, tapi, tmarketplace, tconfnota, tconfnotaconsumidor, tconfboleto, tdevice, tzwuser, tchatbotdevice).
$TABELAS = @(
  'tempresa','tcidade','testado',
  'tcliente','tavalista','tfornecedor','tfuncionario','tperfilusuario','tacao','tacaoperfil',
  'tproduto','testoque','tlojasestoque','tcodigobarras','tsimilares','tprodutofornecedor','tgrupo','tsubgrupo',
  'tmarca','tunidade','tlocacao','tkit','titenskit','tpricelist','titenspricelist','treservaestoque',
  'tformapagto','tbanco','tcontapatrimonio','tcontacorrente','tcontamovimento','tcentrocusto','tclassconta',
  'treceber','thavreceber','tpagtoreceber','tpagar','thavpagar','tpagtopagar','tduplicata','trecibo',
  'tcaixa','tcheque','tcredito','tcreditosaida','tcobranca','tboleto',
  'tpedido','titenspedido','tpagtopedido','torcamento','titensorcamento','tentrega','titensentrega',
  'tseparacao','texpedicao','tconsiguinacao','titensconsiguinacao',
  'tentradaproduto','titensentrada','tpagtoentrada','tcotacao','titenscotacao','tlistacompra','titenslistacompra',
  'ttransferencia','titenstransferencia','tmovimentoproduto',
  'tnotafiscal','titensnotafiscal','tserie','tcfop','ttributacao','ttributacaooperacao','ttributacaooperacaodetalhe',
  'tagenda'
)

function Ler-Senha([string]$rotulo) {
  $s = Read-Host -AsSecureString $rotulo
  $p = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($p) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p) }
}

# 1) Descobre na documentação da própria API quais campos o login pede
Write-Host 'Lendo a documentação da API do Noturno...' -ForegroundColor Cyan
$doc = Invoke-RestMethod "$Base/openapi/swagger.json"
$op = $doc.paths.'/SistemaService/Login'.get
if (-not $op) { throw 'Não achei a rota de login na documentação.' }
$q = @()
foreach ($par in $op.parameters) {
  $nome = $par.name
  if ($nome -match 'senha|password|pass') { $v = Ler-Senha "Digite: $nome (não aparece na tela)" }
  else { $v = Read-Host "Digite: $nome" }
  $q += ($nome + '=' + [Uri]::EscapeDataString($v))
}
$v = $null

# 2) Login (só leitura de token)
Write-Host 'Entrando...' -ForegroundColor Cyan
$r = Invoke-RestMethod "$Base/SistemaService/Login?$($q -join '&')"
$q = $null
$token = $null
if ($r -is [string]) { $token = $r }
else {
  foreach ($k in 'value','token','Token','access_token','AccessToken','jwt','Jwt') { if ($r.$k -is [string] -and $r.$k.Length -gt 20) { $token = $r.$k; break } }
}
if (-not $token) {
  Write-Host ('Login respondeu, mas não achei o token. Campos da resposta: ' + (($r.PSObject.Properties | ForEach-Object Name) -join ', ')) -ForegroundColor Yellow
  exit 1
}
$H = @{ Authorization = "Bearer $token" }
Write-Host 'Login OK.' -ForegroundColor Green

function Pegar([string]$tab, [int]$top, [int]$skip) {
  $res = Invoke-RestMethod -Headers $H "$Base/$tab`?`$top=$top&`$skip=$skip"
  if ($res -isnot [array] -and $res.PSObject.Properties['value']) { return ,@($res.value) } else { return ,@($res) }
}

if ($Teste) {
  $l = Pegar 'tcliente' 5 0
  Write-Host "Teste OK: a API devolveu $($l.Count) cliente(s) na primeira página. Nada foi gravado." -ForegroundColor Green
  exit 0
}

# 3) Cópia, tabela por tabela, em páginas de 2000
$pasta = 'C:\CopiaNoturno\' + (Get-Date -Format 'yyyyMMdd-HHmm')
New-Item -ItemType Directory -Force $pasta | Out-Null
$log = Join-Path $pasta 'resumo.txt'
"Cópia do Noturno (só leitura) - $(Get-Date)" | Out-File $log -Encoding utf8
$TAM = 2000
foreach ($tab in $TABELAS) {
  $todos = New-Object System.Collections.ArrayList
  $skip = 0
  try {
    while ($true) {
      $pg = Pegar $tab $TAM $skip
      [void]$todos.AddRange($pg)
      if ($pg.Count -lt $TAM) { break }
      $skip += $TAM
    }
    $todos | ConvertTo-Json -Depth 6 -Compress | Out-File (Join-Path $pasta "$tab.json") -Encoding utf8
    $linha = "{0,-28} {1,8} linhas" -f $tab, $todos.Count
    Write-Host $linha -ForegroundColor Green
  } catch {
    $linha = "{0,-28} ERRO: {1}" -f $tab, $_.Exception.Message
    Write-Host $linha -ForegroundColor Yellow
  }
  $linha | Out-File $log -Append -Encoding utf8
}
$token = $null; $H = $null

# 4) Compacta tudo num arquivo só
Compress-Archive -Path "$pasta\*" -DestinationPath "$pasta.zip" -Force
Write-Host "PRONTO. Cópia em $pasta e $pasta.zip. Resumo em $log" -ForegroundColor Green
