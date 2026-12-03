$ErrorActionPreference = 'Stop'
$BASE = 'http://127.0.0.1:9333'
$URL = 'http://127.0.0.1:8080/index.html?touch=1&qa=1&nofs=1&quality=medium'
$script:ws = $null; $script:msgId = 0
function Receive-Message { $ms = New-Object IO.MemoryStream; $buf = New-Object byte[] 1048576; do { $seg = [ArraySegment[byte]]::new($buf); $res = $script:ws.ReceiveAsync($seg, [Threading.CancellationToken]::None).Result; $ms.Write($buf, 0, $res.Count) } while (-not $res.EndOfMessage); return ([Text.Encoding]::UTF8.GetString($ms.ToArray()) | ConvertFrom-Json) }
function Send-Cdp([string]$method, $params) { $script:msgId++; $mid = $script:msgId; $json = @{ id = $mid; method = $method; params = $params } | ConvertTo-Json -Depth 14 -Compress; $bytes = [Text.Encoding]::UTF8.GetBytes($json); $script:ws.SendAsync([ArraySegment[byte]]::new($bytes), [Net.WebSockets.WebSocketMessageType]::Text, $true, [Threading.CancellationToken]::None).Wait(); while ($true) { $msg = Receive-Message; if ($msg.id -eq $mid) { if ($msg.error) { throw ($msg.error | ConvertTo-Json -Depth 8 -Compress) }; return $msg.result } } }
function Eval([string]$expr) { $r = Send-Cdp 'Runtime.evaluate' @{ expression = $expr; awaitPromise = $true; returnByValue = $true }; if ($r.exceptionDetails) { throw ($r.exceptionDetails | ConvertTo-Json -Depth 10 -Compress) }; return $r.result.value }
function Touch([string]$type, $points) { Send-Cdp 'Input.dispatchTouchEvent' @{ type = $type; touchPoints = @($points) } | Out-Null }

$p = Invoke-RestMethod -Method Put -Uri ($BASE + '/json/new?about:blank')
$script:ws = New-Object Net.WebSockets.ClientWebSocket
$script:ws.ConnectAsync([Uri]$p.webSocketDebuggerUrl, [Threading.CancellationToken]::None).Wait()
Send-Cdp 'Page.enable' @{} | Out-Null
Send-Cdp 'Runtime.enable' @{} | Out-Null
Send-Cdp 'Emulation.setDeviceMetricsOverride' @{ width = 844; height = 390; deviceScaleFactor = 3; mobile = $true; screenWidth = 844; screenHeight = 390; screenOrientation = @{ type = 'landscapePrimary'; angle = 90 } } | Out-Null
Send-Cdp 'Emulation.setTouchEmulationEnabled' @{ enabled = $true; maxTouchPoints = 5 } | Out-Null
Send-Cdp 'Page.navigate' @{ url = $URL } | Out-Null
$deadline = (Get-Date).AddSeconds(45)
while ((Get-Date) -lt $deadline) {
  if ((Eval 'document.readyState === "complete" && !!window.__qa && !!window.__qa.touch') -eq $true) { break }
  Start-Sleep -Milliseconds 250
}
Start-Sleep -Milliseconds 1200
Eval 'window.__qa.start(), window.__qa.player.setView(-9.3, 15.4, 0, 0), true' | Out-Null
Start-Sleep -Milliseconds 400

Eval @'
(() => {
  window.__ev = [];
  const names = ['pointerdown','pointermove','pointerup','pointercancel','mousedown','mousemove','mouseup','touchstart','touchmove','touchend','click'];
  names.forEach((t) => document.addEventListener(t, (e) => {
    if (window.__ev.length >= 300) return;
    window.__ev.push({ t: t, tgt: (e.target && (e.target.id || e.target.className || e.target.tagName)) || '?', x: Math.round(e.clientX || 0), y: Math.round(e.clientY || 0), mx: e.movementX, my: e.movementY, pid: e.pointerId, def: e.defaultPrevented });
  }, true));
  return true;
})()
'@ | Out-Null

$before = Eval '({ yaw: window.__qa.player.yaw, pitch: window.__qa.player.pitch, lock: window.__qa.player.locked })'
Write-Output ("BEFORE yaw=" + $before.yaw + " pitch=" + $before.pitch + " locked=" + $before.lock)

# drag horizontal no lookzone
Touch 'touchStart' @(@{ x = 607; y = 175; id = 3 })
Start-Sleep -Milliseconds 80
foreach ($i in 1..6) {
  Touch 'touchMove' @(@{ x = (607 + $i * 23); y = 175; id = 3 })
  Start-Sleep -Milliseconds 40
  $y = Eval 'window.__qa.player.yaw'
  Write-Output ("move $i yaw=" + [Math]::Round($y, 4))
}
Touch 'touchEnd' @()
Start-Sleep -Milliseconds 200
$after = Eval '({ yaw: window.__qa.player.yaw, pitch: window.__qa.player.pitch })'
Write-Output ("AFTER yaw=" + [Math]::Round($after.yaw, 4) + " pitch=" + [Math]::Round($after.pitch, 4))

$evs = Eval 'window.__ev'
Write-Output ('EVENTS=' + $evs.Count)
$evs | ForEach-Object { Write-Output ($_.t + ' tgt=' + $_.tgt + ' x=' + $_.x + ' y=' + $_.y + ' mx=' + $_.mx + ' my=' + $_.my + ' pid=' + $_.pid) }

# agora posição após setView e joystick meia inclinação
Eval 'window.__qa.player.setView(-9.3, 15.4, 0, 0), true' | Out-Null
Start-Sleep -Milliseconds 300
$s0 = Eval '({ x: window.__qa.player.pos.x, z: window.__qa.player.pos.z, move: window.__qa.player.move })'
Write-Output ('S0 x=' + $s0.x + ' z=' + $s0.z + ' move=' + ($s0.move | ConvertTo-Json -Compress))
$stick = Eval '(() => { const r = document.getElementById("stick").getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width }; })()'
Write-Output ('STICK cx=' + $stick.cx + ' cy=' + $stick.cy + ' w=' + $stick.w)
Touch 'touchStart' @(@{ x = $stick.cx; y = $stick.cy; id = 2 })
Start-Sleep -Milliseconds 60
Touch 'touchMove' @(@{ x = $stick.cx; y = ($stick.cy - 24); id = 2 })
Start-Sleep -Milliseconds 900
$s1 = Eval '({ x: window.__qa.player.pos.x, z: window.__qa.player.pos.z, move: window.__qa.player.move })'
Write-Output ('S1 half x=' + $s1.x + ' z=' + $s1.z + ' move=' + ($s1.move | ConvertTo-Json -Compress))
Touch 'touchEnd' @()
Start-Sleep -Milliseconds 300
$s2 = Eval '({ x: window.__qa.player.pos.x, z: window.__qa.player.pos.z, move: window.__qa.player.move })'
Write-Output ('S2 released x=' + $s2.x + ' z=' + $s2.z + ' move=' + ($s2.move | ConvertTo-Json -Compress))

try { $script:ws.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).Wait() } catch {}
Invoke-RestMethod ($BASE + '/json/close/' + $p.id) | Out-Null
