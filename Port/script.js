const root = document.documentElement;
const header = document.getElementById('header');
const menuBtn = document.getElementById('menuBtn');
const navLinks = document.getElementById('navLinks');
const themeToggle = document.getElementById('themeToggle');

// Theme toggle (remembers choice)
themeToggle.addEventListener('click', () => {
  const current = root.getAttribute('data-theme') ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const next = current === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  try { localStorage.setItem('theme', next); } catch (e) {}
});

// Mobile menu
function setMenu(open) {
  navLinks.classList.toggle('open', open);
  menuBtn.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
}
menuBtn.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const progressBar = document.getElementById('scrollProgress');
const heroInner = document.querySelector('.hero-inner');
const orbs = document.querySelectorAll('.orb');

// Scroll effects: header shadow, progress bar, hero parallax
let ticking = false;
function onScroll() {
  const y = scrollY;
  header.classList.toggle('scrolled', y > 10);
  const max = document.documentElement.scrollHeight - innerHeight;
  progressBar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

  if (!reduceMotion && y < innerHeight) {
    const p = y / innerHeight;
    heroInner.style.transform = `translateY(${y * 0.35}px) scale(${1 - p * 0.08})`;
    heroInner.style.opacity = 1 - p * 1.2;
    orbs[0].style.translate = `0 ${y * 0.5}px`;
    orbs[1].style.translate = `0 ${y * -0.3}px`;
  }
  ticking = false;
}
addEventListener('scroll', () => {
  if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
}, { passive: true });
onScroll();

// Reveal variants: stagger grid items, slide paired columns in from the sides
document.querySelectorAll('.skills-grid, .about-grid').forEach(grid => {
  [...grid.children].forEach((el, i) => {
    el.style.setProperty('--d', `${(i % 6) * 90}ms`);
    if (grid.classList.contains('about-grid')) el.classList.add('zoom');
  });
});
document.querySelectorAll('.xp-card').forEach(card => card.classList.add('reveal', 'from-right'));
document.querySelector('.cp-left').classList.add('from-left');
document.querySelector('.contact-panel .contact-form').classList.add('from-right');
document.querySelectorAll('.section-head').forEach(el => el.classList.add('blur-in'));

// Count-up numbers
function countUp(el) {
  const to = +el.dataset.to;
  if (reduceMotion) { el.textContent = to; return; }
  const start = performance.now();
  const step = now => {
    const t = Math.min((now - start) / 1400, 1);
    el.textContent = Math.round(to * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Reveal on scroll
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      entry.target.querySelectorAll('.count').forEach(countUp);
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// Highlight active nav link
const links = [...navLinks.querySelectorAll('a[href^="#"]')];
const sectionObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + entry.target.id));
    }
  });
}, { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('main section[id]').forEach(s => sectionObserver.observe(s));

// Contact form: opens the visitor's email client (no backend needed)
document.getElementById('contactForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  const to = 'chykaran07@gmail.com';
  const subject = encodeURIComponent('Portfolio enquiry from ' + f.name.value);
  const body = encodeURIComponent(f.message.value + '\n\n— ' + f.name.value + ' (' + f.email.value + ')');
  location.href = `mailto:${to}?subject=${subject}&body=${body}`;
  document.getElementById('formNote').textContent = 'Opening your email app…';
});

document.getElementById('year').textContent = new Date().getFullYear();

/* ===== Scroll-linked scenes ===== */
const clamp = (v, min = 0, max = 1) => Math.min(Math.max(v, min), max);

// About: split the statement into words that light up while scrolling
const statement = document.getElementById('aboutStatement');
statement.innerHTML = statement.textContent.trim().split(/\s+/)
  .map(w => `<span class="w">${w}</span>`).join(' ');
const words = statement.querySelectorAll('.w');

const xp = document.getElementById('xp');
const xpItems = xp.querySelectorAll('.xp-item');
const stackCards = [...document.querySelectorAll('.stack-card')];
const contactPanel = document.getElementById('contactPanel');

function scenes() {
  const vh = innerHeight;

  // About words
  const sr = statement.getBoundingClientRect();
  const sp = reduceMotion ? 1 : clamp((vh * 0.85 - sr.top) / (sr.height + vh * 0.35));
  const lit = Math.round(sp * words.length);
  words.forEach((w, i) => w.classList.toggle('on', i < lit));

  // Experience line fills; nodes light up as the line reaches them
  const xr = xp.getBoundingClientRect();
  const mark = vh * 0.6;
  xp.style.setProperty('--xp', reduceMotion ? 1 : clamp((mark - xr.top) / xr.height));
  xpItems.forEach(item => {
    const node = item.querySelector('.xp-node').getBoundingClientRect();
    item.classList.toggle('active', reduceMotion || node.top + node.height / 2 < mark);
  });

  // Projects: earlier cards shrink slightly as the next one slides over them
  if (!reduceMotion) {
    stackCards.forEach((card, i) => {
      const next = stackCards[i + 1];
      if (!next) return;
      const r = card.getBoundingClientRect();
      const n = next.getBoundingClientRect();
      card.style.setProperty('--p', clamp((r.bottom - n.top) / r.height));
    });
  }

  // Contact panel grows to full size as it enters
  const cr = contactPanel.getBoundingClientRect();
  contactPanel.style.setProperty('--cp', reduceMotion ? 1 : clamp((vh - cr.top) / (vh * 0.6)));
}

let sceneTick = false;
addEventListener('scroll', () => {
  if (!sceneTick) {
    requestAnimationFrame(() => { scenes(); sceneTick = false; });
    sceneTick = true;
  }
}, { passive: true });
addEventListener('resize', scenes);
scenes();

// Skills: spotlight follows the cursor
document.querySelectorAll('.skill').forEach(card => {
  card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
});

// Hero: rotating role words
const rotator = document.getElementById('rotator');
const roles = ['responsive web interfaces', 'reusable UI components', 'user-friendly layouts'];
let roleIndex = 0;
if (!reduceMotion) {
  setInterval(() => {
    rotator.classList.add('swap');
    setTimeout(() => {
      roleIndex = (roleIndex + 1) % roles.length;
      rotator.textContent = roles[roleIndex];
      rotator.classList.remove('swap');
    }, 350);
  }, 2600);
}
