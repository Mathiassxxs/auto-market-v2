$ErrorActionPreference = 'Stop'
$BASE = 'http://127.0.0.1:9333'
$ROOT = 'C:/Users/Mathiasxxs/Documents/Qoder/2026-12-02/04f36b0f'
$script:ws = $null; $script:msgId = 0
function Receive-Message { $ms = New-Object IO.MemoryStream; $buf = New-Object byte[] 1048576; do { $seg = [ArraySegment[byte]]::new($buf); $res = $script:ws.ReceiveAsync($seg, [Threading.CancellationToken]::None).Result; $ms.Write($buf, 0, $res.Count) } while (-not $res.EndOfMessage); return ([Text.Encoding]::UTF8.GetString($ms.ToArray()) | ConvertFrom-Json) }
function Send-Cdp([string]$method, $params) { $script:msgId++; $mid = $script:msgId; $json = @{ id = $mid; method = $method; params = $params } | ConvertTo-Json -Depth 14 -Compress; $bytes = [Text.Encoding]::UTF8.GetBytes($json); $script:ws.SendAsync([ArraySegment[byte]]::new($bytes), [Net.WebSockets.WebSocketMessageType]::Text, $true, [Threading.CancellationToken]::None).Wait(); while ($true) { $msg = Receive-Message; if ($msg.id -eq $mid) { if ($msg.error) { throw ($msg.error | ConvertTo-Json -Depth 8 -Compress) }; return $msg.result } } }

$p = Invoke-RestMethod -Method Put -Uri ($BASE + '/json/new?about:blank')
$script:ws = New-Object Net.WebSockets.ClientWebSocket
$script:ws.ConnectAsync([Uri]$p.webSocketDebuggerUrl, [Threading.CancellationToken]::None).Wait()
Send-Cdp 'Page.enable' @{} | Out-Null
Send-Cdp 'Runtime.enable' @{} | Out-Null
Send-Cdp 'Log.enable' @{} | Out-Null

Send-Cdp 'Page.navigate' @{ url = ('file:///' + $ROOT + '/index.html?qa=1') } | Out-Null
$deadline = (Get-Date).AddSeconds(12)
$events = @()
while ((Get-Date) -lt $deadline) {
  try { $msg = Receive-Message } catch { break }
  if ($msg.method -eq 'Runtime.exceptionThrown') {
    $d = $msg.params.exceptionDetails
    $desc = $d.exception.description
    $events += "EXC: $($d.text) | $desc"
  } elseif ($msg.method -eq 'Log.entryAdded') {
    $events += "LOG[$($msg.params.entry.level)]: $($msg.params.entry.text) @ $($msg.params.entry.url):$($msg.params.entry.lineNumber)"
  } elseif ($msg.method -eq 'Runtime.consoleAPICalled') {
    $txt = ($msg.params.args | ForEach-Object { $_.value }) -join ' '
    if ($msg.params.type -eq 'error' -or $msg.params.type -eq 'warning') { $events += "CONSOLE[$($msg.params.type)]: $txt" }
  }
}
$events | Select-Object -Unique | Set-Content -Encoding UTF8 ($ROOT + '/_tools/diag8.log')
$events | Select-Object -Unique | Write-Output
try { $script:ws.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).Wait() } catch {}
