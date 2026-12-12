// Fade-in on scroll. This runs first, so an error further down can never
// leave content hidden. Elements reveal as soon as their top is in view:
// a ratio threshold never fires for blocks taller than ~10 screens, like
// the portfolio grid on phones.
(() => {
  const fadeEls = document.querySelectorAll('.fade-up');
  const showAll = () => fadeEls.forEach(el => el.classList.add('visible'));
  if (!('IntersectionObserver' in window)) { showAll(); return; }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); observer.unobserve(e.target); } });
  }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });
  fadeEls.forEach(el => observer.observe(el));
})();

const nav = document.getElementById('nav');

// Is the page behind the (transparent) nav light? A photo or video counts
// as dark; otherwise the first solid background colour decides.
const isLightBehindNav = () => {
  if (!document.elementsFromPoint) return false;
  const y = nav.getBoundingClientRect().bottom + 2;
  // elementsFromPoint lists every box under the point, topmost first,
  // ancestors included, so the first photo or solid colour decides.
  for (const el of document.elementsFromPoint(window.innerWidth / 2, y)) {
    if (nav.contains(el)) continue;
    if (/^(IMG|VIDEO|PICTURE|IFRAME|CANVAS)$/.test(el.tagName)) return false;
    const cs = getComputedStyle(el);
    if (cs.backgroundImage && cs.backgroundImage !== 'none' && !cs.backgroundImage.startsWith('linear-gradient')) return false;
    const m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
    if (!m) continue;
    const [r, g, b, a = 1] = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);
    if (a < 0.5) continue;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) > 150;
  }
  return false;
};

let navTick = false;
const updateNav = () => {
  navTick = false;
  const scrolled = window.scrollY > 60;
  nav.classList.toggle('scrolled', scrolled);
  let light = false;
  try { light = !scrolled && !nav.classList.contains('open') && isLightBehindNav(); } catch (err) { light = false; }
  nav.classList.toggle('on-light', light);
};
const queueNav = () => { if (!navTick) { navTick = true; requestAnimationFrame(updateNav); } };
window.addEventListener('scroll', queueNav, { passive: true });
window.addEventListener('resize', queueNav);
window.addEventListener('load', queueNav);
updateNav();

// Mobile menu
const navToggle = nav.querySelector('.nav-toggle');
const setMenu = (open) => {
  nav.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  updateNav();
};
navToggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.querySelectorAll('.nav-menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
document.addEventListener('click', (e) => { if (!nav.contains(e.target)) setMenu(false); });
// Language dropdown: close on outside click or Escape
const langMore = nav.querySelector('.nav-lang-more');
if (langMore) {
  document.addEventListener('click', (e) => { if (!langMore.contains(e.target)) langMore.open = false; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') langMore.open = false; });
}
const wideMq = window.matchMedia('(min-width: 901px)');
const onWide = (e) => { if (e.matches) setMenu(false); };
if (wideMq.addEventListener) wideMq.addEventListener('change', onWide); else if (wideMq.addListener) wideMq.addListener(onWide);
