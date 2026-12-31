// Tiny zero-dependency WebSocket relay for Skyline Racer 3D (5-player rooms)
// Handles RFC 6455 handshake, text frames, ping/pong, rooms and max 5 players.
const crypto = require('crypto');

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_PER_ROOM = 5;

function sendFrame(socket, opcode, payload) {
  if (socket.destroyed) return;
  const data = Buffer.isBuffer(payload) ? payload : Buffer.from(payload);
  const len = data.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x80 | opcode, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode; header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode; header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  try { socket.write(Buffer.concat([header, data])); } catch (e) {}
}
function sendJSON(socket, obj) { sendFrame(socket, 1, JSON.stringify(obj)); }

function attachRaceRelay(server) {
  const rooms = new Map();
  const sockets = new Set();

  function broadcast(room, obj, exceptId) {
    const peers = rooms.get(room);
    if (!peers) return;
    const text = JSON.stringify(obj);
    for (const c of peers.values()) {
      if (c.id !== exceptId) sendFrame(c.socket, 1, text);
    }
  }
  function remove(client) {
    sockets.delete(client.socket);
    const peers = rooms.get(client.room);
    if (!peers) return;
    peers.delete(client.id);
    if (peers.size === 0) rooms.delete(client.room);
    broadcast(client.room, { t: 'leave', id: client.id, room: client.room });
  }

  server.on('upgrade', (req, socket) => {
    let url;
    try { url = new URL(req.url, 'http://localhost'); } catch (e) { socket.destroy(); return; }
    if (url.pathname !== '/race') { if (url.pathname !== '/yahtzee') socket.destroy(); return; }
    const key = req.headers['sec-websocket-key'];
    if (!key) { socket.destroy(); return; }
    const accept = crypto.createHash('sha1').update(key + GUID).digest('base64');
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
      'Upgrade: websocket\r\n' +
      'Connection: Upgrade\r\n' +
      'Sec-WebSocket-Accept: ' + accept + '\r\n\r\n'
    );
    socket.setNoDelay(true);
    sockets.add(socket);
    const client = { socket, id: null, room: null, name: 'Racer', color: '#00e5ff', v: 0, alive: true };
    let buf = Buffer.alloc(0);
    let fragmented = Buffer.alloc(0);

    socket.on('data', chunk => {
      buf = Buffer.concat([buf, chunk]);
      while (buf.length >= 2) {
        const b0 = buf[0], b1 = buf[1];
        const opcode = b0 & 0x0f, masked = !!(b1 & 0x80);
        let len = b1 & 0x7f, offset = 2;
        if (len === 126) {
          if (buf.length < 4) return;
          len = buf.readUInt16BE(2); offset = 4;
        } else if (len === 127) {
          if (buf.length < 10) return;
          len = Number(buf.readBigUInt64BE(2)); offset = 10;
        }
        if (len > 65536) { socket.destroy(); return; }
        const maskLen = masked ? 4 : 0;
        if (buf.length < offset + maskLen + len) return;
        const mask = masked ? buf.subarray(offset, offset + 4) : null;
        let payload = buf.subarray(offset + maskLen, offset + maskLen + len);
        if (masked) {
          payload = Buffer.from(payload);
          for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
        }
        buf = buf.subarray(offset + maskLen + len);

        if (opcode === 8) { remove(client); socket.end(); return; }
        if (opcode === 9) { sendFrame(socket, 10, payload); continue; }
        if (opcode === 10) { client.alive = true; continue; }
        if (opcode === 0) { fragmented = Buffer.concat([fragmented, payload]); }
        else { fragmented = Buffer.from(payload); }
        if ((b0 & 0x80) === 0) continue; // more fragments coming
        const full = fragmented; fragmented = Buffer.alloc(0);

        let msg;
        try { msg = JSON.parse(full.toString('utf8')); } catch (e) { continue; }
        if (!msg || typeof msg !== 'object') continue;

        if (!client.id) {
          const wanted = String(msg.room || url.searchParams.get('room') || 'SKYLINE')
            .toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 10) || 'SKYLINE';
          const peers = rooms.get(wanted) || new Map();
          if (peers.size >= MAX_PER_ROOM) {
            sendJSON(socket, { t: 'full', room: wanted, max: MAX_PER_ROOM });
            socket.end();
            return;
          }
          let id = /^[a-zA-Z0-9_-]{3,24}$/.test(msg.id || '') ? msg.id : ('s' + crypto.randomBytes(5).toString('hex'));
          if (peers.has(id)) id = 's' + crypto.randomBytes(5).toString('hex');
          client.id = id; client.room = wanted;
          client.name = String(msg.name || 'Racer').slice(0, 14);
          client.color = /^#[0-9a-f]{6}$/i.test(msg.color || '') ? msg.color : '#00e5ff';
          client.v = Number.isFinite(msg.v) ? msg.v : 0;
          rooms.set(wanted, peers);
          peers.set(id, client);
          const roster = [...peers.values()].map(c => ({ id: c.id, name: c.name, color: c.color, v: c.v }));
          sendJSON(socket, { t: 'welcome', id, room: wanted, roster });
          broadcast(wanted, { t: 'join', id, name: client.name, color: client.color, v: client.v, room: wanted }, id);
          continue;
        }

        if (msg.name !== undefined) client.name = String(msg.name).slice(0, 14);
        if (msg.color !== undefined && /^#[0-9a-f]{6}$/i.test(msg.color)) client.color = msg.color;
        if (Number.isFinite(msg.v)) client.v = msg.v;
        const out = Object.assign({}, msg, {
          id: client.id, name: client.name, color: client.color, v: client.v, room: client.room
        });
        if (msg.t === 'leave') { remove(client); socket.end(); return; }
        broadcast(client.room, out, client.id);
      }
    });
    socket.on('close', () => remove(client));
    socket.on('error', () => remove(client));
  });

  // Keep connections clean
  setInterval(() => {
    for (const socket of sockets) {
      const client = [...rooms.values()].flatMap(m => [...m.values()]).find(c => c.socket === socket);
      if (!client) continue;
      if (!client.alive) { remove(client); socket.destroy(); continue; }
      client.alive = false;
      sendFrame(socket, 9, Buffer.alloc(0));
    }
  }, 20000).unref();

  return { rooms };
}

module.exports = { attachRaceRelay };
