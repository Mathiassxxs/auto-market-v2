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

    scene.environment = AM.tex.envCube();

    const M = {
      floor: new THREE.MeshStandardMaterial({ map: AM.tex.floor(), roughness: 0.5, metalness: 0.06, envMapIntensity: 0.35 }),
      asphalt: new THREE.MeshStandardMaterial({ map: AM.tex.asphalt(), roughness: 0.95 }),
      ceiling: new THREE.MeshStandardMaterial({
        map: ceilTexture, emissiveMap: ceilTexture, emissive: 0xffffff,
        emissiveIntensity: 0.16, roughness: 0.92,
      }),
      wall: new THREE.MeshStandardMaterial({ color: 0xe3ded4, roughness: 0.9 }),
      wallWarm: new THREE.MeshStandardMaterial({ color: 0xd8d1c3, roughness: 0.9 }),
      wallDark: new THREE.MeshStandardMaterial({ color: 0x1c2327, roughness: 0.6, metalness: 0.2 }),
      steel: new THREE.MeshStandardMaterial({ color: 0x59636b, roughness: 0.34, metalness: 0.78, envMapIntensity: 1.1 }),
      steelDark: new THREE.MeshStandardMaterial({ color: 0x2b3339, roughness: 0.42, metalness: 0.65, envMapIntensity: 0.9 }),
      white: new THREE.MeshStandardMaterial({ color: 0xf2efe7, roughness: 0.7 }),
      oak: new THREE.MeshStandardMaterial({ color: 0xc8a878, roughness: 0.8 }),
      accent: new THREE.MeshStandardMaterial({ color: 0x27e0a3, roughness: 0.35, emissive: 0x0f6b4d, emissiveIntensity: 0.5 }),
      glass: new THREE.MeshStandardMaterial({
        color: 0xcdf5e9, transparent: true, opacity: 0.14, roughness: 0.04,
        metalness: 0.2, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5,
      }),
      lightStrip: new THREE.MeshBasicMaterial({ color: 0xfff6e4 }),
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

    const outside = plane(27, 4.4, M.asphalt, 0, -0.02, 11.2, 0, -Math.PI / 2);
    outside.receiveShadow = true;

    const backdrop = plane(36, 9, new THREE.MeshBasicMaterial({ map: AM.tex.backdrop() }), 0, 4.2, 13.6, Math.PI);
    backdrop.castShadow = false;
    backdrop.receiveShadow = false;

    /* ---------- teto ---------- */
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), M.ceiling);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, ROOM.height, -2);
    ceiling.receiveShadow = false;
    ceiling.castShadow = false;
    scene.add(ceiling);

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
    const logoTex = AM.tex.logo('AUTO', 'MARKET', 'MERCADO AUTÔNOMO · 24H');
    box(4.7, 1.16, 0.06, M.steel, -9.3, 3.34, 9.12).castShadow = false;
    plane(4.2, 0.86, new THREE.MeshBasicMaterial({ map: logoTex, transparent: true }), -9.3, 3.34, 9.16);
    box(3.86, 1.22, 0.06, M.steel, -9.3, 3.22, 8.88).castShadow = false;
    plane(3.4, 0.93, new THREE.MeshBasicMaterial({ map: logoTex, transparent: true }), -9.3, 3.22, 8.84, Math.PI);

    /* ---------- acentos da fachada ---------- */
    box(0.05, 2.35, 0.03, M.accent, -10.86, 1.6, 9.13).castShadow = false;
    box(0.05, 2.35, 0.03, M.accent, -7.74, 1.6, 9.13).castShadow = false;
    box(0.05, 0.04, 0.03, M.accent, 6.75, 2.75, 9.13).castShadow = false;

    /* ---------- totens ---------- */
    function kiosk(x, z, rotY, screenApi) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      scene.add(g);

      box(0.62, 0.06, 0.5, M.steel, 0, 0.03, 0, g);
      box(0.5, 1.0, 0.34, M.white, 0, 0.53, 0, g);
      box(0.54, 0.1, 0.38, M.steel, 0, 1.05, 0, g);
      box(0.52, 0.72, 0.1, M.wallDark, 0, 1.44, 0, g);
      box(0.54, 0.03, 0.12, M.accent, 0, 1.8, 0, g);

      const screenMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.43, 0.66),
        new THREE.MeshBasicMaterial({ map: screenApi.texture })
      );
      screenMesh.position.set(0, 1.44, 0.052);
      g.add(screenMesh);

      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.018, 24), M.accent);
      pad.position.set(0, 1.09, 0.06);
      g.add(pad);

      const ringMat = new THREE.MeshBasicMaterial({ color: 0x2ee6a8, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.6, 42), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.012;
      g.add(ring);

      return { group: g, ring, ringMat, screenMesh };
    }

    const entryScreen = AM.tex.screen(AM.tex.drawEntry);
    const exitScreen = AM.tex.screen(AM.tex.drawExit);
    const entryKiosk = kiosk(-7.95, 9.78, 0, entryScreen);
    const exitKiosk = kiosk(5.35, 8.15, Math.PI, exitScreen);
    addCollider(-8.28, -7.62, 9.5, 10.02);
    addCollider(5.02, 5.68, 7.93, 8.37);

    /* ---------- catracas de saída ---------- */
    const dividers = [6.75, 8.15, 9.55, 10.85];
    const gateArms = [];
    const gateLamps = [];
    const cartArmMat = new THREE.MeshStandardMaterial({ color: 0xbfc7cd, roughness: 0.4, metalness: 0.6 });

    dividers.forEach((x) => {
      box(0.26, 1.12, 0.78, M.white, x, 0.56, 8.55);
      box(0.29, 0.06, 0.82, M.steel, x, 1.15, 8.55);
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
    }

    box(4.35, 0.1, 0.1, M.steel, 8.8, 2.38, 8.55);
    box(4.2, 0.02, 0.03, M.accent, 8.8, 2.32, 8.55);
    dividers.forEach((x) => addCollider(x - 0.16, x + 0.16, 8.06, 9.16));

    /* barreiras das pistas: bloqueiam a passagem até o pagamento */
    const gateBarriers = [];
    for (let i = 0; i < 3; i++) {
      gateBarriers.push(addCollider(dividers[i] + 0.16, dividers[i + 1] - 0.16, 8.06, 9.04));
    }

    const exitSignTex = AM.tex.aisleSign('SAÍDA', 'checkout automático');
    plane(3.3, 1.03, new THREE.MeshBasicMaterial({ map: exitSignTex }), 8.75, 3.0, 8.88, Math.PI);
    plane(3.3, 1.03, new THREE.MeshBasicMaterial({ map: exitSignTex }), 8.75, 3.0, 9.14);

    /* ---------- gôndolas ---------- */
    const gondolaRows = [-6.5, -2.5, 1.5, 5.5];
    const shelfHeights = [0.42, 0.86, 1.3, 1.66];
    const gondolaCategories = ['bebidas', 'mercearia', 'mercearia', 'limpeza'];
    const gondolaLabels = ['BEBIDAS', 'MERCEARIA', 'MERCEARIA', 'LIMPEZA'];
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
      const endTex = AM.tex.aisleSign(label, 'corredor ' + (rowIndex + 1));
      const endMat = new THREE.MeshBasicMaterial({ map: endTex });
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
      ['BEBIDAS', 'corredor 1', -4.5],
      ['MERCEARIA', 'corredor 2', -0.5],
      ['LIMPEZA', 'corredor 3', 3.5],
    ];
    aisleSigns.forEach(([label, sub, x]) => {
      const tex = AM.tex.aisleSign(label, sub);
      box(1.62, 0.5, 0.035, M.wallDark, x, 2.85, 3.78);
      plane(1.6, 0.48, new THREE.MeshBasicMaterial({ map: tex }), x, 2.85, 3.81);
      box(0.02, 0.8, 0.02, M.steel, x - 0.7, 3.32, 3.78);
      box(0.02, 0.8, 0.02, M.steel, x + 0.7, 3.32, 3.78);
    });

    /* ---------- letreiro da parede de fundo ---------- */
    const wallSign = AM.tex.wallPanel('AUTO MARKET', 'tecnologia que elimina a fila');
    plane(7.8, 2.12, new THREE.MeshBasicMaterial({ map: wallSign, transparent: true }), 0, 3.02, -12.86);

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

      [0.52, 0.98, 1.44, 1.9].forEach((sy, si) => {
        box(1.8, 0.03, 0.55, M.white, 0, sy, 0.06, g);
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

    /* ---------- hortifruti ---------- */
    AM.buildProduce(scene);
    [[-7.2, -10.5], [-2.4, -10.5], [1.8, -10.5]].forEach(([cx, cz]) => {
      addCollider(cx - 0.93, cx + 0.93, cz - 0.5, cz + 0.5);
    });
    addCollider(-4.05, 4.05, -12.8, -11.83);

    const freshPanel = AM.tex.wallPanel('HORTIFRUTI', 'frescos selecionados todos os dias');
    plane(4.4, 1.2, new THREE.MeshBasicMaterial({ map: freshPanel, transparent: true }), 0, 1.34, -12.86);

    /* ---------- padaria ---------- */
    box(2.5, 0.95, 1.0, M.oak, 6.2, 0.475, -10.5);
    box(2.56, 0.06, 1.06, M.white, 6.2, 0.98, -10.5);
    box(2.6, 0.07, 1.2, M.wallDark, 6.2, 2.3, -10.4);
    const bakeryGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.0), new THREE.MeshBasicMaterial({ color: 0xffe4b0 }));
    bakeryGlow.rotation.x = Math.PI / 2;
    bakeryGlow.position.set(6.2, 2.26, -10.4);
    scene.add(bakeryGlow);
    box(0.04, 1.28, 0.04, M.steel, 5.06, 1.65, -9.95);
    box(0.04, 1.28, 0.04, M.steel, 7.34, 1.65, -9.95);

    const breadItems = [];
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 6; i++) {
        breadItems.push({
          x: 5.15 + i * 0.38 + (rnd() - 0.5) * 0.04,
          y: 1.07,
          z: -10.3 - row * 0.42 + (rnd() - 0.5) * 0.05,
          sx: 0.058, sy: 0.058, sz: 0.058,
          ry: (rnd() - 0.5) * 0.35, rz: Math.PI / 2,
          color: [0xc98a4b, 0xb87736, 0xd9a467][i % 3],
        });
      }
    }
    instanced(new THREE.CapsuleGeometry(1, 1.6, 4, 10), breadItems);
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

    /* ---------- luzes do teto (faixas) ---------- */
    [[-4.5, -2, 8.6], [-0.5, -2, 8.6], [3.5, -2, 8.6], [-7.6, 6.4, 3.4], [7.4, 6.4, 3.4], [-9.3, 6.7, 3.2], [-2.4, -10.6, 3.4], [4.2, -10.6, 3.4]].forEach(([x, z, len]) => {
      box(0.16, 0.02, len, M.lightStrip, x, 3.87, z).castShadow = false;
    });
    [[-10.6, 2.2], [10.6, 2.2], [-10.6, -6.5], [10.6, -6.5]].forEach(([x, z]) => {
      box(2.2, 0.02, 0.16, M.lightStrip, x, 3.87, z).castShadow = false;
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

    /* ---------- carrinhos ---------- */
    const cartMetal = new THREE.MeshStandardMaterial({ color: 0xb7c0c7, roughness: 0.42, metalness: 0.65 });
    [[-8.55, 7.9], [-7.85, 7.9], [-7.15, 7.9]].forEach(([x, z]) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = 0.3;
      scene.add(g);
      const basket = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.82), cartMetal);
      basket.position.set(0, 0.66, 0);
      basket.castShadow = true;
      basket.receiveShadow = true;
      g.add(basket);
      box(0.56, 0.04, 0.86, M.steel, 0, 0.85, 0, g);
      box(0.04, 0.52, 0.04, M.steel, -0.25, 0.3, 0.4, g);
      box(0.04, 0.52, 0.04, M.steel, 0.25, 0.3, 0.4, g);
      box(0.04, 0.5, 0.04, M.steel, -0.25, 0.3, -0.4, g);
      box(0.04, 0.5, 0.04, M.steel, 0.25, 0.3, -0.4, g);
      box(0.56, 0.05, 0.05, M.accent, 0, 0.98, 0.43, g);
      const wheelGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12);
      [[-0.24, 0.4], [0.24, 0.4], [-0.24, -0.4], [0.24, -0.4]].forEach(([wx, wz]) => {
        const wheel = new THREE.Mesh(wheelGeo, M.wallDark);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.05, wz);
        g.add(wheel);
      });
    });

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
        ceiling.visible = v;
      },
      setDoorGlow() {
        entryKiosk.ringMat.color.set(0x2ee6a8);
      },
    };
  };
})();
