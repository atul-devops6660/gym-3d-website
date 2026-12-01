// Backend: serves the website, saves enquiries, shows them to the admin.
// Uses only Node.js built-in modules, so there is nothing to install.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = process.env.PORT || 3001;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

// ---------- Database ----------
fs.mkdirSync(path.join(__dirname, 'data'), { recursive: true });
const db = new DatabaseSync(path.join(__dirname, 'data', 'gym.db'));
db.exec(`CREATE TABLE IF NOT EXISTS enquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL, phone TEXT NOT NULL, plan TEXT NOT NULL, message TEXT,
  created_at TEXT DEFAULT (datetime('now', '+5 hours', '+30 minutes'))
)`);

// Only these files are public
const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/admin': ['admin.html', 'text/html; charset=utf-8'],
  '/program.html': ['program.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/images/gym.jpg': ['images/gym.jpg', 'image/jpeg'],                                                     '/logo.png': ['images/logo.png', 'image/png'],
};

function sendJson(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

// Simple spam protection: 5 requests per minute per visitor
const hits = new Map();
setInterval(() => hits.clear(), 60000).unref();
function tooMany(key) {
  hits.set(key, (hits.get(key) || 0) + 1);
  return hits.get(key) > 5;
}

function passwordOk(given) {
  const hash = v => crypto.createHash('sha256').update(v).digest();
  return Boolean(ADMIN_PASSWORD) && crypto.timingSafeEqual(hash(given), hash(ADMIN_PASSWORD));
}

function saveEnquiry(req, res) {
  if (tooMany('form:' + req.socket.remoteAddress)) return sendJson(res, 429, { error: 'Please wait a minute.' });
  let body = '';
  req.on('data', chunk => {
    body += chunk;
    if (body.length > 5000) req.destroy();
  });
  req.on('end', () => {
    let d;
    try { d = JSON.parse(body); } catch { return sendJson(res, 400, { error: 'Invalid data.' }); }
    const text = v => (typeof v === 'string' ? v.trim() : '');
    const name = text(d?.name), phone = text(d?.phone), plan = text(d?.plan), message = text(d?.message);

    // Always validate on the server too
    if (!name || name.length > 60) return sendJson(res, 400, { error: 'Enter your name.' });
    if (!/^[6-9]\d{9}$/.test(phone)) return sendJson(res, 400, { error: 'Enter a valid 10-digit mobile number.' });
    if (!['Monthly', 'Quarterly', 'Yearly'].includes(plan)) return sendJson(res, 400, { error: 'Choose a plan.' });
    if (message.length > 500) return sendJson(res, 400, { error: 'Message is too long.' });

    // The ? placeholders prevent SQL injection
    db.prepare('INSERT INTO enquiries (name, phone, plan, message) VALUES (?, ?, ?, ?)')
      .run(name, phone, plan, message);
    sendJson(res, 201, { ok: true });
  });
}

http.createServer((req, res) => {
  const url = req.url.split('?')[0];

  if (req.method === 'POST' && url === '/api/enquiries') return saveEnquiry(req, res);

  if (req.method === 'GET' && url === '/api/enquiries') {
    const key = 'admin:' + req.socket.remoteAddress;
    if ((hits.get(key) || 0) >= 5) return sendJson(res, 429, { error: 'Too many wrong attempts. Wait a minute.' });
    if (!passwordOk(req.headers['x-admin-password'] || '')) {
      tooMany(key);
      return sendJson(res, 401, { error: 'Wrong password.' });
    }
    return sendJson(res, 200, db.prepare('SELECT * FROM enquiries ORDER BY id DESC').all());
  }

  if (req.method === 'GET' && Object.hasOwn(FILES, url)) {
    const [file, type] = FILES[url];
    return fs.readFile(path.join(__dirname, 'public', file), (err, content) => {
      if (err) {
        console.error('Cannot read file:', err.message);
        return sendJson(res, 404, { error: 'File not found on server' });
      }
      res.writeHead(200, { 'Content-Type': type });
      res.end(content);
    });
  }

  sendJson(res, 404, { error: 'Not found' });
}).listen(PORT, () => {
  console.log(`Website: http://localhost:${PORT}`);
  if (!ADMIN_PASSWORD) console.log('Set ADMIN_PASSWORD to use the admin page.');
});
