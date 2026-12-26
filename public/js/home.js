/* Gain Fitness — home page: cinematic hero, gallery scroll, counters, registration */
GF.init('home');

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p, a, b) => clamp((p - a) / (b - a));          // 0..1 inside [a,b]
const ease = (t) => 1 - Math.pow(1 - t, 3);
const smooth = (t) => t * t * (3 - 2 * t);             // gentle start and stop
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- Hero: doors → 3D fly-through → logo + title ---------------- */
const hero = document.querySelector('.hero');
const stage = document.querySelector('.hero-stage');
const doorTop = document.querySelector('.door-top'), doorBottom = document.querySelector('.door-bottom');
const doorTopTxt = doorTop.querySelector('span'), doorBottomTxt = doorBottom.querySelector('span');
const seam = document.querySelector('.seam'), meta = document.querySelector('.intro-meta');
const glow = document.querySelector('.hero-glow'), floor = document.querySelector('.floor');
const tunnel = document.getElementById('tunnel');
const finalBox = document.querySelector('.hero-final'), finalLogo = document.querySelector('.final-logo');
const finalParts = [...finalBox.children].filter((el) => el !== finalLogo);
const cue = document.querySelector('.scroll-cue'), bar = document.querySelector('.hero-progress');

const UNS = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=600&q=60`;
const TUNNEL = [
  { img: UNS('1534438327276-14e5300c3a48') }, { word: 'STRENGTH' },
  { img: UNS('1517836357463-d25dfeac3438') }, { img: UNS('1581009146145-b5ef050c2e1e') },
  { word: 'DISCIPLINE', solid: true }, { img: UNS('1540497077202-7c8a3999166f') },
  { img: UNS('1583454110551-21f2fa2afe61') }, { word: 'POWER' },
  { img: UNS('1571019613454-1cb2f99b2d8b') }, { img: UNS('1574680096145-d05b474e2155') },
  { word: 'NO EXCUSES', solid: true },
];
const GAP = 900;                                   // depth between items (px)
const DEPTH = TUNNEL.length * GAP + 1300;          // total camera travel
const items = TUNNEL.map((t, i) => {
  const el = document.createElement('div');
  el.className = 't-item ' + (t.img ? 't-photo' : 't-word' + (t.solid ? ' solid' : ''));
  if (t.img) {
    const img = new Image(); img.alt = ''; img.loading = 'lazy'; img.src = t.img;
    img.onerror = () => { img.src = 'assets/logo.jpg'; img.style.objectFit = 'contain'; };
    el.appendChild(img);
  } else el.textContent = t.word;
  tunnel.appendChild(el);
  const side = i % 2 ? 1 : -1;                     // photos alternate left / right, words sit in the middle
  return { el, z: -(i + 1) * GAP, word: !!t.word, side, ang: i * 0.9 };
});

function heroFrame() {
  const total = hero.offsetHeight - innerHeight;
  const p = clamp(-hero.getBoundingClientRect().top / total);
  if (reduced) return;
  const W = innerWidth, H = innerHeight, mobile = W < 700;

  // 1. doors split open (0 → 0.14)
  const open = ease(range(p, 0.02, 0.14));
  doorTop.style.transform = `translateY(${-open * 101}%)`;
  doorBottom.style.transform = `translateY(${open * 101}%)`;
  doorTopTxt.style.letterSpacing = doorBottomTxt.style.letterSpacing = `${0.02 + open * 0.25}em`;
  seam.style.transform = `scaleX(${0.3 + range(p, 0, 0.05) * 0.7}) scaleY(${1 + open * 40})`;
  seam.style.opacity = String(1 - range(p, 0.08, 0.16));
  meta.style.opacity = cue.style.opacity = String(1 - range(p, 0, 0.05));

  // 2. camera flies forward through the tunnel (0.08 → 0.82)
  const cam = smooth(range(p, 0.08, 0.8)) * DEPTH;
  for (const it of items) {
    const zr = it.z + cam;                         // depth relative to camera
    if (zr > 700 || zr < -4600) { it.el.style.opacity = '0'; it.el.style.visibility = 'hidden'; continue; }
    it.el.style.visibility = 'visible';
    let x, y, rot;
    if (it.word) { x = 0; y = (mobile ? -0.05 : -0.02) * H; rot = 0; }
    else {
      x = it.side * (mobile ? 0.24 : 0.26) * W;
      y = Math.sin(it.ang) * 0.16 * H;
      rot = it.side * -14;
    }
    const fadeIn = clamp((zr + 4600) / 1600), fadeOut = clamp((700 - zr) / 600);
    it.el.style.opacity = String(fadeIn * fadeOut);
    it.el.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${zr}px) rotateY(${rot}deg)`;
  }
  floor.style.backgroundPosition = `0 ${cam * 0.6}px`;
  glow.style.opacity = String(0.6 + 0.4 * Math.sin(p * Math.PI));
  glow.style.transform = `scale(${1 + range(p, 0.7, 0.9)})`;

  // 3. logo flies in from depth, then title + buttons rise (0.78 → 0.96)
  const lg = ease(range(p, 0.76, 0.9));
  finalBox.style.opacity = String(range(p, 0.76, 0.84));
  finalLogo.style.transform = `translateZ(${(1 - lg) * -1400}px) rotate(${(1 - lg) * -180}deg)`;
  finalLogo.style.opacity = String(lg);
  finalParts.forEach((el, i) => {
    const t = ease(range(p, 0.84 + i * 0.025, 0.93 + i * 0.025));
    el.style.opacity = String(t);
    el.style.transform = `translateY(${(1 - t) * 40}px)`;
  });
  finalBox.style.pointerEvents = p > 0.9 ? 'auto' : 'none';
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

function updatePlanNote() {
  const m = +form.querySelector('input[name="months"]:checked').value;
  const end = GF.addMonths(new Date(), m);
  document.getElementById('planNote').textContent =
    `Your ${m}-month membership starts today and runs until ${end.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}.`;
}
form.querySelectorAll('input[name="months"]').forEach((r) => r.addEventListener('change', updatePlanNote));
updatePlanNote();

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
  const data = Object.fromEntries(new FormData(form)); data.agreed = true; data.months = Number(data.months);
  try {
    const { status, data: res } = await GF.api('POST', '/api/register', data);
    if (status >= 400) throw new Error(res.error || 'Something went wrong');
    form.style.display = 'none'; document.getElementById('regSuccess').classList.add('show');
    document.getElementById('register').scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    msg.textContent = err.message || 'Could not register. Please try again.'; msg.classList.add('error');
  } finally { btn.disabled = false; btn.textContent = 'Register Now'; }
});
