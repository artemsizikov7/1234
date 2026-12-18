const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 8765;
const ROOT = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

const WEAPON_MAX_DAMAGE = {
  fist: 35,
  knife: 68,
  pistol: 42,
  deagle: 80,
  silenced: 48,
  smg: 30,
  shotgun: 115,
  rifle: 44,
  sniper: 165,
  rpg: 210
};

const SPAWN_POINTS = [
  { x: 154, z: -165 },
  { x: -16, z: -110 },
  { x: -156, z: -20 },
  { x: 52, z: 215 },
  { x: 478, z: -100 },
  { x: -485, z: 255 }
];

const clients = new Map(); // id -> { socket, id, nick, charId, x, y, z, rotY, speed, weaponId, vehicleType, hp, maxHp, armor, kills, deaths, alive, lastSeen }
let nextId = 1;

// --- Minimal RFC 6455 WebSocket Frame Encoder / Decoder ---
function encodeFrame(text) {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81; // FIN + text frame
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function encodePong(payload) {
  const len = Math.min(125, payload.length);
  const header = Buffer.alloc(2);
  header[0] = 0x8a; // FIN + pong
  header[1] = len;
  return Buffer.concat([header, payload.subarray(0, len)]);
}

function sendWS(client, obj) {
  if (!client || !client.socket || client.socket.destroyed) return;
  try {
    client.socket.write(encodeFrame(JSON.stringify(obj)));
  } catch (_) {}
}

function broadcast(obj, excludeId = null) {
  const frame = encodeFrame(JSON.stringify(obj));
  for (const [id, c] of clients.entries()) {
    if (id === excludeId || !c.joined) continue;
    if (!c.socket.destroyed) {
      try { c.socket.write(frame); } catch (_) {}
    }
  }
}

function sanitizeNick(raw) {
  const clean = String(raw || '').replace(/[<>&"'`]/g, '').trim().slice(0, 16);
  return clean || `Player_${Math.floor(100 + Math.random() * 899)}`;
}

function handleClientMessage(client, msg) {
  if (!msg || typeof msg.type !== 'string') return;
  client.lastSeen = Date.now();

  if (msg.type === 'join') {
    let nick = sanitizeNick(msg.nick);
    // Ensure unique nickname
    for (const [, other] of clients) {
      if (other.id !== client.id && other.joined && other.nick.toLowerCase() === nick.toLowerCase()) {
        nick = `${nick.slice(0, 12)}#${client.id}`;
        break;
      }
    }
    const sp = SPAWN_POINTS[client.id % SPAWN_POINTS.length];
    client.nick = nick;
    client.charId = msg.charId === 'jason' ? 'jason' : 'lucia';
    client.x = sp.x;
    client.y = 0;
    client.z = sp.z;
    client.rotY = 0;
    client.speed = 0;
    client.weaponId = 'pistol';
    client.vehicleType = null;
    client.hp = 100;
    client.maxHp = 100;
    client.armor = client.charId === 'jason' ? 75 : 50;
    client.alive = true;
    client.joined = true;

    // Send welcome + full roster
    const peers = [];
    for (const [, other] of clients) {
      if (other.id !== client.id && other.joined) peers.push(publicPlayerState(other));
    }
    sendWS(client, {
      type: 'welcome',
      id: client.id,
      nick: client.nick,
      spawn: sp,
      peers
    });

    broadcast({ type: 'player_join', player: publicPlayerState(client) }, client.id);
    broadcast({ type: 'chat', nick: 'СИСТЕМА', text: `${client.nick} вошёл в Вайс-Сити`, system: true });
    return;
  }

  if (!client.joined) return;

  if (msg.type === 'state') {
    client.x = Number(msg.x) || 0;
    client.y = Number(msg.y) || 0;
    client.z = Number(msg.z) || 0;
    client.rotY = Number(msg.rotY) || 0;
    client.speed = Number(msg.speed) || 0;
    client.weaponId = String(msg.weaponId || 'pistol').slice(0, 16);
    client.vehicleType = msg.vehicleType ? String(msg.vehicleType).slice(0, 16) : null;
    client.rolling = !!msg.rolling;
    client.reloading = !!msg.reloading;
    if (msg.charId === 'jason' || msg.charId === 'lucia') client.charId = msg.charId;
    return;
  }

  if (msg.type === 'shoot') {
    broadcast({
      type: 'remote_shoot',
      id: client.id,
      weaponId: String(msg.weaponId || 'pistol'),
      ox: Number(msg.ox) || client.x,
      oy: Number(msg.oy) || client.y + 1.5,
      oz: Number(msg.oz) || client.z,
      ex: Number(msg.ex) || client.x,
      ey: Number(msg.ey) || client.y + 1.5,
      ez: Number(msg.ez) || client.z
    }, client.id);
    return;
  }

  if (msg.type === 'hit') {
    if (!client.alive) return;
    const target = clients.get(Number(msg.targetId));
    if (!target || !target.joined || !target.alive || target.id === client.id) return;

    const wId = String(msg.weaponId || 'pistol');
    const maxCap = WEAPON_MAX_DAMAGE[wId] || 45;
    let dmg = Math.max(1, Math.min(maxCap, Number(msg.damage) || 20));

    // Absorb with armor first
    if (target.armor > 0) {
      const absorb = Math.min(target.armor, dmg * 0.75);
      target.armor = Math.max(0, target.armor - absorb);
      dmg -= absorb;
    }
    target.hp = Math.max(0, target.hp - dmg);

    broadcast({
      type: 'damaged',
      targetId: target.id,
      attackerId: client.id,
      hp: Math.round(target.hp),
      armor: Math.round(target.armor),
      dmg: Math.round(dmg)
    });

    if (target.hp <= 0) {
      target.alive = false;
      target.deaths += 1;
      client.kills += 1;
      broadcast({
        type: 'killfeed',
        killerId: client.id,
        killerNick: client.nick,
        victimId: target.id,
        victimNick: target.nick,
        weaponId: wId
      });

      setTimeout(() => {
        if (!clients.has(target.id)) return;
        const sp = SPAWN_POINTS[Math.floor(Math.random() * SPAWN_POINTS.length)];
        target.x = sp.x;
        target.y = 0;
        target.z = sp.z;
        target.hp = 100;
        target.armor = target.charId === 'jason' ? 50 : 25;
        target.alive = true;
        broadcast({
          type: 'respawn',
          id: target.id,
          x: sp.x,
          z: sp.z,
          hp: target.hp,
          armor: target.armor
        });
      }, 450);
    }
    return;
  }

  if (msg.type === 'explode') {
    const ex = Number(msg.x) || 0;
    const ey = Number(msg.y) || 0;
    const ez = Number(msg.z) || 0;
    broadcast({ type: 'remote_explode', id: client.id, x: ex, y: ey, z: ez }, client.id);
    // Splash damage to nearby players
    for (const [, target] of clients) {
      if (!target.joined || !target.alive) continue;
      const dist = Math.hypot(target.x - ex, target.z - ez);
      if (dist < 14) {
        const splashDmg = Math.round(140 * (1 - dist / 14));
        if (splashDmg > 0) {
          handleClientMessage(client, { type: 'hit', targetId: target.id, weaponId: 'rpg', damage: splashDmg });
        }
      }
    }
    return;
  }

  if (msg.type === 'heal_sync') {
    client.hp = Math.min(100, Math.max(1, Number(msg.hp) || 100));
    client.armor = Math.min(125, Math.max(0, Number(msg.armor) || 0));
    return;
  }

  if (msg.type === 'chat') {
    const text = String(msg.text || '').replace(/[<>]/g, '').trim().slice(0, 120);
    if (text) broadcast({ type: 'chat', nick: client.nick, text, system: false });
  }
}

function publicPlayerState(c) {
  return {
    id: c.id,
    nick: c.nick,
    charId: c.charId,
    x: c.x,
    y: c.y,
    z: c.z,
    rotY: c.rotY,
    speed: c.speed,
    weaponId: c.weaponId,
    vehicleType: c.vehicleType,
    rolling: !!c.rolling,
    reloading: !!c.reloading,
    hp: Math.round(c.hp),
    armor: Math.round(c.armor),
    kills: c.kills,
    deaths: c.deaths,
    alive: c.alive
  };
}

// 20Hz World State Broadcast
setInterval(() => {
  if (clients.size === 0) return;
  const players = [];
  for (const [, c] of clients) {
    if (c.joined) players.push(publicPlayerState(c));
  }
  if (players.length > 0) broadcast({ type: 'snapshot', players });
}, 50);

// --- HTTP Static Server + API ---
const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/status') {
    const list = [];
    for (const [, c] of clients) {
      if (c.joined) list.push({ nick: c.nick, kills: c.kills, deaths: c.deaths });
    }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ online: list.length, players: list }));
    return;
  }

  let safeRel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  safeRel = path.normalize(safeRel).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(ROOT, safeRel);

  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    res.end(data);
  });
});

// --- WebSocket Upgrade Handler ---
server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }
  const accept = crypto
    .createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', 'binary')
    .digest('base64');

  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );

  const id = nextId++;
  const client = {
    id,
    socket,
    joined: false,
    nick: `Player_${id}`,
    charId: 'lucia',
    x: 150, y: 0, z: -165, rotY: 0, speed: 0,
    weaponId: 'pistol', vehicleType: null,
    hp: 100, armor: 50, kills: 0, deaths: 0, alive: true,
    lastSeen: Date.now()
  };
  clients.set(id, client);

  let buf = Buffer.alloc(0);

  socket.on('data', chunk => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const b0 = buf[0];
      const b1 = buf[1];
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let offset = 2;

      if (len === 126) {
        if (buf.length < 4) return;
        len = buf.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (buf.length < 10) return;
        len = Number(buf.readBigUInt64BE(2));
        offset = 10;
      }

      const maskLen = masked ? 4 : 0;
      if (buf.length < offset + maskLen + len) return;

      let payload = buf.subarray(offset + maskLen, offset + maskLen + len);
      if (masked) {
        const mask = buf.subarray(offset, offset + 4);
        const unmasked = Buffer.alloc(len);
        for (let i = 0; i < len; i++) unmasked[i] = payload[i] ^ mask[i % 4];
        payload = unmasked;
      }
      buf = buf.subarray(offset + maskLen + len);

      if (opcode === 0x8) {
        socket.end();
        return;
      } else if (opcode === 0x9) {
        socket.write(encodePong(payload));
      } else if (opcode === 0x1) {
        try {
          const parsed = JSON.parse(payload.toString('utf8'));
          handleClientMessage(client, parsed);
        } catch (_) {}
      }
    }
  });

  const cleanup = () => {
    if (!clients.has(id)) return;
    clients.delete(id);
    if (client.joined) {
      broadcast({ type: 'player_leave', id });
      broadcast({ type: 'chat', nick: 'СИСТЕМА', text: `${client.nick} покинул Вайс-Сити`, system: true });
    }
  };

  socket.on('close', cleanup);
  socket.on('error', cleanup);
});

server.listen(PORT, () => {
  console.log(`GTA6 Online Server listening on http://localhost:${PORT}`);
});
