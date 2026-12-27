/**
 * Gain Fitness Ekarool — free online database using a Google Sheet.
 *
 * Every registration from the website is saved as a row in the "Members" tab,
 * and gym notifications in the "Notifications" tab. The admin page reads them.
 *
 * Setup (once): see "Connect the admin page" in README.md.
 *   1. Change ADMIN_PASSWORD below to your own password.
 *   2. Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.
 *   3. Copy the Web app URL and put it in public/js/config.js.
 */

const ADMIN_PASSWORD = 'change-this-password';

const PLANS = [1, 3, 6, 12];
const MEMBER_COLS = ['id', 'createdAt', 'name', 'phone', 'age', 'address', 'height', 'weight', 'goal', 'months',
  'guardianName', 'guardianPhone', 'agreed', 'startDate', 'expiresAt', 'status', 'renewedAt'];
const NOTE_COLS = ['id', 'createdAt', 'title', 'message', 'type'];

function doGet() {
  return out({ status: 200, data: { ok: true, service: 'Gain Fitness' } });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const req = JSON.parse((e.postData && e.postData.contents) || '{}');
    return out(route(String(req.method || 'GET'), String(req.path || ''), req.body || {}, String(req.key || '')));
  } catch (err) {
    return out({ status: 400, data: { error: 'Bad request' } });
  } finally {
    lock.releaseLock();
  }
}

function route(method, path, b, key) {
  const id = path.split('/')[4];
  if (method === 'POST' && path === '/api/register') {
    const r = validate(b);
    if (typeof r === 'string') return { status: 400, data: { error: r } };
    const now = new Date();
    r.id = Utilities.getUuid(); r.createdAt = now.toISOString(); r.startDate = now.toISOString();
    r.expiresAt = addMonths(now, r.months).toISOString(); r.status = 'new'; r.renewedAt = '';
    addRow(sheet('Members', MEMBER_COLS), MEMBER_COLS, r);
    return { status: 201, data: { ok: true, id: r.id } };
  }
  if (method === 'GET' && path === '/api/notifications') {
    return { status: 200, data: rows(sheet('Notifications', NOTE_COLS), NOTE_COLS).slice(0, 20) };
  }

  if (!path.startsWith('/api/admin/')) return { status: 404, data: { error: 'Not found' } };
  if (key !== ADMIN_PASSWORD) {
    Utilities.sleep(800); // slows down password guessing
    return { status: 401, data: { error: 'Wrong password' } };
  }
  if (path === '/api/admin/login') return { status: 200, data: { ok: true } };

  const members = sheet('Members', MEMBER_COLS);
  if (method === 'GET' && path === '/api/admin/registrations') return { status: 200, data: rows(members, MEMBER_COLS) };
  if (method === 'PATCH' && path.startsWith('/api/admin/registrations/')) {
    const found = findRow(members, MEMBER_COLS, id);
    if (!found) return { status: 404, data: { error: 'Not found' } };
    const item = found.item;
    if (['new', 'contacted', 'active'].indexOf(b.status) >= 0) item.status = b.status;
    const m = Number(b.renewMonths);
    if (PLANS.indexOf(m) >= 0) {
      // renewing early adds time on top of the current end date; renewing late starts from today
      const base = item.expiresAt && new Date(item.expiresAt) > new Date() ? new Date(item.expiresAt) : new Date();
      item.months = m; item.expiresAt = addMonths(base, m).toISOString(); item.renewedAt = new Date().toISOString();
    }
    writeRow(members, MEMBER_COLS, found.row, item);
    return { status: 200, data: item };
  }
  if (method === 'DELETE' && path.startsWith('/api/admin/registrations/')) {
    const found = findRow(members, MEMBER_COLS, id);
    if (found) members.deleteRow(found.row);
    return { status: 200, data: { ok: true } };
  }

  const notes = sheet('Notifications', NOTE_COLS);
  if (method === 'POST' && path === '/api/admin/notifications') {
    const n = { id: Utilities.getUuid(), createdAt: new Date().toISOString(), title: clean(b.title, 100),
      message: clean(b.message, 1000), type: ['info', 'offer', 'alert', 'holiday'].indexOf(b.type) >= 0 ? b.type : 'info' };
    if (!n.title || !n.message) return { status: 400, data: { error: 'Title and message are required.' } };
    addRow(notes, NOTE_COLS, n, true);
    return { status: 201, data: n };
  }
  if (method === 'DELETE' && path.startsWith('/api/admin/notifications/')) {
    const found = findRow(notes, NOTE_COLS, id);
    if (found) notes.deleteRow(found.row);
    return { status: 200, data: { ok: true } };
  }
  return { status: 404, data: { error: 'Not found' } };
}

/* ---------- validation (same rules as server.js) ---------- */
function clean(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 200); }
function validate(b) {
  const r = {
    name: clean(b.name, 80), phone: clean(b.phone, 20), address: clean(b.address, 300),
    age: clean(b.age, 3), height: clean(b.height, 5), weight: clean(b.weight, 5),
    guardianName: clean(b.guardianName, 80), guardianPhone: clean(b.guardianPhone, 20),
    goal: clean(b.goal, 40), months: Number(b.months), agreed: b.agreed === true,
  };
  const phoneOk = (p) => /^[+]?[0-9\s-]{10,15}$/.test(p);
  if (PLANS.indexOf(r.months) < 0) return 'Please choose a membership plan.';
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

/* Jan 31 + 1 month = end of Feb, not March 3 */
function addMonths(date, months) {
  const d = new Date(date); const day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + months);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return d;
}

/* ---------- sheet helpers ---------- */
function sheet(name, cols) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
// Newest first, like the website shows them
function rows(sh, cols) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, cols.length).getValues().map(toItem.bind(null, cols)).reverse();
}
function toItem(cols, vals) {
  const o = {};
  cols.forEach((c, i) => {
    let v = vals[i];
    if (v instanceof Date) v = v.toISOString();
    if (c === 'months') v = Number(v);
    else if (c === 'agreed') v = v === true || v === 'true' || v === 'TRUE';
    else v = String(v);
    o[c] = v;
  });
  return o;
}
function findRow(sh, cols, id) {
  const n = sh.getLastRow() - 1;
  if (n < 1 || !id) return null;
  const ids = sh.getRange(2, 1, n, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === id) {
      return { row: i + 2, item: toItem(cols, sh.getRange(i + 2, 1, 1, cols.length).getValues()[0]) };
    }
  }
  return null;
}
// Plain-text cells, so phone numbers keep their leading 0 or +
function addRow(sh, cols, item) {
  writeRow(sh, cols, sh.getLastRow() + 1, item);
}
function writeRow(sh, cols, row, item) {
  const r = sh.getRange(row, 1, 1, cols.length);
  r.setNumberFormat('@');
  r.setValues([cols.map((c) => (item[c] == null ? '' : String(item[c])))]);
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
