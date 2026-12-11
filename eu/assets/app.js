// Betiğin gösterdiği metinler sayfanın dilinde
const words = {
  en: { play: 'Play slideshow', pause: 'Pause slideshow', sending: 'Sending…', sent: 'Message sent. We will get back to you as soon as possible.', fix: 'Please correct the marked fields.', fail: 'Your message could not be sent. Please email ', us: 'us' },
  hr: { play: 'Pokreni prikaz', pause: 'Zaustavi prikaz', sending: 'Šaljem…', sent: 'Poruka je poslana. Odgovorit ćemo vam što prije.', fix: 'Ispravite označena polja.', fail: 'Poruku nije bilo moguće poslati. Pišite na ', us: 'našu e-adresu' },
  sl: { play: 'Zaženi predvajanje', pause: 'Ustavi predvajanje', sending: 'Pošiljam…', sent: 'Sporočilo je poslano. Odgovorili vam bomo v najkrajšem času.', fix: 'Popravite označena polja.', fail: 'Sporočila ni bilo mogoče poslati. Pišite na ', us: 'naš e-poštni naslov' },
}[document.documentElement.lang] || {};
const buttons = document.querySelectorAll('.filters button[data-city]');
buttons.forEach(button => button.addEventListener('click', () => {
  buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
  document.querySelectorAll('.show').forEach(show => {
    show.hidden = button.dataset.city !== '' && show.dataset.city !== button.dataset.city;
  });
}));
// Açık bilet menüsünü dışarı tıklayınca veya Esc ile kapat
const closeMenus = except => document.querySelectorAll('details[open]').forEach(d => { if (d !== except) d.open = false; });
document.addEventListener('click', e => closeMenus(e.target.closest('details')));
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenus(); });

// Tam ekran slayt gösterisi (yalnızca ana sayfa)
if (document.querySelector('.hero .controls')) {
const hero = document.querySelector('.hero');
const slides = [...hero.querySelectorAll('.slide')];
const dots = [...hero.querySelectorAll('.dot')];
const play = hero.querySelector('.play');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const aurora = document.querySelector('.aurora');
let index = 0, elapsed = 0, paused = reduce, hovering = false, focused = false, startX = null;
function show(n) {
  index = (n + slides.length) % slides.length;
  slides.forEach((s, i) => { s.classList.toggle('active', i === index); s.inert = i !== index; });
  dots.forEach((d, i) => d.setAttribute('aria-current', i === index));
  // Arka plan, görünen slaytın rengine geçer (geçiş CSS'te).
  aurora.style.cssText = slides[index].dataset.glow || '';
  schedule();
}
// Süre yalnızca slayt gerçekten izlenirken birikir
function schedule() {
  elapsed = 0;
}
setInterval(() => {
  if (paused || hovering || focused || document.hidden) return;
  elapsed += 250;
  if (elapsed >= 6000) show(index + 1);
}, 250);
function paintPlay() {
  play.classList.toggle('paused', paused);
  play.setAttribute('aria-label', paused ? words.play : words.pause);
}
play.addEventListener('click', () => { paused = !paused; focused = false; paintPlay(); schedule(); });
hero.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => show(index + Number(b.dataset.step))));
dots.forEach((d, i) => d.addEventListener('click', () => show(i)));
const info = hero.querySelector('.slides');
hero.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') { hovering = !!e.target.closest('.actions,.controls'); schedule(); } });
hero.addEventListener('pointerleave', () => { hovering = false; schedule(); });
hero.addEventListener('focusin', e => { focused = e.target.matches(':focus-visible'); schedule(); });
hero.addEventListener('focusout', () => { focused = false; schedule(); });
hero.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(index - 1); if (e.key === 'ArrowRight') show(index + 1); });
info.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
info.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - startX;
  if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
});
paintPlay();
schedule();
}

// Geçmiş konser şeridi
const rail = document.querySelector('.rail');
if (rail) {
  const arrows = [...document.querySelectorAll('[data-scroll]')];
  const update = () => {
    arrows[0].disabled = rail.scrollLeft <= 8;
    arrows[1].disabled = rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 8;
  };
  arrows.forEach(b => b.addEventListener('click', () => rail.scrollBy({ left: Number(b.dataset.scroll) * rail.clientWidth * 0.8 })));
  rail.style.scrollBehavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  rail.addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
}

// İletişim formu (JavaScript kapalıysa form normal gönderilir)
const form = document.getElementById('iletisim-formu');
if (form) {
  const fields = [...form.querySelectorAll('input[required], textarea[required]')];
  const status = document.getElementById('form-durum');
  const button = form.querySelector('[type=submit]');
  const mark = (el, ok) => {
    el.setAttribute('aria-invalid', !ok);
    document.getElementById(el.id + '-hata').hidden = ok;
    return ok;
  };
  const check = el => mark(el, el.value.trim() !== '' && el.validity.valid);
  fields.forEach(el => el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(el); }));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const invalid = fields.filter(el => !check(el));
    if (invalid.length) { invalid[0].focus(); return; }
    button.disabled = true;
    status.textContent = words.sending;
    try {
      const response = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      const result = await response.json();
      if (result.ok) {
        form.reset();
        status.textContent = words.sent;
      } else {
        const wrong = fields.filter(el => result.errors[el.name]);
        wrong.forEach(el => mark(el, false));
        if (wrong.length) wrong[0].focus();
        status.textContent = result.errors.form || words.fix;
      }
    } catch {
      const mail = document.querySelector('.contact a');
      status.textContent = words.fail + (mail ? mail.textContent : words.us) + '.';
    }
    button.disabled = false;
  });
}

// Şehir alt satıra inerse aradaki çizgiyi gizle
const tidyBars = () => document.querySelectorAll('.where').forEach(where => {
  const bar = where.previousElementSibling;
  bar.style.visibility = where.offsetTop > bar.offsetTop + bar.offsetHeight / 2 ? 'hidden' : '';
});
document.fonts.ready.then(tidyBars);
addEventListener('resize', tidyBars);

// Üst menü: kayınca gölge alır; aşağı inerken gizlenir, yukarı çıkınca görünür.
const siteHeader = document.querySelector('header');
if (siteHeader) {
  let last = window.scrollY;
  const mark = () => {
    const y = window.scrollY;
    siteHeader.classList.toggle('scrolled', y > 8);
    if (Math.abs(y - last) > 6) {
      siteHeader.classList.toggle('away', y > last && y > siteHeader.offsetHeight * 2);
      last = y;
    }
  };
  addEventListener('scroll', mark, {passive: true});
  mark();
}
