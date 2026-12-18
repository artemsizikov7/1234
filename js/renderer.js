window.GTA6 = window.GTA6 || {};

GTA6.Renderer = (function () {
  let renderer = null;
  let scene = null;
  let camera = null;
  let sunLight = null;
  let hemiLight = null;
  let skyMat = null;
  let headLight = null;
  let headLightTarget = null;
  let muzzleLight = null;
  let muzzleTimer = 0;
  let rainPoints = null;

  const particles = [];
  const tracers = [];
  let sharedBoxGeo = null;
  let sharedSphereGeo = null;
  let sharedTracerMat = null;
  let sharedRedTracerMat = null;
  let minimapCache = null; // Offscreen pre-baked static city map!
  const CACHE_WORLD_MIN_X = -650;
  const CACHE_WORLD_MAX_X = 680;
  const CACHE_WORLD_MIN_Z = -520;
  const CACHE_WORLD_MAX_Z = 500;
  const CACHE_SCALE = 0.55;

  function init() {
    const canvas = document.getElementById('gameCanvas');
    const isMobileScreen = window.innerWidth <= 920 || ('ontouchstart' in window && window.innerWidth <= 1024);
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobileScreen, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileScreen ? 1.15 : 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (THREE.ACESFilmicToneMapping) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
    }

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x1f1938, 0.0020);

    camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 1300);

    // Procedural PBR Environment Map (one-time bake -> realistic reflections on Ferrari/cars/glass at 0 FPS cost!)
    if (typeof THREE.PMREMGenerator === 'function') {
      try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x284e7c);
        const envSky = new THREE.Mesh(
          new THREE.SphereGeometry(20, 16, 12),
          new THREE.MeshBasicMaterial({ color: 0x62b6ff, side: THREE.BackSide })
        );
        const envHorizon = new THREE.Mesh(
          new THREE.CylinderGeometry(18, 18, 8, 16, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xff8bb5, side: THREE.BackSide })
        );
        const envSun = new THREE.Mesh(
          new THREE.SphereGeometry(3.5, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xfff5db })
        );
        envSun.position.set(10, 11, 8);
        envScene.add(envSky, envHorizon, envSun);
        const envRT = pmrem.fromScene(envScene, 0.04);
        scene.environment = envRT.texture;
        pmrem.dispose();
      } catch (_) {}
    }

    // Hemisphere ambient light + subtle fill so night shadows stay vibrant
    hemiLight = new THREE.HemisphereLight(0x9be7ff, 0x3b2c4a, 0.95);
    scene.add(hemiLight);
    scene.add(new THREE.AmbientLight(0x3a2c5c, 0.45));

    // Main Sun/Moon Directional Light with follow-player shadows
    sunLight = new THREE.DirectionalLight(0xfff1d6, 1.4);
    sunLight.castShadow = true;
    const shRes = isMobileScreen ? 512 : 1024;
    sunLight.shadow.mapSize.width = shRes;
    sunLight.shadow.mapSize.height = shRes;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 320;
    const d = isMobileScreen ? 82 : 105;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0007;
    scene.add(sunLight);
    scene.add(sunLight.target);

    // Sky Dome Gradient Shader
    const skyGeo = new THREE.SphereGeometry(850, 24, 16);
    skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x1c4b8f) },
        horizonColor: { value: new THREE.Color(0xff7aa8) }
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition).y;
          float t = pow(max(h, 0.0), 0.55);
          gl_FragColor = vec4(mix(horizonColor, topColor, t), 1.0);
        }
      `
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    // Vehicle Headlight SpotLight
    headLight = new THREE.SpotLight(0xfff4d2, 0, 95, Math.PI / 5, 0.45, 1.2);
    headLightTarget = new THREE.Object3D();
    scene.add(headLight);
    scene.add(headLightTarget);
    headLight.target = headLightTarget;

    // Reusable Muzzle Flash PointLight + Shared Effect Geometries/Materials
    muzzleLight = new THREE.PointLight(0xffb84d, 0, 16, 2);
    scene.add(muzzleLight);
    sharedBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    sharedSphereGeo = new THREE.SphereGeometry(1, 8, 8);
    sharedTracerMat = new THREE.LineBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.92 });
    sharedRedTracerMat = new THREE.LineBasicMaterial({ color: 0xff4d6d, transparent: true, opacity: 0.92 });

    // Rain Particles
    const rainCount = 900;
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 180;
      rainPos[i * 3 + 1] = Math.random() * 75;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 180;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0xaad8ff, size: 0.45, transparent: true, opacity: 0.55 })
    );
    rainPoints.visible = false;
    scene.add(rainPoints);

    window.addEventListener('resize', onResize);
    return { scene, camera, renderer };
  }

  function onResize() {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  function lerpColor(c1, c2, t) {
    return new THREE.Color(c1).lerp(new THREE.Color(c2), t);
  }

  function updateAtmosphere(hour, isRaining, playerX, playerZ, dt) {
    // Compute night factor (0 = noon, 1 = midnight)
    let nightFactor = 0;
    let topC, horC, sunC, fogC, sunInt, hemiInt;

    if (hour >= 6 && hour < 10) {
      // Sunrise
      const t = (hour - 6) / 4;
      topC = lerpColor(0x2a1b4e, 0x2674c9, t);
      horC = lerpColor(0xff7b54, 0x8be4ff, t);
      sunC = lerpColor(0xffae70, 0xfff7e6, t);
      fogC = lerpColor(0x523154, 0x7cbde0, t);
      sunInt = 0.8 + t * 0.65;
      hemiInt = 0.65 + t * 0.3;
      nightFactor = 1 - t;
    } else if (hour >= 10 && hour < 17) {
      // Bright Tropical Day
      topC = new THREE.Color(0x1f6fd1);
      horC = new THREE.Color(0x8ae8ff);
      sunC = new THREE.Color(0xfff9ea);
      fogC = new THREE.Color(0x7ac5e8);
      sunInt = 1.45;
      hemiInt = 0.95;
      nightFactor = 0;
    } else if (hour >= 17 && hour < 21) {
      // Signature GTA 6 Vice City Sunset!
      const t = (hour - 17) / 4;
      topC = lerpColor(0x1f6fd1, 0x160c2e, t);
      horC = lerpColor(0xff6b9d, 0x3b124d, t);
      sunC = lerpColor(0xff8e53, 0x6274b5, t);
      fogC = lerpColor(0x7e4273, 0x16112b, t);
      sunInt = 1.3 - t * 0.85;
      hemiInt = 0.85 - t * 0.38;
      nightFactor = t;
    } else {
      // Neon Midnight
      topC = new THREE.Color(0x0b0922);
      horC = new THREE.Color(0x321552);
      sunC = new THREE.Color(0x88a4f0);
      fogC = new THREE.Color(0x1b1236);
      sunInt = 0.72;
      hemiInt = 0.78;
      nightFactor = 1;
    }

    if (isRaining) {
      fogC.lerp(new THREE.Color(0x1e2838), 0.45);
      sunInt *= 0.65;
    }

    skyMat.uniforms.topColor.value.copy(topC);
    skyMat.uniforms.horizonColor.value.copy(horC);
    scene.fog.color.copy(fogC);
    scene.fog.density = isRaining ? 0.0036 : 0.0019;

    sunLight.color.copy(sunC);
    sunLight.intensity = sunInt;
    hemiLight.intensity = hemiInt;

    // Move sun shadow frustum centered around player
    const angle = ((hour - 6) / 24) * Math.PI * 2;
    const sx = Math.cos(angle) * 140;
    const sy = Math.max(45, Math.abs(Math.sin(angle)) * 160);
    sunLight.position.set(playerX + sx, sy, playerZ + 70);
    sunLight.target.position.set(playerX, 0, playerZ);
    sunLight.target.updateMatrixWorld();

    // Rain update
    rainPoints.visible = isRaining;
    if (isRaining) {
      rainPoints.position.set(playerX, 0, playerZ);
      const pos = rainPoints.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - 62 * dt;
        if (y < 0) y = 75;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    return nightFactor;
  }

  function updateVehicleHeadlight(vehicle, nightFactor) {
    if (vehicle && !vehicle.dead && nightFactor > 0.25) {
      const fwdX = Math.sin(vehicle.rotY);
      const fwdZ = Math.cos(vehicle.rotY);
      headLight.intensity = 2.6 * nightFactor;
      headLight.position.set(vehicle.x + fwdX * 2.2, vehicle.y + 1.1, vehicle.z + fwdZ * 2.2);
      headLightTarget.position.set(vehicle.x + fwdX * 28, vehicle.y + 0.1, vehicle.z + fwdZ * 28);
      headLightTarget.updateMatrixWorld();
    } else {
      headLight.intensity = 0;
    }
  }

  function flashMuzzle(x, y, z) {
    if (!muzzleLight) return;
    muzzleLight.position.set(x, y, z);
    muzzleLight.intensity = 3.2;
    muzzleTimer = 0.05;
  }

  function spawnTracer(x1, y1, z1, x2, y2, z2, color = 0xffe484) {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x1, y1, z1),
      new THREE.Vector3(x2, y2, z2)
    ]);
    const mat = color === 0xffe484 ? sharedTracerMat : sharedRedTracerMat;
    const line = new THREE.Line(geo, mat);
    scene.add(line);
    tracers.push({ line, life: 0.07 });
  }

  function spawnExplosion(x, y, z, scale = 1) {
    GTA6.Audio.playExplosion();
    for (let i = 0; i < 16; i++) {
      const isSmoke = i % 3 === 0;
      const mat = new THREE.MeshBasicMaterial({
        color: isSmoke ? 0x2b2b33 : (i % 2 === 0 ? 0xff6b1a : 0xffd23f),
        transparent: true,
        opacity: 0.9
      });
      const mesh = new THREE.Mesh(sharedSphereGeo, mat);
      const sz = (0.7 + Math.random() * 1.1) * scale;
      mesh.scale.set(sz, sz, sz);
      mesh.position.set(x, y + 0.8, z);
      scene.add(mesh);
      particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 22 * scale,
        vy: (4 + Math.random() * 14) * scale,
        vz: (Math.random() - 0.5) * 22 * scale,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1.0,
        grow: isSmoke ? 2.2 : 1.1
      });
    }
  }

  function spawnParticle(x, y, z, color, vx, vy, vz, life = 0.45, size = 0.35) {
    if (particles.length > 110) return; // Cap active particles for consistent 60fps
    const mesh = new THREE.Mesh(
      sharedBoxGeo,
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })
    );
    mesh.scale.set(size, size, size);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    particles.push({ mesh, vx, vy, vz, life, maxLife: life, grow: 0.4 });
  }

  function updateEffects(dt) {
    if (muzzleTimer > 0) {
      muzzleTimer -= dt;
      if (muzzleTimer <= 0 && muzzleLight) muzzleLight.intensity = 0;
    }
    for (let i = tracers.length - 1; i >= 0; i--) {
      tracers[i].life -= dt;
      if (tracers[i].life <= 0) {
        scene.remove(tracers[i].line);
        tracers[i].line.geometry.dispose();
        tracers.splice(i, 1);
      }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 14 * dt;
      p.mesh.scale.addScalar(p.grow * dt);
      p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) {
        scene.remove(p.mesh);
        p.mesh.material.dispose();
        particles.splice(i, 1);
      }
    }
  }

  // Custom Crisp Vector Map Icons
  function drawMapIcon(ctx, x, y, kind, size = 7, label = null) {
    ctx.save();
    ctx.translate(x, y);

    // Outer dark shadow ring
    ctx.fillStyle = 'rgba(8, 10, 20, 0.88)';
    ctx.beginPath();
    ctx.arc(0, 0, size + 1.8, 0, Math.PI * 2);
    ctx.fill();

    if (kind === 'home') {
      ctx.fillStyle = '#2ee58f';
      ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill();
      // White house silhouette
      ctx.fillStyle = '#0a1410';
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.62);
      ctx.lineTo(size * 0.58, -size * 0.05);
      ctx.lineTo(size * 0.4, -size * 0.05);
      ctx.lineTo(size * 0.4, size * 0.52);
      ctx.lineTo(-size * 0.4, size * 0.52);
      ctx.lineTo(-size * 0.4, -size * 0.05);
      ctx.lineTo(-size * 0.58, -size * 0.05);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'shop') {
      ctx.fillStyle = '#ffd000';
      ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill();
      // Crosshair reticle
      ctx.strokeStyle = '#181408';
      ctx.lineWidth = Math.max(1.2, size * 0.22);
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2);
      ctx.moveTo(-size * 0.7, 0); ctx.lineTo(size * 0.7, 0);
      ctx.moveTo(0, -size * 0.7); ctx.lineTo(0, size * 0.7);
      ctx.stroke();
    } else if (kind === 'spray') {
      ctx.fillStyle = '#00f0ff';
      ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill();
      // Wrench / spray can bar
      ctx.strokeStyle = '#071a20';
      ctx.lineWidth = Math.max(1.6, size * 0.32);
      ctx.beginPath();
      ctx.moveTo(-size * 0.45, size * 0.45);
      ctx.lineTo(size * 0.45, -size * 0.45);
      ctx.stroke();
      ctx.fillStyle = '#071a20';
      ctx.beginPath(); ctx.arc(size * 0.38, -size * 0.38, size * 0.22, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'race') {
      ctx.fillStyle = '#ff7b00';
      ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill();
      // Checkered mini flag
      const s = size * 0.32;
      ctx.fillStyle = '#111';
      ctx.fillRect(-s, -s, s, s);
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, -s, s, s);
      ctx.fillRect(-s, 0, s, s);
    } else if (kind === 'airport') {
      ctx.fillStyle = '#a78bfa';
      ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill();
      // Airplane silhouette
      ctx.fillStyle = '#120d26';
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.65);
      ctx.lineTo(size * 0.16, -size * 0.15);
      ctx.lineTo(size * 0.65, size * 0.15);
      ctx.lineTo(size * 0.15, size * 0.15);
      ctx.lineTo(size * 0.15, size * 0.55);
      ctx.lineTo(size * 0.35, size * 0.68);
      ctx.lineTo(-size * 0.35, size * 0.68);
      ctx.lineTo(-size * 0.15, size * 0.55);
      ctx.lineTo(-size * 0.15, size * 0.15);
      ctx.lineTo(-size * 0.65, size * 0.15);
      ctx.lineTo(-size * 0.16, -size * 0.15);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'dock') {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#082032';
      ctx.lineWidth = Math.max(1.4, size * 0.22);
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.5); ctx.lineTo(0, size * 0.45);
      ctx.arc(0, size * 0.12, size * 0.42, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else if (kind === 'island') {
      ctx.fillStyle = '#34d399';
      ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#052e16';
      ctx.beginPath(); ctx.arc(0, 0, size * 0.38, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'mission') {
      ctx.fillStyle = '#ff2a85';
      ctx.beginPath();
      ctx.moveTo(0, -size * 1.15);
      ctx.lineTo(size * 1.15, 0);
      ctx.lineTo(0, size * 1.15);
      ctx.lineTo(-size * 1.15, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 0, size * 0.32, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'waypoint') {
      ctx.fillStyle = '#00f0ff';
      ctx.beginPath(); ctx.arc(0, 0, size * 0.85, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 0, size * 0.34, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'club') {
      // Pink GTA "Heel" (Каблук) Icon
      ctx.fillStyle = '#ff2a85';
      ctx.beginPath(); ctx.arc(0, 0, size * 1.15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-size * 0.55, size * 0.35);
      ctx.lineTo(size * 0.10, size * 0.35);
      ctx.lineTo(size * 0.42, -size * 0.45);
      ctx.lineTo(size * 0.56, -size * 0.45);
      ctx.lineTo(size * 0.52, size * 0.45);
      ctx.lineTo(size * 0.36, size * 0.45);
      ctx.lineTo(size * 0.32, 0);
      ctx.lineTo(-size * 0.08, size * 0.48);
      ctx.lineTo(-size * 0.55, size * 0.48);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'police') {
      ctx.fillStyle = Math.floor(Date.now() / 220) % 2 === 0 ? '#ff294c' : '#2d8bff';
      ctx.beginPath(); ctx.arc(0, 0, size * 0.78, 0, Math.PI * 2); ctx.fill();
    }

    if (label) {
      ctx.fillStyle = 'rgba(8, 10, 22, 0.82)';
      const wTxt = ctx.measureText(label).width + 8;
      ctx.fillRect(size + 5, -7, wTxt, 14);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 9.5px Montserrat, sans-serif';
      ctx.fillText(label, size + 9, 3.5);
    }
    ctx.restore();
  }

  // Satellite-Vector Map Base with Terrain, Pier, Runway, Roads, & Real Building Footprints
  function drawMapBase(ctx, w, h, centerX, centerZ, scale) {
    ctx.fillStyle = '#181e2c';
    ctx.fillRect(0, 0, w, h);

    const toScreen = (wx, wz) => ({
      sx: w / 2 + (wx - centerX) * scale,
      sy: h / 2 + (wz - centerZ) * scale
    });

    // Ocean Water + Shallow Turquoise Shoreline
    const oceanP = toScreen(GTA6.World.OCEAN_X, -600);
    ctx.fillStyle = '#0a486b';
    ctx.fillRect(oceanP.sx, 0, w - oceanP.sx + 400, h);
    ctx.fillStyle = '#12739e';
    ctx.fillRect(oceanP.sx, 0, Math.max(3, 14 * scale), h);

    // Sandy Beach & Boardwalk
    const beachP = toScreen(218, -600);
    ctx.fillStyle = '#cbb07c';
    ctx.fillRect(beachP.sx, 0, oceanP.sx - beachP.sx, h);
    const bwP = toScreen(206, -600);
    ctx.fillStyle = '#8f6540';
    ctx.fillRect(bwP.sx, 0, 14 * scale, h);

    // Marina Pier
    const pierTL = toScreen(286, 32);
    ctx.fillStyle = '#9c6e46';
    ctx.fillRect(pierTL.sx, pierTL.sy, 104 * scale, 16 * scale);

    // Starfish Island + Bridge
    const islTL = toScreen(435, -225);
    ctx.fillStyle = '#cbb07c';
    ctx.fillRect(islTL.sx, islTL.sy, 180 * scale, 250 * scale);
    const islGrass = toScreen(447, -212);
    ctx.fillStyle = '#255f3b';
    ctx.fillRect(islGrass.sx, islGrass.sy, 156 * scale, 224 * scale);
    const brTL = toScreen(230, -110);
    ctx.fillStyle = '#475569';
    ctx.fillRect(brTL.sx, brTL.sy, 235 * scale, 20 * scale);
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1;
    ctx.strokeRect(brTL.sx, brTL.sy, 235 * scale, 20 * scale);

    // Airport Asphalt Apron & Runway Centerline
    const rwyTL = toScreen(-582, 150);
    ctx.fillStyle = '#232836';
    ctx.fillRect(rwyTL.sx, rwyTL.sy, 54 * scale, 280 * scale);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = Math.max(1, 1.5 * scale);
    ctx.setLineDash([6 * scale, 6 * scale]);
    const rwyMid = toScreen(-555, 160);
    const rwyEnd = toScreen(-555, 420);
    ctx.beginPath();
    ctx.moveTo(rwyMid.sx, rwyMid.sy);
    ctx.lineTo(rwyEnd.sx, rwyEnd.sy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Vice Plaza Park & Fountain
    const parkTL = toScreen(-125, -85);
    ctx.fillStyle = '#26613d';
    ctx.fillRect(parkTL.sx, parkTL.sy, 110 * scale, 110 * scale);
    const fnt = toScreen(-70, -30);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(fnt.sx, fnt.sy, Math.max(2.5, 11 * scale), 0, Math.PI * 2); ctx.fill();

    // Roads with Border Curbs
    const rw = GTA6.World.ROAD_WIDTH * scale;
    ctx.fillStyle = '#2d3444';
    GTA6.World.ROAD_XS.forEach(rx => {
      const p = toScreen(rx, 0);
      ctx.fillRect(p.sx - rw / 2, 0, rw, h);
    });
    GTA6.World.ROAD_ZS.forEach(rz => {
      const p = toScreen(0, rz);
      ctx.fillRect(0, p.sy - rw / 2, w, rw);
    });

    // Subtle Centerlines on Roads
    ctx.strokeStyle = 'rgba(229, 169, 34, 0.35)';
    ctx.lineWidth = 1;
    GTA6.World.ROAD_XS.forEach(rx => {
      const p = toScreen(rx, 0);
      ctx.beginPath(); ctx.moveTo(p.sx, 0); ctx.lineTo(p.sx, h); ctx.stroke();
    });
    GTA6.World.ROAD_ZS.forEach(rz => {
      const p = toScreen(0, rz);
      ctx.beginPath(); ctx.moveTo(0, p.sy); ctx.lineTo(w, p.sy); ctx.stroke();
    });

    // Architectural Building Footprints from World Colliders!
    const cols = GTA6.World.getColliders();
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.tag === 'fountain') continue;
      const tl = toScreen(c.minX, c.minZ);
      const bw = (c.maxX - c.minX) * scale;
      const bh = (c.maxZ - c.minZ) * scale;
      if (tl.sx + bw < 0 || tl.sx > w || tl.sy + bh < 0 || tl.sy > h) continue;

      if (c.tag === 'safehouse') ctx.fillStyle = '#473054';
      else if (c.tag === 'bank' || c.tag === 'policehq') ctx.fillStyle = '#33415c';
      else if (c.tag === 'container') ctx.fillStyle = '#5c3c36';
      else ctx.fillStyle = c.height > 45 ? '#354159' : '#2a3245';

      ctx.fillRect(tl.sx, tl.sy, Math.max(2, bw), Math.max(2, bh));
      ctx.strokeStyle = c.height > 45 ? 'rgba(0, 240, 255, 0.28)' : 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(tl.sx, tl.sy, Math.max(2, bw), Math.max(2, bh));
    }

    return toScreen;
  }

  function ensureMinimapCache() {
    if (minimapCache) return minimapCache;
    const cw = Math.ceil((CACHE_WORLD_MAX_X - CACHE_WORLD_MIN_X) * CACHE_SCALE);
    const ch = Math.ceil((CACHE_WORLD_MAX_Z - CACHE_WORLD_MIN_Z) * CACHE_SCALE);
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const cctx = c.getContext('2d');
    const centerX = (CACHE_WORLD_MIN_X + CACHE_WORLD_MAX_X) * 0.5;
    const centerZ = (CACHE_WORLD_MIN_Z + CACHE_WORLD_MAX_Z) * 0.5;
    drawMapBase(cctx, cw, ch, centerX, centerZ, CACHE_SCALE);
    minimapCache = c;
    return c;
  }

  function renderMinimap(game) {
    const canvas = document.getElementById('minimapCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const scale = 0.25;
    const cache = ensureMinimapCache();

    // Fast single-drawImage crop from offscreen pre-baked map!
    ctx.fillStyle = '#0a486b';
    ctx.fillRect(0, 0, w, h);
    const srcW = (w / scale) * CACHE_SCALE;
    const srcH = (h / scale) * CACHE_SCALE;
    const srcX = (game.player.x - CACHE_WORLD_MIN_X) * CACHE_SCALE - srcW * 0.5;
    const srcY = (game.player.z - CACHE_WORLD_MIN_Z) * CACHE_SCALE - srcH * 0.5;
    ctx.drawImage(cache, srcX, srcY, srcW, srcH, 0, 0, w, h);

    const toScreen = (wx, wz) => ({
      sx: w / 2 + (wx - game.player.x) * scale,
      sy: h / 2 + (wz - game.player.z) * scale
    });

    const pois = GTA6.World.POIS;
    const drawMiniIcon = (x, z, kind) => {
      const p = toScreen(x, z);
      // Clamp icons onto radar edge if outside view so player knows direction!
      const pad = 9;
      const cx = Math.max(pad, Math.min(w - pad, p.sx));
      const cy = Math.max(pad, Math.min(h - pad, p.sy));
      drawMapIcon(ctx, cx, cy, kind, 5.2);
    };
    drawMiniIcon(pois.safeHouse.x, pois.safeHouse.z, 'home');
    drawMiniIcon(pois.stripClub.x, pois.stripClub.z, 'club');
    drawMiniIcon(pois.ammuNation.x, pois.ammuNation.z, 'shop');
    drawMiniIcon(pois.payNSpray.x, pois.payNSpray.z, 'spray');
    drawMiniIcon(pois.streetRace.x, pois.streetRace.z, 'race');

    if (game.waypoint) {
      const wp = toScreen(game.waypoint.x, game.waypoint.z);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(w / 2, h / 2); ctx.lineTo(wp.sx, wp.sy); ctx.stroke();
      drawMiniIcon(game.waypoint.x, game.waypoint.z, 'waypoint');
    }

    const tgt = GTA6.Missions.getTargetCoords();
    if (tgt) {
      const tp = toScreen(tgt.x, tgt.z);
      ctx.strokeStyle = '#ff2a85';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(w / 2, h / 2); ctx.lineTo(tp.sx, tp.sy); ctx.stroke();
      ctx.setLineDash([]);
      drawMiniIcon(tgt.x, tgt.z, 'mission');
    }

    game.vehicles.forEach(v => {
      if (v.driver === 'police' && !v.dead) {
        const p = toScreen(v.x, v.z);
        if (p.sx >= 0 && p.sx <= w && p.sy >= 0 && p.sy <= h) {
          drawMapIcon(ctx, p.sx, p.sy, 'police', 4.5);
        }
      }
    });

    // Online Remote Players & AI Bots on Minimap
    if (GTA6.Net && GTA6.Net.isOnline()) {
      GTA6.Net.getRemotePlayers().forEach(rp => {
        if (rp.alive) drawMiniIcon(rp.x, rp.z, 'waypoint');
      });
    }
    if (game.bots) {
      game.bots.forEach(b => {
        if (!b.alive) return;
        const p = toScreen(b.x, b.z);
        if (p.sx >= 2 && p.sx <= w - 2 && p.sy >= 2 && p.sy <= h - 2) {
          ctx.fillStyle = b.role === 'ally' ? '#2ee58f' : (b.role === 'cop' ? '#38bdf8' : '#ff7b00');
          ctx.beginPath(); ctx.arc(p.sx, p.sy, 3, 0, Math.PI * 2); ctx.fill();
        }
      });
    }

    // Camera FOV Sight Cone + Player Chevron in Center
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-game.camYaw);
    const fovGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    fovGrad.addColorStop(0, 'rgba(0, 240, 255, 0.28)');
    fovGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    ctx.fillStyle = fovGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 34, -Math.PI / 2 - 0.45, -Math.PI / 2 + 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-game.player.rotY + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0b1020';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function renderFullMap(game) {
    const canvas = document.getElementById('fullMapCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const scale = 0.52;
    const toScreen = drawMapBase(ctx, w, h, 0, -20, scale);

    ctx.font = 'bold 11px Montserrat, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    const labels = [
      ['ДАУНТАУН ВАЙС', -70, -185],
      ['ОУШЕН-БИЧ', 225, -240],
      ['ОСТРОВ СТАРФИШ', 465, -100],
      ['МАЛ. ГАВАНА', -340, -140],
      ['АЭРОПОРТ', -580, 260],
      ['ПОРТ ВАЙС-СИТИ', -40, 260],
      ['ЗАЛИВ ВАЙС-БЕЙ', 350, -240]
    ];
    labels.forEach(([txt, lx, lz]) => {
      const p = toScreen(lx, lz);
      ctx.fillText(txt, p.sx, p.sy);
    });

    const pois = GTA6.World.POIS;
    const mark = (poi, kind, label) => {
      const p = toScreen(poi.x, poi.z);
      drawMapIcon(ctx, p.sx, p.sy, kind, 7.5, label);
    };
    mark(pois.safeHouse, 'home', 'Убежище');
    mark(pois.stripClub, 'club', 'Каблук (Клуб)');
    mark(pois.ammuNation, 'shop', 'Ammu-Nation');
    mark(pois.payNSpray, 'spray', "Pay'n'Spray");
    mark(pois.streetRace, 'race', 'Гонка');
    mark(pois.marinaPier, 'dock', 'Пристань');
    mark(pois.airport, 'airport', 'Аэропорт');
    mark(pois.starfish, 'island', 'Старфиш');

    const tgt = GTA6.Missions.getTargetCoords();
    if (tgt) {
      const tp = toScreen(tgt.x, tgt.z);
      drawMapIcon(ctx, tp.sx, tp.sy, 'mission', 8.5, 'ЦЕЛЬ МИССИИ');
    }

    if (game.waypoint) {
      const wp = toScreen(game.waypoint.x, game.waypoint.z);
      drawMapIcon(ctx, wp.sx, wp.sy, 'waypoint', 8, 'GPS Метка');
    }

    if (GTA6.Net && GTA6.Net.isOnline()) {
      GTA6.Net.getRemotePlayers().forEach(rp => {
        if (rp.alive) {
          const p = toScreen(rp.x, rp.z);
          drawMapIcon(ctx, p.sx, p.sy, 'waypoint', 7, rp.nick);
        }
      });
    }

    const pp = toScreen(game.player.x, game.player.z);
    ctx.save();
    ctx.translate(pp.sx, pp.sy);
    ctx.rotate(-game.player.rotY + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ff2a85';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6.5, 7);
    ctx.lineTo(0, 3.5);
    ctx.lineTo(-6.5, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function renderFrame() {
    renderer.render(scene, camera);
  }

  return {
    init,
    getScene: () => scene,
    getCamera: () => camera,
    updateAtmosphere,
    updateVehicleHeadlight,
    flashMuzzle,
    spawnTracer,
    spawnExplosion,
    spawnParticle,
    updateEffects,
    renderMinimap,
    renderFullMap,
    renderFrame
  };
})();
