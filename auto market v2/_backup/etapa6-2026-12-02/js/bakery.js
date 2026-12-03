(function () {
  const AM = (window.AM = window.AM || {});

  const BREADS = {
    baguete: [
      [5.28, -10.28], [5.74, -10.3], [6.2, -10.27], [6.66, -10.31], [7.12, -10.28],
    ],
    forma: [[5.95, -10.68], [6.5, -10.7]],
    croissant: [[5.42, -10.7], [5.9, -10.72], [6.38, -10.69], [6.86, -10.71]],
    paozinho: [
      [5.28, -10.28], [5.67, -10.29], [6.06, -10.28], [6.45, -10.3], [6.84, -10.29], [7.23, -10.28],
      [5.28, -10.62], [5.67, -10.63], [6.06, -10.61], [6.45, -10.64], [6.84, -10.62], [7.23, -10.63],
    ],
  };

  AM.buildBakery = function (scene) {
    const oak = new THREE.MeshStandardMaterial({ map: AM.tex.wood(), roughness: 0.62, metalness: 0.02 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.7 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.34, metalness: 0.8 });
    const stone = new THREE.MeshStandardMaterial({ color: 0xe9e4d7, roughness: 0.4, metalness: 0.03 });
    const glass = new THREE.MeshStandardMaterial({
      color: 0xcfe4ea, transparent: true, opacity: 0.16, roughness: 0.06, metalness: 0.1,
      side: THREE.DoubleSide, depthWrite: false,
    });
    const breadMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.66, metalness: 0.02 });
    const cakeMat = new THREE.MeshStandardMaterial({ color: 0x6d3f24, roughness: 0.6 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xf1e3c4, roughness: 0.55 });

    function box(w, h, d, x, y, z, mat, cast) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = cast !== false;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    }

    function plane(w, h, mat, x, y, z, rx, ry) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.set(x, y, z);
      if (rx) mesh.rotation.x = rx;
      if (ry) mesh.rotation.y = ry;
      scene.add(mesh);
      return mesh;
    }

    function instanced(geo, mat, list) {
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
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    }

    function shade(hex, f) {
      const c = new THREE.Color(hex);
      c.multiplyScalar(f);
      return c.getHex();
    }

    /* ---------- balcão ---------- */
    box(2.54, 0.1, 0.96, 6.2, 0.05, -10.5, dark, false);
    box(2.5, 0.86, 0.9, 6.2, 0.53, -10.5, oak);
    box(2.6, 0.06, 1.02, 6.2, 0.99, -10.5, stone);
    [5.45, 6.2, 6.95].forEach((x) => {
      box(0.012, 0.72, 0.012, x, 0.55, -10.045, dark, false);
      box(0.2, 0.022, 0.022, x, 0.82, -10.03, steel, false);
    });

    /* ---------- vitrine ---------- */
    const fz = -9.985;
    const bz = -10.98;
    [5.08, 7.32].forEach((x) => {
      [fz, bz].forEach((z) => box(0.036, 0.82, 0.036, x, 1.43, z, steel, false));
    });
    box(2.32, 0.036, 0.036, 6.2, 1.84, fz, steel, false);
    box(2.32, 0.036, 0.036, 6.2, 1.84, bz, steel, false);
    [5.08, 7.32].forEach((x) => box(0.036, 0.036, 0.995, x, 1.84, -10.48, steel, false));
    box(2.42, 0.05, 1.14, 6.2, 1.9, -10.48, dark, false);

    plane(2.3, 0.78, glass, 6.2, 1.43, fz);
    [5.08, 7.32].forEach((x) => plane(0.99, 0.78, glass, x, 1.43, -10.48, 0, Math.PI / 2));
    box(2.4, 0.78, 0.03, 6.2, 1.43, -11.0, oak, false);

    /* bandejas e prateleira */
    box(2.28, 0.02, 0.88, 6.2, 1.045, -10.48, steel, false);
    [[-0.44, 0], [0.44, 0]].forEach(([oz]) => box(2.28, 0.05, 0.018, 6.2, 1.055, -10.48 + oz, steel, false));
    box(2.3, 0.014, 0.9, 6.2, 1.43, -10.48, glass, false);
    box(2.3, 0.026, 0.026, 6.2, 1.437, -10.04, steel, false);
    box(2.2, 0.02, 0.82, 6.2, 1.66, -10.48, steel, false);

    /* luz interna quente */
    box(2.24, 0.02, 0.86, 6.2, 1.855, -10.48, new THREE.MeshBasicMaterial({ color: 0xffe7bd }), false);
    const caseLight = new THREE.PointLight(0xffd2a0, 0.5, 4.5, 2);
    caseLight.position.set(6.2, 1.62, -10.5);
    scene.add(caseLight);

    /* ---------- pães ---------- */
    const baguettes = [];
    BREADS.baguete.forEach(([x, z], i) => {
      baguettes.push({
        x, y: 1.105, z,
        sx: 0.05, sy: 0.05, sz: 0.05,
        rx: 0, ry: (i % 2 ? 1 : -1) * (0.04 + i * 0.012), rz: Math.PI / 2 + (i % 2 ? 0.04 : -0.03),
        color: shade(0xb97736, 0.92 + i * 0.03),
      });
    });
    instanced(new THREE.CapsuleGeometry(1, 5.2, 4, 10), breadMat, baguettes);

    const forma = BREADS.forma.map(([x, z], i) => ({
      x, y: 1.12, z,
      sx: 0.085, sy: 0.075, sz: 0.075,
      rx: 0, ry: 0.1 + i * 0.06, rz: Math.PI / 2,
      color: shade(0xc58f55, 0.95 + i * 0.04),
    }));
    instanced(new THREE.CapsuleGeometry(1, 1.5, 4, 10), breadMat, forma);

    const croissants = BREADS.croissant.map(([x, z], i) => ({
      x, y: 1.08, z,
      sx: 1, sy: 1, sz: 1,
      rx: Math.PI / 2, ry: (i - 1.5) * 0.22, rz: 0,
      color: shade(0xb87a35, 0.92 + (i % 2) * 0.08),
    }));
    instanced(new THREE.TorusGeometry(0.055, 0.023, 6, 10, Math.PI * 1.35), breadMat, croissants);

    const rolls = BREADS.paozinho.map(([x, z], i) => ({
      x: x + (i % 2 ? 0.01 : -0.01), y: 1.465, z: z + (i % 2 ? 0.01 : -0.01),
      sx: 0.042, sy: 0.042, sz: 0.042,
      rx: 0, ry: (i * 1.7) % Math.PI, rz: Math.PI / 2 + (i % 3 - 1) * 0.1,
      color: shade(0xc98a4b, 0.9 + (i % 4) * 0.045),
    }));
    instanced(new THREE.CapsuleGeometry(1, 1.1, 3, 8), breadMat, rolls);

    const milkBreads = [];
    for (let i = 0; i < 5; i++) {
      milkBreads.push({
        x: 5.5 + i * 0.32, y: 1.712, z: -10.48 + (i % 2 ? 0.12 : -0.1),
        sx: 0.05, sy: 0.045, sz: 0.05,
        rx: 0, ry: i * 0.9, rz: Math.PI / 2,
        color: shade(0xe0b27a, 0.95 + (i % 2) * 0.06),
      });
    }
    instanced(new THREE.SphereGeometry(0.05, 12, 10), breadMat, milkBreads.map((m) => Object.assign({}, m, {
      sx: 1, sy: 0.8, sz: 1.1,
    })));

    /* bolo no suporte */
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.02, 24), steel);
    stand.position.set(6.95, 1.065, -10.72);
    scene.add(stand);
    const standStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 12), steel);
    standStem.position.set(6.95, 1.025, -10.72);
    scene.add(standStem);
    const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.145, 0.1, 24), cakeMat);
    cake.position.set(6.95, 1.13, -10.72);
    cake.castShadow = true;
    scene.add(cake);
    const frosting = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.135, 0.018, 24), creamMat);
    frosting.position.set(6.95, 1.189, -10.72);
    scene.add(frosting);

    /* ---------- etiquetas ---------- */
    [
      ['BAGUETE', 'R$ 6,90 un', 5.5, 1.17],
      ['PÃO FRANCÊS', 'R$ 0,90 un', 6.2, 1.17],
      ['CROISSANT', 'R$ 7,50 un', 6.9, 1.17],
      ['PÃO DE LEITE', 'R$ 0,75 un', 6.2, 1.55],
    ].forEach(([title, price, x, y]) => {
      const mat = new THREE.MeshBasicMaterial({ map: AM.tex.bakeryTag(title, price) });
      plane(0.2, 0.119, mat, x, y, -9.968);
    });

    /* ---------- sinal suspenso ---------- */
    const bakeryTex = AM.tex.deptSign('PADARIA', 'pães frescos · assados no dia', 'bread', '07');
    box(2.5, 0.88, 0.04, dark, 6.2, 2.78, -10.36);
    plane(2.44, 0.86, new THREE.MeshBasicMaterial({ map: bakeryTex, transparent: true }), 6.2, 2.78, -10.33);
    box(0.02, 0.86, 0.02, steel, 5.3, 3.3, -10.36, false);
    box(0.02, 0.86, 0.02, steel, 7.1, 3.3, -10.36, false);

    const overLight = new THREE.PointLight(0xffd9a8, 0.32, 4.5, 2);
    overLight.position.set(6.2, 2.6, -10.2);
    scene.add(overLight);
  };
})();
