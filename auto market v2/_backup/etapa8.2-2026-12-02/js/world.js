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
    const streetTex = AM.tex.asphalt().clone();
    streetTex.needsUpdate = true;
    streetTex.repeat.set(16, 2);
    const streetMat = new THREE.MeshStandardMaterial({ map: streetTex, roughness: 0.95 });
    const outside = plane(78, 7.0, streetMat, 0, -0.015, 15.05, 0, -Math.PI / 2);
    outside.receiveShadow = true;
    outside.castShadow = false;

    /* calçada em placas, guia e iluminação externa */
    const paverMat = new THREE.MeshStandardMaterial({ map: AM.tex.pavers(), roughness: 0.86, metalness: 0.02 });
    const walkway = box(30, 0.06, 2.6, paverMat, 0, 0.03, 10.5);
    walkway.castShadow = false;
    const curb = box(30, 0.09, 0.16, M.stone, 0, 0.045, 11.88);
    curb.castShadow = false;
    const farWalk = box(30, 0.06, 2.4, paverMat, 0, 0.03, 19.6);
    farWalk.castShadow = false;
    box(30, 0.09, 0.16, M.stone, 0, 0.045, 18.32).castShadow = false;

    /* extensão do quarteirão: calçadas e guias até os extremos da rua */
    [-30, 30].forEach((x) => {
      box(30, 0.06, 2.6, paverMat, x, 0.03, 10.5).castShadow = false;
      box(30, 0.06, 2.4, paverMat, x, 0.03, 19.6).castShadow = false;
      box(30, 0.09, 0.16, M.stone, x, 0.045, 11.88).castShadow = false;
      box(30, 0.09, 0.16, M.stone, x, 0.045, 18.32).castShadow = false;
    });
    /* guia rebaixada no acesso do estacionamento */
    box(2.5, 0.09, 0.16, M.stone, 16.25, 0.045, 11.88).castShadow = false;
    box(19.6, 0.09, 0.16, M.stone, 35.2, 0.045, 11.88).castShadow = false;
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
    const shrubMat = new THREE.MeshStandardMaterial({ color: 0x27471f, roughness: 0.86 });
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

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x46331f, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x1d3c22, roughness: 0.88 });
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

    cladBox(11.5, 5.4, 5.0, M.clad, -11.25, 2.7, 22.6);
    cladBox(7.0, 4.3, 4.6, M.cladWarm, -2.0, 2.15, 22.8);
    cladBox(12.0, 6.0, 5.3, M.clad, 7.5, 3.0, 22.9);

    box(11.7, 0.2, 5.3, M.wallDark, -11.25, 5.5, 22.6).castShadow = false;
    box(7.2, 0.18, 4.8, M.wallDark, -2.0, 4.39, 22.8).castShadow = false;
    box(12.2, 0.22, 5.5, M.wallDark, 7.5, 6.11, 22.9).castShadow = false;

    [[-17.0, 5.4], [-5.55, 5.4], [1.52, 6.0], [13.45, 6.0]].forEach(([x, h]) => {
      box(0.3, h, 0.24, M.stone, x, h / 2, x > 0 ? 20.21 : 20.06).castShadow = false;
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
    neighborShop(-11.2, 9.4, 20.1, 2.2, 0);
    neighborShop(-2.0, 5.4, 20.5, 2.1, 2);
    neighborShop(7.5, 10.4, 20.25, 2.25, 1);
    instanced(new THREE.BoxGeometry(1, 1, 1), shopFrameItems, false, M.steelDark);

    box(5.8, 0.12, 0.9, M.wallDark, -2.0, 2.62, 20.18).castShadow = false;
    box(5.4, 0.02, 0.7, shopLightMat, -2.0, 2.55, 20.18).castShadow = false;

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
    windowRow([-15.6, -14.05, -12.5, -10.95, -9.4, -7.85, -6.3], 3.4, 20.1, 0);
    windowRow([-15.6, -14.05, -12.5, -10.95, -9.4, -7.85, -6.3], 4.6, 20.1, 1);
    windowRow([-4.4, -2.8, -1.2, 0.4], 3.25, 20.5, 2);
    windowRow([2.6, 4.2, 5.8, 7.4, 9.0, 10.6, 12.2], 3.3, 20.25, 1);
    windowRow([2.6, 4.2, 5.8, 7.4, 9.0, 10.6, 12.2], 4.75, 20.25, 2);
    const windowGeo = new THREE.PlaneGeometry(1, 1);
    instanced(windowGeo, winLitItems, false, new THREE.MeshBasicMaterial({ map: AM.tex.windowGlow() }));
    instanced(windowGeo, winDarkItems, false, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    instanced(new THREE.BoxGeometry(1, 1, 1), winFrameItems, false, M.wallDark);
    instanced(new THREE.BoxGeometry(1, 1, 1), sillItems, false, M.stone);

    box(1.6, 0.5, 1.0, M.steelDark, -13.2, 5.65, 23.0).castShadow = false;
    box(1.1, 0.4, 0.8, M.steelDark, -9.2, 5.6, 23.8).castShadow = false;
    box(1.8, 0.55, 1.1, M.steelDark, 7.0, 6.27, 23.9).castShadow = false;

    function farLamp(x, z) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 4.4, 10), M.steelDark);
      pole.position.set(x, 2.2, z);
      scene.add(pole);
      box(0.07, 0.06, 1.0, M.steelDark, x, 4.34, z - 0.5).castShadow = false;
      box(0.24, 0.1, 0.36, M.wallDark, x, 4.3, z - 1.02).castShadow = false;
      box(0.18, 0.015, 0.3, M.lightDiffuser, x, 4.24, z - 1.02).castShadow = false;
    }
    farLamp(-12.4, 18.8);
    farLamp(3.0, 18.8);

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
    farTree(-14.4, 18.95, 0.95);
    farTree(11.8, 18.95, 0.85);

    /* ================================================================
       ETAPA 7B — quarteirão comercial em volta do AutoMarket
       ================================================================ */
    const NEAR_Z = 9.15;
    const FAR_Z = 20.1;

    const cladOlive = new THREE.MeshStandardMaterial({
      map: claddingTex, color: 0xc6c7b4, roughness: 0.9, metalness: 0.02,
      bumpMap: surfaceNoiseTex, bumpScale: 0.02,
    });
    const cladSand = new THREE.MeshStandardMaterial({
      map: claddingTex, color: 0xd9c7ac, roughness: 0.9, metalness: 0.02,
      bumpMap: surfaceNoiseTex, bumpScale: 0.02,
    });
    const cladRose = new THREE.MeshStandardMaterial({
      map: claddingTex, color: 0xcdb7a8, roughness: 0.9, metalness: 0.02,
      bumpMap: surfaceNoiseTex, bumpScale: 0.02,
    });
    const hedgeMat = new THREE.MeshStandardMaterial({
      color: 0x27461f, roughness: 0.95, bumpMap: surfaceNoiseTex, bumpScale: 0.05,
    });
    const awningGreen = new THREE.MeshStandardMaterial({ color: 0x40584a, roughness: 0.9, side: THREE.DoubleSide });
    const awningClay = new THREE.MeshStandardMaterial({ color: 0x8f5140, roughness: 0.9, side: THREE.DoubleSide });
    const awningSand = new THREE.MeshStandardMaterial({ color: 0x9a8261, roughness: 0.9, side: THREE.DoubleSide });
    const apronMat = new THREE.MeshStandardMaterial({
      color: 0x8f8a7f, roughness: 0.92, bumpMap: surfaceNoiseTex, bumpScale: 0.02,
    });
    const whitePaint = new THREE.MeshBasicMaterial({ color: 0xd6d2c6 });
    const carBodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.34, metalness: 0.5, envMapIntensity: 1.2,
    });
    const carGlassMat = new THREE.MeshStandardMaterial({
      color: 0x1c252c, roughness: 0.12, metalness: 0.55, envMapIntensity: 1.3,
    });
    const tyreMat = new THREE.MeshStandardMaterial({ color: 0x17191a, roughness: 0.92 });

    /* ---------- volumes dos vizinhos ---------- */
    function nbVolume(x, w, h, d, dir, mat) {
      const zc = dir > 0 ? NEAR_Z - d / 2 : FAR_Z + d / 2;
      cladBox(w, h, d, mat, x, h / 2, zc);
      box(w + 0.16, 0.2, d + 0.16, M.wallDark, x, h + 0.1, zc).castShadow = false;
      return zc;
    }

    /* lado do mercado (fachadas alinhadas, sem recuo) */
    nbVolume(14.35, 6.3, 5.2, 4.5, 1, M.cladWarm);   /* café */
    nbVolume(28.65, 6.3, 8.0, 5.0, 1, cladRose);     /* farmácia */
    nbVolume(34.4, 5.2, 6.4, 4.3, 1, M.clad);        /* papelaria */
    nbVolume(-14.4, 6.4, 5.8, 4.6, 1, M.clad);       /* padaria */
    nbVolume(-22.3, 9.4, 8.4, 5.0, 1, cladOlive);    /* pet shop */
    nbVolume(-32.0, 10.0, 6.6, 4.4, 1, cladSand);    /* mercearia */

    /* quadra oposta: extensões laterais */
    nbVolume(-22.0, 10.0, 7.6, 5.2, -1, cladRose);   /* restaurante */
    nbVolume(-32.0, 10.0, 9.2, 5.4, -1, M.clad);     /* academia */
    nbVolume(19.25, 11.55, 8.6, 5.4, -1, M.cladWarm);/* floricultura */
    nbVolume(31.0, 12.0, 6.4, 5.0, -1, cladOlive);   /* ótica */

    /* pilastras nos encontros dos prédios */
    [17.5, 25.5, 31.8, 11.26, -11.26, -17.6, -27.0, -37.0].forEach((x) => {
      box(0.3, 4.4, 0.24, M.stone, x, 2.2, 9.14).castShadow = false;
    });
    [13.45, 25.0, 37.0].forEach((x) => {
      box(0.3, 5.0, 0.24, M.stone, x, 2.5, 20.06).castShadow = false;
    });

    /* ---------- vitrines e letreiros dos vizinhos ---------- */
    const SHOP_BG = ['#33403b', '#3a332b', '#2b3442', '#43352c', '#2f3a33', '#3b2f38'];
    const shopSignsByLabel = {};
    function shopSignMat(label, idx) {
      if (!shopSignsByLabel[label]) {
        shopSignsByLabel[label] = new THREE.MeshBasicMaterial({
          map: AM.tex.shopSign(label, SHOP_BG[idx % SHOP_BG.length]),
        });
      }
      return shopSignsByLabel[label];
    }

    const nbShopFrames = [];
    function nbShopFront(sx, w, faceZ, dir, opts) {
      const h = 2.55;
      const n = Math.max(2, Math.round(w / 1.9));
      const paneW = (w - 0.36) / n;
      const midY = 0.18 + (h - 0.5) / 2;
      const paneH = h - 0.62;
      const ry = dir < 0 ? Math.PI : 0;
      for (let i = 0; i < n; i++) {
        const px = sx - w / 2 + 0.18 + paneW * (i + 0.5);
        const lit = opts.lit !== false && (i + (opts.seed || 0)) % 3 !== 2;
        plane(paneW - 0.08, paneH, lit ? shopInteriorMat : shopGlassMat, px, midY, faceZ + dir * 0.135, ry);
        nbShopFrames.push({ x: px - paneW / 2, y: midY, z: faceZ + dir * 0.16, sx: 0.08, sy: paneH + 0.06, sz: 0.09 });
      }
      nbShopFrames.push({ x: sx + w / 2 - 0.05, y: midY, z: faceZ + dir * 0.16, sx: 0.08, sy: paneH + 0.06, sz: 0.09 });
      box(w + 0.2, 0.26, 0.2, M.wallDark, sx, 0.13, faceZ + dir * 0.1).castShadow = false;
      box(w + 0.2, 0.62, 0.18, M.wallDark, sx, 2.42, faceZ + dir * 0.09).castShadow = false;
      box(w - 0.2, 0.02, 0.06, shopLightMat, sx, 2.13, faceZ + dir * 0.18).castShadow = false;
      const signW = Math.min(w - 1.0, 2.6);
      box(signW + 0.1, 0.74, 0.06, M.wallDark, sx, 3.0, faceZ + dir * 0.16).castShadow = false;
      plane(signW, 0.62, shopSignMat(opts.sign, opts.seed || 0), sx, 3.0, faceZ + dir * 0.2, ry);
      if (opts.awning) {
        const aw = box(w - 0.6, 0.05, 0.9, opts.awning, sx, 2.72, faceZ + dir * 0.5);
        aw.rotation.x = dir > 0 ? 0.2 : -0.2;
      }
    }

    nbShopFront(15.5, 3.4, NEAR_Z, 1, { seed: 0, sign: 'CAFÉ & PÃO', awning: awningGreen });
    nbShopFront(28.65, 5.0, NEAR_Z, 1, { seed: 1, sign: 'FARMÁCIA' });
    nbShopFront(34.4, 4.0, NEAR_Z, 1, { seed: 2, sign: 'PAPELARIA' });
    nbShopFront(-15.55, 3.5, NEAR_Z, 1, { seed: 3, sign: 'PADARIA', awning: awningClay });
    nbShopFront(-22.3, 8.0, NEAR_Z, 1, { seed: 4, sign: 'PET SHOP' });
    nbShopFront(-32.0, 8.8, NEAR_Z, 1, { seed: 5, sign: 'MERCEARIA' });

    nbShopFront(-22.0, 8.4, FAR_Z, -1, { seed: 0, sign: 'RESTAURANTE', awning: awningSand });
    nbShopFront(-32.0, 8.6, FAR_Z, -1, { seed: 1, sign: 'ACADEMIA' });
    nbShopFront(19.25, 9.6, FAR_Z, -1, { seed: 2, sign: 'FLORICULTURA', awning: awningGreen });
    nbShopFront(31.0, 9.4, FAR_Z, -1, { seed: 3, sign: 'ÓTICA' });

    /* ---------- janelas superiores (instanciadas) ---------- */
    const nbLit = [];
    const nbDark = [];
    const nbFrames = [];
    const nbSills = [];
    const LIT_TONES = [0xfff1d8, 0xf4ddb7, 0xe8d0a9];

    function nbWindow(x, y, z, ry, lit, seed) {
      const nx = Math.sin(ry);
      const nz = Math.cos(ry);
      const vertical = Math.abs(nx) > 0.5;
      (lit ? nbLit : nbDark).push({
        x, y, z, ry, sx: 1.05, sy: 1.3, sz: 1,
        color: lit ? LIT_TONES[seed % 3] : 0x1c262d,
      });
      nbFrames.push({
        x: x - nx * 0.065, y, z: z - nz * 0.065,
        sx: vertical ? 0.1 : 1.36, sy: 1.52, sz: vertical ? 1.36 : 0.1,
      });
      nbSills.push({
        x: x - nx * 0.085, y: y - 0.72, z: z - nz * 0.085,
        sx: vertical ? 0.22 : 1.38, sy: 0.09, sz: vertical ? 1.38 : 0.22,
      });
    }

    function nbRowZ(xs, y, faceZ, dir, seed) {
      xs.forEach((x, i) => {
        nbWindow(x, y, faceZ + dir * 0.075, dir < 0 ? Math.PI : 0, (i + seed) % 3 !== 1, i + seed);
      });
    }
    function nbRowX(zs, y, faceX, dir, seed) {
      zs.forEach((z, i) => {
        nbWindow(faceX + dir * 0.075, y, z, dir > 0 ? Math.PI / 2 : -Math.PI / 2, (i + seed) % 3 !== 1, i + seed);
      });
    }

    /* mercado: lado direito */
    nbRowZ([12.4, 14.1, 15.8], 4.15, NEAR_Z, 1, 0);
    nbRowZ([26.6, 28.65, 30.7], 4.15, NEAR_Z, 1, 2);
    nbRowZ([26.6, 28.65, 30.7], 6.35, NEAR_Z, 1, 1);
    nbRowZ([32.8, 34.4, 36.0], 4.15, NEAR_Z, 1, 2);
    /* mercado: lado esquerdo */
    nbRowZ([-16.7, -15.2, -13.7], 4.15, NEAR_Z, 1, 1);
    nbRowZ([-25.8, -24.0, -22.2, -20.4, -18.6], 4.15, NEAR_Z, 1, 2);
    nbRowZ([-25.8, -24.0, -22.2, -20.4, -18.6], 6.4, NEAR_Z, 1, 0);
    nbRowZ([-35.4, -33.6, -31.8, -30.0, -28.2], 4.15, NEAR_Z, 1, 1);
    /* quadra oposta */
    nbRowZ([-25.8, -24.1, -22.4, -20.7, -18.9], 4.35, FAR_Z, -1, 0);
    nbRowZ([-25.8, -24.1, -22.4, -20.7, -18.9], 6.55, FAR_Z, -1, 2);
    nbRowZ([-35.5, -33.7, -31.9, -30.1, -28.3], 4.35, FAR_Z, -1, 1);
    nbRowZ([-35.5, -33.7, -31.9, -30.1, -28.3], 6.9, FAR_Z, -1, 2);
    nbRowZ([14.6, 16.4, 18.2, 20.0, 21.8, 23.6], 4.35, FAR_Z, -1, 1);
    nbRowZ([14.6, 16.4, 18.2, 20.0, 21.8, 23.6], 6.55, FAR_Z, -1, 0);
    nbRowZ([26.2, 28.0, 29.8, 31.6, 33.4, 35.2], 4.35, FAR_Z, -1, 2);

    /* ---------- prédios que fecham a rua nas duas pontas ---------- */
    function endBlock(side) {
      const xFace = side * 37.0;
      const xc = side * 39.3;
      cladBox(4.6, 9.0, 13.6, side > 0 ? cladSand : M.clad, xc, 4.5, 14.2);
      box(4.75, 0.22, 13.75, M.wallDark, xc, 9.11, 14.2).castShadow = false;
      box(0.34, 9.0, 0.4, M.stone, xFace - side * 0.04, 4.5, 8.4).castShadow = false;
      box(0.34, 9.0, 0.4, M.stone, xFace - side * 0.04, 4.5, 20.0).castShadow = false;

      const ry = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      const zc = 11.55;
      [10.9, 12.1].forEach((pz, i) => {
        plane(1.1, 2.16, i === 0 ? shopInteriorMat : shopGlassMat, xFace - side * 0.135, 1.27, pz, ry);
      });
      [10.32, 11.5, 12.68].forEach((pz) => {
        box(0.16, 2.3, 0.08, M.steelDark, xFace - side * 0.16, 1.27, pz);
      });
      box(0.2, 0.26, 2.5, M.wallDark, xFace - side * 0.1, 0.13, zc).castShadow = false;
      box(0.18, 0.62, 2.5, M.wallDark, xFace - side * 0.09, 2.42, zc).castShadow = false;
      box(0.06, 0.02, 2.3, shopLightMat, xFace - side * 0.18, 2.13, zc).castShadow = false;
      box(0.06, 0.74, 2.5, M.wallDark, xFace - side * 0.16, 3.0, zc).castShadow = false;
      plane(2.4, 0.62, shopSignMat(side > 0 ? 'BAZAR' : 'BARBEARIA', 4), xFace - side * 0.2, 3.0, zc, ry);

      /* vitrines fechadas completam o embasamento da ponta da rua */
      box(0.2, 0.36, 13.4, M.stone, xFace - side * 0.1, 0.18, 14.2).castShadow = false;
      [15.2, 17.5].forEach((pz) => {
        plane(1.55, 2.1, shopGlassMat, xFace - side * 0.135, 1.28, pz, ry);
      });
      [14.2, 16.35, 18.5].forEach((pz) => {
        box(0.14, 2.26, 0.08, M.steelDark, xFace - side * 0.16, 1.28, pz);
      });
      box(0.18, 0.62, 4.9, M.wallDark, xFace - side * 0.09, 2.42, 16.35).castShadow = false;
      box(0.2, 0.26, 4.9, M.wallDark, xFace - side * 0.1, 0.13, 16.35).castShadow = false;
      box(0.06, 0.02, 4.7, shopLightMat, xFace - side * 0.18, 2.13, 16.35).castShadow = false;
      box(0.16, 8.6, 0.16, M.steelDark, xFace - side * 0.12, 4.3, 19.6).castShadow = false;

      nbRowX([9.3, 11.0, 12.7, 14.4, 16.1, 17.8, 19.5], 4.6, xFace, -side, side > 0 ? 0 : 1);
      nbRowX([9.3, 11.0, 12.7, 14.4, 16.1, 17.8, 19.5], 6.8, xFace, -side, side > 0 ? 2 : 0);
      addCollider(side > 0 ? 36.95 : -42.3, side > 0 ? 42.3 : -36.95, 7.25, 21.1);
    }
    endBlock(1);
    endBlock(-1);

    /* paredes laterais expostas no acesso do estacionamento */
    nbWindow(17.575, 3.85, 6.2, Math.PI / 2, false, 0);
    nbWindow(25.425, 4.15, 6.0, -Math.PI / 2, true, 2);
    nbWindow(25.425, 4.15, 7.6, -Math.PI / 2, false, 0);
    nbWindow(25.425, 6.35, 6.8, -Math.PI / 2, false, 1);
    box(0.55, 0.45, 0.7, M.steelDark, 17.78, 2.9, 7.6).castShadow = false;
    box(0.55, 0.45, 0.7, M.steelDark, 25.22, 3.1, 8.5).castShadow = false;
    box(0.12, 4.9, 0.12, M.steelDark, 17.56, 2.45, 8.9).castShadow = false;
    box(0.12, 7.6, 0.12, M.steelDark, 25.44, 3.8, 8.95).castShadow = false;
    box(0.12, 7.6, 0.12, M.steelDark, 25.44, 3.8, 4.5).castShadow = false;

    instanced(new THREE.PlaneGeometry(1, 1), nbLit, false, new THREE.MeshBasicMaterial({ map: AM.tex.windowGlow() }));
    instanced(new THREE.PlaneGeometry(1, 1), nbDark, false, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    instanced(new THREE.BoxGeometry(1, 1, 1), nbFrames, false, M.wallDark);
    instanced(new THREE.BoxGeometry(1, 1, 1), nbSills, false, M.stone);
    instanced(new THREE.BoxGeometry(1, 1, 1), nbShopFrames, false, M.steelDark);

    /* telhados: caixas d'água e condensadores */
    function waterTank(x, z, y) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 12), M.steelDark);
      tank.position.set(x, y + 0.55, z);
      tank.castShadow = false;
      scene.add(tank);
      box(0.7, 0.06, 0.7, M.wallDark, x, y + 0.03, z).castShadow = false;
    }
    waterTank(28.65, 6.9, 8.0);
    waterTank(-22.3, 6.9, 8.4);
    box(1.4, 0.5, 1.8, M.steelDark, -20.5, 7.85, 22.2).castShadow = false;
    box(1.1, 0.4, 1.1, M.steelDark, -33.2, 9.4, 23.2).castShadow = false;
    box(1.5, 0.52, 1.2, M.steelDark, 20.0, 8.86, 23.2).castShadow = false;
    box(1.0, 0.4, 0.9, M.steelDark, 14.6, 8.86, 23.0).castShadow = false;

    /* ---------- estacionamento do mercado ---------- */
    const lotFloor = box(8.0, 0.06, 4.5, M.asphalt, 21.5, 0.03, 6.95);
    lotFloor.castShadow = false;
    box(7.6, 0.008, 2.6, apronMat, 21.5, 0.064, 10.55).castShadow = false;
    [18.2, 20.5, 22.8, 25.1].forEach((x) => {
      box(0.07, 0.004, 3.9, whitePaint, x, 0.064, 6.95).castShadow = false;
    });
    box(8.0, 1.14, 0.14, M.stone, 21.5, 0.63, 4.82).castShadow = false;
    box(7.9, 0.6, 0.4, hedgeMat, 21.5, 1.5, 4.82);
    addCollider(17.4, 25.6, 4.7, 4.95);

    /* ---------- carros (instanciados) ---------- */
    const carBody = [];
    const carCabin = [];
    const carRoof = [];
    const carWheel = [];
    function addCar(cx, cz, alongZ, color) {
      if (!alongZ) {
        carBody.push({ x: cx, y: 0.72, z: cz, sx: 4.25, sy: 0.64, sz: 1.76, color });
        carCabin.push({ x: cx, y: 1.27, z: cz, sx: 2.15, sy: 0.58, sz: 1.56 });
        carRoof.push({ x: cx, y: 1.55, z: cz, sx: 1.95, sy: 0.06, sz: 1.4, color });
        [-1.42, 1.42].forEach((dx) => {
          [-0.86, 0.86].forEach((dz) => {
            carWheel.push({ x: cx + dx, y: 0.31, z: cz + dz, sx: 1, sy: 1, sz: 1, rx: Math.PI / 2 });
          });
        });
        addCollider(cx - 2.25, cx + 2.25, cz - 1.0, cz + 1.0);
      } else {
        carBody.push({ x: cx, y: 0.72, z: cz, sx: 1.76, sy: 0.64, sz: 4.25, color });
        carCabin.push({ x: cx, y: 1.27, z: cz, sx: 1.56, sy: 0.58, sz: 2.15 });
        carRoof.push({ x: cx, y: 1.55, z: cz, sx: 1.4, sy: 0.06, sz: 1.95, color });
        [-1.42, 1.42].forEach((dz) => {
          [-0.86, 0.86].forEach((dx) => {
            carWheel.push({ x: cx + dx, y: 0.31, z: cz + dz, sx: 1, sy: 1, sz: 1, rz: Math.PI / 2 });
          });
        });
        addCollider(cx - 1.0, cx + 1.0, cz - 2.25, cz + 2.25);
      }
    }
    addCar(-9.0, 17.35, false, 0xb7bbc0);
    addCar(-2.4, 17.35, false, 0x3d4247);
    addCar(5.4, 17.35, false, 0xe4e1d8);
    addCar(12.0, 17.35, false, 0x6a2f2f);
    addCar(19.35, 7.0, true, 0x2c3650);
    addCar(21.65, 7.0, true, 0x9c9383);
    addCar(23.95, 7.0, true, 0xbfc2c5);

    const cabinGeo = new THREE.CylinderGeometry(0.58, 0.7071, 1, 4, 1);
    cabinGeo.rotateY(Math.PI / 4);
    instanced(new THREE.BoxGeometry(1, 1, 1), carBody, true, carBodyMat);
    instanced(cabinGeo, carCabin, true, carGlassMat);
    instanced(new THREE.BoxGeometry(1, 1, 1), carRoof, true, carBodyMat);
    instanced(new THREE.CylinderGeometry(0.29, 0.29, 0.21, 10), carWheel, true, tyreMat);

    /* ---------- árvores e postes ao longo da rua ---------- */
    const nbTrunks = [];
    const nbCrowns = [];
    function nbTree(x, z, s, seed) {
      nbTrunks.push({ x, y: 1.3 * s, z, sx: s, sy: s, sz: s });
      [[0, 2.95, 0, 1], [-0.55, 2.6, 0.2, 0.74], [0.5, 2.68, -0.18, 0.8]].forEach(([ox, oy, oz, cs], i) => {
        nbCrowns.push({
          x: x + ox * s, y: oy * s, z: z + oz * s,
          sx: 0.95 * cs * s, sy: 0.92 * cs * s, sz: 0.95 * cs * s,
          color: [0x1f3d24, 0x1b3620, 0x234424][(i + seed) % 3],
        });
      });
      addCollider(x - 0.22, x + 0.22, z - 0.22, z + 0.22);
    }
    nbTree(-22, 11.5, 0.92, 0);
    nbTree(-30, 11.5, 0.86, 1);
    nbTree(15.8, 11.5, 0.78, 2);
    nbTree(30.5, 11.5, 0.9, 0);
    nbTree(-21, 18.95, 0.88, 1);
    nbTree(-29, 18.95, 0.94, 2);
    nbTree(17.5, 18.95, 0.82, 0);
    nbTree(26, 18.95, 0.9, 1);
    nbTree(34.5, 18.95, 0.84, 2);
    /* colisores das árvores/postes herdados da etapa 7A */
    addCollider(-14.6, -14.2, 18.75, 19.15);
    addCollider(11.6, 12.0, 18.75, 19.15);

    instanced(new THREE.CylinderGeometry(0.09, 0.14, 2.6, 8), nbTrunks, true, trunkMat);
    instanced(new THREE.IcosahedronGeometry(0.95, 1), nbCrowns, true, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));

    const nbLampSpots = [
      [-17.5, 11.5], [-28.5, 11.5], [32.5, 11.5],
      [-21.5, 18.9], [16.5, 18.9], [27.5, 18.9], [35.0, 18.9],
    ];
    const lampPoles = [];
    const lampArms = [];
    const lampHeads = [];
    const lampDiffusers = [];
    nbLampSpots.forEach(([x, z]) => {
      lampPoles.push({ x, y: 2.1, z, sx: 1, sy: 1.05, sz: 1 });
      lampArms.push({ x, y: 4.16, z: z - 0.46, sx: 1, sy: 1, sz: 1 });
      lampHeads.push({ x, y: 4.13, z: z - 0.98, sx: 1, sy: 1, sz: 1 });
      lampDiffusers.push({ x, y: 4.078, z: z - 0.98, sx: 1, sy: 1, sz: 1 });
      addCollider(x - 0.12, x + 0.12, z - 0.12, z + 0.12);
    });
    instanced(new THREE.CylinderGeometry(0.045, 0.06, 4.0, 8), lampPoles, true, M.steelDark);
    instanced(new THREE.BoxGeometry(0.06, 0.05, 0.95), lampArms, true, M.steelDark);
    instanced(new THREE.BoxGeometry(0.22, 0.09, 0.34), lampHeads, true, M.wallDark);
    instanced(new THREE.BoxGeometry(0.17, 0.015, 0.28), lampDiffusers, false, M.lightDiffuser);
    addCollider(-12.52, -12.28, 18.68, 18.92);
    addCollider(2.88, 3.12, 18.68, 18.92);

    /* ---------- faixas de pedestres e tampas de inspeção ---------- */
    [35.3, -35.3].forEach((x) => {
      for (let i = 0; i < 6; i++) {
        box(2.3, 0.006, 0.46, whitePaint, x, 0.005, 12.5 + i * 1.0).castShadow = false;
      }
    });
    [[3.2, 14.6], [-4.5, 16.2]].forEach(([x, z]) => {
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.012, 16), M.steelDark);
      lid.position.set(x, 0.002, z);
      lid.receiveShadow = true;
      scene.add(lid);
    });

    /* ---------- limites invisíveis integrados às fachadas ---------- */
    addCollider(11.18, 17.5, 4.0, 9.17);    /* café */
    addCollider(25.5, 37.05, 4.0, 9.17);    /* farmácia e papelaria */
    addCollider(-37.05, -11.18, 4.0, 9.17); /* padaria, pet shop e mercearia */
    addCollider(-37.2, 37.2, 20.02, 26.2);  /* quadra oposta inteira */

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
    /* sem bumpMap: batentes e folhas vistos de perto criavam moiré */
    const doorFrameMat = new THREE.MeshStandardMaterial({ color: 0x59636b, roughness: 0.42, metalness: 0.66, envMapIntensity: 1.0 });
    box(0.08, 2.72, 0.34, doorFrameMat, -10.33, 1.36, 9.0);
    box(0.08, 2.72, 0.34, doorFrameMat, -8.27, 1.36, 9.0);
    box(2.1, 0.1, 0.34, doorFrameMat, -9.3, 2.72, 9.0);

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
      box(0.05, 2.62, 0.07, doorFrameMat, dir * 0.02, 1.31, 0, group);
      box(0.05, 2.62, 0.07, doorFrameMat, dir * 0.99, 1.31, 0, group);
      box(1.0, 0.06, 0.07, doorFrameMat, dir * 0.5, 2.62, 0, group);
      box(1.0, 0.06, 0.07, doorFrameMat, dir * 0.5, 0.04, 0, group);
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
    box(0.05, 0.68, 1.9, M.wallDark, -10.86, 2.52, 7.55);
    plane(1.84, 0.65, new THREE.MeshBasicMaterial({ map: entranceSign, transparent: true }), -10.825, 2.52, 7.55, Math.PI / 2);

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
    plane(3.24, 1.14, new THREE.MeshBasicMaterial({ map: exitSignTex, transparent: true }), 8.75, 3.12, 8.82, Math.PI);

    /* sem bumpMap: montantes da esquadria de saída criavam moiré vistos de perto */
    const exitPostMat = new THREE.MeshStandardMaterial({ color: 0x2b3339, roughness: 0.42, metalness: 0.6, envMapIntensity: 0.9 });
    box(0.12, 2.86, 0.34, exitPostMat, 6.62, 1.43, 9.0);
    box(0.12, 2.86, 0.34, exitPostMat, 10.88, 1.43, 9.0);
    box(4.38, 0.14, 0.34, exitPostMat, 8.75, 2.79, 9.0);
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
    const catalogByCategory = (cat) => (catalog || []).filter((it) => it.category === cat);
    const byId = (ids) => {
      const list = (catalog || []).filter((it) => ids.indexOf(it.id) >= 0);
      return list.length ? list : catalogByCategory('mercearia');
    };
    const gondolaBuckets = [
      catalogByCategory('bebidas'),
      byId(['arroz', 'feijao', 'cafe', 'oleo', 'macarrao', 'atum']),
      byId(['chocolate', 'iogurte', 'pao', 'biscoito']),
      catalogByCategory('limpeza'),
    ];
    const gondolaLabels = ['BEBIDAS', 'MERCEARIA', 'DOCES & MATINAIS', 'LIMPEZA'];
    const gondolaSubs = ['águas, sucos e energéticos', 'arroz, feijão e café', 'chocolates, pães e biscoitos', 'higiene e limpeza'];
    const gondolaIcons = ['drink', 'box', 'box', 'clean'];
    const gondolaCodes = ['01', '02', '03', '04'];

    const boardMat = new THREE.MeshStandardMaterial({ color: 0xe4e7e5, roughness: 0.38, metalness: 0.42, envMapIntensity: 0.9 });
    const graphiteMat = new THREE.MeshStandardMaterial({ color: 0x262e34, roughness: 0.46, metalness: 0.45, envMapIntensity: 0.8 });
    // sem bumpMap: o brushed mapeado era fino demais para os montantes verticais e criava moiré
    const steelPostMat = new THREE.MeshStandardMaterial({ color: 0x5b666e, roughness: 0.4, metalness: 0.72, envMapIntensity: 1.0 });
    // tampo superior opaco (o steel polido ficava quase preto visto por baixo)
    const capMat = new THREE.MeshStandardMaterial({ color: 0x3d474e, roughness: 0.55, metalness: 0.28, envMapIntensity: 0.7 });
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

    const displaySlots = [];
    const ecGraphite = [];
    const ecOak = [];
    const ecSteel = [];
    const ecAccent = [];
    const ecDark = [];
    const promoEndcaps = [
      AM.tex.promoCard('LEVE 3, PAGUE 2', 'em bebidas selecionadas', 'R$ 7,90'),
      AM.tex.promoCard('CASA & LIMPEZA', 'kits para o mês inteiro', 'R$ 19,90'),
    ];

    function endcapDisplay(gx, rowIndex) {
      const zc = 3.86;
      ecGraphite.push({ x: gx, y: 0.06, z: zc, sx: 1.1, sy: 0.12, sz: 0.55 });
      ecGraphite.push({ x: gx, y: 0.84, z: zc - 0.24, sx: 1.1, sy: 1.55, sz: 0.04 });
      [1, -1].forEach((sx) => {
        ecOak.push({ x: gx + sx * 0.525, y: 0.84, z: zc, sx: 0.05, sy: 1.55, sz: 0.55 });
      });
      [0.36, 0.78, 1.2].forEach((sy) => {
        ecSteel.push({ x: gx, y: sy, z: zc, sx: 1.0, sy: 0.03, sz: 0.5 });
        ecAccent.push({ x: gx, y: sy - 0.016, z: zc + 0.25, sx: 0.98, sy: 0.012, sz: 0.012 });
      });
      ecSteel.push({ x: gx, y: 1.645, z: zc, sx: 1.13, sy: 0.05, sz: 0.58 });
      ecAccent.push({ x: gx, y: 1.632, z: zc + 0.29, sx: 1.04, sy: 0.018, sz: 0.018 });

      const bucket = gondolaBuckets[rowIndex];
      [0.36, 0.78, 1.2].forEach((sy, si) => {
        [-0.33, -0.11, 0.11, 0.33].forEach((dx, k) => {
          const item = bucket[(rowIndex * 3 + si * 4 + k) % bucket.length];
          const spec = AM.packSpec(item);
          displaySlots.push({
            x: gx + dx,
            y: sy + 0.015 + spec.h / 2,
            z: zc + (k % 2 ? -0.02 : 0.06),
            ry: 0,
            item,
          });
        });
      });

      const card = new THREE.Mesh(
        new THREE.PlaneGeometry(0.34, 0.45),
        new THREE.MeshBasicMaterial({ map: promoEndcaps[rowIndex % promoEndcaps.length], transparent: true })
      );
      card.position.set(gx, 1.9, zc + 0.02);
      card.rotation.x = 0.16;
      scene.add(card);
      ecDark.push({ x: gx, y: 1.9, z: zc - 0.05, sx: 0.4, sy: 0.5, sz: 0.02 });
      ecDark.push({ x: gx, y: 1.665, z: zc + 0.02, sx: 0.42, sy: 0.02, sz: 0.2 });
    }

    gondolaRows.forEach((gx, rowIndex) => {
      const bucket = gondolaBuckets[rowIndex];
      const label = gondolaLabels[rowIndex];
      const sub = gondolaSubs[rowIndex];

      box(1.14, 0.12, 11.16, graphiteMat, gx, 0.06, -2);
      box(0.06, 1.94, 11.0, backMat, gx, 1.07, -2);
      box(0.075, 0.24, 11.0, graphiteMat, gx, 0.2, -2);
      box(1.16, 0.055, 11.16, capMat, gx, 2.065, -2);
      box(0.012, 0.022, 11.12, M.accent, gx - 0.555, 2.055, -2);
      box(0.012, 0.022, 11.12, M.accent, gx + 0.555, 2.055, -2);

      box(1.12, 2.0, 0.055, graphiteMat, gx, 1.0, 3.535);
      box(1.12, 2.0, 0.055, graphiteMat, gx, 1.0, -7.535);
      const endTex = AM.tex.deptSign(label, sub, gondolaIcons[rowIndex], gondolaCodes[rowIndex]);
      const endMat = new THREE.MeshBasicMaterial({ map: endTex, transparent: true });
      box(1.04, 0.4, 0.04, M.wallDark, gx, 2.42, 3.58);
      plane(1.0, 0.4, endMat, gx, 2.42, 3.604);
      box(0.024, 0.36, 0.024, M.steelDark, gx - 0.42, 2.24, 3.585);
      box(0.024, 0.36, 0.024, M.steelDark, gx + 0.42, 2.24, 3.585);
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

      endcapDisplay(gx, rowIndex);
      addCollider(gx - 0.58, gx + 0.58, -7.56, 4.18);
    });

    instanced(new THREE.BoxGeometry(1, 1, 1), ecGraphite, true, graphiteMat);
    instanced(new THREE.BoxGeometry(1, 1, 1), ecOak, true, M.oak);
    instanced(new THREE.BoxGeometry(1, 1, 1), ecSteel, true, M.steel);
    instanced(new THREE.BoxGeometry(1, 1, 1), ecAccent, false, M.accent);
    instanced(new THREE.BoxGeometry(1, 1, 1), ecDark, true, M.wallDark);

    instanced(new THREE.BoxGeometry(1, 1, 1), shelfBoards, true, boardMat);
    instanced(new THREE.BoxGeometry(1, 1, 1), postItems, true, steelPostMat);
    instanced(new THREE.BoxGeometry(1, 1, 1), bracketItems, true, graphiteMat);
    instanced(new THREE.BoxGeometry(1, 1, 1), railBacks, true, graphiteMat);
    instanced(new THREE.BoxGeometry(1, 1, 1), ledItems, false, ledMat);

    const packs = AM.buildPackSet(scene, packSlots, { interactive: true });
    const interactiveMeshes = packs.meshes;
    const productAnchors = packs.anchors;
    AM.buildPackSet(scene, displaySlots, { interactive: false });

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

    /* ---------- sinalização suspensa de corredor ---------- */
    function aisleBlade(x, code, left, right, sub) {
      const z = 3.98;
      const tex = AM.tex.aisleBlade(code, left, right, sub);
      box(1.46, 0.47, 0.05, M.wallDark, x, 2.92, z, ceilingGroup);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
      plane(1.4, 0.44, mat, x, 2.92, z + 0.028, 0, 0, ceilingGroup);
      plane(1.4, 0.44, mat, x, 2.92, z - 0.028, Math.PI, 0, ceilingGroup);
      [-0.6, 0.6].forEach((dx) => {
        box(0.022, 0.86, 0.022, M.steelDark, x + dx, 3.47, z, ceilingGroup);
      });
      box(1.32, 0.02, 0.06, M.steelDark, x, 3.885, z, ceilingGroup);
    }
    aisleBlade(-4.5, '01', 'BEBIDAS', 'MERCEARIA', 'secos e básicos');
    aisleBlade(-0.5, '02', 'MERCEARIA', 'DOCES & MATINAIS', 'doces, pães e café');
    aisleBlade(3.5, '03', 'DOCES', 'LIMPEZA', 'higiene e limpeza');
    aisleBlade(7.5, '04', 'LIMPEZA', 'PADARIA & FRIOS', 'saída e pagamento ao fundo');

    /* ---------- assinatura da marca na parede de fundo ---------- */
    box(5.6, 1.06, 0.05, M.wallDark, 0, 3.22, -12.86);
    const backGlow = plane(6.2, 1.35, new THREE.MeshBasicMaterial({
      map: glowTex, transparent: true, opacity: 0.32, depthWrite: false,
      blending: THREE.AdditiveBlending,
    }), 0, 3.22, -12.833);
    backGlow.castShadow = false;
    plane(5.2, 0.86, new THREE.MeshBasicMaterial({ map: logoTexture, transparent: true }), 0, 3.22, -12.83);

    /* ---------- geladeiras setorizadas ---------- */
    const catalogById = {};
    (catalog || []).forEach((it) => { catalogById[it.id] = it; });
    const coldFridges = [
      { cx: -9.15, label: 'ÁGUAS & SUCOS', sub: 'água, sucos e isotônicos', ids: ['agua', 'suco'] },
      { cx: -5.95, label: 'LEITES & IOGURTES', sub: 'laticínios gelados', ids: ['leite', 'iogurte'] },
      { cx: 9.15, label: 'REFRIGERANTES', sub: 'refrigerantes e energéticos', ids: ['refrigerante', 'agua'] },
    ];
    const coldLedMat = new THREE.MeshBasicMaterial({ color: 0xdff3ec });
    const fridgeSlots = [];
    const fridgeW = 2.4;
    const fridgeD = 0.8;

    const fridgeSteel = [];
    const fridgeShell = [];
    const fridgeWhite = [];
    const fridgeDark = [];
    const fridgeLed = [];
    const fridgeAccent = [];
    const fridgeGlass = [];
    const fridgeLight = [];

    coldFridges.forEach((fd) => {
      const cx = fd.cx;
      const zc = -12.45;

      fridgeShell.push({ x: cx, y: 0.1, z: zc, sx: fridgeW, sy: 0.2, sz: fridgeD });
      [-1, 1].forEach((side) => {
        fridgeShell.push({ x: cx + side * (fridgeW / 2 - 0.04), y: 1.2, z: zc, sx: 0.08, sy: 2.4, sz: fridgeD });
      });
      fridgeShell.push({ x: cx, y: 2.36, z: zc, sx: fridgeW, sy: 0.08, sz: fridgeD });
      fridgeDark.push({ x: cx, y: 1.15, z: zc - 0.37, sx: fridgeW, sy: 2.3, sz: 0.06 });
      fridgeLight.push({ x: cx, y: 1.2, z: zc - 0.32, sx: fridgeW - 0.22, sy: 2.05, sz: 1 });

      [-1, 1].forEach((side) => {
        const dcx = side * fridgeW / 4;
        fridgeGlass.push({ x: cx + dcx, y: 1.22, z: zc + 0.39, sx: fridgeW / 2 - 0.1, sy: 2.04, sz: 1 });
        fridgeSteel.push({ x: cx + side * (fridgeW / 2 - 0.03), y: 1.22, z: zc + 0.39, sx: 0.05, sy: 2.2, sz: 0.04 });
        fridgeSteel.push({ x: cx, y: 1.22, z: zc + 0.39, sx: 0.04, sy: 2.2, sz: 0.04 });
        fridgeSteel.push({ x: cx + dcx, y: 2.3, z: zc + 0.39, sx: fridgeW / 2 - 0.06, sy: 0.05, sz: 0.04 });
        fridgeSteel.push({ x: cx + dcx, y: 0.16, z: zc + 0.39, sx: fridgeW / 2 - 0.06, sy: 0.05, sz: 0.04 });
        fridgeSteel.push({ x: cx + side * 0.09, y: 1.18, z: zc + 0.435, sx: 0.03, sy: 0.42, sz: 0.05 });
      });

      [0.22, 0.52, 0.98, 1.44, 1.9].forEach((sy) => {
        fridgeWhite.push({ x: cx, y: sy, z: zc + 0.03, sx: fridgeW - 0.24, sy: 0.03, sz: 0.56 });
        if (sy > 0.22) fridgeLed.push({ x: cx, y: sy - 0.02, z: zc + 0.3, sx: fridgeW - 0.32, sy: 0.012, sz: 0.012 });
      });

      const items = fd.ids.map((id) => catalogById[id]).filter(Boolean);
      [0.22, 0.52, 0.98, 1.44, 1.9].forEach((sy, si) => {
        [-0.9, -0.72, -0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54, 0.72, 0.9].forEach((px, pi) => {
          [-12.42, -12.2].forEach((pz, ri) => {
            const item = items[(si * 2 + pi * 3 + ri * 2) % items.length];
            if (!item) return;
            const spec = AM.packSpec(item);
            if (px + spec.w / 2 > fridgeW / 2 - 0.1) return;
            fridgeSlots.push({
              x: fd.cx + px,
              y: sy + 0.015 + spec.h / 2,
              z: pz,
              ry: 0,
              item,
            });
          });
        });
      });

      fridgeDark.push({ x: cx, y: 2.62, z: zc - 0.34, sx: fridgeW + 0.1, sy: 0.44, sz: 0.12 });
      const labelTex = AM.tex.fridgeLabel(fd.label, fd.sub);
      const label = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.44), new THREE.MeshBasicMaterial({ map: labelTex, transparent: true }));
      label.position.set(cx, 2.62, zc - 0.27);
      scene.add(label);
      fridgeAccent.push({ x: cx, y: 2.4, z: zc + 0.4, sx: fridgeW - 0.3, sy: 0.02, sz: 0.02 });

      addCollider(fd.cx - fridgeW / 2 - 0.02, fd.cx + fridgeW / 2 + 0.02, -13, -12.02);
    });

    instanced(new THREE.BoxGeometry(1, 1, 1), fridgeShell, true, new THREE.MeshStandardMaterial({ color: 0x4b545b, roughness: 0.44, metalness: 0.5 }));
    instanced(new THREE.BoxGeometry(1, 1, 1), fridgeSteel, true, M.steel);
    instanced(new THREE.BoxGeometry(1, 1, 1), fridgeWhite, true, M.white);
    instanced(new THREE.BoxGeometry(1, 1, 1), fridgeDark, true, M.wallDark);
    instanced(new THREE.BoxGeometry(1, 1, 1), fridgeLed, false, coldLedMat);
    instanced(new THREE.BoxGeometry(1, 1, 1), fridgeAccent, false, M.accent);
    instanced(new THREE.PlaneGeometry(1, 1), fridgeGlass, false, M.glass);
    instanced(new THREE.PlaneGeometry(1, 1), fridgeLight, false, coldLedMat);
    AM.buildPackSet(scene, fridgeSlots, { interactive: false });

    /* ---------- hortifruti ---------- */
    AM.buildProduce(scene);
    [[-7.2, -10.05], [-2.4, -10.05], [1.8, -10.05]].forEach(([cx, cz]) => {
      addCollider(cx - 0.99, cx + 0.99, cz - 0.51, cz + 0.51);
    });
    addCollider(-4.05, 4.05, -12.8, -11.83);

    const freshPanel = AM.tex.deptSign('HORTIFRÚTI', 'frescos selecionados todos os dias', 'leaf', '06');
    box(2.74, 1.02, 0.04, M.wallDark, 0, 1.66, -12.856);
    plane(2.66, 0.935, new THREE.MeshBasicMaterial({ map: freshPanel, transparent: true }), 0, 1.66, -12.828);

    /* ---------- padaria ---------- */
    AM.buildBakery(scene);
    addCollider(4.86, 7.64, -11.0, -10.0);
    addCollider(7.42, 8.3, -10.1, -9.55);

    /* ---------- armários inteligentes ---------- */
    box(0.42, 2.15, 4.0, M.wallDark, -10.72, 1.08, 6.2);
    const lockerDoorMat = new THREE.MeshStandardMaterial({ color: 0x6d7881, roughness: 0.52, metalness: 0.4 });
    const lockerDoorMatB = new THREE.MeshStandardMaterial({ color: 0x616c74, roughness: 0.56, metalness: 0.38 });
    const doorA = [];
    const doorB = [];
    const doorLeds = [];
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 5; col++) {
        const z = 4.55 + col * 0.78;
        const y = 0.66 + row * 0.82;
        ((row + col) % 2 ? doorA : doorB).push({ x: -10.5, y, z, sx: 0.03, sy: 0.62, sz: 0.7 });
        doorLeds.push({ x: -10.48, y: y + 0.24, z, sx: 0.012, sy: 0.03, sz: 0.5 });
      }
    }
    instanced(new THREE.BoxGeometry(1, 1, 1), doorA, true, lockerDoorMat);
    instanced(new THREE.BoxGeometry(1, 1, 1), doorB, true, lockerDoorMatB);
    instanced(new THREE.BoxGeometry(1, 1, 1), doorLeds, false, M.accent);
    const lockerTex = AM.tex.aisleSign('RETIRADA', 'pedidos do app');
    plane(1.9, 0.6, new THREE.MeshBasicMaterial({ map: lockerTex }), -10.46, 2.62, 5.3, Math.PI / 2);
    addCollider(-11, -10.45, 4.15, 8.25);

    /* ---------- pôsteres ---------- */
    const poster1 = AM.tex.poster('SEM FILAS', 'pague pelo app e só saia', '#12433a', '#071b20');
    const poster2 = AM.tex.poster('COMPRE PELO APP', 'retire nos armários inteligentes', '#1c2f5a', '#0a1520');
    plane(1.3, 1.85, new THREE.MeshBasicMaterial({ map: poster1 }), 10.87, 1.78, 6.2, -Math.PI / 2);
    plane(1.3, 1.85, new THREE.MeshBasicMaterial({ map: poster2 }), 10.87, 1.78, 3.4, -Math.PI / 2);

    /* ---------- bancada de embalagem (parede direita) ---------- */
    box(0.78, 0.78, 1.16, graphiteMat, 10.44, 0.43, 4.75);
    box(0.84, 0.05, 1.24, M.stone, 10.41, 0.9, 4.75);
    box(0.02, 0.022, 1.16, M.accent, 10.0, 0.912, 4.75).castShadow = false;
    box(0.8, 0.1, 1.2, M.steelDark, 10.42, 0.05, 4.75);
    const kraftTex = AM.tex.kraft();
    const kraftMatW = new THREE.MeshStandardMaterial({ map: kraftTex, roughness: 0.86 });
    for (let i = 0; i < 8; i++) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.018, 0.44), kraftMatW);
      bag.position.set(10.46, 0.935 + i * 0.019, 4.42);
      bag.rotation.y = 0.03 * (i % 3 - 1);
      bag.castShadow = true;
      bag.receiveShadow = true;
      scene.add(bag);
    }
    box(0.12, 0.14, 0.12, M.steel, 10.28, 0.995, 5.08);
    box(0.32, 0.04, 1.02, M.oak, 10.66, 1.5, 4.75);
    [-0.38, 0.38].forEach((dz) => box(0.18, 0.04, 0.04, M.steel, 10.62, 1.44, 4.75 + dz));
    for (let i = 0; i < 4; i++) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.42, 0.3), kraftMatW);
      bag.position.set(10.75, 1.73, 4.46 + i * 0.19);
      bag.castShadow = true;
      scene.add(bag);
    }
    const packSign = AM.tex.deptSign('EMBALAGEM', 'apoio à saída', 'box', '07');
    box(0.9, 0.34, 0.04, M.wallDark, 10.84, 1.95, 4.75).rotation.y = -Math.PI / 2;
    plane(0.84, 0.295, new THREE.MeshBasicMaterial({ map: packSign, transparent: true }), 10.815, 1.95, 4.75, -Math.PI / 2);
    addCollider(10.0, 10.86, 4.12, 5.36);

    /* ---------- ilha promocional central ---------- */
    const islandX = -3.0;
    const islandZ = 6.05;
    box(1.34, 0.1, 0.84, graphiteMat, islandX, 0.05, islandZ);
    box(1.24, 0.5, 0.74, M.oak, islandX, 0.35, islandZ);
    box(1.4, 0.05, 0.9, M.stone, islandX, 0.6, islandZ);
    box(1.3, 0.02, 0.02, M.accent, islandX, 0.578, islandZ + 0.46);
    box(0.03, 0.66, 0.03, M.steel, islandX - 0.5, 0.95, islandZ - 0.32);
    box(0.03, 0.66, 0.03, M.steel, islandX + 0.5, 0.95, islandZ - 0.32);
    box(0.92, 0.48, 0.04, M.wallDark, islandX, 1.31, islandZ - 0.34);
    const promoA = AM.tex.promoCard('OFERTA RELÂMPAGO', 'café e chocolate', 'R$ 12,90');
    const promoB = AM.tex.promoCard('KIT CAFÉ', 'café + biscoito', 'R$ 24,90');
    [promoA, promoB].forEach((tex, i) => {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.45), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
      card.position.set(islandX + (i ? 0.22 : -0.22), 1.31, islandZ - 0.317);
      scene.add(card);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.45), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
      back.position.set(islandX + (i ? 0.22 : -0.22), 1.31, islandZ - 0.363);
      back.rotation.y = Math.PI;
      scene.add(back);
    });
    box(1.2, 0.015, 0.015, ledMat, islandX, 0.62, islandZ + 0.44).castShadow = false;

    const promoItems = byId(['chocolate', 'biscoito', 'cafe', 'atum', 'iogurte', 'macarrao']);
    const promoSlots = [];
    [-0.44, -0.15, 0.14, 0.43].forEach((dx, k) => {
      const item = promoItems[k % promoItems.length];
      const spec = AM.packSpec(item);
      promoSlots.push({ x: islandX + dx, y: 0.625 + spec.h / 2, z: islandZ + 0.1, ry: 0, item });
      const item2 = promoItems[(k + 2) % promoItems.length];
      const spec2 = AM.packSpec(item2);
      promoSlots.push({ x: islandX + dx, y: 0.625 + spec2.h / 2, z: islandZ - 0.16, ry: 0, item: item2 });
    });
    AM.buildPackSet(scene, promoSlots, { interactive: false });
    addCollider(islandX - 0.72, islandX + 0.72, islandZ - 0.47, islandZ + 0.47);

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
      [-2.4, -10.6, 3.4], [4.2, -10.6, 3.4], [6.35, -10.4, 2.2],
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

    /* faixas-guia discretas de circulação */
    const guideMat = new THREE.MeshStandardMaterial({
      color: 0x1f8f6f, roughness: 0.55, metalness: 0.12,
      emissive: 0x0a3f2e, emissiveIntensity: 0.4,
    });
    box(0.06, 0.004, 3.3, guideMat, -9.3, 0.012, 5.9).castShadow = false;
    box(19.2, 0.004, 0.06, guideMat, 0.8, 0.012, 4.3).castShadow = false;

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
    const CART_POS = [[-8.35, 7.9], [-7.65, 7.9], [-6.95, 7.9]];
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
    addCollider(-8.78, -6.52, 7.42, 8.38);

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
    securityCamera(0.4, 5.0, -0.05);
    securityCamera(9.6, -10.6, 0.25);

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
    bin(4.75, 5.35);
    bin(-10.32, -6.1);
    bin(-10.32, -5.45, 0x2e4a40);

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
