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
    maca: { color: FRUIT.maca.color, r: 0.05, sy: 1.4 },
    macaVerde: { color: FRUIT.macaVerde.color, r: 0.05, sy: 1.4 },
    laranja: { color: FRUIT.laranja.color, r: 0.053, sy: 1.42 },
    tomate: { color: FRUIT.tomate.color, r: 0.046, sy: 1.18 },
    limao: { color: FRUIT.limao.color, r: 0.043, sy: 1.62 },
    batata: { color: FRUIT.batata.color, r: 0.056, sy: 1.22 },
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
    const g = new THREE.LatheGeometry(points.map((p) => new THREE.Vector2(p[0], p[1])), 18);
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
      v.multiplyScalar(1 + 0.14 * wave);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }

  function starGeo() {
    const shape = new THREE.Shape();
    const points = 5;
    for (let i = 0; i < points * 2; i++) {
      const ang = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      const rad = i % 2 ? 0.32 : 0.95;
      const x = Math.cos(ang) * rad;
      const y = Math.sin(ang) * rad;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    return g;
  }

  AM.buildProduce = function (scene) {
    const rnd = seeded(77123);

    const woodTex = AM.tex.wood().clone();
    woodTex.needsUpdate = true;
    woodTex.repeat.set(2.2, 1.1);
    const wood = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.76, metalness: 0.02 });
    const woodTop = new THREE.MeshStandardMaterial({ map: woodTex, color: 0xf0e2cd, roughness: 0.62, metalness: 0.02 });
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x4b3524, roughness: 0.78 });
    const jointMat = new THREE.MeshStandardMaterial({ color: 0x9a7f5d, roughness: 0.9 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x3a434a, roughness: 0.38, metalness: 0.62 });
    const graphite = new THREE.MeshStandardMaterial({ color: 0x222a2f, roughness: 0.5, metalness: 0.42 });
    const accent = new THREE.MeshStandardMaterial({ color: 0x27e0a3, roughness: 0.36, emissive: 0x0c5a41, emissiveIntensity: 0.45 });
    const kraftMat = new THREE.MeshStandardMaterial({ map: AM.tex.kraft(), roughness: 0.86, metalness: 0.01 });
    const stone = new THREE.MeshStandardMaterial({ color: 0xe8e2d5, roughness: 0.42, metalness: 0.04 });
    const warmGlow = new THREE.MeshBasicMaterial({ color: 0xffe9c4 });
    const screenMat = new THREE.MeshBasicMaterial({ color: 0x7dffce });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: AM.tex.leafSkin(), roughness: 0.6 });
    const speckleMat = new THREE.MeshStandardMaterial({ map: AM.tex.speckle(), roughness: 0.55, metalness: 0.02 });

    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const crateParts = [];
    const linerParts = [];
    const grooves = [];
    const signLists = {};
    const stems = [];
    const calyxes = [];
    const carrotTops = [];
    const pools = {};
    const chips = [];

    function instanced(geo, mat, list, cast) {
      if (!list.length) return null;
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const p = new THREE.Vector3();
      const s = new THREE.Vector3();
      const e = new THREE.Euler();
      const col = new THREE.Color();
      list.forEach((it, i) => {
        e.set(it.rx || 0, it.ry || 0, it.rz || 0);
        q.setFromEuler(e);
        p.set(it.x, it.y, it.z);
        s.set(it.sx, it.sy, it.sz);
        m.compose(p, q, s);
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, col.set(it.color === undefined ? 0xffffff : it.color));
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

    function boxMesh(w, h, d, x, y, z, mat, cast) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = cast !== false;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    }

    /* ---------- caixote de madeira com forro kraft ---------- */
    function crateFrame(crate) {
      const { x, z, base, w, d, h } = crate;
      const post = 0.034;
      const tone = () => shadeColor(0xffffff, 0.76 + rnd() * 0.26);
      const push = (px, py, pz, sx, sy, sz) => {
        crateParts.push({ x: px, y: py, z: pz, sx, sy, sz, color: tone() });
      };

      push(x, base + 0.012, z, w - 0.02, 0.024, d - 0.02);
      [-1, 1].forEach((sx) => {
        [-1, 1].forEach((sz) => {
          push(x + sx * (w / 2 - post / 2), base + h / 2, z + sz * (d / 2 - post / 2), post, h, post);
        });
      });
      [0.032, 0.08].forEach((yy) => {
        [-1, 1].forEach((sz) => push(x, base + yy, z + sz * (d / 2 - 0.007), w - 0.03, 0.03, 0.014));
      });
      [0.03, 0.072, 0.108].forEach((yy) => {
        [-1, 1].forEach((sx) => push(x + sx * (w / 2 - 0.007), base + yy, z, 0.014, 0.026, d - 0.07));
      });
      [-1, 1].forEach((sz) => push(x, base + h + 0.004, z + sz * (d / 2 - 0.008), w + 0.012, 0.024, 0.03));
      [-1, 1].forEach((sx) => push(x + sx * (w / 2 - 0.008), base + h + 0.004, z, 0.03, 0.024, d - 0.05));

      linerParts.push({
        x, y: base + 0.03, z, sx: w - 0.07, sy: 0.045, sz: d - 0.07,
        rx: 0, ry: 0, rz: 0, color: 0xffffff,
      });
    }

    /* ---------- frutas ---------- */
    function addRound(type, crate) {
      const conf = ROUND[type];
      const p = pool(type);
      const r = conf.r;
      for (let layer = 0; layer < 3; layer++) {
        const cols = 4 - layer;
        const rows = 3 - (layer > 0 ? 1 : 0);
        const stepX = crate.iw / cols;
        const stepZ = crate.id / rows;
        for (let ix = 0; ix < cols; ix++) {
          for (let iz = 0; iz < rows; iz++) {
            if (rnd() < (layer ? 0.16 : 0.05)) continue;
            const sc = r * (0.86 + rnd() * 0.28);
            const sy = sc * conf.sy * (0.92 + rnd() * 0.14);
            const sx = sc * (0.92 + rnd() * 0.14);
            const sz = sc * (0.92 + rnd() * 0.14);
            const gx = (ix + 0.5 - cols / 2) * stepX;
            const gz = (iz + 0.5 - rows / 2) * stepZ;
            const halfH = 0.47 * sy;
            const lift = layer === 0 ? halfH * 0.96 : layer === 1 ? halfH * 2.3 : halfH * 3.6;
            const it = {
              x: crate.x + gx + (rnd() - 0.5) * 0.012,
              y: crate.base + 0.052 + lift,
              z: crate.z + gz + (rnd() - 0.5) * 0.012,
              sx, sy, sz,
              rx: (rnd() - 0.5) * 0.5,
              ry: rnd() * Math.PI * 2,
              rz: (rnd() - 0.5) * 0.5,
              color: fruitColor(conf.color, 0.82 + rnd() * 0.3),
            };
            p.list.push(it);

            if ((type === 'maca' || type === 'macaVerde') && rnd() < 0.58) {
              stems.push({
                x: it.x + (rnd() - 0.5) * 0.012,
                y: it.y + halfH * 0.92,
                z: it.z + (rnd() - 0.5) * 0.012,
                sx: 0.7 + rnd() * 0.6, sy: 0.7 + rnd() * 0.6, sz: 0.7 + rnd() * 0.6,
                rx: (rnd() - 0.5) * 0.4, ry: rnd() * Math.PI * 2, rz: (rnd() - 0.5) * 0.4,
                color: fruitColor(0x5d4322, 0.9 + rnd() * 0.25),
              });
            }
            if (type === 'tomate' && rnd() < 0.7) {
              calyxes.push({
                x: it.x + (rnd() - 0.5) * 0.008,
                y: it.y + halfH * 0.9,
                z: it.z + (rnd() - 0.5) * 0.008,
                sx: sc * 0.78, sy: 0.22, sz: sc * 0.78,
                rx: 0, ry: rnd() * Math.PI * 2, rz: 0,
                color: fruitColor(0x4a7a32, 0.86 + rnd() * 0.24),
              });
            }
          }
        }
      }
    }

    function addBanana(crate) {
      const p = pool('banana');
      for (let bunch = 0; bunch < 5; bunch++) {
        const bx = crate.x + (bunch % 2 ? 0.1 : -0.1) + (rnd() - 0.5) * 0.03;
        const bz = crate.z + (bunch > 2 ? 0.075 : -0.07) + (rnd() - 0.5) * 0.03;
        const baseRot = rnd() * Math.PI * 2;
        const raised = bunch === 4 ? 0.045 : 0;
        for (let i = 0; i < 5; i++) {
          const spread = 0.02 + i * 0.006;
          p.list.push({
            x: bx + Math.cos(baseRot + i * 0.5) * spread,
            y: crate.base + 0.085 + raised + (i > 2 ? 0.018 : 0) + rnd() * 0.008,
            z: bz + Math.sin(baseRot + i * 0.5) * spread,
            sx: 0.19 + rnd() * 0.03,
            sy: 0.15 + rnd() * 0.03,
            sz: 0.15 + rnd() * 0.03,
            rx: 0,
            ry: baseRot + i * 0.45 + (rnd() - 0.5) * 0.2,
            rz: (rnd() - 0.5) * 0.16,
            color: fruitColor(0xe8c33a, 0.8 + rnd() * 0.32),
          });
        }
      }
    }

    function addCarrot(crate) {
      const p = pool('cenoura');
      for (let i = 0; i < 22; i++) {
        const sc = 0.8 + rnd() * 0.35;
        const len = 0.13 * sc;
        const cx = crate.x + (rnd() - 0.5) * crate.iw * 0.72;
        const cz = crate.z + (rnd() - 0.5) * crate.id * 0.62;
        const cy = crate.base + 0.058 + (i > 11 ? 0.042 : 0) + rnd() * 0.01;
        const yaw = rnd() * Math.PI;
        p.list.push({
          x: cx, y: cy, z: cz,
          sx: 0.024 * sc, sy: len, sz: 0.024 * sc,
          rx: 0, ry: yaw, rz: Math.PI / 2 + (rnd() - 0.5) * 0.4,
          color: fruitColor(0xd97a12, 0.82 + rnd() * 0.26),
        });
        if (rnd() < 0.55) {
          carrotTops.push({
            x: cx + Math.cos(yaw) * (len * 0.52),
            y: cy + 0.004,
            z: cz + Math.sin(yaw) * (len * 0.52),
            sx: 0.01, sy: 0.075 + rnd() * 0.03, sz: 0.01,
            rx: 0, ry: yaw, rz: Math.PI / 2 + (rnd() - 0.5) * 0.5,
            color: fruitColor(0x4f7f34, 0.8 + rnd() * 0.3),
          });
        }
      }
    }

    function addLettuce(crate) {
      const p = pool('alface');
      for (let i = 0; i < 7; i++) {
        const sc = 0.062 + rnd() * 0.026;
        p.list.push({
          x: crate.x + (rnd() - 0.5) * crate.iw * 0.58,
          y: crate.base + 0.04 + sc * 0.42 + (i > 3 ? sc * 0.62 : 0),
          z: crate.z + (rnd() - 0.5) * crate.id * 0.58,
          sx: sc * (1 + rnd() * 0.18),
          sy: sc * (0.6 + rnd() * 0.18),
          sz: sc * (0.94 + rnd() * 0.16),
          rx: (rnd() - 0.5) * 0.4,
          ry: rnd() * Math.PI * 2,
          rz: (rnd() - 0.5) * 0.4,
          color: fruitColor(0x4f8f3a, 0.72 + rnd() * 0.4),
        });
      }
    }

    function addGrapes(crate) {
      const p = pool('uva');
      for (let c = 0; c < 4; c++) {
        const cx = crate.x + (c % 2 ? 0.1 : -0.1) + (rnd() - 0.5) * 0.03;
        const cz = crate.z + (c > 1 ? 0.07 : -0.07) + (rnd() - 0.5) * 0.03;
        const levels = [
          { n: 1, y: 0.1, r: 0 },
          { n: 6, y: 0.078, r: 0.013 },
          { n: 8, y: 0.052, r: 0.02 },
          { n: 8, y: 0.028, r: 0.022 },
          { n: 6, y: 0.008, r: 0.018 },
        ];
        levels.forEach((lv) => {
          for (let b = 0; b < lv.n; b++) {
            const ang = (b / Math.max(1, lv.n)) * Math.PI * 2 + rnd() * 0.25;
            p.list.push({
              x: cx + Math.cos(ang) * lv.r,
              y: crate.base + 0.035 + lv.y,
              z: cz + Math.sin(ang) * lv.r,
              sx: 0.0115 + rnd() * 0.002,
              sy: 0.0125 + rnd() * 0.002,
              sz: 0.0115 + rnd() * 0.002,
              rx: rnd() * 0.4,
              ry: rnd() * Math.PI,
              rz: rnd() * 0.4,
              color: fruitColor(0x6a3f7a, 0.76 + rnd() * 0.38),
            });
          }
        });
        stems.push({
          x: cx, y: crate.base + 0.145, z: cz,
          sx: 1.1, sy: 1.1, sz: 1.1,
          rx: 0.2, ry: 0, rz: 0.15,
          color: fruitColor(0x6b5a34, 0.9),
        });
      }
    }

    function addFruitCrate(crate) {
      crateFrame(crate);
      if (crate.fruit === 'banana') addBanana(crate);
      else if (crate.fruit === 'cenoura') addCarrot(crate);
      else if (crate.fruit === 'alface') addLettuce(crate);
      else if (crate.fruit === 'uva') addGrapes(crate);
      else addRound(crate.fruit, crate);

      if (crate.sign !== false) {
        if (!signLists[crate.fruit]) signLists[crate.fruit] = [];
        const raised = crate.sign === 'raised';
        signLists[crate.fruit].push({
          x: crate.x,
          y: crate.base + (raised ? 0.235 : 0.19),
          z: crate.z + crate.d / 2 + 0.018,
          sx: 1, sy: 1, sz: 1,
          rx: -0.3,
          ry: 0, rz: 0,
          color: 0xffffff,
        });
        chips.push({
          x: crate.x,
          y: crate.base + (raised ? 0.16 : 0.115),
          z: crate.z + crate.d / 2 + 0.016,
          sx: 0.05, sy: 0.018, sz: 0.012,
          rx: 0, ry: 0, rz: 0,
          color: 0x2b2f33,
        });
      }
    }

    const crateTemplate = { w: 0.52, d: 0.36, h: 0.13, iw: 0.43, id: 0.29 };

    function crate(type, x, base, z, sign) {
      addFruitCrate(Object.assign({ x, base, z, fruit: type, sign }, crateTemplate));
    }

    /* ---------- mesas de feira ---------- */
    function table(cx, cz) {
      boxMesh(1.96, 0.06, 1.0, cx, 0.70, cz, woodTop);
      boxMesh(1.9, 0.56, 0.94, cx, 0.4, cz, wood);
      boxMesh(1.94, 0.05, 0.98, cx, 0.095, cz, graphite);
      boxMesh(1.9, 0.16, 0.4, cx, 0.81, cz - 0.28, wood);
      boxMesh(1.96, 0.014, 1.02, cx, 0.737, cz, stone, false);
      boxMesh(1.9, 0.018, 0.018, cx, 0.727, cz + 0.49, accent, false);
      boxMesh(1.9, 0.018, 0.018, cx, 0.727, cz - 0.49, accent, false);
      return 0.744;
    }

    const displays = [
      { cx: -7.2, cz: -10.05, front: ['maca', 'macaVerde', 'banana'], back: ['laranja', 'limao', 'tomate'] },
      { cx: -2.4, cz: -10.05, front: ['tomate', 'cenoura', 'alface'], back: ['laranja', 'batata', 'uva'] },
      { cx: 1.8, cz: -10.05, front: ['limao', 'uva', 'batata'], back: ['maca', 'cenoura', 'alface'] },
    ];

    displays.forEach((disp) => {
      const surface = table(disp.cx, disp.cz);
      disp.front.forEach((type, col) => {
        crate(type, disp.cx + (col - 1) * 0.62, surface, disp.cz + 0.22, 'stand');
      });
      disp.back.forEach((type, col) => {
        crate(type, disp.cx + (col - 1) * 0.62, surface + 0.146, disp.cz - 0.26, 'raised');
      });
    });

    /* ---------- balcão de frescos ---------- */
    const counterTop = 0.87;
    boxMesh(7.98, 0.72, 0.9, 0, 0.37, -12.3, graphite);
    boxMesh(7.86, 0.5, 0.04, 0, 0.4, -11.86, wood);
    boxMesh(7.98, 0.04, 0.04, 0, 0.08, -11.87, graphite, false);
    boxMesh(8.08, 0.07, 0.96, 0, 0.835, -12.3, stone);
    boxMesh(8.02, 0.02, 0.02, 0, 0.795, -11.84, accent, false);
    boxMesh(7.9, 0.02, 0.02, 0, 0.795, -12.76, accent, false);
    [0.18, 0.5, 0.82].forEach((y) => {
      boxMesh(7.9, 0.012, 0.84, 0, y, -12.3, woodDark, false);
    });

    /* painel de fundo claro atrás do balcão */
    boxMesh(7.92, 1.24, 0.03, 0, 1.52, -12.88, new THREE.MeshStandardMaterial({ color: 0xded0b6, roughness: 0.85 }));
    for (let i = 0; i < 14; i++) {
      grooves.push({ x: -3.74 + i * 0.57, y: 1.52, z: -12.863, sx: 0.008, sy: 1.2, sz: 0.004 });
    }

    const counterTypes = ['maca', 'laranja', 'tomate', 'banana', 'limao', 'uva', 'macaVerde', 'cenoura'];
    for (let i = 0; i < 8; i++) {
      crate(counterTypes[i], -2.17 + i * 0.62, counterTop, -12.3, 'stand');
    }

    /* balança e sacolas */
    boxMesh(0.36, 0.07, 0.42, -3.35, counterTop + 0.035, -12.18, graphite);
    boxMesh(0.34, 0.025, 0.38, -3.35, counterTop + 0.083, -12.18, steel);
    boxMesh(0.13, 0.2, 0.1, -3.35, counterTop + 0.19, -12.36, graphite);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.055), screenMat);
    screen.position.set(-3.35, counterTop + 0.218, -12.307);
    scene.add(screen);
    boxMesh(0.46, 0.03, 0.34, 3.32, counterTop + 0.015, -12.24, wood);
    for (let i = 0; i < 5; i++) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.028, 0.3), kraftMat);
      bag.position.set(3.32 + (i % 2 ? 0.008 : -0.008), counterTop + 0.046 + i * 0.03, -12.24);
      bag.rotation.y = 0.05 * (i % 3 - 1);
      bag.castShadow = true;
      bag.receiveShadow = true;
      scene.add(bag);
    }

    /* ---------- meshes instanciados ---------- */
    instanced(unitBox, wood, crateParts, true);
    instanced(unitBox, kraftMat, linerParts, false);
    instanced(unitBox, new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: 0.5, metalness: 0.4 }), chips, false);
    instanced(unitBox, jointMat, grooves, false);

    const fruitGeo = {
      maca: latheFruit(PROFILE.maca),
      macaVerde: latheFruit(PROFILE.maca),
      laranja: latheFruit(PROFILE.laranja),
      tomate: latheFruit(PROFILE.tomate),
      limao: latheFruit(PROFILE.limao),
      batata: lumpySphere(2, 0.08, 2.4),
      alface: lettuceGeo(),
      uva: new THREE.SphereGeometry(1, 10, 8),
      banana: (function () {
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(-0.5, 0, -0.14),
          new THREE.Vector3(0, 0.05, 0.06),
          new THREE.Vector3(0.5, 0, -0.14)
        );
        return new THREE.TubeGeometry(curve, 14, 0.13, 7, false);
      })(),
      cenoura: new THREE.ConeGeometry(1, 1, 12),
      cenouraTop: new THREE.ConeGeometry(1, 1, 6),
    };

    const fruitMaps = {
      maca: AM.tex.appleSkin(),
      macaVerde: AM.tex.appleSkin(),
      laranja: AM.tex.orangeSkin(),
      limao: AM.tex.lemonSkin(),
      batata: AM.tex.potatoSkin(),
      tomate: AM.tex.speckle(),
      uva: AM.tex.speckle(),
      banana: AM.tex.speckle(),
      alface: AM.tex.leafSkin(),
    };

    Object.keys(fruitGeo).forEach((type) => {
      if (type === 'cenouraTop') return;
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: fruitMaps[type] || null,
        roughness: type === 'uva' ? 0.4 : 0.58,
        metalness: 0.02,
        envMapIntensity: 0.42,
      });
      instanced(fruitGeo[type], mat, pools[type] ? pools[type].list : []);
    });

    instanced(fruitGeo.cenouraTop, leafMat, carrotTops, false);

    const stemGeo = new THREE.CylinderGeometry(0.01, 0.015, 0.045, 5);
    instanced(stemGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), stems, false);
    instanced(starGeo(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, side: THREE.DoubleSide }), calyxes, false);

    Object.keys(signLists).forEach((type) => {
      const info = FRUIT[type];
      const tex = AM.tex.crateSign(info.label, info.price);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.03 });
      const geo = new THREE.PlaneGeometry(0.26, 0.15);
      instanced(geo, mat, signLists[type], false);
    });

    /* ---------- pendentes quentes ---------- */
    const pendX = [-7.2, -2.4, 1.8];
    const cordItems = [];
    const shadeItems = [];
    const bulbItems = [];
    pendX.forEach((x) => {
      cordItems.push({ x, y: 3.48, z: -10.05, sx: 1, sy: 1, sz: 1, color: 0x30383d });
      shadeItems.push({ x, y: 2.98, z: -10.05, sx: 1, sy: 1, sz: 1, color: 0x38424a });
      bulbItems.push({ x, y: 2.86, z: -10.05, sx: 1, sy: 1, sz: 1, color: 0xffe6b8 });
    });
    instanced(new THREE.CylinderGeometry(0.006, 0.006, 0.84, 6), new THREE.MeshStandardMaterial({ color: 0x2f373c, roughness: 0.5, metalness: 0.4 }), cordItems, false);
    instanced(new THREE.ConeGeometry(0.19, 0.22, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0x2f373c, roughness: 0.42, metalness: 0.55, side: THREE.DoubleSide }), shadeItems, false);
    instanced(new THREE.SphereGeometry(0.05, 12, 10), warmGlow, bulbItems, false);

    /* ---------- iluminação do setor ---------- */
    [[-2.4, -9.0], [1.8, -9.0]].forEach(([x, z]) => {
      const spot = new THREE.SpotLight(0xffd2a0, 0.5, 8, 0.78, 0.62, 1.4);
      spot.position.set(x, 3.1, z);
      spot.target.position.set(x, 0.9, -10.05);
      scene.add(spot);
      scene.add(spot.target);
    });
    const counterLight = new THREE.PointLight(0xffd9a8, 0.3, 6, 2);
    counterLight.position.set(0, 2.75, -11.9);
    scene.add(counterLight);
  };
})();
