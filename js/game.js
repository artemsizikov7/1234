window.GTA6 = window.GTA6 || {};

(function () {
  const SAVE_KEY = 'gta6_leonida_3d_save_v1';

  const game = {
    started: false,
    paused: false,
    selectedChar: 'lucia',
    cash: 2500,
    wantedLevel: 0,
    wantedCooldown: 0,
    hour: 17.6, // Start during iconic Vice City Sunset!
    isRaining: false,
    weatherTimer: 90,
    waypoint: null,
    activeShop: null,
    phoneTab: 'missions',
    shake: 0,

    player: {
      x: 150,
      y: 0,
      z: -165,
      vy: 0,
      rotY: -Math.PI * 0.22,
      hp: 100,
      maxHp: 100,
      armor: 50,
      maxArmor: 100,
      stamina: 100,
      weaponIdx: 2,
      fireTimer: 0,
      reloadTimer: 0,
      reloadDuration: 1.0,
      recoil: 0,
      rollTimer: 0,
      enterAnim: null,
      vehicle: null,
      mesh: null
    },

    firstPerson: false,
    fpsRig: null,
    camYaw: Math.PI * 0.78,
    camPitch: 0.18,
    camPos: new THREE.Vector3(),
    camTargetVec: new THREE.Vector3(),
    camShockY: 0,
    godMode: false,
    infAmmo: false,
    pointerLockBlocked: false,
    lastMouseX: null,
    lastMouseY: null,
    mouseEdgeX: 0,
    freeCamTimer: 0,
    evadingPolice: false,
    mobileEnabled: ('ontouchstart' in window && window.innerWidth <= 1024) || window.innerWidth <= 820,
    joyMove: { x: 0, y: 0 },
    joyCam: { x: 0, y: 0 },
    touchFire: false,
    touchGas: false,
    touchBrake: false,
    touchNitro: false,

    keys: {},
    mouseDown: false,
    rightDrag: false,

    vehicles: [],
    peds: [],
    bots: [],
    enemies: [],
    pickups: [],
    rockets: [],
    helicopter: null,

    scene: null,
    camera: null,
    timeSec: 0,
    hudTimer: 0,
    trafficTimer: 0,
    allyBotActive: false,
    bannerTimer: 0,
    radioToastTimer: 0,
    wastedTimer: 0,
    hitMarkerTimer: 0,
    camRayVec: new THREE.Vector3(),
    aimVec: new THREE.Vector3()
  };

  function getCharConfig(id) {
    if (id === 'jason') {
      return { name: 'Джейсон', noGlb: true, archetype: 'jason', shirt: 0x168aad, jacket: 0x168aad, pants: 0x2b3648, hair: 0x3b2a1e, cap: true, sunglasses: true, ponytail: false, maxArmor: 125, speedMult: 1.0, dmgMult: 1.0 };
    }
    return { name: 'Люсия', noGlb: true, archetype: 'lucia', shirt: 0xff2a85, jacket: 0xff2a85, pants: 0x1c2541, hair: 0x1c1412, cap: false, sunglasses: false, ponytail: true, maxArmor: 100, speedMult: 1.06, dmgMult: 1.18 };
  }

  function rebuildPlayerMesh() {
    if (game.player.mesh) game.scene.remove(game.player.mesh);
    const cfg = getCharConfig(game.selectedChar);
    game.player.maxArmor = cfg.maxArmor;
    game.player.armor = Math.min(game.player.armor, cfg.maxArmor);
    game.player.mesh = GTA6.Entities.createHumanoidMesh(cfg);
    game.player.mesh.position.set(game.player.x, game.player.y, game.player.z);
    game.scene.add(game.player.mesh);
  }

  function initThreeWorld() {
    const res = GTA6.Renderer.init();
    game.scene = res.scene;
    game.camera = res.camera;
    game.scene.add(game.camera); // Needed so FPS arms rig attached to camera renders!
    game.fpsRig = GTA6.Entities.createFPSRig();
    game.fpsRig.visible = false;
    game.camera.add(game.fpsRig);

    GTA6.World.buildWorld(game.scene);
    GTA6.Missions.initBeacon(game.scene);
    if (GTA6.Models) {
      GTA6.Models.preloadAll((kind, id) => {
        if (kind === 'char') {
          if (game.player.mesh && game.player.mesh.userData.glbKey === id) {
            GTA6.Models.attachCharacterModel(game.player.mesh, id, getCharConfig(game.selectedChar).shirt, { castShadow: true });
          }
          const upgradeList = list => list.forEach(item => {
            if (item && item.mesh && item.mesh.userData.glbKey === id && !item.mesh.userData.glbRoot) {
              GTA6.Models.attachCharacterModel(item.mesh, id, item.mesh.userData.tintColor, { castShadow: false });
            }
          });
          upgradeList(game.peds);
          upgradeList(game.bots);
          upgradeList(game.enemies);
        } else if (kind === 'vehicle') {
          game.vehicles.forEach(v => {
            if ((v.glbKey || v.type) === id && !v.mesh.userData.carGlbRoot) {
              GTA6.Models.attachVehicleModel(v, v.customColor);
            }
          });
          if (id === 'helicopter' && game.helicopter && game.helicopter.mesh && !game.helicopter.mesh.userData.carGlbRoot) {
            const hWrap = { type: 'helicopter', glbKey: 'helicopter', spec: { isBike: false }, mesh: game.helicopter.mesh };
            GTA6.Models.attachVehicleModel(hWrap);
          }
        } else if (kind === 'world' && GTA6.World.upgradeWorldKey) {
          GTA6.World.upgradeWorldKey(id);
        } else if (kind === 'weapon' && game.fpsRig && game.fpsRig.userData.weaponId === id) {
          game.fpsRig.userData.weaponId = null; // Force refresh to GLB weapon
        }
      });
    }
    rebuildPlayerMesh();
    populateInitialWorld();
    setupInput();
    setupTouchControls();
    checkContinueButton();
    requestAnimationFrame(loop);
  }

  function populateInitialWorld() {
    // Clear existing dynamic entities if restarting
    game.vehicles.forEach(v => game.scene.remove(v.mesh));
    game.peds.forEach(p => game.scene.remove(p.mesh));
    game.bots.forEach(b => game.scene.remove(b.mesh));
    game.enemies.forEach(e => game.scene.remove(e.mesh));
    game.pickups.forEach(pk => game.scene.remove(pk.mesh));
    if (game.helicopter) { game.scene.remove(game.helicopter.mesh); game.helicopter = null; }
    game.vehicles = [];
    game.peds = [];
    game.bots = [];
    game.enemies = [];
    game.pickups = [];
    game.rockets = [];

    GTA6.Physics.populateProps(game.scene);

    // Hero parked vehicles (Compact City, Club «Каблук», Marina, Starfish Island, Airport)
    game.vehicles.push(GTA6.Entities.createVehicle(game.scene, 'bike', 158, -162, Math.PI));
    game.vehicles.push(GTA6.Entities.createVehicle(game.scene, 'cheetah', 146, -148, Math.PI));
    game.vehicles.push(GTA6.Entities.createVehicle(game.scene, 'bike', 155, -24, Math.PI));
    game.vehicles.push(GTA6.Entities.createVehicle(game.scene, 'muscle', -6, -110, 0));
    game.vehicles.push(GTA6.Entities.createVehicle(game.scene, 'lowrider', -146, -20, 0));
    game.vehicles.push(GTA6.Entities.createVehicle(game.scene, 'police', 55, -268, Math.PI / 2));
    game.vehicles.push(GTA6.Entities.createVehicle(game.scene, 'police', 75, -268, Math.PI / 2));
    game.vehicles.push(GTA6.Entities.createVehicle(game.scene, 'cheetah', 485, -100, 0));
    game.vehicles.push(GTA6.Entities.createVehicle(game.scene, 'muscle', -495, 290, Math.PI));
    game.vehicles.push(GTA6.Entities.createVehicle(game.scene, 'bike', -505, 290, Math.PI));
    // Speedboats at Marina Pier + cruising bay!
    game.vehicles.push(GTA6.Entities.createVehicle(game.scene, 'boat', 325, 24, Math.PI / 2));
    game.vehicles.push(GTA6.Entities.createVehicle(game.scene, 'boat', 355, 56, 0));

    // AI Traffic Cars along right-hand road lanes (PDD compliant!)
    const carTypes = ['muscle', 'lowrider', 'cheetah', 'bike', 'police'];
    const colors = [0xff4d6d, 0x00bbf9, 0xfee440, 0x9b5de5, 0x00f5d4, 0xf15bb5, 0xffffff, 0xff7b00];
    for (let i = 0; i < 16; i++) {
      const vertical = i % 2 === 0;
      const rx = GTA6.World.ROAD_XS[i % GTA6.World.ROAD_XS.length];
      const rz = GTA6.World.ROAD_ZS[i % GTA6.World.ROAD_ZS.length];
      const dirSign = (i % 4 < 2) ? 1 : -1;
      const laneOff = dirSign * 5.2;
      const x = vertical ? rx + laneOff : (-320 + (i * 83) % 420);
      const z = vertical ? (-300 + (i * 77) % 520) : rz - laneOff;
      const rot = vertical ? (dirSign > 0 ? 0 : Math.PI) : (dirSign > 0 ? Math.PI / 2 : -Math.PI / 2);
      const type = carTypes[i % carTypes.length];
      const glbKey = type === 'lowrider' && i % 2 === 1 ? 'taxi' : (type === 'muscle' && i % 2 === 1 ? 'race' : type);
      const v = GTA6.Entities.createVehicle(game.scene, type, x, z, rot, type === 'police' ? undefined : colors[i % colors.length], glbKey);
      v.driver = 'traffic';
      v.aiTargetYaw = rot;
      v.aiTurnCooldown = 2.0;
      v.speed = 13 + Math.random() * 5;
      GTA6.Entities.setVehicleDriverColor(v, colors[(i + 2) % colors.length]);
      game.vehicles.push(v);
    }

    // Diverse Character Models across Sidewalks, Beach & Strip Club «Каблук»!
    const pedColors = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0x6a4c93, 0xf72585, 0x4cc9f0];
    const skins = [0xe4b592, 0xd49b72, 0xf2c9a5, 0x8d5b3e];
    const hairs = [0x1e1512, 0x5c3a21, 0xe8b848, 0x0b0b0f, 0x9b2c3a];
    const archetypes = ['tourist', 'beach_girl', 'gang', 'bouncer'];
    for (let i = 0; i < 36; i++) {
      const rx = GTA6.World.ROAD_XS[i % GTA6.World.ROAD_XS.length];
      const x = (i > 27) ? (230 + Math.random() * 45) : (rx + (i % 2 === 0 ? 15 : -15));
      const z = -320 + (i * 21) % 600;
      const arch = archetypes[i % archetypes.length];
      const mesh = GTA6.Entities.createHumanoidMesh({
        archetype: arch,
        shirt: pedColors[i % pedColors.length],
        pants: (i % 2 === 0) ? 0x1e293b : 0x3f2e26,
        skin: skins[i % skins.length],
        hair: hairs[i % hairs.length],
        sunglasses: i % 3 === 0,
        noGlb: i >= 18, noShadow: true
      });
      mesh.position.set(x, 0, z);
      game.scene.add(mesh);
      game.peds.push({
        mesh, x, y: 0, z,
        rotY: Math.random() * Math.PI * 2,
        speed: 2.5 + Math.random() * 1.3,
        hp: 45, panicTimer: 0, turnTimer: 1 + Math.random() * 4, alive: true,
        ragdoll: null
      });
    }

    // Animated Strip Club «Каблук» Dancers & VIP Door Bouncers!
    [[187.5, -33, 0xff2a85, 0xe8b848], [187.5, -27, 0x00f0ff, 0x1e1512], [185.0, -30, 0xffd147, 0x9b2c3a]].forEach(([dx, dz, col, hairCol], idx) => {
      const dMesh = GTA6.Entities.createHumanoidMesh({
        archetype: 'dancer', shirt: col, hair: hairCol, skin: skins[idx % skins.length], noShadow: true
      });
      dMesh.position.set(dx, 0.7, dz);
      game.scene.add(dMesh);
      game.peds.push({
        mesh: dMesh, x: dx, y: 0.7, z: dz, rotY: -Math.PI / 2,
        speed: 0, hp: 80, panicTimer: 0, turnTimer: 99, alive: true,
        ragdoll: null, isDancer: true, phase: idx * 2.1
      });
    });

    [[163.5, -24.5], [163.5, -35.5]].forEach(([bx, bz]) => {
      const bMesh = GTA6.Entities.createHumanoidMesh({
        archetype: 'bouncer', noShadow: true
      });
      bMesh.position.set(bx, 0, bz);
      game.scene.add(bMesh);
      game.peds.push({
        mesh: bMesh, x: bx, y: 0, z: bz, rotY: -Math.PI / 2,
        speed: 0, hp: 160, panicTimer: 0, turnTimer: 99, alive: true,
        ragdoll: null, isGuard: true
      });
    });

    // Smart AI Street Bots (Rival Gang Bots + Beat Cops — interactive & dynamic!)
    const botRoster = [
      { nick: 'Scarface_AI', role: 'gang', x: -180, z: -60, color: 0xff595e, weapon: 'smg' },
      { nick: 'NeonViper', role: 'gang', x: -85, z: 65, color: 0xff7b00, weapon: 'pistol' },
      { nick: 'CartelBoss', role: 'gang', x: 58, z: 225, color: 0xe63946, weapon: 'rifle' },
      { nick: 'MiamiGhost', role: 'gang', x: -240, z: 140, color: 0x9b5de5, weapon: 'shotgun' },
      { nick: 'Officer_VCPD', role: 'cop', x: 45, z: -270, color: 0x1e3a8a, weapon: 'pistol' },
      { nick: 'TurboMax_AI', role: 'gang', x: 110, z: -130, color: 0x00bbf9, weapon: 'pistol' }
    ];
    botRoster.forEach(spec => spawnBot(spec));
    if (game.allyBotActive) spawnAllyBot();
  }

  // --- Controls & Pointer Lock ---
  function setupInput() {
    const canvas = document.getElementById('gameCanvas');

    window.addEventListener('keydown', e => {
      const code = e.code;

      const chatInput = document.getElementById('chatInput');
      if (chatInput && document.activeElement === chatInput) {
        if (code === 'Enter') {
          const txt = chatInput.value.trim();
          if (txt && GTA6.Net) GTA6.Net.sendChat(txt);
          chatInput.value = '';
          chatInput.classList.add('hidden');
          chatInput.blur();
        } else if (code === 'Escape') {
          chatInput.value = '';
          chatInput.classList.add('hidden');
          chatInput.blur();
        }
        return;
      }

      game.keys[code] = true;

      if (!game.started) return;

      if ((code === 'KeyT' || code === 'Enter') && GTA6.Net && GTA6.Net.isOnline() && !isModalOpen() && !game.paused) {
        e.preventDefault();
        game.keys = {};
        chatInput.classList.remove('hidden');
        chatInput.focus();
        return;
      }

      if (code === 'F1' || code === 'Backquote') {
        e.preventDefault();
        toggleAdmin();
        return;
      } else if (code === 'Tab') {
        e.preventDefault();
        togglePhone();
      } else if (code === 'KeyM') {
        toggleMap();
      } else if (code === 'KeyQ') {
        toggleWeaponWheel();
      } else if (code === 'Escape' || code === 'KeyP') {
        if (!closeAllModals()) togglePause();
      } else if (!isModalOpen() && !game.paused) {
        if (code === 'KeyF' || code === 'KeyE') handleInteractOrVehicle();
        else if (code === 'KeyV') toggleFirstPerson();
        else if (code === 'KeyR') {
          if (game.player.vehicle) handleCycleRadio();
          else startReload();
        }
        else if (code === 'KeyH') handleHorn();
        else if (code === 'Space' && !game.player.vehicle && game.player.rollTimer <= 0 && game.player.stamina >= 25) {
          game.player.rollTimer = 0.35;
          game.player.stamina -= 25;
        } else if (code >= 'Digit1' && code <= 'Digit9') {
          selectWeapon(parseInt(code.replace('Digit', ''), 10) - 1);
        } else if (code === 'Digit0') {
          selectWeapon(9);
        }
      }
    });

    window.addEventListener('keyup', e => {
      game.keys[e.code] = false;
    });

    const clearInputs = () => {
      game.keys = {};
      game.mouseDown = false;
      game.rightDrag = false;
      game.touchFire = false;
      game.touchGas = false;
      game.touchBrake = false;
      game.touchNitro = false;
      game.joyMove.x = 0; game.joyMove.y = 0;
      game.joyCam.x = 0; game.joyCam.y = 0;
      game.mouseEdgeX = 0;
      game.lastMouseX = null;
      game.lastMouseY = null;
    };
    window.addEventListener('blur', clearInputs);
    window.addEventListener('mouseleave', clearInputs);
    canvas.addEventListener('mouseleave', () => {
      game.mouseEdgeX = 0;
      game.lastMouseX = null;
      game.lastMouseY = null;
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearInputs(); });

    canvas.addEventListener('mousedown', e => {
      if (!game.started || game.paused || isModalOpen()) return;
      GTA6.Audio.init();
      if (document.pointerLockElement !== canvas && canvas.requestPointerLock && !game.pointerLockBlocked) {
        try {
          const maybePromise = canvas.requestPointerLock();
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => { game.pointerLockBlocked = true; });
          }
        } catch (_) {
          game.pointerLockBlocked = true;
        }
      }
      if (e.button === 0) game.mouseDown = true;
      if (e.button === 2) game.rightDrag = true;
    });

    window.addEventListener('mouseup', e => {
      if (e.button === 0) game.mouseDown = false;
      if (e.button === 2) game.rightDrag = false;
    });

    canvas.addEventListener('contextmenu', e => e.preventDefault());

    window.addEventListener('mousemove', e => {
      if (!game.started || game.paused || isModalOpen()) return;
      const locked = document.pointerLockElement === canvas;
      let dx = 0, dy = 0;
      if (locked) {
        dx = e.movementX || 0;
        dy = e.movementY || 0;
        game.mouseEdgeX = 0;
      } else {
        if (game.lastMouseX !== null) {
          dx = e.clientX - game.lastMouseX;
          dy = e.clientY - game.lastMouseY;
        }
        game.lastMouseX = e.clientX;
        game.lastMouseY = e.clientY;
        // Screen-edge continuous rotation when cursor hits left/right edge without pointer lock
        const edge = 48;
        if (e.clientX < edge) game.mouseEdgeX = -1;
        else if (e.clientX > window.innerWidth - edge) game.mouseEdgeX = 1;
        else game.mouseEdgeX = 0;
      }
      if (dx !== 0 || dy !== 0) {
        const sens = locked ? 0.0026 : 0.0036;
        game.camYaw -= dx * sens;
        game.camPitch = Math.max(-0.22, Math.min(0.85, game.camPitch + dy * sens));
        game.freeCamTimer = 2.6;
      }
    });

    window.addEventListener('wheel', e => {
      if (!game.started || isModalOpen() || game.player.vehicle) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      let idx = game.player.weaponIdx;
      for (let step = 0; step < GTA6.Entities.WEAPONS.length; step++) {
        idx = (idx + dir + GTA6.Entities.WEAPONS.length) % GTA6.Entities.WEAPONS.length;
        if (GTA6.Entities.WEAPONS[idx].unlocked) {
          selectWeapon(idx);
          break;
        }
      }
    });

    // Full map waypoint click
    const fullMapCanvas = document.getElementById('fullMapCanvas');
    fullMapCanvas.addEventListener('mousedown', e => {
      const rect = fullMapCanvas.getBoundingClientRect();
      const sx = (e.clientX - rect.left) * (fullMapCanvas.width / rect.width);
      const sy = (e.clientY - rect.top) * (fullMapCanvas.height / rect.height);
      if (e.button === 2) {
        game.waypoint = null;
      } else {
        const scale = 0.52;
        const wx = 0 + (sx - fullMapCanvas.width / 2) / scale;
        const wz = -20 + (sy - fullMapCanvas.height / 2) / scale;
        game.waypoint = { x: wx, z: wz };
      }
      GTA6.Renderer.renderFullMap(game);
    });
    fullMapCanvas.addEventListener('contextmenu', e => e.preventDefault());
  }

  function setupTouchControls() {
    function bindJoystick(zoneId, knobId, targetObj, maxR = 42) {
      const zone = document.getElementById(zoneId);
      const knob = document.getElementById(knobId);
      if (!zone || !knob) return;
      let activePid = null;

      const updateStick = (clientX, clientY) => {
        const rect = zone.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let dx = clientX - cx;
        let dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        targetObj.x = dx / maxR;
        targetObj.y = dy / maxR;
      };

      const resetStick = () => {
        activePid = null;
        knob.style.transform = 'translate(0px, 0px)';
        targetObj.x = 0;
        targetObj.y = 0;
      };

      zone.addEventListener('pointerdown', e => {
        e.preventDefault();
        GTA6.Audio.init();
        activePid = e.pointerId;
        if (zone.setPointerCapture) try { zone.setPointerCapture(e.pointerId); } catch (_) {}
        updateStick(e.clientX, e.clientY);
      });
      zone.addEventListener('pointermove', e => {
        if (e.pointerId !== activePid) return;
        updateStick(e.clientX, e.clientY);
      });
      zone.addEventListener('pointerup', e => { if (e.pointerId === activePid) resetStick(); });
      zone.addEventListener('pointercancel', e => { if (e.pointerId === activePid) resetStick(); });
    }

    bindJoystick('joyMove', 'joyMoveKnob', game.joyMove, 44);
    bindJoystick('joyCam', 'joyCamKnob', game.joyCam, 34);

    const bindHoldBtn = (id, onDown, onUp) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener('pointerdown', e => {
        e.preventDefault();
        GTA6.Audio.init();
        btn.classList.add('pressed');
        onDown();
      });
      const release = () => { btn.classList.remove('pressed'); if (onUp) onUp(); };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
    };

    bindHoldBtn('tBtnFire', () => { game.touchFire = true; }, () => { game.touchFire = false; });
    bindHoldBtn('tBtnGas', () => { game.touchGas = true; }, () => { game.touchGas = false; });
    bindHoldBtn('tBtnBrake', () => { game.touchBrake = true; }, () => { game.touchBrake = false; });
    bindHoldBtn('tBtnNitro', () => { game.touchNitro = true; }, () => { game.touchNitro = false; });

    const bindTap = (id, fn) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener('pointerdown', e => { e.preventDefault(); GTA6.Audio.init(); fn(); });
    };
    bindTap('tBtnEnterExit', () => handleInteractOrVehicle());
    bindTap('tBtnReload', () => startReload());
    bindTap('tBtnFpv', () => toggleFirstPerson());
    bindTap('tBtnAction', () => {
      if (game.player.vehicle) {
        handleCycleRadio();
      } else if (game.player.rollTimer <= 0 && game.player.stamina >= 25) {
        game.player.rollTimer = 0.35;
        game.player.stamina -= 25;
      }
    });
    bindTap('tBtnWeapon', () => {
      const len = GTA6.Entities.WEAPONS.length;
      for (let i = 1; i <= len; i++) {
        const nextIdx = (game.player.weaponIdx + i) % len;
        if (GTA6.Entities.WEAPONS[nextIdx].unlocked) {
          selectWeapon(nextIdx);
          break;
        }
      }
    });

    // Direct touch-drag on canvas rotates 3D camera too!
    const canvas = document.getElementById('gameCanvas');
    let touchCamId = null, lastTX = 0, lastTY = 0;
    canvas.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' && !isModalOpen() && !game.paused) {
        touchCamId = e.pointerId;
        lastTX = e.clientX;
        lastTY = e.clientY;
      }
    });
    canvas.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' && e.pointerId === touchCamId && !isModalOpen() && !game.paused) {
        const dx = e.clientX - lastTX;
        const dy = e.clientY - lastTY;
        lastTX = e.clientX; lastTY = e.clientY;
        game.camYaw -= dx * 0.0055;
        game.camPitch = Math.max(-0.22, Math.min(0.85, game.camPitch + dy * 0.0045));
        game.freeCamTimer = 2.6;
      }
    });
    canvas.addEventListener('pointerup', e => { if (e.pointerId === touchCamId) touchCamId = null; });
    canvas.addEventListener('pointercancel', e => { if (e.pointerId === touchCamId) touchCamId = null; });
  }

  function releasePointerLock() {
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
  }

  // --- Gameplay Actions ---
  function spawnBot(spec) {
    const mesh = GTA6.Entities.createHumanoidMesh({
      archetype: spec.role === 'cop' ? 'cop' : 'gang',
      shirt: spec.color,
      pants: spec.role === 'cop' ? 0x112040 : 0x181c28,
      defaultWeapon: spec.weapon || 'pistol'
    });
    mesh.position.set(spec.x, 0, spec.z);
    game.scene.add(mesh);
    game.bots.push({
      nick: spec.nick,
      role: spec.role, // 'gang' | 'cop' | 'ally'
      weapon: spec.weapon || 'pistol',
      x: spec.x, y: 0, z: spec.z,
      homeX: spec.x, homeZ: spec.z,
      rotY: Math.random() * Math.PI * 2,
      hp: spec.role === 'ally' ? 220 : 90,
      maxHp: spec.role === 'ally' ? 220 : 90,
      provoked: false,
      shootTimer: 1.0,
      turnTimer: 2 + Math.random() * 3,
      respawnTimer: 0,
      ragdoll: null,
      alive: true,
      mesh
    });
  }

  function spawnAllyBot() {
    if (game.bots.some(b => b.role === 'ally')) return;
    const isJason = game.selectedChar === 'lucia';
    spawnBot({
      nick: isJason ? 'Джейсон (Напарник)' : 'Люсия (Напарник)',
      role: 'ally',
      x: game.player.x - 3,
      z: game.player.z - 3,
      color: isJason ? 0x168aad : 0xff2a85,
      weapon: 'rifle'
    });
  }

  function damageBot(bot, dmg, hitVec = null) {
    if (!bot || !bot.alive) return;
    bot.hp -= dmg;
    if (bot.role !== 'ally') bot.provoked = true;
    if (hitVec) launchRagdoll(bot, hitVec.vx, hitVec.vy, hitVec.vz);
    if (bot.hp <= 0) {
      bot.alive = false;
      bot.respawnTimer = 10;
      if (!bot.ragdoll) launchRagdoll(bot, (Math.random() - 0.5) * 4, 3.8, (Math.random() - 0.5) * 4);
      if (bot.role !== 'ally') {
        addCash(250);
        spawnPickup('cash', bot.x, bot.z, 150);
      }
      if (bot.role === 'cop') setWantedLevel(Math.max(game.wantedLevel, 2));
    }
  }

  function selectWeapon(idx) {
    const w = GTA6.Entities.WEAPONS[idx];
    if (!w || !w.unlocked) return;
    game.player.weaponIdx = idx;
    game.player.reloadTimer = 0;
    updateHUD();
  }

  function toggleFirstPerson() {
    game.firstPerson = !game.firstPerson;
    showBanner(game.firstPerson ? 'ВИД ОТ ПЕРВОГО ЛИЦА' : 'ВИД ОТ ТРЕТЬЕГО ЛИЦА', 'Нажмите V для переключения');
    if (game.firstPerson && game.player.vehicle) {
      game.camYaw = game.player.vehicle.rotY + Math.PI;
      game.camPitch = 0.04;
    }
  }

  function startReload() {
    const p = game.player;
    if (p.reloadTimer > 0) return;
    const w = GTA6.Entities.WEAPONS[p.weaponIdx];
    if (!w || w.magSize === Infinity) return;
    if (w.magAmmo >= w.magSize || w.ammo <= 0) return;
    p.reloadTimer = w.reloadTime;
    p.reloadDuration = w.reloadTime;
    GTA6.Audio.playReload(w.id);
  }

  function finishReload() {
    const w = GTA6.Entities.WEAPONS[game.player.weaponIdx];
    if (!w || w.magSize === Infinity) return;
    const needed = w.magSize - w.magAmmo;
    const take = Math.min(needed, w.ammo);
    w.magAmmo += take;
    w.ammo -= take;
  }

  function handleCycleRadio() {
    if (!game.player.vehicle) return;
    const st = GTA6.Audio.cycleRadio();
    document.getElementById('radioStationName').textContent = st.name;
    document.getElementById('radioTrackName').textContent = st.track;
    document.getElementById('radioToast').classList.remove('hidden');
    game.radioToastTimer = 3.2;
  }

  function handleHorn() {
    const v = game.player.vehicle;
    if (!v) return;
    if (v.spec.isPolice) {
      v.sirenOn = !v.sirenOn;
    } else {
      GTA6.Audio.playHorn();
    }
  }

  function getNearestPOI() {
    const p = game.player;
    if (GTA6.World.isInsideClub(p.x, p.z)) {
      return { key: 'stripClub', label: '[E] Клуб «Каблук» — Сцена / Бар / VIP-танец' };
    }
    const pois = GTA6.World.POIS;
    const check = [
      { key: 'stripClub', radius: 9, label: '[E] Войти / Меню Клуба «Каблук» 👠' },
      { key: 'ammuNation', radius: 9, label: '[E] Войти в Ammu-Nation' },
      { key: 'payNSpray', radius: 11, label: "[E] Починка и сброс розыска Pay'n'Spray ($200)" },
      { key: 'safeHouse', radius: 9, label: '[E] Убежище Ocean View (Лечение / Смена героя / Сейв)' },
      { key: 'streetRace', radius: 11, label: '[E] Начать Уличную Гонку' }
    ];
    for (const c of check) {
      const poi = pois[c.key];
      if (Math.hypot(p.x - poi.x, p.z - poi.z) <= c.radius) {
        return { key: c.key, label: c.label };
      }
    }
    return null;
  }

  function handleInteractOrVehicle() {
    const p = game.player;
    if (p.enterAnim) return;

    if (p.vehicle) {
      // Animated exit: open door, step out, close door!
      const v = p.vehicle;
      v.driver = null;
      v.targetDoorAngle = 1.15;
      GTA6.Audio.playDoor(true);
      p.vehicle = null;
      const sideX = Math.cos(v.rotY) * (v.spec.w / 2 + 1.35);
      const sideZ = -Math.sin(v.rotY) * (v.spec.w / 2 + 1.35);
      p.x = v.x + sideX;
      p.z = v.z + sideZ;
      p.y = GTA6.World.getGroundHeight(p.x, p.z);
      p.mesh.visible = !game.firstPerson;
      p.enterAnim = { vehicle: v, mode: 'exit', t: 0, duration: 0.35 };
      GTA6.Audio.stopRadio();
      return;
    }

    // Check vehicle steal/enter first if very close, OR POI
    let nearestV = null;
    let bestDist = 6.2;
    for (const v of game.vehicles) {
      if (v.dead) continue;
      const d = Math.hypot(v.x - p.x, v.z - p.z);
      if (d < bestDist) {
        bestDist = d;
        nearestV = v;
      }
    }

    const poi = getNearestPOI();
    if (poi && (!nearestV || bestDist > 4.2)) {
      triggerPOI(poi.key);
      return;
    }

    if (nearestV) {
      if (nearestV.driver === 'traffic' || nearestV.driver === 'police') {
        if (nearestV.spec.isPolice) setWantedLevel(Math.max(game.wantedLevel, 2));
        else if (Math.random() < 0.35) setWantedLevel(Math.max(game.wantedLevel, 1));
      }
      nearestV.driver = null;
      nearestV.speed = 0;
      nearestV.targetDoorAngle = 1.15;
      GTA6.Audio.playDoor(true);
      p.enterAnim = { vehicle: nearestV, mode: 'enter', t: 0, duration: 0.36 };
      return;
    }

    if (poi) triggerPOI(poi.key);
  }

  function triggerPOI(key) {
    if (key === 'ammuNation') {
      openAmmuNation();
    } else if (key === 'payNSpray') {
      const v = game.player.vehicle;
      const cost = game.cash >= 200 ? 200 : 0;
      game.cash -= cost;
      setWantedLevel(0);
      if (v) {
        v.hp = v.maxHp;
        const colors = [0xff2a85, 0x00f0ff, 0xff7b00, 0x2ee58f, 0x9b5de5, 0xffffff];
        const newCol = colors[Math.floor(Math.random() * colors.length)];
        v.mesh.traverse(obj => {
          if (obj.isMesh && obj.material && obj.material.metalness > 0.4) {
            obj.material.color.setHex(newCol);
          }
        });
      }
      GTA6.Audio.playPickup();
      showBanner("PAY'N'SPRAY", 'Розыск сброшен • Машина как новая!');
    } else if (key === 'safeHouse') {
      openSafeHouse();
    } else if (key === 'stripClub') {
      openStripClub();
    } else if (key === 'streetRace') {
      GTA6.Missions.startStreetRace(gameAPI);
    }
  }

  // --- Combat & Enemies (Optimized Camera-Center Raycast) ---
  function computeAimPoint(maxDist) {
    const cam = game.camera;
    const ox = cam.position.x;
    const oy = cam.position.y;
    const oz = cam.position.z;
    cam.getWorldDirection(game.camRayVec);
    const dx = game.camRayVec.x;
    const dy = game.camRayVec.y;
    const dz = game.camRayVec.z;

    let bestT = GTA6.World.raycastBuildings(ox, oy, oz, dx, dy, dz, maxDist);

    const propHit = GTA6.Physics.raycastProps(ox, oy, oz, dx, dy, dz, bestT);
    if (propHit.dist < bestT) bestT = propHit.dist;

    for (const en of game.enemies) {
      if (!en.alive) continue;
      const t = rayHitSphere(ox, oy, oz, dx, dy, dz, en.x, en.y + 1.2, en.z, 1.2);
      if (t > 4 && t < bestT) bestT = t;
    }
    for (const ped of game.peds) {
      if (!ped.alive) continue;
      const t = rayHitSphere(ox, oy, oz, dx, dy, dz, ped.x, 1.2, ped.z, 1.0);
      if (t > 4 && t < bestT) bestT = t;
    }
    for (const v of game.vehicles) {
      if (v.dead || v === game.player.vehicle) continue;
      const t = rayHitSphere(ox, oy, oz, dx, dy, dz, v.x, v.y + 1.0, v.z, v.spec.l * 0.55);
      if (t > 4 && t < bestT) bestT = t;
    }

    return {
      x: ox + dx * bestT,
      y: oy + dy * bestT,
      z: oz + dz * bestT
    };
  }

  function fireWeapon() {
    const p = game.player;
    const w = GTA6.Entities.WEAPONS[p.weaponIdx];
    if (!w || p.fireTimer > 0 || p.reloadTimer > 0 || p.enterAnim) return;

    if (w.magSize !== Infinity) {
      if (w.magAmmo <= 0) {
        if (w.ammo > 0) {
          startReload();
        } else {
          selectWeapon(0);
        }
        return;
      }
    }

    // In vehicle: allow drive-by shooting with firearms
    if (p.vehicle && (w.id === 'fist' || w.id === 'knife')) return;

    p.fireTimer = w.fireRate;
    p.recoil = Math.min(1, p.recoil + (w.recoil || 0.08) * 3.5);
    if (w.magSize !== Infinity && !game.infAmmo) w.magAmmo--;
    GTA6.Audio.playGunshot(w.id);

    const aimPt = computeAimPoint(Math.max(40, w.range + 15));
    const originY = p.y + (p.vehicle ? 1.35 : 1.58);
    let toX = aimPt.x - p.x;
    let toY = aimPt.y - originY;
    let toZ = aimPt.z - p.z;
    const toLen = Math.hypot(toX, toY, toZ) || 1;
    const dirX = toX / toLen;
    const dirY = toY / toLen;
    const dirZ = toZ / toLen;

    if (!p.vehicle) p.rotY = Math.atan2(dirX, dirZ);

    if (w.id === 'fist' || w.id === 'knife') {
      checkMeleeHit(dirX, dirZ, w.damage, w.range);
      return;
    }

    const originX = p.x + dirX * (p.vehicle ? 1.4 : 0.75);
    const originZ = p.z + dirZ * (p.vehicle ? 1.4 : 0.75);
    GTA6.Renderer.flashMuzzle(originX, originY, originZ);

    // Alert nearby peds & smart police aggro (silent guns don't alert unless very close)
    const isSilent = !!w.silent;
    let witnessSaw = false;
    for (const ped of game.peds) {
      if (ped.alive && Math.hypot(ped.x - p.x, ped.z - p.z) < (isSilent ? 10 : 40)) {
        ped.panicTimer = 6;
        witnessSaw = true;
      }
    }
    if (!isSilent && witnessSaw && game.wantedLevel === 0) {
      const nearCop = game.enemies.some(e => e.isPolice && e.alive && Math.hypot(e.x - p.x, e.z - p.z) < 60);
      if (nearCop) setWantedLevel(1);
    }

    if (w.id === 'rpg') {
      const rMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.9, 6),
        new THREE.MeshBasicMaterial({ color: 0xff7b00 })
      );
      rMesh.rotation.x = Math.PI / 2;
      rMesh.position.set(originX, originY, originZ);
      game.scene.add(rMesh);
      game.rockets.push({
        mesh: rMesh,
        x: originX, y: originY, z: originZ,
        vx: dirX * w.speed, vy: dirY * w.speed, vz: dirZ * w.speed,
        life: 2.2
      });
      return;
    }

    const dmgBonus = getCharConfig(game.selectedChar).dmgMult;
    let landedHit = false;

    for (let pel = 0; pel < w.pellets; pel++) {
      const spX = (Math.random() - 0.5) * w.spread;
      const spY = (Math.random() - 0.5) * w.spread * 0.6;
      const spZ = (Math.random() - 0.5) * w.spread;
      const dx = dirX + spX;
      const dy = dirY + spY;
      const dz = dirZ + spZ;
      const len = Math.hypot(dx, dy, dz);
      const ndx = dx / len, ndy = dy / len, ndz = dz / len;

      let hitDist = GTA6.World.raycastBuildings(originX, originY, originZ, ndx, ndy, ndz, w.range);
      let hitTarget = null;
      let hitKind = null;

      // Dynamic Props
      const propHit = GTA6.Physics.raycastProps(originX, originY, originZ, ndx, ndy, ndz, hitDist);
      if (propHit.prop && propHit.dist < hitDist) {
        hitDist = propHit.dist; hitTarget = propHit.prop; hitKind = 'prop';
      }

      // Bots
      for (const b of game.bots) {
        if (!b.alive) continue;
        const t = rayHitSphere(originX, originY, originZ, ndx, ndy, ndz, b.x, b.y + 1.2, b.z, 1.2);
        if (t > 0 && t < hitDist) {
          hitDist = t; hitTarget = b; hitKind = 'bot';
        }
      }
      // Enemies
      for (const en of game.enemies) {
        if (!en.alive) continue;
        const t = rayHitSphere(originX, originY, originZ, ndx, ndy, ndz, en.x, en.y + 1.2, en.z, 1.25);
        if (t > 0 && t < hitDist) {
          hitDist = t; hitTarget = en; hitKind = 'enemy';
        }
      }
      // Pedestrians
      for (const ped of game.peds) {
        if (!ped.alive) continue;
        const t = rayHitSphere(originX, originY, originZ, ndx, ndy, ndz, ped.x, 1.2, ped.z, 1.05);
        if (t > 0 && t < hitDist) {
          hitDist = t; hitTarget = ped; hitKind = 'ped';
        }
      }
      // Vehicles
      for (const v of game.vehicles) {
        if (v.dead || v === p.vehicle) continue;
        const t = rayHitSphere(originX, originY, originZ, ndx, ndy, ndz, v.x, v.y + 1.0, v.z, v.spec.l * 0.55);
        if (t > 0 && t < hitDist) {
          hitDist = t; hitTarget = v; hitKind = 'vehicle';
        }
      }
      // Helicopter
      if (game.helicopter && game.helicopter.alive) {
        const h = game.helicopter;
        const t = rayHitSphere(originX, originY, originZ, ndx, ndy, ndz, h.x, h.y, h.z, 4.2);
        if (t > 0 && t < hitDist) {
          hitDist = t; hitTarget = h; hitKind = 'heli';
        }
      }

      // Remote Online Players PvP Hit Detection
      if (GTA6.Net && GTA6.Net.isOnline()) {
        const remotes = GTA6.Net.getRemotePlayers();
        for (const rp of remotes) {
          if (!rp.alive) continue;
          const rHit = rp.vehicleType ? 2.4 : 1.25;
          const t = rayHitSphere(originX, originY, originZ, ndx, ndy, ndz, rp.x, rp.y + 1.2, rp.z, rHit);
          if (t > 0 && t < hitDist) {
            hitDist = t; hitTarget = rp; hitKind = 'remote';
          }
        }
      }

      const endX = originX + ndx * hitDist;
      const endY = originY + ndy * hitDist;
      const endZ = originZ + ndz * hitDist;
      GTA6.Renderer.spawnTracer(originX, originY, originZ, endX, endY, endZ, 0xffe484);
      if (pel === 0 && GTA6.Net && GTA6.Net.isOnline()) {
        GTA6.Net.sendShoot(w.id, originX, originY, originZ, endX, endY, endZ);
      }

      if (hitTarget) {
        landedHit = true;
        const dmg = w.damage * dmgBonus;
        if (hitKind === 'remote') {
          GTA6.Net.sendHit(hitTarget.id, w.id, Math.round(dmg));
          GTA6.Renderer.spawnParticle(endX, endY, endZ, 0xff294c, (Math.random() - 0.5) * 4, 3, (Math.random() - 0.5) * 4);
        } else if (hitKind === 'bot') {
          damageBot(hitTarget, dmg);
          GTA6.Renderer.spawnParticle(endX, endY, endZ, 0xff294c, (Math.random() - 0.5) * 4, 3, (Math.random() - 0.5) * 4);
        } else if (hitKind === 'enemy') {
          damageEnemy(hitTarget, dmg);
          GTA6.Renderer.spawnParticle(endX, endY, endZ, 0xff294c, (Math.random() - 0.5) * 4, 3, (Math.random() - 0.5) * 4);
        } else if (hitKind === 'ped') {
          damagePed(hitTarget, dmg);
          GTA6.Renderer.spawnParticle(endX, endY, endZ, 0xff294c, (Math.random() - 0.5) * 4, 3, (Math.random() - 0.5) * 4);
        } else if (hitKind === 'vehicle') {
          damageVehicle(hitTarget, dmg * 0.75);
          GTA6.Renderer.spawnParticle(endX, endY, endZ, 0xffd23f, (Math.random() - 0.5) * 6, 4, (Math.random() - 0.5) * 6);
        } else if (hitKind === 'prop') {
          if (hitTarget.explosive) {
            GTA6.Physics.detonateProp(hitTarget, { onExplode: triggerExplosion });
          } else {
            GTA6.Physics.applyImpulse(hitTarget, ndx * dmg * 4.5, 45, ndz * dmg * 4.5, 0.35);
            GTA6.Renderer.spawnParticle(endX, endY, endZ, 0xffd23f, (Math.random() - 0.5) * 4, 3, (Math.random() - 0.5) * 4);
          }
        } else if (hitKind === 'heli') {
          game.helicopter.hp -= dmg;
          GTA6.Renderer.spawnParticle(endX, endY, endZ, 0xffaa00, 0, 2, 0);
          if (game.helicopter.hp <= 0) destroyHelicopter();
        }
      }
    }

    if (landedHit) {
      game.hitMarkerTimer = 0.12;
      document.getElementById('crosshair').classList.add('hit');
      GTA6.Audio.playHitmarker();
    }
  }

  function rayHitSphere(ox, oy, oz, dx, dy, dz, sx, sy, sz, r) {
    const fx = ox - sx, fy = oy - sy, fz = oz - sz;
    const b = 2 * (fx * dx + fy * dy + fz * dz);
    const c = fx * fx + fy * fy + fz * fz - r * r;
    const disc = b * b - 4 * c;
    if (disc < 0) return -1;
    const t = (-b - Math.sqrt(disc)) / 2;
    return t > 0 ? t : -1;
  }

  function checkMeleeHit(dirX, dirZ, dmg, range) {
    const p = game.player;
    const wId = GTA6.Entities.WEAPONS[p.weaponIdx].id;
    for (const en of game.enemies) {
      if (en.alive && Math.hypot(en.x - p.x, en.z - p.z) < range) {
        damageEnemy(en, dmg);
      }
    }
    for (const ped of game.peds) {
      if (ped.alive && Math.hypot(ped.x - p.x, ped.z - p.z) < range) {
        damagePed(ped, dmg, { vx: dirX * 4, vy: 2.5, vz: dirZ * 4 });
      }
    }
    for (const b of game.bots) {
      if (b.alive && Math.hypot(b.x - p.x, b.z - p.z) < range) {
        damageBot(b, dmg, { vx: dirX * 4, vy: 2.5, vz: dirZ * 4 });
      }
    }
    if (GTA6.Net && GTA6.Net.isOnline()) {
      for (const rp of GTA6.Net.getRemotePlayers()) {
        if (rp.alive && Math.hypot(rp.x - p.x, rp.z - p.z) < range) {
          GTA6.Net.sendHit(rp.id, wId, dmg);
          game.hitMarkerTimer = 0.12;
          document.getElementById('crosshair').classList.add('hit');
          GTA6.Audio.playHitmarker();
        }
      }
    }
  }

  function triggerExplosion(x, y, z, radius = 14, maxDmg = 190, broadcastOnline = true) {
    GTA6.Renderer.spawnExplosion(x, y, z, 1.25);
    game.shake = Math.max(game.shake, 0.75);
    GTA6.Physics.applyExplosionImpulse(x, y, z, radius * 1.4, 950, { onExplode: triggerExplosion });
    if (broadcastOnline && GTA6.Net && GTA6.Net.isOnline()) {
      GTA6.Net.sendExplode(x, y, z);
    }

    const p = game.player;
    const pd = Math.hypot(p.x - x, p.z - z);
    if (pd < radius && !p.vehicle) damagePlayer(maxDmg * (1 - pd / radius) * 0.55);

    for (const en of game.enemies) {
      if (!en.alive) continue;
      const d = Math.hypot(en.x - x, en.z - z);
      if (d < radius) damageEnemy(en, maxDmg * (1 - d / radius));
    }
    for (const ped of game.peds) {
      if (!ped.alive) continue;
      const d = Math.hypot(ped.x - x, ped.z - z);
      if (d < radius) damagePed(ped, maxDmg * (1 - d / radius));
    }
    for (const v of game.vehicles) {
      if (v.dead) continue;
      const d = Math.hypot(v.x - x, v.z - z);
      if (d < radius) damageVehicle(v, maxDmg * (1 - d / radius));
    }
  }

  function launchRagdoll(ped, ix, iy, iz) {
    if (!ped) return;
    ped.ragdoll = {
      vx: ix,
      vy: iy,
      vz: iz,
      avx: (Math.random() - 0.5) * 14,
      avy: (Math.random() - 0.5) * 10,
      avz: (Math.random() - 0.5) * 14,
      rx: 0, ry: ped.rotY || 0, rz: 0,
      timer: 4.0
    };
  }

  function damagePed(ped, dmg, hitVec = null) {
    ped.hp -= dmg;
    ped.panicTimer = 8;
    if (hitVec) {
      launchRagdoll(ped, hitVec.vx, hitVec.vy, hitVec.vz);
    }
    if (ped.hp <= 0 && ped.alive) {
      ped.alive = false;
      if (!ped.ragdoll) {
        launchRagdoll(ped, (Math.random() - 0.5) * 4, 3.5, (Math.random() - 0.5) * 4);
      }
      spawnPickup('cash', ped.x, ped.z, 50 + Math.floor(Math.random() * 80));
      // Only raise 1-star wanted if a police officer actually witnesses it
      const copWitness = game.enemies.some(o => o.isPolice && o.alive && Math.hypot(o.x - ped.x, o.z - ped.z) < 42);
      if (copWitness && game.wantedLevel === 0) setWantedLevel(1);
    }
  }

  function damageEnemy(en, dmg) {
    en.hp -= dmg;
    if (en.isPolice && en.alive) {
      setWantedLevel(Math.max(game.wantedLevel, 2));
    }
    if (en.hp <= 0 && en.alive) {
      en.alive = false;
      game.scene.remove(en.mesh);
      spawnPickup(Math.random() < 0.25 ? 'health' : 'cash', en.x, en.z, 120);
      if (en.isPolice) setWantedLevel(Math.min(5, Math.max(game.wantedLevel, 2) + (Math.random() < 0.4 ? 1 : 0)));
    }
  }

  function damageVehicle(v, dmg) {
    if (v.dead) return;
    v.hp -= dmg;
    if (v.hp <= 0) {
      v.dead = true;
      if (game.player.vehicle === v) {
        handleInteractOrVehicle();
        damagePlayer(45);
      }
      v.driver = null;
      triggerExplosion(v.x, v.y, v.z, 13, 150);
      setWantedLevel(Math.max(game.wantedLevel, 2));
      setTimeout(() => {
        game.scene.remove(v.mesh);
        const idx = game.vehicles.indexOf(v);
        if (idx >= 0) game.vehicles.splice(idx, 1);
      }, 4500);
    }
  }

  function destroyHelicopter() {
    if (!game.helicopter) return;
    const h = game.helicopter;
    GTA6.Renderer.spawnExplosion(h.x, h.y, h.z, 1.8);
    game.scene.remove(h.mesh);
    game.helicopter = null;
    addCash(1000);
    showBanner('ВЕРТОЛЁТ СБИТ!', '+$1,000');
  }

  function damagePlayer(dmg) {
    if (game.godMode) return;
    const p = game.player;
    if (p.rollTimer > 0) return; // Dodge roll iframes!
    if (p.armor > 0) {
      const absorb = Math.min(p.armor, dmg);
      p.armor -= absorb;
      dmg -= absorb;
    }
    p.hp -= dmg;
    game.shake = Math.max(game.shake, 0.28);
    if (GTA6.Net && GTA6.Net.isOnline()) GTA6.Net.sendHealSync(p.hp, p.armor);
    if (p.hp <= 0 && game.wastedTimer <= 0) {
      p.hp = 0;
      if (!GTA6.Net || !GTA6.Net.isOnline()) game.wastedTimer = 0.45; // Instant respawn!
      if (p.vehicle) handleInteractOrVehicle();
      showBanner('ВОЗРОЖДЕНИЕ...', 'Мгновенное восстановление');
    }
  }

  function spawnPickup(type, x, z, value) {
    const mesh = GTA6.Entities.createPickupMesh(type);
    const y = GTA6.World.getGroundHeight(x, z) + 0.8;
    mesh.position.set(x, y, z);
    game.scene.add(mesh);
    game.pickups.push({
      type, x, y, z,
      vx: (Math.random() - 0.5) * 4,
      vy: 5.5,
      vz: (Math.random() - 0.5) * 4,
      value, mesh
    });
  }

  function spawnEnemies(cx, cz, count, isSwat) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 10 + Math.random() * 14;
      const x = cx + Math.cos(ang) * dist;
      const z = cz + Math.sin(ang) * dist;
      const mesh = GTA6.Entities.createHumanoidMesh({
        shirt: isSwat ? 0x1d263b : 0x8b1e3f,
        pants: 0x111520,
        hair: 0x111111
      });
      mesh.position.set(x, 0, z);
      game.scene.add(mesh);
      game.enemies.push({
        mesh, x, y: 0, z, rotY: 0,
        hp: isSwat ? 110 : 75,
        shootTimer: 0.8 + Math.random(),
        isPolice: isSwat,
        missionTarget: true,
        alive: true
      });
    }
  }

  function setWantedLevel(lvl) {
    game.wantedLevel = Math.max(0, Math.min(5, lvl));
    game.wantedCooldown = lvl > 0 ? 18 : 0;
  }

  function addCash(amount) {
    game.cash += amount;
  }

  // --- Main Loop ---
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (game.started && !game.paused) {
      game.timeSec += dt;
      updateSimulation(dt);
    }

    if (game.scene && game.camera) {
      GTA6.Renderer.renderFrame();
    }
    requestAnimationFrame(loop);
  }

  function updateSimulation(dt) {
    // Time & Weather
    game.hour = (game.hour + dt * 0.14) % 24;
    game.weatherTimer -= dt;
    if (game.weatherTimer <= 0) {
      game.isRaining = !game.isRaining && Math.random() < 0.45;
      game.weatherTimer = game.isRaining ? 40 : 85;
    }

    // Instant respawn countdown
    if (game.wastedTimer > 0) {
      game.wastedTimer -= dt;
      if (game.wastedTimer <= 0) {
        game.player.hp = game.player.maxHp;
        game.player.armor = Math.max(game.player.armor, 50);
        game.player.x = 154;
        game.player.z = -165;
        game.player.y = 0;
        game.player.reloadTimer = 0;
        game.player.enterAnim = null;
        game.camPos.set(154 + Math.sin(game.camYaw) * 7, 3.2, -165 + Math.cos(game.camYaw) * 7);
        setWantedLevel(0);
      }
    }

    updatePlayer(dt);
    updateVehicles(dt);
    updateTrafficManager(dt);
    updatePeds(dt);
    updateBots(dt);
    updateEnemiesAndPolice(dt);
    updateRockets(dt);
    updatePickups(dt);
    GTA6.Missions.update(dt, game.timeSec, gameAPI);

    const nightFactor = GTA6.Renderer.updateAtmosphere(game.hour, game.isRaining, game.player.x, game.player.z, dt);
    GTA6.Physics.update(dt, nightFactor, game.vehicles, game.player, {
      onExplode: triggerExplosion,
      onCarCrash: (a, b, relSpd) => {
        if (relSpd > 22) {
          damageVehicle(a, relSpd * 0.45);
          damageVehicle(b, relSpd * 0.45);
          game.shake = Math.max(game.shake, 0.25);
        }
      }
    });
    GTA6.Renderer.updateVehicleHeadlight(game.player.vehicle, nightFactor);
    GTA6.World.update(game.timeSec, nightFactor, dt);
    if (GTA6.Net) {
      const p = game.player;
      const curW = GTA6.Entities.WEAPONS[p.weaponIdx];
      GTA6.Net.update(dt, game.timeSec, {
        x: p.x, y: p.y, z: p.z, rotY: p.rotY,
        speed: p.vehicle ? Math.abs(p.vehicle.speed) : (Math.hypot(
          (game.keys['KeyW'] || game.keys['KeyS'] ? 1 : 0),
          (game.keys['KeyA'] || game.keys['KeyD'] ? 1 : 0)
        ) > 0 ? 9 : 0),
        weaponId: curW ? curW.id : 'pistol',
        vehicleType: p.vehicle ? p.vehicle.type : null,
        rolling: p.rollTimer > 0,
        reloading: p.reloadTimer > 0,
        charId: game.selectedChar
      });
    }
    GTA6.Renderer.updateEffects(dt);
    updateCamera(dt);

    if (game.hitMarkerTimer > 0) {
      game.hitMarkerTimer -= dt;
      if (game.hitMarkerTimer <= 0) document.getElementById('crosshair').classList.remove('hit');
    }

    // Police siren audio check (only when police cruiser is actually within 55m)
    const policeNear = game.vehicles.some(v => v.sirenOn && !v.dead && Math.hypot(v.x - game.player.x, v.z - game.player.z) < 55);
    const pv = game.player.vehicle;
    GTA6.Audio.updateVehicleAudio(dt, !!pv, pv ? pv.speed / pv.spec.maxSpeed : 0, policeNear, pv ? pv.spec.isBoat : false);
    GTA6.Audio.setClubInside(GTA6.World.isInsideClub(game.player.x, game.player.z));

    // Timers
    if (game.bannerTimer > 0) {
      game.bannerTimer -= dt;
      if (game.bannerTimer <= 0) document.getElementById('bigBanner').classList.add('hidden');
    }
    if (game.radioToastTimer > 0) {
      game.radioToastTimer -= dt;
      if (game.radioToastTimer <= 0) document.getElementById('radioToast').classList.add('hidden');
    }

    // Throttle DOM HUD & Minimap updates (~12Hz) for optimal FPS!
    game.hudTimer += dt;
    if (game.hudTimer >= 0.08) {
      game.hudTimer = 0;
      updateHUD();
      GTA6.Renderer.renderMinimap(game);
    }
  }

  function updatePlayer(dt) {
    const p = game.player;
    if (p.fireTimer > 0) p.fireTimer -= dt;
    if (p.rollTimer > 0) p.rollTimer -= dt;
    p.recoil = Math.max(0, p.recoil - dt * 4.5);

    if (p.reloadTimer > 0) {
      p.reloadTimer -= dt;
      if (p.reloadTimer <= 0) {
        p.reloadTimer = 0;
        finishReload();
      }
    }

    // Handle car entry / exit door animation
    if (p.enterAnim) {
      const anim = p.enterAnim;
      anim.t += dt;
      const v = anim.vehicle;
      if (anim.mode === 'enter') {
        const doorX = v.x + Math.cos(v.rotY) * (v.spec.w / 2 + 1.15);
        const doorZ = v.z - Math.sin(v.rotY) * (v.spec.w / 2 + 1.15);
        p.x += (doorX - p.x) * Math.min(1, 14 * dt);
        p.z += (doorZ - p.z) * Math.min(1, 14 * dt);
        p.y = v.y;
        p.rotY = v.rotY + Math.PI / 2;
        p.mesh.position.set(p.x, p.y, p.z);
        p.mesh.rotation.y = p.rotY;
        GTA6.Entities.animateHumanoid(p.mesh, 6, game.timeSec, 'fist', false);
        if (anim.t >= anim.duration) {
          v.driver = 'player';
          v.targetDoorAngle = 0;
          GTA6.Audio.playDoor(false);
          GTA6.Entities.setVehicleDriverColor(v, getCharConfig(game.selectedChar).shirt);
          p.vehicle = v;
          p.reloadTimer = 0;
          p.mesh.visible = false;
          game.camYaw = v.rotY + Math.PI;
          p.enterAnim = null;
        }
      } else {
        // Exit closing door after stepping out
        if (anim.t >= anim.duration) {
          v.targetDoorAngle = 0;
          GTA6.Audio.playDoor(false);
          p.enterAnim = null;
        }
      }
      return;
    }

    if (p.vehicle) {
      p.x = p.vehicle.x;
      p.y = p.vehicle.y;
      p.z = p.vehicle.z;
      p.rotY = p.vehicle.rotY;
      p.stamina = Math.min(100, p.stamina + 18 * dt);
      p.mesh.visible = false;
      if ((game.mouseDown || game.touchFire) && !isModalOpen() && !game.paused) fireWeapon();
      return;
    }

    if (game.wastedTimer > 0 || (GTA6.Net && GTA6.Net.isOnline() && p.hp <= 0)) return;

    let fwd = 0, right = 0;
    if (game.keys['KeyW'] || game.keys['ArrowUp']) fwd += 1;
    if (game.keys['KeyS'] || game.keys['ArrowDown']) fwd -= 1;
    if (game.keys['KeyD'] || game.keys['ArrowRight']) right += 1;
    if (game.keys['KeyA'] || game.keys['ArrowLeft']) right -= 1;
    if (Math.abs(game.joyMove.y) > 0.12) fwd -= game.joyMove.y;
    if (Math.abs(game.joyMove.x) > 0.12) right += game.joyMove.x;

    const joyMag = Math.hypot(game.joyMove.x, game.joyMove.y);
    const sprinting = ((game.keys['ShiftLeft'] || game.keys['ShiftRight']) || joyMag > 0.78) && p.stamina > 2 && Math.hypot(fwd, right) > 0.1;
    if (sprinting) p.stamina = Math.max(0, p.stamina - 22 * dt);
    else p.stamina = Math.min(100, p.stamina + 16 * dt);

    const cfg = getCharConfig(game.selectedChar);
    const speed = (p.rollTimer > 0 ? 18 : (sprinting ? 14.5 : 8.5)) * cfg.speedMult;

    const camFwdX = -Math.sin(game.camYaw);
    const camFwdZ = -Math.cos(game.camYaw);
    const camRightX = Math.cos(game.camYaw);
    const camRightZ = -Math.sin(game.camYaw);

    let mx = camFwdX * fwd + camRightX * right;
    let mz = camFwdZ * fwd + camRightZ * right;
    const mlen = Math.hypot(mx, mz);
    if (mlen > 0.01) {
      mx /= mlen;
      mz /= mlen;
      p.x += mx * speed * dt;
      p.z += mz * speed * dt;
      if (!game.mouseDown && !game.firstPerson) {
        p.rotY = Math.atan2(mx, mz);
      }
    }
    if (game.firstPerson || game.mouseDown || game.rightDrag) {
      p.rotY = Math.atan2(camFwdX, camFwdZ);
    }

    if (GTA6.World.isWater(p.x, p.z)) {
      p.x = Math.min(p.x, GTA6.World.OCEAN_X - 0.5);
    }
    GTA6.World.resolveCircleCollision(p, 0.7);
    p.y = GTA6.World.getGroundHeight(p.x, p.z);

    p.mesh.visible = !game.firstPerson;
    p.mesh.position.set(p.x, p.y, p.z);
    p.mesh.rotation.y = p.rotY;

    const curW = GTA6.Entities.WEAPONS[p.weaponIdx];
    const reloadProg = p.reloadTimer > 0 ? 1 - (p.reloadTimer / Math.max(0.1, p.reloadDuration)) : 0;
    const moveSpeed = mlen > 0.01 ? speed : 0;

    GTA6.Entities.animateHumanoid(p.mesh, moveSpeed, game.timeSec, curW.id, p.rollTimer > 0, reloadProg, p.recoil, dt);

    if (game.fpsRig) {
      game.fpsRig.visible = game.firstPerson && !p.vehicle && !(curW.id === 'sniper' && game.rightDrag);
      if (game.fpsRig.visible) {
        GTA6.Entities.updateFPSRig(game.fpsRig, curW.id, cfg.shirt, moveSpeed, game.timeSec, game.rightDrag, p.recoil, reloadProg);
      }
    }

    if (game.mouseDown || game.touchFire) fireWeapon();
  }

  function updateVehicles(dt) {
    for (const v of game.vehicles) {
      if (v.dead) continue;

      let throttle = 0, steer = 0, handbrake = false, boost = false;

      if (v.driver === 'player') {
        if (!isModalOpen() && !game.paused) {
          if (game.keys['KeyW'] || game.keys['ArrowUp'] || game.touchGas) throttle = 1;
          if (game.keys['KeyS'] || game.keys['ArrowDown'] || game.touchBrake) throttle = -1;
          if (game.keys['KeyA'] || game.keys['ArrowLeft']) steer = 1;
          if (game.keys['KeyD'] || game.keys['ArrowRight']) steer = -1;
          if (Math.abs(game.joyMove.x) > 0.12) steer = -game.joyMove.x;
          if (throttle === 0 && Math.abs(game.joyMove.y) > 0.22) throttle = -game.joyMove.y;
          if (game.touchNitro && throttle === 0) throttle = 1;
          handbrake = !!game.keys['Space'];
          boost = ((game.keys['ShiftLeft'] || game.keys['ShiftRight']) || game.touchNitro) && throttle > 0;
        }
      } else if (v.driver === 'traffic') {
        // PDD-Compliant AI Traffic: Right-hand lane, obey red lights, smooth 90-deg turns at intersections!
        v.aiTurnCooldown = Math.max(0, (v.aiTurnCooldown || 0) - dt);
        const fx = Math.sin(v.rotY), fz = Math.cos(v.rotY);
        const distP = Math.hypot(game.player.x - v.x, game.player.z - v.z);
        const blockedByPlayer = distP < 13 && ((game.player.x - v.x) * fx + (game.player.z - v.z) * fz) > 0;
        const redLight = GTA6.World.isRedLightForDir(v.x, v.z, v.rotY);
        const blockedByCar = game.vehicles.some(o => o !== v && !o.dead && Math.hypot(o.x - v.x, o.z - v.z) < 12 && ((o.x - v.x) * fx + (o.z - v.z) * fz) > 0);
        const blockedByPed = game.peds.some(pd => pd.alive && Math.hypot(pd.x - v.x, pd.z - v.z) < 9 && ((pd.x - v.x) * fx + (pd.z - v.z) * fz) > 0);

        if (blockedByPlayer || redLight || blockedByCar || blockedByPed) {
          throttle = 0;
          v.speed *= Math.pow(0.04, dt);
        } else {
          throttle = 0.42;
          // Check if near intersection center to make a legal 90-degree PDD turn!
          if (v.aiTurnCooldown <= 0) {
            const nearRX = GTA6.World.ROAD_XS.find(rx => Math.abs(rx - v.x) < 7);
            const nearRZ = GTA6.World.ROAD_ZS.find(rz => Math.abs(rz - v.z) < 7);
            if (nearRX !== undefined && nearRZ !== undefined) {
              v.aiTurnCooldown = 3.5;
              if (Math.random() < 0.42) {
                const turnDir = Math.random() > 0.5 ? 1 : -1;
                v.aiTargetYaw = (v.aiTargetYaw !== undefined ? v.aiTargetYaw : v.rotY) + turnDir * (Math.PI / 2);
              }
            }
          }
          if (v.aiTargetYaw !== undefined) {
            let diff = v.aiTargetYaw - v.rotY;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            steer = Math.max(-0.85, Math.min(0.85, diff * 2.8));
            if (Math.abs(diff) < 0.15) {
              // Gentle PDD right-hand lane centering!
              if (Math.abs(Math.cos(v.aiTargetYaw)) > 0.7) {
                const nearestX = GTA6.World.ROAD_XS.reduce((a, b) => Math.abs(b - v.x) < Math.abs(a - v.x) ? b : a);
                const targetLaneX = nearestX + (Math.cos(v.aiTargetYaw) > 0 ? 5.2 : -5.2);
                v.x += (targetLaneX - v.x) * Math.min(1, 2.2 * dt);
              } else {
                const nearestZ = GTA6.World.ROAD_ZS.reduce((a, b) => Math.abs(b - v.z) < Math.abs(a - v.z) ? b : a);
                const targetLaneZ = nearestZ + (Math.sin(v.aiTargetYaw) > 0 ? -5.2 : 5.2);
                v.z += (targetLaneZ - v.z) * Math.min(1, 2.2 * dt);
              }
            }
          }
        }
      } else if (v.driver === 'police') {
        const dx = game.player.x - v.x;
        const dz = game.player.z - v.z;
        const dist = Math.hypot(dx, dz);
        const targetAngle = Math.atan2(dx, dz);
        let diff = targetAngle - v.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        steer = Math.max(-1, Math.min(1, diff * 2.2));
        throttle = dist > 12 ? 0.92 : (game.wantedLevel === 1 ? 0.25 : 0);
        v.sirenOn = game.wantedLevel > 0;
      }

      // Realistic Torque Curve + Gear Ratio Acceleration + Aerodynamic Drag!
      const maxSpd = v.spec.maxSpeed * (boost ? 1.28 : 1.0) * (game.selectedChar === 'jason' && v.driver === 'player' ? 1.08 : 1.0);
      const baseAccel = v.spec.accel * (boost ? 1.38 : 1.0);
      const speedFrac = Math.min(1, Math.abs(v.speed) / maxSpd);
      const torqueCurve = Math.max(0.32, 1.32 - speedFrac * 0.78); // Strong 1st-gear pull, realistic top-end taper
      const aeroDrag = 0.0042 * v.speed * Math.abs(v.speed);

      if (throttle > 0) {
        if (v.speed < -1) v.speed += (v.spec.brakePower || 52) * dt;
        else v.speed += (throttle * baseAccel * torqueCurve - aeroDrag) * dt;
      } else if (throttle < 0) {
        if (v.speed > 1) v.speed -= (v.spec.brakePower || 52) * dt;
        else v.speed += (throttle * baseAccel * 0.65 - aeroDrag) * dt;
      } else {
        v.speed -= aeroDrag * dt;
        v.speed *= Math.pow(0.22, dt);
        if (Math.abs(v.speed) < 0.8) v.speed = 0;
      }
      if (handbrake) {
        v.speed *= Math.pow(0.12, dt);
        if (Math.abs(v.speed) < 0.6) v.speed = 0;
      }
      v.speed = Math.max(-maxSpd * 0.42, Math.min(maxSpd, v.speed));

      // Distinct Lateral Grip vs Drift Physics!
      if (Math.abs(v.speed) > 0.6) {
        const dirSign = v.speed >= 0 ? 1 : -1;
        const turnFactor = Math.min(1, Math.abs(v.speed) / 12);
        const turnRate = v.spec.turn * turnFactor * dirSign * (handbrake ? 1.38 : 1.0);
        const dYaw = steer * turnRate * dt;
        v.rotY += dYaw;
        // Centrifugal lateral slip inversely proportional to tire grip
        const activeGrip = handbrake ? (v.spec.driftGrip || 2.0) : (v.spec.grip || 6.0);
        v.latSpeed += dYaw * v.speed * 0.85;
        v.latSpeed *= Math.exp(-activeGrip * dt);
        const maxLat = v.spec.maxSpeed * 0.52;
        v.latSpeed = Math.max(-maxLat, Math.min(maxLat, v.latSpeed));
      } else {
        v.latSpeed *= 0.8;
      }

      const fwdX = Math.sin(v.rotY), fwdZ = Math.cos(v.rotY);
      const rightX = Math.cos(v.rotY), rightZ = -Math.sin(v.rotY);
      const vx = fwdX * v.speed + rightX * v.latSpeed;
      const vz = fwdZ * v.speed + rightZ * v.latSpeed;
      const prevGround = GTA6.World.getGroundHeight(v.x, v.z);
      v.x += vx * dt;
      v.z += vz * dt;

      // Water physics (traffic cars turn back if touching water!)
      const inWater = GTA6.World.isWater(v.x, v.z);
      if (v.spec.isBoat) {
        if (!inWater) {
          v.x = Math.max(v.x - vx * dt * 1.15, GTA6.World.OCEAN_X + 2.5);
          v.z -= vz * dt * 1.15;
          v.speed *= -0.25;
          v.latSpeed = 0;
          if (v.driver === 'traffic') { v.rotY += Math.PI; v.aiTargetYaw = v.rotY; }
        } else if (Math.abs(v.speed) > 8 && Math.random() < 0.5) {
          GTA6.Renderer.spawnParticle(v.x - fwdX * 3.5, 0.2, v.z - fwdZ * 3.5, 0xdff8ff, 0, 1.8, 0, 0.4, 0.6);
        }
      } else if (inWater) {
        if (v.driver === 'traffic') {
          v.x -= vx * dt * 1.2;
          v.z -= vz * dt * 1.2;
          v.rotY += Math.PI;
          v.aiTargetYaw = v.rotY;
        } else {
          v.speed *= 0.85;
          if (v.x > GTA6.World.OCEAN_X + 6) damageVehicle(v, 80 * dt);
        }
      }

      // Smooth Collision + Smooth Suspension (zero annoying driving shake!)
      const halfL = v.spec.l * 0.30;
      const frontPt = { x: v.x + fwdX * halfL, z: v.z + fwdZ * halfL };
      const rearPt = { x: v.x - fwdX * halfL, z: v.z - fwdZ * halfL };
      const hitRad = v.spec.isBike ? 0.82 : v.spec.w * 0.52;
      const hitF = GTA6.World.resolveCircleCollision(frontPt, hitRad);
      const hitR = GTA6.World.resolveCircleCollision(rearPt, hitRad);
      if (hitF || hitR) {
        v.x = (frontPt.x + rearPt.x) * 0.5;
        v.z = (frontPt.z + rearPt.z) * 0.5;
        if (Math.abs(v.speed) > 28 && v.driver === 'player') {
          damageVehicle(v, Math.abs(v.speed) * 0.30);
        }
        v.speed *= -0.20;
        v.latSpeed = 0;
        if (v.driver === 'traffic') v.rotY += Math.PI / 2;
      }

      // Stunt jump / Smooth Vertical Gravity
      const targetGround = GTA6.World.getGroundHeight(v.x, v.z);
      if (v.y <= prevGround + 0.2 && targetGround < prevGround - 0.5 && Math.abs(v.speed) > 20) {
        v.vy = Math.abs(v.speed) * 0.24;
      }
      v.vy -= 26 * dt;
      v.y += v.vy * dt;
      if (v.y <= targetGround) {
        v.y = targetGround;
        v.vy = 0;
      }

      const accelRate = (v.speed - v.prevSpeed) / Math.max(0.001, dt);
      v.prevSpeed = v.speed;
      v.suspHeave *= Math.pow(0.01, dt);

      const pFac = v.spec.pitchFactor || 0.0016;
      const rFac = v.spec.isBike ? 0.52 : (v.spec.rollFactor || 0.1);
      const targetPitch = Math.max(-0.08, Math.min(0.08, -accelRate * pFac));
      const targetRoll = v.spec.isBike
        ? Math.max(-0.52, Math.min(0.52, -steer * Math.min(1, Math.abs(v.speed) / 22) * rFac))
        : Math.max(-0.35, Math.min(0.35, -steer * (v.speed / Math.max(1, v.spec.maxSpeed)) * rFac));
      v.suspPitch += (targetPitch - v.suspPitch) * Math.min(1, 10 * dt);
      v.suspRoll += (targetRoll - v.suspRoll) * Math.min(1, 10 * dt);

      v.steerAngle += (steer * 0.45 - v.steerAngle) * Math.min(1, 12 * dt);
      v.doorAngle += (v.targetDoorAngle - v.doorAngle) * Math.min(1, 14 * dt);

      const gearCount = v.spec.gears || 5;
      let newGear = 0;
      if (v.speed < -1.5) newGear = -1;
      else if (v.speed > 1.5) {
        const ratio = Math.min(0.99, Math.abs(v.speed) / v.spec.maxSpeed);
        newGear = Math.min(gearCount, Math.floor(ratio * gearCount) + 1);
      }
      if (newGear !== v.gear && v.driver === 'player') GTA6.Audio.playGearShift();
      v.gear = newGear;

      // Hit peds/bots/enemies with fast car -> RAGDOLL LAUNCH!
      if (Math.abs(v.speed) > 7 && v.driver === 'player') {
        const hitForce = Math.abs(v.speed) * 0.95;
        for (const ped of game.peds) {
          if (ped.ragdoll) continue;
          if (Math.hypot(ped.x - v.x, ped.z - v.z) < 2.2) {
            damagePed(ped, hitForce * 3.5, {
              vx: fwdX * hitForce + (Math.random() - 0.5) * 5,
              vy: 4.5 + hitForce * 0.25,
              vz: fwdZ * hitForce + (Math.random() - 0.5) * 5
            });
            GTA6.Renderer.spawnParticle(ped.x, 1, ped.z, 0xff294c, 0, 4, 0);
          }
        }
        for (const bot of game.bots) {
          if (!bot.alive || bot.ragdoll) continue;
          if (Math.hypot(bot.x - v.x, bot.z - v.z) < 2.3) {
            damageBot(bot, hitForce * 3.5, {
              vx: fwdX * hitForce + (Math.random() - 0.5) * 5,
              vy: 4.8 + hitForce * 0.25,
              vz: fwdZ * hitForce + (Math.random() - 0.5) * 5
            });
          }
        }
        for (const en of game.enemies) {
          if (en.alive && Math.hypot(en.x - v.x, en.z - v.z) < 2.3) damageEnemy(en, 110);
        }
      }

      v.mesh.position.set(v.x, v.y, v.z);
      v.mesh.rotation.y = v.rotY;
      v.mesh.rotation.x = v.y > 0.3 && v.vy !== 0 ? Math.max(-0.28, Math.min(0.28, -v.vy * 0.02)) : 0;
      // Distance visibility culling on traffic cars (> 235m) for maximum FPS
      v.mesh.visible = (v.driver === 'player') || Math.hypot(v.x - game.player.x, v.z - game.player.z) < 235;

      const ud = v.mesh.userData;
      if (ud.seatedDriver) {
        ud.seatedDriver.visible = !!v.driver && !(v.driver === 'player' && game.firstPerson);
      }
      if (ud.driverHands) {
        ud.driverHands.visible = (v.driver === 'player' && game.firstPerson);
      }
      if (ud.bikeLeanGroup) {
        ud.bikeLeanGroup.rotation.z = v.suspRoll;
        ud.bikeLeanGroup.rotation.x = v.suspPitch;
      } else if (ud.chassisGroup) {
        ud.chassisGroup.position.y = v.suspHeave;
        ud.chassisGroup.rotation.x = v.suspPitch;
        ud.chassisGroup.rotation.z = v.suspRoll;
      }
      if (ud.steeringWheel) {
        if (v.spec.isBike) ud.steeringWheel.rotation.y = v.steerAngle;
        else ud.steeringWheel.rotation.z = -v.steerAngle * 2.5;
      }
      if (ud.gearStick) {
        const targetStickX = v.gear === -1 ? -0.35 : (v.gear === 0 ? 0 : 0.14 + v.gear * 0.06);
        ud.gearStick.rotation.x += (targetStickX - ud.gearStick.rotation.x) * Math.min(1, 14 * dt);
      }
      if (ud.handbrakeLever) {
        const targetHb = handbrake ? -0.55 : 0;
        ud.handbrakeLever.rotation.x += (targetHb - ud.handbrakeLever.rotation.x) * Math.min(1, 16 * dt);
      }
      if (ud.speedNeedle) {
        const spdRatio = Math.min(1, Math.abs(v.speed) / v.spec.maxSpeed);
        ud.speedNeedle.rotation.z = 2.0 - spdRatio * 4.0;
      }
      if (ud.rpmNeedle) {
        const gearSpan = v.spec.maxSpeed / gearCount;
        const rpmRatio = v.speed === 0 ? 0.12 : ((Math.abs(v.speed) % gearSpan) / gearSpan) * 0.78 + 0.2;
        ud.rpmNeedle.rotation.z = 2.0 - rpmRatio * 4.0;
      }
      if (ud.leftDoorPivot) ud.leftDoorPivot.rotation.y = -v.doorAngle;
      if (ud.wheels) ud.wheels.forEach(w => { w.rotation.x += v.speed * dt * 1.1; });
      if (ud.frontWheels) ud.frontWheels.forEach(w => { w.rotation.y = v.steerAngle; });
      if (ud.glbWheels) ud.glbWheels.forEach(w => { w.rotation.x += v.speed * dt * 1.25; });
      if (ud.glbFrontWheels) ud.glbFrontWheels.forEach(w => { w.rotation.y = v.steerAngle; });
      if (ud.lightRed && ud.lightBlue) {
        const flash = (v.sirenOn || v.driver === 'police') && Math.floor(game.timeSec * 8) % 2 === 0;
        ud.lightRed.material.color.setHex(flash ? 0xff1e42 : 0x450a14);
        ud.lightBlue.material.color.setHex((v.sirenOn || v.driver === 'police') && !flash ? 0x1e88ff : 0x0a2545);
      }

      // Smoke when damaged
      if (v.hp < v.maxHp * 0.35 && Math.random() < 0.35) {
        GTA6.Renderer.spawnParticle(v.x + Math.sin(v.rotY) * 1.5, v.y + 1.4, v.z + Math.cos(v.rotY) * 1.5, 0x33333d, 0, 3.2, 0, 0.7, 0.65);
      }
    }
  }

  function updatePeds(dt) {
    const px = game.player.x, pz = game.player.z;
    for (const ped of game.peds) {
      // 3D Ragdoll Tumble Physics!
      if (ped.ragdoll) {
        const rg = ped.ragdoll;
        rg.vy -= 26 * dt;
        ped.x += rg.vx * dt;
        ped.y += rg.vy * dt;
        ped.z += rg.vz * dt;
        rg.rx += rg.avx * dt;
        rg.ry += rg.avy * dt;
        rg.rz += rg.avz * dt;
        if (GTA6.World.resolveCircleCollision(ped, 0.55)) {
          rg.vx *= -0.4;
          rg.vz *= -0.4;
        }
        const gY = GTA6.World.getGroundHeight(ped.x, ped.z) + 0.35;
        if (ped.y <= gY) {
          ped.y = gY;
          if (Math.abs(rg.vy) > 3.0) {
            rg.vy = -rg.vy * 0.35;
          } else {
            rg.vy = 0;
          }
          const fric = Math.pow(0.04, dt);
          rg.vx *= fric; rg.vz *= fric;
          rg.avx *= fric; rg.avy *= fric; rg.avz *= fric;
        }
        ped.mesh.position.set(ped.x, ped.y, ped.z);
        ped.mesh.rotation.set(rg.rx, rg.ry, rg.rz);
        // Flail arms & legs while ragdolled
        const ud = ped.mesh.userData;
        if (ud && ud.leftLeg && Math.hypot(rg.vx, rg.vy, rg.vz) > 1.5) {
          ud.leftLeg.hip.rotation.x = Math.sin(game.timeSec * 18) * 1.1;
          ud.rightLeg.hip.rotation.x = -Math.sin(game.timeSec * 18) * 1.1;
          ud.leftArm.shoulder.rotation.x = Math.cos(game.timeSec * 18) * 1.3;
          ud.rightArm.shoulder.rotation.x = -Math.cos(game.timeSec * 18) * 1.3;
        }
        rg.timer -= dt;
        if (rg.timer <= 0 && ped.alive) {
          ped.ragdoll = null;
          ped.y = GTA6.World.getGroundHeight(ped.x, ped.z);
          ped.mesh.rotation.set(0, ped.rotY, 0);
        }
        continue;
      }

      if (!ped.alive) continue;
      if (ped.isDancer) {
        const dDancer = Math.hypot(ped.x - px, ped.z - pz);
        ped.mesh.position.set(ped.x, ped.y, ped.z);
        ped.mesh.rotation.y = ped.rotY + Math.sin(game.timeSec * 1.4 + (ped.phase || 0)) * 0.55;
        ped.mesh.visible = dDancer < 95;
        if (dDancer < 60) {
          GTA6.Entities.animateHumanoid(ped.mesh, 0, game.timeSec + (ped.phase || 0), 'dance', false, 0, 0, dt, dDancer);
        }
        continue;
      }
      if (ped.isGuard) {
        const dGuard = Math.hypot(ped.x - px, ped.z - pz);
        ped.mesh.position.set(ped.x, ped.y, ped.z);
        ped.mesh.rotation.y = ped.rotY;
        ped.mesh.visible = dGuard < 110;
        if (dGuard < 65) {
          GTA6.Entities.animateHumanoid(ped.mesh, 0, game.timeSec, 'fist', false, 0, 0, dt, dGuard);
        }
        continue;
      }
      ped.turnTimer -= dt;
      if (ped.panicTimer > 0) {
        ped.panicTimer -= dt;
        ped.rotY = Math.atan2(ped.x - px, ped.z - pz);
      } else if (ped.turnTimer <= 0) {
        ped.turnTimer = 2 + Math.random() * 4;
        ped.rotY += (Math.random() - 0.5) * Math.PI;
      }
      const spd = ped.panicTimer > 0 ? ped.speed * 2.1 : ped.speed;
      ped.x += Math.sin(ped.rotY) * spd * dt;
      ped.z += Math.cos(ped.rotY) * spd * dt;
      if (GTA6.World.isWater(ped.x, ped.z)) ped.rotY += Math.PI;
      if (GTA6.World.resolveCircleCollision(ped, 0.5)) ped.rotY += Math.PI * 0.75;
      ped.mesh.position.set(ped.x, 0, ped.z);
      ped.mesh.rotation.y = ped.rotY;
      // Distance animation culling + visibility culling for maximum FPS!
      const dPed = Math.hypot(ped.x - px, ped.z - pz);
      ped.mesh.visible = dPed < 145;
      if (dPed < 80) {
        GTA6.Entities.animateHumanoid(ped.mesh, spd, game.timeSec, 'fist', false, 0, 0, dt, dPed);
      }
    }
  }

  function updateTrafficManager(dt) {
    game.trafficTimer += dt;
    if (game.trafficTimer < 1.2) return;
    game.trafficTimer = 0;

    const px = game.player.x, pz = game.player.z;
    // Recycle far traffic vehicles (> 310m away)
    for (let i = game.vehicles.length - 1; i >= 0; i--) {
      const v = game.vehicles[i];
      if (v.driver === 'traffic' && Math.hypot(v.x - px, v.z - pz) > 310) {
        game.scene.remove(v.mesh);
        game.vehicles.splice(i, 1);
      }
    }

    const activeTraffic = game.vehicles.filter(v => v.driver === 'traffic' && !v.dead).length;
    if (activeTraffic < 16) {
      const carTypes = ['muscle', 'lowrider', 'cheetah', 'bike', 'police'];
      const colors = [0xff4d6d, 0x00bbf9, 0xfee440, 0x9b5de5, 0x00f5d4, 0xf15bb5, 0xffffff, 0xff7b00];
      const vertical = Math.random() > 0.5;
      const rx = GTA6.World.ROAD_XS[Math.floor(Math.random() * GTA6.World.ROAD_XS.length)];
      const rz = GTA6.World.ROAD_ZS[Math.floor(Math.random() * GTA6.World.ROAD_ZS.length)];
      const dirSign = Math.random() > 0.5 ? 1 : -1;
      const sx = vertical ? rx + dirSign * 5.2 : Math.max(-420, Math.min(160, px + (Math.random() - 0.5) * 240));
      const sz = vertical ? Math.max(-380, Math.min(320, pz + (Math.random() - 0.5) * 240)) : rz - dirSign * 5.2;
      if (Math.hypot(sx - px, sz - pz) > 65) {
        const rot = vertical ? (dirSign > 0 ? 0 : Math.PI) : (dirSign > 0 ? Math.PI / 2 : -Math.PI / 2);
        const type = carTypes[Math.floor(Math.random() * carTypes.length)];
        const v = GTA6.Entities.createVehicle(game.scene, type, sx, sz, rot, type === 'police' ? undefined : colors[Math.floor(Math.random() * colors.length)]);
        v.driver = 'traffic';
        v.aiTargetYaw = rot;
        v.aiTurnCooldown = 2.0;
        v.speed = 13 + Math.random() * 5;
        GTA6.Entities.setVehicleDriverColor(v, colors[Math.floor(Math.random() * colors.length)]);
        game.vehicles.push(v);
      }
    }
  }

  function updateBots(dt) {
    const p = game.player;
    for (const bot of game.bots) {
      if (bot.ragdoll) {
        const rg = bot.ragdoll;
        rg.vy -= 26 * dt;
        bot.x += rg.vx * dt; bot.y += rg.vy * dt; bot.z += rg.vz * dt;
        rg.rx += rg.avx * dt; rg.ry += rg.avy * dt; rg.rz += rg.avz * dt;
        if (GTA6.World.resolveCircleCollision(bot, 0.55)) { rg.vx *= -0.4; rg.vz *= -0.4; }
        const gY = GTA6.World.getGroundHeight(bot.x, bot.z) + 0.35;
        if (bot.y <= gY) {
          bot.y = gY;
          rg.vy = Math.abs(rg.vy) > 3.0 ? -rg.vy * 0.35 : 0;
          const fric = Math.pow(0.04, dt);
          rg.vx *= fric; rg.vz *= fric; rg.avx *= fric; rg.avy *= fric; rg.avz *= fric;
        }
        bot.mesh.position.set(bot.x, bot.y, bot.z);
        bot.mesh.rotation.set(rg.rx, rg.ry, rg.rz);
        rg.timer -= dt;
        if (rg.timer <= 0 && bot.alive) {
          bot.ragdoll = null;
          bot.y = GTA6.World.getGroundHeight(bot.x, bot.z);
          bot.mesh.rotation.set(0, bot.rotY, 0);
        }
        continue;
      }

      if (!bot.alive) {
        bot.respawnTimer -= dt;
        bot.mesh.visible = false;
        if (bot.respawnTimer <= 0) {
          bot.alive = true;
          bot.hp = bot.maxHp;
          bot.provoked = false;
          bot.x = bot.role === 'ally' ? p.x - 3 : bot.homeX;
          bot.z = bot.role === 'ally' ? p.z - 3 : bot.homeZ;
          bot.y = GTA6.World.getGroundHeight(bot.x, bot.z);
          bot.mesh.rotation.set(0, bot.rotY, 0);
          bot.mesh.visible = true;
        }
        continue;
      }

      let spd = 0;
      let target = null;

      if (bot.role === 'ally') {
        // Ally follows player and shoots hostile enemies/police!
        if (p.vehicle) {
          bot.mesh.visible = false;
          bot.x = p.x; bot.z = p.z;
          continue;
        }
        bot.mesh.visible = true;
        const dPlayer = Math.hypot(p.x - bot.x, p.z - bot.z);
        if (dPlayer > 28) {
          bot.x = p.x - 4; bot.z = p.z - 4;
        } else if (dPlayer > 4.5) {
          bot.rotY = Math.atan2(p.x - bot.x, p.z - bot.z);
          spd = dPlayer > 9 ? 11.5 : 6.5;
          bot.x += Math.sin(bot.rotY) * spd * dt;
          bot.z += Math.cos(bot.rotY) * spd * dt;
        }
        // Find hostile enemy or provoked gang bot within 40m
        target = game.enemies.find(e => e.alive && Math.hypot(e.x - bot.x, e.z - bot.z) < 40)
          || game.bots.find(o => o !== bot && o.alive && o.provoked && Math.hypot(o.x - bot.x, o.z - bot.z) < 40);
      } else {
        const dPlayer = Math.hypot(p.x - bot.x, p.z - bot.z);
        bot.mesh.visible = dPlayer < 175;
        if (bot.provoked && dPlayer < 55) {
          target = p;
        } else if (bot.role === 'cop' && game.wantedLevel >= 2 && dPlayer < 55) {
          target = p;
        } else {
          // Patrol streets calmly
          bot.turnTimer -= dt;
          if (bot.turnTimer <= 0) {
            bot.turnTimer = 2.5 + Math.random() * 4;
            bot.rotY += (Math.random() - 0.5) * Math.PI;
          }
          spd = 3.2;
          bot.x += Math.sin(bot.rotY) * spd * dt;
          bot.z += Math.cos(bot.rotY) * spd * dt;
          if (GTA6.World.isWater(bot.x, bot.z)) bot.rotY += Math.PI;
          if (GTA6.World.resolveCircleCollision(bot, 0.6)) bot.rotY += Math.PI * 0.75;
        }
      }

      if (target) {
        const dx = target.x - bot.x, dz = target.z - bot.z;
        const dist = Math.hypot(dx, dz) || 1;
        bot.rotY = Math.atan2(dx, dz);
        if (dist > 16) {
          spd = 6.2;
          bot.x += (dx / dist) * spd * dt;
          bot.z += (dz / dist) * spd * dt;
          GTA6.World.resolveCircleCollision(bot, 0.6);
        }
        bot.shootTimer -= dt;
        if (bot.shootTimer <= 0 && dist < 42) {
          bot.shootTimer = 1.4 + Math.random() * 0.8;
          const bDist = GTA6.World.raycastBuildings(bot.x, 1.5, bot.z, dx / dist, 0, dz / dist, dist);
          if (bDist >= dist - 1.5) {
            GTA6.Audio.playGunshot(bot.weapon);
            GTA6.Renderer.spawnTracer(bot.x, 1.5, bot.z, target.x, (target.y || 0) + 1.3, target.z, bot.role === 'ally' ? 0x2ee58f : 0xff7b00);
            if (Math.random() < 0.38) {
              if (target === p) damagePlayer(4);
              else if (target.isPolice !== undefined) damageEnemy(target, 22);
              else damageBot(target, 22);
            }
          }
        }
      }

      bot.y = GTA6.World.getGroundHeight(bot.x, bot.z);
      bot.mesh.position.set(bot.x, bot.y, bot.z);
      bot.mesh.rotation.y = bot.rotY;
      const dBot = Math.hypot(bot.x - p.x, bot.z - p.z);
      bot.mesh.visible = dBot < 165;
      if (dBot < 90) {
        GTA6.Entities.animateHumanoid(bot.mesh, spd, game.timeSec, bot.weapon, false, 0, 0, dt, dBot);
      }
    }
  }

  function updateEnemiesAndPolice(dt) {
    // Wanted police spawning (Fair distances + Line-of-sight evasion!)
    if (game.wantedLevel > 0) {
      const policeCars = game.vehicles.filter(v => v.driver === 'police' && !v.dead);
      const policeOfficers = game.enemies.filter(e => e.isPolice && e.alive);
      const maxCars = Math.min(3, game.wantedLevel);
      const maxOfficers = game.wantedLevel <= 1 ? 2 : game.wantedLevel * 2;

      if (policeCars.length < maxCars && Math.random() < 0.02) {
        const ang = Math.random() * Math.PI * 2;
        const sx = Math.min(GTA6.World.OCEAN_X - 18, game.player.x + Math.cos(ang) * 115);
        const sz = game.player.z + Math.sin(ang) * 115;
        const carType = game.wantedLevel >= 3 ? 'swat' : 'police';
        const pv = GTA6.Entities.createVehicle(game.scene, carType, sx, sz, 0);
        pv.driver = 'police';
        pv.sirenOn = true;
        game.vehicles.push(pv);
      }

      if (policeOfficers.length < maxOfficers && Math.random() < 0.025) {
        const ang = Math.random() * Math.PI * 2;
        const sx = Math.min(GTA6.World.OCEAN_X - 18, game.player.x + Math.cos(ang) * 78);
        const sz = game.player.z + Math.sin(ang) * 78;
        const mesh = GTA6.Entities.createHumanoidMesh({ archetype: 'cop', shirt: 0x1e3a8a, pants: 0x0f172a });
        mesh.position.set(sx, 0, sz);
        game.scene.add(mesh);
        game.enemies.push({ mesh, x: sx, y: 0, z: sz, rotY: 0, hp: 65 + game.wantedLevel * 10, shootTimer: 1.5, isPolice: true, alive: true });
      }

      if (game.wantedLevel >= 4 && !game.helicopter) {
        game.helicopter = GTA6.Entities.createHelicopter(game.scene, game.player.x - 105, game.player.z - 105);
      }

      // Check Line-of-Sight from any police unit
      const seesPlayer = policeOfficers.some(e => {
        const d = Math.hypot(e.x - game.player.x, e.z - game.player.z);
        if (d > 68) return false;
        const bDist = GTA6.World.raycastBuildings(e.x, 1.5, e.z, (game.player.x - e.x) / d, 0, (game.player.z - e.z) / d, d);
        return bDist >= d - 1.5;
      }) || policeCars.some(c => {
        const d = Math.hypot(c.x - game.player.x, c.z - game.player.z);
        return d < 52;
      });

      game.evadingPolice = !seesPlayer;
      if (!seesPlayer) {
        game.wantedCooldown -= dt;
        if (game.wantedCooldown <= 0) {
          setWantedLevel(0); // Lost police heat!
          showBanner('ПОГОНЯ СБРОШЕНА', 'Вы оторвались от полиции');
        }
      } else {
        game.wantedCooldown = 11;
      }
    } else {
      game.evadingPolice = false;
      for (let i = game.enemies.length - 1; i >= 0; i--) {
        if (game.enemies[i].isPolice && !game.enemies[i].missionTarget) {
          game.scene.remove(game.enemies[i].mesh);
          game.enemies.splice(i, 1);
        }
      }
      if (game.helicopter) {
        game.scene.remove(game.helicopter.mesh);
        game.helicopter = null;
      }
    }

    // Update Helicopter
    if (game.helicopter && game.helicopter.alive) {
      const h = game.helicopter;
      const orbitAng = game.timeSec * 0.5;
      const tx = game.player.x + Math.cos(orbitAng) * 32;
      const tz = game.player.z + Math.sin(orbitAng) * 32;
      h.x += (tx - h.x) * 1.4 * dt;
      h.z += (tz - h.z) * 1.4 * dt;
      h.mesh.position.set(h.x, h.y, h.z);
      h.mesh.rotation.y = Math.atan2(game.player.x - h.x, game.player.z - h.z);
      h.rotor.rotation.y += 18 * dt;
      h.rotor2.rotation.y += 18 * dt;
      h.shootTimer -= dt;
      if (h.shootTimer <= 0) {
        h.shootTimer = 1.4;
        GTA6.Renderer.spawnTracer(h.x, h.y - 1, h.z, game.player.x, game.player.y + 1.2, game.player.z, 0xff294c);
        if (Math.random() < 0.45) damagePlayer(8);
      }
    }

    // Update Enemies on foot
    for (const en of game.enemies) {
      if (!en.alive) continue;
      const dx = game.player.x - en.x;
      const dz = game.player.z - en.z;
      const dist = Math.hypot(dx, dz);
      en.rotY = Math.atan2(dx, dz);
      let spd = 0;
      if (dist > 16 && dist < 110) {
        spd = 5.4;
        en.x += (dx / dist) * spd * dt;
        en.z += (dz / dist) * spd * dt;
        GTA6.World.resolveCircleCollision(en, 0.65);
      }
      en.mesh.position.set(en.x, 0, en.z);
      en.mesh.rotation.y = en.rotY;
      en.mesh.visible = dist < 165;
      if (dist < 90) {
        GTA6.Entities.animateHumanoid(en.mesh, spd, game.timeSec, 'pistol', false, 0, 0, dt, dist);
      }

      en.shootTimer -= dt;
      // Fair Police Logic: at 0-1 stars cops NEVER shoot; at 2+ stars they shoot with balanced rate & accuracy
      const canShoot = !en.isPolice || game.wantedLevel >= 2;
      if (canShoot && en.shootTimer <= 0 && dist < 38) {
        en.shootTimer = en.isPolice ? 2.1 + Math.random() : 1.4 + Math.random();
        const bDist = GTA6.World.raycastBuildings(en.x, 1.5, en.z, dx / dist, 0, dz / dist, dist);
        if (bDist >= dist - 1.5) {
          GTA6.Audio.playGunshot('pistol');
          GTA6.Renderer.spawnTracer(en.x, 1.5, en.z, game.player.x, game.player.y + 1.3, game.player.z, 0xff4d6d);
          if (Math.random() < (game.player.vehicle ? 0.22 : 0.34)) {
            if (game.player.vehicle) damageVehicle(game.player.vehicle, 4);
            else damagePlayer(4);
          }
        }
      }
    }
  }

  function updateRockets(dt) {
    for (let i = game.rockets.length - 1; i >= 0; i--) {
      const r = game.rockets[i];
      r.life -= dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;
      r.mesh.position.set(r.x, r.y, r.z);
      GTA6.Renderer.spawnParticle(r.x, r.y, r.z, 0xcccccc, 0, 1, 0, 0.3, 0.4);

      const hitBuilding = GTA6.World.raycastBuildings(r.x, r.y, r.z, 0, -1, 0, 0.5) < 0.5 || r.y <= 0.4;
      const hitEnemy = game.enemies.some(e => e.alive && Math.hypot(e.x - r.x, e.z - r.z) < 2.5);
      const hitVeh = game.vehicles.some(v => !v.dead && v !== game.player.vehicle && Math.hypot(v.x - r.x, v.z - r.z) < 3.5);

      if (r.life <= 0 || hitBuilding || hitEnemy || hitVeh) {
        triggerExplosion(r.x, Math.max(0.2, r.y), r.z, 16, 210);
        game.scene.remove(r.mesh);
        game.rockets.splice(i, 1);
      }
    }
  }

  function updatePickups(dt) {
    const p = game.player;
    for (let i = game.pickups.length - 1; i >= 0; i--) {
      const pk = game.pickups[i];
      const groundY = GTA6.World.getGroundHeight(pk.x, pk.z) + 0.65;
      if (pk.y > groundY || Math.abs(pk.vy) > 0.1) {
        pk.vy -= 22 * dt;
        pk.x += pk.vx * dt;
        pk.y += pk.vy * dt;
        pk.z += pk.vz * dt;
        if (pk.y <= groundY) {
          pk.y = groundY;
          pk.vy = Math.abs(pk.vy) > 2 ? -pk.vy * 0.4 : 0;
          pk.vx *= 0.4;
          pk.vz *= 0.4;
        }
      }
      pk.mesh.rotation.y += 2.5 * dt;
      pk.mesh.position.set(pk.x, pk.y + Math.sin(game.timeSec * 3.5 + i) * 0.15, pk.z);
      if (Math.hypot(pk.x - p.x, pk.z - p.z) < 3.2) {
        GTA6.Audio.playPickup();
        if (pk.type === 'cash') addCash(pk.value);
        else if (pk.type === 'health') p.hp = Math.min(p.maxHp, p.hp + 45);
        else if (pk.type === 'armor') p.armor = Math.min(p.maxArmor, p.armor + 50);
        game.scene.remove(pk.mesh);
        game.pickups.splice(i, 1);
      }
    }
  }

  function updateCamera(dt) {
    const p = game.player;
    const inCar = !!p.vehicle;
    const curW = GTA6.Entities.WEAPONS[p.weaponIdx];

    if (game.freeCamTimer > 0) game.freeCamTimer -= dt;
    // Right Virtual Camera Joystick rotation
    if ((Math.abs(game.joyCam.x) > 0.08 || Math.abs(game.joyCam.y) > 0.08) && !isModalOpen() && !game.paused) {
      game.camYaw -= game.joyCam.x * 2.5 * dt;
      game.camPitch = Math.max(-0.22, Math.min(0.85, game.camPitch + game.joyCam.y * 1.45 * dt));
      game.freeCamTimer = 2.6;
    }
    // Continuous horizontal pan when cursor is near left/right edge without pointer lock
    if (game.mouseEdgeX !== 0 && document.pointerLockElement !== document.getElementById('gameCanvas') && !isModalOpen() && !game.paused) {
      game.camYaw -= game.mouseEdgeX * 1.9 * dt;
      game.freeCamTimer = 1.5;
    }

    if (game.firstPerson) {
      if (game.fpsRig) game.fpsRig.visible = !inCar && !(curW.id === 'sniper' && game.rightDrag);
      if (inCar) {
        const v = p.vehicle;
        const off = v.mesh.userData.eyeOffset || { x: 0.48, y: 1.45, z: -0.22 };
        const sinY = Math.sin(v.rotY);
        const cosY = Math.cos(v.rotY);
        const wx = v.x + off.x * cosY + off.z * sinY;
        const wz = v.z - off.x * sinY + off.z * cosY;
        const wy = v.y + off.y;

        if (game.freeCamTimer <= 0 && Math.abs(v.speed) > 4) {
          const targetYaw = v.rotY + Math.PI;
          let diff = targetYaw - game.camYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          game.camYaw += diff * 4.5 * dt;
        }
        game.camera.position.set(wx, wy, wz);
        const lookX = wx - Math.sin(game.camYaw) * 20;
        const lookY = wy - Math.sin(game.camPitch) * 20;
        const lookZ = wz - Math.cos(game.camYaw) * 20;
        game.camera.lookAt(lookX, lookY, lookZ);
      } else {
        const eyeY = p.y + 2.02;
        game.camera.position.set(p.x, eyeY, p.z);
        const lookX = p.x - Math.sin(game.camYaw) * Math.cos(game.camPitch) * 20;
        const lookY = eyeY - Math.sin(game.camPitch) * 20;
        const lookZ = p.z - Math.cos(game.camYaw) * Math.cos(game.camPitch) * 20;
        game.camera.lookAt(lookX, lookY, lookZ);
      }

      let targetFov = inCar ? (68 + Math.min(14, Math.abs(p.vehicle.speed) * 0.2)) : 66;
      if (!inCar && game.rightDrag) {
        targetFov = curW.id === 'sniper' ? 18 : 48;
      }
      if (Math.abs(game.camera.fov - targetFov) > 0.2) {
        game.camera.fov += (targetFov - game.camera.fov) * 10 * dt;
        game.camera.updateProjectionMatrix();
      }
      return;
    }

    if (game.fpsRig) game.fpsRig.visible = false;

    const dist = inCar ? (10.5 + Math.abs(p.vehicle.speed) * 0.08) : 6.4;
    const heightOffset = inCar ? 3.2 : 2.1;

    if (inCar && Math.abs(p.vehicle.speed) > 8 && game.freeCamTimer <= 0) {
      const targetYaw = p.vehicle.rotY + Math.PI;
      let diff = targetYaw - game.camYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      game.camYaw += diff * 2.2 * dt;
    }

    const desiredX = p.x + Math.sin(game.camYaw) * Math.cos(game.camPitch) * dist;
    const desiredY = Math.max(1.4, p.y + heightOffset + Math.sin(game.camPitch) * dist);
    const desiredZ = p.z + Math.cos(game.camYaw) * Math.cos(game.camPitch) * dist;

    const rightX = Math.cos(game.camYaw);
    const rightZ = -Math.sin(game.camYaw);
    const shoulder = inCar ? 0 : 1.05;

    // Spring-arm obstacle check so camera never clips inside buildings!
    const pivotX = p.x + rightX * shoulder;
    const pivotY = p.y + (inCar ? 1.5 : 1.85);
    const pivotZ = p.z + rightZ * shoulder;
    const rawX = desiredX + rightX * shoulder;
    const rawZ = desiredZ + rightZ * shoulder;
    const toCamX = rawX - pivotX;
    const toCamY = desiredY - pivotY;
    const toCamZ = rawZ - pivotZ;
    const camDist = Math.hypot(toCamX, toCamY, toCamZ) || 1;
    const wallHit = GTA6.World.raycastBuildings(pivotX, pivotY, pivotZ, toCamX / camDist, toCamY / camDist, toCamZ / camDist, camDist);
    const safeFrac = wallHit < camDist ? Math.max(0.28, (wallHit - 0.6) / camDist) : 1.0;

    game.camShockY = inCar ? 0 : game.camShockY * Math.pow(0.02, dt);
    game.camTargetVec.set(
      pivotX + toCamX * safeFrac,
      Math.max(1.2, pivotY + toCamY * safeFrac + (inCar ? 0 : game.camShockY)),
      pivotZ + toCamZ * safeFrac
    );
    game.camPos.lerp(game.camTargetVec, Math.min(1, (inCar ? 22 : 14) * dt));

    let sx = 0, sy = 0;
    if (game.shake > 0 && !inCar) {
      sx = (Math.random() - 0.5) * game.shake * 1.8;
      sy = (Math.random() - 0.5) * game.shake * 1.8;
    }
    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 2.5);

    game.camera.position.set(game.camPos.x + sx, game.camPos.y + sy, game.camPos.z);
    game.camera.lookAt(pivotX, pivotY, pivotZ);

    let targetFov = inCar ? (62 + Math.min(16, Math.abs(p.vehicle.speed) * 0.24)) : 62;
    if (!inCar && game.rightDrag && curW.id === 'sniper') targetFov = 18;
    if (Math.abs(game.camera.fov - targetFov) > 0.2) {
      game.camera.fov += (targetFov - game.camera.fov) * 8 * dt;
      game.camera.updateProjectionMatrix();
    }
  }

  // --- HUD & Modals ---
  function updateHUD() {
    const p = game.player;
    document.getElementById('hpBar').style.width = `${Math.max(0, (p.hp / p.maxHp) * 100)}%`;
    document.getElementById('armorBar').style.width = `${Math.max(0, (p.armor / p.maxArmor) * 100)}%`;
    document.getElementById('staminaBar').style.width = `${Math.max(0, p.stamina)}%`;
    document.getElementById('cashDisplay').textContent = `$${game.cash.toLocaleString()}`;

    const hh = String(Math.floor(game.hour)).padStart(2, '0');
    const mm = String(Math.floor((game.hour % 1) * 60)).padStart(2, '0');
    const weatherStr = game.isRaining ? 'ЛИВЕНЬ' : (game.hour >= 17 && game.hour < 21 ? 'ЗАКАТ' : (game.hour >= 21 || game.hour < 6 ? 'НОЧЬ' : 'ЯСНО'));
    document.getElementById('gameClock').textContent = `${hh}:${mm} • ${weatherStr}`;
    document.getElementById('phoneTime').textContent = `${hh}:${mm}`;
    document.getElementById('districtBadge').textContent = GTA6.World.getDistrict(p.x, p.z);

    // Wanted Stars (flashing red/blue when chased, blinking when evading!)
    const starsEl = document.getElementById('wantedStars');
    starsEl.classList.toggle('flashing', game.wantedLevel > 0 && !game.evadingPolice);
    starsEl.classList.toggle('evading', game.wantedLevel > 0 && game.evadingPolice);
    const stars = starsEl.querySelectorAll('.star');
    stars.forEach((el, idx) => el.classList.toggle('active', idx < game.wantedLevel));

    // Weapon Box
    const w = GTA6.Entities.WEAPONS[p.weaponIdx];
    document.getElementById('weaponIcon').textContent = w.icon;
    document.getElementById('weaponName').textContent = w.name;
    document.getElementById('weaponAmmo').textContent = p.reloadTimer > 0
      ? 'ПЕРЕЗАРЯДКА...'
      : (w.magSize === Infinity || game.infAmmo ? '∞' : `${w.magAmmo} | ${w.ammo}`);

    // Mission Panel
    const mInfo = GTA6.Missions.getHUDInfo(gameAPI);
    document.getElementById('missionTitle').textContent = mInfo.title;
    document.getElementById('missionDesc').textContent = mInfo.desc;

    // Speedometer & Interact Prompt
    const spdEl = document.getElementById('speedometer');
    const promptEl = document.getElementById('interactPrompt');
    const poi = getNearestPOI();
    if (p.vehicle) {
      spdEl.classList.remove('hidden');
      document.getElementById('speedVal').textContent = Math.round(Math.abs(p.vehicle.speed) * 3.1);
      const gearStr = p.vehicle.gear === -1 ? 'R' : (p.vehicle.gear === 0 ? 'N' : `D${p.vehicle.gear}`);
      document.getElementById('carName').textContent = `${p.vehicle.spec.name} • [${gearStr}]`;
      document.getElementById('carHpBar').style.width = `${Math.max(0, (p.vehicle.hp / p.vehicle.maxHp) * 100)}%`;
      if (game.fpsRig) game.fpsRig.visible = false;
      if (poi && poi.key === 'payNSpray') {
        promptEl.textContent = poi.label;
        promptEl.classList.remove('hidden');
      } else {
        promptEl.classList.add('hidden');
      }
    } else {
      spdEl.classList.add('hidden');
      const nearCar = game.vehicles.find(v => !v.dead && Math.hypot(v.x - p.x, v.z - p.z) < 5.5);
      if (poi) {
        promptEl.textContent = poi.label;
        promptEl.classList.remove('hidden');
      } else if (nearCar) {
        promptEl.textContent = `[F / E] Сесть в ${nearCar.spec.name}`;
        promptEl.classList.remove('hidden');
      } else {
        promptEl.classList.add('hidden');
      }
    }

    // Sniper Scope & Crosshair & Pointer Lock Hint
    const sniperZoom = !p.vehicle && w.id === 'sniper' && game.rightDrag && !isModalOpen() && !game.paused;
    document.getElementById('sniperScope').classList.toggle('hidden', !sniperZoom);

    // Mobile Joysticks visibility & Side Driving/Action button swap
    const mobEl = document.getElementById('mobileControls');
    const showMobileUI = !!(game.mobileEnabled && !isModalOpen() && !game.paused);
    document.body.classList.toggle('mobile-ui', showMobileUI);
    if (mobEl) {
      mobEl.classList.toggle('hidden', !showMobileUI);
      const inCar = !!p.vehicle;
      document.getElementById('touchCarPedals').classList.toggle('hidden', !inCar);
      document.getElementById('tBtnNitro').classList.toggle('hidden', !inCar);
      document.getElementById('joySteerHint').classList.toggle('hidden', !inCar);
      document.getElementById('tBtnEnterExit').textContent = inCar ? '🚪' : (poi ? (poi.key === 'stripClub' ? '👠' : '👉') : '🚗');
      document.getElementById('tBtnAction').textContent = inCar ? '📻' : '💨';
    }

    const locked = document.pointerLockElement === document.getElementById('gameCanvas');
    document.getElementById('crosshair').classList.toggle('hidden', (!!p.vehicle && w.id === 'fist') || isModalOpen() || game.paused);
    const lockHint = document.getElementById('lockHint');
    lockHint.textContent = game.pointerLockBlocked
      ? 'Двигай мышью для 3D-обзора • V — 1-е лицо • R — перезарядка/радио'
      : 'Двигай мышью или кликни для 3D-обзора • V — 1-е лицо';
    lockHint.classList.toggle('hidden', game.mobileEnabled || locked || isModalOpen() || game.paused);
  }

  function showBanner(title, sub) {
    document.getElementById('bannerTitle').textContent = title;
    document.getElementById('bannerSub').textContent = sub || '';
    document.getElementById('bigBanner').classList.remove('hidden');
    game.bannerTimer = 3.5;
  }

  function isModalOpen() {
    return ['weaponWheel', 'fullMapModal', 'phoneModal', 'shopModal', 'pauseModal', 'adminModal'].some(id => !document.getElementById(id).classList.contains('hidden'));
  }

  function closeAllModals() {
    let closed = false;
    ['weaponWheel', 'fullMapModal', 'phoneModal', 'shopModal', 'pauseModal', 'adminModal'].forEach(id => {
      const el = document.getElementById(id);
      if (!el.classList.contains('hidden')) {
        el.classList.add('hidden');
        closed = true;
      }
    });
    game.paused = false;
    game.keys = {};
    game.mouseDown = false;
    game.rightDrag = false;
    return closed;
  }

  function toggleAdmin(force) {
    const el = document.getElementById('adminModal');
    const open = force !== undefined ? force : el.classList.contains('hidden');
    closeAllModals();
    if (open) {
      releasePointerLock();
      document.getElementById('admGodBtn').textContent = `🛡️ Бессмертие: ${game.godMode ? 'ВКЛ' : 'ВЫКЛ'}`;
      document.getElementById('admGodBtn').classList.toggle('active', game.godMode);
      document.getElementById('admAmmoBtn').textContent = `♾️ Беск. патроны: ${game.infAmmo ? 'ВКЛ' : 'ВЫКЛ'}`;
      document.getElementById('admAmmoBtn').classList.toggle('active', game.infAmmo);
      document.getElementById('admAllyBtn').textContent = `🤝 Напарник-бот: ${game.allyBotActive ? 'ВКЛ' : 'ВЫКЛ'}`;
      document.getElementById('admAllyBtn').classList.toggle('active', game.allyBotActive);
      el.classList.remove('hidden');
    }
  }

  function toggleWeaponWheel(force) {
    const el = document.getElementById('weaponWheel');
    const open = force !== undefined ? force : el.classList.contains('hidden');
    closeAllModals();
    if (open) {
      releasePointerLock();
      const grid = document.getElementById('wheelGrid');
      grid.innerHTML = '';
      GTA6.Entities.WEAPONS.forEach((w, idx) => {
        const btn = document.createElement('button');
        btn.className = `wheel-slot ${idx === game.player.weaponIdx ? 'active' : ''} ${w.unlocked ? '' : 'locked'}`;
        btn.innerHTML = `<div class="slot-icon">${w.icon}</div><div class="slot-name">${w.name}</div><div class="slot-ammo">${w.unlocked ? (w.ammo === Infinity ? '∞' : w.ammo) : 'Купи в Ammu-Nation'}</div>`;
        btn.onclick = () => {
          if (w.unlocked) { selectWeapon(idx); toggleWeaponWheel(false); }
        };
        grid.appendChild(btn);
      });
      el.classList.remove('hidden');
    }
  }

  function toggleMap(force) {
    const el = document.getElementById('fullMapModal');
    const open = force !== undefined ? force : el.classList.contains('hidden');
    closeAllModals();
    if (open) {
      releasePointerLock();
      GTA6.Renderer.renderFullMap(game);
      el.classList.remove('hidden');
    }
  }

  function togglePhone(force) {
    const el = document.getElementById('phoneModal');
    const open = force !== undefined ? force : el.classList.contains('hidden');
    closeAllModals();
    if (open) {
      releasePointerLock();
      renderPhoneContent();
      el.classList.remove('hidden');
    }
  }

  function switchPhoneTab(tab) {
    game.phoneTab = tab;
    document.querySelectorAll('.phone-tabs .tab-btn').forEach((b, i) => {
      b.classList.toggle('active', (i === 0 && tab === 'missions') || (i === 1 && tab === 'gigs') || (i === 2 && tab === 'profile'));
    });
    renderPhoneContent();
  }

  function renderPhoneContent() {
    const box = document.getElementById('phoneContent');
    box.innerHTML = '';
    const done = GTA6.Missions.getCompletedIds();

    if (game.phoneTab === 'missions') {
      GTA6.Missions.STORY.forEach(m => {
        const isDone = done.includes(m.id);
        const div = document.createElement('div');
        div.className = 'phone-item';
        div.innerHTML = `
          <h4>${isDone ? '✅ ' : ''}${m.title}</h4>
          <p>${m.desc} (Награда: $${m.reward.toLocaleString()})</p>
          <button class="btn-primary small" style="padding:7px 12px;font-size:11px;" onclick="GTA6.startMissionFromPhone(${m.id})">${isDone ? 'Переиграть' : 'Начать миссию'}</button>
        `;
        box.appendChild(div);
      });
    } else if (game.phoneTab === 'gigs') {
      box.innerHTML = `
        <div class="phone-item">
          <h4>🏎️ Уличная гонка Vice Circuit</h4>
          <p>Проедь 8 чекпоинтов по городу на время. Награда: $3,500.</p>
          <button class="btn-primary small" style="padding:7px 12px;font-size:11px;" onclick="GTA6.startGig('race')">Запустить гонку</button>
        </div>
        <div class="phone-item">
          <h4>🎯 Охота за бандой</h4>
          <p>Найди и ликвидируй вооружённую группу бандитов. Награда: $2,200.</p>
          <button class="btn-primary small" style="padding:7px 12px;font-size:11px;" onclick="GTA6.startGig('vigilante')">Взять заказ</button>
        </div>
      `;
    } else {
      const cfg = getCharConfig(game.selectedChar);
      box.innerHTML = `
        <div class="phone-item">
          <h4>Активный герой: ${cfg.name}</h4>
          <p>Наличные: $${game.cash.toLocaleString()} • Пройдено миссий: ${done.length}/${GTA6.Missions.STORY.length}</p>
          <button class="btn-secondary small" onclick="GTA6.switchHeroInGame()">Сменить на ${game.selectedChar === 'lucia' ? 'Джейсона' : 'Люсию'}</button>
        </div>
        <div class="phone-item">
          <h4>Сохранение</h4>
          <p>Сохранить текущий прогресс, деньги и арсенал в браузере.</p>
          <button class="btn-primary small" style="padding:7px 12px;font-size:11px;" onclick="GTA6.saveGame(true)">Сохранить</button>
        </div>
      `;
    }
  }

  function openAmmuNation() {
    closeAllModals();
    releasePointerLock();
    document.getElementById('shopTitle').textContent = 'AMMU-NATION • Вайс-Сити';
    document.getElementById('shopCash').textContent = `$${game.cash.toLocaleString()}`;
    const grid = document.getElementById('shopItems');
    grid.innerHTML = '';

    // Armor item
    const armDiv = document.createElement('div');
    armDiv.className = 'shop-item';
    armDiv.innerHTML = `
      <div><h4>🛡️ Бронежилет</h4><p>Полностью восстанавливает броню</p></div>
      <button class="btn-primary small" style="padding:8px 12px;font-size:11px;" onclick="GTA6.buyArmor()">$400</button>
    `;
    grid.appendChild(armDiv);

    GTA6.Entities.WEAPONS.forEach((w, idx) => {
      if (w.id === 'fist' || w.id === 'knife') return;
      const div = document.createElement('div');
      div.className = 'shop-item';
      const price = w.unlocked ? 250 : w.price;
      const label = w.unlocked ? `Патроны ($${price})` : `Купить ($${price})`;
      div.innerHTML = `
        <div><h4>${w.icon} ${w.name}</h4><p>${w.unlocked ? `Боезапас: ${w.magAmmo}+${w.ammo}/${w.maxAmmo}` : 'Открыть новое оружие'}</p></div>
        <button class="btn-primary small" style="padding:8px 12px;font-size:11px;" onclick="GTA6.buyWeapon(${idx})">${label}</button>
      `;
      grid.appendChild(div);
    });
    document.getElementById('shopModal').classList.remove('hidden');
  }

  function openStripClub() {
    closeAllModals();
    releasePointerLock();
    document.getElementById('shopTitle').textContent = '👠 КЛУБ «КАБЛУК» • VIP LOUNGE';
    document.getElementById('shopCash').textContent = `$${game.cash.toLocaleString()}`;
    const grid = document.getElementById('shopItems');
    grid.innerHTML = `
      <div class="shop-item">
        <div><h4>💸 Бросить деньги на сцену ($50)</h4><p>Неоновый дождь у шеста • +30 Стамина и +15 Броня</p></div>
        <button class="btn-primary small" style="padding:9px 12px;font-size:11px;" onclick="GTA6.clubAction('tip')">Кинуть $50</button>
      </div>
      <div class="shop-item">
        <div><h4>💃 VIP-танец у сцены ($250)</h4><p>Приват-шоу • Восстанавливает HP и Броню до 100%</p></div>
        <button class="btn-primary small" style="padding:9px 12px;font-size:11px;" onclick="GTA6.clubAction('vip')">Заказать $250</button>
      </div>
      <div class="shop-item">
        <div><h4>🍸 Коктейль «Vice Sunset» ($40)</h4><p>Фирменный бар • +45 HP и полная Стамина</p></div>
        <button class="btn-secondary small" style="padding:9px 12px;font-size:11px;" onclick="GTA6.clubAction('drink')">Выпить $40</button>
      </div>
      <div class="shop-item">
        <div><h4>👑 Статус VIP-гостя ($500)</h4><p>Усиливает максимальную броню до 150 и даёт полный заряд</p></div>
        <button class="btn-online small" style="padding:9px 12px;font-size:11px;" onclick="GTA6.clubAction('vipPass')">VIP $500</button>
      </div>
    `;
    document.getElementById('shopModal').classList.remove('hidden');
  }

  function openSafeHouse() {
    closeAllModals();
    releasePointerLock();
    game.player.hp = game.player.maxHp;
    saveGame(false);
    document.getElementById('shopTitle').textContent = 'УБЕЖИЩЕ OCEAN VIEW';
    document.getElementById('shopCash').textContent = `$${game.cash.toLocaleString()}`;
    const grid = document.getElementById('shopItems');
    grid.innerHTML = `
      <div class="shop-item">
        <div><h4>❤️ Здоровье восстановлено</h4><p>Прогресс автоматически сохранён</p></div>
        <button class="btn-secondary small" onclick="GTA6.closeShop()">Отлично</button>
      </div>
      <div class="shop-item">
        <div><h4>🔄 Сменить героя</h4><p>Переключиться между Люсией и Джейсоном</p></div>
        <button class="btn-primary small" style="padding:8px 12px;font-size:11px;" onclick="GTA6.switchHeroInGame();GTA6.closeShop();">Переключить</button>
      </div>
    `;
    document.getElementById('shopModal').classList.remove('hidden');
  }

  function openStripClub() {
    closeAllModals();
    releasePointerLock();
    document.getElementById('shopTitle').textContent = '👠 КЛУБ «КАБЛУК» • VIP LOUNGE';
    document.getElementById('shopCash').textContent = `$${game.cash.toLocaleString()}`;
    const grid = document.getElementById('shopItems');
    grid.innerHTML = `
      <div class="shop-item">
        <div><h4>💸 Бросить деньги на сцену ($50)</h4><p>Неоновый дождь у шеста • +30 Стамина и +15 Броня</p></div>
        <button class="btn-primary small" style="padding:9px 12px;font-size:11px;" onclick="GTA6.clubAction('tip')">Кинуть $50</button>
      </div>
      <div class="shop-item">
        <div><h4>💃 VIP-танец у сцены ($250)</h4><p>Приват-шоу • Восстанавливает HP и Броню до 100%</p></div>
        <button class="btn-primary small" style="padding:9px 12px;font-size:11px;" onclick="GTA6.clubAction('vip')">Заказать $250</button>
      </div>
      <div class="shop-item">
        <div><h4>🍸 Коктейль «Vice Sunset» ($40)</h4><p>Фирменный бар • +45 HP и полная Стамина</p></div>
        <button class="btn-secondary small" style="padding:9px 12px;font-size:11px;" onclick="GTA6.clubAction('drink')">Выпить $40</button>
      </div>
      <div class="shop-item">
        <div><h4>👑 Статус VIP-гостя ($500)</h4><p>Усиливает максимальную броню до 150 и даёт полный заряд</p></div>
        <button class="btn-online small" style="padding:9px 12px;font-size:11px;" onclick="GTA6.clubAction('vipPass')">VIP $500</button>
      </div>
    `;
    document.getElementById('shopModal').classList.remove('hidden');
  }

  function togglePause(force) {
    const el = document.getElementById('pauseModal');
    const open = force !== undefined ? force : el.classList.contains('hidden');
    closeAllModals();
    game.paused = open;
    if (open) {
      releasePointerLock();
      document.getElementById('muteLabel').textContent = GTA6.Audio.isMuted() ? 'ВЫКЛ' : 'ВКЛ';
      el.classList.remove('hidden');
    }
  }

  // --- Save / Load / Menu ---
  function saveGame(notify) {
    const payload = {
      selectedChar: game.selectedChar,
      cash: game.cash,
      weapons: GTA6.Entities.WEAPONS.map(w => ({
        id: w.id,
        unlocked: w.unlocked,
        magAmmo: w.magAmmo === Infinity ? 'inf' : w.magAmmo,
        ammo: w.ammo === Infinity ? 'inf' : w.ammo
      })),
      completedMissions: GTA6.Missions.getCompletedIds()
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    if (notify) showBanner('ИГРА СОХРАНЕНА', 'Прогресс записан локально');
    checkContinueButton();
  }

  function checkContinueButton() {
    const hasSave = !!localStorage.getItem(SAVE_KEY);
    document.getElementById('btnContinue').classList.toggle('hidden', !hasSave);
  }

  function loadGame() {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    try {
      const data = JSON.parse(raw);
      game.selectedChar = data.selectedChar || 'lucia';
      game.cash = typeof data.cash === 'number' ? data.cash : 2500;
      if (Array.isArray(data.weapons)) {
        data.weapons.forEach(sw => {
          const w = GTA6.Entities.WEAPONS.find(x => x.id === sw.id);
          if (w) {
            w.unlocked = !!sw.unlocked;
            w.ammo = sw.ammo === 'inf' ? Infinity : sw.ammo;
            w.magAmmo = sw.magAmmo === 'inf' ? Infinity : (typeof sw.magAmmo === 'number' ? sw.magAmmo : w.magSize);
          }
        });
      }
      GTA6.Missions.setCompletedIds(data.completedMissions || []);
      return true;
    } catch (_) {
      return false;
    }
  }

  // Public API exposed on window.GTA6
  const gameAPI = {
    get player() { return game.player; },
    get wantedLevel() { return game.wantedLevel; },
    setWantedLevel,
    addCash,
    showBanner,
    spawnEnemies,
    missionEnemiesAlive: () => game.enemies.filter(e => e.missionTarget && e.alive).length,
    saveGame
  };

  Object.assign(window.GTA6, {
    selectCharacter(charId) {
      game.selectedChar = charId;
      document.querySelectorAll('.char-card').forEach(c => c.classList.toggle('selected', c.dataset.char === charId));
    },
    startOnlineGame() {
      this.startNewGame();
      const nickInput = document.getElementById('playerNick');
      const nick = nickInput ? nickInput.value.trim() : '';
      GTA6.Net.connect(nick, game.selectedChar, game.scene, {
        onWelcome(msg) {
          if (msg.spawn) {
            game.player.x = msg.spawn.x;
            game.player.z = msg.spawn.z;
            game.player.y = 0;
            game.camPos.set(msg.spawn.x + Math.sin(game.camYaw) * 7, 3.2, msg.spawn.z + Math.cos(game.camYaw) * 7);
          }
          showBanner('ОНЛАЙН-РЕЖИМ АКТИВЕН', `Ник: ${msg.nick} • Чат: клавиша T`);
        },
        onSelfDamaged(hp, armor) {
          game.player.hp = hp;
          game.player.armor = armor;
          game.shake = Math.max(game.shake, 0.35);
          if (hp <= 0) {
            if (game.player.vehicle) handleInteractOrVehicle();
            showBanner('ВЫ УБИТЫ', 'Возрождение через 3 сек...');
          }
        },
        onHitConfirm() {
          game.hitMarkerTimer = 0.14;
          document.getElementById('crosshair').classList.add('hit');
          GTA6.Audio.playHitmarker();
        },
        onKillReward(victimNick) {
          addCash(500);
          showBanner('УБИЙСТВО В PvP!', `${victimNick} • +$500`);
        },
        onSelfRespawn(x, z, hp, armor) {
          game.player.x = x;
          game.player.z = z;
          game.player.y = 0;
          game.player.hp = hp;
          game.player.armor = armor;
          game.player.reloadTimer = 0;
          game.player.enterAnim = null;
          game.camPos.set(x + Math.sin(game.camYaw) * 7, 3.2, z + Math.cos(game.camYaw) * 7);
          setWantedLevel(0);
          showBanner('ВОЗРОЖДЕНИЕ', 'Вы снова в игре');
        }
      });
    },
    startNewGame() {
      if (GTA6.Net) GTA6.Net.disconnect();
      GTA6.Audio.init();
      game.cash = 2500;
      game.wantedLevel = 0;
      game.firstPerson = false;
      game.player.x = 150; game.player.z = -165; game.player.y = 0;
      game.player.rotY = -Math.PI * 0.22;
      game.camYaw = Math.PI * 0.78;
      game.camPitch = 0.18;
      game.camPos.set(150 + Math.sin(game.camYaw) * 7, 3.2, -165 + Math.cos(game.camYaw) * 7);
      game.player.hp = 100; game.player.armor = 50;
      game.player.weaponIdx = 2; // Pistol
      game.player.reloadTimer = 0;
      game.player.enterAnim = null;
      game.player.vehicle = null;
      GTA6.Entities.WEAPONS.forEach((w, i) => {
        w.unlocked = true; // All 10 weapons unlocked at start!
        if (w.magSize === Infinity) {
          w.magAmmo = Infinity; w.ammo = Infinity;
        } else {
          w.magAmmo = w.magSize;
          w.ammo = Math.ceil(w.maxAmmo * 0.65);
        }
      });
      GTA6.Missions.setCompletedIds([]);
      GTA6.Missions.cancelActive();
      rebuildPlayerMesh();
      populateInitialWorld();
      document.getElementById('startScreen').classList.remove('active');
      document.getElementById('hud').classList.remove('hidden');
      game.started = true;
      showBanner('ДОБРО ПОЖАЛОВАТЬ В ЛЕОНИДУ', 'Открой телефон (Tab) для первой миссии!');
    },
    continueGame() {
      GTA6.Audio.init();
      loadGame();
      rebuildPlayerMesh();
      populateInitialWorld();
      document.getElementById('startScreen').classList.remove('active');
      document.getElementById('hud').classList.remove('hidden');
      game.started = true;
      showBanner('С ВОЗВРАЩЕНИЕМ В ВАЙС-СИТИ', '');
    },
    returnToMenu() {
      closeAllModals();
      releasePointerLock();
      GTA6.Audio.stopRadio();
      if (GTA6.Net) GTA6.Net.disconnect();
      game.started = false;
      document.getElementById('hud').classList.add('hidden');
      document.getElementById('startScreen').classList.add('active');
    },
    toggleWeaponWheel,
    toggleMap,
    togglePhone,
    switchPhoneTab,
    togglePause,
    toggleAdmin,
    toggleMobileControls() {
      game.mobileEnabled = !game.mobileEnabled;
      updateHUD();
      showBanner(game.mobileEnabled ? 'СЕНСОРНЫЕ ДЖОЙСТИКИ ВКЛ' : 'ДЖОЙСТИКИ ВЫКЛ', '');
    },
    adminAction(act) {
      if (act === 'god') game.godMode = !game.godMode;
      else if (act === 'infAmmo') game.infAmmo = !game.infAmmo;
      else if (act === 'ally') {
        game.allyBotActive = !game.allyBotActive;
        if (game.allyBotActive) {
          spawnAllyBot();
        } else {
          for (let i = game.bots.length - 1; i >= 0; i--) {
            if (game.bots[i].role === 'ally') {
              game.scene.remove(game.bots[i].mesh);
              game.bots.splice(i, 1);
            }
          }
        }
      }
      else if (act === 'heal') { game.player.hp = game.player.maxHp; game.player.armor = game.player.maxArmor; }
      else if (act === 'cash') addCash(50000);
      else if (act === 'clearWanted') setWantedLevel(0);
      else if (act === 'addWanted') setWantedLevel(Math.min(5, game.wantedLevel + 1));
      else if (act === 'timeSunset') { game.hour = 18.2; game.isRaining = false; }
      else if (act === 'timeDay') { game.hour = 13.0; game.isRaining = !game.isRaining; }
      toggleAdmin(true);
    },
    adminSpawnCar(type) {
      const p = game.player;
      const sx = p.x - Math.sin(game.camYaw) * 6.5;
      const sz = p.z - Math.cos(game.camYaw) * 6.5;
      const v = GTA6.Entities.createVehicle(game.scene, type, sx, sz, p.rotY);
      game.vehicles.push(v);
      toggleAdmin(false);
      showBanner('ТРАНСПОРТ ЗАСПАВНЕН', v.spec.name);
    },
    adminTeleport(poiKey) {
      const poi = GTA6.World.POIS[poiKey];
      if (!poi) return;
      if (game.player.vehicle) handleInteractOrVehicle();
      game.player.x = poi.x;
      game.player.z = poi.z;
      game.player.y = GTA6.World.getGroundHeight(poi.x, poi.z);
      game.camPos.set(poi.x + 6, game.player.y + 3, poi.z + 6);
      toggleAdmin(false);
      showBanner('ТЕЛЕПОРТ', poi.label);
    },
    closeShop() {
      document.getElementById('shopModal').classList.add('hidden');
    },
    clubAction(kind) {
      const p = game.player;
      if (kind === 'tip') {
        if (game.cash < 50) return showBanner('НЕДОСТАТОЧНО СРЕДСТВ', 'Нужно $50');
        game.cash -= 50;
        p.stamina = Math.min(100, p.stamina + 30);
        p.armor = Math.min(p.maxArmor, p.armor + 15);
        for (let i = 0; i < 16; i++) {
          GTA6.Renderer.spawnParticle(186 + (Math.random() - 0.5) * 4, 2.2 + Math.random(), -30 + (Math.random() - 0.5) * 5, i % 2 === 0 ? 0xff2a85 : 0x2ee58f, (Math.random() - 0.5) * 3, 2.2, (Math.random() - 0.5) * 3, 0.9, 0.28);
        }
        GTA6.Audio.playPickup();
        showBanner('КЛУБ «КАБЛУК»', 'Сцена зажглась! +30 Стамина и +15 Броня');
      } else if (kind === 'vip') {
        if (game.cash < 250) return showBanner('НЕДОСТАТОЧНО СРЕДСТВ', 'Нужно $250');
        game.cash -= 250;
        p.hp = p.maxHp;
        p.armor = p.maxArmor;
        for (let i = 0; i < 20; i++) {
          GTA6.Renderer.spawnParticle(185 + (Math.random() - 0.5) * 5, 2.5, -30 + (Math.random() - 0.5) * 6, 0xff2a85, (Math.random() - 0.5) * 4, 2.8, (Math.random() - 0.5) * 4, 1.1, 0.32);
        }
        GTA6.Audio.playPickup();
        document.getElementById('shopModal').classList.add('hidden');
        showBanner('VIP-ТАНЕЦ', 'Полное восстановление HP и Брони!');
      } else if (kind === 'drink') {
        if (game.cash < 40) return showBanner('НЕДОСТАТОЧНО СРЕДСТВ', 'Нужно $40');
        game.cash -= 40;
        p.hp = Math.min(p.maxHp, p.hp + 45);
        p.stamina = 100;
        GTA6.Audio.playPickup();
        showBanner('БАР «КАБЛУК»', '+45 HP и полная Стамина!');
      } else if (kind === 'vipPass') {
        if (game.cash < 500) return showBanner('НЕДОСТАТОЧНО СРЕДСТВ', 'Нужно $500');
        game.cash -= 500;
        p.maxArmor = Math.max(p.maxArmor, 150);
        p.armor = p.maxArmor;
        GTA6.Audio.playPickup();
        showBanner('VIP-ГОСТЬ', 'Макс. броня увеличена до 150!');
      }
      if (kind !== 'vip') openStripClub();
      updateHUD();
    },
    toggleMute() {
      GTA6.Audio.setMuted(!GTA6.Audio.isMuted());
      document.getElementById('muteLabel').textContent = GTA6.Audio.isMuted() ? 'ВЫКЛ' : 'ВКЛ';
    },
    saveGame,
    startMissionFromPhone(id) {
      togglePhone(false);
      GTA6.Missions.startStoryMission(id, gameAPI);
    },
    startGig(kind) {
      togglePhone(false);
      if (kind === 'race') GTA6.Missions.startStreetRace(gameAPI);
      else GTA6.Missions.startVigilante(gameAPI);
    },
    switchHeroInGame() {
      game.selectedChar = game.selectedChar === 'lucia' ? 'jason' : 'lucia';
      rebuildPlayerMesh();
      renderPhoneContent();
      showBanner('ПЕРСОНАЖ СМЕНЁН', `Теперь вы играете за: ${getCharConfig(game.selectedChar).name}`);
    },
    buyArmor() {
      if (game.cash < 400) return showBanner('НЕДОСТАТОЧНО СРЕДСТВ', '');
      game.cash -= 400;
      game.player.armor = game.player.maxArmor;
      GTA6.Audio.playPickup();
      openAmmuNation();
    },
    buyWeapon(idx) {
      const w = GTA6.Entities.WEAPONS[idx];
      const cost = w.unlocked ? 250 : w.price;
      if (game.cash < cost) return showBanner('НЕДОСТАТОЧНО СРЕДСТВ', '');
      game.cash -= cost;
      if (!w.unlocked) {
        w.unlocked = true;
        w.magAmmo = w.magSize;
        w.ammo = Math.ceil(w.maxAmmo * 0.5);
      } else {
        w.ammo = Math.min(w.maxAmmo, w.ammo + Math.ceil(w.maxAmmo * 0.4));
      }
      selectWeapon(idx);
      GTA6.Audio.playPickup();
      openAmmuNation();
    }
  });

  window.addEventListener('DOMContentLoaded', initThreeWorld);
})();
