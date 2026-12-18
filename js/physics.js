window.GTA6 = window.GTA6 || {};

GTA6.Physics = (function () {
  const props = [];

  function createPropMesh(kind) {
    const g = new THREE.Group();
    if (kind === 'trashbag') {
      const bag = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), new THREE.MeshStandardMaterial({ color: 0x16181f, roughness: 0.5 }));
      bag.scale.set(1.1, 0.85, 1.0);
      bag.castShadow = true;
      g.add(bag);
      return { mesh: g, radius: 0.42, halfH: 0.36, mass: 8, restitution: 0.25 };
    }
    if (kind === 'cardboard') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.65, 0.75), new THREE.MeshStandardMaterial({ color: 0xc29866, roughness: 0.9 }));
      box.castShadow = true;
      g.add(box);
      return { mesh: g, radius: 0.52, halfH: 0.33, mass: 5, restitution: 0.35 };
    }
    if (kind === 'cone') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.75), new THREE.MeshStandardMaterial({ color: 0xff6a00 }));
      base.position.y = 0.05;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 10), new THREE.MeshStandardMaterial({ color: 0xff6a00, roughness: 0.5 }));
      cone.position.y = 0.52;
      cone.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.22, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      stripe.position.y = 0.56;
      g.add(base, cone, stripe);
      return { mesh: g, radius: 0.45, halfH: 0.5, mass: 6, restitution: 0.45 };
    }
    if (kind === 'crate') {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.4, 1.4),
        new THREE.MeshStandardMaterial({ color: 0xb8864b, roughness: 0.85 })
      );
      box.castShadow = true;
      box.receiveShadow = true;
      g.add(box);
      return { mesh: g, radius: 0.9, halfH: 0.7, mass: 22, restitution: 0.25 };
    }
    if (kind === 'barrel') {
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 1.5, 12),
        new THREE.MeshStandardMaterial({ color: 0xd92638, roughness: 0.45, metalness: 0.35 })
      );
      cyl.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.22, 12), new THREE.MeshBasicMaterial({ color: 0xffd000 }));
      g.add(cyl, band);
      return { mesh: g, radius: 0.65, halfH: 0.75, mass: 28, restitution: 0.3, explosive: true };
    }
    if (kind === 'hydrant') {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.34, 1.2, 10),
        new THREE.MeshStandardMaterial({ color: 0xe62e3d, roughness: 0.4, metalness: 0.3 })
      );
      body.castShadow = true;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.6 }));
      cap.position.y = 0.6;
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.22, 0.22), new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.6 }));
      side.position.y = 0.22;
      g.add(body, cap, side);
      return { mesh: g, radius: 0.45, halfH: 0.6, mass: 35, restitution: 0.35, hydrant: true };
    }
    if (kind === 'bin') {
      const bin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.38, 1.25, 10),
        new THREE.MeshStandardMaterial({ color: 0x3b4d63, metalness: 0.45, roughness: 0.5 })
      );
      bin.castShadow = true;
      g.add(bin);
      return { mesh: g, radius: 0.5, halfH: 0.62, mass: 16, restitution: 0.35 };
    }
    if (kind === 'bench') {
      const wood = new THREE.MeshStandardMaterial({ color: 0x8d5b34, roughness: 0.8 });
      const iron = new THREE.MeshStandardMaterial({ color: 0x222630, metalness: 0.6 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.8), wood);
      seat.position.y = 0.1;
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 0.14), wood);
      back.position.set(0, 0.45, -0.35);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.6, 0.75), iron);
      legL.position.set(-1.1, -0.15, 0);
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.6, 0.75), iron);
      legR.position.set(1.1, -0.15, 0);
      seat.castShadow = true;
      g.add(seat, back, legL, legR);
      return { mesh: g, radius: 1.25, halfH: 0.5, mass: 42, restitution: 0.2 };
    }
    if (kind === 'umbrella') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      const top = new THREE.Mesh(
        new THREE.ConeGeometry(2.5, 1.0, 8),
        new THREE.MeshStandardMaterial({ color: Math.random() > 0.5 ? 0xff2a85 : 0x00d9ff })
      );
      top.position.y = 1.6;
      top.castShadow = true;
      g.add(pole, top);
      return { mesh: g, radius: 0.65, halfH: 1.6, mass: 14, restitution: 0.4 };
    }
    // Lamp pole (knockable)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2d3342, metalness: 0.6, roughness: 0.4 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 8.2, 6), poleMat);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.16), poleMat);
    arm.position.set(1.1, 4.0, 0);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.24, 0.42), new THREE.MeshBasicMaterial({ color: 0xffe4a8 }));
    bulb.position.set(2.0, 3.85, 0);
    pole.castShadow = true;
    g.add(pole, arm, bulb);
    return { mesh: g, radius: 0.45, halfH: 4.1, mass: 65, restitution: 0.25, isLamp: true, bulb };
  }

  function spawnProp(scene, kind, x, z, rotY = 0) {
    if (GTA6.World && GTA6.World.isOnRoad && GTA6.World.isOnRoad(x, z, 2.0)) return null;
    const info = createPropMesh(kind);
    const groundY = GTA6.World.getGroundHeight(x, z);
    const y = groundY + info.halfH;
    info.mesh.position.set(x, y, z);
    info.mesh.rotation.y = rotY;
    scene.add(info.mesh);

    const p = {
      kind,
      mesh: info.mesh,
      bulb: info.bulb || null,
      x, y, z,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: rotY, rz: 0,
      avx: 0, avy: 0, avz: 0,
      radius: info.radius,
      halfH: info.halfH,
      mass: info.mass,
      restitution: info.restitution,
      explosive: !!info.explosive,
      hydrant: !!info.hydrant,
      isLamp: !!info.isLamp,
      knocked: false,
      sprayTimer: 0,
      dead: false
    };
    props.push(p);
    return p;
  }

  function populateProps(scene) {
    clearProps(scene);

    // 1. Knockable Street Lamps along compact avenues
    GTA6.World.ROAD_XS.forEach(rx => {
      for (let z = -340; z <= 300; z += 90) {
        spawnProp(scene, 'lamp', rx - 14.2, z, 0);
        spawnProp(scene, 'lamp', rx + 14.2, z + 45, Math.PI);
      }
    });

    // 2. Fire Hydrants & Trash Bins on sidewalks near intersections
    GTA6.World.ROAD_XS.forEach(rx => {
      GTA6.World.ROAD_ZS.forEach((rz, idx) => {
        if (idx % 2 === 0) {
          spawnProp(scene, 'hydrant', rx + 14.5, rz + 15);
          spawnProp(scene, 'bin', rx - 14.5, rz - 15);
        } else {
          spawnProp(scene, 'bin', rx + 14.5, rz - 18);
        }
      });
    });

    // 3. Traffic Cones around Police HQ, Pay'n'Spray, Airport, and Ramps
    for (let i = 0; i < 5; i++) {
      spawnProp(scene, 'cone', 48 + i * 5, -278);
      spawnProp(scene, 'cone', -208, 92 + i * 5);
      spawnProp(scene, 'cone', -525 + i * 7, 175);
    }
    spawnProp(scene, 'cone', 206, 128);
    spawnProp(scene, 'cone', 222, 128);
    spawnProp(scene, 'cone', 17, 238);
    spawnProp(scene, 'cone', 33, 238);

    // 4. Vice Plaza Park Benches & Starfish Island Benches
    [[-90, -30, Math.PI / 2], [-50, -30, -Math.PI / 2], [-70, -50, 0], [-70, -10, Math.PI], [490, -120, 0], [490, -80, Math.PI]].forEach(([bx, bz, rot]) => {
      spawnProp(scene, 'bench', bx, bz, rot);
    });

    // 5. Beach Umbrellas along Ocean Beach (physical!)
    for (let uz = -340; uz <= 300; uz += 64) {
      spawnProp(scene, 'umbrella', 252, uz);
    }

    // 6. Vice Port & Airport Crates & Explosive Red Barrels!
    const crateSpots = [
      [54, 232], [56, 232], [55, 234],
      [78, 245], [80, 245],
      [-190, -48], [-190, -46],
      [-495, 340], [-495, 344]
    ];
    crateSpots.forEach(([cx, cz]) => spawnProp(scene, 'crate', cx, cz, Math.random() * 0.4));

    const barrelSpots = [
      [58, 240], [72, 250], [88, 248],
      [76, -148], [-65, -278], [-265, 25], [160, -145],
      [-505, 330], [485, -135]
    ];
    barrelSpots.forEach(([bx, bz]) => spawnProp(scene, 'barrel', bx, bz));

    // 7. Street Clutter: Cardboard boxes & Garbage bags along sidewalks and alleys!
    GTA6.World.ROAD_XS.forEach((rx, ix) => {
      for (let z = -330; z <= 290; z += 75) {
        const side = (ix % 2 === 0 ? 15.5 : -15.5);
        spawnProp(scene, z % 150 === 0 ? 'trashbag' : 'cardboard', rx + side, z + 12, Math.random() * 2);
      }
    });
  }

  function clearProps(scene) {
    for (const p of props) scene.remove(p.mesh);
    props.length = 0;
  }

  function applyImpulse(prop, ix, iy, iz, spinScale = 0.25) {
    const invM = 1 / prop.mass;
    prop.vx += ix * invM;
    prop.vy += iy * invM;
    prop.vz += iz * invM;
    prop.avx += (Math.random() - 0.5) * Math.hypot(ix, iz) * invM * spinScale;
    prop.avy += (Math.random() - 0.5) * Math.hypot(ix, iz) * invM * spinScale;
    prop.avz += (Math.random() - 0.5) * Math.hypot(ix, iz) * invM * spinScale;
    prop.knocked = true;
    if (prop.hydrant && prop.sprayTimer <= 0) {
      prop.sprayTimer = 8.0;
    }
  }

  function detonateProp(prop, gameCallbacks) {
    if (prop.dead) return;
    prop.dead = true;
    prop.mesh.visible = false;
    if (gameCallbacks && gameCallbacks.onExplode) {
      gameCallbacks.onExplode(prop.x, prop.y, prop.z, 13, 175);
    }
  }

  function applyExplosionImpulse(ex, ey, ez, radius, force, gameCallbacks) {
    for (const p of props) {
      if (p.dead) continue;
      const dx = p.x - ex;
      const dy = p.y - ey;
      const dz = p.z - ez;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < radius && dist > 0.01) {
        const falloff = 1 - dist / radius;
        if (p.explosive && dist < radius * 0.65) {
          setTimeout(() => detonateProp(p, gameCallbacks), 80);
        } else {
          const mag = force * falloff;
          applyImpulse(p, (dx / dist) * mag, mag * 0.75 + 120, (dz / dist) * mag, 0.35);
        }
      }
    }
  }

  function update(dt, nightFactor, vehicles, player, gameCallbacks) {
    // 1. Vehicle-to-Vehicle elastic collisions
    for (let i = 0; i < vehicles.length; i++) {
      const a = vehicles[i];
      if (a.dead) continue;
      for (let j = i + 1; j < vehicles.length; j++) {
        const b = vehicles[j];
        if (b.dead) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const minDist = (a.spec.w + b.spec.w) * 0.72;
        const dist = Math.hypot(dx, dz);
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = minDist - dist;
          a.x -= nx * overlap * 0.5;
          a.z -= nz * overlap * 0.5;
          b.x += nx * overlap * 0.5;
          b.z += nz * overlap * 0.5;

          const avx = Math.sin(a.rotY) * a.speed;
          const avz = Math.cos(a.rotY) * a.speed;
          const bvx = Math.sin(b.rotY) * b.speed;
          const bvz = Math.cos(b.rotY) * b.speed;
          const relSpeed = Math.abs((avx - bvx) * nx + (avz - bvz) * nz);
          if (relSpeed > 6) {
            a.speed *= 0.55;
            b.speed *= 0.55;
            b.rotY += (Math.random() - 0.5) * 0.35;
            if (gameCallbacks.onCarCrash && (a.driver === 'player' || b.driver === 'player')) {
              gameCallbacks.onCarCrash(a, b, relSpeed);
            }
          }
        }
      }
    }

    // 2. Dynamic Props Update & Collisions
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (p.dead) continue;

      // Lamp night glow
      if (p.isLamp && p.bulb) {
        p.bulb.material.color.setHex(nightFactor > 0.35 && !p.knocked ? 0xffe49e : 0x555866);
      }

      // Hydrant water geyser!
      if (p.hydrant && p.sprayTimer > 0) {
        p.sprayTimer -= dt;
        if (Math.random() < 0.75) {
          GTA6.Renderer.spawnParticle(
            p.x, Math.max(0.4, p.y), p.z,
            0x9df7ff,
            (Math.random() - 0.5) * 3.5,
            13 + Math.random() * 5,
            (Math.random() - 0.5) * 3.5,
            0.65,
            0.45
          );
        }
      }

      // Vehicle vs Prop collisions (drive smoothly over already-fallen streetlamps)
      if (!(p.isLamp && p.knocked && Math.hypot(p.vx, p.vz) < 2)) {
        for (let vIdx = 0; vIdx < vehicles.length; vIdx++) {
          const v = vehicles[vIdx];
          if (v.dead) continue;
          const dx = p.x - v.x;
          const dz = p.z - v.z;
          const minD = p.radius + v.spec.w * 0.65;
          const dist = Math.hypot(dx, dz);
          if (dist < minD && Math.abs(p.y - v.y) < 4.5) {
            const nx = dist > 0.001 ? dx / dist : 1;
            const nz = dist > 0.001 ? dz / dist : 0;
            p.x = v.x + nx * (minD + 0.15);
            p.z = v.z + nz * (minD + 0.15);
            const impact = Math.max(8, Math.abs(v.speed));
            if (p.explosive && impact > 16) {
              detonateProp(p, gameCallbacks);
              break;
            }
            const push = impact * p.mass * 1.45;
            applyImpulse(p, nx * push + Math.sin(v.rotY) * impact * 8, impact * p.mass * 0.55, nz * push + Math.cos(v.rotY) * impact * 8, 0.35);
            v.speed *= (p.mass > 40 ? 0.86 : 0.96);
          }
        }
      }
      if (p.dead) continue;

      // Player on foot vs Prop nudge
      if (!player.vehicle) {
        const dx = p.x - player.x;
        const dz = p.z - player.z;
        const minD = p.radius + 0.65;
        const dist = Math.hypot(dx, dz);
        if (dist < minD && Math.abs(p.y - player.y) < 2.2) {
          const nx = dist > 0.001 ? dx / dist : 1;
          const nz = dist > 0.001 ? dz / dist : 0;
          p.x = player.x + nx * minD;
          p.z = player.z + nz * minD;
          applyImpulse(p, nx * 95, 25, nz * 95, 0.12);
        }
      }

      // Integrate 3D rigid body motion only if moving or airborne
      const speedSq = p.vx * p.vx + p.vy * p.vy + p.vz * p.vz;
      const groundY = GTA6.World.getGroundHeight(p.x, p.z);
      const restY = groundY + (p.knocked && p.isLamp ? 0.35 : p.halfH * (p.knocked ? 0.65 : 1.0));

      if (speedSq > 0.01 || p.y > restY + 0.02 || Math.abs(p.avx) > 0.02 || Math.abs(p.avz) > 0.02) {
        p.vy -= 26 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;

        p.rx += p.avx * dt;
        p.ry += p.avy * dt;
        p.rz += p.avz * dt;

        if (GTA6.World.resolveCircleCollision(p, p.radius)) {
          p.vx *= -0.45;
          p.vz *= -0.45;
        }

        if (p.y <= restY) {
          p.y = restY;
          if (Math.abs(p.vy) > 2.2) {
            p.vy = -p.vy * p.restitution;
          } else {
            p.vy = 0;
          }
          // Ground friction
          const fric = Math.pow(0.03, dt);
          p.vx *= fric;
          p.vz *= fric;
          p.avx *= fric;
          p.avy *= fric;
          p.avz *= fric;
          if (Math.abs(p.vx) < 0.15) p.vx = 0;
          if (Math.abs(p.vz) < 0.15) p.vz = 0;
        }

        p.mesh.position.set(p.x, p.y, p.z);
        p.mesh.rotation.set(p.rx, p.ry, p.rz);
      }
    }
  }

  function raycastProps(ox, oy, oz, dx, dy, dz, maxDist) {
    let bestT = maxDist;
    let bestProp = null;
    for (const p of props) {
      if (p.dead) continue;
      const fx = ox - p.x, fy = oy - p.y, fz = oz - p.z;
      const r = p.radius + 0.25;
      const b = 2 * (fx * dx + fy * dy + fz * dz);
      const c = fx * fx + fy * fy + fz * fz - r * r;
      const disc = b * b - 4 * c;
      if (disc < 0) continue;
      const t = (-b - Math.sqrt(disc)) / 2;
      if (t > 0 && t < bestT) {
        bestT = t;
        bestProp = p;
      }
    }
    return { dist: bestT, prop: bestProp };
  }

  return {
    props,
    populateProps,
    clearProps,
    applyImpulse,
    detonateProp,
    applyExplosionImpulse,
    update,
    raycastProps
  };
})();
