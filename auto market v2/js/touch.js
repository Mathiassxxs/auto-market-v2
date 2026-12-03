(function () {
  const AM = (window.AM = window.AM || {});
  const params = new URLSearchParams(window.location.search);

  const coarse = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : false;
  const hasTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0;

  /* ?touch=1 força o modo mobile (usado nos testes de emulação) */
  AM.isMobile = params.has('touch') || (coarse && hasTouch);

  if (!AM.isMobile) return;

  const QKEY = 'am-quality';
  const SKEY = 'am-looksens';

  function lsGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function lsSet(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* modo privado */ }
  }
  function lsDel(key) {
    try { localStorage.removeItem(key); } catch (e) { /* modo privado */ }
  }

  const PRESETS = {
    low: { pixelCap: 1.0, scale: 0.72, shadows: false, shadowSize: 512, fill: false },
    medium: { pixelCap: 1.5, scale: 1.0, shadows: true, shadowSize: 1024, fill: true },
    high: { pixelCap: 2.0, scale: 1.0, shadows: true, shadowSize: 2048, fill: true },
  };

  AM.createTouchUI = function (app) {
    const doc = document;
    const body = doc.body;
    const $ = (id) => doc.getElementById(id);
    const player = app.player;
    const ui = app.ui;
    const state = app.state;
    const camera = app.camera;
    const renderer = app.renderer;

    body.classList.add('mobile');

    const el = {
      pause: $('m-pause'),
      bag: $('m-bag'),
      bagCount: $('m-bag-count'),
      bagTotal: $('m-bag-total'),
      stick: $('stick'),
      thumb: $('stick-thumb'),
      look: $('lookzone'),
      actWrap: $('m-act-wrap'),
      act: $('m-act'),
      actLabel: $('m-act-label'),
      actSub: $('m-act-sub'),
      hint: $('m-hint'),
      cart: $('cart'),
      cartClose: $('m-cart-close'),
      scrim: $('bag-scrim'),
      rotate: $('rotate-hint'),
      rotateOk: $('rotate-ok'),
      quality: $('m-quality'),
      fps: $('m-fps'),
      sens: $('m-sens'),
      infoMobile: $('btn-info-mobile'),
      fullMobile: $('btn-full-mobile'),
      prompt: $('prompt'),
      promptText: $('prompt-text'),
    };

    /* ---------------- sacola ---------------- */
    let bagOpen = false;

    function openBag() {
      if (!player.locked || bagOpen) return;
      bagOpen = true;
      body.classList.add('bag-open');
      el.cart.classList.remove('hidden');
      el.cart.classList.add('open');
      resetStick();
      player.move.x = 0;
      player.move.y = 0;
      player.vx = 0;
      player.vz = 0;
    }

    function closeBag() {
      bagOpen = false;
      body.classList.remove('bag-open');
      el.cart.classList.remove('open');
      el.cart.classList.add('hidden');
    }

    el.bag.addEventListener('click', (e) => {
      e.preventDefault();
      if (bagOpen) closeBag();
      else openBag();
    });
    if (el.cartClose) el.cartClose.addEventListener('click', () => closeBag());
    el.scrim.addEventListener('click', () => closeBag());

    /* ---------------- selo de feedback ---------------- */
    let hintTimer = null;
    function showHint() {
      if (!el.hint) return;
      el.hint.classList.add('show');
      if (hintTimer) clearTimeout(hintTimer);
      hintTimer = setTimeout(() => el.hint.classList.remove('show'), 6500);
    }

    /* ---------------- pausa ---------------- */
    function pauseGame() {
      if (!player.locked) {
        ui.showPause(true);
        return;
      }
      player.locked = false;
      player.move.x = 0;
      player.move.y = 0;
      player.vx = 0;
      player.vz = 0;
      resetStick();
      ui.setPlaying(false);
      ui.showPrompt(null);
      ui.showPause(true);
      if (bagOpen) closeBag();
    }

    function block() {
      player.locked = false;
      player.move.x = 0;
      player.move.y = 0;
      player.vx = 0;
      player.vz = 0;
      resetStick();
      ui.setPlaying(false);
      if (bagOpen) closeBag();
    }

    function begin() {
      player.locked = true;
      player.move.x = 0;
      player.move.y = 0;
      player.vx = 0;
      player.vz = 0;
      ui.setPlaying(true);
      ui.showPause(false);
      showHint();
      updateRotate();
      if (!params.has('nofs')) requestFullscreen();
    }

    function resume() {
      if (state.finished) return;
      ui.showInfo(false);
      ui.showPause(false);
      player.locked = true;
      ui.setPlaying(true);
      updateRotate();
    }

    function stop() {
      block();
      if (el.hint) el.hint.classList.remove('show');
      if (el.rotate) el.rotate.classList.add('hidden');
    }

    function requestFullscreen() {
      const root = doc.documentElement;
      const req = root.requestFullscreen || root.webkitRequestFullscreen;
      if (!req) return;
      try {
        const out = req.call(root);
        if (out && out.then) {
          out.then(() => {
            if (screen.orientation && screen.orientation.lock) {
              const lock = screen.orientation.lock('landscape');
              if (lock && lock.catch) lock.catch(() => {});
            }
          }).catch(() => {});
        }
      } catch (e) { /* indisponível no navegador */ }
    }

    el.pause.addEventListener('click', (e) => {
      e.preventDefault();
      pauseGame();
    });

    /* ---------------- joystick ---------------- */
    const stickState = { id: null, cx: 0, cy: 0, max: 52 };

    function resetStick() {
      stickState.id = null;
      el.stick.classList.remove('active');
      if (el.thumb) el.thumb.style.transform = 'translate(0px, 0px)';
    }

    function applyStick(x, y) {
      let dx = x - stickState.cx;
      let dy = y - stickState.cy;
      const len = Math.hypot(dx, dy) || 1;
      const clamped = Math.min(len, stickState.max);
      const nx = dx / len;
      const ny = dy / len;
      const mag = clamped / stickState.max;
      const dead = 0.08;
      const eff = mag <= dead ? 0 : (mag - dead) / (1 - dead);
      player.move.x = nx * eff;
      player.move.y = -ny * eff;
      if (el.thumb) {
        el.thumb.style.transform = 'translate(' + (nx * clamped).toFixed(1) + 'px,' + (ny * clamped).toFixed(1) + 'px)';
      }
    }

    el.stick.addEventListener('pointerdown', (e) => {
      if (!player.locked || bagOpen) return;
      if (stickState.id !== null) return;
      const r = el.stick.getBoundingClientRect();
      stickState.id = e.pointerId;
      stickState.cx = r.left + r.width / 2;
      stickState.cy = r.top + r.height / 2;
      stickState.max = r.width * 0.35;
      el.stick.classList.add('active');
      try { el.stick.setPointerCapture(e.pointerId); } catch (err) {}
      applyStick(e.clientX, e.clientY);
      e.preventDefault();
    });

    el.stick.addEventListener('pointermove', (e) => {
      if (stickState.id !== e.pointerId) return;
      applyStick(e.clientX, e.clientY);
      e.preventDefault();
    });

    function endStick(e) {
      if (stickState.id !== e.pointerId) return;
      resetStick();
      player.move.x = 0;
      player.move.y = 0;
    }
    el.stick.addEventListener('pointerup', endStick);
    el.stick.addEventListener('pointercancel', endStick);
    el.stick.addEventListener('lostpointercapture', endStick);

    /* ---------------- olhar ---------------- */
    const lookState = { id: null, x: 0, y: 0 };

    el.look.addEventListener('pointerdown', (e) => {
      if (!player.locked || bagOpen) return;
      if (lookState.id !== null) return;
      lookState.id = e.pointerId;
      lookState.x = e.clientX;
      lookState.y = e.clientY;
      el.look.classList.add('active');
      try { el.look.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
    });

    el.look.addEventListener('pointermove', (e) => {
      if (lookState.id !== e.pointerId) return;
      const dx = e.clientX - lookState.x;
      const dy = e.clientY - lookState.y;
      lookState.x = e.clientX;
      lookState.y = e.clientY;
      player.turn(dx, dy);
      e.preventDefault();
    });

    function endLook(e) {
      if (lookState.id !== e.pointerId) return;
      lookState.id = null;
      el.look.classList.remove('active');
    }
    el.look.addEventListener('pointerup', endLook);
    el.look.addEventListener('pointercancel', endLook);
    el.look.addEventListener('lostpointercapture', endLook);

    /* ---------------- botão de ação ---------------- */
    function promptText() {
      if (!el.prompt || el.prompt.classList.contains('hidden')) return '';
      return (el.promptText.textContent || '').trim();
    }

    function actionLabel(text) {
      if (/^Identificar/.test(text)) return 'Identificar';
      if (/^Adicionar/.test(text)) return 'Pegar';
      if (/^Confirmar saída/.test(text)) return 'Pagar';
      if (/^Faltam/.test(text)) return 'Saída';
      return 'Ação';
    }

    function syncAction() {
      const text = promptText();
      const show = !!text && player.locked && !bagOpen;
      el.actWrap.classList.toggle('show', show);
      if (!show) return;
      el.actLabel.textContent = actionLabel(text);
      el.actSub.textContent = text;
    }

    el.act.addEventListener('click', (e) => {
      e.preventDefault();
      if (!player.locked || bagOpen) return;
      const action = state.promptAction;
      if (typeof action === 'function') {
        action();
        syncAction();
      }
    });

    setInterval(syncAction, 120);

    /* ---------------- orientação ---------------- */
    const portraitMq = window.matchMedia ? window.matchMedia('(orientation: portrait)') : null;
    let rotateDismissed = false;
    let rotateTimer = null;

    function updateRotate() {
      if (!el.rotate) return;
      const show = !!portraitMq && portraitMq.matches && player.locked && !rotateDismissed;
      el.rotate.classList.toggle('hidden', !show);
      if (rotateTimer) clearTimeout(rotateTimer);
      if (show) {
        rotateTimer = setTimeout(() => {
          el.rotate.classList.add('hidden');
        }, 9000);
      }
    }

    if (el.rotateOk) {
      el.rotateOk.addEventListener('click', (e) => {
        e.preventDefault();
        rotateDismissed = true;
        updateRotate();
      });
    }
    if (portraitMq) {
      if (portraitMq.addEventListener) portraitMq.addEventListener('change', updateRotate);
      else if (portraitMq.addListener) portraitMq.addListener(updateRotate);
    }

    /* ---------------- qualidade gráfica ---------------- */
    let preset = params.get('quality') || 'auto';
    if (!PRESETS[preset] && preset !== 'auto') preset = 'auto';
    if (!params.has('quality')) {
      const saved = lsGet(QKEY);
      if (saved === 'auto' || PRESETS[saved]) preset = saved;
    }
    let level = preset === 'auto' ? 'medium' : preset;
    let resScale = 1;
    let lastFps = 0;

    function applyResolution() {
      const p = PRESETS[level] || PRESETS.medium;
      const dpr = window.devicePixelRatio || 1;
      const ratio = Math.max(0.5, Math.min(dpr, p.pixelCap) * p.scale * resScale);
      renderer.setPixelRatio(ratio);
      renderer.setSize(window.innerWidth, window.innerHeight);
    }

    function applyPreset() {
      const p = PRESETS[level] || PRESETS.medium;
      renderer.shadowMap.enabled = p.shadows;
      if (app.sun) {
        app.sun.castShadow = p.shadows;
        if (app.sun.shadow.mapSize.x !== p.shadowSize) {
          if (app.sun.shadow.map) {
            app.sun.shadow.map.dispose();
            app.sun.shadow.map = null;
          }
          app.sun.shadow.mapSize.set(p.shadowSize, p.shadowSize);
        }
      }
      if (app.pointLights) {
        app.pointLights.forEach((light, i) => {
          light.visible = p.fill ? true : i < 3;
        });
      }
      applyResolution();
      syncQualityButtons();
    }

    function syncQualityButtons() {
      if (!el.quality) return;
      const active = preset === 'auto' ? 'auto' : preset;
      Array.prototype.forEach.call(el.quality.querySelectorAll('button'), (btn) => {
        btn.classList.toggle('on', btn.getAttribute('data-q') === active);
      });
    }

    function setQuality(q) {
      if (q !== 'auto' && !PRESETS[q]) return;
      preset = q;
      level = q === 'auto' ? 'medium' : q;
      resScale = 1;
      if (q === 'auto') {
        lsDel(QKEY);
      } else {
        lsSet(QKEY, q);
      }
      applyPreset();
    }

    if (el.quality) {
      Array.prototype.forEach.call(el.quality.querySelectorAll('button'), (btn) => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          setQuality(btn.getAttribute('data-q'));
        });
      });
    }

    /* ---------------- sensibilidade ---------------- */
    function applySens(value) {
      const mult = Math.max(0.5, Math.min(1.8, value / 100));
      player.lookSensitivity = 0.0042 * mult;
    }

    let sensValue = 100;
    const savedSens = parseInt(lsGet(SKEY), 10);
    if (!isNaN(savedSens)) sensValue = Math.max(50, Math.min(180, savedSens));
    if (el.sens) el.sens.value = String(sensValue);
    applySens(sensValue);

    if (el.sens) {
      el.sens.addEventListener('input', () => {
        sensValue = parseInt(el.sens.value, 10) || 100;
        applySens(sensValue);
        lsSet(SKEY, String(sensValue));
      });
    }

    /* ---------------- laço de FPS / qualidade automática ---------------- */
    let frames = 0;
    let lastSample = performance.now();
    let lowStreak = 0;
    let upStreak = 0;

    function fpsLoop() {
      frames++;
      requestAnimationFrame(fpsLoop);
    }
    requestAnimationFrame(fpsLoop);

    setInterval(() => {
      const now = performance.now();
      const span = now - lastSample;
      if (span < 400 || span > 4000) {
        lastSample = now;
        frames = 0;
        return;
      }
      const fps = (frames * 1000) / span;
      frames = 0;
      lastSample = now;
      if (!player.locked) {
        lowStreak = 0;
        upStreak = 0;
        return;
      }
      lastFps = Math.round(fps);
      if (el.fps) el.fps.textContent = lastFps + ' fps';
      if (preset !== 'auto') return;
      if (fps < 38) {
        lowStreak++;
        upStreak = 0;
      } else if (fps > 55) {
        upStreak++;
        lowStreak = 0;
      } else {
        lowStreak = 0;
        upStreak = 0;
      }
      if (lowStreak >= 2) {
        lowStreak = 0;
        if (resScale > 0.68) {
          resScale = Math.max(0.66, resScale - 0.12);
          applyResolution();
        } else if (level === 'medium') {
          level = 'low';
          resScale = 1;
          applyPreset();
        } else if (resScale > 0.55) {
          resScale = Math.max(0.55, resScale - 0.1);
          applyResolution();
        }
      } else if (upStreak >= 8) {
        upStreak = 0;
        if (resScale < 1) {
          resScale = Math.min(1, resScale + 0.08);
          applyResolution();
        } else if (level === 'low') {
          level = 'medium';
          applyPreset();
        }
      }
    }, 1000);

    /* ---------------- redimensionamento ---------------- */
    let resizeTimer = null;
    function resize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      applyResolution();
      updateRotate();
    }
    function scheduleResize() {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 180);
    }

    window.addEventListener('resize', scheduleResize);
    window.addEventListener('orientationchange', scheduleResize);

    /* ---------------- menus ---------------- */
    if (el.infoMobile) {
      el.infoMobile.addEventListener('click', (e) => {
        e.preventDefault();
        if (app.openInfo) app.openInfo();
      });
    }
    if (el.fullMobile) {
      el.fullMobile.addEventListener('click', (e) => {
        e.preventDefault();
        if (app.toggleFullscreen) app.toggleFullscreen();
      });
    }

    /* ---------------- gestos indesejados ---------------- */
    doc.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
    doc.addEventListener('dblclick', (e) => {
      if (e.target && e.target.closest && e.target.closest('#scene')) e.preventDefault();
    });
    doc.addEventListener('contextmenu', (e) => {
      if (e.target && e.target.closest && e.target.closest('#scene')) e.preventDefault();
    });

    doc.addEventListener('visibilitychange', () => {
      if (doc.hidden && player.locked) pauseGame();
    });

    /* ---------------- inicialização ---------------- */
    applyPreset();
    syncQualityButtons();
    updateRotate();

    return {
      begin,
      pauseGame,
      block,
      resume,
      stop,
      resize,
      openBag,
      closeBag,
      setQuality,
      getQuality() {
        return {
          preset,
          level,
          resScale,
          fps: lastFps,
          pixelRatio: renderer.getPixelRatio(),
          shadows: renderer.shadowMap.enabled,
          sensitivity: player.lookSensitivity,
        };
      },
    };
  };
})();
