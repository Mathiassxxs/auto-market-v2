$ErrorActionPreference = 'Stop'
$BASE = 'http://127.0.0.1:9333'
$ROOT = 'C:/Users/Mathiasxxs/Documents/Qoder/2026-12-02/04f36b0f'
$URL = 'http://127.0.0.1:8080/index.html?touch=1&nofs=1&quality=medium'
$OUT = $ROOT + '/_tools/etapa9-mobile.json'
$SHOTS = $ROOT + '/_shots/'
$script:ws = $null; $script:msgId = 0
function Receive-Message { $ms = New-Object IO.MemoryStream; $buf = New-Object byte[] 1048576; do { $seg = [ArraySegment[byte]]::new($buf); $res = $script:ws.ReceiveAsync($seg, [Threading.CancellationToken]::None).Result; $ms.Write($buf, 0, $res.Count) } while (-not $res.EndOfMessage); return ([Text.Encoding]::UTF8.GetString($ms.ToArray()) | ConvertFrom-Json) }
function Send-Cdp([string]$method, $params) { $script:msgId++; $mid = $script:msgId; $json = @{ id = $mid; method = $method; params = $params } | ConvertTo-Json -Depth 14 -Compress; $bytes = [Text.Encoding]::UTF8.GetBytes($json); $script:ws.SendAsync([ArraySegment[byte]]::new($bytes), [Net.WebSockets.WebSocketMessageType]::Text, $true, [Threading.CancellationToken]::None).Wait(); while ($true) { $msg = Receive-Message; if ($msg.id -eq $mid) { if ($msg.error) { throw ($msg.error | ConvertTo-Json -Depth 8 -Compress) }; return $msg.result } } }
function Eval([string]$expr) { $r = Send-Cdp 'Runtime.evaluate' @{ expression = $expr; awaitPromise = $true; returnByValue = $true }; if ($r.exceptionDetails) { throw ($r.exceptionDetails | ConvertTo-Json -Depth 10 -Compress) }; return $r.result.value }
function Shot([string]$path) { $r = Send-Cdp 'Page.captureScreenshot' @{ format = 'png' }; [IO.File]::WriteAllBytes($path, [Convert]::FromBase64String($r.data)) }
function Touch([string]$type, $points) { Send-Cdp 'Input.dispatchTouchEvent' @{ type = $type; touchPoints = @($points) } | Out-Null }
function Tap([double]$x, [double]$y) {
  Touch 'touchStart' @(@{ x = $x; y = $y; id = 1 })
  Start-Sleep -Milliseconds 90
  Touch 'touchEnd' @()
  Start-Sleep -Milliseconds 140
}
function RectId([string]$id) {
  return Eval ("(() => { const el = document.getElementById('" + $id + "'); if (!el) return null; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, left: r.left, top: r.top, right: r.right, bottom: r.bottom, vis: cs.visibility, disp: cs.display, op: cs.opacity }; })()")
}
function RectSel([string]$selector) {
  $q = $selector.Replace("'", "\'")
  return Eval ("(() => { const el = document.querySelector('" + $q + "'); if (!el) return null; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, left: r.left, top: r.top, right: r.right, bottom: r.bottom, vis: cs.visibility, disp: cs.display }; })()")
}
function TapId([string]$id) { $r = RectId $id; if (-not $r) { throw "Elemento #$id ausente" }; Tap ([double]$r.x) ([double]$r.y); return $r }
function TapSel([string]$selector) { $r = RectSel $selector; if (-not $r) { throw "Elemento $selector ausente" }; Tap ([double]$r.x) ([double]$r.y); return $r }
function Drag([double]$x0, [double]$y0, [double]$x1, [double]$y1, [int]$ms, [int]$holdAfter, [int]$id) {
  Touch 'touchStart' @(@{ x = $x0; y = $y0; id = $id })
  $steps = [Math]::Max(6, [int]($ms / 20))
  for ($i = 1; $i -le $steps; $i++) {
    $t = $i / $steps
    $x = $x0 + ($x1 - $x0) * $t
    $y = $y0 + ($y1 - $y0) * $t
    Start-Sleep -Milliseconds ([int]($ms / $steps))
    Touch 'touchMove' @(@{ x = $x; y = $y; id = $id })
  }
  if ($holdAfter -gt 0) { Start-Sleep -Milliseconds $holdAfter }
  Touch 'touchEnd' @()
  Start-Sleep -Milliseconds 160
}
function TwoFinger([double]$ax, [double]$ay, [double]$bx, [double]$by, [double]$ax2, [double]$ay2, [double]$bx2, [double]$by2, [int]$ms) {
  Touch 'touchStart' @(@{ x = $ax; y = $ay; id = 1 }, @{ x = $bx; y = $by; id = 2 })
  $steps = 12
  for ($i = 1; $i -le $steps; $i++) {
    $t = $i / $steps
    Start-Sleep -Milliseconds ([int]($ms / $steps))
    Touch 'touchMove' @(
      @{ x = $ax + ($ax2 - $ax) * $t; y = $ay + ($ay2 - $ay) * $t; id = 1 },
      @{ x = $bx + ($bx2 - $bx) * $t; y = $by + ($by2 - $by) * $t; id = 2 }
    )
  }
  Start-Sleep -Milliseconds 500
  Touch 'touchEnd' @()
  Start-Sleep -Milliseconds 160
}

$results = New-Object System.Collections.ArrayList
function Assert([string]$name, $cond, [string]$detail) {
  $pass = [bool]$cond
  [void]$results.Add([ordered]@{ name = $name; pass = $pass; detail = $detail })
  $tag = if ($pass) { 'PASS' } else { 'FAIL' }
  Write-Output ("$tag  " + $name + $(if ($detail) { "  [$detail]" } else { '' }))
}

$p = Invoke-RestMethod -Method Put -Uri ($BASE + '/json/new?about:blank')
$script:ws = New-Object Net.WebSockets.ClientWebSocket
$script:ws.ConnectAsync([Uri]$p.webSocketDebuggerUrl, [Threading.CancellationToken]::None).Wait()
Send-Cdp 'Page.enable' @{} | Out-Null
Send-Cdp 'Runtime.enable' @{} | Out-Null
Send-Cdp 'Emulation.setDeviceMetricsOverride' @{ width = 844; height = 390; deviceScaleFactor = 3; mobile = $true; screenWidth = 844; screenHeight = 390; screenOrientation = @{ type = 'landscapePrimary'; angle = 90 } } | Out-Null
Send-Cdp 'Emulation.setTouchEmulationEnabled' @{ enabled = $true; maxTouchPoints = 5 } | Out-Null
Send-Cdp 'Page.addScriptToEvaluateOnNewDocument' @{ source = '(() => { window.__err = []; window.addEventListener("error", (e) => window.__err.push(String(e.message || e.error))); window.addEventListener("unhandledrejection", (e) => window.__err.push("rejection: " + String(e.reason))); })();' } | Out-Null

Send-Cdp 'Page.navigate' @{ url = $URL } | Out-Null
$deadline = (Get-Date).AddSeconds(45)
while ((Get-Date) -lt $deadline) {
  if ((Eval 'document.readyState === "complete" && !!window.__qa && !!window.__qa.touch') -eq $true) { break }
  Start-Sleep -Milliseconds 250
}
Start-Sleep -Milliseconds 1600

$vp = Eval '({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio })'
Assert 'Inicializacao: viewport 844x390 emulado' ($vp.w -eq 844 -and $vp.h -eq 390) ("inner=" + $vp.w + "x" + $vp.h + " dpr=" + $vp.dpr)
Assert 'Inicializacao: modo mobile ativo' ((Eval 'document.body.classList.contains("mobile")') -eq $true) ''
Assert 'Inicializacao: bridge de QA exposta' ((Eval '!!window.__qa.touch') -eq $true) ''
$errs = Eval 'window.__err.length'
Assert 'Inicializacao: sem erros JS' ($errs -eq 0) ("erros=" + $errs)

Shot ($SHOTS + '9-mobile-intro.png')

$startBtn = Eval '(() => { const b = document.getElementById("btn-start"); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, bottom: r.bottom, h: r.height }; })()'
Assert 'Intro: botao iniciar dentro da tela' ($startBtn.bottom -le 390) ("bottom=" + [Math]::Round($startBtn.bottom, 1))
Tap ([double]$startBtn.x) ([double]$startBtn.y)
Start-Sleep -Milliseconds 1200

Assert 'Start: experiencia iniciada por toque' ((Eval 'window.__qa.state.started && window.__qa.player.locked') -eq $true) ''
Assert 'Start: HUD de toque visivel' ((Eval 'getComputedStyle(document.querySelector(".touch-ui")).visibility') -eq 'visible') ''
Assert 'Start: modo jogando ativo' ((Eval 'document.body.classList.contains("playing")') -eq $true) ''
$stickR = RectId 'stick'
$actR = RectId 'm-act'
$bagR = RectId 'm-bag'
$pauseR = RectId 'm-pause'
Assert 'Layout: joystick no quadrante inferior esquerdo' ($stickR.left -lt 844 * 0.35 -and $stickR.bottom -gt 390 * 0.6) ("left=" + [Math]::Round($stickR.left) + " bottom=" + [Math]::Round($stickR.bottom))
Assert 'Layout: acao e sacola dentro da tela' ($actR.right -le 844 -and $bagR.right -le 844 -and $pauseR.left -ge 0) ''
Shot ($SHOTS + '9-mobile-hud.png')

# ---------- 18 produtos no contexto mobile
Eval 'window.__qa.player.setView(-9.3, 15.4, 0, 0), true' | Out-Null
Start-Sleep -Milliseconds 300
$prod = Eval @'
(async () => {
  const q = window.__qa;
  const expected = ['leite','refrigerante','agua','suco','arroz','feijao','cafe','oleo','macarrao','chocolate','iogurte','pao','biscoito','atum','sabao','detergente','sabonete','amaciante'];
  const anchors = q.world.productAnchors || [];
  const byId = {};
  anchors.forEach((a) => { const id = a.item && a.item.id; if (!id) return; (byId[id] = byId[id] || []).push(a); });
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const missing = [];
  for (const id of expected) {
    let ok = false;
    for (const a of (byId[id] || [])) {
      for (const ox of [1.2, -1.2]) {
        const cx = a.x + ox;
        const cz = a.z;
        if (!q.player.canStand(cx, cz, q.world.colliders)) continue;
        const dx = a.x - cx;
        const dz = a.z - cz;
        q.player.setView(cx, cz, Math.atan2(-dx, -dz), Math.atan2(a.y - q.player.eye, Math.hypot(dx, dz)));
        await frame();
        const hit = q.world.pickProduct(q.camera, 3.2);
        if (hit && hit.item && hit.item.id === id) { ok = true; break; }
      }
      if (ok) break;
    }
    if (!ok) missing.push(id);
  }
  return { total: expected.length, ok: expected.length - missing.length, missing };
})()
'@
Assert 'Produtos: 18/18 selecionaveis no mobile' ($prod.ok -eq 18) ("ok=" + $prod.ok + "/18 missing=" + (($prod.missing) -join ','))
Eval 'window.__qa.player.setView(-9.3, 15.4, 0, 0), true' | Out-Null
Start-Sleep -Milliseconds 400

# ---------- joystick
$p0 = Eval '({ x: window.__qa.player.pos.x, z: window.__qa.player.pos.z })'
$cx = ($stickR.left + $stickR.right) / 2
$cy = ($stickR.top + $stickR.bottom) / 2
Drag $cx $cy $cx ($cy - 50) 220 900 2
$p1 = Eval '({ x: window.__qa.player.pos.x, z: window.__qa.player.pos.z })'
$dFull = [Math]::Sqrt([Math]::Pow($p1.x - $p0.x, 2) + [Math]::Pow($p1.z - $p0.z, 2))
Assert 'Joystick: deslocamento para frente' ($p1.z -lt $p0.z - 0.5) ("dz=" + [Math]::Round($p1.z - $p0.z, 2) + " dist=" + [Math]::Round($dFull, 2))

Eval 'window.__qa.player.setView(-9.3, 15.4, 0, 0), true' | Out-Null
Start-Sleep -Milliseconds 350
Drag $cx $cy $cx ($cy - 24) 220 900 2
$p2 = Eval '({ x: window.__qa.player.pos.x, z: window.__qa.player.pos.z })'
$dHalf = [Math]::Sqrt([Math]::Pow($p2.x + 9.3, 2) + [Math]::Pow($p2.z - 15.4, 2))
Assert 'Joystick: velocidade gradual (meia inclinacao)' ($dHalf -gt 0.15 -and $dHalf -lt $dFull * 0.75) ("half=" + [Math]::Round($dHalf, 2) + " full=" + [Math]::Round($dFull, 2))

# ---------- camera por toque
Eval 'window.__qa.player.setView(-9.3, 15.4, 0, 0), true' | Out-Null
Start-Sleep -Milliseconds 300
$lookX = 844 * 0.72
$lookY = 390 * 0.45
Drag $lookX $lookY ($lookX + 140) ($lookY - 40) 320 0 3
$rot = Eval '({ yaw: window.__qa.player.yaw, pitch: window.__qa.player.pitch })'
Assert 'Camera: arraste horizontal altera yaw' ($rot.yaw -lt -0.25 -and $rot.yaw -gt -1.2) ("yaw=" + [Math]::Round($rot.yaw, 2))
Assert 'Camera: arraste vertical altera pitch' ($rot.pitch -gt 0.05) ("pitch=" + [Math]::Round($rot.pitch, 2))

Eval 'window.__qa.player.setView(-9.3, 15.4, 0, 0), true' | Out-Null
Start-Sleep -Milliseconds 250
Drag $lookX 120 $lookX 440 380 0 3
$pitchClamp = Eval 'window.__qa.player.pitch'
Assert 'Camera: limite vertical respeitado' ($pitchClamp -le -1.25 -and $pitchClamp -ge -1.31) ("pitch=" + [Math]::Round($pitchClamp, 2))

# ---------- sacola
TapId 'm-bag' | Out-Null
Start-Sleep -Milliseconds 400
$bagOpen = Eval '({ open: document.body.classList.contains("bag-open"), cart: document.getElementById("cart").classList.contains("open"), panel: (() => { const r = document.getElementById("cart").getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; })() })'
Assert 'Sacola: expande ao toque' ($bagOpen.open -and $bagOpen.cart) ''
Assert 'Sacola: painel visivel na tela' ($bagOpen.panel.top -lt 390 -and $bagOpen.panel.bottom -gt 390 - 120) ("top=" + [Math]::Round($bagOpen.panel.top))
Shot ($SHOTS + '9-mobile-bag.png')
$yawBefore = Eval 'window.__qa.player.yaw'
Drag $lookX ($lookY + 20) ($lookX + 100) ($lookY + 20) 260 0 4
$yawAfter = Eval 'window.__qa.player.yaw'
Assert 'Sacola: aberta bloqueia giro de camera' ([Math]::Abs($yawAfter - $yawBefore) -lt 0.01) ("delta=" + [Math]::Round([Math]::Abs($yawAfter - $yawBefore), 4))
TapId 'm-cart-close' | Out-Null
Start-Sleep -Milliseconds 350
Assert 'Sacola: recolhe sem ocupar a tela' ((Eval 'document.body.classList.contains("bag-open")') -eq $false) ''

# ---------- pausa e qualidade
TapId 'm-pause' | Out-Null
Start-Sleep -Milliseconds 400
$pauseState = Eval '({ pause: !document.getElementById("pause").classList.contains("hidden"), locked: window.__qa.player.locked, playing: document.body.classList.contains("playing") })'
Assert 'Pausa: abre pelo botao' ($pauseState.pause -and -not $pauseState.locked -and -not $pauseState.playing) ''
$pauseFit = Eval '(() => { const b = document.getElementById("btn-full-mobile").getBoundingClientRect(); const p = document.querySelector("#pause .panel"); return { inside: b.top >= 0 && b.bottom <= innerHeight, sh: p.scrollHeight, ch: p.clientHeight }; })()'
Assert 'Pausa: painel completo na paisagem' ($pauseFit.inside -eq $true -and $pauseFit.sh -le $pauseFit.ch + 2) ("topo=" + $pauseFit.inside + " conteudo=" + $pauseFit.sh + " visivel=" + $pauseFit.ch)
$qLow = TapSel '#m-quality button[data-q=low]'
Start-Sleep -Milliseconds 300
$ql = Eval 'window.__qa.touch.getQuality()'
Assert 'Qualidade: preset baixa desativa sombras' ($ql.level -eq 'low' -and $ql.shadows -eq $false -and $ql.pixelRatio -le 0.9) ("level=" + $ql.level + " shadows=" + $ql.shadows + " pr=" + [Math]::Round($ql.pixelRatio, 2))
Shot ($SHOTS + '9-mobile-pause.png')
TapSel '#m-quality button[data-q=high]' | Out-Null
Start-Sleep -Milliseconds 300
$qh = Eval 'window.__qa.touch.getQuality()'
Assert 'Qualidade: preset alta reativa sombras' ($qh.level -eq 'high' -and $qh.shadows -eq $true -and $qh.pixelRatio -ge 1.9) ("level=" + $qh.level + " pr=" + [Math]::Round($qh.pixelRatio, 2))
TapSel '#m-quality button[data-q=auto]' | Out-Null
Start-Sleep -Milliseconds 200
$qa2 = Eval 'window.__qa.touch.getQuality()'
Assert 'Qualidade: modo automatico selecionavel' ($qa2.preset -eq 'auto') ("preset=" + $qa2.preset)

$sens = Eval @'
(() => {
  const s = document.getElementById('m-sens');
  s.value = '160';
  s.dispatchEvent(new Event('input', { bubbles: true }));
  return window.__qa.player.lookSensitivity;
})()
'@
Assert 'Sensibilidade: controle ajusta camera' ($sens -gt 0.006 -and $sens -lt 0.007) ("sens=" + [Math]::Round($sens, 4))
Eval '(() => { const s = document.getElementById("m-sens"); s.value = "100"; s.dispatchEvent(new Event("input", { bubbles: true })); return true; })()' | Out-Null

TapId 'btn-resume' | Out-Null
Start-Sleep -Milliseconds 500
Assert 'Pausa: retoma os controles' ((Eval 'window.__qa.player.locked && document.body.classList.contains("playing")') -eq $true) ''

# ---------- painel "como funciona" no mobile
TapId 'm-pause' | Out-Null
Start-Sleep -Milliseconds 400
Eval 'document.getElementById("btn-info-mobile").scrollIntoView({ block: "center" }), true' | Out-Null
Start-Sleep -Milliseconds 300
TapId 'btn-info-mobile' | Out-Null
Start-Sleep -Milliseconds 400
$infoOpen = Eval '({ shown: !document.getElementById("info").classList.contains("hidden"), playing: document.body.classList.contains("playing") })'
Assert 'Pausa: botao Como funciona abre o painel' ($infoOpen.shown -eq $true) ''
Shot ($SHOTS + '9-mobile-info.png')
Eval 'document.getElementById("btn-info-close").scrollIntoView({ block: "center" }), true' | Out-Null
Start-Sleep -Milliseconds 300
TapId 'btn-info-close' | Out-Null
Start-Sleep -Milliseconds 500
$infoClosed = Eval '({ hidden: document.getElementById("info").classList.contains("hidden"), locked: window.__qa.player.locked, playing: document.body.classList.contains("playing") })'
Assert 'Pausa: fechar o painel retoma o jogo' ($infoClosed.hidden -and $infoClosed.locked -and $infoClosed.playing) ''

# ---------- entrada protegida (antes de identificar)
Eval 'window.__qa.player.setView(-9.3, 10.6, 0, 0), true' | Out-Null
Start-Sleep -Milliseconds 400
Drag $cx $cy $cx ($cy - 50) 200 1300 2
$doorZ = Eval 'window.__qa.player.pos.z'
Assert 'Entrada: vao bloqueado antes da identificacao' ($doorZ -gt 9.25) ("z=" + [Math]::Round($doorZ, 2))

# ---------- entrada
Eval 'window.__qa.player.setView(-7.95, 11.15, 0, 0), true' | Out-Null
Start-Sleep -Milliseconds 600
$act = Eval '({ show: document.getElementById("m-act-wrap").classList.contains("show"), label: document.getElementById("m-act-label").textContent, sub: document.getElementById("m-act-sub").textContent })'
Assert 'Entrada: botao contextual aparece no leitor' ($act.show -and $act.label -match 'Identificar') ("label=" + $act.label)
$fit = Eval '(() => { const b = document.getElementById("m-act").getBoundingClientRect(); const r = document.getElementById("m-act-label").getBoundingClientRect(); return { inside: r.left >= b.left - 1 && r.right <= b.right + 1, tw: r.width, bw: b.width }; })()'
Assert 'Entrada: rotulo do botao sem corte' ($fit.inside -eq $true) ("texto=" + [Math]::Round($fit.tw, 1) + " botao=" + [Math]::Round($fit.bw, 1))
Shot ($SHOTS + '9-mobile-action.png')
TapId 'm-act' | Out-Null
Start-Sleep -Milliseconds 1600
Assert 'Entrada: identificacao libera o acesso' ((Eval 'window.__qa.state.phase === "shop" && window.__qa.player.canStand(-9.3, 9.0, window.__qa.world.colliders)') -eq $true) ''

# ---------- saida protegida (sem pagamento)
Eval 'window.__qa.player.setView(8.85, 7.3, Math.PI, 0), true' | Out-Null
Start-Sleep -Milliseconds 400
Drag $cx $cy $cx ($cy - 50) 200 1200 2
$gateZ = Eval 'window.__qa.player.pos.z'
Assert 'Saida: catraca bloqueada sem pagamento' ($gateZ -lt 8.1) ("z=" + [Math]::Round($gateZ, 2))

# ---------- produto
$target = Eval @'
(() => {
  const q = window.__qa;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const a of q.world.productAnchors) {
    for (const d of dirs) {
      const cx = a.x + d[0] * 1.2;
      const cz = a.z + d[1] * 1.2;
      if (!q.player.canStand(cx, cz, q.world.colliders) || cz < -7.2 || cz > 3.2) continue;
      const dx = a.x - cx;
      const dz = a.z - cz;
      q.player.setView(cx, cz, Math.atan2(-dx, -dz), Math.atan2(a.y - q.player.eye, Math.hypot(dx, dz)));
      q.player.locked = true;
      return { id: a.item.id, name: a.item.name, price: a.item.price };
    }
  }
  return null;
})()
'@
Assert 'Produto: alvo acessivel encontrado' ($null -ne $target) ''
Start-Sleep -Milliseconds 500
$actProduct = Eval '({ show: document.getElementById("m-act-wrap").classList.contains("show"), label: document.getElementById("m-act-label").textContent, sub: document.getElementById("m-act-sub").textContent })'
Assert 'Produto: botao Pegar com nome e preco' ($actProduct.show -and $actProduct.label -match 'Pegar' -and $actProduct.sub -match 'Adicionar') ("sub=" + $actProduct.sub)
Shot ($SHOTS + '9-mobile-product.png')
TapId 'm-act' | Out-Null
Start-Sleep -Milliseconds 260
TapId 'm-act' | Out-Null
Start-Sleep -Milliseconds 260
TapId 'm-act' | Out-Null
Start-Sleep -Milliseconds 400
$cart = Eval '({ qty: (window.__qa.state.cart[0] || {}).qty, total: window.__qa.state.total, count: document.getElementById("m-bag-count").textContent, totalText: document.getElementById("m-bag-total").textContent })'
Assert 'Produto: 3 unidades via botao' ($cart.qty -eq 3) ("qty=" + $cart.qty)
$expectedTotal = Eval 'window.__qa.money(window.__qa.state.total)'
Assert 'Produto: sacola sincroniza quantidade e total' ($cart.count -eq '3 itens' -and $cart.totalText -eq $expectedTotal) ("count=" + $cart.count + " total=" + $cart.totalText + " esperado=" + $expectedTotal)

# ---------- remocao na sacola
TapId 'm-bag' | Out-Null
Start-Sleep -Milliseconds 450
$delRect = RectSel '#cart-items .ci-del'
Assert 'Sacola: botao de remover visivel' (($null -ne $delRect) -and $delRect.w -ge 30) ("w=" + [Math]::Round($delRect.w, 1) + " h=" + [Math]::Round($delRect.h, 1))
Tap ([double]$delRect.x) ([double]$delRect.y)
Start-Sleep -Milliseconds 400
$priceLit = ([double]$target.price).ToString([Globalization.CultureInfo]::InvariantCulture)
$expected2 = Eval ('window.__qa.money(' + $priceLit + ' * 2)')
$afterDel = Eval '({ qty: (window.__qa.state.cart[0] || {}).qty, total: window.__qa.state.total, count: document.getElementById("m-bag-count").textContent, totalText: document.getElementById("m-bag-total").textContent })'
Assert 'Sacola: remover 1 unidade atualiza quantidade' ($afterDel.qty -eq 2) ("qty=" + $afterDel.qty)
Assert 'Sacola: total recalculado apos remocao' ($afterDel.count -eq '2 itens' -and $afterDel.totalText -eq $expected2) ("count=" + $afterDel.count + " total=" + $afterDel.totalText + " esperado=" + $expected2)
Shot ($SHOTS + '9-mobile-bag-remove.png')
TapId 'm-cart-close' | Out-Null
Start-Sleep -Milliseconds 500
TapId 'm-act' | Out-Null
Start-Sleep -Milliseconds 400
$reAdd = Eval '({ qty: (window.__qa.state.cart[0] || {}).qty, count: document.getElementById("m-bag-count").textContent })'
Assert 'Sacola: readicionar volta a 3 unidades' ($reAdd.qty -eq 3 -and $reAdd.count -eq '3 itens') ("qty=" + $reAdd.qty)

# ---------- toques simultaneos
Eval 'window.__qa.player.setView(-4.5, 1.6, 0, 0), true' | Out-Null
Start-Sleep -Milliseconds 400
$sim0 = Eval '({ x: window.__qa.player.pos.x, z: window.__qa.player.pos.z, yaw: window.__qa.player.yaw })'
TwoFinger $cx $cy 620 180 $cx ($cy - 50) 740 180 700
$sim1 = Eval '({ x: window.__qa.player.pos.x, z: window.__qa.player.pos.z, yaw: window.__qa.player.yaw })'
Assert 'Toques simultaneos: mover e olhar ao mesmo tempo' (($sim1.z -lt $sim0.z - 0.25) -and ([Math]::Abs($sim1.yaw - $sim0.yaw) -gt 0.2)) ("dz=" + [Math]::Round($sim1.z - $sim0.z, 2) + " dyaw=" + [Math]::Round([Math]::Abs($sim1.yaw - $sim0.yaw), 2))

# ---------- retrato
Send-Cdp 'Emulation.setDeviceMetricsOverride' @{ width = 390; height = 844; deviceScaleFactor = 3; mobile = $true; screenWidth = 390; screenHeight = 844; screenOrientation = @{ type = 'portraitPrimary'; angle = 0 } } | Out-Null
Start-Sleep -Milliseconds 900
$portrait = Eval '({ w: innerWidth, h: innerHeight, hint: !document.getElementById("rotate-hint").classList.contains("hidden") })'
Assert 'Portrait: viewport redimensionado' ($portrait.w -eq 390 -and $portrait.h -eq 844) ("inner=" + $portrait.w + "x" + $portrait.h)
Assert 'Portrait: orientacao visual apresentada' ($portrait.hint -eq $true) ''
$pr = Eval '(() => { const ids = ["stick", "m-act", "m-bag", "m-pause"]; const out = {}; for (const id of ids) { const r = document.getElementById(id).getBoundingClientRect(); out[id] = { l: r.left, t: r.top, r: r.right, b: r.bottom }; } return out; })()'
$allInside = $true
foreach ($k in @('stick', 'm-act', 'm-bag', 'm-pause')) {
  $v = $pr.$k
  if ($v.l -lt -1 -or $v.t -lt -1 -or $v.r -gt 391 -or $v.b -gt 845) { $allInside = $false }
}
Assert 'Portrait: controles dentro da tela e safe areas' ($allInside -eq $true) ''
Shot ($SHOTS + '9-mobile-portrait.png')
TapId 'rotate-ok' | Out-Null
Start-Sleep -Milliseconds 300
Assert 'Portrait: aviso pode ser dispensado' ((Eval 'document.getElementById("rotate-hint").classList.contains("hidden")') -eq $true) ''

Send-Cdp 'Emulation.setDeviceMetricsOverride' @{ width = 844; height = 390; deviceScaleFactor = 3; mobile = $true; screenWidth = 844; screenHeight = 390; screenOrientation = @{ type = 'landscapePrimary'; angle = 90 } } | Out-Null
Start-Sleep -Milliseconds 900
$land = Eval '({ w: innerWidth, h: innerHeight, aspect: window.__qa.camera.aspect })'
Assert 'Landscape: camera acompanha o redimensionamento' ([Math]::Abs($land.aspect - (844 / 390)) -lt 0.02) ("aspect=" + [Math]::Round($land.aspect, 3))

# ---------- pagamento
Eval 'window.__qa.player.setView(5.35, 7.1, Math.PI, 0), true' | Out-Null
Start-Sleep -Milliseconds 600
$payAct = Eval '({ show: document.getElementById("m-act-wrap").classList.contains("show"), label: document.getElementById("m-act-label").textContent })'
Assert 'Saida: botao Pagar no portal' ($payAct.show -and $payAct.label -match 'Pagar') ("label=" + $payAct.label)
TapId 'm-act' | Out-Null
Start-Sleep -Milliseconds 600
Shot ($SHOTS + '9-mobile-checkout.png')
Start-Sleep -Milliseconds 3200
$paid = Eval '({ phase: window.__qa.state.phase, gates: window.__qa.player.canStand(8.85, 8.55, window.__qa.world.colliders) })'
Assert 'Pagamento: aprovado e catraca liberada' ($paid.phase -eq 'paid' -and $paid.gates -eq $true) ("fase=" + $paid.phase)

# ---------- saida e recibo
Eval 'window.__qa.player.setView(8.85, 7.3, Math.PI, 0), true' | Out-Null
Start-Sleep -Milliseconds 500
$sx = ($stickR.left + $stickR.right) / 2
$sy = ($stickR.top + $stickR.bottom) / 2
Drag $sx $sy $sx ($sy - 50) 200 1500 2
Start-Sleep -Milliseconds 500
$fin = Eval '({ finished: window.__qa.state.finished, receipt: !document.getElementById("receipt").classList.contains("hidden"), z: window.__qa.player.pos.z })'
Assert 'Saida: travessia conclui a compra' ($fin.finished -and $fin.z -gt 9.45) ("z=" + [Math]::Round($fin.z, 2))
Assert 'Recibo: exibido apos a saida' ($fin.receipt -eq $true) ''
Shot ($SHOTS + '9-mobile-receipt.png')
$rec = Eval @'
(() => {
  const panel = document.querySelector('#receipt .panel');
  const btn = document.getElementById('btn-replay');
  btn.scrollIntoView({ block: 'nearest' });
  const r = btn.getBoundingClientRect();
  return {
    overflow: getComputedStyle(panel).overflowY,
    scrollable: panel.scrollHeight > panel.clientHeight + 2,
    inside: r.top >= -1 && r.bottom <= innerHeight + 1,
    h: panel.clientHeight,
    content: panel.scrollHeight
  };
})()
'@
Assert 'Recibo: conteudo acessivel em tela pequena' ($rec.inside -eq $true -and $rec.overflow -eq 'auto') ("h=" + $rec.h + " content=" + $rec.content + " scrollable=" + $rec.scrollable)

$scroll = Eval '({ y: window.scrollY, doc: document.scrollingElement.scrollTop, overflow: getComputedStyle(document.body).overflow })'
Assert 'Viewport: sem scroll acidental' ($scroll.y -eq 0 -and $scroll.doc -eq 0) ("y=" + $scroll.y)
$errs2 = Eval 'window.__err.length'
Assert 'Erros: nenhuma excecao JS durante o fluxo' ($errs2 -eq 0) ("erros=" + $errs2)
$boot = Eval '(document.getElementById("boot-error") ? document.getElementById("boot-error").textContent : "")'
Assert 'Erros: nenhum aviso de boot' ([string]::IsNullOrEmpty($boot)) ''

$passed = ($results | Where-Object { $_.pass }).Count
$summary = [ordered]@{
  passed = $passed
  total = $results.Count
  viewport = $vp
  quality = (Eval 'window.__qa.touch.getQuality()')
  errors = $errs2
  results = $results
}
$summary | ConvertTo-Json -Depth 8 | Set-Content -Encoding UTF8 $OUT
Write-Output ("mobile=" + $passed + "/" + $results.Count)

try { $script:ws.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).Wait() } catch {}
Invoke-RestMethod ($BASE + '/json/close/' + $p.id) | Out-Null
