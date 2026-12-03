(function () {
  const AM = (window.AM = window.AM || {});

  const SPECS = {
    leite: { type: 'tetra', w: 0.07, d: 0.07, h: 0.24 },
    refrigerante: { type: 'pet', w: 0.1, d: 0.1, h: 0.315 },
    agua: { type: 'pet', w: 0.068, d: 0.068, h: 0.25 },
    suco: { type: 'tetra', w: 0.08, d: 0.08, h: 0.25 },
    arroz: { type: 'bag', w: 0.19, d: 0.075, h: 0.27 },
    feijao: { type: 'bag', w: 0.16, d: 0.065, h: 0.225 },
    cafe: { type: 'brick', w: 0.115, d: 0.065, h: 0.2 },
    oleo: { type: 'pet', w: 0.076, d: 0.076, h: 0.26 },
    macarrao: { type: 'bag', w: 0.13, d: 0.05, h: 0.245 },
    chocolate: { type: 'bar', w: 0.115, d: 0.034, h: 0.165 },
    iogurte: { type: 'tub', w: 0.075, d: 0.075, h: 0.095 },
    pao: { type: 'breadbag', w: 0.165, d: 0.085, h: 0.235 },
    biscoito: { type: 'bag', w: 0.13, d: 0.05, h: 0.2 },
    atum: { type: 'can', w: 0.078, d: 0.078, h: 0.046 },
    sabao: { type: 'brick', w: 0.165, d: 0.09, h: 0.265 },
    detergente: { type: 'squeeze', w: 0.068, d: 0.068, h: 0.225 },
    sabonete: { type: 'brick', w: 0.095, d: 0.042, h: 0.145 },
    amaciante: { type: 'jug', w: 0.105, d: 0.105, h: 0.29 },
  };

  AM.packSpec = function (item) {
    if (item && SPECS[item.id]) return SPECS[item.id];
    return item && item.kind === 'bottle'
      ? { type: 'pet', w: 0.08, d: 0.08, h: 0.26 }
      : { type: 'box', w: 0.14, d: 0.07, h: 0.22 };
  };

  const GEO = {};
  const MAT = {};
  const BEVEL = { bag: 0.05, breadbag: 0.06, brick: 0.02, bar: 0.015, box: 0.018, tetra: 0.012 };

  function roundedRectShape(w, h, r) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2);
    s.lineTo(w / 2 - r, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    s.lineTo(w / 2, h / 2 - r);
    s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    s.lineTo(-w / 2 + r, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    s.lineTo(-w / 2, -h / 2 + r);
    s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    return s;
  }

  function lathe(points, segments) {
    const profile = points.map((p) => new THREE.Vector2(p[0], p[1]));
    return new THREE.LatheGeometry(profile, segments || 24);
  }

  function extrudeRounded(w, h, r, bevel, curveSegments) {
    const shape = roundedRectShape(w, h, r);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: 1, steps: 1, curveSegments: curveSegments || 6,
      bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2,
    });
    g.translate(0, 0, -0.5);
    return g;
  }

  function boxGeo(w, h, d, x, y, z) {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x || 0, y || 0, z || 0);
    return g;
  }

  function capGeo(radius, height, y) {
    const g = new THREE.CylinderGeometry(radius, radius, height, 18);
    g.translate(0, y, 0);
    return g;
  }

  function discGeo(radius, y) {
    const g = new THREE.CylinderGeometry(radius, radius, 0.02, 20);
    g.translate(0, y, 0);
    return g;
  }

  function handleGeo() {
    const g = new THREE.TorusGeometry(0.2, 0.085, 8, 20);
    g.translate(0.55, 0.08, 0);
    return g;
  }

  function geometryFor(type) {
    if (GEO[type]) return GEO[type];
    let g;
    if (type === 'tetra') {
      const shape = new THREE.Shape();
      shape.moveTo(-0.5, -0.5);
      shape.lineTo(0.5, -0.5);
      shape.lineTo(0.5, 0.28);
      shape.lineTo(0.19, 0.46);
      shape.lineTo(0.19, 0.5);
      shape.lineTo(-0.19, 0.5);
      shape.lineTo(-0.19, 0.46);
      shape.lineTo(-0.5, 0.28);
      shape.closePath();
      g = new THREE.ExtrudeGeometry(shape, {
        depth: 1, steps: 1,
        bevelEnabled: true, bevelThickness: BEVEL.tetra, bevelSize: BEVEL.tetra, bevelSegments: 1,
      });
      g.translate(0, 0, -0.5);
    } else if (type === 'pet') {
      g = lathe([
        [0, -0.5], [0.32, -0.5], [0.41, -0.47], [0.46, -0.4], [0.48, -0.24],
        [0.485, -0.08], [0.475, 0.02], [0.455, 0.07], [0.465, 0.1], [0.43, 0.15],
        [0.41, 0.19], [0.36, 0.27], [0.3, 0.33], [0.21, 0.38], [0.165, 0.42],
        [0.165, 0.48], [0.19, 0.5], [0, 0.5],
      ]);
    } else if (type === 'squeeze') {
      g = lathe([
        [0, -0.5], [0.33, -0.5], [0.41, -0.45], [0.44, -0.32], [0.43, -0.14],
        [0.41, -0.02], [0.4, 0.06], [0.38, 0.12], [0.32, 0.19], [0.24, 0.27],
        [0.19, 0.33], [0.18, 0.42], [0.2, 0.46], [0.2, 0.5], [0, 0.5],
      ]);
    } else if (type === 'jug') {
      g = lathe([
        [0, -0.5], [0.38, -0.5], [0.46, -0.45], [0.49, -0.3], [0.5, -0.05],
        [0.495, 0.08], [0.47, 0.18], [0.42, 0.26], [0.35, 0.33], [0.3, 0.4],
        [0.28, 0.45], [0.3, 0.48], [0.3, 0.5], [0, 0.5],
      ]);
    } else if (type === 'can') {
      g = lathe([
        [0, -0.5], [0.38, -0.5], [0.45, -0.48], [0.465, -0.44], [0.5, -0.41],
        [0.5, 0.41], [0.465, 0.44], [0.45, 0.48], [0.44, 0.5], [0, 0.5],
      ]);
    } else if (type === 'tub') {
      g = lathe([
        [0, -0.5], [0.33, -0.5], [0.38, -0.46], [0.41, -0.32], [0.44, -0.1],
        [0.46, 0.12], [0.475, 0.32], [0.48, 0.42], [0.46, 0.47], [0.48, 0.5], [0, 0.5],
      ]);
    } else if (type === 'bag') {
      g = extrudeRounded(1, 0.94, 0.12, BEVEL.bag, 5);
    } else if (type === 'breadbag') {
      g = extrudeRounded(1, 0.9, 0.22, BEVEL.breadbag, 6);
    } else if (type === 'brick') {
      g = extrudeRounded(1, 1, 0.05, BEVEL.brick, 4);
    } else if (type === 'bar') {
      g = extrudeRounded(1, 0.94, 0.1, BEVEL.bar, 5);
    } else {
      g = extrudeRounded(1, 1, 0.06, BEVEL.box, 4);
    }
    GEO[type] = g;
    return g;
  }

  function materialFor(type) {
    if (MAT[type]) return MAT[type];
    const conf = {
      tetra: { roughness: 0.42, metalness: 0.04, envMapIntensity: 0.8 },
      pet: { roughness: 0.24, metalness: 0.05, envMapIntensity: 1.15 },
      squeeze: { roughness: 0.26, metalness: 0.04, envMapIntensity: 1.05 },
      jug: { roughness: 0.28, metalness: 0.04, envMapIntensity: 1.0 },
      bag: { roughness: 0.5, metalness: 0.05, envMapIntensity: 0.9 },
      breadbag: { roughness: 0.46, metalness: 0.05, envMapIntensity: 0.9 },
      brick: { roughness: 0.55, metalness: 0.02, envMapIntensity: 0.6 },
      bar: { roughness: 0.34, metalness: 0.08, envMapIntensity: 0.9 },
      can: { roughness: 0.32, metalness: 0.65, envMapIntensity: 1.1 },
      tub: { roughness: 0.3, metalness: 0.05, envMapIntensity: 0.9 },
    }[type] || { roughness: 0.55, metalness: 0.03 };
    MAT[type] = new THREE.MeshStandardMaterial(Object.assign({
      color: 0xffffff, envMapIntensity: 0.7,
    }, conf));
    return MAT[type];
  }

  const DETAIL_MAT = {};
  const DETAIL_CONF = {
    plastic: { roughness: 0.34, metalness: 0.04, envMapIntensity: 0.95 },
    paper: { roughness: 0.62, metalness: 0.02 },
    metal: { roughness: 0.3, metalness: 0.75, envMapIntensity: 1.1 },
    foil: { roughness: 0.32, metalness: 0.5, envMapIntensity: 1.0 },
    accent: { roughness: 0.4, metalness: 0.05 },
  };
  function detailMat(kind) {
    if (!DETAIL_MAT[kind]) {
      DETAIL_MAT[kind] = new THREE.MeshStandardMaterial(Object.assign({
        color: 0xffffff,
      }, DETAIL_CONF[kind] || DETAIL_CONF.plastic));
    }
    return DETAIL_MAT[kind];
  }

  function extrasFor(type) {
    const list = [];
    if (type === 'pet') {
      list.push({ key: 'cap', geo: capGeo(0.19, 0.06, 0.525), mat: 'plastic', color: 0.62 });
    } else if (type === 'squeeze') {
      list.push({ key: 'cap', geo: capGeo(0.21, 0.055, 0.52), mat: 'plastic', color: 0.6 });
    } else if (type === 'jug') {
      list.push({ key: 'cap', geo: capGeo(0.22, 0.05, 0.515), mat: 'plastic', color: 0.62 });
      list.push({ key: 'handle', geo: handleGeo(), mat: 'plastic', color: 0.82 });
    } else if (type === 'tetra') {
      list.push({ key: 'fin', geo: boxGeo(0.055, 0.05, 1.03, 0, 0.49, 0), mat: 'paper', color: 0.9 });
    } else if (type === 'bag') {
      list.push({ key: 'seam', geo: boxGeo(1.015, 0.035, 0.99, 0, 0.465, 0), mat: 'paper', color: 0.72 });
    } else if (type === 'breadbag') {
      list.push({ key: 'seam', geo: boxGeo(1.015, 0.04, 0.98, 0, 0.455, 0), mat: 'paper', color: 0.7 });
      list.push({ key: 'clip', geo: boxGeo(0.3, 0.06, 0.5, 0, 0.47, 0.2), mat: 'accent', fixed: 0x2ee6a8 });
    } else if (type === 'brick') {
      list.push({ key: 'fold', geo: boxGeo(1.0, 0.03, 0.44, 0, 0.495, 0), mat: 'paper', color: 0.64 });
    } else if (type === 'bar') {
      list.push({
        key: 'ends', geo: boxGeo(0.07, 0.9, 0.9, 0, 0, 0), mat: 'paper', color: 0.74,
        placements: [{ x: 0.465 }, { x: -0.465 }],
      });
    } else if (type === 'can') {
      list.push({ key: 'lid', geo: discGeo(0.44, 0.5), mat: 'metal', fixed: 0xd8dde0 });
      list.push({ key: 'tab', geo: boxGeo(0.16, 0.012, 0.05, 0.06, 0.518, 0.02), mat: 'metal', fixed: 0xbcc3c7 });
    } else if (type === 'tub') {
      list.push({ key: 'lid', geo: discGeo(0.46, 0.5), mat: 'foil', fixed: 0xf4f1e6 });
      list.push({ key: 'tab', geo: boxGeo(0.14, 0.012, 0.05, 0.16, 0.512, 0.02), mat: 'foil', fixed: 0xdcd7c6 });
    }
    return list;
  }

  const _q = new THREE.Quaternion();
  const _e = new THREE.Euler();
  const _p = new THREE.Vector3();
  const _s = new THREE.Vector3();
  const _m = new THREE.Matrix4();
  const _local = new THREE.Matrix4();
  const _lp = new THREE.Vector3();
  const _lq = new THREE.Quaternion();
  const _le = new THREE.Euler();
  const _ls = new THREE.Vector3();

  function slotMatrix(slot, sp, scaleMul) {
    _e.set(0, slot.ry || 0, 0);
    _q.setFromEuler(_e);
    _p.set(slot.x, slot.y, slot.z);
    _s.set(sp.w * scaleMul, sp.h, sp.d * scaleMul);
    return _m.compose(_p, _q, _s);
  }

  function compose(mesh, i, slot, sp, scaleMul) {
    mesh.setMatrixAt(i, slotMatrix(slot, sp, scaleMul));
  }

  function composeDetail(mesh, i, slot, sp, placement) {
    const base = slotMatrix(slot, sp, 1).clone();
    _le.set(placement.rx || 0, placement.ry || 0, placement.rz || 0);
    _lq.setFromEuler(_le);
    _lp.set(placement.x || 0, placement.y || 0, placement.z || 0);
    _ls.set(placement.sx || 1, placement.sy || 1, placement.sz || 1);
    _local.compose(_lp, _lq, _ls);
    base.multiply(_local);
    mesh.setMatrixAt(i, base);
  }

  function tint(colorHex, amount) {
    const c = new THREE.Color(colorHex);
    const hsl = {};
    c.getHSL(hsl);
    c.setHSL(hsl.s * 0.92, hsl.s, Math.max(0.04, Math.min(0.95, hsl.l * amount)));
    return c.convertSRGBToLinear();
  }

  AM.buildPackSet = function (scene, slots, opts) {
    opts = opts || {};
    const interactive = opts.interactive !== false;
    const out = { meshes: [], anchors: [] };
    if (!slots.length) return out;

    const byType = {};
    slots.forEach((slot) => {
      const sp = AM.packSpec(slot.item);
      if (!byType[sp.type]) byType[sp.type] = [];
      byType[sp.type].push({ slot, sp });
    });

    Object.keys(byType).forEach((type) => {
      const list = byType[type];
      const geo = geometryFor(type);
      const mesh = new THREE.InstancedMesh(geo, materialFor(type), list.length);
      const baseColors = [];
      list.forEach((entry, i) => {
        const shade = 0.94 + ((i * 37) % 11) / 100;
        compose(mesh, i, entry.slot, entry.sp, shade);
        const col = tint(entry.slot.item.color, 1.0);
        mesh.setColorAt(i, col);
        baseColors.push(col.clone());
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.userData.products = list.map((e) => e.slot.item);
      mesh.userData.baseColors = baseColors;
      scene.add(mesh);

      if (interactive) {
        out.meshes.push(mesh);
        list.forEach((e) => {
          out.anchors.push({ x: e.slot.x, y: e.slot.y, z: e.slot.z, item: e.slot.item });
        });
      }

      extrasFor(type).forEach((extra) => {
        const placements = extra.placements || [{}];
        const count = list.length * placements.length;
        const dm = new THREE.InstancedMesh(extra.geo, detailMat(extra.mat), count);
        let k = 0;
        list.forEach((entry) => {
          placements.forEach((placement) => {
            composeDetail(dm, k, entry.slot, entry.sp, placement);
            if (extra.fixed !== undefined) dm.setColorAt(k, new THREE.Color(extra.fixed));
            else dm.setColorAt(k, tint(entry.slot.item.color, extra.color === undefined ? 0.85 : extra.color));
            k++;
          });
        });
        dm.instanceMatrix.needsUpdate = true;
        if (dm.instanceColor) dm.instanceColor.needsUpdate = true;
        dm.castShadow = false;
        dm.frustumCulled = false;
        scene.add(dm);
      });
    });

    const byItem = {};
    slots.forEach((slot) => {
      if (!byItem[slot.item.id]) byItem[slot.item.id] = [];
      byItem[slot.item.id].push(slot);
    });

    const bandTypes = { pet: 1, squeeze: 1, jug: 1, can: 1, tub: 1 };
    const flatGeo = new THREE.PlaneGeometry(1, 1);
    const bandGeo = new THREE.CylinderGeometry(0.515, 0.515, 1, 24, 1, true, -1.02, 2.04);

    Object.keys(byItem).forEach((id) => {
      const list = byItem[id];
      const item = list[0].item;
      const sp = AM.packSpec(item);
      const material = new THREE.MeshStandardMaterial({
        map: AM.tex.productLabel(item),
        roughness: 0.46,
        metalness: 0.0,
        envMapIntensity: 0.55,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const band = !!bandTypes[sp.type];
      const labels = new THREE.InstancedMesh(band ? bandGeo : flatGeo, material, list.length);
      let lw = sp.w * 0.84;
      let lh = lw / 1.5;
      const maxH = sp.h * 0.6;
      if (lh > maxH) {
        lh = maxH;
        lw = lh * 1.5;
      }
      const bevel = BEVEL[sp.type] || 0;
      const offset = sp.d * (0.5 + bevel) + 0.0015;
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const p = new THREE.Vector3();
      const s = new THREE.Vector3();
      list.forEach((slot, i) => {
        const ry = slot.ry || 0;
        q.setFromEuler(new THREE.Euler(0, ry, 0));
        if (band) {
          p.set(slot.x, slot.y + sp.h * 0.015, slot.z);
          s.set(sp.w * 1.02, sp.h * (sp.type === 'can' ? 0.5 : 0.6), sp.d * 1.02);
        } else {
          p.set(slot.x + Math.sin(ry) * offset, slot.y, slot.z + Math.cos(ry) * offset);
          s.set(lw, lh, 1);
        }
        m.compose(p, q, s);
        labels.setMatrixAt(i, m);
      });
      labels.instanceMatrix.needsUpdate = true;
      labels.castShadow = false;
      labels.receiveShadow = true;
      labels.frustumCulled = false;
      scene.add(labels);
    });

    return out;
  };
})();
