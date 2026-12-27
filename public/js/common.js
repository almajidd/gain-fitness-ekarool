/* Gain Fitness — shared script: API, navbar, notifications, reveals, app install */

const GF = (() => {
  /* ---------- API (falls back to this browser's storage when no server is running) ---------- */
  const LS_REG = 'gf_registrations', LS_NOTE = 'gf_notifications';
  const DEMO_PASSWORD = 'gainadmin';
  let demoMode = location.protocol === 'file:';

  const ls = {
    get: (k) => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } },
    set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
  };
  /* Add whole months to a date; Jan 31 + 1 month = Feb 28/29, not March 3 */
  function addMonths(date, months) {
    const d = new Date(date); const day = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth() + months);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last));
    return d;
  }
  const PLANS = [1, 3, 6, 12];
  function renew(item, months) {
    const base = item.expiresAt && new Date(item.expiresAt) > new Date() ? item.expiresAt : new Date();
    item.months = months; item.expiresAt = addMonths(base, months).toISOString(); item.renewedAt = new Date().toISOString();
  }

  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(16).slice(2));

  function localApi(method, path, body, key) {
    const admin = path.startsWith('/api/admin/') && path !== '/api/admin/login';
    if ((admin || path === '/api/admin/login') && key !== DEMO_PASSWORD) return { status: 401, data: { error: 'Wrong password' } };
    const id = path.split('/')[4];
    if (method === 'POST' && path === '/api/register') {
      const now = new Date(); const months = PLANS.includes(+body.months) ? +body.months : 1;
      const list = ls.get(LS_REG);
      const e = { id: uid(), ...body, months, createdAt: now.toISOString(), startDate: now.toISOString(), expiresAt: addMonths(now, months).toISOString(), status: 'new' };
      list.unshift(e); ls.set(LS_REG, list); return { status: 201, data: { ok: true, id: e.id } };
    }
    if (method === 'GET' && path === '/api/notifications') return { status: 200, data: ls.get(LS_NOTE).slice(0, 20) };
    if (path === '/api/admin/login') return { status: 200, data: { ok: true } };
    if (method === 'GET' && path === '/api/admin/registrations') return { status: 200, data: ls.get(LS_REG) };
    if (method === 'PATCH' && path.startsWith('/api/admin/registrations/')) {
      const list = ls.get(LS_REG); const it = list.find((x) => x.id === id);
      if (it && body.status) it.status = body.status;
      if (it && PLANS.includes(+body.renewMonths)) renew(it, +body.renewMonths);
      ls.set(LS_REG, list);
      return { status: 200, data: it };
    }
    if (method === 'DELETE' && path.startsWith('/api/admin/registrations/')) { ls.set(LS_REG, ls.get(LS_REG).filter((x) => x.id !== id)); return { status: 200, data: { ok: true } }; }
    if (method === 'POST' && path === '/api/admin/notifications') {
      const list = ls.get(LS_NOTE); const n = { id: uid(), ...body, createdAt: new Date().toISOString() }; list.unshift(n); ls.set(LS_NOTE, list);
      return { status: 201, data: n };
    }
    if (method === 'DELETE' && path.startsWith('/api/admin/notifications/')) { ls.set(LS_NOTE, ls.get(LS_NOTE).filter((x) => x.id !== id)); return { status: 200, data: { ok: true } }; }
    return { status: 404, data: { error: 'Not found' } };
  }

  const BACKEND = (window.GF_BACKEND_URL || '').trim();

  /* Google Sheet backend: one POST per call. text/plain avoids a CORS preflight, which Apps Script can't answer. */
  async function remoteApi(method, path, body, key) {
    try {
      const res = await fetch(BACKEND, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ method, path, body: body || null, key: key || '' }),
      });
      const r = await res.json();
      return { status: Number(r.status) || 500, data: r.data };
    } catch {
      return { status: 503, data: { error: 'Could not reach the gym database. Check your internet and try again.' } };
    }
  }

  async function api(method, path, body, key) {
    if (BACKEND) return remoteApi(method, path, body, key);
    if (!demoMode) {
      try {
        const res = await fetch(path, {
          method, headers: { 'Content-Type': 'application/json', ...(key ? { 'x-admin-key': key } : {}) },
          body: body ? JSON.stringify(body) : undefined,
        });
        const isJson = (res.headers.get('content-type') || '').includes('application/json');
        if (!isJson) throw new Error('no api');
        return { status: res.status, data: await res.json() };
      } catch { demoMode = true; }
    }
    return localApi(method, path, body, key);
  }

  /* ---------- helpers ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const timeAgo = (iso) => {
    const s = (Date.now() - new Date(iso)) / 1000;
    if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago'; if (s < 604800) return Math.floor(s / 86400) + ' days ago';
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  function toast(msg) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* ---------- Navbar ---------- */
  const bell = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>';
  const burger = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>';
  const close = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  function buildNav(page) {
    const home = page === 'home' ? '' : 'index.html';
    const links = [
      ['About', home + '#about'], ['Team', home + '#team'], ['Gallery', home + '#gallery'],
      ['Workouts', 'workout.html'], ['Register', home + '#register'],
    ];
    const nav = document.createElement('header');
    nav.className = 'nav';
    nav.innerHTML = `
      <div class="container">
        <a class="brand" href="index.html" aria-label="Gain Fitness home"><img src="assets/logo.jpg" alt=""><span>GAIN FITNESS<small>EKAROOL</small></span></a>
        <nav class="nav-links">${links.map(([t, h]) => `<a href="${h}" class="${page === 'workout' && t === 'Workouts' ? 'active' : ''}">${t}</a>`).join('')}</nav>
        <div class="nav-actions">
          <button class="btn btn-primary btn-sm install-btn" type="button">Get App</button>
          <button class="icon-btn notif-toggle" type="button" aria-label="Gym notifications">${bell}<span class="badge"></span></button>
          <button class="icon-btn menu-toggle" type="button" aria-label="Open menu">${burger}</button>
        </div>
      </div>`;
    const menu = document.createElement('div');
    menu.className = 'mobile-menu';
    menu.innerHTML = `<a href="index.html">Home</a>${links.map(([t, h]) => `<a href="${h}">${t}</a>`).join('')}<a href="admin.html" style="font-size:22px;color:#777;margin-top:18px">Admin</a>`;
    const panel = document.createElement('aside');
    panel.className = 'notice-panel';
    panel.innerHTML = '<h4>Gym Updates</h4><div class="notice-list"><p class="notice-empty">Loading…</p></div>';
    document.body.prepend(panel); document.body.prepend(menu); document.body.prepend(nav);

    const onScroll = () => nav.classList.toggle('scrolled', scrollY > 20);
    addEventListener('scroll', onScroll, { passive: true }); onScroll();

    const toggleBtn = nav.querySelector('.menu-toggle');
    const setMenu = (open) => {
      menu.classList.toggle('open', open); toggleBtn.innerHTML = open ? close : burger;
      document.body.style.overflow = open ? 'hidden' : '';
    };
    toggleBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
    menu.addEventListener('click', (e) => { if (e.target.tagName === 'A') setMenu(false); });

    nav.querySelector('.notif-toggle').addEventListener('click', (e) => {
      e.stopPropagation(); panel.classList.toggle('open'); markSeen();
    });
    document.addEventListener('click', (e) => { if (!panel.contains(e.target)) panel.classList.remove('open'); });
  }

  /* ---------- Notifications for members ---------- */
  let notes = [];
  const SEEN = 'gf_seen_notes';
  function markSeen() {
    localStorage.setItem(SEEN, JSON.stringify(notes.map((n) => n.id)));
    const b = document.querySelector('.nav .badge'); if (b) b.classList.remove('show');
    document.querySelector('.ticker')?.classList.remove('show');
  }
  async function loadNotifications() {
    const { data } = await api('GET', '/api/notifications');
    notes = Array.isArray(data) ? data : [];
    const list = document.querySelector('.notice-list');
    if (list) list.innerHTML = notes.length
      ? notes.map((n) => `<div class="notice ${esc(n.type)}"><b>${esc(n.title)}</b><p>${esc(n.message)}</p><time>${timeAgo(n.createdAt)}</time></div>`).join('')
      : '<p class="notice-empty">No updates right now. Check back soon!</p>';
    let seen = []; try { seen = JSON.parse(localStorage.getItem(SEEN)) || []; } catch {}
    const unseen = notes.filter((n) => !seen.includes(n.id));
    const badge = document.querySelector('.nav .badge');
    if (badge && unseen.length) { badge.textContent = unseen.length; badge.classList.add('show'); }
    if (unseen.length) showTicker(unseen[0]);
  }
  function showTicker(n) {
    let t = document.querySelector('.ticker');
    if (!t) {
      t = document.createElement('div'); t.className = 'ticker';
      t.innerHTML = '<span>📢</span><span class="t-msg"></span><button class="t-view" type="button">View</button><button class="t-x" type="button" aria-label="Dismiss">×</button>';
      document.body.appendChild(t);
      t.querySelector('.t-view').addEventListener('click', (e) => { e.stopPropagation(); document.querySelector('.notice-panel').classList.add('open'); markSeen(); });
      t.querySelector('.t-x').addEventListener('click', markSeen);
    }
    t.querySelector('.t-msg').innerHTML = `<b>${esc(n.title)}:</b> ${esc(n.message)}`;
    setTimeout(() => t.classList.add('show'), 1200);
  }

  /* ---------- Scroll reveal ---------- */
  function initReveal() {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
  }

  /* ---------- Installable app (PWA) ---------- */
  function initApp() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    let deferred;
    const btns = () => document.querySelectorAll('.install-btn');
    addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault(); deferred = e; btns().forEach((b) => b.classList.add('show'));
    });
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (isIOS && !standalone) btns().forEach((b) => b.classList.add('show'));
    document.addEventListener('click', async (e) => {
      if (!e.target.closest('.install-btn')) return;
      if (deferred) { deferred.prompt(); await deferred.userChoice; deferred = null; btns().forEach((b) => b.classList.remove('show')); }
      else if (isIOS) toast('On iPhone: tap Share, then "Add to Home Screen"');
    });
    addEventListener('appinstalled', () => { btns().forEach((b) => b.classList.remove('show')); toast('Gain Fitness app installed 💪'); });
  }

  function init(page) {
    buildNav(page); initReveal(); initApp(); loadNotifications();
    const y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();
  }

  return { api, esc, timeAgo, toast, init, initReveal, addMonths, PLANS, get demoMode() { return demoMode; } };
})();
