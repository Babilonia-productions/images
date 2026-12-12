const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 60);
});

// Mobile menu
const navToggle = nav.querySelector('.nav-toggle');
const setMenu = (open) => {
  nav.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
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

const fadeEls = document.querySelectorAll('.fade-up');
const observer = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.1 });
fadeEls.forEach(el => observer.observe(el));
