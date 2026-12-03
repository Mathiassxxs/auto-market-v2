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
    const c = canvas(256, 256);
    const g = c.getContext('2d');
    g.fillStyle = '#23272b';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) {
      const a = Math.random() * 0.12;
      g.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
      g.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
    }
    const t = texture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 2);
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
    const c = canvas(1024, 512);
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#050a10');
    grad.addColorStop(0.62, '#0a1520');
    grad.addColorStop(1, '#0d1a22');
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 512);

    for (let i = 0; i < 70; i++) {
      const x = Math.random() * 1024;
      const y = 150 + Math.random() * 330;
      const r = 2 + Math.random() * 14;
      const warm = Math.random() > 0.55;
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, warm ? 'rgba(255,196,120,0.5)' : 'rgba(120,200,255,0.4)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }

    const bgrad = g.createLinearGradient(0, 400, 0, 512);
    bgrad.addColorStop(0, 'rgba(46,230,168,0)');
    bgrad.addColorStop(1, 'rgba(46,230,168,0.10)');
    g.fillStyle = bgrad;
    g.fillRect(0, 400, 1024, 112);

    return texture(c);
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
    g.fillStyle = 'rgba(46,230,168,0.8)';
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
      grad.addColorStop(0, mixColor(item.color, 0xffffff, 0.18));
      grad.addColorStop(0.55, base);
      grad.addColorStop(1, mixColor(item.color, 0x000000, 0.3));
      g.fillStyle = grad;
      g.fillRect(0, 0, 384, 256);

      g.globalAlpha = 0.1;
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.moveTo(384 - 40 - i * 58, 0);
        g.lineTo(384 - i * 58, 0);
        g.lineTo(384 - i * 58 - 62, 256);
        g.lineTo(384 - 40 - i * 58 - 62, 256);
        g.closePath();
        g.fill();
      }
      g.globalAlpha = 1;

      g.fillStyle = 'rgba(9,14,16,0.42)';
      g.fillRect(0, 0, 384, 42);
      g.fillStyle = lightBg ? '#f7fffc' : 'rgba(255,255,255,0.92)';
      g.font = '700 15px ' + FONT;
      g.fillText('AUTO MARKET', 18, 27);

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

      g.fillStyle = 'rgba(255,255,255,0.95)';
      roundRect(g, 16, 58, 352, 132, 14);
      g.fill();

      const name = item.name;
      const fs = name.length > 26 ? 22 : name.length > 19 ? 26 : 30;
      g.fillStyle = '#16211f';
      g.font = '800 ' + fs + 'px ' + FONT;
      let ly = 58 + 42;
      const words = name.split(' ');
      let line = '';
      for (const word of words) {
        const test = line ? line + ' ' + word : word;
        if (g.measureText(test).width > 316 && line) {
          g.fillText(line, 30, ly);
          line = word;
          ly += fs + 6;
        } else {
          line = test;
        }
      }
      if (line) g.fillText(line, 30, ly);

      g.fillStyle = '#0f7d5c';
      g.fillRect(30, 164, 46, 4);
      g.fillStyle = 'rgba(22,33,31,0.55)';
      g.font = '600 12px ' + FONT;
      g.fillText('qualidade automarket', 30, 182);

      g.fillStyle = 'rgba(9,14,16,0.5)';
      g.fillRect(0, 198, 384, 58);
      g.fillStyle = lightBg ? 'rgba(8,20,16,0.75)' : 'rgba(255,255,255,0.82)';
      for (let i = 0; i < 34; i++) {
        const bw = 1 + (i % 4);
        g.fillRect(18 + i * 7, 208, bw, 30);
      }
      g.font = '700 12px ' + FONT;
      g.textAlign = 'right';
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
      const c = canvas(256, 256);
      const g = c.getContext('2d');
      g.fillStyle = '#8a5c38';
      g.fillRect(0, 0, 256, 256);
      for (let p = 0; p < 4; p++) {
        const y = p * 64;
        g.fillStyle = p % 2 ? '#7d5232' : '#936441';
        g.fillRect(0, y, 256, 60);
        g.fillStyle = 'rgba(52,31,17,0.55)';
        g.fillRect(0, y + 60, 256, 4);
        for (let s = 0; s < 26; s++) {
          g.strokeStyle = 'rgba(60,36,20,' + (0.05 + Math.random() * 0.1).toFixed(3) + ')';
          g.lineWidth = 1;
          g.beginPath();
          const yy = y + 4 + Math.random() * 54;
          g.moveTo(0, yy);
          g.bezierCurveTo(80, yy + (Math.random() - 0.5) * 6, 170, yy + (Math.random() - 0.5) * 6, 256, yy);
          g.stroke();
        }
      }
      const t = texture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    });
  };

  tex.crateSign = function (title, price) {
    return cachedTex('crate:' + title + ':' + price, function () {
      const c = canvas(256, 150);
      const g = c.getContext('2d');
      g.fillStyle = '#0f1a16';
      roundRect(g, 2, 2, 252, 146, 10);
      g.fill();
      g.strokeStyle = 'rgba(46,230,168,0.5)';
      g.lineWidth = 2;
      roundRect(g, 2, 2, 252, 146, 10);
      g.stroke();
      g.fillStyle = '#f2fbf8';
      g.font = '800 30px ' + FONT;
      g.textAlign = 'center';
      g.fillText(title, 128, 60);
      g.fillStyle = '#2ee6a8';
      g.font = '800 28px ' + FONT;
      g.fillText(price, 128, 106);
      g.fillStyle = 'rgba(210,235,228,0.5)';
      g.font = '600 13px ' + FONT;
      g.fillText('HORTIFRUTI · POR KG', 128, 132);
      g.textAlign = 'left';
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
