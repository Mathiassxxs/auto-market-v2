(function () {
  const params = new URLSearchParams(window.location.search);
  if (!params.has('qa')) return;

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const results = [];

  const $ = (id) => document.getElementById(id);

  function assert(name, cond, detail) {
    results.push({ name, pass: !!cond, detail: detail === undefined ? '' : String(detail) });
  }

  function key(code, down) {
    window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {
      code, key: code.replace('Key', '').toLowerCase(), bubbles: true,
    }));
  }

  async function walk(ms) {
    key('KeyW', true);
    await wait(ms);
    key('KeyW', false);
    await wait(150);
  }

  function place(x, z, yaw, pitch) {
    const q = window.__qa;
    q.player.setView(x, z, yaw, pitch || 0);
    q.player.locked = true;
  }

  function canStand(x, z) {
    return window.__qa.player.canStand(x, z, window.__qa.world.colliders);
  }

  function num(v) {
    return Math.round(v * 100) / 100;
  }

  function promptText() {
    return $('prompt-text').textContent;
  }

  function render() {
    let el = $('qa-results');
    if (!el) {
      el = document.createElement('div');
      el.id = 'qa-results';
      el.style.cssText =
        'position:fixed;top:12px;right:12px;z-index:99999;width:min(540px,92vw);max-height:82vh;overflow:auto;' +
        'padding:14px 16px;background:rgba(8,14,17,.96);border:1px solid rgba(46,230,168,.35);border-radius:12px;' +
        'font:12px/1.5 Consolas,monospace;color:#dff3ec;white-space:pre-wrap;';
      document.body.appendChild(el);
    }
    const passed = results.filter((r) => r.pass).length;
    el.textContent = 'QA Etapa 2A — ' + passed + '/' + results.length + ' PASS\n\n' +
      results.map((r) => (r.pass ? 'PASS ' : 'FAIL ') + r.name + (r.detail ? '  [' + r.detail + ']' : '')).join('\n');
    window.__qaResults = { passed, total: results.length, results: results.slice() };
  }

  async function findTarget() {
    const anchors = window.__qa.world.productAnchors;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const anchor of anchors) {
      for (const [dx, dz] of dirs) {
        const cx = anchor.x + dx * 1.2;
        const cz = anchor.z + dz * 1.2;
        if (canStand(cx, cz) && cz > -7.2 && cz < 3.2) {
          return { anchor, cx, cz, dx, dz };
        }
      }
    }
    return null;
  }

  async function run() {
    const q = window.__qa;
    q.start();
    q.player.locked = true;
    q.ui.showPause(false);
    await wait(300);

    /* ---------- ENTRADA ---------- */
    place(-9.3, 11.3, 0, 0);
    await wait(80);
    await walk(1800);
    assert('Entrada: porta fechada bloqueia o vão central', q.player.pos.z > 9.25, 'z=' + num(q.player.pos.z));

    place(-10.2, 11.3, 0, 0);
    await wait(60);
    await walk(1500);
    assert('Entrada: lateral esquerda do vão bloqueada', q.player.pos.z > 9.25, 'z=' + num(q.player.pos.z));

    place(-8.45, 11.3, 0, 0);
    await wait(60);
    await walk(1500);
    assert('Entrada: lateral direita do vão bloqueada', q.player.pos.z > 9.25, 'z=' + num(q.player.pos.z));

    assert('Entrada: batente esquerdo sem fresta', !canStand(-10.36, 9.0), '');
    assert('Entrada: batente direito sem fresta', !canStand(-8.24, 9.0), '');
    assert('Entrada: canto diagonal sem fresta', !canStand(-10.4, 8.94) && !canStand(-8.2, 8.94), '');

    place(-7.95, 11.15, 0, 0);
    await wait(200);
    assert('Entrada: prompt de identificação ativo', q.state.promptAction !== null && /Identificar/.test(promptText()), promptText());

    key('KeyE', true);
    key('KeyE', false);
    await wait(1500);
    assert('Entrada: identificação libera o vão', q.state.phase === 'shop' && canStand(-9.3, 9.0), 'fase=' + q.state.phase);

    place(-9.3, 10.6, 0, 0);
    await wait(60);
    await walk(1600);
    await wait(400);
    assert('Entrada: jogador atravessa após identificar', q.player.pos.z < 8.6, 'z=' + num(q.player.pos.z));
    assert('Entrada: portas rearmam ao entrar', !canStand(-9.3, 9.0), '');

    place(-9.3, 8.0, Math.PI, 0);
    await wait(60);
    await walk(1500);
    assert('Entrada: não é possível sair pela porta após entrar', q.player.pos.z < 8.7, 'z=' + num(q.player.pos.z));

    /* ---------- SAÍDA (sem pagamento) ---------- */
    for (const x of [7.45, 8.85, 10.2]) {
      place(x, 6.9, Math.PI, 0);
      await wait(60);
      await walk(1500);
      assert('Saída: pista em x=' + x + ' bloqueada sem pagamento', q.player.pos.z < 8.1, 'z=' + num(q.player.pos.z));
    }

    for (const [label, x] of [['esquerda', 6.5], ['direita', 10.5]]) {
      place(x, 7.2, Math.PI, 0);
      await wait(60);
      assert('Saída: posição inicial válida na lateral ' + label, canStand(x, 7.2), '');
      await walk(1500);
      assert('Saída: lateral ' + label + ' da catraca bloqueada', q.player.pos.z < 8.1, 'z=' + num(q.player.pos.z));
    }
    assert('Saída: fresta divisória/parede vedada à esquerda', !canStand(6.68, 8.5), '');
    assert('Saída: fresta divisória/parede vedada à direita', !canStand(10.87, 8.5), '');

    place(8.85, 10.6, 0, 0);
    await wait(60);
    await walk(1500);
    assert('Saída: acesso de fora para dentro bloqueado', q.player.pos.z > 9.25, 'z=' + num(q.player.pos.z));

    place(5.35, 7.1, Math.PI, 0);
    await wait(200);
    assert('Saída: portal avisa que faltam itens', /Faltam 3/.test(promptText()), promptText());
    key('KeyE', true);
    key('KeyE', false);
    await wait(200);
    assert('Saída: pagamento não inicia sem o mínimo', q.state.phase === 'shop', 'fase=' + q.state.phase);
    await q.pay();
    assert('Saída: pay() recusado com 0 unidades', q.state.phase === 'shop', 'fase=' + q.state.phase);

    /* ---------- PRODUTOS ---------- */
    const target = await findTarget();
    assert('Produtos: existe produto acessível para teste', !!target, '');
    if (!target) {
      render();
      return;
    }

    const aimYaw = Math.atan2(target.dx, target.dz);
    const aimPitch = Math.atan2(target.anchor.y - 1.65, 1.2);
    place(target.cx, target.cz, aimYaw, aimPitch);
    await wait(250);

    const pick = q.world.pickProduct(q.camera, 3.2);
    assert('Produtos: mira encontra um produto 3D real',
      !!pick && !!pick.item && !!pick.item.id,
      pick ? pick.item.name + ' (instância ' + pick.instanceId + ')' : 'sem alvo');
    if (!pick) {
      render();
      return;
    }
    const item = pick.item;

    assert('Produtos: prompt mostra nome e preço',
      /Adicionar /.test(promptText()) && promptText().indexOf(item.name) >= 0 && promptText().indexOf(q.money(item.price)) >= 0,
      promptText());

    place(target.cx, target.cz, aimYaw, 0.95);
    await wait(200);
    assert('Produtos: mirar no teto não seleciona item', q.world.pickProduct(q.camera, 3.2) === null, '');

    place(target.cx, target.cz, aimYaw, aimPitch);
    await wait(150);
    key('KeyE', true);
    key('KeyE', false);
    await wait(200);
    let line = q.state.cart.find((l) => l.id === item.id);
    assert('Produtos: E adiciona 1 unidade', !!line && line.qty === 1, line ? line.qty : 'sem linha');

    key('KeyE', true);
    key('KeyE', false);
    await wait(200);
    key('KeyE', true);
    key('KeyE', false);
    await wait(250);

    line = q.state.cart.find((l) => l.id === item.id);
    assert('Produtos: mesma mira acumula quantidade 3', !!line && line.qty === 3, line ? line.qty : 'sem linha');
    assert('Sacola: total = 3x preço unitário',
      Math.abs(q.state.total - item.price * 3) < 0.001,
      q.state.total + ' vs ' + item.price * 3);
    assert('Sacola: contador mostra 3 itens', /^3 itens?$/.test($('cart-count').textContent), $('cart-count').textContent);
    assert('Sacola: linha mostra ×3', /×3/.test($('cart-items').innerText), $('cart-items').innerText.replace(/\n+/g, ' | '));

    /* ---------- PAGAMENTO E RECIBO ---------- */
    place(5.35, 7.1, Math.PI, 0);
    await wait(250);
    assert('Saída: prompt de pagamento com 3 unidades', /Confirmar saída e pagar/.test(promptText()), promptText());

    key('KeyE', true);
    key('KeyE', false);
    await wait(400);
    assert('Pagamento: inicia automaticamente', q.state.phase === 'paying', 'fase=' + q.state.phase);

    await wait(3400);
    assert('Pagamento: aprovado', q.state.phase === 'paid', 'fase=' + q.state.phase);
    assert('Saída: barreiras liberadas após pagar', canStand(8.85, 8.55) && canStand(7.45, 8.55) && canStand(10.2, 8.55), '');

    place(8.85, 7.3, Math.PI, 0);
    await wait(80);
    await walk(2400);
    await wait(350);
    assert('Saída: travessia liberada conclui a compra', q.player.pos.z > 9.45 && q.state.finished, 'z=' + num(q.player.pos.z) + ' fase=' + q.state.phase);

    const receipt = $('receipt');
    assert('Recibo: exibido após a saída', !receipt.classList.contains('hidden'), '');
    assert('Recibo: quantidade ×3 e total corretos',
      /×3/.test(receipt.innerText) && receipt.innerText.indexOf(q.money(q.state.total)) >= 0,
      receipt.innerText.replace(/\n+/g, ' | ').slice(0, 180));

    render();
  }

  window.addEventListener('load', () => {
    setTimeout(() => {
      if (!window.__qa) {
        assert('QA: bridge carregada', false, 'window.__qa ausente');
        render();
        return;
      }
      run().catch((err) => {
        assert('QA: execução sem exceção', false, err && err.message ? err.message : String(err));
        render();
      });
    }, 300);
  });
})();
