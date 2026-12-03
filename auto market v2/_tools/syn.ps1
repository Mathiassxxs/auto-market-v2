$ErrorActionPreference = 'Stop'
$BASE = 'http://127.0.0.1:9333'
$ROOT = 'C:/Users/Mathiasxxs/Documents/Qoder/2026-12-02/04f36b0f'
$script:ws = $null; $script:msgId = 0
function Receive-Message { $ms = New-Object IO.MemoryStream; $buf = New-Object byte[] 4194304; do { $seg = [ArraySegment[byte]]::new($buf); $res = $script:ws.ReceiveAsync($seg, [Threading.CancellationToken]::None).Result; $ms.Write($buf, 0, $res.Count) } while (-not $res.EndOfMessage); return ([Text.Encoding]::UTF8.GetString($ms.ToArray()) | ConvertFrom-Json) }
function Send-Cdp([string]$method, $params) { $script:msgId++; $mid = $script:msgId; $json = @{ id = $mid; method = $method; params = $params } | ConvertTo-Json -Depth 14 -Compress; $bytes = [Text.Encoding]::UTF8.GetBytes($json); $script:ws.SendAsync([ArraySegment[byte]]::new($bytes), [Net.WebSockets.WebSocketMessageType]::Text, $true, [Threading.CancellationToken]::None).Wait(); while ($true) { $msg = Receive-Message; if ($msg.id -eq $mid) { return $msg } } }

$p = Invoke-RestMethod -Method Put -Uri ($BASE + '/json/new?about:blank')
$script:ws = New-Object Net.WebSockets.ClientWebSocket
$script:ws.ConnectAsync([Uri]$p.webSocketDebuggerUrl, [Threading.CancellationToken]::None).Wait()
Send-Cdp 'Runtime.enable' @{} | Out-Null

Get-ChildItem ($ROOT + '/js/*.js') | ForEach-Object {
  $src = [IO.File]::ReadAllText($_.FullName)
  $r = Send-Cdp 'Runtime.compileScript' @{ expression = $src; sourceURL = $_.Name; persistScript = $false }
  if ($r.error) { Write-Output ("ERR  " + $_.Name + " -> " + ($r.error | ConvertTo-Json -Compress)) }
  elseif ($r.result.exceptionDetails) {
    $d = $r.result.exceptionDetails
    Write-Output ("FAIL " + $_.Name + " -> " + $d.text + " @ line " + $d.lineNumber + " col " + $d.columnNumber + " :: " + $d.exception.description)
  } else { Write-Output ("OK   " + $_.Name) }
}
try { $script:ws.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).Wait() } catch {}
