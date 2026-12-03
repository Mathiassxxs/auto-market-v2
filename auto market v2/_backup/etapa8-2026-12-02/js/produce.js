(function () {
  const AM = (window.AM = window.AM || {});

  const FRUIT = {
    maca: { label: 'MAÇÃ FUJI', price: 'R$ 9,90/kg', color: 0xb52d2a },
    macaVerde: { label: 'MAÇÃ VERDE', price: 'R$ 10,50/kg', color: 0x7fae3f },
    laranja: { label: 'LARANJA PERA', price: 'R$ 6,49/kg', color: 0xe07a24 },
    banana: { label: 'BANANA PRATA', price: 'R$ 5,99/kg', color: 0xe8c33a },
    tomate: { label: 'TOMATE ITALIANO', price: 'R$ 8,49/kg', color: 0xc23b2a },
    cenoura: { label: 'CENOURA', price: 'R$ 4,99/kg', color: 0xd97a12 },
    alface: { label: 'ALFACE CRESPA', price: 'R$ 3,49/un', color: 0x4f8f3a },
    limao: { label: 'LIMÃO TAITI', price: 'R$ 7,29/kg', color: 0xd7c93a },
    batata: { label: 'BATATA LAVADA', price: 'R$ 5,49/kg', color: 0x9b7648 },
    uva: { label: 'UVA NIÁGARA', price: 'R$ 12,90/kg', color: 0x6a3f7a },
  };

  const ROUND = {
    maca: { color: FRUIT.maca.color, r: 0.05, sy: 1.45, mapped: true },
    macaVerde: { color: FRUIT.macaVerde.color, r: 0.05, sy: 1.45, mapped: true },
    laranja: { color: FRUIT.laranja.color, r: 0.052, sy: 1.55, mapped: true },
    tomate: { color: FRUIT.tomate.color, r: 0.048, sy: 1.28, mapped: false },
    limao: { color: FRUIT.limao.color, r: 0.045, sy: 1.8, mapped: true },
    batata: { color: FRUIT.batata.color, r: 0.055, sy: 1.35, mapped: true },
  };

  const PROFILE = {
    maca: [
      [0, -0.42], [0.08, -0.46], [0.2, -0.49], [0.33, -0.47], [0.43, -0.4],
      [0.49, -0.28], [0.51, -0.12], [0.5, 0.03], [0.46, 0.18], [0.39, 0.3],
      [0.3, 0.4], [0.2, 0.46], [0.11, 0.48], [0.05, 0.45], [0, 0.43],
    ],
    laranja: [
      [0, -0.44], [0.16, -0.48], [0.32, -0.46], [0.44, -0.38], [0.5, -0.24],
      [0.51, -0.05], [0.49, 0.14], [0.42, 0.3], [0.31, 0.41], [0.17, 0.47], [0, 0.48],
    ],
    tomate: [
      [0, -0.34], [0.16, -0.37], [0.3, -0.38], [0.42, -0.33], [0.48, -0.22],
      [0.5, -0.06], [0.47, 0.1], [0.4, 0.24], [0.29, 0.33], [0.14, 0.37], [0.05, 0.35], [0, 0.34],
    ],
    limao: [
      [0, -0.5], [0.05, -0.44], [0.14, -0.34], [0.24, -0.18], [0.31, 0],
      [0.33, 0.12], [0.29, 0.26], [0.2, 0.38], [0.08, 0.47], [0, 0.5],
    ],
  };

  function seeded(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function latheFruit(points) {
    const g = new THREE.LatheGeometry(points.map((p) => new THREE.Vector2(p[0], p[1])), 20);
    g.scale(1.96, 1, 1.96);
    return g;
  }

  function lumpySphere(detail, amp, freq) {
    const g = new THREE.IcosahedronGeometry(1, detail);
    const pos = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const wave = Math.sin(v.x * freq + 1.3) * Math.sin(v.y * freq * 0.83 + 0.7) * Math.cos(v.z * freq * 0.91);
      v.multiplyScalar(1 + amp * wave);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }

  function lettuceGeo() {
    const g = new THREE.SphereGeometry(1, 18, 13);
    const pos = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = v.clone().normalize();
      const wave = Math.sin(Math.atan2(n.z, n.x) * 6) * Math.sin(n.y * 7 + 0.6);
      v.multiplyScalar(1 + 0.11 * wave);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }

  AM.buildProduce = function (scene) {
    const rnd = seeded(77123);
    const wood = new THREE.MeshStandardMaterial({ map: AM.tex.wood(), roughness: 0.8, metalness: 0.02 });
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.82 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x39424a, roughness: 0.42, metalness: 0.6 });

    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const crateParts = [];
    const signLists = {};
    const pinParts = [];
    const pools = {};
    const stems = [];
    const calyxes = [];

    function instanced(geo, mat, list, cast) {
      if (!list.length) return null;
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const p = new THREE.Vector3();
      const s = new THREE.Vector3();
      const e = new THREE.Euler();
      list.forEach((it, i) => {
        e.set(it.rx || 0, it.ry || 0, it.rz || 0);
        q.setFromEuler(e);
        p.set(it.x, it.y, it.z);
        s.set(it.sx, it.sy, it.sz);
        m.compose(p, q, s);
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, new THREE.Color(it.color));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.castShadow = cast !== false;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    }

    function pool(type) {
      if (!pools[type]) pools[type] = { list: [] };
      return pools[type];
    }

    function shadeColor(hex, f) {
      const c = new THREE.Color(hex);
      c.multiplyScalar(f);
      return c.getHex();
    }

    function fruitColor(hex, f) {
      const c = new THREE.Color(hex).convertSRGBToLinear();
      c.multiplyScalar(f);
      return c.getHex();
    }

    /* ---------- caixote de madeira ---------- */
    function crateFrame(crate) {
      const { x, z, base, w, d } = crate;
      const h = 0.125;
      const tone = () => shadeColor(0xffffff, 0.82 + rnd() * 0.22);
      const push = (px, py, pz, sx, sy, sz) => {
        crateParts.push({ x: px, y: py, z: pz, sx, sy, sz, color: tone() });
      };

      push(x, base + 0.012, z, w - 0.02, 0.024, d - 0.02);
      const post = 0.036;
      [-1, 1].forEach((sx) => {
        [-1, 1].forEach((sz) => {
          push(x + sx * (w / 2 - post / 2), base + h / 2, z + sz * (d / 2 - post / 2), post, h, post);
        });
      });
      [0.032, 0.074, 0.112].forEach((yy) => {
        [-1, 1].forEach((sz) => push(x, base + yy, z + sz * (d / 2 - 0.007), w - 0.03, 0.028, 0.013));
      });
      [0.05, 0.098].forEach((yy) => {
        [-1, 1].forEach((sx) => push(x + sx * (w / 2 - 0.007), base + yy, z, 0.013, 0.028, d - 0.09));
      });
      [-1, 1].forEach((sz) => push(x, base + h + 0.006, z + sz * (d / 2 - 0.008), w + 0.012, 0.022, 0.026));
      [-1, 1].forEach((sx) => push(x + sx * (w / 2 - 0.008), base + h + 0.006, z, 0.026, 0.022, d - 0.06));
    }

    /* ---------- frutas ---------- */
    function addRound(type, crate) {
      const conf = ROUND[type];
      const p = pool(type);
      const cols = 5;
      const rows = 4;
      for (let layer = 0; layer < 2; layer++) {
        const nc = cols - layer;
        const nr = rows - layer;
        for (let ix = 0; ix < nc; ix++) {
          for (let iz = 0; iz < nr; iz++) {
            if (rnd() < (layer ? 0.16 : 0.07)) continue;
            const gx = (ix - (nc - 1) / 2) * (crate.iw / cols);
            const gz = (iz - (nr - 1) / 2) * (crate.id / rows);
            const sc = conf.r * (0.88 + rnd() * 0.24);
            const sy = sc * conf.sy * (0.93 + rnd() * 0.14);
            const sx = sc * (0.9 + rnd() * 0.18);
            const sz = sc * (0.9 + rnd() * 0.18);
            const it = {
              x: crate.x + gx + (rnd() - 0.5) * 0.014,
              y: crate.base + 0.02 + sy * (layer ? 1.42 : 0.72),
              z: crate.z + gz + (rnd() - 0.5) * 0.014,
              sx, sy, sz,
              rx: (rnd() - 0.5) * 0.4,
              ry: rnd() * Math.PI * 2,
              rz: (rnd() - 0.5) * 0.4,
              color: fruitColor(conf.color, 0.86 + rnd() * 0.24),
            };
            p.list.push(it);

            if ((type === 'maca' || type === 'macaVerde') && rnd() < 0.62) {
              stems.push({
                x: it.x + (rnd() - 0.5) * 0.01,
                y: it.y + sy * 0.42,
                z: it.z + (rnd() - 0.5) * 0.01,
                sx: 0.7 + rnd() * 0.5, sy: 0.7 + rnd() * 0.5, sz: 0.7 + rnd() * 0.5,
                rx: (rnd() - 0.5) * 0.3, ry: rnd() * Math.PI * 2, rz: (rnd() - 0.5) * 0.3,
                color: fruitColor(0x5d4322, 0.9 + rnd() * 0.2),
              });
            }
            if (type === 'tomate' && rnd() < 0.72) {
              calyxes.push({
                x: it.x + (rnd() - 0.5) * 0.006,
                y: it.y + sy * 0.33,
                z: it.z + (rnd() - 0.5) * 0.006,
                sx: sc * 0.62, sy: 0.004, sz: sc * 0.62,
                rx: 0, ry: rnd() * Math.PI, rz: 0,
                color: fruitColor(0x4a7a32, 0.86 + rnd() * 0.24),
              });
            }
          }
        }
      }
    }

    function addBanana(crate) {
      const p = pool('banana');
      for (let i = 0; i < 8; i++) {
        const sc = 0.15 + rnd() * 0.05;
        p.list.push({
          x: crate.x + (rnd() - 0.5) * crate.iw * 0.82,
          y: crate.base + 0.045 + (i > 4 ? 0.026 : 0) + rnd() * 0.006,
          z: crate.z + (rnd() - 0.5) * crate.id * 0.7,
          sx: sc, sy: sc * 1.1, sz: sc,
          rx: (rnd() - 0.5) * 0.28,
          ry: rnd() * Math.PI * 2,
          rz: (rnd() - 0.5) * 0.22,
          color: fruitColor(0xe8c33a, 0.86 + rnd() * 0.24),
        });
      }
    }

    function addCarrot(crate) {
      const p = pool('cenoura');
      for (let i = 0; i < 16; i++) {
        const sc = 0.82 + rnd() * 0.3;
        p.list.push({
          x: crate.x + (rnd() - 0.5) * crate.iw * 0.86,
          y: crate.base + 0.04 + (i > 8 ? 0.02 : 0),
          z: crate.z + (rnd() - 0.5) * crate.id * 0.78,
          sx: 0.028 * sc, sy: 0.13 * sc, sz: 0.028 * sc,
          rx: Math.PI / 2 + (rnd() - 0.5) * 0.32,
          ry: rnd() * Math.PI,
          rz: (rnd() - 0.5) * 0.5,
          color: fruitColor(0xd97a12, 0.86 + rnd() * 0.22),
        });
      }
    }

    function addLettuce(crate) {
      const p = pool('alface');
      for (let i = 0; i < 6; i++) {
        const sc = 0.07 + rnd() * 0.022;
        p.list.push({
          x: crate.x + (rnd() - 0.5) * crate.iw * 0.66,
          y: crate.base + 0.045 + sc * 0.42 + (i > 3 ? sc * 0.6 : 0),
          z: crate.z + (rnd() - 0.5) * crate.id * 0.62,
          sx: sc * (1 + rnd() * 0.15), sy: sc * (0.62 + rnd() * 0.16), sz: sc,
          rx: (rnd() - 0.5) * 0.35,
          ry: rnd() * Math.PI * 2,
          rz: (rnd() - 0.5) * 0.35,
          color: fruitColor(0x4f8f3a, 0.8 + rnd() * 0.32),
        });
      }
    }

    function addGrapes(crate) {
      const p = pool('uva');
      for (let c = 0; c < 4; c++) {
        const cx = crate.x + (c % 2 ? 0.11 : -0.11) + (rnd() - 0.5) * 0.04;
        const cz = crate.z + (c > 1 ? 0.075 : -0.075) + (rnd() - 0.5) * 0.04;
        for (let b = 0; b < 8; b++) {
          const ang = (b / 7) * Math.PI * 2;
          const ring = b === 0 ? 0 : 0.014 + (b % 3) * 0.007;
          p.list.push({
            x: cx + Math.cos(ang) * ring,
            y: crate.base + 0.045 + (b === 0 ? 0.028 : b % 2 ? 0.014 : 0),
            z: cz + Math.sin(ang) * ring,
            sx: 0.0135, sy: 0.0135, sz: 0.0135,
            rx: 0, ry: 0, rz: 0,
            color: fruitColor(0x6a3f7a, 0.82 + rnd() * 0.34),
          });
        }
      }
    }

    function addFruitCrate(crate) {
      crateFrame(crate);
      if (crate.fruit === 'banana') addBanana(crate);
      else if (crate.fruit === 'cenoura') addCarrot(crate);
      else if (crate.fruit === 'alface') addLettuce(crate);
      else if (crate.fruit === 'uva') addGrapes(crate);
      else addRound(crate.fruit, crate);

      if (crate.sign) {
        if (!signLists[crate.fruit]) signLists[crate.fruit] = [];
        const raised = crate.sign === 'raised';
        const sy = crate.base + (raised ? 0.245 : 0.1);
        const sz = crate.z + crate.d / 2 + 0.016;
        signLists[crate.fruit].push({
          x: crate.x, y: sy, z: sz,
          sx: 1, sy: 1, sz: 1,
          rx: raised ? 0.03 : 0.07,
          ry: 0, rz: 0,
          color: 0xffffff,
        });
        if (raised) {
          pinParts.push({
            x: crate.x, y: crate.base + 0.19, z: sz,
            sx: 0.008, sy: 0.13, sz: 0.008,
            color: 0x2b2f33,
          });
        }
      }
    }

    const crateTemplate = { w: 0.5, d: 0.36, iw: 0.41, id: 0.28 };

    function crate(type, x, base, z, sign) {
      addFruitCrate(Object.assign({ x, base, z, fruit: type, sign }, crateTemplate));
    }

    /* ---------- mesas ---------- */
    function boxMesh(w, h, d, x, y, z, mat, cast) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = cast !== false;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    }

    function table(cx, cz) {
      const surface = 0.79;
      boxMesh(1.9, 0.07, 0.98, cx, 0.755, cz, wood);
      boxMesh(1.84, 0.09, 0.9, cx, 0.7, cz, woodDark);
      boxMesh(1.66, 0.03, 0.78, cx, 0.24, cz, woodDark);
      [-1, 1].forEach((sx) => {
        [-1, 1].forEach((sz) => {
          boxMesh(0.055, 0.72, 0.055, cx + sx * 0.87, 0.37, cz + sz * 0.42, steel);
        });
      });
      return surface;
    }

    function pendant(x, z) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.7, 6), steel);
      cord.position.set(x, 3.5, z);
      scene.add(cord);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.2, 20, 1, true), steel);
      shade.position.set(x, 3.1, z);
      shade.castShadow = true;
      scene.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffe6b8 }));
      bulb.position.set(x, 3.02, z);
      scene.add(bulb);
    }

    const displays = [
      { cx: -7.2, cz: -10.5, rows: ['maca', 'macaVerde', 'banana', 'laranja', 'limao', 'tomate'] },
      { cx: -2.4, cz: -10.5, rows: ['tomate', 'cenoura', 'alface', 'laranja', 'batata', 'uva'] },
      { cx: 1.8, cz: -10.5, rows: ['limao', 'uva', 'batata', 'maca', 'cenoura', 'alface'] },
    ];

    displays.forEach((disp) => {
      const surface = table(disp.cx, disp.cz);
      boxMesh(1.9, 0.14, 0.44, disp.cx, surface + 0.07, disp.cz - 0.21, woodDark);
      boxMesh(1.9, 0.024, 0.024, disp.cx, surface + 0.136, disp.cz + 0.01, wood);
      disp.rows.slice(0, 3).forEach((type, col) => {
        crate(type, disp.cx + (col - 1) * 0.54, surface, disp.cz + 0.2, 'stand');
      });
      disp.rows.slice(3, 6).forEach((type, col) => {
        crate(type, disp.cx + (col - 1) * 0.54, surface + 0.14, disp.cz - 0.2, 'raised');
      });
      pendant(disp.cx, disp.cz + 0.9);
    });

    /* ---------- ilha de frescos no fundo ---------- */
    const counterTop = 0.81;
    boxMesh(8.0, 0.72, 0.9, 0, 0.37, -12.3, woodDark);
    boxMesh(7.94, 0.1, 0.86, 0, 0.08, -12.3, woodDark, false);
    boxMesh(8.06, 0.08, 0.96, 0, counterTop - 0.04, -12.3, wood);
    boxMesh(8.06, 0.03, 0.03, 0, counterTop - 0.005, -11.84, wood);
    const counterTypes = ['maca', 'laranja', 'tomate', 'banana', 'limao', 'uva', 'macaVerde', 'cenoura'];
    for (let i = 0; i < 8; i++) {
      crate(counterTypes[i], -2.17 + i * 0.62, counterTop, -12.3, 'stand');
    }

    /* ---------- meshes instanciados ---------- */
    const crateMesh = instanced(unitBox, wood, crateParts, true);
    if (crateMesh) crateMesh.receiveShadow = true;
    instanced(unitBox, new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: 0.5, metalness: 0.4 }), pinParts, false);

    const fruitGeo = {
      maca: latheFruit(PROFILE.maca),
      macaVerde: latheFruit(PROFILE.maca),
      laranja: latheFruit(PROFILE.laranja),
      tomate: latheFruit(PROFILE.tomate),
      limao: latheFruit(PROFILE.limao),
      batata: lumpySphere(2, 0.07, 2.4),
      alface: lettuceGeo(),
      uva: new THREE.SphereGeometry(1, 10, 8),
      banana: (function () {
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(-0.5, 0, 0),
          new THREE.Vector3(0, 0.3, 0),
          new THREE.Vector3(0.5, 0, 0)
        );
        return new THREE.TubeGeometry(curve, 12, 0.13, 6, false);
      })(),
      cenoura: new THREE.ConeGeometry(1, 1, 12),
    };

    const fruitMaps = {
      maca: AM.tex.appleSkin(),
      macaVerde: AM.tex.appleSkin(),
      laranja: AM.tex.orangeSkin(),
      limao: AM.tex.lemonSkin(),
      batata: AM.tex.potatoSkin(),
    };

    Object.keys(fruitGeo).forEach((type) => {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: fruitMaps[type] || null,
        roughness: type === 'uva' ? 0.42 : 0.56,
        metalness: 0.02,
        envMapIntensity: 0.45,
      });
      instanced(fruitGeo[type], mat, pools[type] ? pools[type].list : []);
    });

    const stemGeo = new THREE.CylinderGeometry(0.012, 0.016, 0.05, 5);
    instanced(stemGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), stems, false);
    const calyxGeo = new THREE.CylinderGeometry(1, 1, 1, 5);
    instanced(calyxGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 }), calyxes, false);

    Object.keys(signLists).forEach((type) => {
      const info = FRUIT[type];
      const tex = AM.tex.crateSign(info.label, info.price);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.58, metalness: 0.04 });
      const geo = new THREE.PlaneGeometry(0.38, 0.215);
      instanced(geo, mat, signLists[type], false);
    });

    /* luzes quentes sobre o hortifrúti */
    [[-7.2, -10.2], [-2.4, -10.2], [1.8, -10.2]].forEach(([x, z]) => {
      const spot = new THREE.SpotLight(0xffd9a0, 0.55, 7.5, 0.8, 0.65, 1.4);
      spot.position.set(x, 3.0, z + 1.0);
      spot.target.position.set(x, 0.85, z);
      scene.add(spot);
      scene.add(spot.target);
    });
    [[-1.9, -11.9], [1.9, -11.9]].forEach(([x, z]) => {
      const light = new THREE.PointLight(0xffd9a8, 0.32, 6.5, 2);
      light.position.set(x, 2.7, z);
      scene.add(light);
    });
  };
})();
