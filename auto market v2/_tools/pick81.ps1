param(
  [double]$X = 10.2, [double]$Y = 1.2, [double]$Z = 8.5, [double]$Yaw = 3.14159, [double]$Pitch = 0.0,
  [double]$Nx = -0.95, [double]$Ny = 0.0
)
$ErrorActionPreference = 'Stop'
$BASE = 'http://127.0.0.1:9333'
$ROOT = 'C:/Users/Mathiasxxs/Documents/Qoder/2026-12-02/04f36b0f'
$script:ws = $null; $script:msgId = 0
function Receive-Message { $ms = New-Object IO.MemoryStream; $buf = New-Object byte[] 1048576; do { $seg = [ArraySegment[byte]]::new($buf); $res = $script:ws.ReceiveAsync($seg, [Threading.CancellationToken]::None).Result; $ms.Write($buf, 0, $res.Count) } while (-not $res.EndOfMessage); return ([Text.Encoding]::UTF8.GetString($ms.ToArray()) | ConvertFrom-Json) }
function Send-Cdp([string]$method, $params) { $script:msgId++; $mid = $script:msgId; $json = @{ id = $mid; method = $method; params = $params } | ConvertTo-Json -Depth 14 -Compress; $bytes = [Text.Encoding]::UTF8.GetBytes($json); $script:ws.SendAsync([ArraySegment[byte]]::new($bytes), [Net.WebSockets.WebSocketMessageType]::Text, $true, [Threading.CancellationToken]::None).Wait(); while ($true) { $msg = Receive-Message; if ($msg.id -eq $mid) { if ($msg.error) { throw ($msg.error | ConvertTo-Json -Depth 8 -Compress) }; return $msg.result } } }
function Eval([string]$expr) { $r = Send-Cdp 'Runtime.evaluate' @{ expression = $expr; awaitPromise = $true; returnByValue = $true }; if ($r.exceptionDetails) { throw ($r.exceptionDetails | ConvertTo-Json -Depth 10 -Compress) }; return $r.result.value }

$p = Invoke-RestMethod -Method Put -Uri ($BASE + '/json/new?about:blank')
$script:ws = New-Object Net.WebSockets.ClientWebSocket
$script:ws.ConnectAsync([Uri]$p.webSocketDebuggerUrl, [Threading.CancellationToken]::None).Wait()
Send-Cdp 'Page.enable' @{} | Out-Null
Send-Cdp 'Runtime.enable' @{} | Out-Null
Send-Cdp 'Page.navigate' @{ url = ('file:///' + $ROOT + '/index.html?qa=1') } | Out-Null
$deadline = (Get-Date).AddSeconds(30)
while ((Get-Date) -lt $deadline) { if ((Eval 'document.readyState === "complete"') -eq $true) { break }; Start-Sleep -Milliseconds 250 }
Start-Sleep -Milliseconds 2500

$expr = "(() => { const q = window.__qa; q.ui.hideIntro(); q.ui.hideHud(); q.state.started = true; q.player.locked = true; q.player.setView($X, $Z, $Yaw, $Pitch); q.camera.position.set($X, $Y, $Z); q.camera.rotation.set($Pitch, $Yaw, 0); q.camera.updateMatrixWorld(true); const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2($Nx, $Ny), q.camera); const hits = rc.intersectObjects(q.scene.children, true).filter(h => h.object.visible); const out = hits.slice(0, 4).map(h => ({ d: +h.distance.toFixed(2), type: h.object.geometry ? h.object.geometry.type : '', name: h.object.name || '', mat: h.object.material && h.object.material.type, color: h.object.material && h.object.material.color ? h.object.material.color.getHexString() : '', bump: !!(h.object.material && h.object.material.bumpMap), pos: [+h.object.position.x.toFixed(2), +h.object.position.y.toFixed(2), +h.object.position.z.toFixed(2)], scale: h.object.scale ? [+h.object.scale.x.toFixed(2), +h.object.scale.y.toFixed(2), +h.object.scale.z.toFixed(2)] : null, p: [+h.point.x.toFixed(2), +h.point.y.toFixed(2), +h.point.z.toFixed(2)] })); return out; })()"
$res = Eval $expr
$res | ConvertTo-Json -Depth 8
try { $script:ws.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).Wait() } catch {}
Invoke-RestMethod ($BASE + '/json/close/' + $p.id) | Out-Null
