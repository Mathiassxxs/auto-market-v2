(function () {
  const AM = (window.AM = window.AM || {});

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

  AM.buildBakery = function (scene) {
    const rnd = seeded(20481);
    const CX = 6.25;
    const CZ = -10.5;
    const TOP = 0.905;

    const woodTex = AM.tex.wood().clone();
    woodTex.needsUpdate = true;
    woodTex.repeat.set(3, 1);
    const oak = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72, metalness: 0.03 });
    const oakSlat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0xd8c3a4, roughness: 0.7 });
    const graphite = new THREE.MeshStandardMaterial({ color: 0x232a2f, roughness: 0.52, metalness: 0.38 });
    const stone = new THREE.MeshStandardMaterial({ color: 0xe9e3d6, roughness: 0.38, metalness: 0.04 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x8d979d, roughness: 0.34, metalness: 0.72 });
    const bronze = new THREE.MeshStandardMaterial({ color: 0x7a5c34, roughness: 0.38, metalness: 0.62 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x30383d, roughness: 0.48, metalness: 0.5 });
    const accent = new THREE.MeshStandardMaterial({ color: 0x27e0a3, roughness: 0.36, emissive: 0x0c5a41, emissiveIntensity: 0.45 });
    const glass = new THREE.MeshPhysicalMaterial({
      color: 0xd7f1ea, transparent: true, opacity: 0.13, roughness: 0.06,
      metalness: 0, side: THREE.DoubleSide, depthWrite: false,
    });
    const warm = new THREE.MeshBasicMaterial({ color: 0xffe8c2 });
    const crust = new THREE.MeshStandardMaterial({ map: AM.tex.breadSkin(), roughness: 0.76, metalness: 0.02 });
    const gloss = new THREE.MeshStandardMaterial({ map: AM.tex.breadSkin(), roughness: 0.4, metalness: 0.03, envMapIntensity: 0.6 });
    const wickerMat = new THREE.MeshStandardMaterial({ map: AM.tex.wicker(), roughness: 0.88, metalness: 0.01 });
    const kraftMat = new THREE.MeshStandardMaterial({ map: AM.tex.kraft(), roughness: 0.85 });
    const boardMat = new THREE.MeshBasicMaterial({ map: AM.tex.chalkboard('OFERTAS DO DIA', ['pão francês  ·  R$ 12,90/kg', 'pão de forma  ·  R$ 9,90', 'croissant  ·  R$ 7,50', 'rosquinha  ·  R$ 6,90']) });

    const lists = {};
    function L(name) {
      if (!lists[name]) lists[name] = [];
      return lists[name];
    }

    function inst(geo, mat, list, cast) {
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
        s.set(it.sx === undefined ? 1 : it.sx, it.sy === undefined ? 1 : it.sy, it.sz === undefined ? 1 : it.sz);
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

    function tint(hex, f) {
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

    /* ---------- balcão ---------- */
    boxMesh(2.7, 0.04, 0.94, CX, 0.03, CZ, darkMetal, false);
    boxMesh(2.66, 0.8, 0.86, CX, 0.43, CZ, graphite);
    boxMesh(2.62, 0.66, 0.03, CX, 0.49, CZ + 0.44, oak);
    boxMesh(2.72, 0.06, 0.94, CX, TOP - 0.03, CZ, stone);
    boxMesh(2.66, 0.02, 0.02, CX, 0.855, CZ + 0.445, accent, false);

    for (let i = 0; i < 17; i++) {
      L('slatShadows').push({
        x: CX - 1.2 + i * 0.15, y: 0.49, z: CZ + 0.458,
        sx: 0.012, sy: 0.6, sz: 0.012, color: 0x6b4a2c,
      });
    }

    /* ---------- vitrine ---------- */
    const vz = CZ;
    boxMesh(2.56, 0.05, 0.82, CX, 0.93, vz, bronze);
    boxMesh(2.46, 0.015, 0.72, CX, 0.958, vz, darkMetal);
    [5.02, 7.48].forEach((x) => {
      [-0.38, 0.38].forEach((dz) => boxMesh(0.04, 1.02, 0.04, x, 1.45, vz + dz, bronze));
    });
    boxMesh(2.56, 0.05, 0.82, CX, 1.955, vz, bronze);
    boxMesh(2.46, 0.02, 0.72, CX, 1.942, vz, warm, false);
    [1.272, 1.572].forEach((y) => {
      boxMesh(2.46, 0.016, 0.7, CX, y, vz, glass, false);
      boxMesh(2.4, 0.016, 0.02, CX, y - 0.018, vz + 0.336, warm, false);
      boxMesh(2.46, 0.02, 0.05, CX, y - 0.012, vz + 0.34, bronze, false);
    });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(2.46, 1.0), glass);
    front.position.set(CX, 1.45, vz + 0.4);
    scene.add(front);
    [5.03, 7.47].forEach((x) => {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), glass);
      side.rotation.y = Math.PI / 2;
      side.position.set(x, 1.45, vz);
      scene.add(side);
    });

    /* ---------- painel de fundo e letreiro ---------- */
    boxMesh(2.6, 1.56, 0.05, CX, 1.65, vz - 0.4, oak);
    for (let i = 0; i < 19; i++) {
      L('panelShadows').push({
        x: CX - 1.22 + i * 0.136, y: 1.65, z: vz - 0.372,
        sx: 0.01, sy: 1.46, sz: 0.01, color: 0x6b4c30,
      });
    }
    const signTex = AM.tex.deptSign('PADARIA', 'assado no dia · receita artesanal', 'bakery', '05');
    boxMesh(2.47, 0.92, 0.06, CX, 2.8, vz - 0.35, graphite);
    const signPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.844), new THREE.MeshBasicMaterial({ map: signTex, transparent: true }));
    signPlane.position.set(CX, 2.8, vz - 0.316);
    scene.add(signPlane);
    [-1.1, 1.1].forEach((dx) => {
      boxMesh(0.06, 0.4, 0.05, CX + dx, 2.55, vz - 0.36, bronze, false);
    });

    [-0.98, 0.98].forEach((dx) => {
      const sconce = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), warm);
      sconce.position.set(CX + dx, 2.22, vz - 0.36);
      scene.add(sconce);
      boxMesh(0.1, 0.02, 0.06, CX + dx, 2.18, vz - 0.35, bronze, false);
    });

    /* ---------- pães ---------- */
    const BASKETS = [
      { x: 5.45, kind: 'franca' },
      { x: 6.1, kind: 'franca' },
      { x: 6.78, kind: 'leite' },
    ];
    BASKETS.forEach((b) => {
      const yBase = 0.966;
      L('basketBody').push({ x: b.x, y: yBase + 0.06, z: -10.44, sx: 1, sy: 1, sz: 1, color: 0xffffff });
      L('basketBase').push({ x: b.x, y: yBase + 0.006, z: -10.44, sx: 1, sy: 1, sz: 1, color: 0xf2e6d2 });
      if (b.kind === 'franca') {
        for (let layer = 0; layer < 2; layer++) {
          const n = layer === 0 ? 6 : 3;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + layer * 0.5 + rnd() * 0.3;
            const rad = layer === 0 ? 0.135 : 0.06;
            L('franca').push({
              x: b.x + Math.cos(a) * rad,
              y: yBase + 0.036 + layer * 0.036 + rnd() * 0.008,
              z: -10.44 + Math.sin(a) * rad,
              sx: 0.9 + rnd() * 0.2, sy: 0.9 + rnd() * 0.18, sz: 0.9 + rnd() * 0.2,
              rx: (rnd() - 0.5) * 0.3, ry: rnd() * Math.PI * 2, rz: (rnd() - 0.5) * 0.3,
              color: tint(0xdca35f, 0.86 + rnd() * 0.26),
            });
          }
        }
      } else {
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2 + rnd() * 0.3;
          const rad = i < 4 ? 0.1 : 0.05;
          L('leite').push({
            x: b.x + Math.cos(a) * rad,
            y: yBase + 0.036 + (i < 4 ? 0 : 0.042) + rnd() * 0.006,
            z: -10.44 + Math.sin(a) * rad,
            sx: 0.9 + rnd() * 0.2, sy: 0.85 + rnd() * 0.2, sz: 0.9 + rnd() * 0.2,
            rx: 0, ry: rnd() * Math.PI * 2, rz: 0,
            color: tint(0xf0c98a, 0.9 + rnd() * 0.16),
          });
        }
      }
    });

    /* pão de forma — prateleira 1 */
    const loafX = [5.16, 5.45, 5.74, 6.03];
    loafX.forEach((x) => {
      const y0 = 1.292;
      const tone = 0xd9a263;
      L('formaBody').push({ x, y: y0 + 0.06, z: -10.55, sx: 1, sy: 1, sz: 1, color: tint(tone, 0.9 + rnd() * 0.16) });
      L('formaTop').push({ x, y: y0 + 0.12, z: -10.55, sx: 1, sy: 1, sz: 1, color: tint(0xe0ad6c, 0.92 + rnd() * 0.14) });
      L('formaBand').push({ x, y: y0 + 0.06, z: -10.55, sx: 1, sy: 1, sz: 1, color: 0xffffff, ry: 0 });
    });
    boxMesh(1.2, 0.012, 0.58, 5.6, 1.284, -10.55, darkMetal, false);

    /* pão italiano — prateleira 1 */
    const boules = [6.62, 6.92, 7.22];
    boules.forEach((x) => {
      const y0 = 1.3;
      L('boule').push({
        x, y: y0 + 0.055, z: -10.55,
        sx: 0.105, sy: 0.075, sz: 0.105,
        rx: 0, ry: rnd() * Math.PI * 2, rz: 0,
        color: tint(0xc9915a, 0.86 + rnd() * 0.22),
      });
      for (let k = 0; k < 3; k++) {
        L('score').push({
          x: x + (k - 1) * 0.028 * Math.sin(0.6),
          y: y0 + 0.122,
          z: -10.55 + (k - 1) * 0.026 * Math.cos(0.6),
          sx: 0.07, sy: 0.006, sz: 0.012,
          rx: 0, ry: 0.6, rz: 0,
          color: 0x7a4c25,
        });
      }
    });
    boxMesh(0.82, 0.012, 0.36, 6.92, 1.284, -10.55, darkMetal, false);

    /* croissants, pães doces e rosquinhas — prateleira 2 */
    const y2 = 1.588;
    boxMesh(0.95, 0.012, 0.56, 5.55, y2, -10.55, darkMetal, false);
    boxMesh(0.78, 0.012, 0.56, 6.45, y2, -10.55, darkMetal, false);
    boxMesh(0.52, 0.012, 0.56, 7.16, y2, -10.55, darkMetal, false);

    for (let i = 0; i < 8; i++) {
      const x = 5.24 + (i % 4) * 0.2;
      const z = -10.63 + Math.floor(i / 4) * 0.17;
      L('croissant').push({
        x, y: y2 + 0.045, z,
        sx: 1, sy: 1, sz: 1,
        rx: 0, ry: -0.4 + rnd() * 0.8, rz: 0,
        color: tint(0xd9a15a, 0.88 + rnd() * 0.2),
      });
    }
    for (let i = 0; i < 8; i++) {
      const x = 6.18 + (i % 4) * 0.16;
      const z = -10.63 + Math.floor(i / 4) * 0.17;
      L('doce').push({
        x, y: y2 + 0.04, z,
        sx: 1, sy: 1, sz: 1,
        rx: 0, ry: rnd() * Math.PI, rz: 0,
        color: tint(i % 3 === 0 ? 0xc98a4e : 0xe2b578, 0.9 + rnd() * 0.16),
      });
    }
    const ringX = [7.04, 7.3];
    for (let i = 0; i < 6; i++) {
      const x = ringX[i % 2];
      const z = -10.63 + Math.floor(i / 2) * 0.15;
      L('ring').push({
        x, y: y2 + 0.032, z,
        sx: 1, sy: 1, sz: 1,
        rx: 0, ry: rnd() * Math.PI, rz: 0,
        color: tint(i % 3 === 0 ? 0x8a5636 : 0xc98a5a, 0.9 + rnd() * 0.16),
      });
    }

    /* etiquetas na vitrine */
    const tagData = [
      ['FRANCÊS', 'R$ 12,90', 5.45, 1.06],
      ['LEITE', 'R$ 8,90', 6.78, 1.06],
      ['FORMA', 'R$ 9,90', 5.6, 1.33],
      ['ITALIANO', 'R$ 14,90', 6.92, 1.33],
      ['CROISSANT', 'R$ 7,50', 5.55, 1.63],
      ['ROSQUINHA', 'R$ 6,90', 7.16, 1.63],
    ];
    tagData.forEach(([title, price, x, y]) => {
      const tex = AM.tex.bakeryTag(title, price);
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.119), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
      tag.position.set(x, y, -10.09);
      scene.add(tag);
      boxMesh(0.022, 0.012, 0.008, x - 0.085, y + 0.056, -10.088, steel, false);
    });

    /* ---------- quadro de ofertas (cavalete) ---------- */
    const ex = 7.86;
    const ez = -9.72;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.46), boardMat);
    board.position.set(ex, 1.08, ez + 0.037);
    board.rotation.x = -0.12;
    scene.add(board);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.52, 0.035), oak);
    frame.position.set(ex, 1.08, ez);
    frame.rotation.x = -0.12;
    frame.castShadow = true;
    scene.add(frame);
    [-0.33, 0.33].forEach((dx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.32, 0.035), darkMetal);
      leg.position.set(ex + dx, 0.66, ez - 0.06);
      leg.rotation.x = -0.05;
      leg.castShadow = true;
      scene.add(leg);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.44, 0.03), darkMetal);
      back.position.set(ex + dx, 0.65, ez - 0.33);
      back.rotation.x = 0.43;
      back.castShadow = true;
      scene.add(back);
    });
    boxMesh(0.7, 0.03, 0.03, ex, 0.2, ez - 0.037, darkMetal, false);

    /* ---------- instanciados ---------- */
    inst(new THREE.BoxGeometry(1, 1, 1), oak, L('slatShadows'), false);
    inst(new THREE.BoxGeometry(1, 1, 1), oak, L('panelShadows'), false);

    inst(new THREE.CylinderGeometry(0.21, 0.17, 0.12, 16, 1, true), wickerMat, L('basketBody'), true);
    inst(new THREE.CylinderGeometry(0.17, 0.17, 0.012, 16), wickerMat, L('basketBase'), false);
    const rimGeo = new THREE.TorusGeometry(0.21, 0.009, 6, 18);
    rimGeo.rotateX(Math.PI / 2);
    inst(rimGeo, wickerMat, L('basketBody').map((it) => Object.assign({}, it, { y: it.y + 0.06 })), false);

    const francGeo = new THREE.CapsuleGeometry(0.028, 0.1, 3, 8);
    francGeo.rotateZ(Math.PI / 2);
    inst(francGeo, crust, L('franca'), true);

    inst(new THREE.SphereGeometry(1, 12, 10), gloss, L('leite').map((it) => Object.assign({}, it, { sx: it.sx * 0.056, sy: it.sy * 0.042, sz: it.sz * 0.05 })), true);

    inst(new THREE.BoxGeometry(0.25, 0.12, 0.16), crust, L('formaBody'), true);
    const topGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.25, 12, 1, false, 0, Math.PI);
    topGeo.rotateZ(Math.PI / 2);
    inst(topGeo, crust, L('formaTop'), true);
    inst(new THREE.BoxGeometry(0.258, 0.03, 0.168), kraftMat, L('formaBand'), false);

    inst(new THREE.SphereGeometry(1, 14, 11), crust, L('boule'), true);
    inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x6f4420, roughness: 0.9 }), L('score'), false);

    const croissantGeo = new THREE.TorusGeometry(0.066, 0.027, 7, 14, Math.PI * 1.2);
    croissantGeo.scale(1, 0.82, 1);
    croissantGeo.rotateX(Math.PI / 2);
    croissantGeo.rotateZ(Math.PI * 0.1);
    inst(croissantGeo, crust, L('croissant'), true);

    inst(new THREE.SphereGeometry(1, 12, 10), gloss, L('doce').map((it) => Object.assign({}, it, { sx: 0.052, sy: 0.04, sz: 0.047 })), true);

    const ringGeo = new THREE.TorusGeometry(0.044, 0.021, 8, 16);
    ringGeo.rotateX(Math.PI / 2);
    inst(ringGeo, gloss, L('ring'), true);

    /* ---------- luz ---------- */
    const bakeLight = new THREE.PointLight(0xffc98a, 0.45, 6.5, 2);
    bakeLight.position.set(CX, 2.75, -10.15);
    scene.add(bakeLight);
    const caseLight = new THREE.PointLight(0xffe0b8, 0.3, 3.4, 2);
    caseLight.position.set(CX, 1.78, -10.3);
    scene.add(caseLight);
  };
})();
