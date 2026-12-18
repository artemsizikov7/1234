window.GTA6 = window.GTA6 || {};

GTA6.Textures = (function () {
  const cache = {};

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function toTexture(canvas, repeatX = 1, repeatY = 1, srgb = true) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 4;
    if (srgb && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createAsphalt() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#262934';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4500; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const v = 30 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect(x, y, 2, 2);
    }
    // Subtle tire wear bands
    ctx.fillStyle = 'rgba(15,17,22,0.22)';
    ctx.fillRect(42, 0, 36, 256);
    ctx.fillRect(178, 0, 36, 256);
    return toTexture(c, 1, 1);
  }

  function createRoadSegment(isVertical) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#252833';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3200; i++) {
      const v = 32 + Math.floor(Math.random() * 22);
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 5})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    // Double yellow center line + white edge lines
    if (isVertical) {
      ctx.fillStyle = '#e5a922';
      ctx.fillRect(123, 0, 4, 256);
      ctx.fillRect(130, 0, 4, 256);
      ctx.fillStyle = 'rgba(240,245,255,0.75)';
      ctx.fillRect(10, 0, 4, 256);
      ctx.fillRect(242, 0, 4, 256);
      // Dashed lane dividers
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let y = 12; y < 256; y += 64) {
        ctx.fillRect(66, y, 3, 30);
        ctx.fillRect(187, y, 3, 30);
      }
    } else {
      ctx.fillStyle = '#e5a922';
      ctx.fillRect(0, 123, 256, 4);
      ctx.fillRect(0, 130, 256, 4);
      ctx.fillStyle = 'rgba(240,245,255,0.75)';
      ctx.fillRect(0, 10, 256, 4);
      ctx.fillRect(0, 242, 256, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let x = 12; x < 256; x += 64) {
        ctx.fillRect(x, 66, 30, 3);
        ctx.fillRect(x, 187, 30, 3);
      }
    }
    return toTexture(c, 1, 1);
  }

  function createIntersection() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#252833';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3000; i++) {
      const v = 30 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    // Zebra crosswalks on all 4 sides
    ctx.fillStyle = 'rgba(245,248,255,0.8)';
    for (let i = 20; i < 236; i += 24) {
      ctx.fillRect(i, 8, 12, 26);
      ctx.fillRect(i, 222, 12, 26);
      ctx.fillRect(8, i, 26, 12);
      ctx.fillRect(222, i, 26, 12);
    }
    return toTexture(c, 1, 1);
  }

  function createSidewalk() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#b9b4a8';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(70,65,60,0.28)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= 256; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
    }
    for (let y = 0; y <= 256; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    }
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    return toTexture(c, 1, 1);
  }

  function createSand() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e8d2a6';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,248,220,0.25)' : 'rgba(195,165,115,0.25)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
    }
    return toTexture(c, 8, 24);
  }

  function createBoardwalk() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#9c6e46';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      ctx.fillStyle = (y / 16) % 2 === 0 ? '#a9794f' : '#94663e';
      ctx.fillRect(0, y, 256, 14);
      ctx.fillStyle = '#5c3b20';
      ctx.fillRect(0, y + 14, 256, 2);
    }
    return toTexture(c, 2, 16);
  }

  function createGrass() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2d6e44';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3500; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? '#3a8454' : '#245836';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
    }
    return toTexture(c, 6, 6);
  }

  // Facade generator returns { map, emissiveMap }
  function createFacade(style, baseHex, accentHex) {
    const c = makeCanvas(256, 512);
    const e = makeCanvas(256, 512);
    const ctx = c.getContext('2d');
    const ectx = e.getContext('2d');

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 512);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, 256, 512);

    if (style === 'skyscraper') {
      // Curtain wall vertical mullions
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 4, 512);
      const rows = 16;
      const cols = 8;
      for (let r = 0; r < rows; r++) {
        const y = r * 32 + 6;
        // Horizontal spandrel
        ctx.fillStyle = 'rgba(15, 24, 38, 0.55)';
        ctx.fillRect(0, r * 32, 256, 6);
        for (let col = 0; col < cols; col++) {
          const x = col * 32 + 5;
          const lit = Math.random() < 0.45;
          ctx.fillStyle = lit ? '#8fd8ff' : '#1b2b3d';
          ctx.fillRect(x, y, 22, 22);
          if (lit) {
            ectx.fillStyle = Math.random() < 0.25 ? '#ff7ac6' : (Math.random() < 0.5 ? '#ffe7a3' : '#70e8ff');
            ectx.fillRect(x + 1, y + 1, 20, 20);
          }
        }
      }
    } else if (style === 'artdeco') {
      // Pastel stucco + horizontal banding + glowing neon strip
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(0, 0, 256, 22);
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 22, 256, 8);
      ectx.fillStyle = accentHex;
      ectx.fillRect(0, 22, 256, 8);

      for (let r = 1; r < 10; r++) {
        const y = r * 48 + 10;
        for (let col = 0; col < 5; col++) {
          const x = col * 48 + 12;
          const lit = Math.random() < 0.55;
          ctx.fillStyle = lit ? '#ffe6b3' : '#263044';
          ctx.fillRect(x, y, 28, 30);
          // Balcony rail
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.fillRect(x - 4, y + 24, 36, 4);
          if (lit) {
            ectx.fillStyle = Math.random() < 0.3 ? '#ff4fa3' : '#ffd584';
            ectx.fillRect(x + 2, y + 2, 24, 22);
          }
        }
      }
      // Ground floor neon lobby
      ctx.fillStyle = '#1d1430';
      ctx.fillRect(16, 456, 224, 56);
      ectx.fillStyle = accentHex;
      ectx.fillRect(20, 458, 216, 10);
    } else if (style === 'barrio') {
      for (let r = 0; r < 8; r++) {
        const y = r * 64 + 14;
        for (let col = 0; col < 4; col++) {
          const x = col * 64 + 14;
          const lit = Math.random() < 0.4;
          ctx.fillStyle = '#4e3528';
          ctx.fillRect(x - 3, y - 3, 40, 44);
          ctx.fillStyle = lit ? '#ffd38c' : '#221a24';
          ctx.fillRect(x, y, 34, 38);
          if (lit) {
            ectx.fillStyle = '#ffbe6b';
            ectx.fillRect(x + 2, y + 2, 30, 34);
          }
        }
      }
      // Shop awning on ground
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 442, 256, 18);
    } else {
      // Industrial / Port warehouse
      for (let x = 0; x < 256; x += 16) {
        ctx.fillStyle = (x / 16) % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
        ctx.fillRect(x, 0, 8, 512);
      }
      // Hazard stripe near bottom
      ctx.fillStyle = '#e5a922';
      ctx.fillRect(0, 460, 256, 16);
      for (let x = -32; x < 280; x += 32) {
        ctx.fillStyle = '#1b1d24';
        ctx.beginPath();
        ctx.moveTo(x, 460); ctx.lineTo(x + 16, 460);
        ctx.lineTo(x + 4, 476); ctx.lineTo(x - 12, 476);
        ctx.closePath(); ctx.fill();
      }
    }

    return {
      map: toTexture(c, 1, 1, true),
      emissiveMap: toTexture(e, 1, 1, true)
    };
  }

  function createContainer(colorHex) {
    const c = makeCanvas(256, 128);
    const ctx = c.getContext('2d');
    ctx.fillStyle = colorHex;
    ctx.fillRect(0, 0, 256, 128);
    for (let x = 8; x < 248; x += 14) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, 8, 6, 112);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + 6, 8, 3, 112);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 120);
    return toTexture(c, 1, 1);
  }

  function createInteriorFloor(mode) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    if (mode === 'marble') {
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.moveTo(Math.random() * 256, 0);
        ctx.bezierCurveTo(Math.random() * 256, 80, Math.random() * 256, 170, Math.random() * 256, 256);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(30,41,59,0.22)';
      ctx.lineWidth = 2;
      for (let x = 0; x <= 256; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, x); ctx.lineTo(256, x); ctx.stroke();
      }
    } else if (mode === 'shop') {
      for (let y = 0; y < 256; y += 32) {
        for (let x = 0; x < 256; x += 32) {
          ctx.fillStyle = ((x / 32 + y / 32) % 2 === 0) ? '#262b38' : '#1b1f2a';
          ctx.fillRect(x, y, 32, 32);
        }
      }
    } else if (mode === 'club') {
      ctx.fillStyle = '#12071e';
      ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) {
        for (let x = 0; x < 256; x += 32) {
          const check = ((x / 32) + (y / 32)) % 2 === 0;
          ctx.fillStyle = check ? '#1b0c2e' : '#120720';
          ctx.fillRect(x + 2, y + 2, 28, 28);
          ctx.strokeStyle = check ? 'rgba(255,42,133,0.45)' : 'rgba(0,240,255,0.35)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 2, y + 2, 28, 28);
        }
      }
    } else {
      ctx.fillStyle = '#6f482b';
      ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 24) {
        ctx.fillStyle = (y / 24) % 2 === 0 ? '#7b5132' : '#654025';
        ctx.fillRect(0, y, 256, 22);
        ctx.fillStyle = '#3b2413';
        ctx.fillRect(0, y + 22, 256, 2);
      }
    }
    return toTexture(c, 4, 4);
  }

  function createSignTexture(title, bgHex, accentHex) {
    const c = makeCanvas(512, 128);
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = accentHex;
    ctx.font = '900 54px Montserrat, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 66);
    return toTexture(c, 1, 1);
  }

  function get(key) {
    if (cache[key]) return cache[key];
    switch (key) {
      case 'asphalt': cache[key] = createAsphalt(); break;
      case 'roadV': cache[key] = createRoadSegment(true); break;
      case 'roadH': cache[key] = createRoadSegment(false); break;
      case 'intersection': cache[key] = createIntersection(); break;
      case 'sidewalk': cache[key] = createSidewalk(); break;
      case 'sand': cache[key] = createSand(); break;
      case 'boardwalk': cache[key] = createBoardwalk(); break;
      case 'grass': cache[key] = createGrass(); break;
      case 'facade_sky_1': cache[key] = createFacade('skyscraper', '#1b2c44', '#00f0ff'); break;
      case 'facade_sky_2': cache[key] = createFacade('skyscraper', '#262344', '#ff2a85'); break;
      case 'facade_art_pink': cache[key] = createFacade('artdeco', '#f4a8c4', '#ff2a85'); break;
      case 'facade_art_mint': cache[key] = createFacade('artdeco', '#9be2d8', '#00f0ff'); break;
      case 'facade_art_cream': cache[key] = createFacade('artdeco', '#f0dec2', '#ff8c24'); break;
      case 'facade_barrio_1': cache[key] = createFacade('barrio', '#d6825c', '#e63946'); break;
      case 'facade_barrio_2': cache[key] = createFacade('barrio', '#dfb26b', '#2a9d8f'); break;
      case 'facade_port': cache[key] = createFacade('port', '#4b5563', '#f59e0b'); break;
      case 'cont_red': cache[key] = createContainer('#b83232'); break;
      case 'cont_blue': cache[key] = createContainer('#275b9e'); break;
      case 'cont_teal': cache[key] = createContainer('#1f8a7c'); break;
      case 'cont_gold': cache[key] = createContainer('#c88a22'); break;
      case 'floor_marble': cache[key] = createInteriorFloor('marble'); break;
      case 'floor_shop': cache[key] = createInteriorFloor('shop'); break;
      case 'floor_wood': cache[key] = createInteriorFloor('wood'); break;
      case 'floor_club': cache[key] = createInteriorFloor('club'); break;
      case 'sign_ammu': cache[key] = createSignTexture('AMMU-NATION', '#1a120b', '#ffd000'); break;
      case 'sign_home': cache[key] = createSignTexture('OCEAN VIEW', '#1f0e29', '#ff2a85'); break;
      case 'sign_bank': cache[key] = createSignTexture('VICE BANK', '#0f172a', '#38bdf8'); break;
      case 'sign_spray': cache[key] = createSignTexture("PAY'N'SPRAY", '#091e26', '#00f0ff'); break;
      case 'sign_club': cache[key] = createSignTexture('КАБЛУК CLUB', '#1c0622', '#ff2a85'); break;
      default: cache[key] = createAsphalt();
    }
    return cache[key];
  }

  return { get };
})();
