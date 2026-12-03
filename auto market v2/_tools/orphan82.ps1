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
$deadline = (Get-Date).AddSeconds(40)
while ((Get-Date) -lt $deadline) { if ((Eval 'document.readyState === "complete" && !!window.__qa') -eq $true) { break }; Start-Sleep -Milliseconds 250 }
Start-Sleep -Milliseconds 2000

$tests = @'
(() => {
  const q = window.__qa;
  q.scene.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  const m = new THREE.Matrix4();
  const bb = new THREE.Box3();
  const spots = [{ n: 'ilha', x: -3.0, z: 6.05 }, { n: 'cavalete', x: 7.86, z: -9.72 }];
  const out = { spots: {} };
  for (const s of spots) {
    const hits = [];
    q.scene.traverse((o) => {
      if (!o.isMesh && !o.isInstancedMesh) return;
      if (!o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          m.fromArray(o.instanceMatrix.array, i * 16);
          bb.copy(o.geometry.boundingBox).applyMatrix4(m).applyMatrix4(o.matrixWorld);
          const cx = (bb.min.x + bb.max.x) / 2;
          const cz = (bb.min.z + bb.max.z) / 2;
          if (bb.max.y > 0.02 && bb.min.y < 2.2 &&
              Math.abs(cx - s.x) < 0.9 && Math.abs(cz - s.z) < 0.9) {
            hits.push({ t: 'inst', geo: o.geometry.type, x: +cx.toFixed(2), y: +((bb.min.y + bb.max.y) / 2).toFixed(2), z: +cz.toFixed(2) });
            break;
          }
        }
      } else {
        bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        const cx = (bb.min.x + bb.max.x) / 2;
        const cz = (bb.min.z + bb.max.z) / 2;
        if (bb.max.y > 0.02 && bb.min.y < 2.2 &&
            Math.abs(cx - s.x) < 0.9 && Math.abs(cz - s.z) < 0.9) {
          hits.push({ t: 'mesh', geo: o.geometry.type, x: +cx.toFixed(2), y: +((bb.min.y + bb.max.y) / 2).toFixed(2), z: +cz.toFixed(2) });
        }
      }
    });
    out.spots[s.n] = { hits: hits.length, list: hits.slice(0, 8) };
  }

  /* conjunto da padaria: menor z de qualquer peça (parede em z = -12.89) */
  let grp = null;
  q.scene.children.forEach((o) => {
    if (o.type === 'Group' && Math.abs(o.position.z + 1.92) < 0.001) grp = o;
  });
  const bakery = { found: !!grp, minZ: Infinity, minY: Infinity, maxY: -Infinity };
  if (grp) {
    const bb2 = new THREE.Box3();
    grp.traverse((o) => {
      if (!o.isMesh && !o.isInstancedMesh) return;
      if (!o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          m.fromArray(o.instanceMatrix.array, i * 16);
          bb2.copy(o.geometry.boundingBox).applyMatrix4(m).applyMatrix4(o.matrixWorld);
          bakery.minZ = Math.min(bakery.minZ, bb2.min.z);
          bakery.minY = Math.min(bakery.minY, bb2.min.y);
          bakery.maxY = Math.max(bakery.maxY, bb2.max.y);
        }
      } else {
        bb2.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        bakery.minZ = Math.min(bakery.minZ, bb2.min.z);
        bakery.minY = Math.min(bakery.minY, bb2.min.y);
        bakery.maxY = Math.max(bakery.maxY, bb2.max.y);
      }
    });
    bakery.minZ = +bakery.minZ.toFixed(4);
    bakery.minY = +bakery.minY.toFixed(4);
    bakery.maxY = +bakery.maxY.toFixed(4);
  }
  out.bakery = bakery;
  out.wallFaceZ = -12.89;
  out.crossesWall = grp ? (bakery.minZ < -12.89 - 0.001) : null;
  return out;
})()
'@
$r = Eval $tests
$r | ConvertTo-Json -Depth 8 | Set-Content -Encoding UTF8 ($ROOT + '/_tools/etapa82-orphans.json')
Write-Output ($r | ConvertTo-Json -Depth 8 -Compress)
try { $script:ws.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).Wait() } catch {}
Invoke-RestMethod ($BASE + '/json/close/' + $p.id) | Out-Null
