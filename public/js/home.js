/* Gain Fitness — home page: hero parallax, gallery scroll, counters, registration */
GF.init('home');

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p, a, b) => clamp((p - a) / (b - a));          // 0..1 inside [a,b]
const ease = (t) => 1 - Math.pow(1 - t, 3);
const smooth = (t) => t * t * (3 - 2 * t);             // gentle start and stop
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- Hero: gentle parallax as you scroll away ---------------- */
const hero = document.querySelector('.hero');
const heroMedia = document.querySelector('.hero-media');
const heroInner = document.querySelector('.hero-inner');
function heroFrame() {
  if (reduced) return;
  const h = hero.offsetHeight, y = Math.min(scrollY, h);
  heroMedia.style.transform = `translateY(${y * 0.35}px)`;          // background moves slower than the page
  heroInner.style.transform = `translateY(${y * 0.15}px)`;
  heroInner.style.opacity = String(1 - clamp(y / (h * 0.7)));       // content fades as it leaves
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
