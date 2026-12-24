const nav = document.getElementById('nav');

// Is the page behind the (transparent) nav light? A photo or video counts
// as dark; otherwise the first solid background colour decides.
const isLightBehindNav = () => {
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
  nav.classList.toggle('on-light', !scrolled && !nav.classList.contains('open') && isLightBehindNav());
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
window.matchMedia('(min-width: 901px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

// Reveal as soon as an element's top is in view. A ratio threshold would
// never fire for blocks taller than ~10 screens, like the portfolio grid
// on phones.
const fadeEls = document.querySelectorAll('.fade-up');
const observer = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0, rootMargin: '0px 0px -10% 0px' });
fadeEls.forEach(el => observer.observe(el));


// Videos marked data-autoplay download and play only near the viewport,
// and pause again once out of view.
const videoObserver = new IntersectionObserver((entries) => {
  entries.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) target.play().catch(() => {});
    else target.pause();
  });
}, { rootMargin: '200px 0px' });
document.querySelectorAll('video[data-autoplay]').forEach(v => videoObserver.observe(v));
