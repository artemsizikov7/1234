window.GTA6 = window.GTA6 || {};

GTA6.Models = (function () {
  const weaponProtos = {};
  const charProtos = {};     // { scene, clips }
  const vehicleProtos = {};  // { scene, wheelNames, isFerrari }
  const worldProtos = {};    // { scene, size }
  const mixers = [];
  let loadedCount = 0;

  const WEAPON_FILES = {
    knife: 'assets/models/knife.glb',
    pistol: 'assets/models/pistol.glb',
    deagle: 'assets/models/deagle.glb',
    silenced: 'assets/models/silenced.glb',
    smg: 'assets/models/smg.glb',
    shotgun: 'assets/models/shotgun.glb',
    rifle: 'assets/models/rifle.glb',
    sniper: 'assets/models/sniper.glb',
    rpg: 'assets/models/rpg.glb'
  };

  const WEAPON_LENGTHS = {
    knife: 0.34, pistol: 0.30, deagle: 0.38, silenced: 0.44,
    smg: 0.56, shotgun: 0.82, rifle: 0.78, sniper: 1.05, rpg: 1.05
  };

  const CHAR_FILES = {
    soldier: { url: 'assets/models/soldier.glb', height: 2.02, rotY: Math.PI },
    dancer: { url: 'assets/models/chars/michelle.glb', height: 1.94, rotY: 0 },
    xbot: { url: 'assets/models/chars/xbot.glb', height: 1.98, rotY: 0 }
  };

  const VEHICLE_FILES = {
    cheetah: { url: 'assets/models/cars/ferrari.glb', w: 2.35, h: 1.48, l: 5.0 },
    muscle: { url: 'assets/models/cars/sports_sedan.gltf', w: 2.25, h: 1.62, l: 4.85 },
    race: { url: 'assets/models/cars/race_car.gltf', w: 2.3, h: 1.45, l: 4.9 },
    lowrider: { url: 'assets/models/cars/sedan.gltf', w: 2.25, h: 1.65, l: 5.0 },
    taxi: { url: 'assets/models/cars/taxi.gltf', w: 2.25, h: 1.72, l: 4.9 },
    police: { url: 'assets/models/cars/police_car.gltf', w: 2.28, h: 1.76, l: 5.0 },
    swat: { url: 'assets/models/cars/suv_luxury.gltf', w: 2.42, h: 2.15, l: 5.4 },
    bike: { url: 'assets/models/cars/motorcycle.glb', w: 0.95, h: 1.35, l: 2.4 },
    boat: { url: 'assets/models/cars/boat_large.gltf', w: 2.8, h: 1.5, l: 6.4 },
    helicopter: { url: 'assets/models/cars/helicopter.gltf', w: 3.4, h: 3.0, l: 8.6 }
  };

  const WORLD_FILES = {
    bldg_a: 'assets/models/buildings/building_a.glb',
    bldg_b: 'assets/models/buildings/building_b.glb',
    bldg_c: 'assets/models/buildings/building_c.glb',
    bldg_d: 'assets/models/buildings/building_d.glb',
    garage: 'assets/models/buildings/garage.glb',
    house_3: 'assets/models/buildings/house_3.gltf',
    house_5: 'assets/models/buildings/house_5.gltf',
    house_7: 'assets/models/buildings/house_7.gltf',
    house_villa: 'assets/models/buildings/house_villa.gltf',
    tower: 'assets/models/buildings/tower.gltf',
    palm_long: 'assets/models/buildings/palm_long.gltf',
    palm_short: 'assets/models/buildings/palm_short.gltf',
    tree_big: 'assets/models/buildings/tree_big.gltf'
  };

  function preloadAll(onReadyCallback) {
    if (typeof THREE.GLTFLoader !== 'function') return;
    const loader = new THREE.GLTFLoader();
    if (typeof THREE.DRACOLoader === 'function') {
      const draco = new THREE.DRACOLoader();
      draco.setDecoderPath('js/draco/');
      loader.setDRACOLoader(draco);
    }

    const queue = [];

    // Priority 1: Characters + Ferrari/Cars + Palms/Buildings
    Object.keys(CHAR_FILES).forEach(key => {
      const cfg = CHAR_FILES[key];
      queue.push(done => {
        loader.load(
          cfg.url,
          gltf => {
            const model = gltf.scene;
            model.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(model);
            const size = new THREE.Vector3();
            box.getSize(size);
            // Fix Mixamo 0.01 Armature SkinnedMesh Box3 collapse (0.017m instead of 1.7m)
            const effH = size.y < 0.25 ? size.y * 100 : (size.y > 40 ? size.y * 0.01 : size.y);
            const sc = cfg.height / Math.max(0.5, effH);
            model.scale.setScalar(sc);
            model.rotation.y = cfg.rotY;
            model.updateMatrixWorld(true);
            // Align feet cleanly to y=0 (use local mesh bounding box minY * sc if collapsed)
            let minY = new THREE.Box3().setFromObject(model).min.y;
            if (Math.abs(size.y < 0.25 ? minY : 1) < 0.2 && minY < 0) minY *= 100;
            if (minY > -1 && minY < 1) model.position.y -= minY;
            model.traverse(o => {
              if (o.isMesh) {
                o.castShadow = false; // Enabled dynamically only for hero/near
                o.receiveShadow = true;
                o.frustumCulled = true;
              }
            });
            charProtos[key] = { scene: model, clips: gltf.animations || [] };
            loadedCount++;
            if (onReadyCallback) onReadyCallback('char', key);
            done();
          },
          undefined,
          () => done()
        );
      });
    });

    Object.keys(VEHICLE_FILES).forEach(vKey => {
      const spec = VEHICLE_FILES[vKey];
      queue.push(done => {
        loader.load(
          spec.url,
          gltf => {
            const model = gltf.scene;
            model.updateMatrixWorld(true);

            // Detect front vs rear orientation from front/back wheels so cars ALWAYS drive forward (+Z)
            let frontZ = 0, backZ = 0, hasFrontBack = false;
            const tmpPos = new THREE.Vector3();
            model.traverse(o => {
              const nm = (o.name || '').toLowerCase();
              if (nm.includes('wheel_front') || nm === 'wheel_fl' || nm === 'wheel_fr' || nm === 'wheel-front') {
                o.getWorldPosition(tmpPos);
                frontZ = tmpPos.z;
                hasFrontBack = true;
              } else if (nm.includes('wheel_back') || nm === 'wheel_rl' || nm === 'wheel_rr' || nm === 'wheel-back') {
                o.getWorldPosition(tmpPos);
                backZ = tmpPos.z;
              }
            });

            const orientGroup = new THREE.Group();
            orientGroup.add(model);
            if (hasFrontBack && frontZ < backZ) {
              orientGroup.rotation.y = Math.PI;
            } else if (vKey === 'boat') {
              orientGroup.rotation.y = Math.PI / 2;
            }
            orientGroup.updateMatrixWorld(true);

            const box = new THREE.Box3().setFromObject(orientGroup);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();
            box.getSize(size);
            box.getCenter(center);

            // If a car is oriented along X instead of Z (size.x > size.z * 1.25), rotate 90deg
            if (size.x > size.z * 1.25 && vKey !== 'helicopter') {
              orientGroup.rotation.y += Math.PI / 2;
              orientGroup.updateMatrixWorld(true);
              box.setFromObject(orientGroup);
              box.getSize(size);
              box.getCenter(center);
            }

            const sx = spec.w / Math.max(0.1, size.x);
            const sy = spec.h / Math.max(0.1, size.y);
            const sz = spec.l / Math.max(0.1, size.z);
            const uniformS = (vKey === 'cheetah' || vKey === 'helicopter' || vKey === 'bike') ? Math.min(sx, sz) : Math.min(sx, sy, sz);

            const wrapper = new THREE.Group();
            model.position.x -= center.x;
            model.position.z -= center.z;
            orientGroup.scale.setScalar(uniformS);
            orientGroup.updateMatrixWorld(true);
            const box2 = new THREE.Box3().setFromObject(orientGroup);
            orientGroup.position.y -= box2.min.y;
            wrapper.add(orientGroup);

            wrapper.traverse(o => {
              if (o.isMesh) {
                // Skip Ferrari's baked ground shadow plane
                if ((o.name || '').toLowerCase().includes('shadow')) {
                  o.visible = false;
                  return;
                }
                o.castShadow = vKey !== 'helicopter';
                o.receiveShadow = true;
                if (o.material) {
                  // Make car materials crisp PBR with clearcoat/metallic response
                  if (o.material.metalness !== undefined) {
                    o.material.envMapIntensity = 1.25;
                  }
                }
              }
            });

            vehicleProtos[vKey] = { scene: wrapper, isFerrari: vKey === 'cheetah' };
            loadedCount++;
            if (onReadyCallback) onReadyCallback('vehicle', vKey);
            done();
          },
          undefined,
          () => done()
        );
      });
    });

    Object.keys(WORLD_FILES).forEach(wKey => {
      queue.push(done => {
        loader.load(
          WORLD_FILES[wKey],
          gltf => {
            const model = gltf.scene;
            model.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(model);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();
            box.getSize(size);
            box.getCenter(center);

            const wrapper = new THREE.Group();
            model.position.set(-center.x, -box.min.y, -center.z);
            wrapper.add(model);
            wrapper.traverse(o => {
              if (o.isMesh) {
                o.castShadow = true;
                o.receiveShadow = true;
                o.matrixAutoUpdate = false;
                o.updateMatrix();
              }
            });

            worldProtos[wKey] = { scene: wrapper, size };
            loadedCount++;
            if (onReadyCallback) onReadyCallback('world', wKey);
            done();
          },
          undefined,
          () => done()
        );
      });
    });

    Object.keys(WEAPON_FILES).forEach(wId => {
      queue.push(done => {
        loader.load(
          WEAPON_FILES[wId],
          gltf => {
            const root = new THREE.Group();
            const model = gltf.scene;
            const box = new THREE.Box3().setFromObject(model);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();
            box.getSize(size);
            box.getCenter(center);

            model.position.sub(center);
            const wrapper = new THREE.Group();
            wrapper.add(model);
            if (size.x > size.z) wrapper.rotation.y = Math.PI / 2;
            const maxLen = Math.max(size.x, size.y, size.z, 0.01);
            const targetLen = WEAPON_LENGTHS[wId] || 0.45;
            wrapper.scale.setScalar(targetLen / maxLen);
            wrapper.position.set(0, 0.04, targetLen * 0.25);
            wrapper.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
            root.add(wrapper);
            weaponProtos[wId] = root;
            loadedCount++;
            if (onReadyCallback) onReadyCallback('weapon', wId);
            done();
          },
          undefined,
          () => done()
        );
      });
    });

    // 3 concurrent loaders for fast parallel streaming without freezing browser
    let active = 0;
    function pump() {
      while (active < 3 && queue.length > 0) {
        active++;
        const job = queue.shift();
        job(() => { active--; pump(); });
      }
    }
    pump();
  }

  function cloneWeapon(weaponId) {
    const proto = weaponProtos[weaponId];
    return proto ? proto.clone(true) : null;
  }

  function attachCharacterModel(targetGroup, key, tintHex = null, opts = {}) {
    const proto = charProtos[key];
    if (!proto || !THREE.SkeletonUtils) return false;
    const cloned = THREE.SkeletonUtils.clone(proto.scene);
    if (tintHex !== null && key !== 'dancer') {
      const tintColor = new THREE.Color(tintHex);
      cloned.traverse(o => {
        if (o.isMesh && o.material) {
          if (Array.isArray(o.material)) {
            o.material = o.material.map(m => {
              const mc = m.clone();
              if (mc.color) mc.color.lerp(tintColor, key === 'cyber' ? 0.42 : 0.28);
              return mc;
            });
          } else {
            o.material = o.material.clone();
            if (o.material.color) o.material.color.lerp(tintColor, key === 'cyber' ? 0.42 : 0.28);
          }
        }
      });
    }

    if (opts.castShadow) {
      cloned.traverse(o => { if (o.isMesh) o.castShadow = true; });
    }

    const mixer = new THREE.AnimationMixer(cloned);
    const clips = proto.clips || [];
    const findClip = rx => clips.find(c => rx.test(c.name));
    const idleClip = findClip(/idle_neutral|idle$/i) || findClip(/idle/i) || clips[0];
    const walkClip = findClip(/\|walk$|^walk$/i) || findClip(/walk/i) || idleClip;
    const runClip = findClip(/\|run$|^run$/i) || findClip(/run/i) || walkClip;
    const danceClip = findClip(/samba|dance/i) || idleClip;
    const shootClip = findClip(/gun_shoot|idle_gun/i) || idleClip;
    const rollClip = findClip(/roll/i) || runClip;

    const actions = {
      idle: idleClip ? mixer.clipAction(idleClip) : null,
      walk: walkClip ? mixer.clipAction(walkClip) : null,
      run: runClip ? mixer.clipAction(runClip) : null,
      dance: danceClip ? mixer.clipAction(danceClip) : null,
      shoot: shootClip ? mixer.clipAction(shootClip) : null,
      roll: rollClip ? mixer.clipAction(rollClip) : null
    };

    const startKey = key === 'dancer' && actions.dance ? 'dance' : 'idle';
    if (actions[startKey]) actions[startKey].play();

    if (targetGroup.userData.procRoot) {
      targetGroup.userData.procRoot.visible = false;
    }
    if (targetGroup.userData.glbRoot) {
      targetGroup.remove(targetGroup.userData.glbRoot);
    }
    targetGroup.add(cloned);
    targetGroup.userData.glbRoot = cloned;
    targetGroup.userData.mixer = mixer;
    targetGroup.userData.actions = actions;
    targetGroup.userData.activeAction = startKey;
    mixers.push(mixer);
    return true;
  }

  function updateCharacterAnim(group, speed, dt, customState = null) {
    const ud = group.userData;
    if (!ud || !ud.mixer || !ud.actions) return false;
    ud.mixer.update(dt);
    let next = customState;
    if (!next) next = speed > 10 ? 'run' : (speed > 0.5 ? 'walk' : 'idle');
    if (!ud.actions[next]) next = speed > 0.5 ? 'walk' : 'idle';
    if (next !== ud.activeAction && ud.actions[next]) {
      const prevAct = ud.actions[ud.activeAction];
      const nextAct = ud.actions[next];
      if (prevAct) prevAct.fadeOut(0.18);
      nextAct.reset().fadeIn(0.18).play();
      ud.activeAction = next;
    }
    return true;
  }

  function attachVehicleModel(v, colorHex = null) {
    const key = v.glbKey || v.type;
    const proto = vehicleProtos[key] || vehicleProtos[v.type];
    if (!proto) return false;
    const ud = v.mesh.userData;
    if (ud.carGlbRoot) return true;

    const cloned = proto.scene.clone(true);
    // Apply custom paint color cleanly to body materials
    if (colorHex !== null && colorHex !== undefined) {
      const paint = new THREE.Color(colorHex);
      cloned.traverse(o => {
        if (!o.isMesh || !o.material) return;
        const mName = (o.material.name || '').toLowerCase();
        const oName = (o.name || '').toLowerCase();
        if (mName === 'body' || mName.includes('paint') || oName === 'body' || (proto.isFerrari && mName === 'main')) {
          o.material = o.material.clone();
          o.material.color.copy(paint);
        }
      });
    }

    // Collect GLB wheel nodes for rolling animation
    const glbWheels = [];
    const glbFrontWheels = [];
    cloned.traverse(o => {
      const nm = (o.name || '').toLowerCase();
      if (nm.startsWith('wheel_') || nm === 'wheel-front' || nm === 'wheel-back') {
        glbWheels.push(o);
        if (nm.includes('front') || nm.endsWith('_fl') || nm.endsWith('_fr')) {
          glbFrontWheels.push(o);
        }
      }
    });

    const parentGroup = ud.bikeLeanGroup || ud.chassisGroup || v.mesh;
    // Hide procedural outer car/boat shell while keeping seated driver, police sirens & underglow
    if (ud.procCarShell) {
      ud.procCarShell.visible = false;
    } else if (ud.chassisGroup && !v.spec.isBike) {
      ud.chassisGroup.children.forEach(c => {
        if (c !== ud.seatedDriver && c !== ud.lightRed && c !== ud.lightBlue && c !== ud.steeringWheel) {
          c.visible = false;
        }
      });
      if (proto.isFerrari) {
        if (ud.steeringWheel) ud.steeringWheel.visible = false;
        if (ud.seatedDriver) {
          ud.seatedDriver.scale.setScalar(0.72);
          ud.seatedDriver.position.set(0.38, 0.42, -0.15);
        }
      }
    }
    if (ud.wheels && !v.spec.isBike && glbWheels.length >= 2) {
      ud.wheels.forEach(w => { w.visible = false; });
      ud.glbWheels = glbWheels;
      ud.glbFrontWheels = glbFrontWheels;
    } else if (!v.spec.isBike && ud.wheels && glbWheels.length === 0) {
      // Keep procedural wheels hidden only if the GLB already rendered its own wheels inside mesh tree
      let hasWheelMeshes = false;
      cloned.traverse(o => { if ((o.name || '').toLowerCase().includes('wheel') || (o.name || '').toLowerCase().includes('tire')) hasWheelMeshes = true; });
      if (hasWheelMeshes) ud.wheels.forEach(w => { w.visible = false; });
    } else if (v.spec.isBike && ud.bikeBodyGroup) {
      ud.bikeBodyGroup.visible = false;
      if (glbWheels.length >= 2) {
        ud.wheels.forEach(w => { w.visible = false; });
        ud.glbWheels = glbWheels;
      }
    }

    parentGroup.add(cloned);
    ud.carGlbRoot = cloned;
    return true;
  }

  function cloneWorldProp(key, targetW, targetH, targetD, rotY = 0) {
    const proto = worldProtos[key];
    if (!proto) return null;
    const cloned = proto.scene.clone(true);
    const sz = proto.size;
    if (targetW && targetH && targetD) {
      cloned.scale.set(
        targetW / Math.max(0.05, sz.x),
        targetH / Math.max(0.05, sz.y),
        targetD / Math.max(0.05, sz.z)
      );
    } else if (targetH) {
      const s = targetH / Math.max(0.05, sz.y);
      cloned.scale.setScalar(s);
    }
    cloned.rotation.y = rotY;
    cloned.matrixAutoUpdate = false;
    cloned.updateMatrix();
    return cloned;
  }

  return {
    preloadAll,
    cloneWeapon,
    attachCharacterModel,
    updateCharacterAnim,
    attachVehicleModel,
    cloneWorldProp,
    hasChar: key => !!charProtos[key],
    hasVehicle: key => !!vehicleProtos[key],
    hasWorld: key => !!worldProtos[key],
    hasWeapon: id => !!weaponProtos[id],
    getLoadedCount: () => loadedCount
  };
})();
