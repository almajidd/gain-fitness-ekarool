/* Gain Fitness — home page: cinematic hero, gallery scroll, counters, registration */
GF.init('home');

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p, a, b) => clamp((p - a) / (b - a));          // 0..1 inside [a,b]
const ease = (t) => 1 - Math.pow(1 - t, 3);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- Hero timeline ---------------- */
const hero = document.querySelector('.hero');
const logo = document.querySelector('.hero-logo');
const bg = document.querySelector('.hero-bg');
const rings = document.querySelectorAll('.hero-rings span');
const words = document.querySelectorAll('.hero-words h2');
const content = document.querySelector('.hero-content');
const cue = document.querySelector('.scroll-cue');
const bar = document.querySelector('.hero-progress');
const WORD_WINDOWS = [[0.06, 0.30], [0.26, 0.50], [0.46, 0.68]];

function heroFrame() {
  const total = hero.offsetHeight - innerHeight;
  const p = clamp(-hero.getBoundingClientRect().top / total);
  if (reduced) { content.style.opacity = 1; logo.style.opacity = .15; return; }

  // logo: breathes, spins slightly, shrinks, then flies through camera
  const shrink = ease(range(p, 0, 0.5));
  const fly = ease(range(p, 0.62, 0.85));
  const s = 1 - shrink * 0.45 + fly * 3.2;
  logo.style.transform = `scale(${s}) rotate(${p * 40}deg)`;
  logo.style.opacity = String(1 - fly);
  logo.style.filter = `blur(${fly * 12}px)`;

  // kinetic words
  words.forEach((w, i) => {
    const [a, b] = WORD_WINDOWS[i];
    const t = range(p, a, b);
    const o = Math.sin(t * Math.PI);
    w.style.opacity = String(o);
    w.style.transform = `scale(${0.7 + t * 0.7}) translateY(${(0.5 - t) * 40}px)`;
    w.style.letterSpacing = `${0.02 + t * 0.12}em`;
  });

  // rings, background
  rings.forEach((r, i) => {
    r.style.transform = `scale(${0.6 + p * (1.4 + i * 0.5)}) rotate(${(i % 2 ? -1 : 1) * p * 90}deg)`;
    r.style.opacity = String(1 - range(p, 0.7, 1) * 0.8);
  });
  bg.style.transform = `scale(${1.15 - p * 0.15}) translateY(${p * -40}px)`;

  // title + buttons
  const c = ease(range(p, 0.72, 0.92));
  content.style.opacity = String(c);
  content.style.transform = `translateY(${(1 - c) * 60}px) scale(${0.94 + c * 0.06})`;
  content.style.pointerEvents = c > 0.5 ? 'auto' : 'none';

  cue.style.opacity = String(1 - range(p, 0, 0.08));
  bar.style.width = p * 100 + '%';
}

/* ---------------- Gallery horizontal scroll ---------------- */
const gallery = document.getElementById('gallery');
const track = document.getElementById('galleryTrack');
const gBar = document.getElementById('galleryBar');
function galleryFrame() {
  const total = gallery.offsetHeight - innerHeight;
  const p = clamp(-gallery.getBoundingClientRect().top / total);
  const dist = Math.max(0, track.scrollWidth - innerWidth);
  track.style.transform = `translateX(${-p * dist}px)`;
  gBar.style.width = p * 100 + '%';
  track.querySelectorAll('img').forEach((img, i) => {
    img.style.transform = `scale(1.15) translateX(${(p - i / 6) * -30}px)`;
  });
}

/* ---------------- About parallax ---------------- */
const aboutImg = document.getElementById('aboutImg');
function aboutFrame() {
  const r = aboutImg.parentElement.getBoundingClientRect();
  const t = clamp(1 - (r.top + r.height) / (innerHeight + r.height));
  aboutImg.style.transform = `translateY(${-t * 13}%)`;
}

let ticking = false;
function frame() { heroFrame(); galleryFrame(); aboutFrame(); ticking = false; }
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
addEventListener('resize', frame);
frame();

/* broken image → branded fallback */
document.querySelectorAll('.g-item img').forEach((img) => img.addEventListener('error', () => {
  img.parentElement.classList.add('fallback'); img.src = 'assets/logo.jpg'; img.style.objectFit = 'contain';
}));

/* ---------------- Particles ---------------- */
(function particles() {
  const cv = document.getElementById('particles'); if (!cv || reduced) return;
  const ctx = cv.getContext('2d'); let w, h, dots;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  function size() {
    w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, (w * h) / 14000));
    dots = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.8 + .4, vy: -(Math.random() * .4 + .1), vx: (Math.random() - .5) * .2, a: Math.random() * .6 + .2 }));
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (const d of dots) {
      d.x += d.vx; d.y += d.vy; if (d.y < -5) { d.y = h + 5; d.x = Math.random() * w; }
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fillStyle = `rgba(245,230,99,${d.a})`; ctx.fill();
    }
    if (hero.getBoundingClientRect().bottom > 0) requestAnimationFrame(draw); else setTimeout(() => requestAnimationFrame(draw), 400);
  }
  size(); addEventListener('resize', size); draw();
})();

/* ---------------- Counters ---------------- */
const cio = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return; cio.unobserve(e.target);
  const el = e.target, end = +el.dataset.count, suf = el.dataset.suffix || ''; const t0 = performance.now();
  const step = (t) => { const k = ease(clamp((t - t0) / 1400)); el.textContent = Math.round(end * k) + suf; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}), { threshold: .6 });
document.querySelectorAll('[data-count]').forEach((el) => cio.observe(el));

/* ---------------- Registration ---------------- */
const form = document.getElementById('regForm');
const msg = document.getElementById('formMsg');
const bmiBox = document.getElementById('bmi');

function updateBMI() {
  const h = +form.height.value / 100, w = +form.weight.value;
  if (h > 0.9 && w > 25) {
    const b = w / (h * h);
    const cat = b < 18.5 ? 'Underweight' : b < 25 ? 'Healthy range' : b < 30 ? 'Overweight' : 'Obese range';
    bmiBox.innerHTML = `Your BMI: <b style="color:var(--yellow)">${b.toFixed(1)}</b> — ${cat}. Your coach will use this to plan your start.`;
    bmiBox.classList.add('show');
  } else bmiBox.classList.remove('show');
}
form.height.addEventListener('input', updateBMI); form.weight.addEventListener('input', updateBMI);

const phoneOk = (v) => /^[+]?[0-9\s-]{10,15}$/.test(v.trim());
const rules = {
  name: (v) => v.trim().length >= 2 || 'Enter your full name',
  phone: (v) => phoneOk(v) || 'Enter a valid phone number',
  age: (v) => (+v >= 10 && +v <= 100) || 'Enter a valid age',
  address: (v) => v.trim().length >= 5 || 'Enter your address',
  height: (v) => (+v >= 90 && +v <= 250) || 'Height in cm (90–250)',
  weight: (v) => (+v >= 25 && +v <= 300) || 'Weight in kg (25–300)',
  guardianName: (v) => v.trim().length >= 2 || 'Enter guardian name',
  guardianPhone: (v) => phoneOk(v) || 'Enter a valid guardian number',
};
function validate() {
  let ok = true, first;
  for (const [k, fn] of Object.entries(rules)) {
    const input = form[k]; const res = fn(input.value); const field = input.closest('.field');
    const err = field.querySelector('.err');
    if (res !== true) { ok = false; field.classList.add('invalid'); err.textContent = res; first ||= input; }
    else { field.classList.remove('invalid'); err.textContent = ''; }
  }
  if (first) first.focus({ preventScroll: false });
  return ok;
}
form.addEventListener('input', (e) => { const f = e.target.closest('.field'); if (f?.classList.contains('invalid') && rules[e.target.name]?.(e.target.value) === true) { f.classList.remove('invalid'); f.querySelector('.err').textContent = ''; } });

form.addEventListener('submit', async (e) => {
  e.preventDefault(); msg.textContent = ''; msg.className = 'form-msg';
  if (!validate()) { msg.textContent = 'Please fix the highlighted fields.'; msg.classList.add('error'); return; }
  if (!form.agreed.checked) { msg.textContent = 'Please read and accept the agreement to register.'; msg.classList.add('error'); return; }
  const btn = document.getElementById('regBtn'); btn.disabled = true; btn.textContent = 'Registering…';
  const data = Object.fromEntries(new FormData(form)); data.agreed = true;
  try {
    const { status, data: res } = await GF.api('POST', '/api/register', data);
    if (status >= 400) throw new Error(res.error || 'Something went wrong');
    form.style.display = 'none'; document.getElementById('regSuccess').classList.add('show');
    document.getElementById('register').scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    msg.textContent = err.message || 'Could not register. Please try again.'; msg.classList.add('error');
  } finally { btn.disabled = false; btn.textContent = 'Register Now'; }
});
