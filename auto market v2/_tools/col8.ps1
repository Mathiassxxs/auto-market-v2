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
Send-Cdp 'Emulation.setDeviceMetricsOverride' @{ width = 1366; height = 768; deviceScaleFactor = 1; mobile = $false } | Out-Null

Send-Cdp 'Page.addScriptToEvaluateOnNewDocument' @{ source = '(() => { window.__err = []; window.addEventListener("error", (e) => window.__err.push(String(e.message || e.error))); const orig = window.addEventListener; window.addEventListener = function (type, fn, opts) { try { if (type === "load" && typeof fn === "function" && /__qa/.test(Function.prototype.toString.call(fn))) { return; } } catch (e) {} return orig.call(this, type, fn, opts); }; })();' } | Out-Null

Send-Cdp 'Page.navigate' @{ url = ('file:///' + $ROOT + '/index.html?qa=1') } | Out-Null
$deadline = (Get-Date).AddSeconds(40)
while ((Get-Date) -lt $deadline) { if ((Eval 'document.readyState === "complete" && !!window.__qa') -eq $true) { break }; Start-Sleep -Milliseconds 250 }
Start-Sleep -Milliseconds 1500

$tests = @'
(async () => {
  const q = window.__qa;
  q.ui.hideIntro(); q.ui.hideHud();
  q.state.started = true; q.player.locked = true;
  q.player.setView(-9.3, 15.4, 0, 0.02);
  await new Promise(r => setTimeout(r, 600));

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const cs = (x, z) => q.player.canStand(x, z, q.world.colliders);
  const probes = [];
  const probe = (name, x, z, expect) => {
    const got = cs(x, z);
    probes.push({ name, x, z, expect, got, ok: got === expect });
  };

  /* limites e cantos do mapa */
  probe('canto NO da via', -36.4, 15, true);
  probe('canto NE da via', 36.4, 15, true);
  probe('calçada oeste extrema', -36.0, 10.5, true);
  probe('calçada leste extrema', 36.0, 10.5, true);
  probe('batente oeste sem fresta', -36.8, 9.3, false);
  probe('batente leste sem fresta', 36.8, 9.3, false);
  probe('fachada oeste (dentro)', -37.5, 14, false);
  probe('fachada leste (dentro)', 37.5, 14, false);
  probe('quadra oposta (dentro)', 0, 21.5, false);
  probe('quadra oposta fundo', 20, 24, false);
  probe('canto NO calçada oposta', -36.4, 19.5, true);
  probe('canto NE calçada oposta', 36.4, 19.5, true);

  /* prédios do lado do mercado */
  probe('café (dentro)', 14.35, 6.5, false);
  probe('farmácia (dentro)', 28.65, 6, false);
  probe('papelaria (dentro)', 34.4, 6.5, false);
  probe('padaria (dentro)', -14.4, 6.5, false);
  probe('pet shop (dentro)', -22.3, 6, false);
  probe('mercearia (dentro)', -32.0, 6, false);
  probe('restaurante (dentro)', -22, 22, false);
  probe('academia (dentro)', -32, 23, false);
  probe('floricultura (dentro)', 19.25, 23, false);
  probe('ótica (dentro)', 31, 22.6, false);

  /* mobiliário e estacionamento */
  probe('cerca viva do estacionamento', 21.5, 4.85, false);
  probe('carro no estacionamento', 21.65, 7, false);
  probe('entrada do estacionamento', 21.5, 10.3, true);
  probe('carro na via', -9, 17.35, false);
  probe('árvore na calçada', -22, 11.5, false);
  probe('poste na calçada', -17.5, 11.5, false);
  probe('via livre oeste', -20, 15, true);
  probe('via livre leste', 25, 15, true);
  probe('calçada junto à vitrine', 14.35, 10.2, true);
  probe('calçada oposta', 7, 19.3, true);
  probe('fresta café/farmácia vedada', 21.5, 9.0, false);

  /* interior reformado — Etapa 8 (revisado na 8.2) */
  probe('área da antiga ilha (livre)', -3.0, 6.05, true);
  probe('corredor ao lado da antiga ilha', -3.0, 5.2, true);
  probe('bancada de embalagem', 10.44, 4.75, false);
  probe('frente da bancada', 9.5, 4.75, true);
  probe('endcap oeste (frente)', -6.5, 3.9, false);
  probe('corredor do endcap oeste', -6.5, 4.8, true);
  probe('endcap leste (frente)', 5.5, 3.9, false);
  probe('área do antigo cavalete (livre)', 7.86, -9.72, true);
  probe('bancada da padaria (interior)', 6.25, -12.3, false);
  probe('frente da bancada da padaria', 6.25, -11.4, true);
  probe('geladeira águas', -9.15, -12.4, false);
  probe('corredor das geladeiras', -9.15, -11.4, true);
  probe('carrinhos', -7.65, 7.9, false);
  probe('corredor dos carrinhos', -9.3, 6.6, true);
  probe('corredor central', 0, -2.0, true);
  probe('gôndola central', -2.5, 0, false);
  probe('mesa de frutas', -7.2, -10.05, false);
  probe('corredor hortifrúti', -7.2, -9.1, true);

  /* caminhadas reais com W */
  const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code }));
  async function walk(x, z, yaw, ms) {
    q.player.setView(x, z, yaw, 0);
    await sleep(150);
    key('keydown', 'KeyW');
    await sleep(ms);
    key('keyup', 'KeyW');
    await sleep(350);
    return { x: +q.player.pos.x.toFixed(2), z: +q.player.pos.z.toFixed(2) };
  }
  const walks = [];
  const wadd = (name, res, okExpr, note) => walks.push({ name, res, ok: okExpr, note });

  let w = await walk(0, 15, Math.PI / 2, 13000);
  wadd('parede oeste da via', w, w.x >= -36.7 && w.x <= -36.3, 'esperado parar ~-36.6');
  w = await walk(0, 15, -Math.PI / 2, 13000);
  wadd('parede leste da via', w, w.x <= 36.7 && w.x >= 36.3, 'esperado parar ~36.6');
  w = await walk(2.5, 15, Math.PI, 3000);
  wadd('fachada da quadra oposta', w, w.z <= 19.7 && w.z >= 19.4, 'esperado parar ~19.68');
  w = await walk(15.5, 10.9, 0, 2200);
  wadd('vitrine do café', w, w.z >= 9.4 && w.z <= 9.7, 'esperado parar ~9.51');
  w = await walk(21.5, 12.5, 0, 4200);
  wadd('entrada do estacionamento', w, w.z >= 9.3 && w.z <= 9.8, 'esperado parar ~9.59 nos carros');
  w = await walk(-30, 15, Math.PI / 2, 4200);
  wadd('ponta oeste da rua', w, w.x >= -36.7 && w.x <= -36.4, 'esperado parar ~-36.61');
  w = await walk(-34, 15, -Math.PI / 2, 25000);
  wadd('travessia completa da via (oeste->leste)', w, w.x >= 36.2, 'esperado alcançar o limite leste');

  w = await walk(-3.0, 4.9, Math.PI, 1200);
  wadd('antiga ilha liberada', w, w.z >= 6.5, 'sem obstáculo até a entrada');
  w = await walk(9.2, 4.75, -Math.PI / 2, 900);
  wadd('bancada de embalagem bloqueia', w, w.x >= 9.5 && w.x <= 9.75, 'esperado parar ~9.66');
  w = await walk(7.86, -8.6, 0, 1200);
  wadd('antigo cavalete liberado', w, w.z <= -10.4, 'passa pelo ponto do cavalete');
  w = await walk(6.25, -9.0, 0, 1400);
  wadd('bancada da padaria bloqueia', w, w.z >= -11.75 && w.z <= -11.45, 'esperado parar ~-11.60');
  w = await walk(-9.15, -11.0, 0, 1200);
  wadd('geladeira bloqueia', w, w.z >= -11.8 && w.z <= -11.6, 'esperado parar ~-11.68');

  q.player.setView(-9.3, 15.4, 0, 0.02);
  const probeFail = probes.filter((p) => !p.ok).length;
  const walkFail = walks.filter((p) => !p.ok).length;
  return {
    probes: probes.length, probeFail: probeFail,
    walks: walks.length, walkFail: walkFail,
    detailProbes: probes, detailWalks: walks,
    errors: window.__err,
  };
})()
'@
$result = Eval $tests
$result | ConvertTo-Json -Depth 8 | Set-Content -Encoding UTF8 ($ROOT + '/_tools/etapa8-collision.json')
try { $script:ws.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).Wait() } catch {}
Invoke-RestMethod ($BASE + '/json/close/' + $p.id) | Out-Null
Write-Output ('probes=' + $result.probes + ' fail=' + $result.probeFail)
Write-Output ('walks=' + $result.walks + ' fail=' + $result.walkFail)
