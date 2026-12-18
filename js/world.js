window.GTA6 = window.GTA6 || {};

GTA6.World = (function () {
  const ROAD_XS = [-420, -280, -140, 0, 140];
  const ROAD_ZS = [-380, -240, -100, 40, 180, 320];
  const ROAD_WIDTH = 24;
  const OCEAN_X = 300;

  const colliders = [];
  const ramps = [];
  const neonStrips = [];
  const palmTrees = [];
  const trafficLights = [];
  const glbUpgrades = [];
  let worldSceneRef = null;
  let oceanGeo = null;
  let lighthouseBeam = null;
  let lightCycleRedNS = false;

  const POIS = {
    safeHouse: { x: 172, z: -165, label: 'Убежище Ocean View', type: 'home' },
    stripClub: { x: 164, z: -30, label: 'Клуб «Каблук»', type: 'club' },
    ammuNation: { x: -206, z: -30, label: 'Ammu-Nation', type: 'shop' },
    payNSpray: { x: -200, z: 110, label: "Pay'n'Spray", type: 'spray' },
    streetRace: { x: -140, z: 220, label: 'Уличная гонка', type: 'race' },
    pawnShop: { x: 70, z: -165, label: 'Ювелирный Vice Gems', type: 'mission' },
    vicePort: { x: 60, z: 255, label: 'Порт Вайс-Сити', type: 'mission' },
    viceBank: { x: -70, z: -302, label: 'Центральный Банк', type: 'mission' },
    policeHQ: { x: 70, z: -310, label: 'Полиция VCPD', type: 'police' },
    marinaPier: { x: 315, z: 40, label: 'Пристань катеров', type: 'dock' },
    plaza: { x: -70, z: -30, label: 'Vice Plaza', type: 'park' },
    airport: { x: -505, z: 260, label: 'Аэропорт Вайс-Сити', type: 'airport' },
    starfish: { x: 520, z: -100, label: 'Остров Старфиш', type: 'island' }
  };

  function isOnRoad(x, z, margin = 2) {
    const hw = ROAD_WIDTH / 2 + margin;
    const onX = ROAD_XS.some(rx => Math.abs(x - rx) <= hw) && z >= -445 && z <= 385;
    const onZ = ROAD_ZS.some(rz => Math.abs(z - rz) <= hw) && x >= -485 && x <= 198;
    const onBridgeRoad = x >= 225 && x <= 468 && z >= -114 && z <= -86;
    return onX || onZ || onBridgeRoad;
  }

  function isInsideClub(x, z) {
    return x >= 165.5 && x <= 199 && z >= -51 && z <= -9;
  }

  function isOnStarfishIsland(x, z) {
    return x >= 435 && x <= 615 && z >= -225 && z <= 25;
  }

  function isOnBridge(x, z) {
    return x >= 230 && x <= 465 && z >= -112 && z <= -88;
  }

  function getDistrict(x, z) {
    if (isOnStarfishIsland(x, z)) return 'ОСТРОВ СТАРФИШ';
    if (isOnBridge(x, z)) return 'МОСТ СТАРФИШ-БРИДЖ';
    if (x >= OCEAN_X && !isOnStarfishIsland(x, z)) return 'ЗАЛИВ ВАЙС-БЕЙ';
    if (x >= 218) return 'ПЛЯЖ ОУШЕН-БИЧ';
    if (x <= -435 && z >= 140) return 'АЭРОПОРТ ВАЙС-СИТИ';
    if (z >= 190) return 'ПОРТ ВАЙС-СИТИ';
    if (z <= -250) return 'СЕВЕРНЫЙ ДАУНТАУН';
    if (x <= -155) return 'МАЛЕНЬКАЯ ГАВАНА';
    if (x >= 128 && z < 190) return 'ОУШЕН-ДРАЙВ (НЕОН)';
    return 'ДАУНТАУН ВАЙС';
  }

  function isWater(x, z) {
    if (x >= 288 && x <= 390 && Math.abs(z - 40) <= 9) return false; // Marina Pier
    if (isOnBridge(x, z)) return false;
    if (isOnStarfishIsland(x, z)) return false;
    return x >= OCEAN_X;
  }

  function getGroundHeight(x, z) {
    if (x >= 288 && x <= 390 && Math.abs(z - 40) <= 9) return 1.1;
    if (isOnStarfishIsland(x, z) && !isOnBridge(x, z)) return 0.5;
    if (isOnBridge(x, z)) {
      if (x < 290) return Math.max(0, (x - 230) / 60) * 4.2;
      if (x <= 415) return 4.2;
      return Math.max(0.5, 4.2 - ((x - 415) / 50) * 3.7);
    }
    for (let i = 0; i < ramps.length; i++) {
      const r = ramps[i];
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        const t = r.dirZ !== 0
          ? (r.dirZ > 0 ? (z - r.minZ) / r.length : (r.maxZ - z) / r.length)
          : (r.dirX > 0 ? (x - r.minX) / r.length : (r.maxX - x) / r.length);
        return Math.max(0, Math.min(1, t)) * r.maxY;
      }
    }
    return 0;
  }

  function addCollider(x, z, w, d, h, tag = 'building') {
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, height: h, tag });
  }

  function resolveCircleCollision(pos, radius) {
    let hit = false;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      const cx = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        hit = true;
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          const left = pos.x - c.minX, right = c.maxX - pos.x, top = pos.z - c.minZ, bottom = c.maxZ - pos.z;
          const m = Math.min(left, right, top, bottom);
          if (m === left) pos.x = c.minX - radius;
          else if (m === right) pos.x = c.maxX + radius;
          else if (m === top) pos.z = c.minZ - radius;
          else pos.z = c.maxZ + radius;
        }
      }
    }
    if (pos.x < -620) { pos.x = -620; hit = true; }
    if (pos.x > 650) { pos.x = 650; hit = true; }
    if (pos.z < -490) { pos.z = -490; hit = true; }
    if (pos.z > 460) { pos.z = 460; hit = true; }
    return hit;
  }

  function raycastBuildings(ox, oy, oz, dx, dy, dz, maxDist) {
    let bestT = maxDist;
    if (dy < -0.0001 && oy > 0) {
      const gt = -oy / dy;
      if (gt > 0 && gt < bestT) bestT = gt;
    }
    const invDx = Math.abs(dx) > 1e-6 ? 1 / dx : 1e9;
    const invDy = Math.abs(dy) > 1e-6 ? 1 / dy : 1e9;
    const invDz = Math.abs(dz) > 1e-6 ? 1 / dz : 1e9;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      const t1 = (c.minX - ox) * invDx, t2 = (c.maxX - ox) * invDx;
      const t3 = (0 - oy) * invDy, t4 = (c.height - oy) * invDy;
      const t5 = (c.minZ - oz) * invDz, t6 = (c.maxZ - oz) * invDz;
      const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4), Math.min(t5, t6));
      const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4), Math.max(t5, t6));
      if (tmax >= 0 && tmin <= tmax && tmin > 0 && tmin < bestT) bestT = tmin;
    }
    return bestT;
  }

  let seed = 421337;
  function rand() {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  }

  function buildBuilding(scene, x, z, w, d, h, facadeKey, options = {}) {
    const texData = GTA6.Textures.get(facadeKey);
    const sideMat = new THREE.MeshStandardMaterial({
      map: texData.map,
      emissiveMap: texData.emissiveMap,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.82,
      roughness: 0.55,
      metalness: facadeKey.startsWith('facade_sky') ? 0.35 : 0.08
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: options.roofColor || 0x262936, roughness: 0.85 });
    const wrap = new THREE.Group();
    wrap.position.set(x, options.baseY || 0, z);
    wrap.matrixAutoUpdate = false;
    wrap.updateMatrix();
    scene.add(wrap);

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [sideMat, sideMat, roofMat, roofMat, sideMat, sideMat]);
    mesh.position.set(0, h / 2, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    wrap.add(mesh);
    addCollider(x, z, w, d, h + (options.baseY || 0), options.tag || 'building');

    const fallbackMeshes = [mesh];
    if (options.glbKey) {
      if (GTA6.Models && GTA6.Models.hasWorld(options.glbKey)) {
        const gProp = GTA6.Models.cloneWorldProp(options.glbKey, w, h, d, options.rotY || 0);
        if (gProp) {
          mesh.visible = false;
          wrap.add(gProp);
        }
      } else {
        glbUpgrades.push({ wrap, fallbackMeshes, key: options.glbKey, w, h, d, rotY: options.rotY || 0 });
      }
      return mesh;
    }

    if (h > 28 && !options.noCrown) {
      const cw = w * 0.62, cd = d * 0.62, ch = 5 + rand() * 7;
      const crown = new THREE.Mesh(
        new THREE.BoxGeometry(cw, ch, cd),
        new THREE.MeshStandardMaterial({ color: 0x1d2233, roughness: 0.6, metalness: 0.3 })
      );
      crown.position.set(0, h + ch / 2, 0);
      crown.castShadow = true;
      wrap.add(crown);

      if (options.neonColor || rand() > 0.35) {
        const nc = options.neonColor || (rand() > 0.5 ? 0xff2a85 : 0x00f0ff);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.85, d + 0.5), new THREE.MeshBasicMaterial({ color: nc }));
        strip.position.set(0, h - 1.0, 0);
        wrap.add(strip);
        neonStrips.push(strip);
      }

      if (h > 48) {
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.45, 12, 6), new THREE.MeshStandardMaterial({ color: 0x9aa4b8, metalness: 0.6 }));
        spire.position.set(0, h + ch + 6, 0);
        wrap.add(spire);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2040 }));
        beacon.position.set(0, h + ch + 12.2, 0);
        wrap.add(beacon);
      }
    } else if (options.neonColor) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.75, d + 0.4), new THREE.MeshBasicMaterial({ color: options.neonColor }));
      strip.position.set(0, h - 0.75, 0);
      wrap.add(strip);
      neonStrips.push(strip);
    }
    return mesh;
  }

  function buildPalmTree(scene, x, z, scale = 1, baseY = 0) {
    const group = new THREE.Group();
    group.position.set(x, baseY, z);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7b5638, roughness: 0.9 });
    const lean = (rand() - 0.5) * 0.26;
    const h = 10.5 * scale;
    const fallbackMeshes = [];
    let curX = 0, curY = 0;
    for (let i = 0; i < 4; i++) {
      const sh = h / 4;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry((0.4 - i * 0.05) * scale, (0.46 - i * 0.05) * scale, sh, 7), trunkMat);
      seg.position.set(curX + lean * i * 0.5, curY + sh / 2, 0);
      seg.rotation.z = -lean * (i + 1) * 0.11;
      seg.castShadow = true;
      group.add(seg);
      fallbackMeshes.push(seg);
      curX += lean * (i + 1) * 0.32;
      curY += sh * 0.96;
    }
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2da64e, roughness: 0.65, side: THREE.DoubleSide });
    const topGroup = new THREE.Group();
    topGroup.position.set(curX, curY, 0);
    for (let f = 0; f < 7; f++) {
      const ang = (f / 7) * Math.PI * 2 + rand() * 0.3;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(1.0 * scale, 4.8 * scale, 4), leafMat);
      frond.scale.set(0.35, 1, 1.35);
      frond.rotation.z = Math.PI * 0.64;
      frond.rotation.y = ang;
      frond.position.set(Math.cos(ang) * 2.0 * scale, -0.3 * scale, -Math.sin(ang) * 2.0 * scale);
      frond.castShadow = true;
      topGroup.add(frond);
    }
    group.add(topGroup);
    fallbackMeshes.push(topGroup);
    group.userData.topGroup = topGroup;
    group.userData.phase = rand() * Math.PI * 2;
    scene.add(group);
    palmTrees.push(group);

    const pKey = scale >= 1.0 ? 'palm_long' : 'palm_short';
    if (GTA6.Models && GTA6.Models.hasWorld(pKey)) {
      const gProp = GTA6.Models.cloneWorldProp(pKey, null, 11.5 * scale, null, rand() * Math.PI * 2);
      if (gProp) {
        fallbackMeshes.forEach(m => { m.visible = false; });
        group.add(gProp);
      }
    } else {
      glbUpgrades.push({ wrap: group, fallbackMeshes, key: pKey, h: 11.5 * scale, rotY: rand() * Math.PI * 2 });
    }
  }

  function buildBroadleafTree(scene, x, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32 * scale, 0.45 * scale, 3.6 * scale, 7),
      new THREE.MeshStandardMaterial({ color: 0x61412a, roughness: 0.9 })
    );
    trunk.position.y = 1.8 * scale;
    trunk.castShadow = true;
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2a8f46, roughness: 0.75 });
    const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4 * scale, 1), leafMat);
    c1.position.y = 4.6 * scale;
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7 * scale, 1), leafMat);
    c2.position.set(1.1 * scale, 4.1 * scale, 0.6 * scale);
    g.add(trunk, c1, c2);
    scene.add(g);
    const fallbackMeshes = [trunk, c1, c2];
    if (GTA6.Models && GTA6.Models.hasWorld('tree_big')) {
      const gProp = GTA6.Models.cloneWorldProp('tree_big', null, 8.2 * scale, null, rand() * Math.PI * 2);
      if (gProp) {
        fallbackMeshes.forEach(m => { m.visible = false; });
        g.add(gProp);
      }
    } else {
      glbUpgrades.push({ wrap: g, fallbackMeshes, key: 'tree_big', h: 8.2 * scale, rotY: rand() * Math.PI * 2 });
    }
  }

  function upgradeWorldKey(key) {
    if (!GTA6.Models || !GTA6.Models.hasWorld(key)) return;
    for (let i = glbUpgrades.length - 1; i >= 0; i--) {
      const item = glbUpgrades[i];
      if (item.key !== key) continue;
      const gProp = GTA6.Models.cloneWorldProp(key, item.w || null, item.h, item.d || null, item.rotY || 0);
      if (gProp) {
        item.fallbackMeshes.forEach(m => { m.visible = false; });
        item.wrap.add(gProp);
      }
      glbUpgrades.splice(i, 1);
    }
  }

  // Real Walk-In Enterable Building Shell (4 walls + wide open doorway + rich interior floor/furniture/sign!)
  function buildEnterableBuilding(scene, cx, cz, w, d, h, doorSide, facadeKey, floorKey, signKey, neonColor, interiorKind) {
    const texData = GTA6.Textures.get(facadeKey);
    const wallMat = new THREE.MeshStandardMaterial({
      map: texData.map,
      emissiveMap: texData.emissiveMap,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.65,
      roughness: 0.55
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x222634, roughness: 0.85 });
    const wt = 1.2; // wall thickness

    // Interior Floor
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 1, d - 1),
      new THREE.MeshStandardMaterial({ map: GTA6.Textures.get(floorKey), roughness: 0.6 })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(cx, 0.06, cz);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Roof + Neon Trim
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w, 1.0, d), roofMat);
    roof.position.set(cx, h, cz);
    roof.castShadow = true;
    scene.add(roof);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.65, d + 0.5), new THREE.MeshBasicMaterial({ color: neonColor }));
    trim.position.set(cx, h - 0.5, cz);
    scene.add(trim);

    function addWall(wx, wz, ww, wd, wh = h, wy = h / 2) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, wd), wallMat);
      m.position.set(wx, wy, wz);
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
      if (wy < 6) addCollider(wx, wz, ww, wd, wh, 'wall');
    }

    const doorW = 6.5;
    // Back / Side / Front walls with doorway opening
    if (doorSide === 'west') {
      addWall(cx + w / 2 - wt / 2, cz, wt, d); // East back wall
      addWall(cx, cz - d / 2 + wt / 2, w, wt); // North wall
      addWall(cx, cz + d / 2 - wt / 2, w, wt); // South wall
      const segD = (d - doorW) / 2;
      addWall(cx - w / 2 + wt / 2, cz - doorW / 2 - segD / 2, wt, segD);
      addWall(cx - w / 2 + wt / 2, cz + doorW / 2 + segD / 2, wt, segD);
      addWall(cx - w / 2 + wt / 2, cz, wt, doorW, h - 4.8, 4.8 + (h - 4.8) / 2); // Lintel over door
      // Exterior Sign
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(11, 2.8), new THREE.MeshBasicMaterial({ map: GTA6.Textures.get(signKey) }));
      sign.rotation.y = -Math.PI / 2;
      sign.position.set(cx - w / 2 - 0.1, 6.6, cz);
      scene.add(sign);
    } else if (doorSide === 'east') {
      addWall(cx - w / 2 + wt / 2, cz, wt, d); // West back wall
      addWall(cx, cz - d / 2 + wt / 2, w, wt);
      addWall(cx, cz + d / 2 - wt / 2, w, wt);
      const segD = (d - doorW) / 2;
      addWall(cx + w / 2 - wt / 2, cz - doorW / 2 - segD / 2, wt, segD);
      addWall(cx + w / 2 - wt / 2, cz + doorW / 2 + segD / 2, wt, segD);
      addWall(cx + w / 2 - wt / 2, cz, wt, doorW, h - 4.8, 4.8 + (h - 4.8) / 2);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(11, 2.8), new THREE.MeshBasicMaterial({ map: GTA6.Textures.get(signKey) }));
      sign.rotation.y = Math.PI / 2;
      sign.position.set(cx + w / 2 + 0.1, 6.6, cz);
      scene.add(sign);
    } else {
      // South facing doorway (Bank)
      addWall(cx, cz - d / 2 + wt / 2, w, wt); // North back wall
      addWall(cx - w / 2 + wt / 2, cz, wt, d);
      addWall(cx + w / 2 - wt / 2, cz, wt, d);
      const segW = (w - doorW) / 2;
      addWall(cx - doorW / 2 - segW / 2, cz + d / 2 - wt / 2, segW, wt);
      addWall(cx + doorW / 2 + segW / 2, cz + d / 2 - wt / 2, segW, wt);
      addWall(cx, cz + d / 2 - wt / 2, doorW, wt, h - 5.2, 5.2 + (h - 5.2) / 2);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.4), new THREE.MeshBasicMaterial({ map: GTA6.Textures.get(signKey) }));
      sign.position.set(cx, 7.6, cz + d / 2 + 0.1);
      scene.add(sign);
    }

    // Interior Furniture & Lights!
    const intGlow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, 0.2, 0.5), new THREE.MeshBasicMaterial({ color: 0xfff3d6 }));
    intGlow.position.set(cx, h - 0.7, cz);
    scene.add(intGlow);

    if (interiorKind === 'shop') {
      // Ammu-Nation Counter + Gun Rack
      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, d * 0.52), new THREE.MeshStandardMaterial({ color: 0x4b3523, roughness: 0.7 }));
      counter.position.set(cx - 2, 0.65, cz);
      const rack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.2, d * 0.6), new THREE.MeshStandardMaterial({ color: 0x1e222e }));
      rack.position.set(cx - w / 2 + 2.2, 1.7, cz);
      const rackGlow = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, d * 0.55), new THREE.MeshBasicMaterial({ color: 0xffd000 }));
      rackGlow.position.set(cx - w / 2 + 2.2, 3.3, cz);
      scene.add(counter, rack, rackGlow);
    } else if (interiorKind === 'home') {
      // Safe House Sofa, Bed, TV
      const sofa = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.1, 2.2), new THREE.MeshStandardMaterial({ color: 0x9b2c68, roughness: 0.8 }));
      sofa.position.set(cx + 3, 0.55, cz - 5);
      const bed = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.9, 5.5), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.8 }));
      bed.position.set(cx + 4, 0.45, cz + 6);
      const tv = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.0, 3.8), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
      tv.position.set(cx + w / 2 - 2, 2.1, cz - 5);
      scene.add(sofa, bed, tv);
    } else if (interiorKind === 'club') {
      // Iconic GTA 6 Strip Club «КАБЛУК»: 3D High Heel Roof Sign, Stage + Dance Poles, Bar, DJ Booth, VIP Lounge!
      const pinkGlow = new THREE.MeshBasicMaterial({ color: 0xff2a85 });
      const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd147, metalness: 0.9, roughness: 0.15 });
      const velvetMat = new THREE.MeshStandardMaterial({ color: 0x5c1147, roughness: 0.75 });
      const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x1a1026, roughness: 0.55 });

      // Giant Exterior 3D Glowing High Heel («Каблук») Sign mounted above West Canopy
      const heelSign = new THREE.Group();
      heelSign.position.set(cx - w / 2 - 0.6, h - 1.2, cz);
      heelSign.rotation.y = Math.PI / 2;
      const archFoot = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.35, 0.45), pinkGlow);
      archFoot.rotation.z = -0.48;
      archFoot.position.set(0.3, 0.45, 0);
      const toeBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.38, 0.45), pinkGlow);
      toeBox.position.set(-1.35, -0.15, 0);
      const stiletto = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.06, 2.0, 8), pinkGlow);
      stiletto.position.set(1.35, 0.1, 0);
      const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 0.45), pinkGlow);
      cuff.position.set(1.25, 1.35, 0);
      heelSign.add(archFoot, toeBox, stiletto, cuff);
      scene.add(heelSign);
      neonStrips.push(archFoot, stiletto);

      // Velvet VIP Rope Canopy at Entrance (West)
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.35, 8.6), darkWoodMat);
      canopy.position.set(cx - w / 2 - 2.0, 4.9, cz);
      const canopyRim = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 8.8), pinkGlow);
      canopyRim.position.set(cx - w / 2 - 2.0, 4.75, cz);
      scene.add(canopy, canopyRim);

      // Raised Glowing Main Stage & Twin Chrome/Gold Dance Poles
      const stage = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.2, 0.65, 24), darkWoodMat);
      stage.position.set(cx + 5.5, 0.36, cz);
      const stageTrim = new THREE.Mesh(new THREE.TorusGeometry(6.0, 0.12, 8, 28), pinkGlow);
      stageTrim.rotation.x = Math.PI / 2;
      stageTrim.position.set(cx + 5.5, 0.68, cz);
      scene.add(stage, stageTrim);
      neonStrips.push(stageTrim);

      [-3.0, 3.0].forEach((pzOff, idx) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, h - 1.2, 12), goldMat);
        pole.position.set(cx + 5.5, (h - 1.2) / 2 + 0.6, cz + pzOff);
        const beam = new THREE.Mesh(
          new THREE.ConeGeometry(3.4, h - 1.5, 14, 1, true),
          new THREE.MeshBasicMaterial({ color: idx === 0 ? 0xff2a85 : 0x00f0ff, transparent: true, opacity: 0.13, side: THREE.DoubleSide })
        );
        beam.position.set(cx + 5.5, (h - 1.5) / 2 + 0.7, cz + pzOff);
        scene.add(pole, beam);
      });

      // Neon Bar Counter + Bottles (North wall inside)
      const barCounter = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.35, 1.6), darkWoodMat);
      barCounter.position.set(cx - 1.5, 0.7, cz - d / 2 + 4.2);
      const barRim = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.15, 1.7), cyanGlow);
      barRim.position.set(cx - 1.5, 1.4, cz - d / 2 + 4.2);
      const barShelf = new THREE.Mesh(new THREE.BoxGeometry(9.0, 3.4, 0.6), new THREE.MeshStandardMaterial({ color: 0x160a24 }));
      barShelf.position.set(cx - 1.5, 2.2, cz - d / 2 + 1.8);
      scene.add(barCounter, barRim, barShelf);
      addCollider(cx - 1.5, cz - d / 2 + 4.2, 10.5, 1.6, 1.6, 'bar');

      // DJ Booth & Neon Speakers (South-East corner)
      const djDesk = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.45, 2.4), darkWoodMat);
      djDesk.position.set(cx + 7.5, 0.75, cz + d / 2 - 4.0);
      const djEq = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.8, 0.15), cyanGlow);
      djEq.position.set(cx + 7.5, 1.0, cz + d / 2 - 5.22);
      scene.add(djDesk, djEq);
      neonStrips.push(djEq);

      // VIP Lounge Velvet Booths (South-West corner)
      const vipSofa = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.05, 2.2), velvetMat);
      vipSofa.position.set(cx - 4.5, 0.55, cz + d / 2 - 3.6);
      const vipTable = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.0, 0.75, 12), darkWoodMat);
      vipTable.position.set(cx - 4.5, 0.4, cz + d / 2 - 6.6);
      const vipTableRim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.06, 6, 18), pinkGlow);
      vipTableRim.rotation.x = Math.PI / 2;
      vipTableRim.position.set(cx - 4.5, 0.78, cz + d / 2 - 6.6);
      scene.add(vipSofa, vipTable, vipTableRim);
    } else {
      // Bank Marble Columns & Teller Desk
      const desk = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 1.4, 2.2), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }));
      desk.position.set(cx, 0.7, cz - 4);
      const vault = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.8, 16), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85 }));
      vault.rotation.x = Math.PI / 2;
      vault.position.set(cx, 2.8, cz - d / 2 + 2.2);
      scene.add(desk, vault);
    }
  }

  function buildTrafficLight(scene, x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x232834, metalness: 0.6 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 6.8, 6), poleMat);
    pole.position.y = 3.4;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.18, 0.18), poleMat);
    arm.position.set(2.3, 6.6, 0);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.5, 0.4), poleMat);
    box.position.set(4.2, 6.0, 0);
    const rDot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff2244 }));
    rDot.position.set(4.2, 6.4, 0.22);
    const gDot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22ff88 }));
    gDot.position.set(4.2, 5.6, 0.22);
    g.add(pole, arm, box, rDot, gDot);
    scene.add(g);
    trafficLights.push({ rDot, gDot });
  }

  function buildStuntRamp(scene, x, z, w, length, maxY, dirX, dirZ) {
    const rampGeo = new THREE.BufferGeometry();
    const hw = w / 2, hl = length / 2;
    const vertices = dirZ !== 0
      ? new Float32Array([
        -hw, 0, dirZ > 0 ? -hl : hl, hw, 0, dirZ > 0 ? -hl : hl, hw, maxY, dirZ > 0 ? hl : -hl,
        -hw, 0, dirZ > 0 ? -hl : hl, hw, maxY, dirZ > 0 ? hl : -hl, -hw, maxY, dirZ > 0 ? hl : -hl,
        -hw, 0, dirZ > 0 ? hl : -hl, hw, 0, dirZ > 0 ? hl : -hl, hw, maxY, dirZ > 0 ? hl : -hl,
        -hw, 0, dirZ > 0 ? hl : -hl, hw, maxY, dirZ > 0 ? hl : -hl, -hw, maxY, dirZ > 0 ? hl : -hl
      ])
      : new Float32Array([
        dirX > 0 ? -hl : hl, 0, -hw, dirX > 0 ? -hl : hl, 0, hw, dirX > 0 ? hl : -hl, maxY, hw,
        dirX > 0 ? -hl : hl, 0, -hw, dirX > 0 ? hl : -hl, maxY, hw, dirX > 0 ? hl : -hl, maxY, -hw
      ]);
    rampGeo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    rampGeo.computeVertexNormals();
    const mesh = new THREE.Mesh(rampGeo, new THREE.MeshStandardMaterial({ color: 0xff7b00, roughness: 0.5, side: THREE.DoubleSide }));
    mesh.position.set(x, 0.05, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    ramps.push({
      minX: x - (dirZ !== 0 ? hw : hl), maxX: x + (dirZ !== 0 ? hw : hl),
      minZ: z - (dirZ !== 0 ? hl : hw), maxZ: z + (dirZ !== 0 ? hl : hw),
      dirX, dirZ, length, maxY
    });
  }

  function buildContainer(scene, x, z, y, rotY, texKey) {
    const w = 11, h = 4.0, d = 4.2;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: GTA6.Textures.get(texKey), roughness: 0.65, metalness: 0.25 }));
    mesh.position.set(x, y + h / 2, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    if (y === 0) {
      const cw = Math.abs(Math.cos(rotY)) > 0.5 ? w : d;
      const cd = Math.abs(Math.cos(rotY)) > 0.5 ? d : w;
      addCollider(x, z, cw, cd, h, 'container');
    }
  }

  function buildPortCrane(scene, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const mat = new THREE.MeshStandardMaterial({ color: 0xd94826, roughness: 0.5, metalness: 0.4 });
    [[-5, -5], [5, -5], [-5, 5], [5, 5]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(1.4, 38, 1.4), mat);
      leg.position.set(lx, 19, lz);
      leg.castShadow = true;
      g.add(leg);
    });
    const boom = new THREE.Mesh(new THREE.BoxGeometry(40, 3.0, 9), mat);
    boom.position.set(8, 38, 0);
    g.add(boom);
    scene.add(g);
    addCollider(x - 5, z - 5, 2.5, 2.5, 38, 'crane');
    addCollider(x + 5, z - 5, 2.5, 2.5, 38, 'crane');
    addCollider(x - 5, z + 5, 2.5, 2.5, 38, 'crane');
    addCollider(x + 5, z + 5, 2.5, 2.5, 38, 'crane');
  }

  function buildParkedJet(scene, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 2.0, z);
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.25, metalness: 0.35 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0xff2a85, roughness: 0.3 });
    const fus = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.0, 22, 14), whiteMat);
    fus.rotation.x = Math.PI / 2;
    fus.castShadow = true;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.8, 5, 14), whiteMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 13.5;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(20, 0.4, 4.4), whiteMat);
    wing.position.set(0, -0.35, 1);
    wing.castShadow = true;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.0, 3.4), accentMat);
    tail.position.set(0, 2.4, -9);
    g.add(fus, nose, wing, tail);
    scene.add(g);
    addCollider(x, z, 16, 20, 4.5, 'jet');
  }

  function buildStarfishBridge(scene) {
    const roadMat = new THREE.MeshStandardMaterial({ map: GTA6.Textures.get('roadH'), roughness: 0.8 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });

    const upDeck = new THREE.Mesh(new THREE.BoxGeometry(60, 0.8, 20), roadMat);
    upDeck.position.set(260, 2.1, -100);
    upDeck.rotation.z = Math.atan2(4.2, 60);
    upDeck.receiveShadow = true;
    scene.add(upDeck);

    const flatDeck = new THREE.Mesh(new THREE.BoxGeometry(125, 0.9, 20), roadMat);
    flatDeck.position.set(352.5, 3.8, -100);
    flatDeck.receiveShadow = true;
    flatDeck.castShadow = true;
    scene.add(flatDeck);

    const downDeck = new THREE.Mesh(new THREE.BoxGeometry(50, 0.8, 20), roadMat);
    downDeck.position.set(440, 2.35, -100);
    downDeck.rotation.z = -Math.atan2(3.7, 50);
    downDeck.receiveShadow = true;
    scene.add(downDeck);

    for (let px = 305; px <= 410; px += 35) {
      [-8.5, 8.5].forEach(pz => {
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.3, 5.5, 8), railMat);
        pil.position.set(px, 1.1, -100 + pz);
        scene.add(pil);
      });
    }
    const railN = new THREE.Mesh(new THREE.BoxGeometry(125, 0.45, 0.35), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
    railN.position.set(352.5, 4.7, -109.5);
    const railS = railN.clone();
    railS.position.set(352.5, 4.7, -90.5);
    scene.add(railN, railS);
  }

  function buildWorld(scene) {
    worldSceneRef = scene;
    colliders.length = 0;
    ramps.length = 0;
    neonStrips.length = 0;
    palmTrees.length = 0;
    trafficLights.length = 0;
    glbUpgrades.length = 0;

    // 1. Compact, Dense Urban Ground
    const swTex = GTA6.Textures.get('sidewalk');
    swTex.repeat.set(70, 70);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(880, 1020), new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.92 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(-200, -0.04, 0);
    ground.receiveShadow = true;
    scene.add(ground);

    // 2. Sandy Beach & Wooden Boardwalk
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(90, 1020), new THREE.MeshStandardMaterial({ map: GTA6.Textures.get('sand'), roughness: 0.95 }));
    sand.rotation.x = -Math.PI / 2;
    sand.position.set(262, -0.02, 0);
    sand.receiveShadow = true;
    scene.add(sand);

    const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(16, 0.28, 940), new THREE.MeshStandardMaterial({ map: GTA6.Textures.get('boardwalk'), roughness: 0.85 }));
    boardwalk.position.set(214, 0.11, 0);
    boardwalk.receiveShadow = true;
    scene.add(boardwalk);

    // 3. Ocean Bay (Optimized 18x28 grid updated at 20Hz -> 85% less CPU!)
    oceanGeo = new THREE.PlaneGeometry(580, 1100, 18, 28);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMesh = new THREE.Mesh(oceanGeo, new THREE.MeshStandardMaterial({
      color: 0x0b7fab, emissive: 0x05283a, roughness: 0.16, metalness: 0.65, transparent: true, opacity: 0.92
    }));
    oceanMesh.position.set(590, -0.35, 0);
    oceanMesh.receiveShadow = true;
    scene.add(oceanMesh);

    const surf = new THREE.Mesh(new THREE.PlaneGeometry(8, 1020), new THREE.MeshBasicMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.55 }));
    surf.rotation.x = -Math.PI / 2;
    surf.position.set(303, 0.02, 0);
    scene.add(surf);

    // Marina Pier (Z = 40)
    const pier = new THREE.Mesh(new THREE.BoxGeometry(105, 1.1, 16), new THREE.MeshStandardMaterial({ map: GTA6.Textures.get('boardwalk'), roughness: 0.8 }));
    pier.position.set(338, 0.55, 40);
    pier.castShadow = true;
    scene.add(pier);

    // 4. Starfish Island + Bridge
    buildStarfishBridge(scene);
    const islSand = new THREE.Mesh(new THREE.BoxGeometry(180, 1.0, 250), new THREE.MeshStandardMaterial({ map: GTA6.Textures.get('sand'), roughness: 0.95 }));
    islSand.position.set(525, 0.0, -100);
    islSand.receiveShadow = true;
    scene.add(islSand);
    const islGrass = new THREE.Mesh(new THREE.BoxGeometry(156, 0.3, 224), new THREE.MeshStandardMaterial({ map: GTA6.Textures.get('grass'), roughness: 0.9 }));
    islGrass.position.set(525, 0.42, -100);
    islGrass.receiveShadow = true;
    scene.add(islGrass);

    // Starfish Island Mansions (Ready-made GLB Luxury Villas!)
    buildBuilding(scene, 535, -160, 44, 34, 18, 'facade_art_cream', { neonColor: 0xff2a85, baseY: 0.5, tag: 'mansion', glbKey: 'house_villa', rotY: -Math.PI / 2 });
    buildBuilding(scene, 535, -35, 42, 32, 16, 'facade_art_mint', { neonColor: 0x00f0ff, baseY: 0.5, tag: 'mansion', glbKey: 'house_5', rotY: -Math.PI / 2 });
    for (let iz = -195; iz <= -5; iz += 45) {
      buildPalmTree(scene, 455, iz, 1.05, 0.5);
      buildPalmTree(scene, 595, iz, 1.05, 0.5);
    }
    const lhTower = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 4.6, 32, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
    lhTower.position.set(595, 16.5, -195);
    lhTower.castShadow = true;
    scene.add(lhTower);
    const lhTop = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 4, 12), new THREE.MeshBasicMaterial({ color: 0xffe484 }));
    lhTop.position.set(595, 34.5, -195);
    scene.add(lhTop);
    lighthouseBeam = new THREE.Mesh(new THREE.ConeGeometry(14, 72, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.14, side: THREE.DoubleSide }));
    lighthouseBeam.rotation.z = Math.PI / 2;
    lighthouseBeam.position.set(595, 34.5, -195);
    scene.add(lighthouseBeam);
    addCollider(595, -195, 8, 8, 36, 'lighthouse');

    // 5. Dense Road Network (140m pitch!)
    const roadHMat = new THREE.MeshStandardMaterial({ map: GTA6.Textures.get('roadH'), roughness: 0.85 });
    const roadVMat = new THREE.MeshStandardMaterial({ map: GTA6.Textures.get('roadV'), roughness: 0.85 });
    const intMat = new THREE.MeshStandardMaterial({ map: GTA6.Textures.get('intersection'), roughness: 0.85 });

    ROAD_XS.forEach(rx => {
      for (let z = -440; z <= 380; z += 40) {
        if (ROAD_ZS.some(rz => Math.abs(rz - z) < 16)) continue;
        const seg = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, 40), roadVMat);
        seg.rotation.x = -Math.PI / 2;
        seg.position.set(rx, 0.02, z);
        seg.receiveShadow = true;
        scene.add(seg);
      }
    });
    ROAD_ZS.forEach(rz => {
      for (let x = -480; x <= 180; x += 40) {
        if (ROAD_XS.some(rx => Math.abs(rx - x) < 16)) continue;
        const seg = new THREE.Mesh(new THREE.PlaneGeometry(40, ROAD_WIDTH), roadHMat);
        seg.rotation.x = -Math.PI / 2;
        seg.position.set(x, 0.02, rz);
        seg.receiveShadow = true;
        scene.add(seg);
      }
    });
    ROAD_XS.forEach(rx => {
      ROAD_ZS.forEach(rz => {
        const inter = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, ROAD_WIDTH), intMat);
        inter.rotation.x = -Math.PI / 2;
        inter.position.set(rx, 0.03, rz);
        inter.receiveShadow = true;
        scene.add(inter);
      });
    });

    // Traffic Lights
    [[0, -100], [0, 40], [140, -100], [140, 40], [-140, -100], [-140, 40]].forEach(([tx, tz]) => {
      buildTrafficLight(scene, tx - 14, tz - 14, 0);
      buildTrafficLight(scene, tx + 14, tz + 14, Math.PI);
    });

    // 6. Vice International Airport (SW compact: X -610..-445, Z 160..420)
    const runway = new THREE.Mesh(new THREE.PlaneGeometry(54, 280), new THREE.MeshStandardMaterial({ map: GTA6.Textures.get('asphalt'), roughness: 0.8 }));
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(-555, 0.05, 290);
    runway.receiveShadow = true;
    scene.add(runway);
    for (let rz = 175; rz <= 405; rz += 24) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(-555, 0.08, rz);
      scene.add(dash);
    }
    buildBuilding(scene, -468, 355, 42, 46, 20, 'facade_port', { neonColor: 0x00f0ff, tag: 'hangar' });
    buildBuilding(scene, -465, 215, 20, 20, 46, 'facade_sky_1', { neonColor: 0xff2a85, tag: 'atc' });
    buildParkedJet(scene, -515, 235);

    // 7. Vice Plaza Park (Central Block: X -140..0, Z -100..40 -> center -70, -30)
    const parkGrass = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), new THREE.MeshStandardMaterial({ map: GTA6.Textures.get('grass'), roughness: 0.9 }));
    parkGrass.rotation.x = -Math.PI / 2;
    parkGrass.position.set(-70, 0.04, -30);
    parkGrass.receiveShadow = true;
    scene.add(parkGrass);

    const basin = new THREE.Mesh(new THREE.CylinderGeometry(12, 13, 1.6, 20), new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.4 }));
    basin.position.set(-70, 0.8, -30);
    scene.add(basin);
    const fountainWater = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 10.5, 1.3, 20), new THREE.MeshStandardMaterial({ color: 0x1ae3ff, emissive: 0x0a5d75 }));
    fountainWater.position.set(-70, 1.05, -30);
    scene.add(fountainWater);
    addCollider(-70, -30, 24, 24, 2.2, 'fountain');
    [[-108, -68], [-32, -68], [-108, 8], [-32, 8]].forEach(([px, pz]) => buildPalmTree(scene, px, pz, 1.0));
    [[-100, -30], [-40, -30], [-70, -60], [-70, 0]].forEach(([tx, tz]) => buildBroadleafTree(scene, tx, tz, 1.1));

    // 8. Dense City Blocks with Ready-Made Architectural GLB Buildings, Houses & Enterable Interiors!
    // Ocean Drive Strip (X ~ 178) — Safe House & Strip Club «КАБЛУК» are Enterable!
    buildBuilding(scene, 178, -310, 34, 48, 28, 'facade_art_mint', { neonColor: 0x00f0ff, glbKey: 'bldg_c', rotY: -Math.PI / 2 });
    buildEnterableBuilding(scene, 182, -165, 28, 34, 14, 'west', 'facade_art_pink', 'floor_wood', 'sign_home', 0xff2a85, 'home');
    buildEnterableBuilding(scene, 182, -30, 34, 42, 13, 'west', 'facade_sky_2', 'floor_club', 'sign_club', 0xff2a85, 'club');
    buildBuilding(scene, 178, 110, 34, 48, 32, 'facade_art_mint', { neonColor: 0x00f0ff, glbKey: 'bldg_d', rotY: -Math.PI / 2 });
    buildBuilding(scene, 178, 250, 34, 46, 24, 'facade_art_pink', { neonColor: 0xff2a85, glbKey: 'house_5', rotY: -Math.PI / 2 });

    // Downtown East (X: 20..120)
    buildBuilding(scene, 70, -310, 48, 44, 28, 'facade_sky_1', { neonColor: 0x2d8bff, tag: 'policehq', glbKey: 'bldg_b' });
    buildBuilding(scene, 42, -190, 34, 34, 58, 'facade_sky_2', { neonColor: 0x00f0ff, glbKey: 'tower' });
    buildBuilding(scene, 96, -150, 32, 36, 22, 'facade_art_pink', { neonColor: 0xff2a85, tag: 'jewelry', glbKey: 'bldg_a' });
    buildBuilding(scene, 42, -142, 34, 32, 44, 'facade_sky_1', { neonColor: 0xff2a85, glbKey: 'bldg_c' });
    buildBuilding(scene, 44, -52, 36, 36, 62, 'facade_sky_1', { neonColor: 0x00f0ff, glbKey: 'tower' });
    buildBuilding(scene, 98, -8, 34, 40, 46, 'facade_sky_2', { neonColor: 0xff2a85, glbKey: 'bldg_d' });
    buildBuilding(scene, 44, 88, 36, 36, 52, 'facade_sky_2', { neonColor: 0xff2a85, glbKey: 'tower' });
    buildBuilding(scene, 98, 130, 34, 38, 34, 'facade_art_cream', { neonColor: 0xff8c24, glbKey: 'bldg_b' });

    // Downtown West & North — Central Bank is Enterable!
    buildEnterableBuilding(scene, -70, -310, 44, 38, 18, 'south', 'facade_sky_1', 'floor_marble', 'sign_bank', 0xffd000, 'bank');
    buildBuilding(scene, -44, -190, 36, 36, 58, 'facade_sky_2', { neonColor: 0xff2a85, glbKey: 'tower' });
    buildBuilding(scene, -98, -150, 36, 40, 46, 'facade_sky_1', { neonColor: 0x00f0ff, glbKey: 'bldg_d' });
    buildBuilding(scene, -44, 90, 36, 38, 54, 'facade_sky_1', { neonColor: 0x00f0ff, glbKey: 'tower' });
    buildBuilding(scene, -98, 130, 36, 38, 38, 'facade_sky_2', { neonColor: 0xff2a85, glbKey: 'bldg_c' });

    // Little Havana & Barrio — Houses + Ammu-Nation + Pay'n'Spray Garage!
    buildBuilding(scene, -210, -310, 44, 40, 22, 'facade_barrio_1', { glbKey: 'house_3' });
    buildBuilding(scene, -210, -170, 44, 42, 22, 'facade_barrio_2', { glbKey: 'house_7' });
    buildEnterableBuilding(scene, -216, -30, 28, 32, 12, 'east', 'facade_barrio_2', 'floor_shop', 'sign_ammu', 0xffd000, 'shop');
    buildBuilding(scene, -210, 110, 42, 38, 16, 'facade_port', { neonColor: 0x00f0ff, tag: 'paynspray', glbKey: 'garage', rotY: Math.PI / 2 });
    // Pay'n'Spray sign
    const spraySign = new THREE.Mesh(new THREE.PlaneGeometry(11, 2.8), new THREE.MeshBasicMaterial({ map: GTA6.Textures.get('sign_spray') }));
    spraySign.rotation.y = Math.PI / 2;
    spraySign.position.set(-187.8, 7.5, 110);
    scene.add(spraySign);

    buildBuilding(scene, -350, -310, 44, 40, 20, 'facade_barrio_2', { glbKey: 'house_5' });
    buildBuilding(scene, -350, -170, 44, 42, 20, 'facade_barrio_1', { glbKey: 'house_villa' });
    buildBuilding(scene, -350, -30, 44, 42, 22, 'facade_barrio_1', { glbKey: 'house_3' });
    buildBuilding(scene, -350, 110, 44, 40, 18, 'facade_barrio_2', { glbKey: 'house_7' });
    // Neighborhood Broadleaf Trees (strictly off asphalt roads!)
    [[-165, -260], [-165, -140], [-305, -125], [-305, 65], [115, -215], [-20, 130]].forEach(([tx, tz]) => buildBroadleafTree(scene, tx, tz, 1.0));

    // Vice Port & Containers (Z: 200..300)
    buildBuilding(scene, -350, 250, 52, 42, 20, 'facade_port', { tag: 'warehouse' });
    buildBuilding(scene, -210, 250, 50, 42, 22, 'facade_port', { tag: 'warehouse' });
    buildBuilding(scene, -70, 250, 56, 38, 20, 'facade_port', { tag: 'warehouse' });
    buildContainer(scene, 42, 220, 0, 0, 'cont_red');
    buildContainer(scene, 42, 220, 4.0, 0, 'cont_blue');
    buildContainer(scene, 72, 225, 0, Math.PI / 2, 'cont_teal');
    buildContainer(scene, 56, 260, 0, 0, 'cont_gold');
    buildContainer(scene, 88, 265, 0, 0, 'cont_red');
    buildPortCrane(scene, 110, 245);

    // Palm Trees along Ocean Drive & Beach
    for (let z = -380; z <= 320; z += 44) {
      buildPalmTree(scene, 204, z, 1.1);
      if (z % 88 === 0) buildPalmTree(scene, 228, z + 18, 0.95);
    }

    // Stunt Ramps (placed on beachfront/apron/port, off main streets!)
    buildStuntRamp(scene, 214, 115, 12, 22, 4.8, 0, -1);
    buildStuntRamp(scene, 25, 225, 12, 22, 4.6, 0, -1);
    buildStuntRamp(scene, -555, 340, 16, 24, 5.6, 0, -1);

    // Interaction Beacons
    createZoneMarker(scene, POIS.safeHouse.x, POIS.safeHouse.z, 0x2ee58f);
    createZoneMarker(scene, POIS.stripClub.x, POIS.stripClub.z, 0xff2a85);
    createZoneMarker(scene, POIS.ammuNation.x, POIS.ammuNation.z, 0xffd000);
    createZoneMarker(scene, POIS.payNSpray.x, POIS.payNSpray.z, 0x00f0ff);
    createZoneMarker(scene, POIS.streetRace.x, POIS.streetRace.z, 0xff7b00);
  }

  function createZoneMarker(scene, x, z, colorHex) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(3.0, 4.0, 24),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.14, z);
    scene.add(ring);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.2, 7, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
    );
    beam.position.set(x, 3.5, z);
    scene.add(beam);
  }

  let oceanWaveTimer = 0;
  function update(timeSec, nightFactor, dt = 0.016) {
    oceanWaveTimer += dt;
    if (oceanGeo && oceanWaveTimer >= 0.05) {
      oceanWaveTimer = 0;
      const pos = oceanGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i), vz = pos.getZ(i);
        pos.setY(i, Math.sin(vx * 0.04 + timeSec * 1.6) * 0.4 + Math.cos(vz * 0.03 + timeSec * 1.2) * 0.34);
      }
      pos.needsUpdate = true;
      oceanGeo.computeVertexNormals();
    }
    if (lighthouseBeam) {
      lighthouseBeam.rotation.y = timeSec * 0.8;
      lighthouseBeam.visible = nightFactor > 0.2;
    }
    for (let i = 0; i < palmTrees.length; i++) {
      const p = palmTrees[i];
      if (p.userData.topGroup) p.userData.topGroup.rotation.z = Math.sin(timeSec * 1.3 + p.userData.phase) * 0.05;
    }
    lightCycleRedNS = Math.floor(timeSec / 7) % 2 === 0;
    for (let i = 0; i < trafficLights.length; i++) {
      const tl = trafficLights[i];
      tl.rDot.material.color.setHex(lightCycleRedNS ? 0xff2244 : 0x330a10);
      tl.gDot.material.color.setHex(lightCycleRedNS ? 0x0a331a : 0x22ff88);
    }
  }

  function isRedLightForDir(x, z, rotY) {
    // North/South moving cars check NS phase; East/West check inverse
    const movingNS = Math.abs(Math.cos(rotY)) > 0.7;
    const isRed = movingNS ? lightCycleRedNS : !lightCycleRedNS;
    if (!isRed) return false;
    // Check if approaching an intersection stop line (18..28m before center)
    const fx = Math.sin(rotY), fz = Math.cos(rotY);
    for (let i = 0; i < ROAD_XS.length; i++) {
      for (let j = 0; j < ROAD_ZS.length; j++) {
        const dx = ROAD_XS[i] - x, dz = ROAD_ZS[j] - z;
        const ahead = dx * fx + dz * fz;
        const side = Math.abs(dx * fz - dz * fx);
        if (ahead > 14 && ahead < 26 && side < 12) return true;
      }
    }
    return false;
  }

  return {
    ROAD_XS, ROAD_ZS, ROAD_WIDTH, OCEAN_X, POIS,
    getColliders: () => colliders,
    buildWorld, upgradeWorldKey, update, isRedLightForDir,
    getDistrict, isWater, isOnRoad, isInsideClub, getGroundHeight,
    resolveCircleCollision, raycastBuildings
  };
})();
