/* Gain Fitness — home page: hero parallax, gallery scroll, counters, registration */
GF.init('home');

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p, a, b) => clamp((p - a) / (b - a));          // 0..1 inside [a,b]
const ease = (t) => 1 - Math.pow(1 - t, 3);
const smooth = (t) => t * t * (3 - 2 * t);             // gentle start and stop
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- Hero: doorway → step inside → someone training → GAIN FITNESS EKAROOL ---------------- */
const hero = document.querySelector('.hero');
const sceneOut = document.querySelector('.scene-out'), sceneIn = document.querySelector('.scene-in');
const shade = document.querySelector('.hero-shade'), intro = document.querySelector('.intro');
const cap1 = document.querySelector('.caption .c1'), cap2 = document.querySelector('.caption .c2');
const place = document.querySelector('.place'), heroLead = document.querySelector('.hero-title .lead');
const heroBtns = document.querySelector('.hero-buttons'), heroTitle = document.querySelector('.hero-title');
const cue = document.querySelector('.scroll-cue'), bar = document.querySelector('.hero-progress');
// split GAIN / FITNESS into letters that rise one by one
document.querySelectorAll('.big .word').forEach((w) => {
  w.innerHTML = [...w.textContent].map((c) => `<span class="ch"><i>${c}</i></span>`).join('');
});
const letters = [...document.querySelectorAll('.big .ch i')];
const isMobile = () => innerWidth < 700;

function heroFrame() {
  if (reduced) return;
  const total = hero.offsetHeight - innerHeight;
  const p = clamp(-hero.getBoundingClientRect().top / total);

  // 1. walk through the doorway: the framed view opens to full screen and the camera moves forward
  const walk = smooth(range(p, 0, 0.34));
  const [t, s] = isMobile() ? [20, 8] : [16, 20];
  const k = 1 - walk;
  sceneOut.style.clipPath = `inset(${t * k}% ${s * k}% ${(t + (isMobile() ? 2 : 0)) * k}% ${s * k}% round ${22 * k}px)`;
  sceneOut.style.transform = `scale(${1 + range(p, 0, 0.46) * 0.45})`;
  intro.style.opacity = String(1 - range(p, 0, 0.12));
  intro.style.transform = `translateY(${-range(p, 0, 0.12) * 30}px)`;
  cue.style.opacity = String(1 - range(p, 0, 0.06));

  // 2. inside: cross-fade to someone working out, still drifting forward
  const inside = smooth(range(p, 0.3, 0.48));
  sceneIn.style.opacity = String(inside);
  sceneIn.style.transform = `scale(${1.28 - range(p, 0.3, 1) * 0.24})`;
  sceneOut.style.opacity = String(1 - range(p, 0.42, 0.5));
  shade.style.opacity = String(range(p, 0.18, 0.4) * 0.5 + range(p, 0.5, 0.62) * 0.5);

  // captions
  cap1.style.opacity = String(range(p, 0.1, 0.16) * (1 - range(p, 0.3, 0.36)));
  cap2.style.opacity = String(range(p, 0.36, 0.42) * (1 - range(p, 0.52, 0.58)));
  cap1.style.transform = `translateY(${(1 - range(p, 0.1, 0.16)) * 12}px)`;
  cap2.style.transform = `translateY(${(1 - range(p, 0.36, 0.42)) * 12}px)`;

  // 3. the name: letters rise one by one, then EKAROOL, then text + buttons
  letters.forEach((el, i) => {
    const a = 0.54 + i * 0.012;
    el.style.transform = `translateY(${(1 - ease(range(p, a, a + 0.06))) * 105}%)`;
  });
  const pl = ease(range(p, 0.68, 0.78));
  place.style.opacity = String(pl);
  place.style.letterSpacing = place.style.paddingLeft = `${1.2 - pl * 0.75}em`;
  const ld = ease(range(p, 0.76, 0.84)), bt = ease(range(p, 0.8, 0.88));
  heroLead.style.opacity = String(ld); heroLead.style.transform = `translateY(${(1 - ld) * 24}px)`;
  heroBtns.style.opacity = String(bt); heroBtns.style.transform = `translateY(${(1 - bt) * 24}px)`;
  heroTitle.style.pointerEvents = bt > 0.6 ? 'auto' : 'none';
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
