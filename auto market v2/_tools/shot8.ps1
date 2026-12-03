$ErrorActionPreference = 'Stop'
$BASE = 'http://127.0.0.1:9333'
$ROOT = 'C:/Users/Mathiasxxs/Documents/Qoder/2026-12-02/04f36b0f'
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
Send-Cdp 'Page.navigate' @{ url = ('file:///' + $ROOT + '/index.html?qa=1') } | Out-Null
Start-Sleep -Seconds 5

function View([double]$x, [double]$z, [double]$yaw, [double]$pitch) {
  Eval ("(() => { const q = window.__qa; q.ui.hideIntro(); q.ui.hideHud(); q.state.started = true; q.player.locked = true; q.player.setView($x, $z, $yaw, $pitch); q.camera.position.set($x, q.player.eye, $z); q.camera.rotation.set($pitch, $yaw, 0); q.renderer.render(q.scene, q.camera); return [q.player.pos.x, q.player.pos.z]; })()") | Out-Null
  Start-Sleep -Milliseconds 400
  Eval '(() => { const q = window.__qa; q.renderer.render(q.scene, q.camera); return true; })()' | Out-Null
}
View -8.6 -10.6 0 -0.02
Shot ($ROOT + '/_shots/dbg-fridge1.png')
View -9.15 -9.2 0 0.05
Shot ($ROOT + '/_shots/dbg-fridge2.png')
View 7.3 -8.6 0 -0.08
Shot ($ROOT + '/_shots/dbg-bakery.png')
View -7.9 -11.2 -1.2 -0.05
Shot ($ROOT + '/_shots/dbg-produce-back.png')
try { $script:ws.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).Wait() } catch {}
