const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// Language switch: English is in the page, Telugu is in each data-te attribute.
const languageButton = $('.language');
const translated = $$('[data-te]');
const placeholders = $$('[data-te-placeholder]');
translated.forEach(el => { el.dataset.en = el.innerHTML; });
placeholders.forEach(el => { el.dataset.enPlaceholder = el.placeholder; });
function setLanguage(lang) {
  const te = lang === 'te';
  root.lang = lang;
  translated.forEach(el => { el.innerHTML = te ? el.dataset.te : el.dataset.en; });
  placeholders.forEach(el => { el.placeholder = te ? el.dataset.tePlaceholder : el.dataset.enPlaceholder; });
  languageButton.textContent = te ? 'English' : 'తెలుగు';
  languageButton.lang = te ? 'en' : 'te';
  languageButton.setAttribute('aria-label', te ? 'Switch to English' : 'Switch to Telugu');
}
let saved = null;
try { saved = localStorage.getItem('language'); } catch {}
if (saved === 'te') setLanguage('te');
languageButton.addEventListener('click', () => {
  const next = root.lang === 'te' ? 'en' : 'te';
  setLanguage(next);
  try { localStorage.setItem('language', next); } catch {}
});

// Small-screen menu
const menuButton = $('.menu-button');
const nav = $('#site-nav');
const siteHeader = $('.site-header');
const subToggle = $('.sub-toggle');
function setSub(open) {
  $('.sub').classList.toggle('open', open);
  subToggle.setAttribute('aria-expanded', String(open));
}
function setMenu(open) {
  if (open) {
    setSub(false);
    nav.style.maxHeight = window.innerHeight - siteHeader.getBoundingClientRect().bottom + 'px';
  }
  nav.classList.toggle('open', open);
  root.classList.toggle('menu-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
}
subToggle.addEventListener('click', () => setSub(subToggle.getAttribute('aria-expanded') !== 'true'));
// Tapping or tabbing outside the menu, or turning the phone, closes it.
['click', 'focusin'].forEach(type => document.addEventListener(type, e => {
  if (nav.classList.contains('open') && !siteHeader.contains(e.target)) setMenu(false);
}));
let menuWidth = window.innerWidth;
window.addEventListener('resize', () => {
  if (window.innerWidth !== menuWidth) { menuWidth = window.innerWidth; setMenu(false); }
});
menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (nav.classList.contains('open')) { setMenu(false); menuButton.focus(); }
  else if (nav.contains(document.activeElement)) document.activeElement.blur();
});

// Home page: the fixed call bar waits until the main call button has scrolled away.
const heroCall = $('.hero .button');
if (heroCall && 'IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    $('.call-bar').classList.toggle('away', entry.isIntersecting);
  }).observe(heroCall);
}

// Reviews: cards move along by themselves, and wait while someone is pointing at or focused on them.
const track = $('.slides');
if (track && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const cards = $$('figure', track);
  const last = cards.length - 1; // a copy of the first card, so the loop has no visible jump
  cards[last].hidden = false;
  const left = i => cards[i].offsetLeft - cards[0].offsetLeft;
  const current = () => cards.reduce((best, c, i) => Math.abs(left(i) - track.scrollLeft) < Math.abs(left(best) - track.scrollLeft) ? i : best, 0);
  let reading = false;
  let timer;
  const next = () => {
    if (reading || document.hidden) return;
    let i = current();
    if (i === last) track.scrollTo({ left: i = 0, behavior: 'instant' });
    requestAnimationFrame(() => requestAnimationFrame(() => track.scrollTo({ left: left(i + 1), behavior: 'smooth' })));
  };
  const restart = () => { clearInterval(timer); timer = setInterval(next, 5000); };
  restart();
  track.addEventListener('pointerenter', e => { reading = e.pointerType === 'mouse'; });
  track.addEventListener('pointerleave', () => { reading = false; });
  track.addEventListener('focus', () => { reading = track.matches(':focus-visible'); });
  track.addEventListener('blur', () => { reading = false; });
  track.addEventListener('touchstart', () => clearInterval(timer), { passive: true });
  track.addEventListener('touchend', restart, { passive: true });
  track.addEventListener('touchcancel', restart, { passive: true });
}

// Gallery: photos open larger on the same page. Without JavaScript the links open the image.
const viewer = $('.viewer');
if (viewer) {
  const shots = $$('.gallery a');
  let current = 0;
  const show = i => {
    current = (i + shots.length) % shots.length;
    $('img', viewer).src = shots[current].href;
    $('p', viewer).textContent = $('img', viewer).alt = $('span', shots[current]).textContent;
  };
  shots.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); show(i); viewer.showModal(); }));
  viewer.addEventListener('click', e => {
    if (e.target.dataset.step) show(current + Number(e.target.dataset.step));
    else if (e.target === viewer || 'close' in e.target.dataset) viewer.close();
  });
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') show(current + 1);
    if (e.key === 'ArrowLeft') show(current - 1);
  });
}

// Speciality tabs. Without JavaScript both panels simply show.
const tabs = $$('[role=tab]');
function selectTab(tab, focus) {
  tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).classList.toggle('off', !on);
  });
  if (focus) tab.focus();
}
if (tabs.length) {
  selectTab(tabs[0]);
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', e => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); selectTab(tabs[(i + step + tabs.length) % tabs.length], true); }
    });
  });
}
