(function () {
  const AM = (window.AM = window.AM || {});
  const ROOM = { minX: -11, maxX: 11, minZ: -13, maxZ: 9, height: 3.9 };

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

  AM.buildWorld = function (scene, catalog) {
    const rnd = seeded(20260412);
    const colliders = [];
    const addCollider = (x0, x1, z0, z1) => {
      const c = { x0, x1, z0, z1, enabled: true };
      colliders.push(c);
      return c;
    };

    const ceilTexture = AM.tex.ceiling();
    const logoTex = AM.tex.brandImage(AM.LOGO_SRC);
    const glowTex = AM.tex.glow();

    scene.environment = AM.tex.envCube();

    const surfaceNoiseTex = AM.tex.surfaceNoise();
    const brushedTex = AM.tex.brushed();
    const claddingTex = AM.tex.cladding();

    const M = {
      floor: new THREE.MeshStandardMaterial({
        map: AM.tex.floor(), roughness: 0.4, metalness: 0.05, envMapIntensity: 0.55,
        bumpMap: surfaceNoiseTex, bumpScale: 0.008,
      }),
      asphalt: new THREE.MeshStandardMaterial({ map: AM.tex.asphalt(), roughness: 0.95 }),
      ceiling: new THREE.MeshStandardMaterial({
        map: ceilTexture, emissiveMap: ceilTexture, emissive: 0xffffff,
        emissiveIntensity: 0.07, roughness: 0.9, metalness: 0.02,
      }),
      wall: new THREE.MeshStandardMaterial({ color: 0xe7e2d8, roughness: 0.88, bumpMap: surfaceNoiseTex, bumpScale: 0.012 }),
      wallWarm: new THREE.MeshStandardMaterial({ color: 0xded7c9, roughness: 0.86, bumpMap: surfaceNoiseTex, bumpScale: 0.012 }),
      wallDark: new THREE.MeshStandardMaterial({ color: 0x1c2327, roughness: 0.6, metalness: 0.2 }),
      panel: new THREE.MeshStandardMaterial({ color: 0xd6d1c6, roughness: 0.82, bumpMap: surfaceNoiseTex, bumpScale: 0.012 }),
      stone: new THREE.MeshStandardMaterial({ color: 0xcfc8b9, roughness: 0.84, bumpMap: surfaceNoiseTex, bumpScale: 0.014 }),
      clad: new THREE.MeshStandardMaterial({
        map: claddingTex, roughness: 0.9, metalness: 0.02,
        bumpMap: surfaceNoiseTex, bumpScale: 0.02,
      }),
      cladWarm: new THREE.MeshStandardMaterial({
        map: claddingTex, color: 0xd9cbb4, roughness: 0.9, metalness: 0.02,
        bumpMap: surfaceNoiseTex, bumpScale: 0.02,
      }),
      steel: new THREE.MeshStandardMaterial({
        color: 0x59636b, roughness: 0.34, metalness: 0.78, envMapIntensity: 1.1,
        bumpMap: brushedTex, bumpScale: 0.0025,
      }),
      steelDark: new THREE.MeshStandardMaterial({
        color: 0x2b3339, roughness: 0.42, metalness: 0.65, envMapIntensity: 0.9,
        bumpMap: brushedTex, bumpScale: 0.002,
      }),
      white: new THREE.MeshStandardMaterial({ color: 0xf2efe7, roughness: 0.7 }),
      oak: new THREE.MeshStandardMaterial({ color: 0xb08a5c, roughness: 0.78 }),
      accent: new THREE.MeshStandardMaterial({ color: 0x27e0a3, roughness: 0.35, emissive: 0x0f6b4d, emissiveIntensity: 0.5 }),
      glass: new THREE.MeshStandardMaterial({
        color: 0xcdf5e9, transparent: true, opacity: 0.14, roughness: 0.04,
        metalness: 0.2, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5,
      }),
      lightStrip: new THREE.MeshBasicMaterial({ color: 0xfff6e4 }),
      lightDiffuser: new THREE.MeshBasicMaterial({ color: 0xfffaf0 }),
      lamp: new THREE.MeshBasicMaterial({ color: 0xff4d4d }),
    };

    function box(w, h, d, mat, x, y, z, parent) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      (parent || scene).add(mesh);
      return mesh;
    }

    function wallSlab(x0, x1, z0, z1, y0, y1, mat) {
      return box(x1 - x0, y1 - y0, z1 - z0, mat || M.wall, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    }

    function plane(w, h, mat, x, y, z, rotY, rotX, parent) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.set(x, y, z);
      if (rotY) mesh.rotation.y = rotY;
      if (rotX) mesh.rotation.x = rotX;
      mesh.receiveShadow = true;
      (parent || scene).add(mesh);
      return mesh;
    }

    /* ---------- pisos ---------- */
    const floor = plane(22, 22, M.floor, 0, 0, -2, 0, -Math.PI / 2);
    floor.receiveShadow = true;
    floor.castShadow = false;

    /* terreno amplo: evita vazio na borda do cenário */
    const groundTex = AM.tex.asphalt().clone();
    groundTex.needsUpdate = true;
    groundTex.repeat.set(40, 40);
    const groundMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.97 });
    const ground = plane(190, 190, groundMat, 0, -0.05, 12, 0, -Math.PI / 2);
    ground.receiveShadow = true;
    ground.castShadow = false;

    /* via asfaltada entre a calçada do mercado e a quadra vizinha */
    const outside = plane(30, 8, M.asphalt, 0, -0.015, 13.2, 0, -Math.PI / 2);
    outside.receiveShadow = true;
    outside.castShadow = false;

    /* calçada em placas, guia e iluminação externa */
    const paverMat = new THREE.MeshStandardMaterial({ map: AM.tex.pavers(), roughness: 0.86, metalness: 0.02 });
    const walkway = box(30, 0.06, 2.6, paverMat, 0, 0.03, 10.5);
    walkway.castShadow = false;
    const curb = box(30, 0.09, 0.16, M.stone, 0, 0.045, 11.88);
    curb.castShadow = false;
    const farWalk = box(30, 0.06, 2.4, paverMat, 0, 0.03, 17.0);
    farWalk.castShadow = false;
    box(30, 0.09, 0.16, M.stone, 0, 0.045, 15.72).castShadow = false;
    box(2.42, 0.005, 1.44, M.steelDark, -9.3, 0.062, 10.1).castShadow = false;

    const exitPool = plane(5.2, 2.5, new THREE.MeshBasicMaterial({
      map: glowTex, transparent: true, opacity: 0.5, depthWrite: false,
      blending: THREE.AdditiveBlending,
    }), 8.75, 0.067, 10.45, 0, -Math.PI / 2);
    exitPool.castShadow = false;
    [[6.85, 10.95], [10.65, 10.95]].forEach(([x, z]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.0, 12), M.steelDark);
      post.position.set(x, 0.5, z);
      post.castShadow = true;
      scene.add(post);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 12), M.lightDiffuser);
      cap.position.set(x, 1.06, z);
      scene.add(cap);
    });

    /* ---------- mobiliário urbano ---------- */
    const planterMat = new THREE.MeshStandardMaterial({
      color: 0x8f8b81, roughness: 0.9, bumpMap: surfaceNoiseTex, bumpScale: 0.02,
    });
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x3a2c1f, roughness: 1 });
    const shrubMat = new THREE.MeshStandardMaterial({ color: 0x3f6b3a, roughness: 0.86 });
    const shrubGeo = new THREE.IcosahedronGeometry(0.28, 1);
    function planter(x, z) {
      box(0.9, 0.5, 0.52, planterMat, x, 0.25, z);
      box(0.84, 0.03, 0.46, soilMat, x, 0.505, z).castShadow = false;
      [[-0.2, 0.62, -0.05, 1], [0.18, 0.58, 0.06, 0.82], [0.02, 0.68, -0.1, 0.72]].forEach(([ox, oy, oz, s]) => {
        const shrub = new THREE.Mesh(shrubGeo, shrubMat);
        shrub.position.set(x + ox, oy, z + oz);
        shrub.scale.setScalar(s);
        shrub.castShadow = true;
        scene.add(shrub);
      });
      addCollider(x - 0.5, x + 0.5, z - 0.32, z + 0.32);
    }
    planter(-12.65, 11.35);
    planter(12.9, 11.35);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4531, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f5a34, roughness: 0.88 });
    const leafGeo = new THREE.IcosahedronGeometry(0.95, 1);
    function tree(x, z) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 2.6, 10), trunkMat);
      trunk.position.set(x, 1.3, z);
      trunk.castShadow = true;
      scene.add(trunk);
      [[0, 2.95, 0, 1], [-0.55, 2.6, 0.2, 0.74], [0.5, 2.68, -0.18, 0.8], [0.08, 3.42, 0.05, 0.66]].forEach(([ox, oy, oz, s]) => {
        const crown = new THREE.Mesh(leafGeo, leafMat);
        crown.position.set(x + ox, oy, z + oz);
        crown.scale.setScalar(s);
        crown.castShadow = true;
        scene.add(crown);
      });
      addCollider(x - 0.2, x + 0.2, z - 0.2, z + 0.2);
    }
    tree(-13.6, 11.5);
    tree(13.9, 11.55);

    function streetLamp(x, z) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 4.0, 10), M.steelDark);
      pole.position.set(x, 2.0, z);
      pole.castShadow = true;
      scene.add(pole);
      box(0.06, 0.05, 0.95, M.steelDark, x, 3.96, z - 0.46);
      box(0.22, 0.09, 0.34, M.wallDark, x, 3.93, z - 0.98);
      box(0.17, 0.015, 0.28, M.lightDiffuser, x, 3.878, z - 0.98).castShadow = false;
      const glowLight = new THREE.PointLight(0xffcf99, 0.4, 7.5, 2);
      glowLight.position.set(x, 3.72, z - 0.98);
      scene.add(glowLight);
      addCollider(x - 0.11, x + 0.11, z - 0.11, z + 0.11);
    }
    streetLamp(-6.1, 11.5);
    streetLamp(4.4, 11.5);

    /* ---------- quadra vizinha do outro lado da via ---------- */
    const shopLightMat = new THREE.MeshBasicMaterial({ color: 0xf3d2a0 });
    const shopInteriorMat = new THREE.MeshBasicMaterial({ map: AM.tex.shopInterior() });
    const shopFrameItems = [];

    function cladBox(w, h, d, mat, x, y, z) {
      const geo = new THREE.BoxGeometry(w, h, d);
      const uv = geo.attributes.uv;
      const tw = 4.5;
      const th = 3.0;
      const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      let i = 0;
      faces.forEach(([fw, fh]) => {
        const sx = fw / tw;
        const sy = fh / th;
        for (let k = 0; k < 4; k++) {
          uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
          i++;
        }
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    }

    cladBox(11.5, 5.4, 5.0, M.clad, -11.25, 2.7, 20.0);
    cladBox(7.0, 4.3, 4.6, M.cladWarm, -2.0, 2.15, 20.2);
    cladBox(12.0, 6.0, 5.3, M.clad, 7.5, 3.0, 20.3);

    box(11.7, 0.2, 5.3, M.wallDark, -11.25, 5.5, 20.0).castShadow = false;
    box(7.2, 0.18, 4.8, M.wallDark, -2.0, 4.39, 20.2).castShadow = false;
    box(12.2, 0.22, 5.5, M.wallDark, 7.5, 6.11, 20.3).castShadow = false;

    [[-17.0, 5.4], [-5.55, 5.4], [1.52, 6.0], [13.45, 6.0]].forEach(([x, h]) => {
      box(0.3, h, 0.24, M.stone, x, h / 2, x > 0 ? 17.61 : 17.46).castShadow = false;
    });

    const shopGlassMat = new THREE.MeshStandardMaterial({
      color: 0x16242b, metalness: 0.72, roughness: 0.16, envMapIntensity: 1.15,
    });
    function neighborShop(x, w, faceZ, h, litSeed) {
      const n = Math.max(3, Math.round(w / 1.7));
      const paneW = (w - 0.12) / n;
      const midY = 0.18 + (h - 0.5) / 2;
      const paneH = h - 0.62;
      for (let i = 0; i < n; i++) {
        const px = x - w / 2 + 0.06 + paneW * (i + 0.5);
        const lit = (i + litSeed) % 4 === 0;
        plane(paneW - 0.08, paneH, lit ? shopInteriorMat : shopGlassMat, px, midY, faceZ - 0.135, Math.PI);
        shopFrameItems.push({ x: px - paneW / 2, y: midY, z: faceZ - 0.16, sx: 0.07, sy: paneH, sz: 0.09 });
      }
      shopFrameItems.push({ x: x + w / 2 - 0.03, y: midY, z: faceZ - 0.16, sx: 0.07, sy: paneH, sz: 0.09 });
      box(w + 0.24, 0.24, 0.2, M.wallDark, x, 0.12, faceZ - 0.1).castShadow = false;
      box(w + 0.24, 0.56, 0.18, M.wallDark, x, 0.18 + h - 0.28, faceZ - 0.09).castShadow = false;
      box(w - 0.2, 0.02, 0.06, shopLightMat, x, 0.18 + h - 0.57, faceZ - 0.18).castShadow = false;
    }
    neighborShop(-11.2, 9.4, 17.5, 2.2, 0);
    neighborShop(-2.0, 5.4, 17.9, 2.1, 2);
    neighborShop(7.5, 10.4, 17.65, 2.25, 1);
    instanced(new THREE.BoxGeometry(1, 1, 1), shopFrameItems, false, M.steelDark);

    box(5.8, 0.12, 0.9, M.wallDark, -2.0, 2.62, 17.58).castShadow = false;
    box(5.4, 0.02, 0.7, shopLightMat, -2.0, 2.55, 17.58).castShadow = false;

    const winLitItems = [];
    const winDarkItems = [];
    const winFrameItems = [];
    const sillItems = [];
    function windowRow(xs, y, faceZ, seed) {
      xs.forEach((x, i) => {
        const lit = (i + seed) % 3 !== 1;
        (lit ? winLitItems : winDarkItems).push({
          x, y, z: faceZ - 0.075, ry: Math.PI, sx: 1.15, sy: 1.45, sz: 1,
          color: lit ? ((i + seed) % 2 ? 0xfff2dd : 0xf7ddb9) : 0x18232a,
        });
        winFrameItems.push({ x, y, z: faceZ - 0.01, sx: 1.34, sy: 1.64, sz: 0.1 });
        sillItems.push({ x, y: y - 0.78, z: faceZ - 0.09, sx: 1.36, sy: 0.09, sz: 0.2 });
      });
    }
    windowRow([-15.6, -14.05, -12.5, -10.95, -9.4, -7.85, -6.3], 3.4, 17.5, 0);
    windowRow([-15.6, -14.05, -12.5, -10.95, -9.4, -7.85, -6.3], 4.6, 17.5, 1);
    windowRow([-4.4, -2.8, -1.2, 0.4], 3.25, 17.9, 2);
    windowRow([2.6, 4.2, 5.8, 7.4, 9.0, 10.6, 12.2], 3.3, 17.65, 1);
    windowRow([2.6, 4.2, 5.8, 7.4, 9.0, 10.6, 12.2], 4.75, 17.65, 2);
    const windowGeo = new THREE.PlaneGeometry(1, 1);
    instanced(windowGeo, winLitItems, false, new THREE.MeshBasicMaterial({ map: AM.tex.windowGlow() }));
    instanced(windowGeo, winDarkItems, false, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    instanced(new THREE.BoxGeometry(1, 1, 1), winFrameItems, false, M.wallDark);
    instanced(new THREE.BoxGeometry(1, 1, 1), sillItems, false, M.stone);

    box(1.6, 0.5, 1.0, M.steelDark, -13.2, 5.65, 20.4).castShadow = false;
    box(1.1, 0.4, 0.8, M.steelDark, -9.2, 5.6, 21.2).castShadow = false;
    box(1.8, 0.55, 1.1, M.steelDark, 7.0, 6.27, 21.3).castShadow = false;

    function farLamp(x, z) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 4.4, 10), M.steelDark);
      pole.position.set(x, 2.2, z);
      scene.add(pole);
      box(0.07, 0.06, 1.0, M.steelDark, x, 4.34, z - 0.5).castShadow = false;
      box(0.24, 0.1, 0.36, M.wallDark, x, 4.3, z - 1.02).castShadow = false;
      box(0.18, 0.015, 0.3, M.lightDiffuser, x, 4.24, z - 1.02).castShadow = false;
    }
    farLamp(-12.4, 16.2);
    farLamp(3.0, 16.2);

    function farTree(x, z, s) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.4, 9), trunkMat);
      trunk.position.set(x, 1.2, z);
      scene.add(trunk);
      [[0, 3.0, 0, 0.9], [-0.5, 2.7, 0.16, 0.62]].forEach(([ox, oy, oz, cs]) => {
        const crown = new THREE.Mesh(leafGeo, leafMat);
        crown.position.set(x + ox * s, oy, z + oz * s);
        crown.scale.setScalar(cs * s);
        scene.add(crown);
      });
    }
    farTree(-14.4, 16.9, 0.95);
    farTree(11.8, 16.8, 0.85);

    /* ---------- fachada: embasamento e vitrines ---------- */
    box(0.74, 0.36, 0.06, M.stone, -10.65, 0.18, 9.145).castShadow = false;
    box(19.3, 0.36, 0.06, M.stone, 1.35, 0.18, 9.145).castShadow = false;
    box(19.3, 0.018, 0.065, M.steelDark, 1.35, 0.369, 9.146).castShadow = false;

    const lightboxFrame = new THREE.MeshStandardMaterial({ color: 0x20282c, roughness: 0.5, metalness: 0.35 });
    const lightboxPosters = [
      [-2.6, AM.tex.poster('COMPRE PELO APP', 'pedidos prontos em minutos', '#1c2f5a', '#0a1520')],
      [2.6, AM.tex.poster('RETIRE AQUI', 'armários inteligentes 24h', '#12433a', '#071b20')],
    ];
    lightboxPosters.forEach(([x, tex]) => {
      box(1.55, 2.1, 0.1, lightboxFrame, x, 1.62, 9.16).castShadow = false;
      plane(1.4, 1.92, new THREE.MeshBasicMaterial({ map: tex }), x, 1.62, 9.222);
      box(1.42, 0.025, 0.02, M.lightDiffuser, x, 2.7, 9.222).castShadow = false;
    });

    /* iluminação quente do acesso (sem marquise para não cobrir o letreiro) */
    const canopyLight = new THREE.PointLight(0xffd9a8, 0.45, 5.5, 2);
    canopyLight.position.set(-9.3, 2.5, 10.1);
    scene.add(canopyLight);

    /* ---------- teto ---------- */
    const ceilingGroup = new THREE.Group();
    scene.add(ceilingGroup);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), M.ceiling);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, ROOM.height, -2);
    ceiling.receiveShadow = false;
    ceiling.castShadow = false;
    ceilingGroup.add(ceiling);

    /* vigas perimetrais e juntas de dilatação */
    box(21.9, 0.16, 0.16, M.wallDark, 0, 3.8, -12.86, ceilingGroup).castShadow = false;
    box(21.9, 0.16, 0.16, M.wallDark, 0, 3.8, 8.86, ceilingGroup).castShadow = false;
    box(0.16, 0.16, 21.9, M.wallDark, -10.86, 3.8, -2, ceilingGroup).castShadow = false;
    box(0.16, 0.16, 21.9, M.wallDark, 10.86, 3.8, -2, ceilingGroup).castShadow = false;
    [-8, -2, 3.5].forEach((z) => {
      box(21.6, 0.13, 0.12, M.wallDark, 0, 3.82, z, ceilingGroup).castShadow = false;
    });
    box(0.12, 0.13, 21.6, M.wallDark, 0.1, 3.82, -2, ceilingGroup).castShadow = false;

    /* ---------- paredes ---------- */
    wallSlab(-11, -10.3, 8.89, 9.11, 0, ROOM.height);
    wallSlab(-8.3, 6.6, 8.89, 9.11, 0, ROOM.height);
    wallSlab(10.9, 11, 8.89, 9.11, 0, ROOM.height);
    wallSlab(-10.3, -8.3, 8.89, 9.11, 2.7, ROOM.height);
    wallSlab(6.6, 10.9, 8.89, 9.11, 2.7, ROOM.height);
    wallSlab(-11.11, -10.89, -13, 9.11, 0, ROOM.height);
    wallSlab(10.89, 11.11, -13, 9.11, 0, ROOM.height);
    wallSlab(-11, 11, -13.11, -12.89, 0, ROOM.height);

    addCollider(-11, -10.3, 8.85, 9.15);
    addCollider(-8.3, 6.6, 8.85, 9.15);
    addCollider(10.9, 11.2, 8.85, 9.15);
    addCollider(-11.2, -10.85, -13, 9.15);
    addCollider(10.85, 11.2, -13, 9.15);
    addCollider(-11.2, 11.2, -13.15, -12.85);

    /* barreira do vão de entrada (só libera com identificação) */
    const entryBarrier = addCollider(-10.42, -8.18, 8.9, 9.12);

    /* veda as laterais externas da fachada para impedir contornar o prédio */
    addCollider(-12.35, -11, 8.85, 9.15);
    addCollider(11, 12.35, 8.85, 9.15);

    /* rodapé */
    box(21.8, 0.14, 0.04, M.wallDark, 0, 0.07, -12.86);
    box(0.04, 0.14, 21.9, M.wallDark, -10.87, 0.07, -2);
    box(0.04, 0.14, 21.9, M.wallDark, 10.87, 0.07, -2);
    box(0.7, 0.14, 0.04, M.wallDark, -10.65, 0.07, 8.87);
    box(19.3, 0.14, 0.04, M.wallDark, 1.35, 0.07, 8.87);

    /* pilastras e faixa de acabamento nas paredes */
    [-10.6, -6.6, -2.6, 1.4, 5.4].forEach((z) => {
      box(0.14, 3.3, 0.42, M.panel, -10.83, 1.65, z);
      box(0.14, 3.3, 0.42, M.panel, 10.83, 1.65, z);
      box(0.15, 0.18, 0.44, M.wallDark, -10.83, 0.09, z);
      box(0.15, 0.18, 0.44, M.wallDark, 10.83, 0.09, z);
    });
    box(0.035, 0.05, 21.7, M.steelDark, -10.865, 0.98, -2);
    box(0.035, 0.05, 21.7, M.steelDark, 10.865, 0.98, -2);
    box(21.7, 0.045, 0.035, M.steelDark, 0, 2.6, -12.865);
    box(0.035, 0.03, 2.0, M.accent, -10.855, 2.2, 7.6);
    box(0.035, 0.03, 2.0, M.accent, 10.855, 2.2, 7.6);
    box(21.8, 0.09, 0.03, M.wallDark, 0, 3.72, -12.875);
    box(0.03, 0.09, 21.8, M.wallDark, -10.855, 3.72, -2);
    box(0.03, 0.09, 21.8, M.wallDark, 10.855, 3.72, -2);

    /* ---------- fachada: moldura do vão de entrada ---------- */
    box(0.08, 2.72, 0.34, M.steel, -10.33, 1.36, 9.0);
    box(0.08, 2.72, 0.34, M.steel, -8.27, 1.36, 9.0);
    box(2.1, 0.1, 0.34, M.steel, -9.3, 2.72, 9.0);

    /* ---------- portas automáticas de vidro ---------- */
    const doorLeft = new THREE.Group();
    doorLeft.position.set(-10.29, 0, 8.97);
    scene.add(doorLeft);
    const doorRight = new THREE.Group();
    doorRight.position.set(-8.31, 0, 8.97);
    scene.add(doorRight);

    function buildDoor(group, dir) {
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.56, 0.035), M.glass);
      glass.position.set(dir * 0.5, 1.32, 0);
      group.add(glass);
      box(0.05, 2.62, 0.07, M.steel, dir * 0.02, 1.31, 0, group);
      box(0.05, 2.62, 0.07, M.steel, dir * 0.99, 1.31, 0, group);
      box(1.0, 0.06, 0.07, M.steel, dir * 0.5, 2.62, 0, group);
      box(1.0, 0.06, 0.07, M.steel, dir * 0.5, 0.04, 0, group);
      box(0.62, 0.09, 0.045, M.accent, dir * 0.5, 1.08, 0, group);
    }
    buildDoor(doorLeft, 1);
    buildDoor(doorRight, -1);

    /* ---------- letreiro da fachada ---------- */
    const logoTexture = logoTex || AM.tex.logo('AUTO', 'MARKET', 'MERCADO AUTÔNOMO · 24H');
    box(4.5, 0.8, 0.07, M.wallDark, -9.3, 3.15, 9.16).castShadow = false;
    box(4.62, 0.05, 0.1, M.steel, -9.3, 3.62, 9.16).castShadow = false;
    box(4.62, 0.04, 0.1, M.accent, -9.3, 2.71, 9.16).castShadow = false;
    const glowFront = plane(4.7, 1.05, new THREE.MeshBasicMaterial({
      map: glowTex, transparent: true, opacity: 0.18, depthWrite: false,
      blending: THREE.AdditiveBlending,
    }), -9.3, 3.14, 9.198);
    glowFront.castShadow = false;
    plane(3.9, 0.64, new THREE.MeshBasicMaterial({ map: logoTexture, transparent: true }), -9.3, 3.15, 9.202);

    /* letreiro interno acima da porta */
    box(4.7, 0.96, 0.06, M.wallDark, -9.3, 3.34, 8.86).castShadow = false;
    plane(4.5, 0.75, new THREE.MeshBasicMaterial({ map: logoTexture, transparent: true }), -9.3, 3.34, 8.82, Math.PI);

    /* faixa de acabamento da fachada */
    box(21.7, 0.42, 0.05, M.wallDark, 0, 3.62, 9.13).castShadow = false;
    box(21.7, 0.02, 0.055, M.accent, 0, 3.4, 9.132).castShadow = false;

    /* ---------- acentos da fachada ---------- */
    box(0.05, 2.35, 0.03, M.accent, -10.86, 1.6, 9.13).castShadow = false;
    box(0.05, 2.35, 0.03, M.accent, -7.74, 1.6, 9.13).castShadow = false;
    box(0.05, 0.04, 0.03, M.accent, 6.75, 2.75, 9.13).castShadow = false;

    /* revestimento das alas laterais da fachada */
    [[-12.25, -1], [12.25, 1]].forEach(([x, side]) => {
      box(2.7, 3.9, 0.16, M.wallDark, x, 1.95, 9.14).castShadow = false;
      box(0.035, 3.5, 0.02, M.steel, x - 0.62, 1.9, 9.23);
      box(0.035, 3.5, 0.02, M.steel, x + 0.62, 1.9, 9.23);
      box(0.05, 0.04, 0.02, M.accent, x + side * 0.9, 2.9, 9.23);
    });

    /* ---------- revestimento arquitetônico externo ---------- */
    function cladPlane(w, h, x, y, z, rotY, mat) {
      const geo = new THREE.PlaneGeometry(w, h);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * (w / 4.5), uv.getY(i) * (h / 3.0));
      }
      const mesh = new THREE.Mesh(geo, mat || M.clad);
      mesh.position.set(x, y, z);
      if (rotY) mesh.rotation.y = rotY;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    }
    cladPlane(14.9, 3.05, -0.85, 1.885, 9.116);
    cladPlane(4.3, 0.71, 8.75, 3.055, 9.116);
    cladPlane(22.11, 3.42, -11.116, 2.07, -1.945, -Math.PI / 2);
    cladPlane(22.11, 3.42, 11.116, 2.07, -1.945, Math.PI / 2);

    box(0.035, 0.36, 22.1, M.stone, -11.13, 0.18, -1.945).castShadow = false;
    box(0.035, 0.36, 22.1, M.stone, 11.13, 0.18, -1.945).castShadow = false;
    box(0.06, 0.1, 22.1, M.wallDark, -11.14, 3.78, -1.945).castShadow = false;
    box(0.06, 0.1, 22.1, M.wallDark, 11.14, 3.78, -1.945).castShadow = false;

    [-6.5, 0.1, 5.2].forEach((x) => {
      box(0.9, 0.06, 0.12, M.wallDark, x, 3.32, 9.19).castShadow = false;
      box(0.82, 0.045, 0.09, M.lightDiffuser, x, 3.268, 9.19).castShadow = false;
    });

    /* ---------- totens ---------- */
    function kiosk(x, z, rotY, screenApi) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      scene.add(g);

      box(0.68, 0.05, 0.56, M.steelDark, 0, 0.025, 0, g).castShadow = false;
      box(0.56, 0.05, 0.42, M.steel, 0, 0.075, 0, g);
      box(0.5, 1.0, 0.34, M.white, 0, 0.58, 0, g);
      box(0.02, 0.92, 0.3, M.steel, -0.255, 0.58, 0, g).castShadow = false;
      box(0.02, 0.92, 0.3, M.steel, 0.255, 0.58, 0, g).castShadow = false;
      box(0.54, 0.1, 0.38, M.steel, 0, 1.08, 0, g);
      box(0.52, 0.72, 0.1, M.wallDark, 0, 1.46, 0, g);
      box(0.45, 0.64, 0.012, M.steelDark, 0, 1.46, 0.056, g).castShadow = false;
      box(0.54, 0.03, 0.12, M.accent, 0, 1.82, 0, g);
      box(0.38, 0.012, 0.006, M.accent, 0, 0.14, 0.172, g).castShadow = false;

      /* módulo de leitura por aproximação */
      box(0.17, 0.095, 0.022, M.wallDark, -0.13, 0.93, 0.171, g).castShadow = false;
      box(0.06, 0.008, 0.004, M.accent, -0.13, 0.945, 0.184, g).castShadow = false;
      const readerRing = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.005, 8, 20), M.accent);
      readerRing.position.set(-0.13, 0.915, 0.184);
      g.add(readerRing);

      const screenMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.43, 0.66),
        new THREE.MeshBasicMaterial({ map: screenApi.texture })
      );
      screenMesh.position.set(0, 1.46, 0.064);
      g.add(screenMesh);

      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.018, 24), M.accent);
      pad.position.set(0.14, 1.105, 0.115);
      g.add(pad);

      const ringMat = new THREE.MeshBasicMaterial({ color: 0x2ee6a8, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.6, 42), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.033;
      g.add(ring);

      return { group: g, ring, ringMat, screenMesh };
    }

    const entryScreen = AM.tex.screen(AM.tex.drawEntry);
    const exitScreen = AM.tex.screen(AM.tex.drawExit);
    const entryKiosk = kiosk(-7.95, 9.78, 0, entryScreen);
    const exitKiosk = kiosk(5.35, 8.15, Math.PI, exitScreen);
    addCollider(-8.28, -7.62, 9.5, 10.02);
    addCollider(5.02, 5.68, 7.93, 8.37);

    /* sinalização interna de entrada */
    const entranceSign = AM.tex.deptSign('ENTRADA', 'identificação · acesso', 'enter', '01');
    box(0.05, 0.68, 1.9, M.wallDark, -10.86, 2.45, 7.55);
    plane(1.84, 0.65, new THREE.MeshBasicMaterial({ map: entranceSign, transparent: true }), -10.825, 2.45, 7.55, Math.PI / 2);

    /* balizadores externos */
    [[-12.2, 11.3], [-6.4, 11.3], [11.9, 11.3], [6.4, 11.3]].forEach(([x, z]) => {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.92, 14), M.steelDark);
      bollard.position.set(x, 0.46, z);
      bollard.castShadow = true;
      bollard.receiveShadow = true;
      scene.add(bollard);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.05, 14), M.accent);
      cap.position.set(x, 0.94, z);
      scene.add(cap);
    });

    /* ---------- catracas de saída ---------- */
    const dividers = [6.75, 8.15, 9.55, 10.85];
    const gateArms = [];
    const gateLamps = [];
    const laneStripMats = [];
    const cartArmMat = new THREE.MeshStandardMaterial({ color: 0xbfc7cd, roughness: 0.4, metalness: 0.6 });

    dividers.forEach((x) => {
      box(0.26, 1.12, 0.78, M.white, x, 0.56, 8.55);
      box(0.29, 0.06, 0.82, M.steel, x, 1.15, 8.55);
      box(0.24, 0.5, 0.72, M.glass, x, 1.43, 8.55).castShadow = false;
      box(0.27, 0.025, 0.75, M.steel, x, 1.69, 8.55);
      box(0.02, 0.72, 0.03, M.accent, x, 0.58, 8.15);
      box(0.02, 0.72, 0.03, M.accent, x, 0.58, 8.95);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), M.lamp.clone());
      lamp.position.set(x, 1.24, 8.55);
      scene.add(lamp);
      gateLamps.push(lamp);
    });

    for (let i = 0; i < 3; i++) {
      const pivotX = dividers[i] + 0.13;
      const endX = dividers[i + 1] - 0.13;
      const len = endX - pivotX;
      const pivot = new THREE.Group();
      pivot.position.set(pivotX, 1.0, 8.55);
      scene.add(pivot);
      box(len, 0.07, 0.07, cartArmMat, len / 2, 0, 0, pivot);
      box(0.12, 0.09, 0.09, M.accent, len - 0.05, 0, 0, pivot);
      gateArms.push(pivot);

      const stripMat = new THREE.MeshBasicMaterial({ color: 0xff4d4d, transparent: true, opacity: 0.72 });
      const strip = new THREE.Mesh(new THREE.BoxGeometry(len + 0.28, 0.006, 0.06), stripMat);
      strip.position.set((dividers[i] + dividers[i + 1]) / 2, 0.014, 8.14);
      scene.add(strip);
      laneStripMats.push(stripMat);
    }

    box(4.35, 0.1, 0.1, M.steel, 8.8, 2.38, 8.55);
    box(4.2, 0.02, 0.03, M.accent, 8.8, 2.32, 8.55);
    dividers.forEach((x) => addCollider(x - 0.16, x + 0.16, 8.06, 9.16));

    /* barreiras das pistas: bloqueiam a passagem até o pagamento */
    const gateBarriers = [];
    for (let i = 0; i < 3; i++) {
      gateBarriers.push(addCollider(dividers[i] + 0.16, dividers[i + 1] - 0.16, 8.06, 9.04));
    }

    /* ---------- esquadria de saída, sinalização e iluminação ---------- */
    const exitSignTex = AM.tex.deptSign('PAGAMENTO', 'catraca · saída automática', 'pay', '05');
    plane(3.24, 1.14, new THREE.MeshBasicMaterial({ map: exitSignTex, transparent: true }), 8.75, 3.0, 8.88, Math.PI);

    box(0.12, 2.86, 0.34, M.steelDark, 6.62, 1.43, 9.0);
    box(0.12, 2.86, 0.34, M.steelDark, 10.88, 1.43, 9.0);
    box(4.38, 0.14, 0.34, M.steelDark, 8.75, 2.79, 9.0);
    [6.75, 8.15, 9.55, 10.85].forEach((x) => {
      box(0.06, 0.34, 0.12, M.steelDark, x, 2.55, 9.0).castShadow = false;
    });
    plane(4.24, 0.3, M.glass, 8.75, 2.55, 9.0);
    box(4.3, 0.012, 0.14, M.steelDark, 8.75, 0.066, 9.02).castShadow = false;

    box(4.8, 0.09, 0.8, M.wallDark, 8.75, 3.14, 9.38).castShadow = false;
    box(4.8, 0.5, 0.06, M.wallDark, 8.75, 2.98, 9.75).castShadow = false;
    box(4.3, 0.02, 0.05, M.lightDiffuser, 8.75, 3.09, 9.06).castShadow = false;
    const saidaTex = AM.tex.saidaSign();
    plane(1.6, 0.5, new THREE.MeshBasicMaterial({ map: saidaTex, transparent: true }), 8.75, 2.98, 9.783);

    const exitLight = new THREE.PointLight(0xffe0b8, 0.32, 4.8, 2);
    exitLight.position.set(8.75, 2.55, 9.9);
    scene.add(exitLight);

    /* ---------- gôndolas ---------- */
    const gondolaRows = [-6.5, -2.5, 1.5, 5.5];
    const shelfHeights = [0.42, 0.86, 1.3, 1.66];
    const gondolaCategories = ['bebidas', 'mercearia', 'mercearia', 'limpeza'];
    const gondolaLabels = ['BEBIDAS', 'MERCEARIA', 'MERCEARIA', 'LIMPEZA'];
    const gondolaIcons = ['drink', 'box', 'box', 'clean'];
    const gondolaCodes = ['01', '02', '02', '03'];
    const catalogByCategory = (cat) => (catalog || []).filter((it) => it.category === cat);

    const boardMat = new THREE.MeshStandardMaterial({ color: 0xe4e7e5, roughness: 0.38, metalness: 0.42, envMapIntensity: 0.9 });
    const graphiteMat = new THREE.MeshStandardMaterial({ color: 0x262e34, roughness: 0.46, metalness: 0.45, envMapIntensity: 0.8 });
    const backMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c5, roughness: 0.85 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xf4fff8 });

    function instanced(geo, items, cast, material) {
      if (!items.length) return null;
      const useColor = items[0].color !== undefined;
      const mat = material || new THREE.MeshStandardMaterial({ roughness: 0.58, metalness: 0.04 });
      const mesh = new THREE.InstancedMesh(geo, mat, items.length);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const e = new THREE.Euler();
      const p = new THREE.Vector3();
      const s = new THREE.Vector3();
      const col = new THREE.Color();
      items.forEach((it, i) => {
        e.set(it.rx || 0, it.ry || 0, it.rz || 0);
        q.setFromEuler(e);
        p.set(it.x, it.y, it.z);
        s.set(it.sx, it.sy, it.sz);
        m.compose(p, q, s);
        mesh.setMatrixAt(i, m);
        if (useColor) mesh.setColorAt(i, col.set(it.color));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.castShadow = cast !== false;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    }

    const shelfBoards = [];
    const postItems = [];
    const bracketItems = [];
    const railBacks = [];
    const ledItems = [];
    const packSlots = [];
    const postsZ = [-7.45, -5.27, -3.09, -0.91, 1.27, 3.45];

    function layoutShelf(gx, side, sy, bucket, rowIndex) {
      if (!bucket.length) return;
      let cursor = -7.16;
      let block = 0;
      const end = 3.16;
      while (cursor < end - 0.05) {
        const item = bucket[(block + rowIndex * 3 + (side > 0 ? 2 : 0)) % bucket.length];
        const spec = AM.packSpec(item);
        const facings = Math.max(2, Math.min(6, Math.floor(0.6 / spec.w)));
        let placed = 0;
        for (let f = 0; f < facings; f++) {
          const z = cursor + spec.w / 2;
          if (z + spec.w / 2 > end) break;
          packSlots.push({
            x: gx + side * 0.395,
            y: sy + 0.0175 + spec.h / 2,
            z,
            ry: side > 0 ? Math.PI / 2 : -Math.PI / 2,
            item,
          });
          cursor += spec.w + 0.008;
          placed++;
        }
        if (!placed) break;
        cursor += 0.045;
        block++;
      }
    }

    gondolaRows.forEach((gx, rowIndex) => {
      const bucket = catalogByCategory(gondolaCategories[rowIndex]);
      const label = gondolaLabels[rowIndex];

      box(1.14, 0.12, 11.16, graphiteMat, gx, 0.06, -2);
      box(0.06, 1.94, 11.0, backMat, gx, 1.07, -2);
      box(0.075, 0.24, 11.0, graphiteMat, gx, 0.2, -2);
      box(1.16, 0.055, 11.16, M.steel, gx, 2.065, -2);
      box(0.012, 0.022, 11.12, M.accent, gx - 0.555, 2.055, -2);
      box(0.012, 0.022, 11.12, M.accent, gx + 0.555, 2.055, -2);

      box(1.12, 2.0, 0.055, graphiteMat, gx, 1.0, 3.535);
      box(1.12, 2.0, 0.055, graphiteMat, gx, 1.0, -7.535);
      const endTex = AM.tex.deptSign(label, 'corredor ' + (rowIndex + 1), gondolaIcons[rowIndex], gondolaCodes[rowIndex]);
      const endMat = new THREE.MeshBasicMaterial({ map: endTex, transparent: true });
      plane(0.96, 0.36, endMat, gx, 1.82, 3.566);
      plane(0.96, 0.36, endMat, gx, 1.82, -7.566, Math.PI);

      const railTex = AM.tex.priceRail(bucket);
      const railGeo = new THREE.PlaneGeometry(11.0, 0.062);

      [-1, 1].forEach((side) => {
        postsZ.forEach((pz) => {
          postItems.push({ x: gx + side * 0.525, y: 1.03, z: pz, sx: 0.045, sy: 2.06, sz: 0.045 });
        });

        shelfHeights.forEach((sy) => {
          shelfBoards.push({ x: gx + side * 0.27, y: sy, z: -2, sx: 0.52, sy: 0.035, sz: 11.0 });
          railBacks.push({ x: gx + side * 0.53, y: sy - 0.014, z: -2, sx: 0.016, sy: 0.075, sz: 11.0 });
          ledItems.push({ x: gx + side * 0.50, y: sy - 0.026, z: -2, sx: 0.012, sy: 0.012, sz: 10.9 });
          postsZ.forEach((pz) => {
            bracketItems.push({ x: gx + side * 0.39, y: sy - 0.04, z: pz, sx: 0.18, sy: 0.05, sz: 0.035 });
          });
          layoutShelf(gx, side, sy, bucket, rowIndex);
        });

        const railMat = new THREE.MeshStandardMaterial({
          map: railTex, roughness: 0.5, metalness: 0.14,
          emissive: 0xffffff, emissiveMap: railTex, emissiveIntensity: 0.07,
        });
        const railMesh = new THREE.InstancedMesh(railGeo, railMat, shelfHeights.length);
        const rm = new THREE.Matrix4();
        const rq = new THREE.Quaternion();
        const rp = new THREE.Vector3();
        const rs = new THREE.Vector3(1, 1, 1);
        shelfHeights.forEach((sy, i) => {
          rq.setFromEuler(new THREE.Euler(0, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0));
          rp.set(gx + side * 0.539, sy - 0.012, -2);
          rm.compose(rp, rq, rs);
          railMesh.setMatrixAt(i, rm);
        });
        railMesh.instanceMatrix.needsUpdate = true;
        railMesh.castShadow = false;
        railMesh.frustumCulled = false;
        scene.add(railMesh);
      });

      addCollider(gx - 0.57, gx + 0.57, -7.56, 3.56);
    });

    instanced(new THREE.BoxGeometry(1, 1, 1), shelfBoards, true, boardMat);
    instanced(new THREE.BoxGeometry(1, 1, 1), postItems, true, M.steel);
    instanced(new THREE.BoxGeometry(1, 1, 1), bracketItems, true, graphiteMat);
    instanced(new THREE.BoxGeometry(1, 1, 1), railBacks, true, graphiteMat);
    instanced(new THREE.BoxGeometry(1, 1, 1), ledItems, false, ledMat);

    const packs = AM.buildPackSet(scene, packSlots, { interactive: true });
    const interactiveMeshes = packs.meshes;
    const productAnchors = packs.anchors;

    const raycaster = new THREE.Raycaster();
    const screenCenter = new THREE.Vector2(0, 0);
    const hoverColor = new THREE.Color(0x8bf7d0);
    const tempColor = new THREE.Color();
    let hovered = null;

    function restoreHover() {
      if (!hovered) return;
      hovered.mesh.setColorAt(hovered.instanceId, hovered.mesh.userData.baseColors[hovered.instanceId]);
      hovered.mesh.instanceColor.needsUpdate = true;
      hovered = null;
    }

    function pickProduct(camera, maxDist) {
      raycaster.far = maxDist || 3.2;
      raycaster.setFromCamera(screenCenter, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      for (let i = 0; i < hits.length; i++) {
        const hit = hits[i];
        const products = hit.object.userData.products;
        const item = products && products[hit.instanceId];
        if (item) return { mesh: hit.object, instanceId: hit.instanceId, item, distance: hit.distance };
      }
      return null;
    }

    function setProductHighlight(pick) {
      if (hovered && (!pick || pick.mesh !== hovered.mesh || pick.instanceId !== hovered.instanceId)) restoreHover();
      if (!pick || hovered) return;
      const base = pick.mesh.userData.baseColors[pick.instanceId];
      pick.mesh.setColorAt(pick.instanceId, tempColor.copy(base).lerp(hoverColor, 0.4));
      pick.mesh.instanceColor.needsUpdate = true;
      hovered = { mesh: pick.mesh, instanceId: pick.instanceId };
    }

    /* ---------- sinalização de corredor ---------- */
    const aisleSigns = [
      ['BEBIDAS', 'corredor 1', 'drink', '01', -4.5],
      ['MERCEARIA', 'corredor 2', 'box', '02', -0.5],
      ['LIMPEZA', 'higiene e limpeza', 'clean', '03', 3.5],
    ];
    aisleSigns.forEach(([label, sub, icon, code, x]) => {
      const tex = AM.tex.deptSign(label, sub, icon, code);
      box(1.74, 0.61, 0.04, M.wallDark, x, 2.86, 3.78);
      plane(1.7, 0.6, new THREE.MeshBasicMaterial({ map: tex, transparent: true }), x, 2.86, 3.81);
      box(0.02, 0.78, 0.02, M.steel, x - 0.72, 3.32, 3.78);
      box(0.02, 0.78, 0.02, M.steel, x + 0.72, 3.32, 3.78);
    });

    /* ---------- assinatura da marca na parede de fundo ---------- */
    box(5.6, 1.06, 0.05, M.wallDark, 0, 3.22, -12.86);
    const backGlow = plane(6.2, 1.35, new THREE.MeshBasicMaterial({
      map: glowTex, transparent: true, opacity: 0.32, depthWrite: false,
      blending: THREE.AdditiveBlending,
    }), 0, 3.22, -12.833);
    backGlow.castShadow = false;
    plane(5.2, 0.86, new THREE.MeshBasicMaterial({ map: logoTexture, transparent: true }), 0, 3.22, -12.83);

    /* ---------- geladeiras de frescos ---------- */
    const coldItems = catalogByCategory('bebidas');
    const fridgeSlots = [];
    [-8.6, -6.4, 6.4, 8.6].forEach((cx, ci) => {
      const g = new THREE.Group();
      g.position.set(cx, 0, -12.45);
      scene.add(g);

      box(2.0, 0.22, 0.8, M.steel, 0, 0.11, 0, g);
      box(0.07, 2.3, 0.8, M.steel, -0.97, 1.26, 0, g);
      box(0.07, 2.3, 0.8, M.steel, 0.97, 1.26, 0, g);
      box(2.0, 0.1, 0.8, M.steel, 0, 2.38, 0, g);
      box(2.0, 2.3, 0.05, M.wallDark, 0, 1.26, -0.37, g);

      const lightPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 1.95), new THREE.MeshBasicMaterial({ color: 0xdff3ec }));
      lightPanel.position.set(0, 1.28, -0.34);
      g.add(lightPanel);

      const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 2.06), M.glass);
      glass.position.set(0, 1.27, 0.41);
      g.add(glass);
      box(0.05, 2.12, 0.04, M.steel, -0.94, 1.27, 0.41, g);
      box(0.05, 2.12, 0.04, M.steel, 0.94, 1.27, 0.41, g);
      box(1.9, 0.05, 0.04, M.steel, 0, 2.32, 0.41, g);
      box(1.9, 0.05, 0.04, M.steel, 0, 0.24, 0.41, g);
      box(0.035, 0.82, 0.05, M.steel, -0.8, 1.32, 0.445, g);
      box(1.8, 0.025, 0.02, M.accent, 0, 0.265, 0.43, g);

      [0.52, 0.98, 1.44, 1.9].forEach((sy, si) => {
        box(1.8, 0.03, 0.55, M.white, 0, sy, 0.06, g);
        box(1.7, 0.045, 0.02, M.steelDark, 0, sy - 0.02, 0.34, g);
        let px = -0.78;
        let k = 0;
        while (px < 0.8) {
          const item = coldItems[(ci * 7 + si * 3 + k) % coldItems.length];
          const spec = AM.packSpec(item);
          if (px + spec.w / 2 > 0.82) break;
          fridgeSlots.push({
            x: cx + px + spec.w / 2,
            y: sy + 0.015 + spec.h / 2,
            z: -12.39,
            ry: 0,
            item,
          });
          px += spec.w + 0.035;
          k++;
        }
      });

      addCollider(cx - 1.02, cx + 1.02, -13, -12.03);
    });
    AM.buildPackSet(scene, fridgeSlots, { interactive: false });

    const dairyTex = AM.tex.deptSign('LATICÍNIOS', 'bebidas geladas · refrigerados', 'dairy', '04');
    [-7.5, 7.5].forEach((x) => {
      box(3.02, 1.06, 0.04, M.wallDark, x, 3.12, -12.52);
      plane(2.96, 1.04, new THREE.MeshBasicMaterial({ map: dairyTex, transparent: true }), x, 3.12, -12.49);
      box(0.02, 0.5, 0.02, M.steel, x - 1.2, 3.65, -12.52);
      box(0.02, 0.5, 0.02, M.steel, x + 1.2, 3.65, -12.52);
    });

    /* ---------- hortifruti ---------- */
    AM.buildProduce(scene);
    [[-7.2, -10.5], [-2.4, -10.5], [1.8, -10.5]].forEach(([cx, cz]) => {
      addCollider(cx - 0.93, cx + 0.93, cz - 0.5, cz + 0.5);
    });
    addCollider(-4.05, 4.05, -12.8, -11.83);

    const freshPanel = AM.tex.deptSign('HORTIFRÚTI', 'frescos selecionados todos os dias', 'leaf', '06');
    plane(3.5, 1.23, new THREE.MeshBasicMaterial({ map: freshPanel, transparent: true }), 0, 2.0, -12.83);

    /* ---------- padaria ---------- */
    AM.buildBakery(scene);
    addCollider(4.9, 7.5, -11.05, -9.95);

    /* ---------- armários inteligentes ---------- */
    box(0.42, 2.15, 4.0, M.wallDark, -10.72, 1.08, 6.2);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 5; col++) {
        const z = 4.55 + col * 0.78;
        const y = 0.66 + row * 0.82;
        box(0.03, 0.62, 0.7, M.steel, -10.5, y, z);
        box(0.012, 0.03, 0.5, M.accent, -10.48, y + 0.24, z);
      }
    }
    const lockerTex = AM.tex.aisleSign('RETIRADA', 'pedidos do app');
    plane(1.9, 0.6, new THREE.MeshBasicMaterial({ map: lockerTex }), -10.46, 2.62, 6.2, Math.PI / 2);
    addCollider(-11, -10.45, 4.15, 8.25);

    /* ---------- pôsteres ---------- */
    const poster1 = AM.tex.poster('SEM FILAS', 'pague pelo app e só saia', '#12433a', '#071b20');
    const poster2 = AM.tex.poster('COMPRE PELO APP', 'retire nos armários inteligentes', '#1c2f5a', '#0a1520');
    plane(1.3, 1.85, new THREE.MeshBasicMaterial({ map: poster1 }), 10.87, 1.78, 6.2, -Math.PI / 2);
    plane(1.3, 1.85, new THREE.MeshBasicMaterial({ map: poster2 }), 10.87, 1.78, 3.4, -Math.PI / 2);

    /* ---------- luminárias lineares do teto ---------- */
    function luminaire(x, z, len, rot) {
      const alongZ = !rot;
      box(alongZ ? 0.3 : len, 0.06, alongZ ? len : 0.3, M.steelDark, x, 3.72, z, ceilingGroup).castShadow = false;
      box(alongZ ? 0.2 : len - 0.08, 0.012, alongZ ? len - 0.08 : 0.2, M.lightDiffuser, x, 3.685, z, ceilingGroup).castShadow = false;
      box(alongZ ? 0.32 : 0.1, 0.02, alongZ ? 0.1 : 0.32, M.steel, x, 3.75, z, ceilingGroup).castShadow = false;
      const halo = new THREE.Mesh(
        new THREE.PlaneGeometry(alongZ ? 0.95 : len * 0.92, alongZ ? len * 0.92 : 0.95),
        new THREE.MeshBasicMaterial({
          map: glowTex, transparent: true, opacity: 0.16, depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.set(x, 3.672, z);
      ceilingGroup.add(halo);
    }
    [
      [-4.5, -2, 8.9], [-0.5, -2, 8.9], [3.5, -2, 8.9], [7.5, -2, 8.9],
      [-8.5, -4.0, 6.2], [-7.6, 6.4, 3.4], [7.4, 6.4, 3.4], [-9.3, 6.7, 3.2],
      [-2.4, -10.6, 3.4], [4.2, -10.6, 3.4],
    ].forEach(([x, z, len]) => luminaire(x, z, len, false));
    [[-10.6, 2.2], [10.6, 2.2], [-10.6, -6.5], [10.6, -6.5]].forEach(([x, z]) => {
      luminaire(x, z, 2.2, true);
    });

    /* ---------- fitas de piso ---------- */
    const arrowTex = AM.tex.arrow();
    const arrowMat = new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, depthWrite: false });
    function arrow(x, z, flip) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.25), arrowMat);
      m.rotation.x = -Math.PI / 2;
      if (flip) m.rotation.z = Math.PI;
      m.position.set(x, 0.013, z);
      scene.add(m);
    }
    arrow(-9.3, 6.9);
    arrow(-4.5, 6.4);
    arrow(-0.5, 6.4);
    arrow(3.5, 6.4);
    arrow(8.8, 5.9, true);

    const exitFloorTex = AM.tex.floorText('SAÍDA');
    const exitFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 0.85),
      new THREE.MeshBasicMaterial({ map: exitFloorTex, transparent: true, depthWrite: false })
    );
    exitFloor.rotation.x = -Math.PI / 2;
    exitFloor.rotation.z = Math.PI;
    exitFloor.position.set(8.8, 0.014, 7.4);
    scene.add(exitFloor);

    const warnLine = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.004, 0.07),
      new THREE.MeshBasicMaterial({ color: 0xffc24d, transparent: true, opacity: 0.55 })
    );
    warnLine.position.set(8.8, 0.012, 7.95);
    scene.add(warnLine);

    /* ---------- faixas e tapetes de circulação ---------- */
    gondolaRows.forEach((gx) => {
      box(1.24, 0.006, 0.09, M.steelDark, gx, 0.011, 3.64).castShadow = false;
      box(1.24, 0.006, 0.09, M.steelDark, gx, 0.011, -7.64).castShadow = false;
    });
    box(8.4, 0.006, 0.08, M.steelDark, 0, 0.011, -11.62).castShadow = false;
    box(8.4, 0.006, 0.08, M.steelDark, 0, 0.011, -9.4).castShadow = false;
    box(1.9, 0.035, 1.15, M.wallDark, -9.3, 0.017, 8.18).receiveShadow = true;
    box(4.1, 0.035, 1.0, M.wallDark, 8.8, 0.017, 8.55).receiveShadow = true;

    /* ---------- carrinhos ---------- */
    const wireTex = AM.tex.wireMesh().clone();
    wireTex.needsUpdate = true;
    wireTex.repeat.set(6, 6);
    const wireMat = new THREE.MeshStandardMaterial({
      map: wireTex, roughness: 0.42, metalness: 0.6, envMapIntensity: 0.9,
    });
    const cartSteelMat = new THREE.MeshStandardMaterial({
      color: 0xaeb8bf, roughness: 0.36, metalness: 0.72, envMapIntensity: 1.0,
      bumpMap: brushedTex, bumpScale: 0.0015,
    });
    const cartDarkMat = new THREE.MeshStandardMaterial({ color: 0x272f34, roughness: 0.6, metalness: 0.2 });
    const cartAccentMat = new THREE.MeshStandardMaterial({ color: 0x27e0a3, roughness: 0.4, metalness: 0.05 });
    const CART_POS = [[-8.55, 7.9], [-7.85, 7.9], [-7.15, 7.9]];
    const CART_YAW = 0.3;
    const cartWireParts = [];
    const cartSteelParts = [];
    const cartDarkParts = [];
    const cartAccentParts = [];
    const cartWheelParts = [];

    function cartPart(list, lx, ly, lz, sx, sy, sz) {
      const c = Math.cos(CART_YAW);
      const s = Math.sin(CART_YAW);
      CART_POS.forEach(([x, z]) => {
        list.push({
          x: x + lx * c + lz * s,
          y: ly,
          z: z - lx * s + lz * c,
          sx, sy, sz,
          ry: CART_YAW,
        });
      });
    }

    /* cesto vazado */
    cartPart(cartWireParts, 0, 0.53, 0, 0.5, 0.02, 0.8);
    [1, -1].forEach((sz) => cartPart(cartWireParts, 0, 0.69, sz * 0.395, 0.5, 0.32, 0.015));
    [1, -1].forEach((sx) => cartPart(cartWireParts, sx * 0.247, 0.69, 0, 0.015, 0.32, 0.8));
    [1, -1].forEach((sz) => cartPart(cartSteelParts, 0, 0.855, sz * 0.4, 0.54, 0.03, 0.03));
    [1, -1].forEach((sx) => cartPart(cartSteelParts, sx * 0.255, 0.855, 0, 0.03, 0.03, 0.84));

    /* estrutura e bandeja inferior */
    [1, -1].forEach((sx) => {
      [1, -1].forEach((sz) => cartPart(cartSteelParts, sx * 0.23, 0.34, sz * 0.38, 0.03, 0.4, 0.03));
    });
    cartPart(cartWireParts, 0, 0.17, 0, 0.5, 0.018, 0.72);
    [1, -1].forEach((sz) => cartPart(cartSteelParts, 0, 0.185, sz * 0.36, 0.54, 0.025, 0.025));
    [1, -1].forEach((sx) => cartPart(cartSteelParts, sx * 0.26, 0.185, 0, 0.025, 0.025, 0.74));

    /* alça e assento infantil */
    [1, -1].forEach((sx) => cartPart(cartSteelParts, sx * 0.25, 0.95, -0.47, 0.03, 0.22, 0.03));
    cartPart(cartSteelParts, 0, 1.06, -0.47, 0.56, 0.045, 0.045);
    cartPart(cartDarkParts, 0, 1.085, -0.5, 0.5, 0.035, 0.04);
    cartPart(cartDarkParts, 0, 0.885, -0.27, 0.3, 0.02, 0.19);
    cartPart(cartDarkParts, 0, 0.975, -0.365, 0.3, 0.18, 0.02);
    cartPart(cartAccentParts, 0, 0.71, 0.405, 0.16, 0.05, 0.006);

    /* rodízios */
    [1, -1].forEach((sx) => {
      [1, -1].forEach((sz) => {
        cartPart(cartDarkParts, sx * 0.23, 0.1, sz * 0.38, 0.045, 0.09, 0.05);
        cartPart(cartWheelParts, sx * 0.23, 0.055, sz * 0.38, 1, 1, 1);
      });
    });

    instanced(new THREE.BoxGeometry(1, 1, 1), cartWireParts, true, wireMat);
    instanced(new THREE.BoxGeometry(1, 1, 1), cartSteelParts, true, cartSteelMat);
    instanced(new THREE.BoxGeometry(1, 1, 1), cartDarkParts, true, cartDarkMat);
    instanced(new THREE.BoxGeometry(1, 1, 1), cartAccentParts, false, cartAccentMat);
    instanced(new THREE.CylinderGeometry(0.055, 0.055, 0.036, 14), cartWheelParts.map((w) => Object.assign({}, w, {
      rx: 0, ry: CART_YAW, rz: Math.PI / 2, color: 0x1d2226,
    })), true, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0.1 }));

    /* ---------- câmeras e sensores ---------- */
    function securityCamera(x, z, yaw) {
      const g = new THREE.Group();
      g.position.set(x, 3.62, z);
      g.rotation.y = yaw;
      scene.add(g);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.3, 10), M.steelDark);
      stem.position.y = 0.15;
      g.add(stem);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.16), M.white);
      body.position.set(0, -0.06, 0.02);
      body.castShadow = true;
      g.add(body);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.05, 14), M.wallDark);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, -0.06, 0.11);
      g.add(lens);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.012), M.accent);
      led.position.set(0.07, -0.02, 0.1);
      g.add(led);
    }
    securityCamera(-8.7, 7.3, 0.2);
    securityCamera(5.7, 7.2, -0.15);
    securityCamera(-6.3, -6.4, 0.1);
    securityCamera(6.3, -6.4, -0.1);

    const sensorItems = [];
    const sensorLedItems = [];
    gondolaRows.forEach((gx) => {
      [-1, 1].forEach((side) => {
        postsZ.forEach((pz) => {
          sensorItems.push({ x: gx + side * 0.55, y: 1.99, z: pz, sx: 0.05, sy: 0.08, sz: 0.15 });
          sensorLedItems.push({ x: gx + side * 0.576, y: 1.955, z: pz, sx: 0.012, sy: 0.018, sz: 0.018 });
        });
      });
    });
    instanced(new THREE.BoxGeometry(1, 1, 1), sensorItems, false, M.steelDark);
    instanced(new THREE.BoxGeometry(1, 1, 1), sensorLedItems, false, M.accent);

    /* ---------- lixeiras e cestinhas ---------- */
    function bin(x, z, color) {
      const bodyMat = new THREE.MeshStandardMaterial({ color: color || 0x252d32, roughness: 0.55, metalness: 0.35 });
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      scene.add(g);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.72, 20), bodyMat);
      drum.position.y = 0.36;
      drum.castShadow = true;
      drum.receiveShadow = true;
      g.add(drum);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.05, 20), M.steel);
      rim.position.y = 0.74;
      g.add(rim);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.08, 20), M.wallDark);
      lid.position.y = 0.775;
      g.add(lid);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.01), M.accent);
      band.position.set(0, 0.5, 0.23);
      g.add(band);
    }
    bin(-6.7, 7.05);
    bin(4.75, 5.35);
    bin(-10.32, -6.1);
    bin(-10.32, -5.45, 0x2e4a40);
    addCollider(-6.98, -6.42, 6.77, 7.33);

    const basketMat = new THREE.MeshStandardMaterial({ color: 0x27343a, roughness: 0.6, metalness: 0.15 });
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.36), basketMat);
      b.position.set(-6.85, 0.07 + i * 0.115, 6.15);
      b.rotation.y = 0.04 * (i % 2 ? 1 : -1);
      b.castShadow = true;
      b.receiveShadow = true;
      scene.add(b);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.02, 0.38), M.accent);
      rim.position.set(-6.85, 0.135 + i * 0.115, 6.15);
      scene.add(rim);
    }
    addCollider(-7.12, -6.58, 5.92, 6.4);

    /* ---------- animações ---------- */
    let doorT = 0;
    let doorTarget = 0;
    let gateT = 0;
    let gateTarget = 0;
    let entryAnimAt = 0;
    let exitAnimAt = 0;
    let elapsed = 0;

    function openDoors(open) {
      doorTarget = open ? 1 : 0;
      entryBarrier.enabled = !open;
    }

    function openGates(open) {
      gateTarget = open ? 1 : 0;
      gateBarriers.forEach((b) => { b.enabled = !open; });
      gateLamps.forEach((lamp) => lamp.material.color.set(open ? 0x2ee6a8 : 0xff4d4d));
      laneStripMats.forEach((mat) => mat.color.set(open ? 0x2ee6a8 : 0xff4d4d));
    }

    function tick(dt) {
      elapsed += dt;

      doorT += (doorTarget - doorT) * Math.min(1, dt * 2.4);
      doorLeft.rotation.y = -1.5 * doorT;
      doorRight.rotation.y = 1.5 * doorT;

      gateT += (gateTarget - gateT) * Math.min(1, dt * 2.6);
      for (const arm of gateArms) arm.rotation.y = -1.5 * gateT;

      entryKiosk.ring.scale.setScalar(1 + Math.sin(elapsed * 2.2) * 0.05);
      exitKiosk.ring.scale.setScalar(1 + Math.sin(elapsed * 2.2) * 0.05);

      if (entryScreen.state === 'scan' && elapsed - entryAnimAt > 0.12) {
        entryAnimAt = elapsed;
        entryScreen.draw('scan', null, elapsed);
      }
      if ((exitScreen.state === 'reading' || exitScreen.state === 'paying') && elapsed - exitAnimAt > 0.12) {
        exitAnimAt = elapsed;
        exitScreen.draw(exitScreen.state, exitScreen.data, elapsed);
      }
    }

    return {
      colliders,
      screens: { entry: entryScreen, exit: exitScreen },
      readerPos: new THREE.Vector3(-7.95, 0, 9.78),
      portalPos: new THREE.Vector3(5.35, 0, 8.15),
      productAnchors,
      pickProduct,
      setProductHighlight,
      openDoors,
      openGates,
      tick,
      setCeilingVisible(v) {
        ceilingGroup.visible = v;
      },
      setDoorGlow() {
        entryKiosk.ringMat.color.set(0x2ee6a8);
      },
    };
  };
})();
