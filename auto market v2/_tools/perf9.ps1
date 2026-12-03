$ErrorActionPreference = 'Stop'
$BASE = 'http://127.0.0.1:9333'
$ROOT = 'C:/Users/Mathiasxxs/Documents/Qoder/2026-12-02/04f36b0f'
$URL = 'http://127.0.0.1:8080/index.html?touch=1&nofs=1&quality=medium'
$OUT = $ROOT + '/_tools/etapa9-perf.json'
$script:ws = $null; $script:msgId = 0
function Receive-Message { $ms = New-Object IO.MemoryStream; $buf = New-Object byte[] 1048576; do { $seg = [ArraySegment[byte]]::new($buf); $res = $script:ws.ReceiveAsync($seg, [Threading.CancellationToken]::None).Result; $ms.Write($buf, 0, $res.Count) } while (-not $res.EndOfMessage); return ([Text.Encoding]::UTF8.GetString($ms.ToArray()) | ConvertFrom-Json) }
function Send-Cdp([string]$method, $params) { $script:msgId++; $mid = $script:msgId; $json = @{ id = $mid; method = $method; params = $params } | ConvertTo-Json -Depth 14 -Compress; $bytes = [Text.Encoding]::UTF8.GetBytes($json); $script:ws.SendAsync([ArraySegment[byte]]::new($bytes), [Net.WebSockets.WebSocketMessageType]::Text, $true, [Threading.CancellationToken]::None).Wait(); while ($true) { $msg = Receive-Message; if ($msg.id -eq $mid) { if ($msg.error) { throw ($msg.error | ConvertTo-Json -Depth 8 -Compress) }; return $msg.result } } }
function Eval([string]$expr) { $r = Send-Cdp 'Runtime.evaluate' @{ expression = $expr; awaitPromise = $true; returnByValue = $true }; if ($r.exceptionDetails) { throw ($r.exceptionDetails | ConvertTo-Json -Depth 10 -Compress) }; return $r.result.value }

$p = Invoke-RestMethod -Method Put -Uri ($BASE + '/json/new?about:blank')
$script:ws = New-Object Net.WebSockets.ClientWebSocket
$script:ws.ConnectAsync([Uri]$p.webSocketDebuggerUrl, [Threading.CancellationToken]::None).Wait()
Send-Cdp 'Page.enable' @{} | Out-Null
Send-Cdp 'Runtime.enable' @{} | Out-Null
Send-Cdp 'Emulation.setTouchEmulationEnabled' @{ enabled = $true; maxTouchPoints = 5 } | Out-Null
Send-Cdp 'Emulation.setDeviceMetricsOverride' @{ width = 844; height = 390; deviceScaleFactor = 3; mobile = $true; screenWidth = 844; screenHeight = 390; screenOrientation = @{ type = 'landscapePrimary'; angle = 90 } } | Out-Null
Send-Cdp 'Page.navigate' @{ url = $URL } | Out-Null
$deadline = (Get-Date).AddSeconds(45)
while ((Get-Date) -lt $deadline) {
  if ((Eval 'document.readyState === "complete" && !!window.__qa && !!window.__qa.touch') -eq $true) { break }
  Start-Sleep -Milliseconds 250
}
Start-Sleep -Milliseconds 1200
Eval 'window.__qa.start(), window.__qa.player.setView(-4.5, 1.6, 0, 0), true' | Out-Null
Start-Sleep -Milliseconds 500

$configs = @(
  @{ label = '844x390 dpr3 paisagem'; w = 844; h = 390; dpr = 3; orient = 'landscapePrimary'; angle = 90 },
  @{ label = '1280x720 dpr2 paisagem'; w = 1280; h = 720; dpr = 2; orient = 'landscapePrimary'; angle = 90 },
  @{ label = '390x844 dpr3 retrato'; w = 390; h = 844; dpr = 3; orient = 'portraitPrimary'; angle = 0 }
)

$rows = New-Object System.Collections.ArrayList
foreach ($cfg in $configs) {
  Send-Cdp 'Emulation.setDeviceMetricsOverride' @{ width = $cfg.w; height = $cfg.h; deviceScaleFactor = $cfg.dpr; mobile = $true; screenWidth = $cfg.w; screenHeight = $cfg.h; screenOrientation = @{ type = $cfg.orient; angle = $cfg.angle } } | Out-Null
  Start-Sleep -Milliseconds 900
  Eval 'window.__qa.player.setView(-4.5, 1.6, 0, 0), true' | Out-Null
  foreach ($preset in @('low','medium','high','auto')) {
    Eval ("window.__qa.touch.setQuality('" + $preset + "'), true") | Out-Null
    Start-Sleep -Milliseconds 900
    $m = Eval @'
(async () => {
  const q = window.__qa;
  const info = q.renderer.info;
  let frames = 0;
  const t0 = performance.now();
  await new Promise((resolve) => {
    const tick = () => {
      frames++;
      if (performance.now() - t0 < 2500) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
  const span = performance.now() - t0;
  const qq = q.touch.getQuality();
  return {
    fps: Math.round((frames * 1000) / span * 10) / 10,
    level: qq.level,
    preset: qq.preset,
    pixelRatio: Math.round(qq.pixelRatio * 100) / 100,
    shadows: qq.shadows,
    calls: info.render.calls,
    triangles: info.render.triangles,
    textures: info.memory.textures,
    geometries: info.memory.geometries
  };
})()
'@
    $row = [ordered]@{
      config = $cfg.label
      preset = $preset
      level = $m.level
      fps = $m.fps
      pixelRatio = $m.pixelRatio
      shadows = $m.shadows
      calls = $m.calls
      triangles = $m.triangles
      textures = $m.textures
      geometries = $m.geometries
    }
    [void]$rows.Add($row)
    Write-Output ($cfg.label + ' | ' + $preset + ' -> ' + $m.fps + ' fps | level=' + $m.level + ' pr=' + $m.pixelRatio + ' shadow=' + $m.shadows + ' calls=' + $m.calls + ' tris=' + $m.triangles + ' tex=' + $m.textures + ' geo=' + $m.geometries)
  }
}

Eval "window.__qa.touch.setQuality('auto'), true" | Out-Null
$rows | ConvertTo-Json -Depth 6 | Set-Content -Encoding UTF8 $OUT
Write-Output ('saved ' + $OUT)

try { $script:ws.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).Wait() } catch {}
Invoke-RestMethod ($BASE + '/json/close/' + $p.id) | Out-Null
