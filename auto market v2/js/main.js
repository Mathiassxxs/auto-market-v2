(function () {
  const AM = window.AM;

  function showError(message) {
    let el = document.getElementById('boot-error');
    if (!el) {
      el = document.createElement('pre');
      el.id = 'boot-error';
      el.style.cssText =
        'position:fixed;left:12px;bottom:12px;z-index:9999;max-width:90vw;max-height:40vh;overflow:auto;' +
        'margin:0;padding:14px 18px;background:rgba(120,20,20,.94);color:#fff;font:12px/1.5 Consolas,monospace;border-radius:10px;white-space:pre-wrap;';
      document.body.appendChild(el);
    }
    el.textContent += message + '\n';
  }

  window.addEventListener('error', (e) => {
    showError('Erro: ' + (e.message || 'desconhecido') + '\n' + (e.filename || '') + ':' + (e.lineno || ''));
  });

  const CATALOG = [
    /* bebidas */
    { id: 'leite', name: 'Leite integral 1 L', price: 5.49, category: 'bebidas', kind: 'bottle', color: 0xd7e3ea },
    { id: 'refrigerante', name: 'Refrigerante 2 L', price: 9.9, category: 'bebidas', kind: 'bottle', color: 0xb83a3a },
    { id: 'agua', name: 'Água mineral 1,5 L', price: 3.49, category: 'bebidas', kind: 'bottle', color: 0x7fb9d8 },
    { id: 'suco', name: 'Suco de laranja 1 L', price: 6.99, category: 'bebidas', kind: 'box', color: 0xe0952f },
    /* mercearia */
    { id: 'arroz', name: 'Arroz branco 5 kg', price: 24.9, category: 'mercearia', kind: 'box', color: 0xede9e1 },
    { id: 'feijao', name: 'Feijão carioca 1 kg', price: 8.9, category: 'mercearia', kind: 'box', color: 0xb83a3a },
    { id: 'cafe', name: 'Café torrado 500 g', price: 18.5, category: 'mercearia', kind: 'box', color: 0x7a4a30 },
    { id: 'oleo', name: 'Óleo de soja 900 ml', price: 7.29, category: 'mercearia', kind: 'bottle', color: 0xe8c93e },
    { id: 'macarrao', name: 'Macarrão espaguete 500 g', price: 4.19, category: 'mercearia', kind: 'box', color: 0xf0e3a8 },
    { id: 'chocolate', name: 'Chocolate ao leite 90 g', price: 7.5, category: 'mercearia', kind: 'box', color: 0x7a4a30 },
    { id: 'iogurte', name: 'Iogurte natural 170 g', price: 3.99, category: 'mercearia', kind: 'box', color: 0xe6eef0 },
    { id: 'pao', name: 'Pão de forma 500 g', price: 8.49, category: 'mercearia', kind: 'box', color: 0xd9b98a },
    { id: 'biscoito', name: 'Biscoito recheado 130 g', price: 3.49, category: 'mercearia', kind: 'box', color: 0xd65a9c },
    { id: 'atum', name: 'Atum em lata 170 g', price: 5.99, category: 'mercearia', kind: 'box', color: 0x2f8fd4 },
    /* limpeza */
    { id: 'sabao', name: 'Sabão em pó 1,6 kg', price: 22.9, category: 'limpeza', kind: 'box', color: 0x4fae4b },
    { id: 'detergente', name: 'Detergente 500 ml', price: 3.29, category: 'limpeza', kind: 'bottle', color: 0x1fa88a },
    { id: 'sabonete', name: 'Sabonete glicerinado 90 g', price: 2.19, category: 'limpeza', kind: 'box', color: 0xd65a9c },
    { id: 'amaciante', name: 'Amaciante 2 L', price: 12.9, category: 'limpeza', kind: 'bottle', color: 0x6a54d6 },
  ];

  const container = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const skyTexture = AM.tex.sky();
  skyTexture.mapping = THREE.EquirectangularReflectionMapping;
  skyTexture.wrapS = THREE.RepeatWrapping;
  skyTexture.generateMipmaps = false;
  skyTexture.minFilter = THREE.LinearFilter;
  scene.background = skyTexture;
  scene.fog = new THREE.Fog(0xb9a894, 42, 100);

  const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.05, 120);
  camera.rotation.order = 'YXZ';

  /* ---------- iluminação ---------- */
  scene.add(new THREE.HemisphereLight(0xc3d8ee, 0x8a7a62, 0.6));
  scene.add(new THREE.AmbientLight(0xfff3e2, 0.16));

  const sun = new THREE.DirectionalLight(0xffe0b8, 0.62);
  sun.position.set(-10, 13, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -18;
  sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -18;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.target.position.set(0, 0, -2);
  scene.add(sun);
  scene.add(sun.target);

  const pointLights = [
    [-4.5, 3.35, -1.5, 0xffffff, 0.55],
    [3.5, 3.35, -1.5, 0xffffff, 0.5],
    [0, 3.35, 6.0, 0xeef6ff, 0.45],
    [-2.4, 3.3, -10.0, 0xffffff, 0.4],
    [-8.2, 3.35, -2.2, 0xffffff, 0.38],
    [8.2, 3.35, -2.2, 0xffffff, 0.38],
  ];
  pointLights.forEach(([x, y, z, color, intensity]) => {
    const light = new THREE.PointLight(color, intensity, 18, 2);
    light.position.set(x, y, z);
    scene.add(light);
  });

  const world = AM.buildWorld(scene, CATALOG);
  const player = AM.createPlayer(camera);
  player.setView(-9.3, 15.4, 0, 0.07);

  const ui = AM.UI();
  const $ = (id) => document.getElementById(id);

  /* ---------- áudio ---------- */
  const audio = {
    ctx: null,
    init() {
      if (!this.ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) this.ctx = new Ctx();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    },
    tone(freq, delay, dur, gain, type) {
      if (!this.ctx) return;
      const t0 = this.ctx.currentTime + (delay || 0);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gain || 0.03, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.09));
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + (dur || 0.09) + 0.03);
    },
    pick() {
      this.tone(880, 0, 0.07, 0.028);
      this.tone(1320, 0.07, 0.09, 0.024);
    },
    auth() {
      this.tone(620, 0, 0.09, 0.03);
      this.tone(930, 0.12, 0.12, 0.026);
    },
    charge() {
      this.tone(520, 0, 0.12, 0.022);
      this.tone(660, 0.14, 0.12, 0.022);
    },
    pay() {
      [523, 659, 784, 1046].forEach((f, i) => this.tone(f, i * 0.09, 0.13, 0.028));
    },
  };

  /* ---------- estado ---------- */
  const params = new URLSearchParams(window.location.search);
  const isQa = params.has('qa');
  const actHint = AM.isMobile ? 'toque no botão de ação' : 'pressione E';

  const state = {
    phase: 'arrive',
    started: false,
    finished: false,
    entered: false,
    cart: [],
    total: 0,
    t0: 0,
    promptAction: null,
  };

  let modalOpen = false;

  /* controles de toque (apenas em dispositivos móveis) */
  const touch = AM.isMobile ? AM.createTouchUI({
    player,
    ui,
    state,
    camera,
    renderer,
    scene,
    sun,
    pointLights,
    openInfo,
    toggleFullscreen,
  }) : null;
  AM.touch = touch;

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const dist2XZ = (a, b) => {
    const dx = a.x - b.x;
    const dz = a.z - b.z;
    return dx * dx + dz * dz;
  };
  const money = (value) => Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const cartUnits = () => state.cart.reduce((sum, line) => sum + line.qty, 0);

  /* ---------- ponteiro / pausa ---------- */
  const canvas = renderer.domElement;

  function lockPointer() {
    if (document.pointerLockElement !== canvas) {
      const request = canvas.requestPointerLock && canvas.requestPointerLock();
      if (request && request.catch) request.catch(() => {});
    }
  }

  document.addEventListener('pointerlockchange', () => {
    if (AM.isMobile) return;
    player.locked = document.pointerLockElement === canvas;
    ui.setPlaying(player.locked);
    if (!player.locked) {
      player.vx = 0;
      player.vz = 0;
      if (state.started && !state.finished && !modalOpen) {
        ui.showPause(true);
        ui.showPrompt(null);
      }
    } else {
      ui.showPause(false);
    }
  });

  /* ---------- fluxo ---------- */
  async function identify() {
    if (state.phase !== 'arrive') return;
    state.phase = 'auth';
    state.promptAction = null;
    ui.showPrompt(null);
    ui.setObjective(1, 3, 'Identificando…', 'Lendo seu acesso pelo app AutoMarket.');
    audio.auth();
    world.screens.entry.draw('scan');
    await sleep(1200);
    world.openDoors(true);
    world.screens.entry.draw('ok');
    audio.tone(1175, 0, 0.16, 0.03);
    state.phase = 'shop';
    ui.setObjective(2, 3, 'Pegue pelo menos 3 produtos', 'Mire em um produto na gôndola e ' + actHint + ' para colocar na sacola. Repita o mesmo item para aumentar a quantidade.');
    ui.toast('Entrada liberada. Boa compra!', 3000);
  }

  function addProduct(item) {
    if (state.phase !== 'shop') return;
    let line = state.cart.find((l) => l.id === item.id);
    if (!line) {
      line = { id: item.id, name: item.name, price: item.price, qty: 0 };
      state.cart.push(line);
    }
    line.qty += 1;
    state.total += item.price;
    world.screens.exit.draw('idle', { items: state.cart, total: state.total });
    audio.pick();
    ui.cart(state.cart, state.total, true, true);

    const units = cartUnits();
    ui.checkout('bag', units >= 3
      ? 'Sacola pronta. Confirme a saída no portal ao lado das catracas.'
      : 'Monte sua sacola — ' + units + ' de 3 itens.');
    ui.toast(item.name + ' · ' + line.qty + ' na sacola', 1600);
    if (units >= 3) {
      ui.setObjective(3, 3, 'Vá até o portal de saída', 'Sacola com ' + units + ' itens. ' + actHint + ' no portal ao lado das catracas para confirmar a saída.');
      if (units === 3) ui.toast('Sacola pronta: 3 itens.', 2600);
    }
  }

  function removeProduct(id) {
    if (state.phase !== 'shop') return;
    const idx = state.cart.findIndex((l) => l.id === id);
    if (idx < 0) return;
    const line = state.cart[idx];
    line.qty -= 1;
    state.total = Math.max(0, state.total - line.price);
    if (line.qty <= 0) state.cart.splice(idx, 1);
    world.screens.exit.draw('idle', { items: state.cart, total: state.total });
    audio.tone(430, 0, 0.08, 0.02);
    ui.cart(state.cart, state.total, true, false);

    const units = cartUnits();
    ui.checkout('bag', units >= 3
      ? 'Sacola pronta. Confirme a saída no portal ao lado das catracas.'
      : 'Monte sua sacola — ' + units + ' de 3 itens.');
    ui.toast(line.name + ' removido · ' + units + (units === 1 ? ' item' : ' itens') + ' na sacola', 1800);
    if (units < 3) {
      ui.setObjective(2, 3, 'Pegue pelo menos 3 produtos', 'Mire em um produto na gôndola e ' + actHint + ' para colocar na sacola. Repita o mesmo item para aumentar a quantidade.');
    }
  }

  ui.onRemove = removeProduct;

  async function pay() {
    if (state.phase !== 'shop') return;
    const units = cartUnits();
    if (units < 3) {
      const missing = 3 - units;
      ui.toast('Pegue mais ' + missing + (missing > 1 ? ' produtos' : ' produto') + ' antes de sair.', 2600);
      return;
    }
    state.phase = 'paying';
    state.promptAction = null;
    ui.showPrompt(null);
    audio.charge();
    world.screens.exit.draw('reading', { items: state.cart, total: state.total });
    ui.checkout('read', 'Lendo a sacola com os sensores…');
    ui.setObjective(3, 3, 'Pagamento automático', 'Os sensores estão lendo a sua sacola. Nenhum caixa envolvido.');
    await sleep(1500);
    world.screens.exit.draw('paying', { items: state.cart, total: state.total });
    audio.charge();
    ui.checkout('approve', 'Total de ' + money(state.total) + ' em processamento no app…');
    await sleep(1600);
    world.screens.exit.draw('ok', { items: state.cart, total: state.total });
    world.openGates(true);
    audio.pay();
    state.phase = 'paid';
    ui.checkout('exit', 'Pagamento aprovado · catraca liberada.');
    ui.setObjective(3, 3, 'Saída liberada', 'Atravesse a catraca. Sua compra foi cobrada automaticamente no app.');
    ui.toast('Pagamento aprovado · catraca liberada', 3200);
  }

  function finish() {
    if (state.finished) return;
    state.phase = 'done';
    state.finished = true;
    state.promptAction = null;
    world.setProductHighlight(null);
    ui.showPrompt(null);
    if (AM.isMobile) {
      if (touch) touch.stop();
    } else if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    const seconds = Math.max(1, Math.round((performance.now() - state.t0) / 1000));
    ui.showReceipt({ items: state.cart.slice(), total: state.total, seconds });
  }

  let aimPick = null;

  function updatePrompt() {
    state.promptAction = null;
    const canAim = state.started && !state.finished && state.phase === 'shop' && player.locked;
    aimPick = canAim ? world.pickProduct(camera, 3.2) : null;
    world.setProductHighlight(canAim ? aimPick : null);

    let text = null;

    if (state.started && !state.finished && player.locked) {
      if (state.phase === 'arrive' && dist2XZ(player.pos, world.readerPos) < 3.0 * 3.0) {
        text = 'Identificar-se no leitor';
        state.promptAction = identify;
      } else if (state.phase === 'shop') {
        if (aimPick) {
          const line = state.cart.find((l) => l.id === aimPick.item.id);
          const inBag = line ? line.qty : 0;
          text = 'Adicionar ' + aimPick.item.name + ' · ' + money(aimPick.item.price) +
            (inBag ? ' · ' + inBag + ' na sacola' : '');
          const item = aimPick.item;
          state.promptAction = () => addProduct(item);
        } else if (dist2XZ(player.pos, world.portalPos) < 2.8 * 2.8) {
          const units = cartUnits();
          if (units >= 3) {
            text = 'Confirmar saída e pagar · ' + units + ' itens';
            state.promptAction = pay;
          } else {
            const missing = 3 - units;
            text = 'Faltam ' + missing + (missing > 1 ? ' produtos' : ' produto') + ' na sacola';
            state.promptAction = () => ui.toast('Pegue mais ' + missing + (missing > 1 ? ' produtos' : ' produto') + ' antes de sair.', 2600);
          }
        }
      }
    }

    ui.showPrompt(text);
  }

  /* ---------- info / fullscreen ---------- */
  function openInfo() {
    if (state.finished) return;
    modalOpen = true;
    if (document.pointerLockElement) document.exitPointerLock();
    ui.showPause(false);
    ui.showInfo(true);
    if (AM.isMobile && touch) touch.block();
  }

  function closeInfo() {
    if (!modalOpen) return;
    modalOpen = false;
    ui.showInfo(false);
    if (state.started && !state.finished) {
      if (AM.isMobile) {
        if (touch) touch.resume();
      } else {
        lockPointer();
      }
    }
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  }

  /* ---------- eventos ---------- */
  function startExperience() {
    audio.init();
    ui.hideIntro();
    ui.showHud();
    state.started = true;
    state.t0 = performance.now();
    ui.setObjective(1, 3, 'Identifique-se na entrada', 'Aproxime-se do leitor ao lado da porta e ' + actHint + ' para abrir com o app.');
    ui.checkout('bag', 'Monte sua sacola para liberar o checkout.');
    ui.toast('Bem-vindo ao AutoMarket. O leitor está logo à sua frente.', 4200);
    if (AM.isMobile) {
      if (touch) touch.begin();
    } else if (!isQa) {
      lockPointer();
    }
  }

  $('btn-start').addEventListener('click', startExperience);
  $('btn-info-intro').addEventListener('click', openInfo);

  $('btn-resume').addEventListener('click', () => {
    ui.showPause(false);
    if (AM.isMobile) {
      if (touch) touch.resume();
    } else {
      lockPointer();
    }
  });

  $('btn-restart').addEventListener('click', () => window.location.reload());
  $('btn-replay').addEventListener('click', () => window.location.reload());
  $('btn-info').addEventListener('click', openInfo);
  $('btn-info-close').addEventListener('click', closeInfo);
  $('btn-full').addEventListener('click', toggleFullscreen);

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'KeyH') {
      if (modalOpen) closeInfo();
      else openInfo();
    } else if (e.code === 'KeyF') {
      toggleFullscreen();
    } else if (e.code === 'KeyE') {
      if (player.locked && state.promptAction) state.promptAction();
    } else if (e.code === 'Escape') {
      if (modalOpen) closeInfo();
    }
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    if (AM.isMobile && touch) {
      touch.resize();
    } else {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (AM.isMobile) return;
    if (document.hidden && player.locked) document.exitPointerLock();
  });

  /* ---------- modo de captura (?view=) ---------- */
  const view = params.get('view');
  let topView = false;

  if (view) {
    ui.hideIntro();
    ui.hideHud();
    ui.setPlaying(false);
    if (view === 'top') {
      topView = true;
      world.setCeilingVisible(false);
      camera.position.set(0, 19, -1.5);
      camera.rotation.set(-1.32, 0, 0);
    } else {
      const presets = {
        entry: [-9.3, 15.4, 0, 0.07],
        door: [-9.3, 6.8, Math.PI, 0.03],
        aisle: [-4.5, 1.6, 0, -0.03],
        shelf: [-4.5, -1.2, -0.55, -0.1],
        exit: [8.6, 4.4, Math.PI, 0.0],
        paid: [8.6, 4.4, Math.PI, 0.0],
        back: [0, -5.6, 0.04, -0.03],
        produce: [0.6, -9.6, 0.12, -0.12],
        dairy: [-7.5, -8.2, 0, 0.02],
        bakery: [6.2, -7.6, 0, -0.02],
        'street-west': [2.0, 12.7, Math.PI / 2, 0.02],
        'street-east': [2.0, 12.7, -Math.PI / 2, 0.02],
        'far-shops': [-9.3, 12.7, Math.PI, 0.02],
        'look-back': [-13.5, 19.0, -0.40, 0.05],
        'plaza-west': [-31.0, 14.0, Math.PI / 2, 0.02],
        'plaza-east': [31.0, 14.0, -Math.PI / 2, 0.02],
        parking: [27.0, 13.2, 0.73, -0.05],
      };
      const preset = presets[view] || presets.entry;
      player.setView(preset[0], preset[1], preset[2], preset[3]);

      if (view === 'paid') {
        world.openDoors(true);
        world.openGates(true);
        world.screens.exit.draw('ok', {
          items: [
            { name: 'Arroz branco 5 kg', price: 24.9 },
            { name: 'Café torrado 500 g', price: 18.5 },
            { name: 'Leite integral 1 L', price: 5.49 },
          ],
          total: 48.89,
        });
      }
    }
  }

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);

    world.tick(dt);

    if (topView) {
      camera.position.set(0, 19, -1.5);
      camera.rotation.set(-1.32, 0, 0);
    } else {
      player.update(dt, world.colliders);
    }

    if (state.started && !state.finished) {
      if (!state.entered && state.phase !== 'arrive' && state.phase !== 'auth' && player.pos.z < 8.45) {
        state.entered = true;
        world.openDoors(false);
      }
      updatePrompt();
      if (state.phase === 'paid' && player.pos.z > 9.45) finish();
    }

    renderer.render(scene, camera);
  }

  frame();

  if (isQa || params.has('touch')) {
    window.__qa = {
      state, world, player, ui, camera, renderer, scene,
      start: startExperience,
      identify, pay, addProduct, cartUnits, money,
      pick: () => aimPick,
      touch,
      isMobile: AM.isMobile,
    };
  }
})();
