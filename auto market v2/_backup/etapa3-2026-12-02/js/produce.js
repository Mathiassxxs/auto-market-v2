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

  AM.buildProduce = function (scene) {
    const rnd = seeded(77123);
    const wood = new THREE.MeshStandardMaterial({ map: AM.tex.wood(), roughness: 0.78, metalness: 0.02 });
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.82 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x39424a, roughness: 0.42, metalness: 0.6 });

    const crateGeo = new THREE.BoxGeometry(1, 1, 1);
    const crateMat = new THREE.MeshStandardMaterial({ map: AM.tex.wood(), roughness: 0.82, metalness: 0.02 });
    const crates = [];
    const rims = [];
    const signs = {};
    const fruits = {};
    const stems = [];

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
      if (!fruits[type]) fruits[type] = { list: [] };
      return fruits[type];
    }

    function addRound(type, crate, color, radius, opts) {
      opts = opts || {};
      const cols = opts.cols || 4;
      const rows = opts.rows || 3;
      const layers = opts.layers === undefined ? 2 : opts.layers;
      const p = pool(type);
      for (let layer = 0; layer < layers; layer++) {
        const off = layer % 2 ? 0.5 : 0;
        const shrink = layer ? 0.86 : 1;
        for (let ix = 0; ix < cols - layer; ix++) {
          for (let iz = 0; iz < rows - layer; iz++) {
            if (layer && rnd() < 0.22) continue;
            const gx = (ix - (cols - layer - 1) / 2) * (crate.iw / cols) * 1.02 + off * 0.02;
            const gz = (iz - (rows - layer - 1) / 2) * (crate.id / rows) * 1.02 + off * 0.02;
            const jx = (rnd() - 0.5) * 0.018;
            const jz = (rnd() - 0.5) * 0.018;
            const sc = radius * (0.9 + rnd() * 0.22) * (opts.scale || 1);
            const shade = 0.9 + rnd() * 0.2;
            p.list.push({
              x: crate.x + gx + jx,
              y: crate.top + sc * (layer ? 1.35 : 0.82) * (opts.squash || 1),
              z: crate.z + gz + jz,
              sx: sc, sy: sc * (opts.squash || 1) * (0.92 + rnd() * 0.12), sz: sc,
              rx: (rnd() - 0.5) * 0.5,
              ry: rnd() * Math.PI * 2,
              rz: (rnd() - 0.5) * 0.5,
              color: shadeColor(color, shade),
            });
          }
        }
      }
    }

    function shadeColor(hex, f) {
      const c = new THREE.Color(hex);
      c.multiplyScalar(f);
      return c.getHex();
    }

    function addStem(x, y, z, scale) {
      stems.push({
        x, y, z,
        sx: scale, sy: scale, sz: scale,
        rx: 0, ry: 0, rz: (rnd() - 0.5) * 0.4,
        color: 0x5d4322,
      });
    }

    function addBanana(crate) {
      const p = pool('banana');
      for (let i = 0; i < 7; i++) {
        const sc = 0.16 + rnd() * 0.05;
        p.list.push({
          x: crate.x + (rnd() - 0.5) * crate.iw * 0.8,
          y: crate.top + 0.02 + (i > 4 ? 0.02 : 0),
          z: crate.z + (rnd() - 0.5) * crate.id * 0.7,
          sx: sc, sy: sc, sz: sc,
          rx: (rnd() - 0.5) * 0.3,
          ry: rnd() * Math.PI * 2,
          rz: (rnd() - 0.5) * 0.25,
          color: shadeColor(0xe8c33a, 0.86 + rnd() * 0.22),
        });
      }
    }

    function addCarrot(crate) {
      const p = pool('cenoura');
      for (let i = 0; i < 13; i++) {
        const sc = 0.85 + rnd() * 0.25;
        p.list.push({
          x: crate.x + (rnd() - 0.5) * crate.iw * 0.82,
          y: crate.top + 0.022,
          z: crate.z + (rnd() - 0.5) * crate.id * 0.72,
          sx: 0.028 * sc, sy: 0.13 * sc, sz: 0.028 * sc,
          rx: Math.PI / 2 + (rnd() - 0.5) * 0.25,
          ry: rnd() * Math.PI,
          rz: (rnd() - 0.5) * 0.4,
          color: shadeColor(0xd97a12, 0.88 + rnd() * 0.2),
        });
      }
    }

    function addLettuce(crate) {
      const p = pool('alface');
      for (let i = 0; i < 7; i++) {
        const sc = 0.075 + rnd() * 0.022;
        p.list.push({
          x: crate.x + (rnd() - 0.5) * crate.iw * 0.7,
          y: crate.top + sc * 0.8 + (i > 3 ? sc * 0.8 : 0),
          z: crate.z + (rnd() - 0.5) * crate.id * 0.66,
          sx: sc, sy: sc * (0.7 + rnd() * 0.2), sz: sc,
          rx: (rnd() - 0.5) * 0.6,
          ry: rnd() * Math.PI * 2,
          rz: (rnd() - 0.5) * 0.6,
          color: shadeColor(0x4f8f3a, 0.82 + rnd() * 0.3),
        });
      }
    }

    function addGrapes(crate) {
      const p = pool('uva');
      const clusters = 4;
      for (let c = 0; c < clusters; c++) {
        const cx = crate.x + (c % 2 ? 0.1 : -0.1) + (rnd() - 0.5) * 0.04;
        const cz = crate.z + (c > 1 ? 0.07 : -0.07) + (rnd() - 0.5) * 0.04;
        for (let b = 0; b < 7; b++) {
          const ang = (b / 7) * Math.PI * 2;
          const ring = b === 0 ? 0 : 0.014 + (b % 3) * 0.006;
          p.list.push({
            x: cx + Math.cos(ang) * ring,
            y: crate.top + 0.024 + (b === 0 ? 0.024 : b % 2 ? 0.012 : 0),
            z: cz + Math.sin(ang) * ring,
            sx: 0.013, sy: 0.013, sz: 0.013,
            rx: 0, ry: 0, rz: 0,
            color: shadeColor(0x6a3f7a, 0.85 + rnd() * 0.3),
          });
        }
      }
    }

    function addFruitCrate(crate) {
      crates.push({
        x: crate.x, y: crate.top - 0.1, z: crate.z,
        sx: crate.w, sy: 0.2, sz: crate.d,
      });
      const hw = crate.w / 2;
      const hd = crate.d / 2;
      [[0, -hd, crate.w, 0.03], [0, hd, crate.w, 0.03], [-hw, 0, 0.03, crate.d], [hw, 0, 0.03, crate.d]].forEach(([ox, oz, w, d]) => {
        rims.push({ x: crate.x + ox, y: crate.top + 0.01, z: crate.z + oz, sx: w, sy: 0.035, sz: d, color: 0xffffff });
      });

      if (crate.fruit === 'banana') addBanana(crate);
      else if (crate.fruit === 'cenoura') addCarrot(crate);
      else if (crate.fruit === 'alface') addLettuce(crate);
      else if (crate.fruit === 'uva') addGrapes(crate);
      else {
        const conf = {
          maca: [FRUIT.maca.color, 0.052, { cols: 5, rows: 4, layers: 2 }],
          macaVerde: [FRUIT.macaVerde.color, 0.052, { cols: 5, rows: 4, layers: 2 }],
          laranja: [FRUIT.laranja.color, 0.054, { cols: 5, rows: 4, layers: 2 }],
          tomate: [FRUIT.tomate.color, 0.048, { cols: 5, rows: 4, layers: 2, squash: 0.92 }],
          limao: [FRUIT.limao.color, 0.05, { cols: 5, rows: 4, layers: 2, squash: 0.85 }],
          batata: [FRUIT.batata.color, 0.05, { cols: 5, rows: 4, layers: 2, squash: 0.8 }],
        }[crate.fruit];
        addRound(crate.fruit, crate, conf[0], conf[1], conf[2]);
        if (crate.fruit === 'maca' || crate.fruit === 'macaVerde' || crate.fruit === 'tomate') {
          const p = pool(crate.fruit);
          const added = p.list.slice(-18);
          added.forEach((it) => {
            if (rnd() < 0.7) {
              addStem(it.x, it.y + it.sy * 0.82, it.z, 0.8 + rnd() * 0.5);
            }
          });
        }
      }

      if (crate.sign) {
        if (!signs[crate.fruit]) signs[crate.fruit] = [];
        signs[crate.fruit].push({ x: crate.x, y: crate.top - 0.085, z: crate.z + crate.d / 2 + 0.02 });
      }
    }

    function makeCrateSet(cx, cz, top, rows, types) {
      const w = 0.5;
      const d = 0.36;
      const iw = 0.41;
      const id = 0.29;
      rows.forEach((dz, row) => {
        types[row].forEach((type, col) => {
          addFruitCrate({
            x: cx + (col - 1) * (w + 0.04),
            z: cz + dz,
            top: top,
            w: w, d: d, iw: iw, id: id,
            fruit: type,
            sign: row === 0,
          });
        });
      });
    }

    function table(cx, cz) {
      const top = 0.735;
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.07, 0.94), wood);
      box.position.set(cx, top, cz);
      box.castShadow = true;
      box.receiveShadow = true;
      scene.add(box);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.035, 0.98), woodDark);
      trim.position.set(cx, top - 0.045, cz);
      trim.castShadow = true;
      scene.add(trim);
      [[-0.8, -0.38], [0.8, -0.38], [-0.8, 0.38], [0.8, 0.38]].forEach(([ox, oz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.74, 0.055), steel);
        leg.position.set(cx + ox, 0.37, cz + oz);
        leg.castShadow = true;
        scene.add(leg);
      });
      return top + 0.035;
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
      makeCrateSet(disp.cx, disp.cz, surface + 0.2, [0.2, -0.2], [disp.rows.slice(0, 3), disp.rows.slice(3, 6)]);
      pendant(disp.cx, disp.cz + 0.9);
    });

    /* ilha de frescos no fundo */
    const counterTop = 0.77;
    const base = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.74, 0.9), woodDark);
    base.position.set(0, 0.37, -12.3);
    base.receiveShadow = true;
    scene.add(base);
    const top = new THREE.Mesh(new THREE.BoxGeometry(8.06, 0.08, 0.96), wood);
    top.position.set(0, counterTop, -12.3);
    top.castShadow = true;
    top.receiveShadow = true;
    scene.add(top);
    const counterTypes = ['maca', 'laranja', 'tomate', 'banana', 'limao', 'uva', 'macaVerde', 'cenoura'];
    for (let i = 0; i < 8; i++) {
      addFruitCrate({
        x: -3.4 + i * 0.97,
        z: -12.3,
        top: counterTop + 0.04 + 0.2,
        w: 0.5, d: 0.36, iw: 0.41, id: 0.29,
        fruit: counterTypes[i],
        sign: true,
      });
    }

    /* meshes instanciados */
    const crateMesh = instanced(crateGeo, crateMat, crates.map((c) => ({
      x: c.x, y: c.y, z: c.z, sx: c.sx, sy: c.sy, sz: c.sz, color: 0xffffff,
    })));
    if (crateMesh) crateMesh.receiveShadow = true;
    instanced(crateGeo, new THREE.MeshStandardMaterial({ color: 0xd8b98d, roughness: 0.8 }), rims, false);

    const fruitGeo = {
      maca: new THREE.SphereGeometry(1, 16, 12),
      macaVerde: new THREE.SphereGeometry(1, 16, 12),
      laranja: new THREE.SphereGeometry(1, 16, 12),
      tomate: new THREE.SphereGeometry(1, 16, 12),
      limao: new THREE.SphereGeometry(1, 14, 10),
      batata: new THREE.IcosahedronGeometry(1, 1),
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
      alface: new THREE.IcosahedronGeometry(1, 1),
    };

    const fruitMat = {};
    Object.keys(fruitGeo).forEach((type) => {
      const map = type === 'laranja' ? AM.tex.orangeSkin() : type === 'maca' || type === 'macaVerde' ? AM.tex.appleSkin() : null;
      fruitMat[type] = new THREE.MeshStandardMaterial({
        color: 0xffffff, map, roughness: type === 'uva' ? 0.4 : 0.55, metalness: 0.02,
        envMapIntensity: 0.45,
      });
      instanced(fruitGeo[type], fruitMat[type], fruits[type] ? fruits[type].list : []);
    });

    const stemGeo = new THREE.CylinderGeometry(0.012, 0.016, 0.05, 5);
    instanced(stemGeo, new THREE.MeshStandardMaterial({ color: 0x6a4a26, roughness: 0.8 }), stems, false);

    Object.keys(signs).forEach((type) => {
      const info = FRUIT[type];
      const tex = AM.tex.crateSign(info.label, info.price);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.05 });
      const geo = new THREE.PlaneGeometry(0.36, 0.21);
      const list = signs[type].map((s) => ({
        x: s.x, y: s.y, z: s.z,
        sx: 1, sy: 1, sz: 1,
        rx: 0, ry: 0, rz: 0,
        color: 0xffffff,
      }));
      instanced(geo, mat, list, false);
    });

    /* luzes quentes sobre o hortifrúti */
    [[-7.2, -10.2], [-2.4, -10.2], [1.8, -10.2]].forEach(([x, z]) => {
      const spot = new THREE.SpotLight(0xffd9a0, 0.5, 7.5, 0.75, 0.65, 1.4);
      spot.position.set(x, 3.0, z + 1.0);
      spot.target.position.set(x, 0.8, z);
      scene.add(spot);
      scene.add(spot.target);
    });
  };
})();
