// Gain Fitness Ekarool — website server (no dependencies, Node 18+)
// Start:  node server.js      then open http://localhost:3000
// Admin:  http://localhost:3000/admin.html
// Set your own admin password:  ADMIN_PASSWORD="your-secret" node server.js

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'gainadmin';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const REG_FILE = path.join(DATA_DIR, 'registrations.json');
const NOTE_FILE = path.join(DATA_DIR, 'notifications.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const readJSON = (file) => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return []; }
};
const writeJSON = (file, data) => {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
};

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp4': 'video/mp4',
};

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 64 * 1024) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch { reject(new Error('bad json')); }
    });
    req.on('error', reject);
  });
}

function isAdmin(req) {
  const given = Buffer.from(String(req.headers['x-admin-key'] || ''));
  const real = Buffer.from(ADMIN_PASSWORD);
  return given.length === real.length && crypto.timingSafeEqual(given, real);
}

const PLANS = [1, 3, 6, 12];
// Add whole months; Jan 31 + 1 month = end of Feb, not March 3
function addMonths(date, months) {
  const d = new Date(date); const day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + months);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return d;
}

const clean = (v, max = 200) => String(v ?? '').trim().slice(0, max);

function validateRegistration(b) {
  const r = {
    name: clean(b.name, 80), phone: clean(b.phone, 20), address: clean(b.address, 300),
    age: clean(b.age, 3), height: clean(b.height, 5), weight: clean(b.weight, 5),
    guardianName: clean(b.guardianName, 80), guardianPhone: clean(b.guardianPhone, 20),
    goal: clean(b.goal, 40), months: Number(b.months), agreed: b.agreed === true,
  };
  if (!PLANS.includes(r.months)) return 'Please choose a membership plan.';
  const phoneOk = (p) => /^[+]?[0-9\s-]{10,15}$/.test(p);
  if (r.name.length < 2) return 'Please enter your full name.';
  if (!phoneOk(r.phone)) return 'Please enter a valid phone number.';
  if (r.address.length < 5) return 'Please enter your address.';
  const age = Number(r.age), h = Number(r.height), w = Number(r.weight);
  if (!(age >= 10 && age <= 100)) return 'Please enter a valid age.';
  if (!(h >= 90 && h <= 250)) return 'Please enter height in cm.';
  if (!(w >= 25 && w <= 300)) return 'Please enter weight in kg.';
  if (r.guardianName.length < 2) return 'Please enter guardian name.';
  if (!phoneOk(r.guardianPhone)) return 'Please enter a valid guardian phone number.';
  if (!r.agreed) return 'You must accept the agreement to register.';
  return r;
}

async function api(req, res, url) {
  const route = `${req.method} ${url.pathname}`;
  try {
    if (route === 'POST /api/register') {
      const r = validateRegistration(await readBody(req));
      if (typeof r === 'string') return send(res, 400, { error: r });
      const list = readJSON(REG_FILE);
      const now = new Date();
      const entry = { id: crypto.randomUUID(), ...r, createdAt: now.toISOString(), startDate: now.toISOString(),
        expiresAt: addMonths(now, r.months).toISOString(), status: 'new' };
      list.unshift(entry); writeJSON(REG_FILE, list);
      return send(res, 201, { ok: true, id: entry.id });
    }
    if (route === 'GET /api/notifications') {
      return send(res, 200, readJSON(NOTE_FILE).slice(0, 20));
    }
    if (route === 'POST /api/admin/login') {
      return isAdmin(req) ? send(res, 200, { ok: true }) : send(res, 401, { error: 'Wrong password' });
    }
    if (url.pathname.startsWith('/api/admin/')) {
      if (!isAdmin(req)) return send(res, 401, { error: 'Unauthorized' });
      const id = url.pathname.split('/')[4];
      if (route === 'GET /api/admin/registrations') return send(res, 200, readJSON(REG_FILE));
      if (req.method === 'PATCH' && url.pathname.startsWith('/api/admin/registrations/')) {
        const b = await readBody(req); const list = readJSON(REG_FILE);
        const item = list.find((x) => x.id === id);
        if (!item) return send(res, 404, { error: 'Not found' });
        item.status = ['new', 'contacted', 'active'].includes(b.status) ? b.status : item.status;
        if (PLANS.includes(Number(b.renewMonths))) {
          // renewing early adds time on top of the current end date; renewing late starts from today
          const base = item.expiresAt && new Date(item.expiresAt) > new Date() ? item.expiresAt : new Date();
          item.months = Number(b.renewMonths);
          item.expiresAt = addMonths(base, item.months).toISOString();
          item.renewedAt = new Date().toISOString();
        }
        writeJSON(REG_FILE, list); return send(res, 200, item);
      }
      if (req.method === 'DELETE' && url.pathname.startsWith('/api/admin/registrations/')) {
        writeJSON(REG_FILE, readJSON(REG_FILE).filter((x) => x.id !== id));
        return send(res, 200, { ok: true });
      }
      if (route === 'POST /api/admin/notifications') {
        const b = await readBody(req);
        const n = { id: crypto.randomUUID(), title: clean(b.title, 100), message: clean(b.message, 1000),
          type: ['info', 'offer', 'alert', 'holiday'].includes(b.type) ? b.type : 'info', createdAt: new Date().toISOString() };
        if (!n.title || !n.message) return send(res, 400, { error: 'Title and message are required.' });
        const list = readJSON(NOTE_FILE); list.unshift(n); writeJSON(NOTE_FILE, list);
        return send(res, 201, n);
      }
      if (req.method === 'DELETE' && url.pathname.startsWith('/api/admin/notifications/')) {
        writeJSON(NOTE_FILE, readJSON(NOTE_FILE).filter((x) => x.id !== id));
        return send(res, 200, { ok: true });
      }
    }
    send(res, 404, { error: 'Not found' });
  } catch (e) {
    send(res, 400, { error: 'Bad request' });
  }
}

function serveStatic(req, res, url) {
  let p = decodeURIComponent(url.pathname);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(PUBLIC_DIR, p));
  if (!file.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
}

http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname.startsWith('/api/')) return api(req, res, url);
  serveStatic(req, res, url);
}).listen(PORT, () => {
  console.log(`Gain Fitness running at http://localhost:${PORT}`);
  if (!process.env.ADMIN_PASSWORD) console.log('Using the default admin password. Set ADMIN_PASSWORD to change it.');
});
