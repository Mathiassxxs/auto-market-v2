param(
  [string]$Root = 'C:/Users/Mathiasxxs/Documents/Qoder/2026-12-02/04f36b0f',
  [string]$Prefix = '_shots/82-after-'
)
$ErrorActionPreference = 'Stop'
$BASE = 'http://127.0.0.1:9333'
$PFX = 'C:/Users/Mathiasxxs/Documents/Qoder/2026-12-02/04f36b0f/' + $Prefix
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
Send-Cdp 'Page.addScriptToEvaluateOnNewDocument' @{ source = '(() => { window.__err = []; window.addEventListener("error", (e) => window.__err.push(String(e.message || e.error))); const orig = window.addEventListener; window.addEventListener = function (type, fn, opts) { try { if (type === "load" && typeof fn === "function" && /__qa/.test(Function.prototype.toString.call(fn))) { return; } } catch (e) {} return orig.call(this, type, fn, opts); }; })();' } | Out-Null
Send-Cdp 'Page.navigate' @{ url = ('file:///' + $ROOT + '/index.html?qa=1') } | Out-Null
$deadline = (Get-Date).AddSeconds(40)
while ((Get-Date) -lt $deadline) { if ((Eval 'document.readyState === "complete" && !!window.__qa') -eq $true) { break }; Start-Sleep -Milliseconds 250 }
Start-Sleep -Milliseconds 2000

function ViewH([double]$x, [double]$z, [double]$yaw, [double]$pitch, [double]$h) {
  Eval ("(() => { const q = window.__qa; q.ui.hideIntro(); q.ui.hideHud(); q.state.started = true; q.player.locked = true; q.player.setView($x, $z, $yaw, $pitch); q.camera.position.set($x, $h, $z); q.camera.rotation.set($pitch, $yaw, 0); q.camera.updateMatrixWorld(true); q.renderer.render(q.scene, q.camera); return true; })()") | Out-Null
  Start-Sleep -Milliseconds 350
  Eval '(() => { const q = window.__qa; q.renderer.render(q.scene, q.camera); return true; })()' | Out-Null
}

$views = @(
  @{n='b-wall-right'; x=7.78; z=-11.55; yaw=0.32;  pitch=-0.85; h=0.45},
  @{n='b-wall-left';  x=4.7;  z=-11.5;  yaw=-0.35; pitch=-0.80; h=0.45},
  @{n='b-wall-top';   x=6.25; z=-10.6;  yaw=0;     pitch=0.25;  h=2.9},
  @{n='b-side-wall';  x=4.35; z=-11.2;  yaw=-1.08; pitch=-0.15; h=1.2},
  @{n='kc-floor';     x=-3.0; z=6.9;    yaw=0;     pitch=-1.1;  h=1.65},
  @{n='easel-floor';  x=7.86; z=-8.9;   yaw=0;     pitch=-1.0;  h=1.65}
)
foreach ($v in $views) {
  ViewH $v.x $v.z $v.yaw $v.pitch $v.h
  Shot ($PFX + $v.n + '.png')
}
$errs = Eval 'window.__err'
try { $script:ws.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).Wait() } catch {}
Invoke-RestMethod ($BASE + '/json/close/' + $p.id) | Out-Null
Write-Output ('close82-done errors=' + (($errs | Measure-Object).Count))
