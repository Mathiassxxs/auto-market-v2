(function () {
  const AM = (window.AM = window.AM || {});
  const FONT = '"Segoe UI", Arial, sans-serif';

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function texture(c, srgb) {
    const t = new THREE.CanvasTexture(c);
    if (srgb !== false) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let ly = y;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, ly);
        line = word;
        ly += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, ly);
    return ly;
  }

  const tex = (AM.tex = {});

  tex.floor = function () {
    const c = canvas(512, 512);
    const g = c.getContext('2d');
    g.fillStyle = '#c6c2b8';
    g.fillRect(0, 0, 512, 512);

    /* porcelanato: leve variação por placa */
    for (let ty = 0; ty < 2; ty++) {
      for (let tx = 0; tx < 2; tx++) {
        const tone = ((tx + ty * 3) % 3) * 0.014;
        g.fillStyle = 'rgba(' + (198 + tone * 900 | 0) + ',' + (194 + tone * 800 | 0) + ',' + (184 + tone * 700 | 0) + ',0.5)';
        g.fillRect(tx * 256 + 2, ty * 256 + 2, 252, 252);
      }
    }

    /* agregado fino */
    for (let i = 0; i < 22000; i++) {
      const a = 0.02 + Math.random() * 0.075;
      g.fillStyle = Math.random() > 0.6 ? 'rgba(255,255,255,' + a.toFixed(3) + ')' : 'rgba(88,84,76,' + a.toFixed(3) + ')';
      g.fillRect(Math.random() * 512, Math.random() * 512, 1.4, 1.4);
    }

    /* veios discretos */
    for (let i = 0; i < 9; i++) {
      g.strokeStyle = 'rgba(120,116,108,' + (0.05 + Math.random() * 0.05).toFixed(3) + ')';
      g.lineWidth = 1 + Math.random();
      g.beginPath();
      const y0 = Math.random() * 512;
      g.moveTo(0, y0);
      g.bezierCurveTo(150, y0 + (Math.random() - 0.5) * 46, 360, y0 + (Math.random() - 0.5) * 46, 512, y0 + (Math.random() - 0.5) * 26);
      g.stroke();
    }

    /* juntas */
    g.strokeStyle = 'rgba(96,92,84,0.55)';
    g.lineWidth = 3;
    for (let i = 0; i <= 512; i += 256) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 512);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(512, i);
      g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,0.16)';
    g.lineWidth = 1;
    for (let i = 2; i <= 512; i += 256) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 512);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(512, i);
      g.stroke();
    }

    const t = texture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(7, 7);
    t.anisotropy = 8;
    return t;
  };

  tex.asphalt = function () {
    const c = canvas(512, 512);
    const g = c.getContext('2d');
    g.fillStyle = '#3c3b38';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const blot = g.createRadialGradient(x, y, 0, x, y, 24 + Math.random() * 60);
      blot.addColorStop(0, 'rgba(24,24,23,0.10)');
      blot.addColorStop(1, 'rgba(24,24,23,0)');
      g.fillStyle = blot;
      g.fillRect(x - 90, y - 90, 180, 180);
    }
    for (let i = 0; i < 9000; i++) {
      const a = Math.random() * 0.14;
      g.fillStyle = Math.random() > 0.4 ? 'rgba(255,246,228,' + a.toFixed(3) + ')' : 'rgba(18,18,18,' + a.toFixed(3) + ')';
      g.fillRect(Math.random() * 512, Math.random() * 512, 1.4, 1.4);
    }
    for (let i = 0; i < 5; i++) {
      g.strokeStyle = 'rgba(20,20,19,0.18)';
      g.lineWidth = 2 + Math.random() * 4;
      g.beginPath();
      const y = Math.random() * 512;
      g.moveTo(0, y);
      g.bezierCurveTo(160, y + (Math.random() - 0.5) * 30, 350, y + (Math.random() - 0.5) * 30, 512, y);
      g.stroke();
    }
    const t = texture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 2);
    t.anisotropy = 8;
    return t;
  };

  tex.ceiling = function () {
    const c = canvas(256, 256);
    const g = c.getContext('2d');
    g.fillStyle = '#d3d8d5';
    g.fillRect(0, 0, 256, 256);

    /* placas minerais com leve granulação */
    for (let ty = 0; ty < 2; ty++) {
      for (let tx = 0; tx < 2; tx++) {
        const t = 0.012 + ((tx * 7 + ty * 5) % 4) * 0.009;
        g.fillStyle = 'rgba(255,255,255,' + t.toFixed(3) + ')';
        g.fillRect(tx * 128 + 3, ty * 128 + 3, 122, 122);
      }
    }
    for (let i = 0; i < 2600; i++) {
      const a = 0.02 + Math.random() * 0.05;
      g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,' + a.toFixed(3) + ')' : 'rgba(94,100,98,' + a.toFixed(3) + ')';
      g.fillRect(Math.random() * 256, Math.random() * 256, 1, 1);
    }

    /* perfil T aparente */
    g.strokeStyle = 'rgba(66,74,78,0.9)';
    g.lineWidth = 5;
    for (let i = 0; i <= 256; i += 128) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 256);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(256, i);
      g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,0.25)';
    g.lineWidth = 1;
    for (let i = 2; i <= 256; i += 128) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 256);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(256, i);
      g.stroke();
    }

    const t = texture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(9, 9);
    t.anisotropy = 4;
    return t;
  };

  tex.backdrop = function () {
    return cachedTex('backdrop-dusk', function () {
      const c = canvas(1024, 512);
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 0, 400);
      grad.addColorStop(0, '#3d5a77');
      grad.addColorStop(0.45, '#8298a9');
      grad.addColorStop(0.78, '#d9b58c');
      grad.addColorStop(1, '#e8c9a1');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 512);

      /* sol baixo no horizonte */
      const sun = g.createRadialGradient(716, 352, 8, 716, 352, 170);
      sun.addColorStop(0, 'rgba(255,226,176,0.85)');
      sun.addColorStop(0.4, 'rgba(255,205,150,0.28)');
      sun.addColorStop(1, 'rgba(255,200,140,0)');
      g.fillStyle = sun;
      g.fillRect(0, 0, 1024, 512);

      /* nuvens suaves */
      for (let i = 0; i < 22; i++) {
        const x = Math.random() * 1024;
        const y = 60 + Math.random() * 230;
        const w = 90 + Math.random() * 180;
        const h = 10 + Math.random() * 22;
        const cloud = g.createRadialGradient(x, y, 0, x, y, w * 0.55);
        cloud.addColorStop(0, 'rgba(255,245,232,' + (0.1 + Math.random() * 0.16).toFixed(3) + ')');
        cloud.addColorStop(1, 'rgba(255,245,232,0)');
        g.fillStyle = cloud;
        g.beginPath();
        g.ellipse(x, y, w * 0.55, h, 0, 0, Math.PI * 2);
        g.fill();
      }

      /* silhueta de quadras ao fundo */
      g.fillStyle = 'rgba(58,66,72,0.55)';
      for (let i = 0; i < 26; i++) {
        const bw = 24 + Math.random() * 60;
        const bh = 20 + Math.random() * 60;
        g.fillRect(i * 40 + Math.random() * 16, 356 - bh, bw, bh);
      }

      /* prédios comerciais do outro lado da rua */
      const facades = ['#61564a', '#55606a', '#6a5f50', '#4d5751'];
      let x = -20;
      let k = 0;
      while (x < 1024) {
        const w = 120 + Math.floor(Math.random() * 100);
        const top = 300 + Math.random() * 40;
        g.fillStyle = facades[k % facades.length];
        g.fillRect(x, top, w, 432 - top);
        g.fillStyle = 'rgba(24,30,32,0.35)';
        g.fillRect(x, top, w, 8);
        /* janelas iluminadas */
        for (let wy = top + 18; wy < 418; wy += 26) {
          for (let wx = x + 12; wx < x + w - 16; wx += 22) {
            const lit = Math.random() > 0.42;
            g.fillStyle = lit ? 'rgba(255,214,150,0.8)' : 'rgba(32,42,46,0.55)';
            g.fillRect(wx, wy, 11, 13);
          }
        }
        /* toldo */
        if (k % 2 === 0) {
          g.fillStyle = Math.random() > 0.5 ? 'rgba(24,70,58,0.9)' : 'rgba(70,50,40,0.9)';
          g.fillRect(x + 8, 386, w - 16, 20);
        }
        x += w + 6;
        k++;
      }

      /* calçada e rua */
      const road = g.createLinearGradient(0, 430, 0, 512);
      road.addColorStop(0, '#5f5d58');
      road.addColorStop(1, '#3b3d3e');
      g.fillStyle = road;
      g.fillRect(0, 430, 1024, 82);
      g.fillStyle = 'rgba(255,255,255,0.09)';
      g.fillRect(0, 452, 1024, 2);
      g.fillRect(0, 486, 1024, 2);

      /* árvores discretas */
      [90, 480, 930].forEach((tx) => {
        g.fillStyle = 'rgba(38,52,40,0.95)';
        g.beginPath();
        g.arc(tx, 300, 34, 0, Math.PI * 2);
        g.arc(tx - 22, 318, 24, 0, Math.PI * 2);
        g.arc(tx + 24, 316, 26, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(62,44,30,0.9)';
        g.fillRect(tx - 3, 330, 6, 40);
      });

      /* poças de luz de postes */
      [250, 760].forEach((lx) => {
        const glow = g.createRadialGradient(lx, 430, 0, lx, 430, 70);
        glow.addColorStop(0, 'rgba(255,214,150,0.22)');
        glow.addColorStop(1, 'rgba(255,214,150,0)');
        g.fillStyle = glow;
        g.beginPath();
        g.ellipse(lx, 432, 70, 16, 0, 0, Math.PI * 2);
        g.fill();
      });

      return texture(c);
    });
  };

  tex.sky = function () {
    return cachedTex('sky-dusk', function () {
      const c = canvas(1024, 512);
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, '#26435f');
      grad.addColorStop(0.32, '#5f7d96');
      grad.addColorStop(0.47, '#a9b4b8');
      grad.addColorStop(0.52, '#e6c39a');
      grad.addColorStop(0.62, '#bda58a');
      grad.addColorStop(1, '#6d6153');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 512);

      const sun = g.createRadialGradient(700, 262, 12, 700, 262, 220);
      sun.addColorStop(0, 'rgba(255,234,196,0.9)');
      sun.addColorStop(0.35, 'rgba(255,206,150,0.3)');
      sun.addColorStop(1, 'rgba(255,200,140,0)');
      g.fillStyle = sun;
      g.fillRect(0, 0, 1024, 512);

      for (let i = 0; i < 30; i++) {
        const x = Math.random() * 1024;
        const y = 60 + Math.random() * 190;
        const w = 110 + Math.random() * 260;
        const h = 12 + Math.random() * 26;
        const alpha = (0.1 + Math.random() * 0.18).toFixed(3);
        /* cópias nas bordas para a textura equirretangular emendar sem costura */
        [-1024, 0, 1024].forEach((shift) => {
          const cloud = g.createRadialGradient(x + shift, y, 0, x + shift, y, w * 0.55);
          cloud.addColorStop(0, 'rgba(255,244,228,' + alpha + ')');
          cloud.addColorStop(1, 'rgba(255,244,228,0)');
          g.fillStyle = cloud;
          g.beginPath();
          g.ellipse(x + shift, y, w * 0.55, h, 0, 0, Math.PI * 2);
          g.fill();
        });
      }

      return texture(c);
    });
  };

  tex.pavers = function () {
    return cachedTex('pavers', function () {
      const c = canvas(512, 512);
      const g = c.getContext('2d');
      g.fillStyle = '#b6b0a3';
      g.fillRect(0, 0, 512, 512);
      const tones = ['#cfc9ba', '#c6c0b1', '#d4cec0', '#c9c2b3'];
      for (let ty = 0; ty < 3; ty++) {
        for (let tx = 0; tx < 3; tx++) {
          g.fillStyle = tones[(tx + ty * 2) % tones.length];
          g.fillRect(tx * 171 + 3, ty * 171 + 3, 165, 165);
          g.fillStyle = 'rgba(255,255,255,0.08)';
          g.fillRect(tx * 171 + 3, ty * 171 + 3, 165, 7);
        }
      }
      for (let i = 0; i < 4200; i++) {
        const a = 0.02 + Math.random() * 0.06;
        g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,' + a.toFixed(3) + ')' : 'rgba(80,74,64,' + a.toFixed(3) + ')';
        g.fillRect(Math.random() * 512, Math.random() * 512, 1.4, 1.4);
      }
      for (let i = 0; i < 14; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        const blot = g.createRadialGradient(x, y, 0, x, y, 30 + Math.random() * 40);
        blot.addColorStop(0, 'rgba(90,84,72,0.06)');
        blot.addColorStop(1, 'rgba(90,84,72,0)');
        g.fillStyle = blot;
        g.fillRect(x - 80, y - 80, 160, 160);
      }
      const t = texture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(11, 1);
      t.anisotropy = 8;
      return t;
    });
  };

  tex.cladding = function () {
    return cachedTex('cladding', function () {
      const c = canvas(768, 512);
      const g = c.getContext('2d');
      const tones = ['#cfc9bc', '#c5bfb1', '#d3cdc0', '#c8c2b4', '#cdc7b9', '#c1bbac'];
      const pw = 256;
      const ph = 256;
      for (let py = 0; py < 2; py++) {
        for (let px = 0; px < 3; px++) {
          const tone = tones[(px + py * 3) % tones.length];
          g.fillStyle = tone;
          g.fillRect(px * pw, py * ph, pw, ph);
          const grad = g.createLinearGradient(px * pw, 0, px * pw + pw, 0);
          grad.addColorStop(0, 'rgba(255,255,255,0.05)');
          grad.addColorStop(0.52, 'rgba(255,255,255,0)');
          grad.addColorStop(1, 'rgba(58,56,50,0.05)');
          g.fillStyle = grad;
          g.fillRect(px * pw, py * ph, pw, ph);
        }
      }
      for (let i = 0; i < 15000; i++) {
        const a = 0.02 + Math.random() * 0.05;
        g.fillStyle = Math.random() > 0.55 ? 'rgba(255,255,255,' + a.toFixed(3) + ')' : 'rgba(74,70,62,' + a.toFixed(3) + ')';
        g.fillRect(Math.random() * 768, Math.random() * 512, 1.3, 1.3);
      }
      for (let i = 0; i < 16; i++) {
        const x = Math.random() * 768;
        const y = Math.random() * 512;
        const blot = g.createRadialGradient(x, y, 0, x, y, 26 + Math.random() * 52);
        blot.addColorStop(0, 'rgba(82,76,66,0.05)');
        blot.addColorStop(1, 'rgba(82,76,66,0)');
        g.fillStyle = blot;
        g.fillRect(x - 90, y - 90, 180, 180);
      }
      for (let i = 0; i < 6; i++) {
        const x = Math.random() * 768;
        const grad = g.createLinearGradient(x, 0, x + 26, 0);
        grad.addColorStop(0, 'rgba(70,66,58,0)');
        grad.addColorStop(0.5, 'rgba(70,66,58,0.06)');
        grad.addColorStop(1, 'rgba(70,66,58,0)');
        g.fillStyle = grad;
        g.fillRect(x, 0, 26, 512);
      }
      g.fillStyle = 'rgba(58,54,47,0.72)';
      for (let px = 0; px <= 3; px++) g.fillRect(px * pw - 1, 0, 3, 512);
      for (let py = 0; py <= 2; py++) g.fillRect(0, py * ph - 1, 768, 3);
      g.fillStyle = 'rgba(255,255,255,0.16)';
      for (let px = 0; px <= 3; px++) g.fillRect(px * pw + 2, 0, 1, 512);
      for (let py = 0; py <= 2; py++) g.fillRect(0, py * ph + 2, 768, 1);
      const t = texture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      return t;
    });
  };

  tex.shopInterior = function () {
    return cachedTex('shopInterior', function () {
      const c = canvas(256, 256);
      const g = c.getContext('2d');
      const bg = g.createLinearGradient(0, 0, 0, 256);
      bg.addColorStop(0, '#c79a63');
      bg.addColorStop(0.35, '#a3764a');
      bg.addColorStop(0.78, '#553a25');
      bg.addColorStop(1, '#2b1b11');
      g.fillStyle = bg;
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 3; i++) {
        const lx = 42 + i * 86;
        const lg = g.createRadialGradient(lx, 18, 2, lx, 18, 48);
        lg.addColorStop(0, 'rgba(255,238,198,0.95)');
        lg.addColorStop(0.4, 'rgba(255,214,150,0.5)');
        lg.addColorStop(1, 'rgba(255,200,130,0)');
        g.fillStyle = lg;
        g.fillRect(lx - 50, 0, 100, 72);
      }
      g.fillStyle = 'rgba(255,232,190,0.14)';
      g.fillRect(0, 86, 256, 36);
      for (let row = 0; row < 3; row++) {
        const y = 96 + row * 27;
        g.fillStyle = 'rgba(42,28,18,0.7)';
        g.fillRect(8, y + 17, 240, 4);
        for (let i = 0; i < 12; i++) {
          const tints = ['rgba(222,182,122,0.5)', 'rgba(122,152,120,0.42)', 'rgba(192,122,92,0.46)', 'rgba(232,212,182,0.46)'];
          g.fillStyle = tints[(i + row) % 4];
          g.fillRect(15 + i * 19, y + 3, 12, 13);
        }
      }
      g.fillStyle = 'rgba(36,24,16,0.5)';
      g.fillRect(198, 84, 12, 118);
      g.fillRect(24, 84, 8, 118);
      const fl = g.createLinearGradient(0, 198, 0, 256);
      fl.addColorStop(0, 'rgba(255,220,170,0.12)');
      fl.addColorStop(1, 'rgba(20,12,8,0.55)');
      g.fillStyle = fl;
      g.fillRect(0, 198, 256, 58);
      for (let i = 0; i < 1200; i++) {
        g.fillStyle = Math.random() > 0.5 ? 'rgba(255,240,215,0.05)' : 'rgba(30,20,14,0.06)';
        g.fillRect(Math.random() * 256, Math.random() * 256, 1, 1);
      }
      return texture(c);
    });
  };

  tex.windowGlow = function () {
    return cachedTex('windowGlow', function () {
      const c = canvas(128, 160);
      const g = c.getContext('2d');
      const bg = g.createLinearGradient(0, 0, 0, 160);
      bg.addColorStop(0, '#efe6d6');
      bg.addColorStop(0.5, '#e6d5bd');
      bg.addColorStop(1, '#c9b49a');
      g.fillStyle = bg;
      g.fillRect(0, 0, 128, 160);
      const glow = g.createRadialGradient(64, 4, 2, 64, 4, 74);
      glow.addColorStop(0, 'rgba(255,247,226,0.85)');
      glow.addColorStop(0.5, 'rgba(255,238,205,0.35)');
      glow.addColorStop(1, 'rgba(255,238,205,0)');
      g.fillStyle = glow;
      g.fillRect(0, 0, 128, 92);
      g.fillStyle = 'rgba(196,176,148,0.5)';
      g.fillRect(0, 0, 128, 58);
      for (let y = 4; y < 58; y += 4) {
        g.fillStyle = 'rgba(120,100,78,0.16)';
        g.fillRect(0, y, 128, 1);
      }
      g.fillStyle = 'rgba(90,72,54,0.26)';
      g.fillRect(0, 58, 128, 2);
      g.fillStyle = 'rgba(58,52,44,0.22)';
      g.fillRect(0, 0, 3, 160);
      g.fillRect(125, 0, 3, 160);
      g.fillStyle = 'rgba(60,48,36,0.25)';
      g.fillRect(0, 152, 128, 8);
      for (let i = 0; i < 5; i++) {
        const x = 20 + Math.random() * 88;
        const y = 62 + Math.random() * 78;
        const r = 14 + Math.random() * 26;
        const rr = g.createRadialGradient(x, y, 0, x, y, r);
        rr.addColorStop(0, 'rgba(90,80,70,0.06)');
        rr.addColorStop(1, 'rgba(90,80,70,0)');
        g.fillStyle = rr;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      return texture(c);
    });
  };

  tex.saidaSign = function () {
    return cachedTex('saida', function () {
      const c = canvas(640, 200);
      const g = c.getContext('2d');
      g.clearRect(0, 0, 640, 200);
      const grad = g.createLinearGradient(0, 0, 0, 200);
      grad.addColorStop(0, '#1f9d6b');
      grad.addColorStop(1, '#12774f');
      g.fillStyle = grad;
      roundRect(g, 4, 4, 632, 192, 18);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.55)';
      g.lineWidth = 3;
      roundRect(g, 13, 13, 614, 174, 13);
      g.stroke();
      g.strokeStyle = '#f6fffb';
      g.fillStyle = '#f6fffb';
      g.lineWidth = 9;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.arc(142, 62, 15, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(142, 86);
      g.lineTo(130, 130);
      g.lineTo(106, 166);
      g.moveTo(130, 130);
      g.lineTo(162, 156);
      g.moveTo(140, 100);
      g.lineTo(172, 116);
      g.moveTo(140, 100);
      g.lineTo(108, 112);
      g.stroke();
      g.beginPath();
      g.moveTo(196, 104);
      g.lineTo(246, 104);
      g.lineTo(246, 86);
      g.lineTo(284, 112);
      g.lineTo(246, 138);
      g.lineTo(246, 120);
      g.lineTo(196, 120);
      g.closePath();
      g.fill();
      g.font = '800 96px ' + FONT;
      g.textBaseline = 'middle';
      g.fillText('SAÍDA', 320, 110);
      return texture(c);
    });
  };

  tex.shopSign = function (label, bg) {
    return cachedTex('shopSign:' + label + ':' + bg, function () {
      const c = canvas(512, 128);
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, mixColor(bg, 0xffffff, 0.08));
      grad.addColorStop(1, mixColor(bg, 0x000000, 0.18));
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 128);
      g.strokeStyle = 'rgba(240,232,214,0.35)';
      g.lineWidth = 3;
      g.strokeRect(9, 9, 494, 110);
      g.fillStyle = 'rgba(240,232,214,0.5)';
      g.fillRect(228, 102, 56, 3);
      g.font = '700 56px ' + FONT;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#f3ead8';
      g.fillText(label, 256, 56);
      for (let i = 0; i < 700; i++) {
        g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)';
        g.fillRect(Math.random() * 512, Math.random() * 128, 1.5, 1.5);
      }
      return texture(c);
    });
  };

  tex.surfaceNoise = function () {
    return cachedTex('surfaceNoise', function () {
      const c = canvas(256, 256);
      const g = c.getContext('2d');
      g.fillStyle = '#dedede';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 5000; i++) {
        const v = 190 + Math.floor(Math.random() * 65);
        g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.25 + Math.random() * 0.4).toFixed(2) + ')';
        g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 1 + Math.random() * 2);
      }
      for (let i = 0; i < 40; i++) {
        g.strokeStyle = 'rgba(255,255,255,0.08)';
        g.lineWidth = 1;
        g.beginPath();
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        g.arc(x, y, 12 + Math.random() * 30, 0, Math.PI * 2);
        g.stroke();
      }
      const t = texture(c, false);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(6, 6);
      return t;
    });
  };

  tex.brushed = function () {
    return cachedTex('brushed', function () {
      const c = canvas(256, 256);
      const g = c.getContext('2d');
      g.fillStyle = '#d8d8d8';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) {
        const y = Math.random() * 256;
        const v = Math.random() > 0.5 ? 255 : 150;
        g.strokeStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.05 + Math.random() * 0.12).toFixed(3) + ')';
        g.lineWidth = 0.6 + Math.random() * 1.2;
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(256, y + (Math.random() - 0.5) * 2);
        g.stroke();
      }
      const t = texture(c, false);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2, 10);
      return t;
    });
  };

  tex.wireMesh = function () {
    return cachedTex('wireMesh', function () {
      const c = canvas(128, 128);
      const g = c.getContext('2d');
      g.fillStyle = '#c3cbd1';
      g.fillRect(0, 0, 128, 128);
      g.strokeStyle = 'rgba(86,96,104,0.75)';
      g.lineWidth = 2;
      for (let i = 0; i <= 128; i += 16) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i, 128);
        g.stroke();
        g.beginPath();
        g.moveTo(0, i);
        g.lineTo(128, i);
        g.stroke();
      }
      g.strokeStyle = 'rgba(255,255,255,0.4)';
      g.lineWidth = 1;
      for (let i = 4; i <= 128; i += 16) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i, 128);
        g.stroke();
      }
      const t = texture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(3, 2);
      return t;
    });
  };

  tex.potatoSkin = function () {
    return cachedTex('potatoSkin', function () {
      const c = canvas(128, 128);
      const g = c.getContext('2d');
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 700; i++) {
        g.fillStyle = 'rgba(78,52,26,' + (0.05 + Math.random() * 0.12).toFixed(3) + ')';
        g.beginPath();
        g.ellipse(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3, 0.7 + Math.random() * 1.4, Math.random() * 3, 0, Math.PI * 2);
        g.fill();
      }
      const t = texture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    });
  };

  tex.lemonSkin = function () {
    return cachedTex('lemonSkin', function () {
      const c = canvas(128, 128);
      const g = c.getContext('2d');
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = 'rgba(120,96,30,' + (0.03 + Math.random() * 0.07).toFixed(3) + ')';
        g.beginPath();
        g.arc(Math.random() * 128, Math.random() * 128, 0.4 + Math.random() * 0.7, 0, Math.PI * 2);
        g.fill();
      }
      const t = texture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    });
  };

  tex.arrow = function () {
    const c = canvas(256, 384);
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 384);
    g.fillStyle = 'rgba(46,230,168,0.85)';
    g.beginPath();
    g.moveTo(128, 18);
    g.lineTo(216, 140);
    g.lineTo(168, 140);
    g.lineTo(168, 250);
    g.lineTo(88, 250);
    g.lineTo(88, 140);
    g.lineTo(40, 140);
    g.closePath();
    g.fill();
    g.globalAlpha = 0.22;
    g.strokeStyle = '#2ee6a8';
    g.lineWidth = 10;
    g.strokeRect(20, 270, 216, 92);
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(46,230,168,0.5)';
    g.fillRect(44, 296, 60, 12);
    g.fillRect(118, 296, 94, 12);
    g.fillRect(44, 322, 168, 12);
    return texture(c);
  };

  tex.floorText = function (text) {
    const c = canvas(512, 256);
    const g = c.getContext('2d');
    g.clearRect(0, 0, 512, 256);
    g.fillStyle = 'rgba(30,150,112,0.92)';
    g.font = '800 128px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 256, 130);
    return texture(c);
  };

  tex.logo = function (line1, line2, sub) {
    const c = canvas(1024, 280);
    const g = c.getContext('2d');
    g.clearRect(0, 0, 1024, 280);
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.shadowColor = 'rgba(46,230,168,0.55)';
    g.shadowBlur = 26;
    g.fillStyle = '#f4fffb';
    g.font = '800 108px ' + FONT;
    g.fillText(line1 + ' ', 512 - 148, 112);
    g.fillStyle = '#2ee6a8';
    g.fillText(line2, 512 + 208, 112);
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(220,240,235,0.62)';
    g.font = '600 30px ' + FONT;
    g.letterSpacing = '10px';
    g.fillText(sub, 512, 208);
    return texture(c);
  };

  /* ---------- marca oficial ---------- */
  tex.brandImage = function (src) {
    if (!src) return null;
    const t = new THREE.TextureLoader().load(src);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  };

  tex.glow = function () {
    return cachedTex('glow', function () {
      const c = canvas(256, 256);
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      grd.addColorStop(0, 'rgba(255,255,255,0.9)');
      grd.addColorStop(0.4, 'rgba(210,255,240,0.28)');
      grd.addColorStop(1, 'rgba(210,255,240,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, 256, 256);
      return texture(c);
    });
  };

  function drawDeptIcon(g, kind, cx, cy, s) {
    g.strokeStyle = '#2ee6a8';
    g.fillStyle = '#2ee6a8';
    g.lineWidth = Math.max(4, s * 0.075);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    if (kind === 'drink') {
      g.moveTo(cx - s * 0.16, cy - s * 0.5);
      g.lineTo(cx + s * 0.16, cy - s * 0.5);
      g.lineTo(cx + s * 0.16, cy - s * 0.3);
      g.quadraticCurveTo(cx + s * 0.3, cy - s * 0.22, cx + s * 0.3, cy - s * 0.04);
      g.lineTo(cx + s * 0.3, cy + s * 0.5);
      g.lineTo(cx - s * 0.3, cy + s * 0.5);
      g.lineTo(cx - s * 0.3, cy - s * 0.04);
      g.quadraticCurveTo(cx - s * 0.3, cy - s * 0.22, cx - s * 0.16, cy - s * 0.3);
      g.closePath();
      g.stroke();
      g.beginPath();
      g.moveTo(cx - s * 0.22, cy + s * 0.14);
      g.lineTo(cx + s * 0.22, cy + s * 0.14);
      g.stroke();
    } else if (kind === 'box') {
      g.rect(cx - s * 0.4, cy - s * 0.34, s * 0.8, s * 0.72);
      g.moveTo(cx - s * 0.4, cy - s * 0.34);
      g.lineTo(cx, cy - s * 0.5);
      g.lineTo(cx + s * 0.4, cy - s * 0.34);
      g.moveTo(cx, cy - s * 0.5);
      g.lineTo(cx, cy + s * 0.38);
      g.stroke();
    } else if (kind === 'dairy') {
      g.moveTo(cx - s * 0.3, cy + s * 0.5);
      g.lineTo(cx - s * 0.3, cy - s * 0.2);
      g.lineTo(cx, cy - s * 0.5);
      g.lineTo(cx + s * 0.3, cy - s * 0.2);
      g.lineTo(cx + s * 0.3, cy + s * 0.5);
      g.closePath();
      g.stroke();
      g.beginPath();
      g.moveTo(cx - s * 0.3, cy - s * 0.2);
      g.lineTo(cx, cy - s * 0.02);
      g.lineTo(cx + s * 0.3, cy - s * 0.2);
      g.stroke();
    } else if (kind === 'leaf') {
      g.moveTo(cx - s * 0.4, cy + s * 0.42);
      g.quadraticCurveTo(cx - s * 0.1, cy - s * 0.62, cx + s * 0.46, cy - s * 0.36);
      g.quadraticCurveTo(cx + s * 0.18, cy + s * 0.5, cx - s * 0.4, cy + s * 0.42);
      g.closePath();
      g.stroke();
      g.beginPath();
      g.moveTo(cx - s * 0.34, cy + s * 0.36);
      g.lineTo(cx + s * 0.26, cy - s * 0.24);
      g.stroke();
    } else if (kind === 'bread') {
      g.moveTo(cx - s * 0.46, cy + s * 0.28);
      g.quadraticCurveTo(cx - s * 0.56, cy - s * 0.3, cx - s * 0.16, cy - s * 0.42);
      g.quadraticCurveTo(cx + s * 0.34, cy - s * 0.54, cx + s * 0.46, cy - s * 0.12);
      g.quadraticCurveTo(cx + s * 0.54, cy + s * 0.3, cx + s * 0.3, cy + s * 0.34);
      g.lineTo(cx - s * 0.46, cy + s * 0.34);
      g.closePath();
      g.stroke();
      g.beginPath();
      g.moveTo(cx - s * 0.2, cy - s * 0.32);
      g.lineTo(cx - s * 0.04, cy - s * 0.04);
      g.moveTo(cx + s * 0.06, cy - s * 0.36);
      g.lineTo(cx + s * 0.22, cy - s * 0.06);
      g.stroke();
    } else if (kind === 'clean') {
      g.moveTo(cx - s * 0.14, cy - s * 0.12);
      g.lineTo(cx + s * 0.26, cy - s * 0.12);
      g.lineTo(cx + s * 0.26, cy + s * 0.46);
      g.lineTo(cx - s * 0.14, cy + s * 0.46);
      g.closePath();
      g.stroke();
      g.beginPath();
      g.moveTo(cx - s * 0.14, cy - s * 0.02);
      g.lineTo(cx - s * 0.32, cy - s * 0.02);
      g.lineTo(cx - s * 0.32, cy - s * 0.3);
      g.lineTo(cx - s * 0.12, cy - s * 0.3);
      g.stroke();
      g.beginPath();
      g.moveTo(cx + s * 0.1, cy - s * 0.3);
      g.lineTo(cx + s * 0.32, cy - s * 0.5);
      g.moveTo(cx + s * 0.28, cy - s * 0.44);
      g.lineTo(cx + s * 0.4, cy - s * 0.46);
      g.moveTo(cx + s * 0.36, cy - s * 0.34);
      g.lineTo(cx + s * 0.46, cy - s * 0.32);
      g.stroke();
    } else if (kind === 'pay') {
      g.rect(cx - s * 0.46, cy - s * 0.3, s * 0.92, s * 0.6);
      g.stroke();
      g.beginPath();
      g.moveTo(cx - s * 0.46, cy - s * 0.12);
      g.lineTo(cx + s * 0.46, cy - s * 0.12);
      g.stroke();
      g.beginPath();
      g.moveTo(cx + s * 0.18, cy + s * 0.14);
      g.lineTo(cx + s * 0.3, cy + s * 0.14);
      g.stroke();
    } else {
      g.rect(cx - s * 0.3, cy - s * 0.46, s * 0.6, s * 0.92);
      g.stroke();
      g.beginPath();
      g.moveTo(cx + s * 0.04, cy);
      g.lineTo(cx + s * 0.34, cy);
      g.moveTo(cx + s * 0.22, cy - s * 0.14);
      g.lineTo(cx + s * 0.36, cy);
      g.lineTo(cx + s * 0.22, cy + s * 0.14);
      g.stroke();
    }
  }

  tex.deptSign = function (label, sub, icon, code) {
    return cachedTex('dept:' + label + ':' + icon + ':' + code, function () {
      const c = canvas(1024, 360);
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 1024, 360);
      grad.addColorStop(0, '#141b1f');
      grad.addColorStop(1, '#090e11');
      g.fillStyle = grad;
      roundRect(g, 6, 6, 1012, 348, 30);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.13)';
      g.lineWidth = 2;
      roundRect(g, 6, 6, 1012, 348, 30);
      g.stroke();
      g.fillStyle = 'rgba(46,230,168,0.9)';
      g.fillRect(6, 128, 5, 104);

      g.strokeStyle = 'rgba(46,230,168,0.28)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(130, 180, 76, 0, Math.PI * 2);
      g.stroke();
      drawDeptIcon(g, icon, 130, 180, 96);

      g.textBaseline = 'middle';
      g.fillStyle = 'rgba(210,232,226,0.46)';
      g.font = '700 20px ' + FONT;
      g.fillText('AUTO MARKET', 246, 82);
      g.fillStyle = '#f4faf8';
      g.font = '800 ' + (label.length > 11 ? 56 : 68) + 'px ' + FONT;
      g.fillText(label, 246, 164);
      g.fillStyle = 'rgba(200,220,215,0.6)';
      g.font = '500 26px ' + FONT;
      g.fillText(sub, 248, 238);

      if (code) {
        g.fillStyle = 'rgba(46,230,168,0.12)';
        roundRect(g, 872, 58, 104, 74, 16);
        g.fill();
        g.fillStyle = '#2ee6a8';
        g.font = '800 44px ' + FONT;
        g.textAlign = 'center';
        g.fillText(code, 924, 96);
        g.fillStyle = 'rgba(210,232,226,0.5)';
        g.font = '700 15px ' + FONT;
        g.fillText('SETOR', 924, 120);
        g.textAlign = 'left';
      }
      return texture(c);
    });
  };

  tex.aisleSign = function (label, sub) {
    const c = canvas(640, 200);
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(10,16,20,0.96)';
    roundRect(g, 4, 4, 632, 192, 18);
    g.fill();
    g.fillStyle = '#2ee6a8';
    g.fillRect(30, 56, 10, 88);
    g.fillStyle = '#f4faf8';
    g.font = '700 64px ' + FONT;
    g.textBaseline = 'middle';
    g.fillText(label, 62, sub ? 86 : 100);
    if (sub) {
      g.fillStyle = 'rgba(200,220,215,0.55)';
      g.font = '500 26px ' + FONT;
      g.fillText(sub, 64, 136);
    }
    return texture(c);
  };

  tex.poster = function (title, sub, c1, c2) {
    const c = canvas(480, 680);
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 480, 680);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    g.fillStyle = grad;
    roundRect(g, 0, 0, 480, 680, 26);
    g.fill();
    g.globalAlpha = 0.22;
    for (let i = 0; i < 5; i++) {
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(80 + i * 92, 570 - i * 34, 46, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,0.78)';
    g.font = '700 24px ' + FONT;
    g.fillText('AUTO MARKET', 44, 84);
    g.fillStyle = '#ffffff';
    g.font = '800 58px ' + FONT;
    wrapText(g, title, 44, 220, 390, 64);
    g.fillStyle = 'rgba(255,255,255,0.78)';
    g.font = '500 26px ' + FONT;
    wrapText(g, sub, 44, 470, 380, 36);
    return texture(c);
  };

  tex.wallPanel = function (title, sub) {
    const c = canvas(1400, 380);
    const g = c.getContext('2d');
    g.clearRect(0, 0, 1400, 380);
    g.fillStyle = 'rgba(12,18,22,0.94)';
    roundRect(g, 8, 8, 1384, 364, 26);
    g.fill();
    g.strokeStyle = 'rgba(46,230,168,0.4)';
    g.lineWidth = 3;
    roundRect(g, 8, 8, 1384, 364, 26);
    g.stroke();
    g.fillStyle = '#2ee6a8';
    g.fillRect(64, 92, 8, 196);
    g.fillStyle = '#f4faf8';
    g.font = '800 96px ' + FONT;
    g.textBaseline = 'middle';
    g.fillText(title, 104, 158);
    g.fillStyle = 'rgba(200,220,215,0.62)';
    g.font = '600 34px ' + FONT;
    g.fillText(sub, 106, 250);
    return texture(c);
  };

  tex.screenBase = function (ctx, w, h) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0b1418');
    grad.addColorStop(1, '#061010');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#2ee6a8';
    ctx.fillRect(0, 0, w, 7);
    ctx.fillStyle = '#f2fbf8';
    ctx.font = '800 23px ' + FONT;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('AUTO MARKET', 34, 54);
    ctx.fillStyle = 'rgba(210,235,228,0.4)';
    ctx.font = '500 15px ' + FONT;
    ctx.fillText('checkout automático', 34, 78);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fillRect(34, 98, w - 68, 1.5);
  };

  function checkMark(ctx, x, y, size, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = size * 0.14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - size * 0.42, y);
    ctx.lineTo(x - size * 0.1, y + size * 0.34);
    ctx.lineTo(x + size * 0.46, y - size * 0.4);
    ctx.stroke();
  }

  function qrGlyph(ctx, x, y, size, color) {
    const cell = size / 7;
    ctx.fillStyle = color;
    function finder(fx, fy) {
      ctx.fillRect(fx, fy, cell * 2, cell * 2);
      ctx.clearRect(fx + cell * 0.5, fy + cell * 0.5, cell, cell);
      ctx.fillRect(fx + cell * 0.75, fy + cell * 0.75, cell * 0.5, cell * 0.5);
    }
    finder(x, y);
    finder(x + cell * 5, y);
    finder(x, y + cell * 5);
    ctx.fillRect(x + cell * 3, y + cell * 3, cell, cell);
    ctx.fillRect(x + cell * 4, y + cell * 3, cell, cell);
    ctx.fillRect(x + cell * 3, y + cell * 4, cell, cell);
    ctx.fillRect(x + cell * 5, y + cell * 4, cell, cell);
    ctx.fillRect(x + cell * 4, y + cell * 5, cell, cell);
    ctx.fillRect(x + cell * 5.5, y + cell * 5.5, cell * 0.7, cell * 0.7);
  }

  function centered(ctx, text, w, y) {
    ctx.textAlign = 'center';
    ctx.fillText(text, w / 2, y);
    ctx.textAlign = 'left';
  }

  tex.drawEntry = function (ctx, w, h, state, data, t) {
    tex.screenBase(ctx, w, h);
    const pulse = 0.5 + 0.5 * Math.sin((t || 0) * 3);

    if (state === 'ok') {
      ctx.fillStyle = 'rgba(46,230,168,0.12)';
      ctx.beginPath();
      ctx.arc(w / 2, 300, 108, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2ee6a8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w / 2, 300, 108, 0, Math.PI * 2);
      ctx.stroke();
      checkMark(ctx, w / 2, 298, 96, '#2ee6a8');

      ctx.fillStyle = '#f2fbf8';
      ctx.font = '800 40px ' + FONT;
      centered(ctx, 'Acesso liberado', w, 462);
      ctx.fillStyle = 'rgba(210,235,228,0.6)';
      ctx.font = '500 20px ' + FONT;
      centered(ctx, 'Visitante #042 · porta destravada', w, 500);
      ctx.fillStyle = 'rgba(46,230,168,0.16)';
      roundRect(ctx, 92, 566, w - 184, 54, 27);
      ctx.fill();
      ctx.fillStyle = '#2ee6a8';
      ctx.font = '700 19px ' + FONT;
      centered(ctx, 'BOA COMPRA', w, 601);
      return;
    }

    if (state === 'scan') {
      ctx.strokeStyle = 'rgba(46,230,168,0.25)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(w / 2, 286, 86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#2ee6a8';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(w / 2, 286, 86, (t || 0) * 2.4, (t || 0) * 2.4 + 1.5);
      ctx.stroke();
      ctx.lineCap = 'butt';

      ctx.fillStyle = '#f2fbf8';
      ctx.font = '800 38px ' + FONT;
      centered(ctx, 'Verificando acesso', w, 446);
      ctx.fillStyle = 'rgba(210,235,228,0.6)';
      ctx.font = '500 20px ' + FONT;
      centered(ctx, 'Sincronizando sua conta…', w, 484);
      return;
    }

    qrGlyph(ctx, w / 2 - 84, 190, 168, 'rgba(46,230,168,0.92)');
    ctx.fillStyle = '#f2fbf8';
    ctx.font = '800 38px ' + FONT;
    centered(ctx, 'Aproxime seu app', w, 440);
    ctx.fillStyle = 'rgba(210,235,228,0.6)';
    ctx.font = '500 20px ' + FONT;
    wrapText(ctx, 'Identificação por QR code, NFC ou biometria', 66, 486, w - 132, 30);
    ctx.textAlign = 'center';

    ctx.fillStyle = 'rgba(46,230,168,' + (0.12 + 0.1 * pulse) + ')';
    roundRect(ctx, 92, 566, w - 184, 54, 27);
    ctx.fill();
    ctx.fillStyle = '#2ee6a8';
    ctx.font = '700 19px ' + FONT;
    ctx.fillText('LEITOR ATIVO', w / 2, 601);
    ctx.textAlign = 'left';
  };

  tex.drawExit = function (ctx, w, h, state, data, t) {
    tex.screenBase(ctx, w, h);
    data = data || { items: [], total: 0 };
    const pulse = 0.5 + 0.5 * Math.sin((t || 0) * 3);
    const units = data.items.reduce(function (sum, it) { return sum + (it.qty || 1); }, 0);

    function itemsList(y) {
      ctx.font = '500 19px ' + FONT;
      const list = data.items.slice(0, 4);
      list.forEach(function (it, i) {
        const qty = it.qty || 1;
        const ly = y + i * 44;
        ctx.fillStyle = 'rgba(220,240,235,0.85)';
        ctx.fillText(truncate((qty > 1 ? qty + '× ' : '') + it.name, 28), 40, ly);
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(180,205,200,0.6)';
        ctx.fillText(money(it.price * qty), w - 40, ly);
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(40, ly + 14, w - 80, 1);
      });
      if (data.items.length > 4) {
        ctx.fillStyle = 'rgba(180,205,200,0.5)';
        ctx.font = '500 17px ' + FONT;
        ctx.fillText('+ ' + (data.items.length - 4) + ' produtos', 40, y + 4 * 44 + 4);
      }
    }

    if (state === 'ok') {
      ctx.fillStyle = 'rgba(46,230,168,0.12)';
      ctx.beginPath();
      ctx.arc(w / 2, 250, 86, 0, Math.PI * 2);
      ctx.fill();
      checkMark(ctx, w / 2, 248, 78, '#2ee6a8');
      ctx.fillStyle = '#f2fbf8';
      ctx.font = '800 36px ' + FONT;
      centered(ctx, 'Pagamento aprovado', w, 392);
      ctx.fillStyle = '#2ee6a8';
      ctx.font = '800 52px ' + FONT;
      centered(ctx, money(data.total), w, 462);
      ctx.fillStyle = 'rgba(210,235,228,0.6)';
      ctx.font = '500 19px ' + FONT;
      centered(ctx, 'Cobrado no app · catraca liberada', w, 506);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(40, 556, w - 80, 1);
      itemsList(600);
      return;
    }

    if (state === 'paying') {
      ctx.fillStyle = '#f2fbf8';
      ctx.font = '800 34px ' + FONT;
      centered(ctx, 'Processando pagamento', w, 176);
      ctx.fillStyle = '#2ee6a8';
      ctx.font = '800 64px ' + FONT;
      centered(ctx, money(data.total), w, 262);
      ctx.fillStyle = 'rgba(210,235,228,0.55)';
      ctx.font = '500 19px ' + FONT;
      centered(ctx, 'Cobrança automática no app', w, 304);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(40, 344, w - 80, 1);
      itemsList(384);
      ctx.fillStyle = 'rgba(46,230,168,' + (0.4 + 0.4 * pulse) + ')';
      roundRect(ctx, 92, 690, w - 184, 54, 27);
      ctx.fill();
      ctx.fillStyle = '#04130d';
      ctx.font = '700 18px ' + FONT;
      centered(ctx, 'CONECTADO AO APP', w, 725);
      return;
    }

    if (state === 'reading') {
      ctx.strokeStyle = 'rgba(46,230,168,0.25)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(w / 2, 190, 62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#2ee6a8';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(w / 2, 190, 62, (t || 0) * 2.4, (t || 0) * 2.4 + 1.5);
      ctx.stroke();
      ctx.lineCap = 'butt';

      ctx.fillStyle = '#f2fbf8';
      ctx.font = '800 34px ' + FONT;
      centered(ctx, 'Lendo sua sacola', w, 306);
      ctx.fillStyle = 'rgba(210,235,228,0.55)';
      ctx.font = '500 18px ' + FONT;
      centered(ctx, 'Câmeras e sensores de peso', w, 342);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(40, 382, w - 80, 1);
      itemsList(424);
      return;
    }

    ctx.fillStyle = '#f2fbf8';
    ctx.font = '800 34px ' + FONT;
    centered(ctx, 'Portal de saída', w, 168);
    ctx.fillStyle = 'rgba(210,235,228,0.58)';
    ctx.font = '500 19px ' + FONT;
    centered(ctx, 'Sua sacola é lida automaticamente', w, 204);

    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(40, 240, w - 80, 1);

    ctx.fillStyle = 'rgba(46,230,168,0.15)';
    roundRect(ctx, 40, 268, w - 80, 88, 16);
    ctx.fill();
    ctx.fillStyle = '#f2fbf8';
    ctx.font = '800 34px ' + FONT;
    ctx.fillText(String(units), 70, 330);
    ctx.fillStyle = 'rgba(210,235,228,0.6)';
    ctx.font = '500 19px ' + FONT;
    ctx.fillText(units === 1 ? 'item na sacola' : 'itens na sacola', 108, 328);

    itemsList(400);

    if (data.items.length) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(40, 596, w - 80, 1);
      ctx.fillStyle = 'rgba(210,235,228,0.6)';
      ctx.font = '500 19px ' + FONT;
      ctx.fillText('Total parcial', 40, 640);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#2ee6a8';
      ctx.font = '800 40px ' + FONT;
      ctx.fillText(money(data.total), w - 40, 648);
      ctx.textAlign = 'left';
    }

    ctx.fillStyle = 'rgba(46,230,168,' + (0.12 + 0.1 * pulse) + ')';
    roundRect(ctx, 92, 706, w - 184, 52, 26);
    ctx.fill();
    ctx.fillStyle = '#2ee6a8';
    ctx.font = '700 18px ' + FONT;
    centered(ctx, 'PRESSIONE E PARA CONFIRMAR', w, 739);
  };

  function truncate(text, max) {
    return text.length > max ? text.slice(0, max - 1) + '…' : text;
  }

  function money(value) {
    return 'R$ ' + Number(value).toFixed(2).replace('.', ',');
  }

  /* ---------- embalagens, preços e ambientação (etapa 2b) ---------- */
  const texCache = Object.create(null);
  function cachedTex(key, make) {
    if (!texCache[key]) texCache[key] = make();
    return texCache[key];
  }

  function colorCss(hex) {
    return '#' + ('000000' + (hex >>> 0).toString(16)).slice(-6);
  }

  function mixColor(hex, target, t) {
    const c = new THREE.Color(hex).lerp(new THREE.Color(target), t);
    return '#' + c.getHexString();
  }

  function luminance(hex) {
    const c = new THREE.Color(hex);
    return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  }

  const CATEGORY_TINT = { bebidas: '#2b8fb3', mercearia: '#b07a2a', limpeza: '#3f6fbf' };

  tex.productLabel = function (item) {
    return cachedTex('pack:' + item.id, function () {
      const c = canvas(384, 256);
      const g = c.getContext('2d');
      const base = colorCss(item.color);
      const lightBg = luminance(item.color) > 0.62;

      const grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, mixColor(item.color, 0xffffff, 0.24));
      grad.addColorStop(0.5, base);
      grad.addColorStop(1, mixColor(item.color, 0x000000, 0.34));
      g.fillStyle = grad;
      g.fillRect(0, 0, 384, 256);

      /* faixas diagonais suaves */
      g.globalAlpha = 0.09;
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.moveTo(384 - 30 - i * 52, 0);
        g.lineTo(384 - i * 52, 0);
        g.lineTo(384 - i * 52 - 70, 256);
        g.lineTo(384 - 30 - i * 52 - 70, 256);
        g.closePath();
        g.fill();
      }
      g.globalAlpha = 1;

      /* textura de impressão */
      for (let i = 0; i < 420; i++) {
        g.fillStyle = 'rgba(255,255,255,' + (0.015 + Math.random() * 0.03).toFixed(3) + ')';
        g.fillRect(Math.random() * 384, Math.random() * 256, 1, 1);
      }

      /* faixa superior */
      g.fillStyle = 'rgba(9,14,16,0.5)';
      g.fillRect(0, 0, 384, 42);
      g.fillStyle = lightBg ? '#f7fffc' : 'rgba(255,255,255,0.95)';
      g.font = '800 15px ' + FONT;
      g.fillText('AUTO', 18, 27);
      const wA = g.measureText('AUTO').width;
      g.fillStyle = '#39e8ae';
      g.fillText('MARKET', 18 + wA, 27);

      const cat = (item.category || 'mercearia').toUpperCase();
      g.font = '700 13px ' + FONT;
      const catW = g.measureText(cat).width + 18;
      g.fillStyle = CATEGORY_TINT[item.category] || '#2b8fb3';
      roundRect(g, 366 - catW, 12, catW, 20, 10);
      g.fill();
      g.fillStyle = '#f4fffb';
      g.textAlign = 'center';
      g.fillText(cat, 366 - catW / 2, 26);
      g.textAlign = 'left';

      /* painel central */
      g.fillStyle = 'rgba(255,255,255,0.96)';
      roundRect(g, 16, 54, 352, 136, 12);
      g.fill();
      g.fillStyle = CATEGORY_TINT[item.category] || '#2b8fb3';
      roundRect(g, 16, 54, 8, 136, 4);
      g.fill();

      const name = item.name;
      const fs = name.length > 26 ? 21 : name.length > 19 ? 25 : 29;
      g.fillStyle = '#16211f';
      g.font = '800 ' + fs + 'px ' + FONT;
      let ly = 54 + 38;
      const words = name.split(' ');
      let line = '';
      for (const word of words) {
        const test = line ? line + ' ' + word : word;
        if (g.measureText(test).width > 312 && line) {
          g.fillText(line, 34, ly);
          line = word;
          ly += fs + 5;
        } else {
          line = test;
        }
      }
      if (line) g.fillText(line, 34, ly);

      const content = item.name.match(/(\d+[.,]?\d*)\s*(kg|g|ml|l)\b/i);
      g.fillStyle = '#0f7d5c';
      g.fillRect(34, 148, 40, 3);
      g.fillStyle = 'rgba(22,33,31,0.62)';
      g.font = '700 12px ' + FONT;
      g.fillText(content ? 'CONTEÚDO ' + content[0].toUpperCase() : 'SELEÇÃO AUTOMARKET', 34, 168);
      g.fillStyle = 'rgba(22,33,31,0.4)';
      g.font = '600 11px ' + FONT;
      g.fillText(
        item.category === 'limpeza' ? 'cuidado e limpeza para o dia a dia' :
        item.category === 'bebidas' ? 'gelado e refrescante' : 'qualidade automarket',
        34, 183
      );

      /* rodapé com código de barras */
      g.fillStyle = 'rgba(9,14,16,0.55)';
      g.fillRect(0, 198, 384, 58);
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 38; i++) {
        const bw = (i * 7) % 5 === 0 ? 3 : 1;
        g.fillRect(18 + i * 6.4, 208, bw, 28);
      }
      g.font = '700 12px ' + FONT;
      g.textAlign = 'right';
      g.fillStyle = 'rgba(255,255,255,0.8)';
      g.fillText('MERCADO AUTÔNOMO · 24H', 366, 236);
      g.textAlign = 'left';

      return texture(c);
    });
  };

  tex.priceRail = function (items) {
    return cachedTex('rail:' + items.map(function (it) { return it.id; }).join('-'), function () {
      const c = canvas(2048, 64);
      const g = c.getContext('2d');
      g.fillStyle = '#161c20';
      g.fillRect(0, 0, 2048, 64);
      const seg = Math.floor(2048 / Math.max(1, items.length));
      items.forEach(function (it, i) {
        const x = i * seg;
        if (i > 0) {
          g.fillStyle = 'rgba(255,255,255,0.08)';
          g.fillRect(x, 6, 1, 52);
        }
        g.fillStyle = '#eef4f2';
        roundRect(g, x + 14, 12, seg - 34, 40, 5);
        g.fill();
        g.fillStyle = '#151d1a';
        g.font = '700 14px ' + FONT;
        g.fillText(truncate(it.name.toUpperCase(), 22), x + 24, 30);
        g.fillStyle = '#0d6b52';
        g.font = '800 18px ' + FONT;
        g.fillText(money(it.price), x + 24, 48);
        g.fillStyle = 'rgba(20,28,25,0.55)';
        for (let b = 0; b < 16; b++) {
          g.fillRect(x + seg - 96 + b * 4, 20, b % 3 === 0 ? 2 : 1, 24);
        }
      });
      const t = texture(c);
      t.wrapS = THREE.RepeatWrapping;
      t.repeat.set(5, 1);
      t.anisotropy = 8;
      return t;
    });
  };

  tex.wood = function () {
    return cachedTex('wood', function () {
      const c = canvas(512, 512);
      const g = c.getContext('2d');
      g.fillStyle = '#9a6b42';
      g.fillRect(0, 0, 512, 512);
      for (let p = 0; p < 4; p++) {
        const y = p * 128;
        g.fillStyle = ['#a4744a', '#95683f', '#9d6d45', '#8f6139'][p];
        g.fillRect(0, y, 512, 124);
        const grad = g.createLinearGradient(0, y, 0, y + 124);
        grad.addColorStop(0, 'rgba(255,224,180,0.10)');
        grad.addColorStop(0.5, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(40,22,10,0.16)');
        g.fillStyle = grad;
        g.fillRect(0, y, 512, 124);
        g.fillStyle = 'rgba(48,28,14,0.62)';
        g.fillRect(0, y + 124, 512, 4);
        for (let s = 0; s < 34; s++) {
          const yy = y + 6 + Math.random() * 112;
          g.strokeStyle = 'rgba(58,32,16,' + (0.05 + Math.random() * 0.12).toFixed(3) + ')';
          g.lineWidth = 0.8 + Math.random() * 1.1;
          g.beginPath();
          g.moveTo(0, yy);
          g.bezierCurveTo(150, yy + (Math.random() - 0.5) * 10, 340, yy + (Math.random() - 0.5) * 10, 512, yy);
          g.stroke();
        }
        if (p % 2 === 0) {
          const kx = 80 + Math.random() * 340;
          const ky = y + 40 + Math.random() * 44;
          const kr = 5 + Math.random() * 7;
          for (let r = 3; r >= 1; r--) {
            g.strokeStyle = 'rgba(62,36,18,0.4)';
            g.lineWidth = 1.4;
            g.beginPath();
            g.ellipse(kx, ky, kr * r * 0.6, kr * r, 0.35, 0, Math.PI * 2);
            g.stroke();
          }
          g.fillStyle = 'rgba(52,28,12,0.55)';
          g.beginPath();
          g.ellipse(kx, ky, kr * 0.55, kr * 0.8, 0.35, 0, Math.PI * 2);
          g.fill();
        }
      }
      /* poros e fibras curtas */
      for (let i = 0; i < 900; i++) {
        g.fillStyle = 'rgba(50,28,14,' + (0.03 + Math.random() * 0.06).toFixed(3) + ')';
        g.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2, 1);
      }
      const t = texture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      return t;
    });
  };

  tex.crateSign = function (title, price) {
    return cachedTex('crate:' + title + ':' + price, function () {
      const c = canvas(384, 224);
      const g = c.getContext('2d');
      g.fillStyle = '#f7f2e4';
      roundRect(g, 2, 2, 380, 220, 16);
      g.fill();
      g.strokeStyle = 'rgba(30,46,40,0.34)';
      g.lineWidth = 2;
      roundRect(g, 3, 3, 378, 218, 15);
      g.stroke();

      g.fillStyle = '#17241f';
      roundRect(g, 12, 12, 360, 32, 7);
      g.fill();
      g.fillStyle = '#2ee6a8';
      g.font = '800 16px ' + FONT;
      g.fillText('AUTO MARKET', 24, 34);
      g.fillStyle = 'rgba(255,255,255,0.6)';
      g.font = '600 11px ' + FONT;
      g.textAlign = 'right';
      g.fillText('HORTIFRÚTI', 360, 33);
      g.textAlign = 'left';

      g.fillStyle = '#17241f';
      let fs = 32;
      g.font = '800 ' + fs + 'px ' + FONT;
      while (g.measureText(title).width > 344 && fs > 20) {
        fs -= 2;
        g.font = '800 ' + fs + 'px ' + FONT;
      }
      g.fillText(title, 18, 82);

      g.fillStyle = '#0f6b4d';
      roundRect(g, 14, 96, 356, 76, 12);
      g.fill();
      g.fillStyle = '#eafff7';
      g.font = '800 44px ' + FONT;
      g.fillText(price.split('/')[0].trim(), 28, 150);
      g.fillStyle = 'rgba(234,255,247,0.78)';
      g.font = '700 20px ' + FONT;
      g.textAlign = 'right';
      g.fillText(price.indexOf('/') >= 0 ? '/ ' + price.split('/')[1].trim() : 'unidade', 358, 148);
      g.textAlign = 'left';

      g.fillStyle = 'rgba(23,36,31,0.5)';
      g.font = '600 11px ' + FONT;
      g.fillText('frescos selecionados · estoque do dia', 18, 198);
      for (let i = 0; i < 22; i++) {
        g.fillStyle = 'rgba(23,36,31,0.3)';
        g.fillRect(236 + i * 5, 188, i % 4 === 0 ? 2 : 1, 13);
      }
      return texture(c);
    });
  };

  tex.bakeryTag = function (title, price) {
    return cachedTex('bakery:' + title + ':' + price, function () {
      const c = canvas(256, 152);
      const g = c.getContext('2d');
      g.fillStyle = '#fbf6e8';
      roundRect(g, 2, 2, 252, 148, 10);
      g.fill();
      g.strokeStyle = 'rgba(90,60,32,0.3)';
      g.lineWidth = 2;
      roundRect(g, 3, 3, 250, 146, 9);
      g.stroke();
      g.fillStyle = '#5a3a22';
      g.font = '700 13px ' + FONT;
      g.fillText('PADARIA · AUTO MARKET', 16, 26);
      g.fillStyle = 'rgba(90,58,34,0.35)';
      g.fillRect(16, 34, 224, 1.5);
      g.fillStyle = '#2a1d12';
      let fs = 26;
      g.font = '800 ' + fs + 'px ' + FONT;
      while (g.measureText(title).width > 222 && fs > 16) {
        fs -= 1;
        g.font = '800 ' + fs + 'px ' + FONT;
      }
      g.fillText(title, 16, 68);
      g.fillStyle = '#b3531d';
      roundRect(g, 14, 84, 228, 48, 9);
      g.fill();
      g.fillStyle = '#fff6e9';
      g.font = '800 28px ' + FONT;
      g.fillText(price, 28, 118);
      g.fillStyle = 'rgba(90,58,34,0.55)';
      g.font = '600 11px ' + FONT;
      g.fillText('assado no dia · sem conservantes', 16, 146);
      return texture(c);
    });
  };

  tex.orangeSkin = function () {
    return cachedTex('orangeSkin', function () {
      const c = canvas(128, 128);
      const g = c.getContext('2d');
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 1600; i++) {
        const a = 0.05 + Math.random() * 0.12;
        g.fillStyle = 'rgba(90,55,25,' + a.toFixed(3) + ')';
        g.beginPath();
        g.arc(Math.random() * 128, Math.random() * 128, 0.6 + Math.random() * 0.9, 0, Math.PI * 2);
        g.fill();
      }
      const t = texture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    });
  };

  tex.appleSkin = function () {
    return cachedTex('appleSkin', function () {
      const c = canvas(128, 128);
      const g = c.getContext('2d');
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 420; i++) {
        g.fillStyle = 'rgba(255,255,255,' + (0.15 + Math.random() * 0.25).toFixed(3) + ')';
        g.beginPath();
        g.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2.2, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 260; i++) {
        g.fillStyle = 'rgba(120,30,20,' + (0.04 + Math.random() * 0.08).toFixed(3) + ')';
        g.fillRect(Math.random() * 128, Math.random() * 128, 1, 1);
      }
      const t = texture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    });
  };

  tex.breadSkin = function () {
    return cachedTex('breadSkin', function () {
      const c = canvas(256, 256);
      const g = c.getContext('2d');
      g.fillStyle = '#fff7e8';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1100; i++) {
        g.fillStyle = 'rgba(150,90,42,' + (0.02 + Math.random() * 0.09).toFixed(3) + ')';
        g.beginPath();
        g.arc(Math.random() * 256, Math.random() * 256, 0.7 + Math.random() * 2.6, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 620; i++) {
        g.fillStyle = 'rgba(255,255,255,' + (0.2 + Math.random() * 0.45).toFixed(3) + ')';
        g.beginPath();
        g.arc(Math.random() * 256, Math.random() * 256, 0.6 + Math.random() * 1.9, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 420; i++) {
        g.fillStyle = 'rgba(76,38,14,' + (0.03 + Math.random() * 0.07).toFixed(3) + ')';
        g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 1.4, 1);
      }
      const t = texture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    });
  };

  tex.wicker = function () {
    return cachedTex('wicker', function () {
      const c = canvas(128, 128);
      const g = c.getContext('2d');
      g.fillStyle = '#a97d49';
      g.fillRect(0, 0, 128, 128);
      for (let row = 0; row < 8; row++) {
        const y = row * 16;
        g.fillStyle = row % 2 ? '#b98a52' : '#9c6f3f';
        g.fillRect(0, y + 1, 128, 13);
        g.fillStyle = 'rgba(255,225,180,0.16)';
        g.fillRect(0, y + 2, 128, 3);
        g.fillStyle = 'rgba(50,30,12,0.28)';
        g.fillRect(0, y + 13, 128, 2);
        for (let col = 0; col < 8; col++) {
          const x = col * 16 + (row % 2 ? 8 : 0);
          g.fillStyle = 'rgba(70,44,20,0.24)';
          g.fillRect(x, y, 3, 15);
          g.fillStyle = 'rgba(255,220,170,0.1)';
          g.fillRect(x + 1, y, 1, 15);
        }
      }
      const t = texture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    });
  };

  tex.kraft = function () {
    return cachedTex('kraft', function () {
      const c = canvas(128, 128);
      const g = c.getContext('2d');
      g.fillStyle = '#c8a074';
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 240; i++) {
        g.strokeStyle = 'rgba(255,235,200,' + (0.04 + Math.random() * 0.08).toFixed(3) + ')';
        g.lineWidth = 1;
        const y = Math.random() * 128;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(40, y + (Math.random() - 0.5) * 4, 90, y + (Math.random() - 0.5) * 4, 128, y);
        g.stroke();
      }
      for (let i = 0; i < 160; i++) {
        g.fillStyle = 'rgba(90,58,28,' + (0.03 + Math.random() * 0.06).toFixed(3) + ')';
        g.fillRect(Math.random() * 128, Math.random() * 128, 1, 1 + Math.random() * 2);
      }
      const t = texture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    });
  };

  tex.chalkboard = function (title, lines) {
    return cachedTex('chalk:' + title, function () {
      const c = canvas(640, 384);
      const g = c.getContext('2d');
      g.fillStyle = '#7a5632';
      roundRect(g, 0, 0, 640, 384, 16);
      g.fill();
      g.fillStyle = '#22282a';
      roundRect(g, 14, 14, 612, 356, 10);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.08)';
      g.lineWidth = 2;
      roundRect(g, 22, 22, 596, 340, 8);
      g.stroke();
      g.fillStyle = '#f3ead2';
      g.font = '800 40px ' + FONT;
      g.textAlign = 'center';
      g.fillText(title, 320, 84);
      g.strokeStyle = 'rgba(46,230,168,0.55)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(170, 104);
      g.lineTo(470, 104);
      g.stroke();
      g.textAlign = 'left';
      g.fillStyle = 'rgba(240,234,214,0.82)';
      g.font = '600 24px ' + FONT;
      lines.forEach(function (line, i) {
        g.fillText(line, 62, 158 + i * 46);
      });
      g.fillStyle = 'rgba(240,234,214,0.4)';
      g.font = '600 15px ' + FONT;
      g.fillText('feito na casa · assado de hora em hora', 62, 340);
      return texture(c);
    });
  };

  tex.fridgeLabel = function (label, sub) {
    return cachedTex('fridge:' + label, function () {
      const c = canvas(512, 104);
      const g = c.getContext('2d');
      g.fillStyle = '#12181b';
      roundRect(g, 0, 0, 512, 104, 10);
      g.fill();
      g.fillStyle = '#2ee6a8';
      g.fillRect(0, 0, 8, 104);
      g.fillStyle = '#f4faf8';
      let fs = 34;
      g.font = '800 ' + fs + 'px ' + FONT;
      while (g.measureText(label).width > 380 && fs > 22) {
        fs -= 2;
        g.font = '800 ' + fs + 'px ' + FONT;
      }
      g.fillText(label, 28, 52);
      g.fillStyle = 'rgba(200,220,215,0.55)';
      g.font = '600 17px ' + FONT;
      g.fillText(sub, 30, 82);
      g.fillStyle = 'rgba(46,230,168,0.16)';
      roundRect(g, 416, 22, 76, 60, 8);
      g.fill();
      g.fillStyle = '#2ee6a8';
      g.font = '800 12px ' + FONT;
      g.textAlign = 'center';
      g.fillText('FRIOS', 454, 46);
      g.fillText('24H', 454, 66);
      g.textAlign = 'left';
      return texture(c);
    });
  };

  tex.aisleBlade = function (code, left, right, sub) {
    return cachedTex('blade:' + code + left + right, function () {
      const c = canvas(1024, 320);
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 0, 320);
      grad.addColorStop(0, '#141b1f');
      grad.addColorStop(1, '#090d10');
      g.fillStyle = grad;
      roundRect(g, 0, 0, 1024, 320, 22);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.12)';
      g.lineWidth = 2;
      roundRect(g, 2, 2, 1020, 316, 20);
      g.stroke();
      g.fillStyle = 'rgba(46,230,168,0.9)';
      g.fillRect(0, 0, 1024, 5);

      g.fillStyle = 'rgba(210,232,226,0.5)';
      g.font = '700 20px ' + FONT;
      g.fillText('CORREDOR ' + code, 40, 52);
      g.fillStyle = 'rgba(46,230,168,0.85)';
      g.font = '700 20px ' + FONT;
      g.textAlign = 'right';
      g.fillText('AUTO MARKET', 984, 52);
      g.textAlign = 'left';

      g.strokeStyle = 'rgba(255,255,255,0.12)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(512, 78);
      g.lineTo(512, 240);
      g.stroke();

      g.fillStyle = '#f4faf8';
      let fs = 60;
      g.font = '800 ' + fs + 'px ' + FONT;
      while (g.measureText(left).width > 430 && fs > 34) {
        fs -= 2;
        g.font = '800 ' + fs + 'px ' + FONT;
      }
      g.fillText(left, 40, 168);

      fs = 60;
      g.font = '800 ' + fs + 'px ' + FONT;
      while (g.measureText(right).width > 430 && fs > 34) {
        fs -= 2;
        g.font = '800 ' + fs + 'px ' + FONT;
      }
      g.fillText(right, 550, 168);

      g.fillStyle = 'rgba(46,230,168,0.82)';
      g.fillRect(40, 196, 300, 3);
      g.fillRect(550, 196, 300, 3);

      g.fillStyle = 'rgba(200,220,215,0.55)';
      g.font = '500 22px ' + FONT;
      g.fillText(sub, 40, 240);
      return texture(c);
    });
  };

  tex.promoCard = function (title, sub, price) {
    return cachedTex('promo:' + title, function () {
      const c = canvas(360, 480);
      const g = c.getContext('2d');
      g.fillStyle = '#f7f2e4';
      roundRect(g, 0, 0, 360, 480, 18);
      g.fill();
      g.fillStyle = '#141b1f';
      roundRect(g, 0, 0, 360, 132, 18);
      g.fill();
      g.fillStyle = '#2ee6a8';
      g.fillRect(30, 34, 6, 64);
      g.fillStyle = 'rgba(210,232,226,0.6)';
      g.font = '700 16px ' + FONT;
      g.fillText('OFERTA DA SEMANA', 50, 46);
      g.fillStyle = '#f4faf8';
      let fs = 40;
      g.font = '800 ' + fs + 'px ' + FONT;
      while (g.measureText(title).width > 280 && fs > 22) {
        fs -= 2;
        g.font = '800 ' + fs + 'px ' + FONT;
      }
      g.fillText(title, 50, 92);

      g.fillStyle = '#1b2427';
      g.font = '600 18px ' + FONT;
      wrapText(g, sub, 30, 180, 300, 26);

      g.fillStyle = '#0f6b4d';
      roundRect(g, 22, 300, 316, 140, 14);
      g.fill();
      g.fillStyle = 'rgba(234,255,247,0.72)';
      g.font = '700 16px ' + FONT;
      g.fillText('A PARTIR DE', 42, 334);
      g.fillStyle = '#eafff7';
      g.font = '800 62px ' + FONT;
      g.fillText(price, 42, 400);
      g.fillStyle = 'rgba(234,255,247,0.6)';
      g.font = '600 14px ' + FONT;
      g.fillText('enquanto durarem os estoques', 42, 428);
      return texture(c);
    });
  };

  tex.speckle = function () {
    return cachedTex('speckle', function () {
      const c = canvas(128, 128);
      const g = c.getContext('2d');
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = 'rgba(90,45,30,' + (0.04 + Math.random() * 0.1).toFixed(3) + ')';
        g.beginPath();
        g.arc(Math.random() * 128, Math.random() * 128, 0.5 + Math.random() * 1.1, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 160; i++) {
        g.fillStyle = 'rgba(255,255,255,' + (0.2 + Math.random() * 0.4).toFixed(3) + ')';
        g.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2, 1);
      }
      const t = texture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    });
  };

  tex.leafSkin = function () {
    return cachedTex('leafSkin', function () {
      const c = canvas(128, 128);
      const g = c.getContext('2d');
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 26; i++) {
        g.strokeStyle = 'rgba(60,110,40,' + (0.06 + Math.random() * 0.12).toFixed(3) + ')';
        g.lineWidth = 0.8 + Math.random() * 1.2;
        const x = Math.random() * 128;
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + 12, 40, x - 10, 88, x + 6, 128);
        g.stroke();
      }
      for (let i = 0; i < 260; i++) {
        g.fillStyle = 'rgba(255,255,255,' + (0.1 + Math.random() * 0.24).toFixed(3) + ')';
        g.beginPath();
        g.arc(Math.random() * 128, Math.random() * 128, 0.8 + Math.random() * 1.8, 0, Math.PI * 2);
        g.fill();
      }
      const t = texture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    });
  };

  tex.envCube = function () {
    return cachedTex('env', function () {
      const faces = [];
      for (let f = 0; f < 6; f++) {
        const c = canvas(128, 128);
        const g = c.getContext('2d');
        const grad = g.createLinearGradient(0, 0, 0, 128);
        if (f === 2) {
          grad.addColorStop(0, '#f8f4e6');
          grad.addColorStop(1, '#cfd8d4');
        } else if (f === 3) {
          grad.addColorStop(0, '#23292d');
          grad.addColorStop(1, '#0b0f11');
        } else {
          grad.addColorStop(0, '#2a3237');
          grad.addColorStop(0.45, '#171d21');
          grad.addColorStop(1, '#0a0e10');
        }
        g.fillStyle = grad;
        g.fillRect(0, 0, 128, 128);

        if (f !== 3) {
          for (let i = 0; i < 5; i++) {
            const x = 10 + i * 26;
            const w = 4 + (i % 2) * 3;
            const glow = g.createRadialGradient(x + w / 2, 34, 0, x + w / 2, 34, 26);
            glow.addColorStop(0, 'rgba(255,246,222,0.85)');
            glow.addColorStop(1, 'rgba(255,246,222,0)');
            g.fillStyle = glow;
            g.fillRect(0, 0, 128, 90);
            g.fillStyle = '#fff6e0';
            g.fillRect(x, 32, w, 40);
          }
          g.fillStyle = 'rgba(46,230,168,0.16)';
          g.fillRect(0, 92, 128, 3);
          for (let i = 0; i < 26; i++) {
            g.fillStyle = 'rgba(255,214,150,' + (0.1 + Math.random() * 0.2).toFixed(3) + ')';
            g.beginPath();
            g.arc(Math.random() * 128, 100 + Math.random() * 26, 1 + Math.random() * 3, 0, Math.PI * 2);
            g.fill();
          }
        }
        faces.push(c);
      }
      const cube = new THREE.CubeTexture(faces);
      cube.needsUpdate = true;
      cube.encoding = THREE.sRGBEncoding;
      cube.mapping = THREE.CubeReflectionMapping;
      return cube;
    });
  };

  tex.screen = function (drawFn) {
    const c = canvas(512, 820);
    const ctx = c.getContext('2d');
    const t = texture(c);
    const api = {
      texture: t,
      state: null,
      data: null,
      draw: function (state, data, time) {
        api.state = state;
        if (data) api.data = data;
        ctx.clearRect(0, 0, 512, 820);
        drawFn(ctx, 512, 820, state, api.data, time || 0);
        t.needsUpdate = true;
      },
    };
    api.draw('idle');
    return api;
  };
})();
