param(
  [int]$Port = 8080,
  [string]$Root = 'C:\Users\Mathiasxxs\Documents\Qoder\2026-12-02\04f36b0f'
)

$ErrorActionPreference = 'Stop'
$rootFull = [IO.Path]::GetFullPath($Root).TrimEnd('\')

$mime = @{
  '.html' = 'text/html; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.svg'  = 'image/svg+xml'
  '.json' = 'application/json; charset=utf-8'
  '.ico'  = 'image/x-icon'
  '.woff' = 'font/woff'
  '.woff2' = 'font/woff2'
  '.mp3'  = 'audio/mpeg'
  '.ogg'  = 'audio/ogg'
}

$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Any, $Port)
try {
  $listener.Start()
} catch {
  throw "Nao foi possivel abrir a porta $Port. Feche o processo anterior ou use outra porta (-Port 8081)."
}

Write-Host ''
Write-Host '  AutoMarket 3D - servidor local mobile' -ForegroundColor Green
Write-Host "  Pasta: $rootFull"
Write-Host ''
Write-Host '  No computador:' -ForegroundColor Cyan
Write-Host "    http://localhost:$Port/"
Write-Host '  No celular (mesma rede Wi-Fi):' -ForegroundColor Cyan
try {
  Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object { $_.IPAddress -notmatch '^(127\.|169\.254\.)' } |
    ForEach-Object {
      Write-Host ("    http://{0}:{1}/?touch=1" -f $_.IPAddress, $Port)
    }
} catch {
  Write-Host '    (nao foi possivel listar os IPs; use ipconfig)'
}
Write-Host ''
Write-Host '  Se o celular nao conectar, permita o PowerShell no Firewall do Windows' -ForegroundColor Yellow
Write-Host '  (a primeira execucao costuma abrir o aviso automaticamente).' -ForegroundColor Yellow
Write-Host ''
Write-Host '  Pressione Ctrl+C para encerrar.'
Write-Host ''

function Send-All([System.Net.Sockets.NetworkStream]$stream, [byte[]]$bytes) {
  $stream.Write($bytes, 0, $bytes.Length)
  $stream.Flush()
}

function Send-Text([System.Net.Sockets.NetworkStream]$stream, [int]$code, [string]$reason, [string]$body, [string]$type) {
  $bytes = [Text.Encoding]::UTF8.GetBytes($body)
  $head = "HTTP/1.1 $code $reason`r`nContent-Type: $type`r`nContent-Length: $($bytes.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
  $headBytes = [Text.Encoding]::ASCII.GetBytes($head)
  Send-All $stream $headBytes
  Send-All $stream $bytes
}

while ($true) {
  $client = $listener.AcceptTcpClient()
  try {
    $client.ReceiveTimeout = 5000
    $client.SendTimeout = 5000
    $stream = $client.GetStream()

    $buffer = New-Object byte[] 8192
    $raw = New-Object System.IO.MemoryStream
    while ($raw.Length -lt 65536) {
      $read = $stream.Read($buffer, 0, $buffer.Length)
      if ($read -le 0) { break }
      $raw.Write($buffer, 0, $read)
      $text = [Text.Encoding]::ASCII.GetString($raw.ToArray())
      if ($text.Contains("`r`n`r`n")) { break }
    }
    if ($raw.Length -eq 0) { $client.Close(); continue }

    $request = [Text.Encoding]::ASCII.GetString($raw.ToArray())
    $firstLine = ($request -split "`r`n")[0]
    $parts = $firstLine -split ' '
    if ($parts.Length -lt 2) { Send-Text $stream 400 'Bad Request' '400' 'text/plain; charset=utf-8'; $client.Close(); continue }
    $method = $parts[0].ToUpperInvariant()
    $target = $parts[1]
    if ($method -ne 'GET' -and $method -ne 'HEAD') {
      Send-Text $stream 405 'Method Not Allowed' '405' 'text/plain; charset=utf-8'
      $client.Close()
      continue
    }

    $noQuery = $target.Split('?')[0]
    $path = [Uri]::UnescapeDataString($noQuery)
    if ([string]::IsNullOrWhiteSpace($path) -or $path -eq '/') { $path = '/index.html' }
    $relative = $path.TrimStart('/').Replace('/', [IO.Path]::DirectorySeparatorChar)
    $full = [IO.Path]::GetFullPath((Join-Path $rootFull $relative))

    if (-not $full.StartsWith($rootFull, [StringComparison]::OrdinalIgnoreCase)) {
      Send-Text $stream 403 'Forbidden' '403' 'text/plain; charset=utf-8'
    } elseif (-not (Test-Path -LiteralPath $full -PathType Leaf)) {
      Send-Text $stream 404 'Not Found' '404 - arquivo nao encontrado' 'text/plain; charset=utf-8'
    } else {
      $ext = [IO.Path]::GetExtension($full).ToLowerInvariant()
      $type = $mime[$ext]
      if (-not $type) { $type = 'application/octet-stream' }
      $bytes = [IO.File]::ReadAllBytes($full)
      $head = "HTTP/1.1 200 OK`r`nContent-Type: $type`r`nContent-Length: $($bytes.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
      Send-All $stream ([Text.Encoding]::ASCII.GetBytes($head))
      if ($method -eq 'GET') { Send-All $stream $bytes }
    }
  } catch {
    try { Send-Text $client.GetStream() 500 'Internal Server Error' '500' 'text/plain; charset=utf-8' } catch {}
  } finally {
    try { $client.Close() } catch {}
  }
}
