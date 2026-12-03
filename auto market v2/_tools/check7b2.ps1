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

Send-Cdp 'Page.addScriptToEvaluateOnNewDocument' @{ source = '(() => { window.__err = []; window.addEventListener("error", (e) => window.__err.push(String(e.message || e.error))); window.addEventListener("unhandledrejection", (e) => window.__err.push("rejection: " + String(e.reason))); const orig = window.addEventListener; window.addEventListener = function (type, fn, opts) { try { if (type === "load" && typeof fn === "function" && /__qa/.test(Function.prototype.toString.call(fn))) { return; } } catch (e) {} return orig.call(this, type, fn, opts); }; })();' } | Out-Null

function Nav([string]$url) {
  Send-Cdp 'Page.navigate' @{ url = $url } | Out-Null
  $deadline = (Get-Date).AddSeconds(30)
  while ((Get-Date) -lt $deadline) { if ((Eval 'document.readyState === "complete"') -eq $true) { break }; Start-Sleep -Milliseconds 250 }
  Start-Sleep -Milliseconds 2200
}

Nav ('file:///' + $ROOT + '/index.html?view=entry')
Shot ($ROOT + '/_shots/etapa7b-smoke-entry.png')
$entryErr = Eval 'window.__err'

Nav ('file:///' + $ROOT + '/index.html?qa=1')
$scan = Eval @'
(async () => {
  const q = window.__qa;
  q.ui.hideIntro(); q.ui.hideHud();
  q.state.started = true; q.player.locked = true;
  await new Promise(r => setTimeout(r, 900));
  let meshes = 0; let bad = 0;
  const finite = (arr) => arr.every((v) => Number.isFinite(v));
  q.scene.traverse((o) => {
    if (!o.isMesh && !o.isInstancedMesh) return;
    meshes++;
    if (!finite(o.position.toArray()) || !finite(o.scale.toArray()) || !finite(o.matrixWorld.elements)) bad++;
    if (o.isInstancedMesh) {
      const a = o.instanceMatrix.array;
      for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) { bad++; break; }
    }
  });
  const calls = q.renderer.info.render.calls;
  const tris = q.renderer.info.render.triangles;
  return { meshes, bad, calls, tris, errors: window.__err, qaAutoRan: !!window.__qaResults };
})()
'@
$scan | ConvertTo-Json -Depth 6 | Set-Content -Encoding UTF8 ($ROOT + '/_tools/etapa7b-scan.json')
Eval '(() => { window.__qa.player.setView(2.0, 12.7, -1.5708, 0.02); return true; })()' | Out-Null
Start-Sleep -Milliseconds 900
Shot ($ROOT + '/_shots/etapa7b-smoke-east.png')
Eval '(() => { window.__qa.player.setView(-9.3, 12.7, 3.14159, 0.02); return true; })()' | Out-Null
Start-Sleep -Milliseconds 900
Shot ($ROOT + '/_shots/etapa7b-smoke-far.png')
try { $script:ws.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).Wait() } catch {}
Invoke-RestMethod ($BASE + '/json/close/' + $p.id) | Out-Null
Write-Output ('entryErr=' + ($entryErr | ConvertTo-Json -Compress))
Write-Output ('scan=' + ($scan | ConvertTo-Json -Compress))
