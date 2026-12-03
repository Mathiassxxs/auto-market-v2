(function () {
  const AM = (window.AM = window.AM || {});
  const BOUNDS = { minX: -36.85, maxX: 36.85, minZ: -12.4, maxZ: 20.0 };

  AM.createPlayer = function (camera) {
    const player = {
      pos: new THREE.Vector3(-8.7, 0, 11.6),
      yaw: 0.1,
      pitch: -0.02,
      eye: 1.65,
      radius: 0.34,
      walkSpeed: 3.1,
      runSpeed: 5.0,
      vx: 0,
      vz: 0,
      bob: 0,
      locked: false,
      enabled: true,
      /* eixos analógicos (joystick virtual): x = direita, y = frente */
      move: { x: 0, y: 0 },
      lookSensitivity: 0.0022,
    };

    const keys = Object.create(null);

    player.turn = function (dx, dy) {
      player.yaw -= dx * player.lookSensitivity;
      player.pitch -= dy * player.lookSensitivity;
      player.pitch = Math.max(-1.3, Math.min(1.3, player.pitch));
    };

    window.addEventListener('keydown', (e) => {
      keys[e.code] = true;
    });
    window.addEventListener('keyup', (e) => {
      keys[e.code] = false;
    });
    window.addEventListener('blur', () => {
      for (const k in keys) keys[k] = false;
    });

    document.addEventListener('mousemove', (e) => {
      if (!player.locked) return;
      player.turn(e.movementX, e.movementY);
    });

    function blocked(x, z, colliders) {
      const r = player.radius;
      for (let i = 0; i < colliders.length; i++) {
        const b = colliders[i];
        if (b.enabled === false) continue;
        if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true;
      }
      return false;
    }

    player.canStand = function (x, z, colliders) {
      return !blocked(x, z, colliders);
    };

    player.setView = function (x, z, yaw, pitch) {
      player.pos.set(x, 0, z);
      player.yaw = yaw;
      player.pitch = pitch === undefined ? -0.02 : pitch;
      player.vx = 0;
      player.vz = 0;
      player.bob = 0;
    };

    player.update = function (dt, colliders) {
      let f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + player.move.y;
      let r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + player.move.x;
      f = Math.max(-1, Math.min(1, f));
      r = Math.max(-1, Math.min(1, r));
      const active = player.locked && player.enabled;

      let wishX = 0;
      let wishZ = 0;
      let analog = 1;
      if (active && (f !== 0 || r !== 0)) {
        analog = Math.min(1, Math.hypot(f, r));
        const sin = Math.sin(player.yaw);
        const cos = Math.cos(player.yaw);
        wishX = -sin * f + cos * r;
        wishZ = -cos * f - sin * r;
        const len = Math.hypot(wishX, wishZ) || 1;
        wishX /= len;
        wishZ /= len;
      }

      const baseSpeed = keys.ShiftLeft || keys.ShiftRight ? player.runSpeed : player.walkSpeed;
      const speed = baseSpeed * analog;
      const k = 1 - Math.exp(-10 * dt);
      player.vx += (wishX * speed - player.vx) * k;
      player.vz += (wishZ * speed - player.vz) * k;
      if (Math.abs(player.vx) < 0.01) player.vx = 0;
      if (Math.abs(player.vz) < 0.01) player.vz = 0;

      const nx = Math.max(BOUNDS.minX, Math.min(BOUNDS.maxX, player.pos.x + player.vx * dt));
      if (!blocked(nx, player.pos.z, colliders)) player.pos.x = nx;
      else player.vx = 0;

      const nz = Math.max(BOUNDS.minZ, Math.min(BOUNDS.maxZ, player.pos.z + player.vz * dt));
      if (!blocked(player.pos.x, nz, colliders)) player.pos.z = nz;
      else player.vz = 0;

      const moving = Math.hypot(player.vx, player.vz);
      player.bob += dt * (3.4 + moving * 1.9);
      const amp = Math.min(1, moving / 2.6) * 0.03;
      const bobY = Math.sin(player.bob * 1.9) * amp;

      camera.position.set(player.pos.x, player.eye + bobY, player.pos.z);
      camera.rotation.set(player.pitch, player.yaw, 0);
    };

    return player;
  };
})();
