param(
  [string]$Prefix = 'before'
)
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

$audit = Eval @'
(() => {
  const q = window.__qa;
  if (!q) return { bridge: false, errors: window.__err };
  const finiteArr = (a) => a && a.length !== undefined && Array.prototype.every.call(a, Number.isFinite);
  const out = { bridge: true, objects: 0, meshes: 0, nonFiniteObj: 0, nonFiniteInst: 0, badGeo: 0, badGeoList: [], badMat: 0, badMatList: [], zeroOpacity: [], belowFloor: [], messages: [] };
  const seenGeo = new Set(), seenMat = new Set();
  q.scene.updateMatrixWorld(true);
  q.scene.traverse((o) => {
    out.objects++;
    if (!finiteArr(o.position.toArray()) || !finiteArr(o.quaternion.toArray()) || !finiteArr(o.scale.toArray()) || !finiteArr(o.matrixWorld.elements)) out.nonFiniteObj++;
    if (o.isInstancedMesh) {
      const a = o.instanceMatrix.array;
      for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) { out.nonFiniteInst++; break; }
    }
    if (!o.isMesh && !o.isInstancedMesh) return;
    out.meshes++;
    if (o.geometry && !seenGeo.has(o.geometry.uuid)) {
      seenGeo.add(o.geometry.uuid);
      for (const name of Object.keys(o.geometry.attributes)) {
        const arr = o.geometry.attributes[name].array;
        let bad = false;
        for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i])) { bad = true; break; }
        if (bad) { out.badGeo++; out.badGeoList.push(name + ':' + o.geometry.type); }
      }
    }
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of mats) {
      if (seenMat.has(m.uuid)) continue;
      seenMat.add(m.uuid);
      const col = m.color ? m.color.toArray() : [0, 0, 0];
      const emi = m.emissive ? m.emissive.toArray() : [0, 0, 0];
      const ok = finiteArr(col) && finiteArr(emi) && Number.isFinite(m.opacity) && m.opacity > 0 && m.opacity <= 1;
      if (!ok) { out.badMat++; out.badMatList.push({ type: m.type, color: col.join(','), opacity: m.opacity }); }
      if (m.transparent && m.opacity === 0) out.zeroOpacity.push(m.type);
    }
    if (!o.isInstancedMesh && o.geometry) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
      if (bb.min.y < -0.05 && out.belowFloor.length < 40) {
        out.belowFloor.push({ y: +bb.min.y.toFixed(3), g: o.geometry.type, p: [+o.position.x.toFixed(2), +o.position.y.toFixed(2), +o.position.z.toFixed(2)] });
      }
    }
  });
  out.errors = window.__err;
  return out;
})()
'@
$audit | ConvertTo-Json -Depth 8 | Set-Content -Encoding UTF8 ($ROOT + '/_tools/etapa81-' + $Prefix + '-audit.json')
Write-Output ($audit | ConvertTo-Json -Depth 8 -Compress)

function ViewH([double]$x, [double]$z, [double]$yaw, [double]$pitch, [double]$h) {
  Eval ("(() => { const q = window.__qa; q.ui.hideIntro(); q.ui.hideHud(); q.state.started = true; q.player.locked = true; q.player.setView($x, $z, $yaw, $pitch); q.camera.position.set($x, $h, $z); q.camera.rotation.set($pitch, $yaw, 0); q.camera.updateMatrixWorld(true); q.renderer.render(q.scene, q.camera); return true; })()") | Out-Null
  Start-Sleep -Milliseconds 350
  Eval '(() => { const q = window.__qa; q.renderer.render(q.scene, q.camera); return true; })()' | Out-Null
}

$views = @(
  @{n='e-doors-in';       x=-9.3;  z=11.6;  yaw=0;       pitch=0.0;   h=1.65},
  @{n='e-doors-out';      x=-9.3;  z=6.9;   yaw=3.14159; pitch=0.03;  h=1.65},
  @{n='e-lockers';        x=-8.9;  z=6.2;   yaw=1.5708;  pitch=0.0;   h=1.65},
  @{n='e-lockers-top';    x=-8.9;  z=6.2;   yaw=1.5708;  pitch=0.5;   h=1.65},
  @{n='e-entry-low';      x=-9.3;  z=8.2;   yaw=3.14159; pitch=0.05;  h=0.75},
  @{n='a-aisle1';         x=-4.5;  z=0.2;   yaw=0;       pitch=-0.04; h=1.65},
  @{n='a-aisle1-back';    x=-4.5;  z=-5.6;  yaw=3.14159; pitch=0.0;   h=1.65},
  @{n='a-shelves-side';   x=-5.75; z=-1.0;  yaw=1.2;     pitch=-0.02; h=1.2},
  @{n='a-endcap';         x=-2.5;  z=5.3;   yaw=0;       pitch=-0.1;  h=1.55},
  @{n='a-gondola-high';   x=0.2;   z=1.4;   yaw=0;       pitch=0.08;  h=2.5},
  @{n='p-front';          x=0.6;   z=-7.5;  yaw=0;       pitch=-0.12; h=1.65},
  @{n='p-front-low';      x=0.6;   z=-7.9;  yaw=0;       pitch=-0.25; h=1.0},
  @{n='p-left';           x=-4.4;  z=-8.55; yaw=1.05;    pitch=-0.12; h=1.5},
  @{n='p-back-counter';   x=0.0;   z=-8.1;  yaw=0;       pitch=0.05;  h=2.0},
  @{n='p-right';          x=4.0;   z=-8.5;  yaw=-1.0;    pitch=-0.1;  h=1.5},
  @{n='b-front';          x=6.2;   z=-7.9;  yaw=0;       pitch=-0.05; h=1.65},
  @{n='b-close';          x=6.2;   z=-8.9;  yaw=0;       pitch=-0.2;  h=1.3},
  @{n='b-right';          x=8.2;   z=-7.6;  yaw=0.55;    pitch=-0.05; h=1.6},
  @{n='b-easel';          x=7.86;  z=-8.4;  yaw=0;       pitch=0.0;   h=1.65},
  @{n='f-front';          x=-6.2;  z=-9.6;  yaw=0;       pitch=0.02;  h=1.65},
  @{n='f-upright';        x=-5.95; z=-10.6; yaw=0;       pitch=-0.02; h=1.4},
  @{n='f-side';           x=-7.4;  z=-8.4;  yaw=-0.6;    pitch=0.05;  h=1.9},
  @{n='f-top';            x=-6.2;  z=-9.3;  yaw=0;       pitch=0.35;  h=1.65},
  @{n='pay-kiosk';        x=8.85;  z=5.2;   yaw=3.14159; pitch=-0.02; h=1.65},
  @{n='pay-turn';         x=5.35;  z=6.5;   yaw=3.14159; pitch=-0.04; h=1.65},
  @{n='pay-high';         x=6.6;   z=4.6;   yaw=3.14159; pitch=-0.2;  h=2.4},
  @{n='x-inside';         x=8.85;  z=7.5;   yaw=3.14159; pitch=0.04;  h=1.65},
  @{n='x-outside';        x=8.85;  z=10.8;  yaw=0;       pitch=0.0;   h=1.65},
  @{n='x-side';           x=10.2;  z=8.5;   yaw=3.14159; pitch=0.0;   h=1.2},
  @{n='c-ceiling';        x=0.0;   z=2.0;   yaw=0;       pitch=1.35;  h=1.65},
  @{n='c-ceiling2';       x=-3.0;  z=-4.0;  yaw=0;       pitch=1.2;   h=1.65},
  @{n='c-floor';          x=-4.5;  z=0.0;   yaw=0;       pitch=-1.3;  h=1.65},
  @{n='c-corner';         x=-10.6; z=11.4;  yaw=0.6;     pitch=0.35;  h=1.65},
  @{n='g-geral';          x=0;     z=7.9;   yaw=0;       pitch=0.0;   h=1.65},
  @{n='g-geral-high';     x=0;     z=7.9;   yaw=0;       pitch=-0.1;  h=2.7}
)

foreach ($v in $views) {
  ViewH $v.x $v.z $v.yaw $v.pitch $v.h
  Shot ($ROOT + '/_shots/81-' + $Prefix + '-' + $v.n + '.png')
  Write-Output ('shot ' + $v.n)
}
try { $script:ws.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).Wait() } catch {}
Invoke-RestMethod ($BASE + '/json/close/' + $p.id) | Out-Null
Write-Output 'audit-done'
