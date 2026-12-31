// Learning Web server — serves EVERY HTML page + the CampusRent / My Renters API
// Run: node server.js   then open http://localhost:8787
const http = require('http');
const fs = require('fs');
const path = require('path');
const { attachRaceRelay } = require('./server/race-relay');

const PORT = Number(process.env.PORT) || 8787;
const HOST = process.env.HOST || '0.0.0.0';
const { attachYahtzeeRelay } = require('./server/yahtzee-relay');
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'server');
const DB_FILE = process.env.DATA_FILE || path.join(DATA_DIR, 'data.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

// Find every HTML page recursively (skipping hidden folders, dependencies, and server data)
function listPages() {
  const pages = [];
  const addDir = (dir, prefix) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'server') continue;
      const rel = prefix + entry.name;
      if (entry.isDirectory()) {
        addDir(path.join(dir, entry.name), rel + '/');
      } else if (entry.name.toLowerCase().endsWith('.html')) {
        pages.push('/' + rel);
      }
    }
  };
  try { addDir(ROOT, ''); } catch (e) {}
  return pages.sort((a, b) => (a === '/index.html' ? -1 : b === '/index.html' ? 1 : a.localeCompare(b)));
}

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

// Friendly 404 page that links to every HTML page this server can serve
function sendNotFound(res) {
  const links = listPages().map(p => '<li><a href="' + p + '">' + p + '</a></li>').join('');
  const html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>Page not found — Learning Web</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;'
    + 'font-family:Trebuchet MS,system-ui,sans-serif;background:#140b36;color:#fff;padding:24px}'
    + 'main{max-width:520px;background:#1e1247;border:2px solid #00e5ff;border-radius:22px;padding:28px}'
    + 'h1{margin:0 0 8px;color:#ffd93d}ul{line-height:1.9;padding-left:20px}a{color:#00e5ff;font-weight:800}</style></head>'
    + '<body><main><h1>404 — Page not found 🙈</h1><p>Here are all the pages served by <b>server.js</b>:</p><ul>' + links + '</ul></main></body></html>';
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(html);
}

// Serve any file inside ROOT: HTML pages, folders (index.html), CSS, JS, images...
function serveFile(res, urlPath, method) {
  let rel;
  try { rel = decodeURIComponent(urlPath.split('?')[0]); } catch (e) { return sendNotFound(res); }
  if (rel === '/' || rel === '') rel = '/index.html';

  const full = path.resolve(ROOT, '.' + rel);
  if (full !== ROOT && !full.startsWith(ROOT + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    return res.end('Forbidden');
  }

  fs.stat(full, (err, stat) => {
    if (!err && stat.isDirectory()) {
      return serveFile(res, rel.replace(/\/$/, '') + '/index.html', method);
    }
    if (err || !stat.isFile()) return sendNotFound(res);

    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*'
    });
    if (method === 'HEAD') return res.end();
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
  if ((route === '/health' || route === '/healthz') && (req.method === 'GET' || req.method === 'HEAD')) {
    res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
    return res.end('ok');
  }

  if (req.url.startsWith('/api/')) {
    try {
      if (route === '/api/health' && req.method === 'GET') return sendJSON(res, 200, { ok: true, mode: 'server', port: PORT, host: HOST });
      if (route === '/api/ping' && req.method === 'GET') return sendJSON(res, 200, { ok: true, mode: 'server' });
      if (route === '/api/pages' && req.method === 'GET') return sendJSON(res, 200, { ok: true, pages: listPages() });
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

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain' });
    return res.end('Method not allowed');
  }

  serveFile(res, route, req.method);
});

attachRaceRelay(server);
attachYahtzeeRelay(server);
server.listen(PORT, HOST, () => {
  console.log('Learning Web server listening on ' + HOST + ':' + PORT + ' (PORT=' + PORT + ')');
  console.log('Serving ' + listPages().length + ' HTML pages: ' + listPages().join(', '));
  console.log('Accounts file: ' + DB_FILE);
});
