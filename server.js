// CampusRent + My Renters local server
// Run: node server.js   then open http://localhost:8787
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 8787;
const HOST = process.env.HOST || '0.0.0.0';
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'server');
const DB_FILE = process.env.DATA_FILE || path.join(DATA_DIR, 'data.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function newAccount(user, pass) {
  return { user, pass, coins: 150, saved: 0, favs: [], rentals: [], lastBonus: '', lastLogin: '', logins: 0 };
}

function defaultState() {
  return {
    items: [],
    accounts: [newAccount('You', '1234'), newAccount('Maya', '1234'), newAccount('Leo', '1234'), newAccount('Zoe', '1234')],
    currentUser: null,
    history: [],
    updatedAt: Date.now()
  };
}

function loadDB() {
  try {
    const s = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    if (!Array.isArray(s.accounts) || !Array.isArray(s.history)) return defaultState();
    if (!Array.isArray(s.items)) s.items = [];
    return s;
  } catch (e) {
    return defaultState();
  }
}

let state = loadDB();
function saveDB() {
  state.updatedAt = Date.now();
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2));
}

function sendJSON(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 2 * 1024 * 1024) { reject(new Error('Body too large')); req.destroy(); }
    });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch (e) { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

function serveFile(res, urlPath) {
  let rel = decodeURIComponent(urlPath.split('?')[0]);
  if (rel === '/' || rel === '') rel = '/index.html';
  const full = path.resolve(ROOT, '.' + rel);
  if (!full.startsWith(ROOT)) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.stat(full, (err, stat) => {
    if (err || !stat.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); return; }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(full).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  const route = req.url.split('?')[0];
  if (route === '/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
    return res.end('ok');
  }

  if (req.url.startsWith('/api/')) {
    try {
      if (route === '/api/health' && req.method === 'GET') return sendJSON(res, 200, { ok: true, mode: 'server', port: PORT, host: HOST });
      if (route === '/api/ping' && req.method === 'GET') return sendJSON(res, 200, { ok: true, mode: 'server' });
      if (route === '/api/state' && req.method === 'GET') return sendJSON(res, 200, state);
      if (route === '/api/state' && req.method === 'POST') {
        const incoming = await readBody(req);
        if (!incoming || !Array.isArray(incoming.accounts) || !Array.isArray(incoming.history) || !Array.isArray(incoming.items)) {
          return sendJSON(res, 400, { ok: false, error: 'Invalid state' });
        }
        state = incoming;
        saveDB();
        return sendJSON(res, 200, { ok: true, updatedAt: state.updatedAt });
      }
      if (route === '/api/accounts' && req.method === 'GET') {
        return sendJSON(res, 200, state.accounts.map(a => ({ user: a.user, lastLogin: a.lastLogin, logins: a.logins })));
      }
      return sendJSON(res, 404, { ok: false, error: 'Unknown API route' });
    } catch (e) {
      return sendJSON(res, 400, { ok: false, error: e.message });
    }
  }

  serveFile(res, req.url);
});

server.listen(PORT, HOST, () => {
  console.log('CampusRent server listening on ' + HOST + ':' + PORT + ' (PORT=' + PORT + ')');
  console.log('Accounts file: ' + DB_FILE);
});
