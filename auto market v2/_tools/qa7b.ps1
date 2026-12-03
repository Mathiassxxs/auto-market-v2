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

Send-Cdp 'Page.addScriptToEvaluateOnNewDocument' @{ source = '(() => { window.__err = []; window.addEventListener("error", (e) => window.__err.push(String(e.message || e.error))); window.addEventListener("unhandledrejection", (e) => window.__err.push("rejection: " + String(e.reason))); })();' } | Out-Null

Send-Cdp 'Page.navigate' @{ url = ('file:///' + $ROOT + '/index.html?qa=1') } | Out-Null
$deadline = (Get-Date).AddSeconds(40)
while ((Get-Date) -lt $deadline) { if ((Eval 'document.readyState === "complete" && !!window.__qa') -eq $true) { break }; Start-Sleep -Milliseconds 250 }

$deadline = (Get-Date).AddSeconds(180)
$ready = $false
while ((Get-Date) -lt $deadline) {
  if ((Eval 'typeof window.__qaResults !== "undefined" && !!window.__qaResults') -eq $true) { $ready = $true; break }
  Start-Sleep -Milliseconds 1000
}
if (-not $ready) { throw 'QA nunca terminou (timeout 180s)' }

Start-Sleep -Milliseconds 600
Shot ($ROOT + '/_shots/etapa7b-after-qa.png')
$qa = Eval '({ passed: window.__qaResults.passed, total: window.__qaResults.total, results: window.__qaResults.results })'
$qa | ConvertTo-Json -Depth 8 | Set-Content -Encoding UTF8 ($ROOT + '/_tools/etapa7b-qa.json')

$prod = Eval @'
(async () => {
  const q = window.__qa;
  const expected = ['leite','refrigerante','agua','suco','arroz','feijao','cafe','oleo','macarrao','chocolate','iogurte','pao','biscoito','atum','sabao','detergente','sabonete','amaciante'];
  const anchors = q.world.productAnchors || [];
  const byId = {};
  anchors.forEach((a) => {
    const id = a.item && a.item.id;
    if (!id) return;
    (byId[id] = byId[id] || []).push(a);
  });
  const unique = Object.keys(byId);
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  q.player.locked = true;
  const items = [];
  for (const id of expected) {
    const list = byId[id] || [];
    let ok = false;
    let got = null;
    let used = null;
    for (const a of list) {
      for (const ox of [1.2, -1.2]) {
        const cx = a.x + ox;
        const cz = a.z;
        if (!q.player.canStand(cx, cz, q.world.colliders)) continue;
        const dx = a.x - cx;
        const dz = a.z - cz;
        const yaw = Math.atan2(-dx, -dz);
        const pitch = Math.atan2(a.y - q.player.eye, Math.hypot(dx, dz));
        q.player.setView(cx, cz, yaw, pitch);
        await frame();
        const hit = q.world.pickProduct(q.camera, 3.2);
        got = hit && hit.item ? hit.item.id : null;
        if (got === id) { ok = true; used = { x: +cx.toFixed(2), z: +cz.toFixed(2), ax: +a.x.toFixed(2), ay: +a.y.toFixed(2), az: +a.z.toFixed(2) }; break; }
      }
      if (ok) break;
    }
    items.push({ id, ok, got, anchors: list.length, used });
  }
  return {
    expected: expected.length,
    anchorCount: anchors.length,
    uniqueIds: unique.length,
    okCount: items.filter((i) => i.ok).length,
    missingIds: expected.filter((id) => !byId[id]),
    items,
    errors: window.__err
  };
})()
'@
$prod | ConvertTo-Json -Depth 8 | Set-Content -Encoding UTF8 ($ROOT + '/_tools/etapa7b-products.json')

$post = Eval '({ errors: window.__err, qaAutoRan: !!window.__qaResults, phase: window.__qa.state.phase, finished: window.__qa.state.finished })'
$post | ConvertTo-Json -Depth 6 | Set-Content -Encoding UTF8 ($ROOT + '/_tools/etapa7b-post.json')

try { $script:ws.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).Wait() } catch {}
Invoke-RestMethod ($BASE + '/json/close/' + $p.id) | Out-Null
Write-Output ('qa=' + $qa.passed + '/' + $qa.total)
Write-Output ('products=' + $prod.okCount + '/' + $prod.expected + ' unknownIds=' + ($prod.missingIds -join ','))
Write-Output ('errors=' + (($post.errors | Measure-Object).Count))
