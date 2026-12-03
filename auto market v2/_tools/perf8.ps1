$ErrorActionPreference = 'Stop'
$BASE = 'http://127.0.0.1:9333'
$ROOT = 'C:/Users/Mathiasxxs/Documents/Qoder/2026-12-02/04f36b0f'
$OUT = $ROOT + '/_tools/etapa8-after-perf.json'
$script:ws = $null; $script:msgId = 0
function Receive-Message { $ms = New-Object IO.MemoryStream; $buf = New-Object byte[] 1048576; do { $seg = [ArraySegment[byte]]::new($buf); $res = $script:ws.ReceiveAsync($seg, [Threading.CancellationToken]::None).Result; $ms.Write($buf, 0, $res.Count) } while (-not $res.EndOfMessage); return ([Text.Encoding]::UTF8.GetString($ms.ToArray()) | ConvertFrom-Json) }
function Send-Cdp([string]$method, $params) { $script:msgId++; $mid = $script:msgId; $json = @{ id = $mid; method = $method; params = $params } | ConvertTo-Json -Depth 14 -Compress; $bytes = [Text.Encoding]::UTF8.GetBytes($json); $script:ws.SendAsync([ArraySegment[byte]]::new($bytes), [Net.WebSockets.WebSocketMessageType]::Text, $true, [Threading.CancellationToken]::None).Wait(); while ($true) { $msg = Receive-Message; if ($msg.id -eq $mid) { if ($msg.error) { throw ($msg.error | ConvertTo-Json -Depth 8 -Compress) }; return $msg.result } } }
function Eval([string]$expr) { $r = Send-Cdp 'Runtime.evaluate' @{ expression = $expr; awaitPromise = $true; returnByValue = $true }; if ($r.exceptionDetails) { throw ($r.exceptionDetails | ConvertTo-Json -Depth 10 -Compress) }; return $r.result.value }

$p = Invoke-RestMethod -Method Put -Uri ($BASE + '/json/new?about:blank')
$script:ws = New-Object Net.WebSockets.ClientWebSocket
$script:ws.ConnectAsync([Uri]$p.webSocketDebuggerUrl, [Threading.CancellationToken]::None).Wait()
Send-Cdp 'Page.enable' @{} | Out-Null
Send-Cdp 'Runtime.enable' @{} | Out-Null

Send-Cdp 'Page.addScriptToEvaluateOnNewDocument' @{ source = '(() => { const orig = window.addEventListener; window.addEventListener = function (type, fn, opts) { try { if (type === "load" && typeof fn === "function" && /__qa/.test(Function.prototype.toString.call(fn))) { return; } } catch (e) {} return orig.call(this, type, fn, opts); }; })();' } | Out-Null

$views = @(
  @('exterior', 2.0, 12.7, 1.5708, 0.02),
  @('interior-entrada', 0.0, 6.4, 0.0, 0.02),
  @('interior-fundo', 0.2, -8.6, 0.0, -0.05)
)

$results = [ordered]@{}
foreach ($vp in @(@(1366,768), @(1920,1080))) {
  Send-Cdp 'Emulation.setDeviceMetricsOverride' @{ width = $vp[0]; height = $vp[1]; deviceScaleFactor = 1; mobile = $false } | Out-Null
  Send-Cdp 'Page.navigate' @{ url = ('file:///' + $ROOT + '/index.html?qa=1') } | Out-Null
  $deadline = (Get-Date).AddSeconds(30)
  while ((Get-Date) -lt $deadline) { if ((Eval 'document.readyState === "complete" && !!window.__qa') -eq $true) { break }; Start-Sleep -Milliseconds 250 }
  Start-Sleep -Milliseconds 1800
  $vk = '' + $vp[0] + 'x' + $vp[1]
  $results[$vk] = [ordered]@{}
  foreach ($v in $views) {
    $name = $v[0]; $vx = $v[1]; $vz = $v[2]; $vyaw = $v[3]; $vpitch = $v[4]
    $measure = @"
(async () => {
  const q = window.__qa;
  q.ui.hideIntro(); q.ui.hideHud();
  q.state.started = true; q.player.locked = true;
  q.player.setView($vx, $vz, $vyaw, $vpitch);
  q.camera.position.set($vx, q.player.eye, $vz); q.camera.rotation.set($vpitch, $vyaw, 0);
  await new Promise(r => setTimeout(r, 1200));
  const t0 = performance.now(); let frames = 0;
  await new Promise(res => { function step(t) { frames++; if (performance.now() - t0 < 5000) requestAnimationFrame(step); else res(); } requestAnimationFrame(step); });
  const ms = performance.now() - t0;
  const info = q.renderer.info;
  return {
    fps: +(frames / (ms / 1000)).toFixed(1),
    frameMs: +(ms / frames).toFixed(2),
    calls: info.render.calls,
    triangles: info.render.triangles,
    geometries: info.memory.geometries,
    textures: info.memory.textures,
    heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
    viewport: window.innerWidth + 'x' + window.innerHeight
  };
})()
"@
    $results[$vk][$name] = Eval $measure
  }
}
$results | ConvertTo-Json -Depth 6 | Set-Content -Encoding UTF8 $OUT
try { $script:ws.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).Wait() } catch {}
Invoke-RestMethod ($BASE + '/json/close/' + $p.id) | Out-Null
Write-Output 'perf-done'
