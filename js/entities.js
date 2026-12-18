window.GTA6 = window.GTA6 || {};

GTA6.Entities = (function () {
  const WEAPONS = [
    { id: 'fist', name: 'Кулаки', icon: '👊', damage: 28, range: 3.4, fireRate: 0.36, spread: 0, pellets: 1, speed: 0, magSize: Infinity, magAmmo: Infinity, ammo: Infinity, maxAmmo: Infinity, reloadTime: 0, recoil: 0.04, unlocked: true, price: 0 },
    { id: 'knife', name: 'Тактический нож', icon: '🔪', damage: 55, range: 3.8, fireRate: 0.32, spread: 0, pellets: 1, speed: 0, magSize: Infinity, magAmmo: Infinity, ammo: Infinity, maxAmmo: Infinity, reloadTime: 0, recoil: 0.06, unlocked: true, price: 0 },
    { id: 'pistol', name: 'Пистолет Vice-9mm', icon: '🔫', damage: 32, range: 95, fireRate: 0.25, spread: 0.022, pellets: 1, speed: 190, magSize: 15, magAmmo: 15, ammo: 120, maxAmmo: 210, reloadTime: 1.15, recoil: 0.08, unlocked: true, price: 0 },
    { id: 'deagle', name: 'Desert Eagle .50', icon: '🦅', damage: 64, range: 115, fireRate: 0.44, spread: 0.016, pellets: 1, speed: 220, magSize: 7, magAmmo: 7, ammo: 56, maxAmmo: 98, reloadTime: 1.35, recoil: 0.16, unlocked: true, price: 950 },
    { id: 'silenced', name: 'Пистолет с глушителем', icon: '🤫', damage: 38, range: 105, fireRate: 0.22, spread: 0.008, pellets: 1, speed: 200, magSize: 12, magAmmo: 12, ammo: 84, maxAmmo: 168, reloadTime: 1.2, recoil: 0.05, unlocked: true, price: 1100, silent: true },
    { id: 'smg', name: 'ПП MP5-Neon', icon: '💥', damage: 21, range: 88, fireRate: 0.085, spread: 0.048, pellets: 1, speed: 200, magSize: 30, magAmmo: 30, ammo: 210, maxAmmo: 420, reloadTime: 1.45, recoil: 0.055, unlocked: true, price: 1600 },
    { id: 'shotgun', name: 'Помповый дробовик', icon: '🔥', damage: 22, range: 48, fireRate: 0.72, spread: 0.12, pellets: 8, speed: 165, magSize: 8, magAmmo: 8, ammo: 48, maxAmmo: 80, reloadTime: 1.65, recoil: 0.22, unlocked: true, price: 2200 },
    { id: 'rifle', name: 'Штурмовая M4A1', icon: '🎯', damage: 33, range: 145, fireRate: 0.105, spread: 0.024, pellets: 1, speed: 235, magSize: 30, magAmmo: 30, ammo: 210, maxAmmo: 360, reloadTime: 1.55, recoil: 0.075, unlocked: true, price: 3200 },
    { id: 'sniper', name: 'Снайперская винтовка', icon: '🔭', damage: 135, range: 260, fireRate: 1.05, spread: 0.002, pellets: 1, speed: 350, magSize: 5, magAmmo: 5, ammo: 30, maxAmmo: 50, reloadTime: 1.85, recoil: 0.28, unlocked: true, price: 4500 },
    { id: 'rpg', name: 'Гранатомёт РПГ-7', icon: '🚀', damage: 190, range: 160, fireRate: 1.2, spread: 0.008, pellets: 1, speed: 92, magSize: 1, magAmmo: 1, ammo: 10, maxAmmo: 14, reloadTime: 1.9, recoil: 0.32, unlocked: true, price: 6000 }
  ];

  // Truly distinct vehicle handling, suspension, grip, drift, mass, and gearboxes!
  const VEHICLE_SPECS = {
    cheetah: {
      name: 'Cheetah Neon (Суперкар)', maxSpeed: 74, accel: 46, brakePower: 68, turn: 2.75,
      grip: 8.5, driftGrip: 2.6, mass: 1350,
      suspStiffness: 92, suspDamp: 13, suspTravel: 0.16, pitchFactor: 0.0014, rollFactor: 0.075, gears: 6,
      hp: 170, w: 2.45, l: 5.05, h: 1.26, color: 0xff2a85, neon: 0x00f0ff, isBoat: false, isBike: false
    },
    muscle: {
      name: 'Sabre GT (Маслкар)', maxSpeed: 59, accel: 42, brakePower: 48, turn: 2.35,
      grip: 5.2, driftGrip: 1.45, mass: 1650,
      suspStiffness: 52, suspDamp: 8.0, suspTravel: 0.24, pitchFactor: 0.0024, rollFactor: 0.125, gears: 5,
      hp: 210, w: 2.38, l: 4.95, h: 1.38, color: 0xff7b00, neon: 0, isBoat: false, isBike: false
    },
    lowrider: {
      name: 'Voodoo Classic (Лоурайдер)', maxSpeed: 46, accel: 26, brakePower: 40, turn: 2.0,
      grip: 4.6, driftGrip: 1.8, mass: 1850,
      suspStiffness: 34, suspDamp: 5.2, suspTravel: 0.34, pitchFactor: 0.003, rollFactor: 0.15, gears: 4,
      hp: 200, w: 2.4, l: 5.3, h: 1.35, color: 0x9b3dff, neon: 0xff2a85, isBoat: false, isBike: false
    },
    police: {
      name: 'VCPD Cruiser (Перехватчик)', maxSpeed: 64, accel: 38, brakePower: 62, turn: 2.55,
      grip: 7.4, driftGrip: 2.2, mass: 1700,
      suspStiffness: 74, suspDamp: 11, suspTravel: 0.2, pitchFactor: 0.0018, rollFactor: 0.09, gears: 5,
      hp: 220, w: 2.42, l: 5.05, h: 1.42, color: 0x161b29, neon: 0, isBoat: false, isBike: false, isPolice: true
    },
    swat: {
      name: 'SWAT Enforcer (Броневик)', maxSpeed: 44, accel: 22, brakePower: 42, turn: 1.65,
      grip: 6.2, driftGrip: 2.4, mass: 4200,
      suspStiffness: 105, suspDamp: 16, suspTravel: 0.18, pitchFactor: 0.0012, rollFactor: 0.08, gears: 4,
      hp: 460, w: 2.85, l: 6.4, h: 2.15, color: 0x1f2937, neon: 0, isBoat: false, isBike: false, isPolice: true
    },
    bike: {
      name: 'PCJ-600 Sport (Мото)', maxSpeed: 76, accel: 54, brakePower: 64, turn: 3.3,
      grip: 9.2, driftGrip: 3.5, mass: 260,
      suspStiffness: 85, suspDamp: 12, suspTravel: 0.18, pitchFactor: 0.0022, rollFactor: 0.42, gears: 6,
      hp: 120, w: 1.0, l: 2.45, h: 1.15, color: 0x00f0ff, neon: 0x00f0ff, isBoat: false, isBike: true
    },
    boat: {
      name: 'Squalo Speedboat (Катер)', maxSpeed: 62, accel: 33, brakePower: 28, turn: 2.15,
      grip: 3.2, driftGrip: 1.5, mass: 1400,
      suspStiffness: 28, suspDamp: 4.5, suspTravel: 0.3, pitchFactor: 0.0028, rollFactor: 0.18, gears: 3,
      hp: 240, w: 2.8, l: 6.8, h: 1.5, color: 0xf4f7ff, neon: 0x00f0ff, isBoat: true, isBike: false
    }
  };

  // High-Polygon 10-Weapon 3D Models (Uses downloaded Kenney GLB models when loaded, with high-poly fallback)
  function createWeaponMesh(weaponId) {
    const g = new THREE.Group();
    if (weaponId === 'fist') return g;

    if (GTA6.Models) {
      const glbWeapon = GTA6.Models.cloneWeapon(weaponId);
      if (glbWeapon) {
        g.add(glbWeapon);
        g.userData.magMesh = glbWeapon;
        return g;
      }
    }

    const gunMetal = new THREE.MeshStandardMaterial({ color: 0x202532, metalness: 0.78, roughness: 0.28 });
    const darkPolymer = new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.8 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xd8e1eb, metalness: 0.92, roughness: 0.16 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a4824, roughness: 0.7 });
    const sightGlow = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    let magMesh = null;

    if (weaponId === 'fist') return g;

    if (weaponId === 'knife') {
      const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.03, 12), chrome);
      pommel.position.y = -0.07;
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.12, 12), darkPolymer);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.04), chrome);
      guard.position.y = 0.06;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.22, 0.045), chrome);
      blade.position.set(0, 0.17, 0.008);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.08, 4), chrome);
      tip.scale.set(0.4, 1, 1);
      tip.position.set(0, 0.31, 0.008);
      g.add(pommel, hilt, guard, blade, tip);
      g.rotation.x = Math.PI / 2.2;
      return g;
    }

    if (weaponId === 'pistol' || weaponId === 'silenced' || weaponId === 'deagle') {
      const isDeagle = weaponId === 'deagle';
      const frame = new THREE.Mesh(new THREE.BoxGeometry(isDeagle ? 0.064 : 0.052, 0.042, isDeagle ? 0.3 : 0.24), darkPolymer);
      frame.position.set(0, 0.04, 0.08);
      const slide = new THREE.Mesh(new THREE.BoxGeometry(isDeagle ? 0.068 : 0.055, 0.048, isDeagle ? 0.32 : 0.25), isDeagle ? chrome : gunMetal);
      slide.position.set(0, 0.082, 0.08);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, isDeagle ? 0.34 : 0.26, 12), chrome);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.08, 0.09);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.065), darkPolymer);
      grip.position.set(0, -0.03, -0.01);
      grip.rotation.x = 0.22;
      const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 6, 12), darkPolymer);
      triggerGuard.rotation.y = Math.PI / 2;
      triggerGuard.position.set(0, 0.015, 0.06);
      const sight = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.016, 0.015), sightGlow);
      sight.position.set(0, 0.11, -0.02);
      magMesh = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.13, 0.05), gunMetal);
      magMesh.position.set(0, -0.05, -0.015);
      g.add(frame, slide, barrel, grip, triggerGuard, sight, magMesh);
      if (weaponId === 'silenced') {
        const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 14), darkPolymer);
        sup.rotation.x = Math.PI / 2;
        sup.position.set(0, 0.08, 0.31);
        g.add(sup);
      }
    } else if (weaponId === 'smg') {
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.095, 0.36), gunMetal);
      receiver.position.set(0, 0.07, 0.1);
      const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.18, 14), darkPolymer);
      shroud.rotation.x = Math.PI / 2;
      shroud.position.set(0, 0.07, 0.32);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 12), chrome);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.075, 0.38);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.22), darkPolymer);
      stock.position.set(0, 0.07, -0.16);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.13, 0.06), darkPolymer);
      grip.position.set(0, -0.03, -0.01);
      grip.rotation.x = 0.2;
      const holo = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.07), darkPolymer);
      holo.position.set(0, 0.14, 0.1);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), sightGlow);
      dot.position.set(0, 0.145, 0.1);
      magMesh = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.21, 0.05), gunMetal);
      magMesh.position.set(0, -0.06, 0.17);
      magMesh.rotation.x = -0.22;
      g.add(receiver, shroud, barrel, stock, grip, holo, dot, magMesh);
    } else if (weaponId === 'shotgun') {
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.09, 0.36), gunMetal);
      receiver.position.set(0, 0.065, 0.1);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.1, 0.26), woodMat);
      stock.position.set(0, 0.025, -0.18);
      stock.rotation.x = -0.12;
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 14), gunMetal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.088, 0.44);
      const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 12), chrome);
      magTube.rotation.x = Math.PI / 2;
      magTube.position.set(0, 0.045, 0.4);
      const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 12), woodMat);
      pump.rotation.x = Math.PI / 2;
      pump.position.set(0, 0.045, 0.42);
      g.add(receiver, stock, barrel, magTube, pump);
      magMesh = pump;
    } else if (weaponId === 'rifle' || weaponId === 'sniper') {
      const isSniper = weaponId === 'sniper';
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.095, isSniper ? 0.48 : 0.38), gunMetal);
      receiver.position.set(0, 0.07, 0.12);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.022, isSniper ? 0.52 : 0.44), darkPolymer);
      rail.position.set(0, 0.125, 0.16);
      const handguard = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, isSniper ? 0.34 : 0.28, 14), darkPolymer);
      handguard.rotation.x = Math.PI / 2;
      handguard.position.set(0, 0.075, 0.4);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, isSniper ? 0.68 : 0.4, 14), chrome);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.075, isSniper ? 0.68 : 0.52);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.26), darkPolymer);
      stock.position.set(0, 0.045, -0.18);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.13, 0.06), darkPolymer);
      grip.position.set(0, -0.035, 0);
      grip.rotation.x = 0.2;
      magMesh = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.19, 0.068), gunMetal);
      magMesh.position.set(0, -0.06, 0.16);
      magMesh.rotation.x = -0.15;
      g.add(receiver, rail, handguard, barrel, stock, grip, magMesh);
      if (isSniper) {
        const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.3, 14), gunMetal);
        scopeTube.rotation.x = Math.PI / 2;
        scopeTube.position.set(0, 0.165, 0.14);
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.07, 14), gunMetal);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(0, 0.165, 0.29);
        const glass = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), sightGlow);
        glass.position.set(0, 0.165, 0.326);
        g.add(scopeTube, lens, glass);
      }
    } else if (weaponId === 'rpg') {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.94, 16), new THREE.MeshStandardMaterial({ color: 0x3b4d36, roughness: 0.55 }));
      tube.rotation.x = Math.PI / 2;
      tube.position.set(0, 0.08, 0.2);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.12, 16), woodMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.08, 0.12);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.06), darkPolymer);
      grip.position.set(0, -0.02, 0.1);
      const warhead = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 14), new THREE.MeshStandardMaterial({ color: 0xc83e2b, metalness: 0.3 }));
      cone.rotation.x = Math.PI / 2;
      cone.position.z = 0.1;
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.14, 12), gunMetal);
      tail.rotation.x = Math.PI / 2;
      tail.position.z = -0.08;
      warhead.add(cone, tail);
      warhead.position.set(0, 0.08, 0.72);
      g.add(tube, collar, grip, warhead);
      magMesh = warhead;
    }

    g.userData.magMesh = magMesh;
    return g;
  }

  // Stylish Modern GTA 6 Character Figure with Diverse Archetypes (dancer, bouncer, cop, tourist, beach_girl, gang, heroes)
  function createHumanoidMesh(opts = {}) {
    const group = new THREE.Group();
    const procRoot = new THREE.Group();
    group.add(procRoot);
    const arch = opts.archetype || (opts.ponytail ? 'lucia' : (opts.cap ? 'jason' : 'casual'));
    const defaultGlb = arch === 'dancer' ? 'dancer'
      : (arch === 'cop' || arch === 'bouncer') ? 'soldier'
      : (arch === 'tourist' || arch === 'beach_girl' || arch === 'gang') ? 'xbot'
      : null;
    const isFemale = !!(opts.ponytail || arch === 'dancer' || arch === 'beach_girl' || arch === 'lucia');
    const isDancer = arch === 'dancer';
    const isBouncer = arch === 'bouncer';
    const isCop = arch === 'cop';
    const isTourist = arch === 'tourist';
    const isGang = arch === 'gang';

    const skinMat = new THREE.MeshStandardMaterial({ color: opts.skin || (isFemale ? 0xd9a17c : 0xe4b592), roughness: 0.62 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: opts.shirt || (isCop ? 0x1d3b72 : (isBouncer ? 0x14161e : 0xff2a85)), roughness: 0.50 });
    const innerTeeMat = new THREE.MeshStandardMaterial({ color: isBouncer ? 0xf8fafc : (isDancer ? (opts.shirt || 0xff2a85) : (isFemale ? 0x161224 : 0xf1f5f9)), roughness: 0.72 });
    const jacketMat = new THREE.MeshStandardMaterial({ color: opts.jacket || opts.shirt || (isCop ? 0x1d3b72 : (isBouncer ? 0x12141c : 0xff2a85)), roughness: 0.45, metalness: 0.12 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: opts.pants || (isCop ? 0x112040 : (isBouncer ? 0x11131a : 0x1d2b4e)), roughness: 0.76 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: isDancer ? (opts.shirt || 0xff2a85) : (isFemale ? 0xff4d94 : 0x181b24), roughness: 0.65 });
    const soleMat = new THREE.MeshStandardMaterial({ color: isDancer ? 0x121218 : 0xf8fafc, roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: opts.hair || 0x1e1512, roughness: 0.75 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd000, metalness: 0.85, roughness: 0.25 });

    if (isBouncer) procRoot.scale.set(1.12, 1.07, 1.12);
    else if (isDancer || arch === 'beach_girl') procRoot.scale.set(0.95, 0.98, 0.95);

    const bodyPivot = new THREE.Group();
    procRoot.add(bodyPivot);

    // Contoured Pelvis / Skirt / Shorts + Belt
    const hipW = isFemale ? 0.27 : 0.29;
    const pelvis = new THREE.Mesh(
      isDancer || arch === 'beach_girl'
        ? new THREE.CylinderGeometry(hipW * 0.95, hipW * 1.16, 0.27, 12)
        : new THREE.CylinderGeometry(hipW * 0.96, hipW, 0.25, 12),
      isDancer ? shirtMat : pantsMat
    );
    pelvis.scale.set(1.22, 1, 0.78);
    pelvis.position.y = 0.96;
    pelvis.castShadow = !opts.noShadow;
    bodyPivot.add(pelvis);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(hipW, hipW, 0.065, 12), new THREE.MeshStandardMaterial({ color: 0x14141c }));
    belt.scale.set(1.24, 1, 0.8);
    belt.position.y = 1.09;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.04), goldMat);
    buckle.position.set(0, 1.09, hipW * 0.82);
    bodyPivot.add(belt, buckle);

    // Layered Torso
    const chestW = isFemale ? 0.27 : 0.35;
    const waistW = isFemale ? 0.21 : 0.27;
    const innerTorso = new THREE.Mesh(
      new THREE.CylinderGeometry(chestW * 0.92, waistW * 0.96, isDancer ? 0.42 : 0.74, 12),
      isDancer ? skinMat : innerTeeMat
    );
    innerTorso.scale.set(1.16, 1, 0.74);
    innerTorso.position.y = isDancer ? 1.62 : 1.48;
    bodyPivot.add(innerTorso);

    if (isDancer) {
      // Exposed midriff + sparkly neon top + necklace!
      const midriff = new THREE.Mesh(new THREE.CylinderGeometry(waistW * 0.98, waistW * 0.96, 0.34, 12), skinMat);
      midriff.scale.set(1.12, 1, 0.72);
      midriff.position.y = 1.28;
      const topBand = new THREE.Mesh(new THREE.CylinderGeometry(chestW * 0.96, chestW * 0.88, 0.24, 12), shirtMat);
      topBand.scale.set(1.18, 1, 0.78);
      topBand.position.y = 1.66;
      const choker = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 6, 12), goldMat);
      choker.rotation.x = Math.PI / 2;
      choker.position.y = 1.88;
      bodyPivot.add(midriff, topBand, choker);
    } else if (arch === 'beach_girl') {
      const crop = new THREE.Mesh(new THREE.CylinderGeometry(chestW * 0.96, chestW * 0.90, 0.34, 12), shirtMat);
      crop.scale.set(1.18, 1, 0.78);
      crop.position.y = 1.62;
      const belly = new THREE.Mesh(new THREE.CylinderGeometry(waistW * 0.96, waistW * 0.98, 0.38, 12), skinMat);
      belly.scale.set(1.12, 1, 0.72);
      belly.position.y = 1.28;
      bodyPivot.add(crop, belly);
    } else if (isCop) {
      const vest = new THREE.Mesh(new THREE.CylinderGeometry(chestW * 0.98, waistW * 1.02, 0.68, 12), shirtMat);
      vest.scale.set(1.18, 1, 0.78);
      vest.position.y = 1.48;
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.03), goldMat);
      badge.position.set(0.13, 1.66, chestW * 0.75);
      bodyPivot.add(vest, badge);
    } else {
      // Open Jacket Panels (Lucia, Jason, Bouncer, Tourist, Gang)
      [-0.14, 0.14].forEach(jx => {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.22 : 0.26, isFemale ? 0.56 : 0.70, 0.34), jacketMat);
        panel.position.set(jx, isFemale ? 1.56 : 1.49, -0.01);
        panel.castShadow = !opts.noShadow;
        bodyPivot.add(panel);
      });
      if (isBouncer) {
        const tie = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.04), new THREE.MeshStandardMaterial({ color: 0x0b0c10 }));
        tie.position.set(0, 1.54, chestW * 0.74);
        bodyPivot.add(tie);
      } else if (isGang) {
        const chain = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 6, 14), goldMat);
        chain.rotation.x = Math.PI / 2.2;
        chain.position.set(0, 1.76, 0.06);
        bodyPivot.add(chain);
      }
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.042, 8, 12), jacketMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 1.85;
      bodyPivot.add(collar);
    }

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 10), skinMat);
    neck.position.y = 1.93;
    bodyPivot.add(neck);

    // Sculpted Head Group
    const headGroup = new THREE.Group();
    headGroup.position.y = 2.17;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), skinMat);
    head.scale.set(0.90, 1.08, 0.95);
    head.castShadow = !opts.noShadow;
    headGroup.add(head);

    if (opts.sunglasses || isBouncer || isTourist) {
      const shades = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.07), new THREE.MeshStandardMaterial({ color: 0x09090e, metalness: 0.88, roughness: 0.12 }));
      shades.position.set(0, 0.03, 0.18);
      headGroup.add(shades);
    } else {
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x16141e });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeMat);
      eyeL.position.set(-0.068, 0.03, 0.185);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.068;
      headGroup.add(eyeL, eyeR);
    }

    const hairDome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hairDome.position.y = 0.035;
    headGroup.add(hairDome);

    if (isDancer || arch === 'beach_girl') {
      // Long flowing hair curtain down shoulders
      const longHair = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.44, 12, 1, false, Math.PI * 0.5, Math.PI), hairMat);
      longHair.position.set(0, -0.10, -0.04);
      headGroup.add(longHair);
    } else if (opts.ponytail) {
      const pony = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.035, 0.48, 10), hairMat);
      pony.position.set(0, -0.05, -0.22);
      pony.rotation.x = 0.42;
      const scrunch = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 10), shirtMat);
      scrunch.position.set(0, 0.12, -0.18);
      headGroup.add(pony, scrunch);
    } else if (isCop) {
      const capMat = new THREE.MeshStandardMaterial({ color: 0x13274d, roughness: 0.45 });
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.21, 0.14, 12), capMat);
      crown.position.y = 0.14;
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.03, 12, 1, false, -0.7, 1.4), new THREE.MeshStandardMaterial({ color: 0x0b0e14 }));
      brim.position.set(0, 0.08, 0.14);
      const badgeC = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.03), goldMat);
      badgeC.position.set(0, 0.15, 0.22);
      headGroup.add(crown, brim, badgeC);
    } else if (opts.cap || isGang) {
      const capMat = new THREE.MeshStandardMaterial({ color: isGang ? (opts.shirt || 0x1e293b) : 0x1e293b, roughness: 0.55 });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.225, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat);
      cap.position.y = 0.045;
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.035, 12, 1, false, -0.8, 1.6), new THREE.MeshStandardMaterial({ color: isGang ? 0xff2a85 : 0x00c6ff }));
      brim.position.set(0, 0.07, -0.14);
      headGroup.add(cap, brim);
    } else if (isTourist && Math.random() > 0.4) {
      const hatMat = new THREE.MeshStandardMaterial({ color: 0xe6cfa8, roughness: 0.85 });
      const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.03, 14), hatMat);
      hatBrim.position.y = 0.09;
      const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.14, 12), hatMat);
      hatTop.position.y = 0.16;
      headGroup.add(hatBrim, hatTop);
    }
    bodyPivot.add(headGroup);

    // Arms (Dancers & Beach Girls wear bare skin sleeves; others wear jacket/shirt sleeves)
    const bareArms = isDancer || arch === 'beach_girl' || isTourist;
    const upperArmMat = bareArms ? skinMat : jacketMat;
    function makeArm(sideX) {
      const shoulder = new THREE.Group();
      shoulder.position.set(sideX, 1.79, 0);
      const rArm = isFemale ? 0.078 : (isBouncer ? 0.115 : 0.10);
      const jointS = new THREE.Mesh(new THREE.SphereGeometry(rArm * 1.05, 10, 10), upperArmMat);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(rArm, rArm * 0.9, 0.34, 10), upperArmMat);
      upper.position.y = -0.17;
      upper.castShadow = !opts.noShadow;
      shoulder.add(jointS, upper);

      const elbow = new THREE.Group();
      elbow.position.y = -0.34;
      const jointE = new THREE.Mesh(new THREE.SphereGeometry(rArm * 0.82, 10, 10), skinMat);
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(rArm * 0.82, rArm * 0.68, 0.32, 10), skinMat);
      forearm.position.y = -0.16;
      forearm.castShadow = !opts.noShadow;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(rArm * 0.74, 10, 10), skinMat);
      hand.position.y = -0.34;
      if (isDancer) {
        const bangle = new THREE.Mesh(new THREE.TorusGeometry(rArm * 0.85, 0.015, 6, 10), goldMat);
        bangle.rotation.x = Math.PI / 2;
        bangle.position.y = -0.28;
        elbow.add(bangle);
      }
      elbow.add(jointE, forearm, hand);
      shoulder.add(elbow);
      bodyPivot.add(shoulder);
      return { shoulder, elbow, hand };
    }

    const ax = isFemale ? 0.37 : (isBouncer ? 0.49 : 0.45);
    const leftArm = makeArm(-ax);
    const rightArm = makeArm(ax);

    const weaponAnchor = new THREE.Group();
    weaponAnchor.position.set(0, -0.35, 0.06);
    rightArm.elbow.add(weaponAnchor);
    const currentWeaponMesh = createWeaponMesh(opts.defaultWeapon || 'pistol');
    weaponAnchor.add(currentWeaponMesh);

    // Legs (Bare legs for Dancer/Beach Girl/Tourist shorts, thigh-high boots for Dancer)
    const bareThigh = isDancer || arch === 'beach_girl';
    const bareShin = bareThigh || isTourist;
    function makeLeg(sideX, isRight) {
      const hip = new THREE.Group();
      hip.position.set(sideX, 0.90, 0);
      const rLeg = isFemale ? 0.114 : (isBouncer ? 0.145 : 0.135);
      const thighMat = bareThigh ? skinMat : pantsMat;
      const shinMat = isDancer ? shoeMat : (bareShin ? skinMat : pantsMat);

      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(rLeg, rLeg * 0.84, 0.43, 10), thighMat);
      thigh.position.y = -0.21;
      thigh.castShadow = !opts.noShadow;
      hip.add(thigh);

      if (isRight && !isDancer && !arch.startsWith('beach') && !isTourist) {
        const holster = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.14), new THREE.MeshStandardMaterial({ color: 0x16161e }));
        holster.position.set(rLeg * 0.95, -0.20, 0.02);
        hip.add(holster);
      }

      const knee = new THREE.Group();
      knee.position.y = -0.43;
      const jointK = new THREE.Mesh(new THREE.SphereGeometry(rLeg * 0.8, 10, 10), shinMat);
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(rLeg * 0.8, rLeg * 0.66, 0.40, 10), shinMat);
      shin.position.y = -0.20;
      shin.castShadow = !opts.noShadow;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.10, 0.30), shoeMat);
      shoe.position.set(0, -0.41, 0.05);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.31), soleMat);
      sole.position.set(0, -0.46, 0.05);
      knee.add(jointK, shin, shoe, sole);
      hip.add(knee);
      procRoot.add(hip);
      return { hip, knee };
    }

    const lx = isFemale ? 0.16 : 0.18;
    const leftLeg = makeLeg(-lx, false);
    const rightLeg = makeLeg(lx, true);

    group.userData = {
      procRoot,
      glbKey: opts.noGlb ? null : (opts.glbKey || defaultGlb),
      tintColor: opts.shirt || 0xff2a85,
      castShadow: !opts.noShadow,
      bodyPivot, headGroup,
      leftArm, rightArm,
      leftLeg, rightLeg,
      weaponAnchor,
      currentWeaponMesh,
      weaponId: opts.defaultWeapon || 'pistol',
      anim: { lHip: 0, rHip: 0, lKnee: 0, rKnee: 0, lShX: 0, lShY: 0, lElb: 0, rShX: 0, rShY: 0, rElb: 0, bodyY: 0, bodyX: 0, torsoY: 0 }
    };

    if (GTA6.Models && group.userData.glbKey && !opts.noGlb) {
      GTA6.Models.attachCharacterModel(group, group.userData.glbKey, group.userData.tintColor, { castShadow: !opts.noShadow });
    }
    return group;
  }

  function setHumanoidWeapon(mesh, weaponId) {
    const ud = mesh.userData;
    if (!ud || ud.weaponId === weaponId) return;
    ud.weaponId = weaponId;
    if (ud.currentWeaponMesh) ud.weaponAnchor.remove(ud.currentWeaponMesh);
    ud.currentWeaponMesh = createWeaponMesh(weaponId);
    ud.weaponAnchor.add(ud.currentWeaponMesh);
  }

  function damp(cur, target, rate = 0.24) {
    return cur + (target - cur) * rate;
  }

  function animateHumanoid(mesh, speed, time, weaponId, rolling, reloadProgress = 0, recoil = 0, dt = 0.016, distToCam = 0) {
    const ud = mesh.userData;
    if (!ud.leftLeg || !ud.anim) return;
    if (weaponId === 'dance') setHumanoidWeapon(mesh, 'fist');
    else if (weaponId) setHumanoidWeapon(mesh, weaponId);

    // Performance LOD: only run skeletal GLB animation when <= 55m from camera!
    if (ud.glbRoot && GTA6.Models) {
      if (distToCam <= 55) {
        ud.glbRoot.visible = true;
        if (ud.procRoot) ud.procRoot.visible = false;
        const animMode = weaponId === 'dance' ? 'dance' : (rolling ? 'roll' : (recoil > 0.35 ? 'shoot' : null));
        GTA6.Models.updateCharacterAnim(mesh, speed, dt, animMode);
        if (rolling) mesh.rotation.x += 0.34;
        else mesh.rotation.x = 0;
        return;
      } else {
        ud.glbRoot.visible = false;
        if (ud.procRoot) ud.procRoot.visible = true;
      }
    }

    if (rolling) {
      mesh.rotation.x += 0.34;
      return;
    } else {
      mesh.rotation.x = 0;
    }

    const a = ud.anim;
    if (weaponId === 'dance') {
      // Rhythmic Club Pole / Hip-Sway Dance Animation!
      const beat = time * 5.2;
      a.bodyY = damp(a.bodyY, Math.sin(beat * 2) * 0.06);
      a.bodyX = damp(a.bodyX, 0.08 + Math.sin(beat) * 0.08);
      a.torsoY = damp(a.torsoY, Math.sin(beat) * 0.38);
      a.lHip = damp(a.lHip, Math.sin(beat) * 0.32);
      a.rHip = damp(a.rHip, -Math.sin(beat) * 0.32);
      a.lKnee = damp(a.lKnee, Math.max(0, Math.cos(beat)) * 0.35);
      a.rKnee = damp(a.rKnee, Math.max(0, -Math.cos(beat)) * 0.35);
      a.lShX = damp(a.lShX, -2.1 + Math.sin(beat) * 0.4);
      a.rShX = damp(a.rShX, -2.1 - Math.sin(beat) * 0.4);
      a.lShY = damp(a.lShY, 0.35);
      a.rShY = damp(a.rShY, -0.35);
      a.lElb = damp(a.lElb, -0.65);
      a.rElb = damp(a.rElb, -0.65);
      ud.leftLeg.hip.rotation.x = a.lHip;
      ud.rightLeg.hip.rotation.x = a.rHip;
      ud.leftLeg.knee.rotation.x = a.lKnee;
      ud.rightLeg.knee.rotation.x = a.rKnee;
      ud.bodyPivot.position.y = a.bodyY;
      ud.bodyPivot.rotation.x = a.bodyX;
      ud.bodyPivot.rotation.y = a.torsoY;
      ud.leftArm.shoulder.rotation.set(a.lShX, a.lShY, 0);
      ud.leftArm.elbow.rotation.x = a.lElb;
      ud.rightArm.shoulder.rotation.set(a.rShX, a.rShY, 0);
      ud.rightArm.elbow.rotation.x = a.rElb;
      return;
    }

    const moving = speed > 0.4;
    const isSprint = speed > 10.5;
    const freq = isSprint ? 13.5 : 8.5;
    const phase = time * freq;

    let tLHip = 0, tRHip = 0, tLKnee = 0, tRKnee = 0, tBodyY = 0, tBodyX = 0, tTorsoY = 0;
    if (moving) {
      const amp = isSprint ? 0.78 : 0.52;
      tLHip = Math.sin(phase) * amp;
      tRHip = -Math.sin(phase) * amp;
      tLKnee = Math.max(0, -Math.cos(phase)) * (isSprint ? 0.95 : 0.62);
      tRKnee = Math.max(0, Math.cos(phase)) * (isSprint ? 0.95 : 0.62);
      tBodyY = Math.abs(Math.sin(phase)) * (isSprint ? 0.08 : 0.045);
      tBodyX = isSprint ? 0.14 : 0.04;
      tTorsoY = Math.cos(phase) * 0.08;
    } else {
      tBodyY = Math.sin(time * 2.2) * 0.022;
    }

    let tLShX = 0, tLShY = 0, tLElb = -0.2, tRShX = 0, tRShY = 0, tRElb = -0.2;
    const hasGun = weaponId && weaponId !== 'fist' && weaponId !== 'knife';
    const twoHanded = ['smg', 'shotgun', 'rifle', 'sniper', 'rpg'].includes(weaponId);

    if (reloadProgress > 0) {
      const rWave = Math.sin(reloadProgress * Math.PI);
      tRShX = -0.95 + rWave * 0.35;
      tRShY = -0.25;
      tRElb = -0.55;
      tLShX = -0.6 - rWave * 0.7;
      tLShY = 0.45 * rWave;
      tLElb = -0.8 - rWave * 0.5;
      if (ud.currentWeaponMesh && ud.currentWeaponMesh.userData.magMesh) {
        ud.currentWeaponMesh.userData.magMesh.position.y = -0.06 - rWave * 0.18;
      }
    } else if (hasGun) {
      tRShX = -Math.PI / 2 + 0.16 - recoil * 0.75;
      tRElb = -0.18 + recoil * 0.35;
      if (twoHanded) {
        tLShX = -Math.PI / 2 + 0.24 - recoil * 0.55;
        tLShY = 0.42;
        tLElb = -0.45;
      } else {
        tLShX = moving ? Math.sin(phase) * 0.5 : 0.06;
        tLElb = -0.28;
      }
      if (ud.currentWeaponMesh && ud.currentWeaponMesh.userData.magMesh) {
        ud.currentWeaponMesh.userData.magMesh.position.y = -0.06;
      }
    } else {
      const armSwing = moving ? Math.sin(phase) * 0.55 : 0;
      tLShX = armSwing;
      tLElb = moving ? -0.45 : -0.18;
      tRShX = -armSwing - recoil * 1.4;
      tRElb = moving ? -0.45 : -0.18;
    }

    a.lHip = damp(a.lHip, tLHip); a.rHip = damp(a.rHip, tRHip);
    a.lKnee = damp(a.lKnee, tLKnee); a.rKnee = damp(a.rKnee, tRKnee);
    a.bodyY = damp(a.bodyY, tBodyY); a.bodyX = damp(a.bodyX, tBodyX); a.torsoY = damp(a.torsoY, tTorsoY);
    a.lShX = damp(a.lShX, tLShX); a.lShY = damp(a.lShY, tLShY); a.lElb = damp(a.lElb, tLElb);
    a.rShX = damp(a.rShX, tRShX); a.rShY = damp(a.rShY, tRShY); a.rElb = damp(a.rElb, tRElb);

    ud.leftLeg.hip.rotation.x = a.lHip;
    ud.rightLeg.hip.rotation.x = a.rHip;
    ud.leftLeg.knee.rotation.x = a.lKnee;
    ud.rightLeg.knee.rotation.x = a.rKnee;
    ud.bodyPivot.position.y = a.bodyY;
    ud.bodyPivot.rotation.x = a.bodyX;
    ud.bodyPivot.rotation.y = a.torsoY;
    ud.leftArm.shoulder.rotation.set(a.lShX, a.lShY, 0);
    ud.leftArm.elbow.rotation.x = a.lElb;
    ud.rightArm.shoulder.rotation.set(a.rShX, a.rShY, 0);
    ud.rightArm.elbow.rotation.x = a.rElb;
  }

  function createFPSRig(skinColor = 0xe2b18d, sleeveColor = 0xff2a85) {
    const rig = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65 });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: sleeveColor, roughness: 0.58 });

    const rightGroup = new THREE.Group();
    rightGroup.position.set(0.28, -0.26, -0.45);
    const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.34, 12), sleeveMat);
    rSleeve.rotation.x = Math.PI / 2;
    rSleeve.position.set(0.04, -0.04, 0.2);
    const rForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, 0.26, 12), skinMat);
    rForearm.rotation.x = Math.PI / 2;
    rForearm.position.set(0.01, -0.01, 0.02);
    const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), skinMat);
    rHand.position.set(0, 0, -0.09);
    const weaponMount = new THREE.Group();
    weaponMount.position.set(0, 0.03, -0.14);
    weaponMount.rotation.y = Math.PI;
    rightGroup.add(rSleeve, rForearm, rHand, weaponMount);

    const leftGroup = new THREE.Group();
    leftGroup.position.set(-0.26, -0.28, -0.46);
    const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.34, 12), sleeveMat);
    lSleeve.rotation.x = Math.PI / 2;
    lSleeve.position.set(-0.05, -0.04, 0.2);
    const lForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, 0.28, 12), skinMat);
    lForearm.rotation.x = Math.PI / 2;
    lForearm.position.set(0.02, 0, 0.02);
    const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), skinMat);
    lHand.position.set(0.08, 0.02, -0.1);
    leftGroup.add(lSleeve, lForearm, lHand);

    rig.add(rightGroup, leftGroup);
    const wMesh = createWeaponMesh('pistol');
    weaponMount.add(wMesh);

    rig.userData = { rightGroup, leftGroup, weaponMount, currentWeaponMesh: wMesh, weaponId: 'pistol', sleeveMat };
    return rig;
  }

  function updateFPSRig(rig, weaponId, sleeveColor, speed, time, ads, recoil, reloadProgress) {
    const ud = rig.userData;
    if (ud.sleeveMat) ud.sleeveMat.color.setHex(sleeveColor);
    if (ud.weaponId !== weaponId) {
      ud.weaponId = weaponId;
      ud.weaponMount.remove(ud.currentWeaponMesh);
      ud.currentWeaponMesh = createWeaponMesh(weaponId);
      ud.weaponMount.add(ud.currentWeaponMesh);
    }

    const bobX = speed > 0.5 ? Math.cos(time * 9) * 0.014 : Math.cos(time * 1.8) * 0.003;
    const bobY = speed > 0.5 ? Math.abs(Math.sin(time * 9)) * 0.018 : Math.sin(time * 1.8) * 0.003;
    const targetX = ads ? 0.05 : 0.26;
    const targetY = ads ? -0.17 : -0.25;
    const targetZ = ads ? -0.36 : -0.45;

    if (reloadProgress > 0) {
      const rWave = Math.sin(reloadProgress * Math.PI);
      ud.rightGroup.position.set(targetX - 0.04 * rWave, targetY - 0.07 * rWave, targetZ);
      ud.rightGroup.rotation.set(-0.35 * rWave, 0, 0.45 * rWave);
      ud.leftGroup.visible = true;
      ud.leftGroup.position.set(-0.18 + 0.16 * rWave, -0.32 - 0.12 * Math.sin(reloadProgress * Math.PI * 2), -0.42);
      ud.leftGroup.rotation.set(0.4 * rWave, 0.4, 0);
      if (ud.currentWeaponMesh.userData.magMesh) ud.currentWeaponMesh.userData.magMesh.position.y = -0.06 - rWave * 0.22;
    } else {
      const isMelee = weaponId === 'fist' || weaponId === 'knife';
      const swingZ = isMelee ? -recoil * 0.24 : recoil * 0.14;
      const swingRotX = isMelee ? -recoil * 0.65 : recoil * 0.45;
      ud.rightGroup.position.set(targetX + bobX, targetY + bobY - recoil * 0.05, targetZ + swingZ);
      ud.rightGroup.rotation.set(swingRotX, isMelee ? recoil * 0.35 : 0, 0);
      const twoHanded = ['smg', 'shotgun', 'rifle', 'sniper', 'rpg'].includes(weaponId);
      ud.leftGroup.visible = twoHanded || weaponId === 'fist';
      ud.leftGroup.position.set((twoHanded ? -0.05 : -0.25) + bobX * 0.7, (ads ? -0.21 : -0.28) + bobY * 0.7, -0.44 + recoil * 0.1);
      ud.leftGroup.rotation.set(recoil * 0.25, twoHanded ? 0.38 : 0, 0);
      if (ud.currentWeaponMesh.userData.magMesh) ud.currentWeaponMesh.userData.magMesh.position.y = -0.06;
    }
  }

  // Shared Wheel Geometries & Materials (Massive GPU optimization!)
  let wheelCache = null;
  function getWheelCache() {
    if (wheelCache) return wheelCache;
    const tireGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.34, 18);
    tireGeo.rotateZ(Math.PI / 2);
    const sidewallGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.345, 18);
    sidewallGeo.rotateZ(Math.PI / 2);
    const rimRingGeo = new THREE.CylinderGeometry(0.30, 0.30, 0.35, 16);
    rimRingGeo.rotateZ(Math.PI / 2);
    const rimLipGeo = new THREE.TorusGeometry(0.295, 0.022, 8, 20);
    rimLipGeo.rotateY(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.37, 10);
    hubGeo.rotateZ(Math.PI / 2);
    const spokeGeo = new THREE.BoxGeometry(0.36, 0.042, 0.27);
    const calGeo = new THREE.BoxGeometry(0.16, 0.15, 0.11);
    wheelCache = {
      tireGeo, sidewallGeo, rimRingGeo, rimLipGeo, hubGeo, spokeGeo, calGeo,
      tireMat: new THREE.MeshStandardMaterial({ color: 0x13151b, roughness: 0.88 }),
      rimDarkMat: new THREE.MeshStandardMaterial({ color: 0x1d222e, metalness: 0.5, roughness: 0.45 }),
      rimMat: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.16 }),
      calMat: new THREE.MeshStandardMaterial({ color: 0xff2a85, roughness: 0.3 })
    };
    return wheelCache;
  }

  // Sculpted High-Detail Alloy Wheel with Deep Lip, Dual Y-Spokes & Brake Caliper
  function createDetailedWheel() {
    const wc = getWheelCache();
    const wg = new THREE.Group();
    wg.add(new THREE.Mesh(wc.tireGeo, wc.tireMat));
    wg.add(new THREE.Mesh(wc.sidewallGeo, wc.tireMat));
    wg.add(new THREE.Mesh(wc.rimRingGeo, wc.rimDarkMat));
    [-0.165, 0.165].forEach(lx => {
      const lip = new THREE.Mesh(wc.rimLipGeo, wc.rimMat);
      lip.position.x = lx;
      wg.add(lip);
    });
    wg.add(new THREE.Mesh(wc.hubGeo, wc.rimMat));
    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(wc.spokeGeo, wc.rimMat);
      spoke.rotation.x = (s / 5) * Math.PI * 2;
      wg.add(spoke);
    }
    const caliper = new THREE.Mesh(wc.calGeo, wc.calMat);
    caliper.position.set(0, 0.13, -0.15);
    wg.add(caliper);
    return wg;
  }

  function createVehicleMesh(type, customColor) {
    const spec = VEHICLE_SPECS[type] || VEHICLE_SPECS.muscle;
    const color = customColor !== undefined ? customColor : spec.color;
    const root = new THREE.Group();
    const chassisGroup = new THREE.Group();
    root.add(chassisGroup);

    const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.24, metalness: 0.62 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.72 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd8e1eb, metalness: 0.9, roughness: 0.18 });
    const interiorMat = new THREE.MeshStandardMaterial({ color: 0x1e222e, roughness: 0.85 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x2f2638, roughness: 0.8 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x99d6f5, roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.28, side: THREE.DoubleSide });

    if (spec.isBoat) {
      const hullShape = new THREE.Shape();
      hullShape.moveTo(-spec.l * 0.48, 0);
      hullShape.lineTo(spec.l * 0.36, 0);
      hullShape.lineTo(spec.l * 0.56, 0.75);
      hullShape.lineTo(spec.l * 0.32, 1.05);
      hullShape.lineTo(-spec.l * 0.48, 1.0);
      hullShape.closePath();
      const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: spec.w * 0.9, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 2 });
      hullGeo.rotateY(-Math.PI / 2);
      hullGeo.translate(spec.w * 0.45, 0.1, 0);
      const hull = new THREE.Mesh(hullGeo, bodyMat);
      hull.castShadow = true;
      chassisGroup.add(hull);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 0.1, 0.18, spec.l * 0.8), new THREE.MeshStandardMaterial({ color: 0x00f0ff }));
      stripe.position.set(0, 0.82, 0.2);
      chassisGroup.add(stripe);

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.8, 0.5, 0.06), glassMat);
      windshield.position.set(0, 1.28, 0.95);
      windshield.rotation.x = -0.4;
      chassisGroup.add(windshield);

      const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 8, 16), darkMat);
      steeringWheel.position.set(0.42, 1.15, 0.55);
      chassisGroup.add(steeringWheel);

      root.userData = {
        chassisGroup, wheels: [], frontWheels: [],
        steeringWheel, gearStick: null, speedNeedle: null, rpmNeedle: null, handbrakeLever: null,
        leftDoorPivot: null, rightDoorPivot: null,
        eyeOffset: { x: 0.42, y: 1.56, z: -0.15 }
      };
      return root;
    }

    if (spec.isBike) {
      // Sleek Sportbike with Lean Group, Rider Model & 1st-Person Handlebar Hands!
      const bikeLeanGroup = new THREE.Group();
      root.remove(chassisGroup);
      bikeLeanGroup.add(chassisGroup);
      root.add(bikeLeanGroup);

      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.88, 12), bodyMat);
      tank.rotation.x = Math.PI / 2;
      tank.position.set(0, 0.88, 0.20);
      tank.castShadow = true;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.78), darkMat);
      seat.position.set(0, 0.82, -0.34);
      const tailCowl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.45), bodyMat);
      tailCowl.position.set(0, 0.90, -0.78);
      tailCowl.rotation.x = -0.18;
      const engine = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.58), chromeMat);
      engine.position.set(0, 0.56, 0);
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.92, 10), chromeMat);
      fork.position.set(0, 0.82, 0.72);
      fork.rotation.x = -0.34;
      const fairing = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.62, 12), bodyMat);
      fairing.rotation.x = Math.PI / 2.3;
      fairing.position.set(0, 1.02, 0.85);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.04), glassMat);
      visor.position.set(0, 1.24, 0.78);
      visor.rotation.x = -0.58;
      const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.10, 0.08), new THREE.MeshBasicMaterial({ color: 0xeaf6ff }));
      headlight.position.set(0, 0.96, 1.12);
      const taillight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
      taillight.position.set(0, 0.92, -1.02);

      const handle = new THREE.Group();
      handle.position.set(0, 1.16, 0.62);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.76, 8), darkMat);
      bar.rotation.z = Math.PI / 2;
      handle.add(bar);

      // 1st-Person Motorcycle Hands on Handlebars!
      const driverHands = new THREE.Group();
      const bikeSkinMat = new THREE.MeshStandardMaterial({ color: 0xe2b18d, roughness: 0.65 });
      const sleeveFpsMat = new THREE.MeshStandardMaterial({ color: 0xff2a85, roughness: 0.55 });
      [-0.30, 0.30].forEach(hx => {
        const h = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 10), bikeSkinMat);
        h.position.set(hx, 0.02, -0.02);
        const wr = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.26, 8), sleeveFpsMat);
        wr.rotation.x = Math.PI / 2.3;
        wr.position.set(hx * 1.08, -0.08, -0.15);
        driverHands.add(h, wr);
      });
      driverHands.visible = false;
      handle.add(driverHands);

      // Visible 3D Seated Rider Straddling the Motorcycle!
      const seatedDriver = new THREE.Group();
      seatedDriver.position.set(0, 0.86, -0.26);
      const driverTorsoMat = new THREE.MeshStandardMaterial({ color: 0xff2a85, roughness: 0.52 });
      const riderPantsMat = new THREE.MeshStandardMaterial({ color: 0x181c2b, roughness: 0.78 });
      const rTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.56, 10), driverTorsoMat);
      rTorso.position.set(0, 0.34, 0.14);
      rTorso.rotation.x = 0.28;
      const rHead = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), new THREE.MeshStandardMaterial({ color: 0x14161f, roughness: 0.25, metalness: 0.5 }));
      rHead.position.set(0, 0.72, 0.24);
      const rVisor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.10), new THREE.MeshStandardMaterial({ color: 0x00f0ff, metalness: 0.85 }));
      rVisor.position.set(0, 0.73, 0.40);
      [-1, 1].forEach(side => {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.52, 8), driverTorsoMat);
        arm.rotation.x = -Math.PI / 2.5;
        arm.rotation.z = side * -0.16;
        arm.position.set(side * 0.25, 0.44, 0.50);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, 0.54, 8), riderPantsMat);
        leg.rotation.x = -0.58;
        leg.rotation.z = side * 0.22;
        leg.position.set(side * 0.21, -0.06, 0.12);
        seatedDriver.add(arm, leg);
      });
      seatedDriver.add(rTorso, rHead, rVisor);
      seatedDriver.visible = false;

      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.85, 10), chromeMat);
      exhaust.rotation.x = Math.PI / 2 + 0.15;
      exhaust.position.set(0.22, 0.5, -0.55);
      const bikeBodyGroup = new THREE.Group();
      bikeBodyGroup.add(tank, seat, tailCowl, engine, fork, fairing, visor, headlight, taillight, exhaust);
      chassisGroup.add(bikeBodyGroup, handle, seatedDriver);

      const fw = createDetailedWheel();
      fw.scale.set(0.7, 0.92, 0.92);
      fw.position.set(0, 0.42, 0.86);
      const rw = createDetailedWheel();
      rw.scale.set(0.85, 0.95, 0.95);
      rw.position.set(0, 0.43, -0.86);
      bikeLeanGroup.add(fw, rw);

      root.userData = {
        chassisGroup, bikeLeanGroup, bikeBodyGroup, wheels: [fw, rw], frontWheels: [fw],
        steeringWheel: handle, driverHands, seatedDriver, driverTorsoMat, sleeveFpsMat,
        gearStick: null, speedNeedle: null, rpmNeedle: null, handbrakeLever: null,
        leftDoorPivot: null, rightDoorPivot: null,
        eyeOffset: { x: 0, y: 1.58, z: -0.04 }
      };
      return root;
    }

    // --- Aerodynamic Sculpted High-Detail 4-Wheel Car Bodies ---
    const isConvertible = type === 'lowrider';
    const isSupercar = type === 'cheetah';
    const floorY = 0.36;
    const chassisH = spec.h * 0.54;
    const cabH = spec.h * 0.48;
    const cabZ = isSupercar ? -0.1 : -0.18;
    const cabL = spec.l * 0.44;
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x10131a, roughness: 0.55, metalness: 0.35 });

    // Lower Carbon Undertray + Side Aero Rocker Skirts
    const floor = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.94, 0.10, spec.l * 0.96), carbonMat);
    floor.position.y = floorY;
    chassisGroup.add(floor);

    [-spec.w / 2 + 0.02, spec.w / 2 - 0.02].forEach(sx => {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.14, spec.l * 0.52), isConvertible ? chromeMat : carbonMat);
      skirt.position.set(sx, floorY + 0.06, cabZ);
      chassisGroup.add(skirt);
    });

    // Sculpted Front Hood Profile (sleek wedge nose + rounded bevel)
    const hoodShape = new THREE.Shape();
    const hl = spec.l * 0.35;
    hoodShape.moveTo(0, 0.04);
    hoodShape.lineTo(hl, isSupercar ? 0.02 : 0.06);
    hoodShape.lineTo(hl + (isSupercar ? 0.08 : 0.02), chassisH * (isSupercar ? 0.34 : 0.62));
    hoodShape.lineTo(hl * 0.62, chassisH * (isSupercar ? 0.72 : 0.90));
    hoodShape.lineTo(0, chassisH * 0.98);
    hoodShape.closePath();
    const hoodDepth = spec.w - 0.18;
    const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, { depth: hoodDepth, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.06, bevelSegments: 3 });
    hoodGeo.rotateY(-Math.PI / 2);
    hoodGeo.translate(hoodDepth / 2, floorY, spec.l * 0.15);
    const hoodMesh = new THREE.Mesh(hoodGeo, bodyMat);
    hoodMesh.castShadow = true;
    chassisGroup.add(hoodMesh);

    // Sculpted Hood Power Dome / Vents (Cheetah & Muscle)
    if (isSupercar) {
      const hoodVent = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.44), carbonMat);
      hoodVent.position.set(0, floorY + chassisH * 0.72, spec.l * 0.32);
      hoodVent.rotation.x = 0.24;
      [-spec.w * 0.46, spec.w * 0.46].forEach(sx => {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.86), carbonMat);
        blade.position.set(sx, floorY + 0.34, -0.32);
        blade.rotation.y = sx > 0 ? 0.06 : -0.06;
        chassisGroup.add(blade);
      });
      chassisGroup.add(hoodVent);
    }

    if (type === 'muscle') {
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.22, 0.88), chromeMat);
      scoop.position.set(0, floorY + chassisH + 0.06, spec.l * 0.29);
      const scoopHole = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.08), carbonMat);
      scoopHole.position.set(0, floorY + chassisH + 0.07, spec.l * 0.29 + 0.43);
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
      [-0.32, 0.32].forEach(stx => {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.025, spec.l * 0.34), stripeMat);
        stripe.position.set(stx, floorY + chassisH * 0.92, spec.l * 0.33);
        stripe.rotation.x = 0.16;
        chassisGroup.add(stripe);
      });
      chassisGroup.add(scoop, scoopHole);
    }

    // Sculpted Rear Fastback / Decklid Profile
    const trunkShape = new THREE.Shape();
    const tlLen = spec.l * 0.29;
    trunkShape.moveTo(0.04, 0.10);
    trunkShape.lineTo(tlLen, 0.04);
    trunkShape.lineTo(tlLen, chassisH * (isSupercar ? 1.08 : 1.00));
    trunkShape.lineTo(0.10, chassisH * (isSupercar ? 1.02 : 0.94));
    trunkShape.lineTo(0, chassisH * 0.78);
    trunkShape.closePath();
    const trunkGeo = new THREE.ExtrudeGeometry(trunkShape, { depth: hoodDepth, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.06, bevelSegments: 3 });
    trunkGeo.rotateY(-Math.PI / 2);
    trunkGeo.translate(hoodDepth / 2, floorY, -spec.l * 0.50);
    const trunkMesh = new THREE.Mesh(trunkGeo, bodyMat);
    trunkMesh.castShadow = true;
    chassisGroup.add(trunkMesh);

    // Flush Wheel-Well Dark Liners + Subtle Integrated Fender Lips
    const wzFender = spec.l * 0.33;
    [wzFender, -wzFender].forEach(fz => {
      [-spec.w / 2 + 0.09, spec.w / 2 - 0.09].forEach(fx => {
        const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.51, 0.30, 16, 1, false, 0, Math.PI), carbonMat);
        liner.rotation.z = Math.PI / 2;
        liner.position.set(fx, floorY + 0.07, fz);
        const lip = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 6, 16, Math.PI), bodyMat);
        lip.rotation.y = Math.PI / 2;
        lip.position.set(fx + (fx > 0 ? 0.11 : -0.11), floorY + 0.07, fz);
        chassisGroup.add(liner, lip);
      });
    });

    if (isConvertible) {
      // Chrome rocker moldings, swept rear tailfins & stitched rear tonneau deck!
      [-spec.w / 2 + 0.01, spec.w / 2 - 0.01].forEach(cx => {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.065, spec.l * 0.90), chromeMat);
        trim.position.set(cx, floorY + chassisH * 0.58, 0);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.95), bodyMat);
        fin.position.set(cx * 0.91, floorY + chassisH + 0.08, -spec.l * 0.36);
        fin.rotation.x = 0.08;
        chassisGroup.add(trim, fin);
      });
      const tonneau = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.80, 0.12, 0.52), seatMat);
      tonneau.position.set(0, floorY + chassisH * 0.96, cabZ - cabL * 0.55);
      chassisGroup.add(tonneau);
    }

    // Front Splitter / Mesh Grille, Rear Aero Diffuser & Quad/Twin Chrome Exhausts
    const grille = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.72, 0.20, 0.08), carbonMat);
    grille.position.set(0, floorY + 0.18, spec.l / 2 + 0.06);
    const fSplitter = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 0.08, 0.08, 0.24), isConvertible ? chromeMat : carbonMat);
    fSplitter.position.set(0, floorY + 0.03, spec.l / 2 + 0.08);
    const rDiffuser = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.96, 0.18, 0.18), isConvertible ? chromeMat : carbonMat);
    rDiffuser.position.set(0, floorY + 0.08, -spec.l / 2 - 0.05);
    chassisGroup.add(grille, fSplitter, rDiffuser);

    if (spec.isPolice) {
      const bullbar = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.58, 0.34, 0.12), carbonMat);
      bullbar.position.set(0, floorY + 0.24, spec.l / 2 + 0.15);
      chassisGroup.add(bullbar);
    }

    const exhaustOffsets = isSupercar ? [-0.62, -0.44, 0.44, 0.62] : [-0.55, 0.55];
    exhaustOffsets.forEach(ex => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.24, 12), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ex, floorY + 0.07, -spec.l / 2 - 0.12);
      chassisGroup.add(pipe);
    });

    [-1, 1].forEach(side => {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.14), isSupercar ? carbonMat : bodyMat);
      mirror.position.set(side * (spec.w / 2 + 0.06), floorY + chassisH + 0.10, cabZ + cabL / 2 - 0.10);
      mirror.rotation.y = side * -0.18;
      chassisGroup.add(mirror);
    });

    // Aerodynamic Sloped Cabin Roof & Thick Angled A/B/C Pillars
    if (!isConvertible) {
      const roofMat = type === 'police' ? new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.25 }) : bodyMat;
      const roofW = spec.w * 0.74;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.09, cabL * 0.76), roofMat);
      roof.position.set(0, floorY + chassisH + cabH, cabZ - 0.08);
      roof.castShadow = true;
      chassisGroup.add(roof);

      // Sloped windshield + fastback rear glass
      const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(roofW * 0.96, cabH * 1.15, 0.04), glassMat);
      rearGlass.position.set(0, floorY + chassisH + cabH * 0.48, cabZ - cabL * 0.52);
      rearGlass.rotation.x = isSupercar ? 0.62 : 0.44;
      chassisGroup.add(rearGlass);

      // Sculpted angled A-pillars and fastback C-pillars
      [-1, 1].forEach(side => {
        const aPil = new THREE.Mesh(new THREE.BoxGeometry(0.08, cabH * 1.18, 0.09), roofMat);
        aPil.position.set(side * (roofW * 0.50), floorY + chassisH + cabH * 0.48, cabZ + cabL * 0.40);
        aPil.rotation.x = -0.56;
        aPil.rotation.z = side * 0.12;
        const cPil = new THREE.Mesh(new THREE.BoxGeometry(0.11, cabH * 1.18, 0.16), roofMat);
        cPil.position.set(side * (roofW * 0.50), floorY + chassisH + cabH * 0.48, cabZ - cabL * 0.52);
        cPil.rotation.x = isSupercar ? 0.62 : 0.44;
        cPil.rotation.z = side * 0.10;
        chassisGroup.add(aPil, cPil);
      });
    } else {
      [-1, 1].forEach(side => {
        const aPil = new THREE.Mesh(new THREE.BoxGeometry(0.07, cabH * 1.12, 0.08), chromeMat);
        aPil.position.set(side * (spec.w * 0.37), floorY + chassisH + cabH * 0.44, cabZ + cabL * 0.42);
        aPil.rotation.x = -0.54;
        aPil.rotation.z = side * 0.10;
        chassisGroup.add(aPil);
      });
    }

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.74, cabH * 1.16, 0.04), glassMat);
    windshield.position.set(0, floorY + chassisH + cabH * 0.48, cabZ + cabL * 0.42);
    windshield.rotation.x = -0.56;
    chassisGroup.add(windshield);

    // --- Rich Working 3D Interior Cabin ---
    const seatBaseY = floorY + 0.18;
    [0.48, -0.48].forEach(sx => {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.56), seatMat);
      cushion.position.set(sx, seatBaseY, -0.22);
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.13), seatMat);
      backrest.position.set(sx, seatBaseY + 0.32, -0.46);
      backrest.rotation.x = -0.15;
      const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.12), seatMat);
      headrest.position.set(sx, seatBaseY + 0.68, -0.51);
      chassisGroup.add(cushion, backrest, headrest);
    });

    // Center Console + Infotainment Screen
    const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 1.15), interiorMat);
    consoleBox.position.set(0, floorY + 0.2, 0.12);
    const dash = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.84, 0.34, 0.44), interiorMat);
    dash.position.set(0, floorY + chassisH - 0.04, cabZ + cabL / 2 - 0.08);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), new THREE.MeshBasicMaterial({ color: 0x0ea5e9, side: THREE.DoubleSide }));
    screen.position.set(0, floorY + chassisH + 0.04, cabZ + cabL / 2 - 0.31);
    screen.rotation.y = Math.PI;
    chassisGroup.add(consoleBox, dash, screen);

    // Working Speedometer & RPM Cluster with Rotating Needles!
    const dialFaceMat = new THREE.MeshBasicMaterial({ color: 0x0b1020, side: THREE.DoubleSide });
    const needleMat = new THREE.MeshBasicMaterial({ color: 0xff2a85, side: THREE.DoubleSide });

    const speedDial = new THREE.Mesh(new THREE.CircleGeometry(0.085, 16), dialFaceMat);
    speedDial.position.set(0.42, floorY + chassisH + 0.04, cabZ + cabL / 2 - 0.31);
    speedDial.rotation.y = Math.PI;
    const speedRing = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.088, 16), new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide }));
    speedRing.position.copy(speedDial.position);
    speedRing.position.z -= 0.002;
    const speedNeedle = new THREE.Group();
    speedNeedle.position.set(0.42, floorY + chassisH + 0.04, cabZ + cabL / 2 - 0.316);
    const sHand = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.07, 0.008), needleMat);
    sHand.position.y = 0.025;
    speedNeedle.add(sHand);

    const rpmDial = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), dialFaceMat);
    rpmDial.position.set(0.60, floorY + chassisH + 0.04, cabZ + cabL / 2 - 0.31);
    rpmDial.rotation.y = Math.PI;
    const rpmRing = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.072, 16), new THREE.MeshBasicMaterial({ color: 0xff2a85, side: THREE.DoubleSide }));
    rpmRing.position.copy(rpmDial.position);
    rpmRing.position.z -= 0.002;
    const rpmNeedle = new THREE.Group();
    rpmNeedle.position.set(0.60, floorY + chassisH + 0.04, cabZ + cabL / 2 - 0.316);
    const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.055, 0.008), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
    rHand.position.y = 0.02;
    rpmNeedle.add(rHand);
    chassisGroup.add(speedDial, speedRing, speedNeedle, rpmDial, rpmRing, rpmNeedle);

    // Steering Wheel
    const steeringWheel = new THREE.Group();
    steeringWheel.position.set(0.48, floorY + chassisH + 0.03, cabZ + cabL / 2 - 0.44);
    steeringWheel.rotation.x = -0.35;
    const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.024, 10, 22), darkMat);
    const swSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.022), chromeMat);
    const swSpokeV = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.16, 0.022), chromeMat);
    swSpokeV.position.y = -0.08;
    const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 12), new THREE.MeshStandardMaterial({ color: 0x00f0ff }));
    swHub.rotation.x = Math.PI / 2;
    steeringWheel.add(swRim, swSpoke, swSpokeV, swHub);

    // 1st-Person Driver Hands gripping the Steering Wheel!
    const driverHands = new THREE.Group();
    const handSkinMat = new THREE.MeshStandardMaterial({ color: 0xe2b18d, roughness: 0.65 });
    const sleeveFpsMat = new THREE.MeshStandardMaterial({ color: 0xff2a85, roughness: 0.55 });
    [-0.16, 0.16].forEach(hx => {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), handSkinMat);
      h.position.set(hx, 0.02, -0.02);
      const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.24, 8), sleeveFpsMat);
      wrist.rotation.x = Math.PI / 2.3;
      wrist.position.set(hx * 1.15, -0.08, -0.14);
      driverHands.add(h, wrist);
    });
    driverHands.visible = false;
    steeringWheel.add(driverHands);
    chassisGroup.add(steeringWheel);

    // Visible Seated 3D Driver Model (for 3rd-person inside cabin!)
    const seatedDriver = new THREE.Group();
    seatedDriver.position.set(0.48, seatBaseY + 0.08, -0.22);
    const driverTorsoMat = new THREE.MeshStandardMaterial({ color: 0xff2a85, roughness: 0.55 });
    const dTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.56, 10), driverTorsoMat);
    dTorso.position.y = 0.28;
    const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), handSkinMat);
    dHead.position.y = 0.68;
    const dHair = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x1c1412 }));
    dHair.position.y = 0.70;
    const dArmL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.44, 8), handSkinMat);
    dArmL.rotation.x = -Math.PI / 2.5;
    dArmL.position.set(-0.22, 0.42, 0.18);
    const dArmR = dArmL.clone();
    dArmR.position.x = 0.22;
    seatedDriver.add(dTorso, dHead, dHair, dArmL, dArmR);
    seatedDriver.visible = false;
    chassisGroup.add(seatedDriver);

    // Gear Shifter & Handbrake Lever
    const gearStick = new THREE.Group();
    gearStick.position.set(0, floorY + 0.33, 0.25);
    const stickShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.22, 8), chromeMat);
    stickShaft.position.y = 0.11;
    const stickKnob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), new THREE.MeshStandardMaterial({ color: 0xff2a85, roughness: 0.25 }));
    stickKnob.position.y = 0.23;
    gearStick.add(stickShaft, stickKnob);

    const handbrakeLever = new THREE.Group();
    handbrakeLever.position.set(0.09, floorY + 0.33, -0.05);
    const hbRod = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.24), darkMat);
    hbRod.position.z = 0.1;
    handbrakeLever.add(hbRod);
    chassisGroup.add(gearStick, handbrakeLever);

    // Hinged Left & Right Doors
    const doorLen = cabL + 0.15;
    const doorMat = type === 'police' ? new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3 }) : bodyMat;
    function makeDoor(sideSign) {
      const pivot = new THREE.Group();
      pivot.position.set(sideSign * (spec.w / 2 - 0.05), floorY + chassisH / 2, cabZ + doorLen / 2);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.08, chassisH, doorLen), doorMat);
      panel.position.set(0, 0, -doorLen / 2);
      panel.castShadow = true;
      const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.04, cabH * 0.85, doorLen * 0.84), glassMat);
      winGlass.position.set(0, chassisH / 2 + cabH * 0.42, -doorLen / 2);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.16), chromeMat);
      handle.position.set(sideSign * 0.03, chassisH * 0.22, -doorLen * 0.72);
      pivot.add(panel, winGlass, handle);
      chassisGroup.add(pivot);
      return pivot;
    }
    const leftDoorPivot = makeDoor(1);
    const rightDoorPivot = makeDoor(-1);

    if (type === 'cheetah') {
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.96, 0.07, 0.34), carbonMat);
      spoiler.position.set(0, floorY + chassisH + 0.36, -spec.l / 2 + 0.22);
      spoiler.rotation.x = -0.10;
      [-1, 1].forEach(side => {
        const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.40), bodyMat);
        endplate.position.set(side * (spec.w * 0.48), floorY + chassisH + 0.35, -spec.l / 2 + 0.22);
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.16), carbonMat);
        strut.position.set(side * 0.56, floorY + chassisH + 0.20, -spec.l / 2 + 0.24);
        chassisGroup.add(endplate, strut);
      });
      chassisGroup.add(spoiler);
    }

    if (spec.neon) {
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(spec.w * 0.88, spec.l * 0.82), new THREE.MeshBasicMaterial({ color: spec.neon, transparent: true, opacity: 0.42, side: THREE.DoubleSide }));
      glow.rotation.x = -Math.PI / 2;
      glow.position.y = 0.08;
      root.add(glow);
    }

    // Dual LED Projector Headlights & Sleek Recessed LED Taillight Bar
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xeaf6ff });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xff1f4b });
    const tlHousing = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.88, 0.19, 0.06), carbonMat);
    tlHousing.position.set(0, floorY + chassisH * 0.56, -spec.l / 2 - 0.04);
    chassisGroup.add(tlHousing);

    if (isSupercar) {
      const tlBar = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.78, 0.06, 0.07), tlMat);
      tlBar.position.set(0, floorY + chassisH * 0.56, -spec.l / 2 - 0.05);
      chassisGroup.add(tlBar);
    }
    [-spec.w * 0.34, spec.w * 0.34].forEach(lx => {
      const hlBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.07), carbonMat);
      hlBox.position.set(lx, floorY + 0.30, spec.l / 2 + 0.04);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.08), hlMat);
      hl.position.set(lx, floorY + 0.31, spec.l / 2 + 0.05);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.08), tlMat);
      tl.position.set(lx, floorY + chassisH * 0.56, -spec.l / 2 - 0.05);
      chassisGroup.add(hlBox, hl, tl);
    });

    let lightRed = null, lightBlue = null;
    if (spec.isPolice) {
      const barFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.10, 0.36), carbonMat);
      barFrame.position.set(0, floorY + chassisH + cabH + 0.08, cabZ + 0.04);
      chassisGroup.add(barFrame);
      lightRed = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.14, 0.28), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
      lightRed.position.set(-0.36, floorY + chassisH + cabH + 0.14, cabZ + 0.04);
      lightBlue = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.14, 0.28), new THREE.MeshBasicMaterial({ color: 0x1e88ff }));
      lightBlue.position.set(0.36, floorY + chassisH + cabH + 0.14, cabZ + 0.04);
      chassisGroup.add(lightRed, lightBlue);
    }

    const wheels = [], frontWheels = [];
    const wx = spec.w / 2 - 0.04;
    const wz = spec.l * 0.33;
    [[-wx, wz, true], [wx, wz, true], [-wx, -wz, false], [wx, -wz, false]].forEach(([x, z, isFront]) => {
      const wMesh = createDetailedWheel();
      wMesh.position.set(x, 0.45, z);
      root.add(wMesh);
      wheels.push(wMesh);
      if (isFront) frontWheels.push(wMesh);
    });

    root.userData = {
      chassisGroup, wheels, frontWheels, lightRed, lightBlue,
      steeringWheel, driverHands, seatedDriver, driverTorsoMat, sleeveFpsMat, gearStick, speedNeedle, rpmNeedle, handbrakeLever,
      leftDoorPivot, rightDoorPivot,
      eyeOffset: { x: 0.48, y: floorY + chassisH + 0.34, z: -0.22 }
    };
    return root;
  }

  function createVehicle(scene, type, x, z, rotY = 0, customColor, glbKeyOverride = null) {
    const spec = VEHICLE_SPECS[type] || VEHICLE_SPECS.muscle;
    const mesh = createVehicleMesh(type, customColor);
    mesh.position.set(x, 0, z);
    mesh.rotation.y = rotY;
    scene.add(mesh);
    const vObj = {
      type, glbKey: glbKeyOverride || type, customColor: customColor !== undefined ? customColor : spec.color,
      spec, mesh,
      x, y: GTA6.World.getGroundHeight(x, z), z, vy: 0,
      rotY, speed: 0, prevSpeed: 0, latSpeed: 0, steerAngle: 0,
      suspHeave: 0, suspVel: 0, suspPitch: 0, suspRoll: 0,
      doorAngle: 0, targetDoorAngle: 0, gear: 0,
      hp: spec.hp, maxHp: spec.hp,
      driver: null, sirenOn: false, aiTimer: Math.random() * 2, dead: false
    };
    if (GTA6.Models && GTA6.Models.hasVehicle(vObj.glbKey)) {
      GTA6.Models.attachVehicleModel(vObj, vObj.customColor);
    }
    return vObj;
  }

  function createHelicopter(scene, x, z) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x161c28, roughness: 0.4, metalness: 0.5 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 6.5), mat);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 5.2), mat);
    tail.position.set(0, 0.3, -5.5);
    const rotor = new THREE.Mesh(new THREE.BoxGeometry(11, 0.14, 0.45), new THREE.MeshBasicMaterial({ color: 0x99aabb }));
    rotor.position.y = 1.45;
    const rotor2 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 11), new THREE.MeshBasicMaterial({ color: 0x99aabb }));
    rotor2.position.y = 1.45;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(7, 36, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.14, side: THREE.DoubleSide }));
    cone.position.set(0, -18, 1);
    const procHeli = new THREE.Group();
    procHeli.add(hull, tail);
    g.add(procHeli, rotor, rotor2, cone);
    if (GTA6.Models && GTA6.Models.hasVehicle('helicopter')) {
      const hGlb = GTA6.Models.cloneWorldProp ? null : null;
      const hWrap = { type: 'helicopter', glbKey: 'helicopter', spec: { isBike: false }, mesh: g };
      g.userData = { chassisGroup: g, procCarShell: procHeli };
      if (GTA6.Models.attachVehicleModel(hWrap)) procHeli.visible = false;
    } else {
      g.userData = { chassisGroup: g, procCarShell: procHeli };
    }
    g.position.set(x, 38, z);
    scene.add(g);
    return { mesh: g, rotor, rotor2, procHeli, x, y: 38, z, hp: 280, shootTimer: 1.5, alive: true };
  }

  function createPickupMesh(type) {
    const g = new THREE.Group();
    if (type === 'cash') g.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.55), new THREE.MeshStandardMaterial({ color: 0x2ee58f, emissive: 0x105532 })));
    else if (type === 'health') g.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshStandardMaterial({ color: 0xff3b5c, emissive: 0x6b0b1c })));
    else g.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.6), new THREE.MeshStandardMaterial({ color: 0x38b6ff, emissive: 0x0b4c75 })));
    return g;
  }

  function setVehicleDriverColor(v, colorHex) {
    if (!v || !v.mesh || !v.mesh.userData) return;
    const ud = v.mesh.userData;
    if (ud.driverTorsoMat) ud.driverTorsoMat.color.setHex(colorHex);
    if (ud.sleeveFpsMat) ud.sleeveFpsMat.color.setHex(colorHex);
  }

  return {
    WEAPONS, VEHICLE_SPECS,
    createWeaponMesh, createHumanoidMesh, setHumanoidWeapon, animateHumanoid,
    createFPSRig, updateFPSRig, createVehicle, setVehicleDriverColor, createHelicopter, createPickupMesh
  };
})();
