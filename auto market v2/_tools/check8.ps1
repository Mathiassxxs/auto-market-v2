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

Send-Cdp 'Page.navigate' @{ url = ('file:///' + $ROOT + '/index.html?qa=1') } | Out-Null
$deadline = (Get-Date).AddSeconds(30)
while ((Get-Date) -lt $deadline) { if ((Eval 'document.readyState === "complete"') -eq $true) { break }; Start-Sleep -Milliseconds 250 }
Start-Sleep -Milliseconds 2500

$scan = Eval @'
(() => {
  const q = window.__qa;
  if (!q) return { bridge: false, errors: window.__err };
  q.ui.hideIntro(); q.ui.hideHud();
  q.state.started = true; q.player.locked = true;
  let meshes = 0, bad = 0, instMesh = 0, instCount = 0;
  const finite = (arr) => arr.every((v) => Number.isFinite(v));
  q.scene.traverse((o) => {
    if (!o.isMesh && !o.isInstancedMesh) return;
    meshes++;
    if (!finite(o.position.toArray()) || !finite(o.scale.toArray()) || !finite(o.matrixWorld.elements)) bad++;
    if (o.isInstancedMesh) {
      instMesh++; instCount += o.count;
      const a = o.instanceMatrix.array;
      for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) { bad++; break; }
    }
  });
  return {
    bridge: true,
    meshes, instMesh, instCount, bad,
    calls: q.renderer.info.render.calls,
    tris: q.renderer.info.render.triangles,
    geo: q.renderer.info.memory.geometries,
    tex: q.renderer.info.memory.textures,
    colliders: q.world.colliders.length,
    anchors: q.world.productAnchors.length,
    errors: window.__err,
  };
})()
'@
$scan | ConvertTo-Json -Depth 6 | Set-Content -Encoding UTF8 ($ROOT + '/_tools/etapa8-check.json')
Write-Output ($scan | ConvertTo-Json -Depth 6 -Compress)

function View([double]$x, [double]$z, [double]$yaw, [double]$pitch) {
  Eval ("(() => { const q = window.__qa; q.ui.hideIntro(); q.ui.hideHud(); q.state.started = true; q.player.locked = true; q.player.setView($x, $z, $yaw, $pitch); q.camera.position.set($x, q.player.eye, $z); q.camera.rotation.set($pitch, $yaw, 0); q.renderer.render(q.scene, q.camera); return true; })()") | Out-Null
  Start-Sleep -Milliseconds 450
  Eval '(() => { const q = window.__qa; q.renderer.render(q.scene, q.camera); return true; })()' | Out-Null
}
View -9.3 7.6 0 0.02
Shot ($ROOT + '/_shots/etapa8-check-entry.png')
View -4.5 0.2 0 -0.04
Shot ($ROOT + '/_shots/etapa8-check-aisle.png')
View 0.6 -8.95 0 -0.13
Shot ($ROOT + '/_shots/etapa8-check-produce.png')
View -2.4 -8.6 0 -0.16
Shot ($ROOT + '/_shots/etapa8-check-produce2.png')
View 6.2 -8.35 0 -0.1
Shot ($ROOT + '/_shots/etapa8-check-bakery.png')
View -6.2 -9.6 0 0.02
Shot ($ROOT + '/_shots/etapa8-check-fridges.png')
View 0.2 3.9 2.16 -0.06
Shot ($ROOT + '/_shots/etapa8-check-island.png')
View 0 7.9 0 0.0
Shot ($ROOT + '/_shots/etapa8-check-geral.png')
View 5.35 5.2 3.14159 0.0
Shot ($ROOT + '/_shots/etapa8-check-pagamento.png')
View 8.85 7.55 3.14159 0.06
Shot ($ROOT + '/_shots/etapa8-check-saida.png')
View 8.4 4.75 -1.65 -0.05
Shot ($ROOT + '/_shots/etapa8-check-embalagem.png')
try { $script:ws.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).Wait() } catch {}
