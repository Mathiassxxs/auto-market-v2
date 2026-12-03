$ErrorActionPreference = 'Stop'
$BASE = 'http://127.0.0.1:9333'
$ROOT = 'C:/Users/Mathiasxxs/Documents/Qoder/2026-12-02/04f36b0f'
$PFX = $ROOT + '/_shots/etapa8-before-'
$script:ws = $null; $script:msgId = 0
function Receive-Message { $ms = New-Object IO.MemoryStream; $buf = New-Object byte[] 1048576; do { $seg = [ArraySegment[byte]]::new($buf); $res = $script:ws.ReceiveAsync($seg, [Threading.CancellationToken]::None).Result; $ms.Write($buf, 0, $res.Count) } while (-not $res.EndOfMessage); return ([Text.Encoding]::UTF8.GetString($ms.ToArray()) | ConvertFrom-Json) }
function Send-Cdp([string]$method, $params) { $script:msgId++; $mid = $script:msgId; $json = @{ id = $mid; method = $method; params = $params } | ConvertTo-Json -Depth 14 -Compress; $bytes = [Text.Encoding]::UTF8.GetBytes($json); $script:ws.SendAsync([ArraySegment[byte]]::new($bytes), [Net.WebSockets.WebSocketMessageType]::Text, $true, [Threading.CancellationToken]::None).Wait(); while ($true) { $msg = Receive-Message; if ($msg.id -eq $mid) { if ($msg.error) { throw ($msg.error | ConvertTo-Json -Depth 8 -Compress) }; return $msg.result } } }
function Eval([string]$expr) { $r = Send-Cdp 'Runtime.evaluate' @{ expression = $expr; awaitPromise = $true; returnByValue = $true }; if ($r.exceptionDetails) { throw ($r.exceptionDetails | ConvertTo-Json -Depth 10 -Compress) }; return $r.result.value }
function Shot([string]$path) { $r = Send-Cdp 'Page.captureScreenshot' @{ format = 'png' }; [IO.File]::WriteAllBytes($path, [Convert]::FromBase64String($r.data)) }

$p = Invoke-RestMethod -Method Put -Uri ($BASE + '/json/new?about:blank')
$script:ws = New-Object Net.WebSockets.ClientWebSocket
$script:ws.ConnectAsync([Uri]$p.webSocketDebuggerUrl, [Threading.CancellationToken]::None).Wait()
Send-Cdp 'Page.enable' @{} | Out-Null
Send-Cdp 'Runtime.enable' @{} | Out-Null
Send-Cdp 'Emulation.setDeviceMetricsOverride' @{ width = 1366; height = 768; deviceScaleFactor = 1; mobile = $false } | Out-Null

function Nav([string]$url) {
  Send-Cdp 'Page.navigate' @{ url = $url } | Out-Null
  $deadline = (Get-Date).AddSeconds(30)
  while ((Get-Date) -lt $deadline) { if ((Eval 'document.readyState === "complete"') -eq $true) { break }; Start-Sleep -Milliseconds 250 }
  Start-Sleep -Milliseconds 1700
}

foreach ($v in @('entry', 'aisle', 'shelf', 'back', 'produce', 'dairy', 'bakery', 'door', 'exit', 'paid', 'top')) {
  Nav ('file:///' + $ROOT + '/index.html?view=' + $v)
  Shot ($PFX + $v + '.png')
}

Send-Cdp 'Page.addScriptToEvaluateOnNewDocument' @{ source = '(() => { const orig = window.addEventListener; window.addEventListener = function (type, fn, opts) { try { if (type === "load" && typeof fn === "function" && /__qa/.test(Function.prototype.toString.call(fn))) { return; } } catch (e) {} return orig.call(this, type, fn, opts); }; })();' } | Out-Null
Nav ('file:///' + $ROOT + '/index.html?qa=1')
Eval '(() => { const q = window.__qa; q.ui.hideIntro(); q.ui.hideHud(); q.state.started = true; q.player.locked = true; return true; })()' | Out-Null

$views = [ordered]@{
  'entry-inside'   = '-9.3, 7.9, 3.1416, 0.02';
  'entry-plaza'    = '-9.3, 11.0, 0, 0.04';
  'aisle-wide'     = '-4.5, 6.4, 0, -0.02';
  'shelf-close'    = '-3.2, 0.6, -1.5708, -0.1';
  'produce-front'  = '0.6, -9.0, 0, -0.12';
  'produce-close'  = '-2.4, -8.7, 0, -0.3';
  'bakery-close'   = '6.2, -8.5, 0, -0.18';
  'fridges-left'   = '-7.5, -9.8, 0, -0.02';
  'checkout'       = '8.8, 5.4, 3.1416, 0.0';
  'right-aisle'    = '8.2, 2.2, 0, -0.03'
}
foreach ($k in $views.Keys) {
  Eval ('window.__qa.player.setView(' + $views[$k] + '); true') | Out-Null
  Start-Sleep -Milliseconds 900
  Shot ($PFX + $k + '.png')
}
try { $script:ws.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).Wait() } catch {}
Invoke-RestMethod ($BASE + '/json/close/' + $p.id) | Out-Null
Write-Output 'done'
