// Zero-dependency WebSocket rooms for the dice game.
// The browser host keeps the game state; this relay only connects room members.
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
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  try { socket.write(Buffer.concat([header, data])); } catch (e) {}
}

function sendJSON(socket, object) {
  sendFrame(socket, 1, JSON.stringify(object));
}

function attachYahtzeeRelay(server) {
  const rooms = new Map();
  const hosts = new Map();
  const clients = new Set();

  function broadcast(room, object, exceptId) {
    const peers = rooms.get(room);
    if (!peers) return;
    const text = JSON.stringify(object);
    for (const client of peers.values()) {
      if (client.id !== exceptId) sendFrame(client.socket, 1, text);
    }
  }

  function remove(client) {
    if (!client || !client.id || !client.room || !clients.has(client)) return;
    clients.delete(client);
    const peers = rooms.get(client.room);
    if (!peers) return;
    peers.delete(client.id);
    let newHost = hosts.get(client.room);
    if (newHost === client.id) {
      newHost = peers.keys().next().value || null;
      if (newHost) hosts.set(client.room, newHost);
      else hosts.delete(client.room);
    }
    if (peers.size === 0) {
      rooms.delete(client.room);
      hosts.delete(client.room);
    }
    broadcast(client.room, { t: 'leave', id: client.id, room: client.room, host: newHost });
  }

  server.on('upgrade', (req, socket) => {
    let url;
    try { url = new URL(req.url, 'http://localhost'); } catch (e) { socket.destroy(); return; }
    if (url.pathname !== '/yahtzee') { if (url.pathname !== '/race') socket.destroy(); return; }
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

    const client = { socket, id: null, room: null, name: 'Player', alive: true };
    clients.add(client);
    let buffer = Buffer.alloc(0);
    let fragmented = Buffer.alloc(0);

    socket.on('data', chunk => {
      buffer = Buffer.concat([buffer, chunk]);
      while (buffer.length >= 2) {
        const first = buffer[0];
        const second = buffer[1];
        const opcode = first & 0x0f;
        const masked = !!(second & 0x80);
        let length = second & 0x7f;
        let offset = 2;
        if (length === 126) {
          if (buffer.length < 4) return;
          length = buffer.readUInt16BE(2);
          offset = 4;
        } else if (length === 127) {
          if (buffer.length < 10) return;
          length = Number(buffer.readBigUInt64BE(2));
          offset = 10;
        }
        if (length > 65536) { socket.destroy(); return; }
        const maskLength = masked ? 4 : 0;
        if (buffer.length < offset + maskLength + length) return;
        const mask = masked ? buffer.subarray(offset, offset + 4) : null;
        const payload = Buffer.from(buffer.subarray(offset + maskLength, offset + maskLength + length));
        if (masked) {
          for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
        }
        buffer = buffer.subarray(offset + maskLength + length);

        if (opcode === 8) { remove(client); socket.end(); return; }
        if (opcode === 9) { sendFrame(socket, 10, payload); continue; }
        if (opcode === 10) { client.alive = true; continue; }
        if (opcode === 0) fragmented = Buffer.concat([fragmented, payload]);
        else fragmented = Buffer.from(payload);
        if ((first & 0x80) === 0) continue;
        const full = fragmented;
        fragmented = Buffer.alloc(0);

        let message;
        try { message = JSON.parse(full.toString('utf8')); } catch (e) { continue; }
        if (!message || typeof message !== 'object') continue;

        if (!client.id) {
          const wanted = String(message.room || url.searchParams.get('room') || 'DICE')
            .toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 10) || 'DICE';
          let peers = rooms.get(wanted);
          if (!peers) { peers = new Map(); rooms.set(wanted, peers); }
          if (peers.size >= MAX_PER_ROOM) {
            sendJSON(socket, { t: 'full', room: wanted, capacity: MAX_PER_ROOM });
            socket.end();
            return;
          }
          let id = /^[a-zA-Z0-9_-]{3,24}$/.test(message.id || '') ? message.id : 'p' + crypto.randomBytes(5).toString('hex');
          if (peers.has(id)) id = 'p' + crypto.randomBytes(5).toString('hex');
          client.id = id;
          client.room = wanted;
          client.name = String(message.name || 'Player').slice(0, 14);
          if (!hosts.has(wanted)) hosts.set(wanted, id);
          peers.set(id, client);
          const roster = [...peers.values()].map(peer => ({ id: peer.id, name: peer.name }));
          sendJSON(socket, { t: 'welcome', id, room: wanted, host: hosts.get(wanted), roster });
          broadcast(wanted, { t: 'join', id, name: client.name, room: wanted, host: hosts.get(wanted) }, id);
          continue;
        }

        if (message.name !== undefined) client.name = String(message.name).slice(0, 14);
        const outgoing = Object.assign({}, message, {
          id: client.id,
          name: client.name,
          room: client.room,
          host: hosts.get(client.room)
        });
        if (message.t === 'leave') { remove(client); socket.end(); return; }
        broadcast(client.room, outgoing, client.id);
      }
    });
    socket.on('close', () => remove(client));
    socket.on('error', () => remove(client));
  });

  setInterval(() => {
    for (const client of clients) {
      if (!client.alive) { remove(client); client.socket.destroy(); continue; }
      client.alive = false;
      sendFrame(client.socket, 9, Buffer.alloc(0));
    }
  }, 20000).unref();

  return { rooms };
}

module.exports = { attachYahtzeeRelay };
