(function () {
  const AM = (window.AM = window.AM || {});

  const SPECS = {
    leite: { type: 'carton', w: 0.075, d: 0.075, h: 0.245 },
    refrigerante: { type: 'bottle', w: 0.105, d: 0.105, h: 0.315 },
    agua: { type: 'bottle', w: 0.072, d: 0.072, h: 0.255 },
    suco: { type: 'carton', w: 0.08, d: 0.08, h: 0.25 },
    arroz: { type: 'pouch', w: 0.175, d: 0.075, h: 0.265 },
    feijao: { type: 'pouch', w: 0.15, d: 0.065, h: 0.225 },
    cafe: { type: 'box', w: 0.125, d: 0.065, h: 0.2 },
    oleo: { type: 'bottle', w: 0.075, d: 0.075, h: 0.255 },
    macarrao: { type: 'pouch', w: 0.135, d: 0.05, h: 0.245 },
    chocolate: { type: 'box', w: 0.115, d: 0.032, h: 0.16 },
    iogurte: { type: 'tub', w: 0.075, d: 0.075, h: 0.09 },
    pao: { type: 'pouch', w: 0.165, d: 0.085, h: 0.235 },
    biscoito: { type: 'pouch', w: 0.13, d: 0.05, h: 0.195 },
    atum: { type: 'can', w: 0.075, d: 0.075, h: 0.045 },
    sabao: { type: 'box', w: 0.165, d: 0.09, h: 0.265 },
    detergente: { type: 'bottle', w: 0.065, d: 0.065, h: 0.225 },
    sabonete: { type: 'box', w: 0.095, d: 0.04, h: 0.145 },
    amaciante: { type: 'bottle', w: 0.105, d: 0.105, h: 0.285 },
  };

  AM.packSpec = function (item) {
    if (item && SPECS[item.id]) return SPECS[item.id];
    return item && item.kind === 'bottle'
      ? { type: 'bottle', w: 0.08, d: 0.08, h: 0.26 }
      : { type: 'box', w: 0.14, d: 0.07, h: 0.22 };
  };

  const GEO = {};
  const MAT = {};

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

  function geometryFor(type) {
    if (GEO[type]) return GEO[type];
    let g;
    if (type === 'bottle') {
      const profile = [
        [0, -0.5], [0.3, -0.5], [0.4, -0.46], [0.46, -0.3], [0.46, 0.14],
        [0.42, 0.24], [0.26, 0.33], [0.17, 0.4], [0.15, 0.5],
      ].map((p) => new THREE.Vector2(p[0], p[1]));
      g = new THREE.LatheGeometry(profile, 18);
    } else if (type === 'carton') {
      const shape = new THREE.Shape();
      shape.moveTo(-0.5, -0.5);
      shape.lineTo(0.5, -0.5);
      shape.lineTo(0.5, 0.36);
      shape.lineTo(0, 0.5);
      shape.lineTo(-0.5, 0.36);
      shape.closePath();
      g = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, steps: 1 });
      g.translate(0, 0, -0.5);
    } else if (type === 'pouch') {
      const shape = roundedRectShape(1, 0.92, 0.17);
      g = new THREE.ExtrudeGeometry(shape, {
        depth: 1, steps: 1, curveSegments: 6,
        bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.045, bevelSegments: 2,
      });
      g.translate(0, 0, -0.5);
    } else if (type === 'can') {
      const profile = [
        [0, -0.5], [0.44, -0.5], [0.5, -0.465], [0.5, 0.465], [0.44, 0.5], [0, 0.5],
      ].map((p) => new THREE.Vector2(p[0], p[1]));
      g = new THREE.LatheGeometry(profile, 18);
    } else if (type === 'tub') {
      g = new THREE.CylinderGeometry(0.46, 0.37, 1, 18);
    } else {
      const shape = roundedRectShape(1, 1, 0.06);
      g = new THREE.ExtrudeGeometry(shape, {
        depth: 1, steps: 1, curveSegments: 4,
        bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 1,
      });
      g.translate(0, 0, -0.5);
    }
    GEO[type] = g;
    return g;
  }

  function materialFor(type) {
    if (MAT[type]) return MAT[type];
    const base = { color: 0xffffff, envMapIntensity: 0.7 };
    const conf = {
      bottle: { roughness: 0.3, metalness: 0.06 },
      carton: { roughness: 0.56, metalness: 0.02 },
      pouch: { roughness: 0.62, metalness: 0.03 },
      can: { roughness: 0.34, metalness: 0.58 },
      box: { roughness: 0.5, metalness: 0.03 },
      tub: { roughness: 0.32, metalness: 0.05 },
    }[type] || { roughness: 0.55, metalness: 0.03 };
    MAT[type] = new THREE.MeshStandardMaterial(Object.assign(base, conf));
    return MAT[type];
  }

  function capGeometry() {
    if (GEO.cap) return GEO.cap;
    const g = new THREE.CylinderGeometry(0.16, 0.16, 0.035, 14);
    g.translate(0, 0.505, 0);
    GEO.cap = g;
    return g;
  }

  function lidGeometry() {
    if (GEO.lid) return GEO.lid;
    const g = new THREE.CylinderGeometry(0.45, 0.45, 0.03, 18);
    g.translate(0, 0.5, 0);
    GEO.lid = g;
    return g;
  }

  function compose(mesh, i, slot, sp, scaleMul) {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler(0, slot.ry || 0, 0);
    q.setFromEuler(e);
    const p = new THREE.Vector3(slot.x, slot.y, slot.z);
    const s = new THREE.Vector3(sp.w * scaleMul, sp.h, sp.d * scaleMul);
    m.compose(p, q, s);
    mesh.setMatrixAt(i, m);
  }

  function tint(colorHex, amount) {
    const c = new THREE.Color(colorHex);
    const hsl = {};
    c.getHSL(hsl);
    c.setHSL(hsl.h, hsl.s, Math.max(0.05, Math.min(0.95, hsl.l * amount)));
    return c;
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
      const mesh = new THREE.InstancedMesh(geometryFor(type), materialFor(type), list.length);
      const baseColors = [];
      list.forEach((entry, i) => {
        const shade = 0.93 + ((i * 37) % 13) / 100;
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

      if (type === 'bottle' && opts.caps !== false) {
        const caps = new THREE.InstancedMesh(capGeometry(), materialFor('bottle'), list.length);
        list.forEach((entry, i) => {
          compose(caps, i, entry.slot, entry.sp, 1);
          caps.setColorAt(i, tint(entry.slot.item.color, 0.72));
        });
        caps.instanceMatrix.needsUpdate = true;
        if (caps.instanceColor) caps.instanceColor.needsUpdate = true;
        caps.castShadow = true;
        caps.frustumCulled = false;
        scene.add(caps);
      }

      if (type === 'tub') {
        const lids = new THREE.InstancedMesh(lidGeometry(), materialFor('tub'), list.length);
        list.forEach((entry, i) => {
          compose(lids, i, entry.slot, entry.sp, 1);
          lids.setColorAt(i, new THREE.Color(0xf3efe2));
        });
        lids.instanceMatrix.needsUpdate = true;
        if (lids.instanceColor) lids.instanceColor.needsUpdate = true;
        lids.castShadow = false;
        lids.frustumCulled = false;
        scene.add(lids);
      }
    });

    const byItem = {};
    slots.forEach((slot) => {
      if (!byItem[slot.item.id]) byItem[slot.item.id] = [];
      byItem[slot.item.id].push(slot);
    });

    const planeGeo = new THREE.PlaneGeometry(1, 1);
    Object.keys(byItem).forEach((id) => {
      const list = byItem[id];
      const item = list[0].item;
      const sp = AM.packSpec(item);
      const material = new THREE.MeshStandardMaterial({
        map: AM.tex.productLabel(item),
        roughness: 0.52,
        metalness: 0.0,
        envMapIntensity: 0.5,
      });
      const labels = new THREE.InstancedMesh(planeGeo, material, list.length);
      let lw = sp.w * 0.86;
      let lh = lw / 1.5;
      const maxH = sp.h * 0.64;
      if (lh > maxH) {
        lh = maxH;
        lw = lh * 1.5;
      }
      const offset = sp.d / 2 + 0.004;
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const p = new THREE.Vector3();
      const s = new THREE.Vector3(lw, lh, 1);
      list.forEach((slot, i) => {
        const ry = slot.ry || 0;
        q.setFromEuler(new THREE.Euler(0, ry, 0));
        p.set(slot.x + Math.sin(ry) * offset, slot.y, slot.z + Math.cos(ry) * offset);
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
