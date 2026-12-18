window.GTA6 = window.GTA6 || {};

GTA6.Net = (function () {
  let ws = null;
  let online = false;
  let myId = null;
  let myNick = 'Игрок';
  let sceneRef = null;
  let callbacksRef = null;
  let sendTimer = 0;

  const remotePlayers = new Map(); // id -> { id, nick, charId, x, y, z, tx, ty, tz, rotY, tRotY, speed, weaponId, vehicleType, hp, maxHp, armor, kills, deaths, alive, mesh, vehMesh, vehType, labelSprite, labelCtx, lastHp }

  function makeNameSprite(nick, hp, maxHp) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(3.2, 0.8, 1);
    sprite.position.y = 2.95;
    drawLabel(ctx, tex, nick, hp, maxHp);
    return { sprite, ctx, tex };
  }

  function drawLabel(ctx, tex, nick, hp, maxHp) {
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = 'rgba(10, 12, 24, 0.78)';
    ctx.fillRect(16, 6, 224, 50);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 6, 224, 50);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Montserrat, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(nick, 128, 30);

    // HP Bar
    const ratio = Math.max(0, Math.min(1, hp / (maxHp || 100)));
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(36, 39, 184, 8);
    ctx.fillStyle = ratio > 0.4 ? '#2ee58f' : '#ff294c';
    ctx.fillRect(36, 39, 184 * ratio, 8);
    tex.needsUpdate = true;
  }

  function spawnRemotePlayer(data) {
    if (!sceneRef || data.id === myId) return;
    if (remotePlayers.has(data.id)) {
      updateRemoteTarget(data);
      return;
    }

    const isJason = data.charId === 'jason';
    const cfg = isJason
      ? { glbKey: 'soldier', shirt: 0x168aad, jacket: 0x168aad, pants: 0x2b3648, hair: 0x3b2a1e, cap: true, sunglasses: true, defaultWeapon: data.weaponId || 'pistol' }
      : { glbKey: 'soldier', shirt: 0xff2a85, jacket: 0xff2a85, pants: 0x1c2541, hair: 0x1c1412, ponytail: true, defaultWeapon: data.weaponId || 'pistol' };

    const mesh = GTA6.Entities.createHumanoidMesh(cfg);
    mesh.position.set(data.x, data.y, data.z);
    const lbl = makeNameSprite(data.nick, data.hp, 100);
    mesh.add(lbl.sprite);
    sceneRef.add(mesh);

    const rp = {
      id: data.id,
      nick: data.nick,
      charId: data.charId,
      x: data.x, y: data.y, z: data.z,
      tx: data.x, ty: data.y, tz: data.z,
      rotY: data.rotY || 0, tRotY: data.rotY || 0,
      speed: 0,
      weaponId: data.weaponId || 'pistol',
      vehicleType: data.vehicleType || null,
      rolling: false, reloading: false,
      hp: data.hp, maxHp: 100, armor: data.armor || 0,
      kills: data.kills || 0, deaths: data.deaths || 0,
      alive: data.alive !== false,
      mesh,
      vehMesh: null,
      vehType: null,
      labelSprite: lbl.sprite,
      labelCtx: lbl.ctx,
      labelTex: lbl.tex,
      lastHp: data.hp
    };
    remotePlayers.set(data.id, rp);
    updateRemoteVehicleMesh(rp);
  }

  function updateRemoteVehicleMesh(rp) {
    if (!sceneRef) return;
    if (rp.vehicleType !== rp.vehType) {
      if (rp.vehMesh) {
        sceneRef.remove(rp.vehMesh);
        rp.vehMesh = null;
      }
      rp.vehType = rp.vehicleType;
      if (rp.vehType && GTA6.Entities.VEHICLE_SPECS[rp.vehType]) {
        const vObj = GTA6.Entities.createVehicle(sceneRef, rp.vehType, rp.x, rp.z, rp.rotY);
        rp.vehMesh = vObj.mesh;
      }
    }
    if (rp.vehMesh) {
      rp.vehMesh.visible = rp.alive;
      rp.vehMesh.position.set(rp.x, rp.y, rp.z);
      rp.vehMesh.rotation.y = rp.rotY;
      rp.mesh.visible = false;
      rp.labelSprite.position.y = 3.2;
      if (!rp.vehMesh.children.includes(rp.labelSprite)) rp.vehMesh.add(rp.labelSprite);
    } else {
      rp.mesh.visible = rp.alive;
      rp.labelSprite.position.y = 2.95;
      if (!rp.mesh.children.includes(rp.labelSprite)) rp.mesh.add(rp.labelSprite);
    }
  }

  function updateRemoteTarget(data) {
    const rp = remotePlayers.get(data.id);
    if (!rp) return spawnRemotePlayer(data);
    rp.tx = data.x; rp.ty = data.y; rp.tz = data.z;
    rp.tRotY = data.rotY || 0;
    rp.speed = data.speed || 0;
    rp.weaponId = data.weaponId || 'pistol';
    rp.vehicleType = data.vehicleType || null;
    rp.rolling = !!data.rolling;
    rp.reloading = !!data.reloading;
    rp.hp = data.hp;
    rp.armor = data.armor || 0;
    rp.kills = data.kills || 0;
    rp.deaths = data.deaths || 0;
    rp.alive = data.alive !== false;

    if (rp.hp !== rp.lastHp) {
      rp.lastHp = rp.hp;
      drawLabel(rp.labelCtx, rp.labelTex, rp.nick, rp.hp, rp.maxHp);
    }
    updateRemoteVehicleMesh(rp);
  }

  function removeRemotePlayer(id) {
    const rp = remotePlayers.get(id);
    if (!rp) return;
    if (sceneRef) {
      sceneRef.remove(rp.mesh);
      if (rp.vehMesh) sceneRef.remove(rp.vehMesh);
    }
    remotePlayers.delete(id);
  }

  function clearAllRemote() {
    for (const id of Array.from(remotePlayers.keys())) removeRemotePlayer(id);
  }

  function addChatMessage(nick, text, isSystem = false) {
    const log = document.getElementById('chatLog');
    if (!log) return;
    const line = document.createElement('div');
    line.className = `chat-line ${isSystem ? 'sys' : ''}`;
    line.innerHTML = isSystem ? `<span>${text}</span>` : `<b>${nick}:</b> ${text}`;
    log.appendChild(line);
    while (log.children.length > 7) log.removeChild(log.firstChild);
    log.scrollTop = log.scrollHeight;
  }

  function addKillFeed(killer, victim, weaponId) {
    const box = document.getElementById('killFeed');
    if (!box) return;
    const w = GTA6.Entities.WEAPONS.find(x => x.id === weaponId);
    const icon = w ? w.icon : '💥';
    const item = document.createElement('div');
    item.className = 'kill-item';
    item.innerHTML = `<span class="kf-k">${killer}</span> <span class="kf-i">${icon}</span> <span class="kf-v">${victim}</span>`;
    box.appendChild(item);
    setTimeout(() => item.remove(), 5500);
  }

  function updateOnlineBadge() {
    const badge = document.getElementById('onlineBadge');
    if (!badge) return;
    if (!online) {
      badge.classList.add('hidden');
      return;
    }
    badge.classList.remove('hidden');
    const count = remotePlayers.size + 1;
    badge.textContent = `ОНЛАЙН: ${count} • ${myNick}`;
  }

  function connect(nick, charId, scene, callbacks, customUrl = '') {
    disconnect();
    sceneRef = scene;
    callbacksRef = callbacks;
    myNick = (nick || '').trim() || `Player_${Math.floor(100 + Math.random() * 899)}`;

    let wsUrl = (customUrl || '').trim();
    if (!wsUrl) {
      const qsWs = new URLSearchParams(location.search).get('ws');
      if (qsWs) {
        wsUrl = qsWs.trim();
      } else if (location.hostname.endsWith('.github.io')) {
        addChatMessage('СИСТЕМА', 'На GitHub Pages доступен одиночный режим и AI-боты. Для PvP-онлайна запустите server.js и передайте ?ws=wss://ваш-туннель/ws', true);
        return false;
      } else if (location.protocol === 'http:' || location.protocol === 'https:') {
        const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
        wsUrl = `${proto}//${location.host}/ws`;
      } else {
        wsUrl = 'ws://localhost:8765/ws';
      }
    }

    try {
      ws = new WebSocket(wsUrl);
    } catch (e) {
      addChatMessage('СИСТЕМА', 'Не удалось подключиться к серверу', true);
      return false;
    }

    ws.onopen = () => {
      online = true;
      ws.send(JSON.stringify({ type: 'join', nick: myNick, charId }));
      document.getElementById('onlineHud').classList.remove('hidden');
      updateOnlineBadge();
    };

    ws.onmessage = ev => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch (_) { return; }

      if (msg.type === 'welcome') {
        myId = msg.id;
        myNick = msg.nick;
        if (callbacksRef && callbacksRef.onWelcome) callbacksRef.onWelcome(msg);
        (msg.peers || []).forEach(spawnRemotePlayer);
        updateOnlineBadge();
        addChatMessage('СИСТЕМА', `Вы подключились как ${myNick}`, true);
      } else if (msg.type === 'player_join') {
        spawnRemotePlayer(msg.player);
        updateOnlineBadge();
      } else if (msg.type === 'player_leave') {
        removeRemotePlayer(msg.id);
        updateOnlineBadge();
      } else if (msg.type === 'snapshot') {
        const seen = new Set();
        (msg.players || []).forEach(ps => {
          if (ps.id === myId) return;
          seen.add(ps.id);
          updateRemoteTarget(ps);
        });
        for (const id of Array.from(remotePlayers.keys())) {
          if (!seen.has(id)) removeRemotePlayer(id);
        }
        updateOnlineBadge();
      } else if (msg.type === 'remote_shoot') {
        if (msg.id !== myId) {
          GTA6.Renderer.spawnTracer(msg.ox, msg.oy, msg.oz, msg.ex, msg.ey, msg.ez, 0x00f0ff);
          GTA6.Audio.playGunshot(msg.weaponId || 'pistol');
        }
      } else if (msg.type === 'remote_explode') {
        GTA6.Renderer.spawnExplosion(msg.x, msg.y, msg.z, 1.25);
      } else if (msg.type === 'damaged') {
        if (msg.targetId === myId && callbacksRef && callbacksRef.onSelfDamaged) {
          callbacksRef.onSelfDamaged(msg.hp, msg.armor, msg.dmg);
        } else if (msg.attackerId === myId && callbacksRef && callbacksRef.onHitConfirm) {
          callbacksRef.onHitConfirm();
        }
      } else if (msg.type === 'killfeed') {
        addKillFeed(msg.killerNick, msg.victimNick, msg.weaponId);
        if (msg.killerId === myId && callbacksRef && callbacksRef.onKillReward) {
          callbacksRef.onKillReward(msg.victimNick);
        }
      } else if (msg.type === 'respawn') {
        if (msg.id === myId && callbacksRef && callbacksRef.onSelfRespawn) {
          callbacksRef.onSelfRespawn(msg.x, msg.z, msg.hp, msg.armor);
        }
      } else if (msg.type === 'chat') {
        addChatMessage(msg.nick, msg.text, !!msg.system);
      }
    };

    ws.onclose = () => {
      if (online) {
        addChatMessage('СИСТЕМА', 'Соединение с сервером потеряно', true);
      }
      online = false;
      myId = null;
      clearAllRemote();
      updateOnlineBadge();
    };

    ws.onerror = () => {
      addChatMessage('СИСТЕМА', 'Ошибка подключения WebSocket', true);
    };
    return true;
  }

  function disconnect() {
    online = false;
    myId = null;
    if (ws) {
      try { ws.close(); } catch (_) {}
      ws = null;
    }
    clearAllRemote();
    const hud = document.getElementById('onlineHud');
    if (hud) hud.classList.add('hidden');
    updateOnlineBadge();
  }

  function send(obj) {
    if (!online || !ws || ws.readyState !== 1) return;
    try { ws.send(JSON.stringify(obj)); } catch (_) {}
  }

  function update(dt, timeSec, localState) {
    if (online && ws && ws.readyState === 1) {
      sendTimer -= dt;
      if (sendTimer <= 0) {
        sendTimer = 0.05; // 20Hz state updates
        send({ type: 'state', ...localState });
      }
    }

    // Interpolate all remote players smoothly at 60 FPS
    for (const [, rp] of remotePlayers) {
      const k = Math.min(1, 14 * dt);
      rp.x += (rp.tx - rp.x) * k;
      rp.y += (rp.ty - rp.y) * k;
      rp.z += (rp.tz - rp.z) * k;

      let diff = rp.tRotY - rp.rotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rp.rotY += diff * k;

      if (rp.vehMesh) {
        rp.vehMesh.position.set(rp.x, rp.y, rp.z);
        rp.vehMesh.rotation.y = rp.rotY;
        if (rp.vehMesh.userData && rp.vehMesh.userData.wheels) {
          rp.vehMesh.userData.wheels.forEach(w => { w.rotation.x += rp.speed * dt * 1.1; });
        }
      } else {
        rp.mesh.position.set(rp.x, rp.y, rp.z);
        rp.mesh.rotation.y = rp.rotY;
        GTA6.Entities.animateHumanoid(rp.mesh, rp.speed, timeSec, rp.weaponId, rp.rolling, rp.reloading ? 0.5 : 0, 0, dt);
      }
    }
  }

  return {
    isOnline: () => online,
    getMyId: () => myId,
    getMyNick: () => myNick,
    getRemotePlayers: () => Array.from(remotePlayers.values()),
    connect,
    disconnect,
    update,
    sendShoot: (weaponId, ox, oy, oz, ex, ey, ez) => send({ type: 'shoot', weaponId, ox, oy, oz, ex, ey, ez }),
    sendHit: (targetId, weaponId, damage) => send({ type: 'hit', targetId, weaponId, damage }),
    sendExplode: (x, y, z) => send({ type: 'explode', x, y, z }),
    sendHealSync: (hp, armor) => send({ type: 'heal_sync', hp, armor }),
    sendChat: text => send({ type: 'chat', text })
  };
})();
