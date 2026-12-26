/* Gain Fitness — home page: hero parallax, gallery scroll, counters, registration */
GF.init('home');

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p, a, b) => clamp((p - a) / (b - a));          // 0..1 inside [a,b]
const ease = (t) => 1 - Math.pow(1 - t, 3);
const smooth = (t) => t * t * (3 - 2 * t);             // gentle start and stop
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- Hero: stencil GAIN → dive through the "I" → headline, card and badge ---------------- */
const hero = document.querySelector('.hero');
const hPhoto = document.querySelector('.h-photo'), hShade = document.querySelector('.h-shade');
const hMask = document.querySelector('.h-mask'), mText = document.querySelector('.m-text'), mLine = document.querySelector('.m-line');
const hIntro = document.querySelector('.h-intro'), hFinal = document.querySelector('.h-final');
const hLines = [...document.querySelectorAll('.h-head .ln i')], hPlace = document.querySelector('.h-place');
const hRise = [...document.querySelectorAll('.h-rise')];
const hCard = document.querySelector('.h-card'), hCardImg = document.querySelector('.h-card img');
const hBadge = document.querySelector('.h-badge'), hBadgeRing = document.querySelector('.h-badge svg');
const bar = document.querySelector('.hero-progress');

// size the stencil word to the screen and aim the zoom at the centre of the letter "I"
function sizeStencil() {
  const W = innerWidth, H = innerHeight;
  const fs = Math.min(W * (W < 700 ? 0.6 : 0.5), H * 0.62);
  for (const t of [mText, mLine]) {
    t.setAttribute('x', W / 2); t.setAttribute('y', H / 2); t.setAttribute('font-size', fs);
  }
  try {
    const b = mLine.getExtentOfChar(2);                   // the "I" in G-A-I-N
    hMask.style.transformOrigin = `${b.x + b.width / 2}px ${b.y + b.height / 2}px`;
  } catch { hMask.style.transformOrigin = '50% 50%'; }
}
sizeStencil();
document.fonts?.ready.then(() => { sizeStencil(); frame(); });
addEventListener('resize', sizeStencil);

function heroFrame() {
  if (reduced) return;
  const total = hero.offsetHeight - innerHeight;
  const p = clamp(-hero.getBoundingClientRect().top / total);

  // 1. dive: zoom grows exponentially so it feels like constant forward speed
  const z = smooth(range(p, 0.03, 0.42));
  const scale = Math.pow(120, z);
  hMask.style.transform = `scale(${scale})`;
  hMask.style.opacity = String(1 - range(p, 0.34, 0.42));
  mLine.style.opacity = String(0.9 * (1 - range(p, 0.03, 0.16)));
  hIntro.style.opacity = String(1 - range(p, 0, 0.06));
  hPhoto.style.transform = `scale(${1.3 - 0.3 * smooth(range(p, 0, 0.5))}) translateY(${-range(p, 0.5, 1) * 4}%)`;

  // 2. settle: darken for reading
  hShade.style.opacity = String(smooth(range(p, 0.4, 0.56)));

  // 3. headline lines rise, EKAROOL tightens, then text, buttons, facts
  hLines.forEach((el, i) => { el.style.transform = `translateY(${(1 - ease(range(p, 0.5 + i * 0.04, 0.6 + i * 0.04))) * 110}%)`; });
  const pl = ease(range(p, 0.6, 0.7));
  hPlace.style.opacity = String(pl);
  hPlace.style.letterSpacing = `${1.4 - pl * 0.9}em`;
  hRise.forEach((el, i) => {
    const a = i === 0 ? 0.48 : 0.62 + i * 0.035;
    const t = ease(range(p, a, a + 0.08));
    el.style.opacity = String(t);
    el.style.transform = `translateY(${(1 - t) * 26}px)`;
  });

  // 4. card rises with parallax inside, badge spins with scroll
  const c = ease(range(p, 0.54, 0.7));
  hCard.style.opacity = String(c);
  hCard.style.transform = `translateY(${(1 - c) * 90 - range(p, 0.7, 1) * 40}px) rotate(${(1 - c) * 3}deg)`;
  hCardImg.style.transform = `translateY(${-range(p, 0.5, 1) * 12}%)`;
  const bd = ease(range(p, 0.64, 0.76));
  hBadge.style.opacity = String(bd);
  hBadge.style.transform = `scale(${0.6 + bd * 0.4})`;
  hBadgeRing.style.transform = `rotate(${p * 540}deg)`;

  hFinal.style.pointerEvents = p > 0.72 ? 'auto' : 'none';
  bar.style.width = p * 100 + '%';
}

/* ---------------- Team: owner → manager → trainers, one card per scroll step ---------------- */
const team = document.querySelector('.team');
const cards = [...document.querySelectorAll('.tcard')];
const dots = [...document.querySelectorAll('.team-dots span')];
team.style.height = `${(cards.length - 1) * 85 + 100}vh`;
function teamFrame() {
  if (reduced) return;
  const total = team.offsetHeight - innerHeight;
  const p = clamp(-team.getBoundingClientRect().top / total);
  const steps = cards.length - 1;
  const pos = p * steps;                                   // 0 … 3
  cards.forEach((c, i) => {
    // swap i-1 → i happens while pos goes from i-1 to i; hold the card still for part of each step
    const into = i === 0 ? 1 : smooth(clamp((pos - (i - 1)) * 1.5 - 0.25));
    const out = i === steps ? 0 : smooth(clamp((pos - i) * 1.5 - 0.25));
    const x = (1 - into) * 115 - out * 115;                // comes in from the right, leaves to the left
    const r = (1 - into) * 8 - out * 8;
    const sc = 1 - out * 0.08;
    c.style.transform = `translateX(${x}%) rotate(${r}deg) scale(${sc})`;
    c.style.opacity = String(Math.min(into, 1 - out * 0.9));
    c.style.zIndex = String(10 + i);
  });
  const active = Math.min(steps, Math.round(pos));
  dots.forEach((d, i) => d.classList.toggle('on', i === active));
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
function frame() { heroFrame(); teamFrame(); galleryFrame(); aboutFrame(); ticking = false; }
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
addEventListener('resize', frame);
frame();

/* broken image → branded fallback */
document.querySelectorAll('.g-item img').forEach((img) => img.addEventListener('error', () => {
  img.parentElement.classList.add('fallback'); img.src = 'assets/logo.jpg'; img.style.objectFit = 'contain';
}));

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
    bmiBox.innerHTML = `Your BMI: <b style="color:var(--accent)">${b.toFixed(1)}</b> — ${cat}. Your coach will use this to plan your start.`;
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
