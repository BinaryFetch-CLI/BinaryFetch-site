'use strict';

/* ──────────────────────────────────────────────────────────
   1. PHYSICS MOMENTUM SCROLL (Respects inner scrollable panels)
────────────────────────────────────────────────────────── */
(function () {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = ('ontouchstart' in window);
  if (prefersReduced || isTouch) return;

  let targetY = window.scrollY;
  let currentY = window.scrollY;
  let rafId = null;
  const ACCEL = 0.18;

  function canScrollElement(el, deltaY) {
    if (!el) return false;
    if (deltaY < 0) return el.scrollTop > 0;
    if (deltaY > 0) return el.scrollTop + el.clientHeight < el.scrollHeight - 1;
    return false;
  }

  function tick() {
    const delta = targetY - currentY;
    currentY += delta * ACCEL;
    window.scrollTo(0, currentY);

    if (Math.abs(delta) > 0.5) {
      rafId = requestAnimationFrame(tick);
    } else {
      currentY = targetY;
      window.scrollTo(0, currentY);
      rafId = null;
    }
  }

  window.addEventListener('wheel', (e) => {
    const inner = e.target.closest('.code-textarea, .studio-term-body, .table-wrapper');
    if (canScrollElement(inner, e.deltaY)) return;

    e.preventDefault();
    const scrollAmount = e.deltaY * (e.deltaMode === 1 ? 30 : 1);
    targetY = Math.max(0, Math.min(
      document.documentElement.scrollHeight - window.innerHeight,
      targetY + scrollAmount
    ));

    if (!rafId) {
      currentY = window.scrollY;
      rafId = requestAnimationFrame(tick);
    }
  }, { passive: false });

  window.addEventListener('scroll', () => {
    if (!rafId) {
      targetY = window.scrollY;
      currentY = window.scrollY;
    }
  }, { passive: true });
})();


/* ──────────────────────────────────────────────────────────
   2. NAVBAR SCROLL EFFECT, SCROLLSPY & MOBILE DRAWER
────────────────────────────────────────────────────────── */
const nav = document.getElementById('nav');
if (nav) {
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 50);
  }, { passive: true });
}

const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('navLinks');

if (hamburger && navLinks) {
  const closeMenu = () => {
    navLinks.classList.remove('open');
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
  };

  hamburger.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    hamburger.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', String(open));
  });

  navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });
}

// Scrollspy (with native scroll-target-group aria-current sync + fallback)
(function () {
  const supportsScrollTargetGroup = CSS.supports('scroll-target-group: auto');
  if (supportsScrollTargetGroup) {
    const syncAriaCurrent = () => {
      const currentLink = document.querySelector('#navLinks a:target-current');
      document.querySelectorAll('#navLinks a').forEach(link => {
        link.setAttribute('aria-current', link === currentLink ? 'true' : 'false');
      });
    };
    syncAriaCurrent();
    document.addEventListener('scrollend', syncAriaCurrent);
  } else {
    const links = document.querySelectorAll('#navLinks a[href^="#"]');
    const sections = document.querySelectorAll('section[id]');
    const spy = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const id = entry.target.getAttribute('id');
        links.forEach(link => {
          const active = link.getAttribute('href') === `#${id}`;
          link.classList.toggle('target-current', active);
          link.setAttribute('aria-current', String(active));
        });
      });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    sections.forEach(sec => spy.observe(sec));
  }
})();


/* ──────────────────────────────────────────────────────────
   3. SMOOTH ANCHOR SCROLL & WINGET COPY
────────────────────────────────────────────────────────── */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

const copyWingetBtn = document.getElementById('copyWingetBtn');
const wingetCopyLabel = document.getElementById('wingetCopyLabel');
if (copyWingetBtn && wingetCopyLabel) {
  copyWingetBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('winget install BinaryFetch');
      wingetCopyLabel.textContent = 'Copied!';
    } catch {
      wingetCopyLabel.textContent = 'winget install BinaryFetch';
    }
    setTimeout(() => { wingetCopyLabel.textContent = 'Copy'; }, 1800);
  });
}


/* ──────────────────────────────────────────────────────────
   4. INTERSECTION OBSERVER — REVEAL + COUNTERS
────────────────────────────────────────────────────────── */
const countersDone = new Set();

function animateCounter(el, target, suffix = '') {
  if (countersDone.has(el)) return;
  countersDone.add(el);
  const start = performance.now();
  const duration = 1100 + Math.random() * 350;

  function step(now) {
    const t = Math.min((now - start) / duration, 1);
    const progress = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(progress * target) + suffix;
    if (t < 1) requestAnimationFrame(step);
    else el.textContent = target + suffix;
  }
  requestAnimationFrame(step);
}

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('visible');

    if (entry.target.closest('.stats-grid')) {
      document.querySelectorAll('[data-target]').forEach(el => {
        animateCounter(el, parseInt(el.dataset.target, 10), el.id === 'stat2' ? '+' : '');
      });
    }
  });
}, { threshold: 0.02, rootMargin: '0px 0px -15px 0px' });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));


/* ──────────────────────────────────────────────────────────
   5. HERO TERMINAL DYNAMIC RENDERER + SPLASH (Preserved)
────────────────────────────────────────────────────────── */
(function () {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = ms => new Promise(r => setTimeout(r, prefersReduced ? 0 : ms));
  const HOLD_MS = 2500;
  const TERMINAL_WIDTH = 1050;

  const asciiEl = document.getElementById('ascii');
  const artInfo = document.getElementById('artInfo');
  const infoRowsEl = document.getElementById('infoRows');
  const typedCmd = document.getElementById('typedCmd');
  const cmdCaret = document.getElementById('cmdCaret');
  const idlePrompt = document.getElementById('idlePrompt');
  const typedClear = document.getElementById('typedClear');
  const termBody = document.getElementById('termBody');
  const root = document.documentElement;

  if (!asciiEl || !artInfo || !infoRowsEl || !termBody) return;

  root.style.setProperty('--terminal-width', TERMINAL_WIDTH + 'px');

  function buildArt1() {
    const N = 16, HALF = 8;
    const lines = [];
    for (let r = 0; r < HALF; r++) lines.push('#'.repeat(N) + ' ' + '<'.repeat(N));
    for (let r = 0; r < HALF; r++) lines.push('>'.repeat(N) + ' ' + '#'.repeat(N));
    return lines.join('\n');
  }

  const ART2 =
    `⠀⠀⠀⠀⠀ ⠀⠀⠀⠀⠀⠀⣀⣀⣀⣀⣀⣀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀ ⢀⣤⣴⣾⢿⣻⢯⣿⡽⣯⣟⣿⣳⣦⣄⡀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⣠⣾⣟⣯⣟⣾⣟⣯⣿⣳⡿⣯⣟⡾⠹⠷⣻⣟⣧⣄⠀⠀⠀⠀
⠀⠀⢀⣾⣟⣾⣽⢾⣯⡷⣯⠟⠞⠙⠛⠳⢯⠀⠀⠀⢸⣯⣟⣾⣶⡀⠀⠀
⠀⢀⣾⣟⣾⣽⡾⣟⠗⠉⢷⡀⠀⣀⡀⠀⠈⠳⠤⠴⣿⣻⢾⣻⣞⣷⡄⠀
⠀⣾⢿⣽⣾⣳⡿⠃⠀⠀⣨⣟⡿⣽⣻⢿⣶⣄⠀⠀⠘⣟⡿⣽⣻⣞⣷⠀
⢸⣿⣻⡞⠗⠻⣇⠀⠀⣼⣟⣾⣟⣯⢿⣻⡾⣽⣧⠀⠀⠸⣟⣯⣷⢿⡽⡇
⢸⣷⣻⠀⠀⠀⢸⠆⢘⣿⢾⣳⣯⢿⣻⣽⣟⡷⣿⠶⠶⠶⢯⣷⣟⣯⡿⡇
⢸⣷⣻⢷⣦⣴⡏⠀⠀⢻⣯⢿⣽⣻⣟⣾⣽⣻⡝⠀⠀⢰⣿⣳⣯⢿⣽⡇
⠀⣻⣽⣟⣾⣳⡿⡄⠀⠀⢙⣯⡷⣿⣽⢾⠳⠋⠀⠀⢠⡿⣞⣷⣟⡿⡞⠀
⠀⠈⣷⢿⣽⣳⡿⣟⣦⣀⡾⠁⠀⠁⠈⠀⢠⡴⠒⠲⣿⣻⢯⣷⣻⠿⠁⠀
⠀⠀⠈⠿⣞⣯⣿⣻⣽⣻⢷⣶⣦⣤⣤⣴⢯⠀⠀⠀⣸⣟⣯⡿⡽⠁⠀⠀
⠀⠀⠀ ⠀⠙⢻⣾⣽⣳⣿⣻⣞⣷⣻⡾⣽⣟⣷⣴⢶⣟⡗⠋⠀⠀⠀⠀
⠀⠀⠀⠀⠀ ⠀⠈⠑⠻⡾⣽⣻⣾⣽⣻⣽⣾⣻⠾⠏⠃⠁⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀  ⠀⠀⠉⠁⠉⠉⠁⠉⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀`;

  const ART3 =
    `⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⣴⡖⠿⣦⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⣞⡻⠉⢀⠀⠈⠳⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠸⡏⠀⡂⣸⣦⠀⠀⠘⢦⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣿⠀⢻⠉⠻⠐⣭⡀⠀⠙⢄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⢀⡀⠀⠀⠀⠀⠀⠀⢡⠤⠜⠂⠀⠀⠈⠘⠀⠀⠀⠱⣄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⣠⠞⠁⠙⢦⣀⠀⠀⠀⠀⢸⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⠈⠣⡀⠀⠀⠀⠀⠀⠀⠀⣂⠤⠤⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⢸⡀⠀⠀⠀⠉⠳⣄⠀⠀⣹⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣀⣠⣼⣶⣶⢒⣛⡻⢥⡤⣀⠀⢮⡗⣆⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⢰⣶⣿⣿⣿⣾⣧⣤⣬⣤⣀⣙⣿⣤⣽⡆⠂⠂⡀⠀⠀⠀⠀⣀⠀⠠⠐⠂⠈⡋⣟⣿⣇⣠⡀⡼⣏⣉⡉⠱⣿⣿⣶⣶⠒⠒⠒⠒⠒⠒⠒⠒⠢⠤⢄⡀
⠀⠀⠀⠀⠉⠉⢛⣿⢿⣿⣿⣿⣿⣿⣿⡿⠁⠀⠀⠀⠀⠀⠀⠄⠀⠀⠀⠀⠂⠂⠀⠉⣟⣿⣿⣿⣿⣿⣿⣿⣿⣿⣷⣶⣿⣷⣶⣶⣶⣶⣶⣶⣾⣿⠿⠛⠁
⠀⠀⠀⠀⠀⠀⠈⠛⢻⣿⣿⣿⣿⡏⢁⣀⣀⣠⣤⣤⡤⠀⢀⠀⠀⢀⡀⣀⣠⣤⣿⣶⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡿⠿⠿⢿⠟⠛⠋⠉⠉⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⢻⣿⣿⣿⣿⣿⡿⠿⠛⠛⠉⠀⠀⠒⢾⠤⠤⠤⠀⠚⠛⠉⢩⠙⠛⠛⠟⠿⣿⡿⢿⡿⣿⠉⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⣀⣿⣿⠟⢻⠁⠀⠀⢀⣀⣀⣀⣀⠤⠀⠀⠀⠀⠀⢀⣤⡤⠼⣴⣤⣤⣤⣤⣿⡿⠿⠛⠛⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠠⢶⣶⣶⣿⣦⣤⣠⣿⣿⣶⣾⣿⣶⣿⣿⠿⠿⠛⠁⠀⠀⠀⠀⠤⠤⠶⠿⢿⣿⣿⣿⣿⣿⣿⣿⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠉⠛⠿⣿⣿⣿⣿⣿⣿⣿⣿⣤⣄⣀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣠⣾⠿⠿⠿⠿⢙⠋⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⣿⠟⢿⣿⣿⣿⣿⡿⢻⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⣠⣾⠟⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⣸⡇⠀⣿⣿⣿⣿⠟⠀⢸⠋⠀⠀⠀⠀⠠⣤⣀⣄⣴⡿⠋⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⢀⡟⠀⢠⣿⣿⡟⠁⠀⠀⡸⠁⠀⠠⠀⠀⠁⠀⢉⣿⠟⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⣾⠀⠀⣼⡟⠁⠀⠀⠀⢠⡇⢀⢄⡞⠀⠀⡳⣴⡿⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠈⠙⠚⠋⠀⠀⠀⠀⢀⣾⠇⠡⠈⠀⠀⢀⣾⠋⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸⠿⡆⠀⠀⢀⣴⠏⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠙⣿⣷⣶⣾⡇⠀`;

  const ART4 = `⠀⠀⠀⠀⡾⢿⣿⣿⣿⣦⡀⠀⠀⠀⠀⠀⢀⣀⣀⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⣸⠇⠀⢿⣿⣿⣿⣿⢧⡀⢀⣴⠞⣻⡿⢋⣽⡷⠄⠀⣀⣀⣠⣤⣴⣶⣶
⠀⠀⠀⣿⠀⠀⠀⣿⣿⡿⠿⠟⢓⣈⠋⣸⣋⠐⠉⢥⣴⣾⣿⣿⣿⣿⡿⠟⠛⠉
⠀⠀⠀⣿⠀⠀⠀⠘⣡⣴⣶⡿⣿⣿⣿⣿⣿⣿⣷⠶⢌⠙⠛⠋⠉⠀⣠⣤⡀⠀
⠀⠀⠀⢿⠀⠀⣠⣾⣿⣿⡟⢸⡏⢿⣿⣿⣿⣿⡇⢰⠲⣤⣀⡀⢠⣾⡟⠁⣇⣾
⠀⠀⠀⠸⣂⣼⣿⣿⣿⣿⡇⢻⣷⡈⢿⣿⣿⣿⣿⠸⡄⠘⡿⢿⡿⡿⢳⣼⡟⠋
⠀⠀⠀⢀⣾⣿⣿⣿⣿⣿⢱⣄⠙⢿⣄⠙⣿⣿⣿⡄⣿⣿⣿⣌⣑⣇⣼⠛⢙⡂
⣤⣶⠏⣼⡿⣿⣿⣿⣿⡿⠈⣿⣷⣦⣤⣤⡇⠸⣿⠀⣝⡀⠀⣹⣿⣿⣷⡔⣪⡇
⣿⣿⣼⣿⢁⣿⣿⡿⠟⣡⣆⠹⣿⣿⣿⣿⡇⣄⠸⣧⠐⠿⠇⠻⠋⣉⣉⣁⣉⠀
⣿⣿⢸⣯⣘⣉⢀⣴⡾⠿⢿⣆⠙⢿⠿⣿⠃⣿⣦⡈⠻⡆⣶⣾⣿⣿⢻⣿⣿⣆
⠈⡛⠸⣿⣿⣿⢸⡟⢀⡀⢸⣿⣷⣦⣦⣌⣠⠏⠉⢻⣦⢀⣿⣿⣿⡏⣸⣿⣿⣿
⠀⠀⠀⠹⣿⣿⠘⢳⢬⢥⣿⣿⣿⣿⣿⣿⣿⠀⣤⢸⠃⣼⣿⣿⠟⡇⣿⣿⣿⡿
⠀⠀⠀⡦⢌⠉⠀⠀⠙⠛⠿⠿⠩⣭⣥⠙⣿⣹⢒⠎⣴⣿⣿⠋⡜⣠⣍⠉⠀⠀
⠀⠀⢀⠔⠊⠉⠙⡉⠉⢶⡄⠀⠠⢤⣤⠤⠄⠀⠀⠘⠛⣋⣡⡤⠔⠃⠞⠀⠀⠀
⠀⠀⡪⠀⠀⠀⠀⠀⠀⡘⠁⠚⠃⢠⡄⡐⠻⠆⠀⠿⠂⢀⡀⠀⠀⠀⠀⠀⠀⠀`;

  const ART5 = `⠀⠀⠀⠀ ⣾⣿⣿⣿⣿⣷⢸⣿⣿⡜⢯⣷⡌⡻⣿⣿⣿⣷⣦⣤⣀
⠀⠀⠀⠀ ⡁⢳⣿⣿⣿⣿⣿⣿⡜⣿⣿⣧⢀⢻⣷⠰⠈⢿⣿⣿⣧⢣⠉⠑⠪⠿⠿⠋⠁⠀
⠀⠀⢀⣱⡇⡞⣿⣿⣿⣿⣿⣿⡇⣿⣿⡏⡄⣧⠹⡇⠧⠈⢻⣿⣿⡇⢧⢢⠀⠀⠑⠀⠀⠀⠀⠀⠀⠀ 
⠀⠀⢸⣿⣇⢃⢿⣿⣿⣿⣿⣿⣷⣿⣿⠇⢃⣡⣤⡹⠐⣿⣀⢻⣿⣿⢸⡎⠳⡄⠀⠀⠀⠀⠀⠀
⠀⠈⣾⣿⣿⠘⡸⣿⣿⣿⣿⣿⣿⣿⡿⣰⣿⣿⢟⡷⠈⠋⠃⠎⢿⣿⡏⣿⠀⠘⢆⠀⠀⠀⠀⠀
⠀⡐⢹⣿⣿⡐⢡⢹⣿⣿⣿⣿⡏⣿⢣⣿⣿⡑⠁⠔⠀⠉⠉⠢⡘⣿⡇⣿⡇⠀⡀⠡⡀⠀⠀⠀⠀
⠀⡇⠘⣿⣿⣇⠇⢣⢻⣿⣿⣿⡇⢇⣾⣿⣿⡆⢸⣤⡀⠚⢂⠀⢡⢿⡇⣿⡇⠀⢿⠀⠀⠄⠀⠀⠀
⠀⣿⠠⠹⣿⣿⡘⣆⢣⠻⣿⣿⢈⣾⣿⣿⣿⣶⣸⣏⢀⣬⣋⡼⣠⢸⢹⣿⡇⢠⣼⠙⡄⠀⠀⠀⠀⠀
⠀⢹⡇⠁⠹⣿⣇⠹⡃⠃⠙⡇⠘⢿⣿⣿⣿⣿⣿⣏⣓⣉⣭⣴⣿⠘⢸⣿⠁⠘⠋⠀⠹⠄⠀⠀⠀⠀
⠀⠈⢷⠀⠀⠈⢿⣇⠂⣷⠄⠐⠀⠘⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⢠⢸⡏⠀⢀⣠⣴⣾⣿⣶⣄⠀⠀
⠀⠀⠈⢆⠀⠀⠀⠙⠆⠈⠢⠲⠥⣰⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣷⡞⣸⠁⠀⢸⣿⣿⣿⣿⣿⣿⡆
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢶⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⠟⠄⠃⠀⠀⠘⣿⣿⣿⣿⣿⣿⣿
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠙⢿⣿⣿⣿⣿⡏⠹⣿⣿⡿⠫⠊⠀⠀⠀⣶⠀⢻⣿⣿⣿⣿⡿⡇⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠙⠛⠻⠿⠿⠿⢋⠀⠀⠀⠀⢀⣼⣿⡆⠈⣿⣿⣿⡟⣱⡷⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢁⣁⡀⠨⣛⠿⠶⠄⢀⣠⣾⣿⣿⣷⠀⢹⣿⡟⣴⠈⢃⣶⠔⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣾⣿⣿⡄⢸⣿⣿⣿⣿⣿⣿⣿⣿⣿⡄⠈⣿⣿⡿⠀⡀⣿⣷⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢙⠻⣿⣿⢀⠙⠻⠿⣿⣿⣿⣿⣿⣿⡇⠁⣿⠟⡀⠈⣧⢰⣿⠆⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠿⠴⠮⣥⠻⢧⣤⣄⣀⡉⢩⣭⣍⣃⣀⣩⠎⢀⣼⠉⣼⡯⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠑⠁⣛⠓⢒⣒⣢⡭⢁⡈⠿⠿⠟⠹⠛⠁⠀⠀⠀⠰⠃⠂⠀⠀⠀`;

  const ART6 = `⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⠿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡀⢈⢿⠿⠿⠿⠿⠿⠿⢿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⠿⣛⣅⠠⢂⣿⣿⣿⣿⣿⣿⣿⣷⣮⣽⡛⢿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⣿⣿⣿⣿⢋⣵⣾⣿⣿⣦⣾⣿⣿⣿⣿⣿⣿⢻⣿⣿⣿⣿⣷⣌⡻⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⣿⣿⡟⣱⣿⣿⣹⣿⡏⢼⣿⣯⢻⣿⡍⣿⣼⡄⣿⣿⣿⢻⣿⣿⣷⣎⢻⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣇⠉⠻⠅⡸⢻⣿⢸⣿⡏⡅⣎⠻⣿⣧⡹⣷⢹⣿⣇⣿⣿⣿⢸⣿⣿⣿⣏⣧⢻⣿⣿⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣦⡀⢰⡇⣿⣿⢸⣿⡇⠁⡿⠗⠈⢻⣷⡜⠸⣿⣿⢹⣿⣿⢸⣿⣿⣿⣿⣿⣇⢻⣿⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⡇⣼⡇⢻⡇⢸⢿⡇⡀⢰⣿⠿⠆⠙⢿⡀⣿⣿⢸⣿⣿⢸⣿⣿⣿⣿⣿⣿⡜⣿⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⠃⢻⣷⢸⣷⠀⠀⠃⠡⠈⣁⠀⠀⢀⣶⡄⣿⣿⢸⣿⣿⢀⣠⡈⢻⣿⣿⣿⢧⢻⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⢸⠸⡇⡀⢿⣸⣄⣶⣇⣰⠟⣠⣶⣿⣿⣿⢻⣿⣀⣿⣿⠀⢿⣿⢸⣿⣿⣿⣿⢸⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⠀⠀⠁⠈⠘⢻⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⢸⣿⣿⣿⡿⢀⡼⠃⣾⣿⣿⣼⣿⡇⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⡄⢄⡐⠄⣠⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡈⣿⣿⣿⡇⢘⢱⡇⣼⣿⣿⡟⡿⠇⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⡇⢸⡇⣶⣘⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡇⣿⣿⣿⡇⢸⢸⡇⣿⣿⣿⡇⢷⠀⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⡇⣼⡇⢿⣿⣿⣿⡿⢟⣋⣥⣿⣿⣿⣿⣿⡇⣿⣿⣿⡇⢸⡇⡇⢿⣿⣿⣷⢸⡄⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⣧⢹⣿⡸⣿⣿⣏⣴⣿⣿⣿⣿⣿⣿⣿⣿⡗⣿⣿⣿⡇⣼⣷⢸⢸⣿⣿⣿⡎⡇⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⣿⠀⣿⣷⡝⢿⣿⣿⣿⣿⣿⣿⣿⣿⡿⢿⣲⣿⣿⣿⠀⣿⣿⡞⣎⣿⣿⣿⣇⢣⢸⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⣿⠀⣿⣿⣿⠂⡹⣿⣿⣿⣿⣿⠟⣭⣾⣶⡿⢹⣿⣿⠀⢻⣿⣇⢻⣿⣿⣿⣿⡸⣸⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⣿⡇⢻⣿⣿⠀⣿⣬⣛⣫⣭⣄⢸⡿⢋⣥⣶⢸⣿⣿⢘⡸⣿⣿⡎⢿⣿⣿⣿⣧⠁⢿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⣿⡇⢹⣿⡏⠀⢻⢹⣿⣿⣿⣿⡈⣴⣿⣿⣿⢸⣿⡿⣾⡷⣈⡉⠛⢈⠛⠛⡛⢛⣡⣬⣭⣙⡻⢿⣿
⣿⣿⣿⣿⣿⣿⡇⣿⣿⡇⢸⢸⡾⣿⣿⣿⡿⡄⣿⣿⣿⣿⢸⣿⡇⣿⣜⡛⠿⠡⢰⣶⢎⣴⣿⣿⣿⣿⣿⣿⣦⢹
⣿⣿⣿⣿⣿⣿⡇⣿⣿⢡⣿⡞⡇⢿⣿⠿⢃⣿⡌⣿⣿⣿⢸⣿⢰⣿⡿⠁⠀⠁⠠⢣⣿⣿⣿⣿⣿⣿⣿⣿⣿⡄
⣿⣿⣿⣿⣿⣿⡇⣿⡟⣸⣿⣷⡸⢈⠅⡀⣰⢡⣮⣥⣶⡿⣿⡟⣾⠟⠀⠀⠄⠠⢠⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡀
⣿⣿⣿⣿⣿⣿⠀⣿⢧⡿⠟⣡⠶⣊⠞⣰⣿⡘⣿⣿⣿⠇⣿⠁⠃⠶⠶⠲⢀⢢⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡇
⣿⣿⣿⣿⡿⠋⢀⡟⣰⠶⠊⣡⣾⢏⢼⣿⣿⡧⢛⣋⡭⣸⡟⠀⢿⠶⠋⠀⠀⢾⣿⡏⣿⣿⣿⣿⣿⣿⣿⣿⣿⡆
⣿⣿⣿⡿⣱⡇⢸⠇⠁⠀⠀⠿⠋⡎⠸⢛⣥⣾⡿⣿⠃⣻⢀⣴⣶⣾⡇⢤⡀⣮⡛⢳⣿⣿⣿⣿⣿⣿⣿⣿⣿⡇
⣿⣿⣿⢡⡿⠱⡘⠠⠀⢀⣴⣿⣿⣶⣾⣿⠟⠁⣠⠇⢠⡇⣾⣿⣿⣿⣇⢸⡇⢻⡇⣼⣿⡿⠟⣛⣛⣛⣫⣝⢿⠇
⣿⣿⠇⣿⢇⡇⢠⠉⢀⣾⣿⣿⣿⣿⣿⣿⣶⣿⡟⠀⣿⢡⣿⣿⣿⣿⢸⠀⣇⠀⠁⣿⣿⣿⣦⣭⣭⣍⠳⠟⡳⠄
⣿⣿⢰⣿⠸⣡⣾⣶⣿⣿⣿⣿⣿⣿⣿⣿⣿⡿⡀⡄⣿⢸⣿⣿⣿⣿⠈⢸⣿⡄⡆⢻⣿⣿⣿⣿⣿⣿⣷⣾⣿⠃
⣿⡏⡿⢣⣾⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡇⡇⠡⢻⢸⣿⣿⣿⣿⢀⢸⣿⣇⢸⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⢠
⣿⢡⢡⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡿⠛⠻⣿⡇⡇⣤⣦⣄⣿⣿⣿⣿⡜⢸⣿⣿⢸⡞⣿⣿⣿⣿⣿⢿⣿⣿⣿⢸
⣿⡌⣀⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣇⠀⢀⣿⣿⢡⢿⣿⣿⣿⣿⣿⣿⣧⢁⢻⣿⢸⡇⣿⣿⣿⣿⢃⣾⣿⣿⡟⣼
⡇⡇⣿⠁⠀⢹⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡄⠸⣿⣿⣿⣿⣿⣿⣿⣧⠀⠹⢸⢹⣿⣿⠿⢣⣾⣿⣿⣿⡇⢹`;

  const ART7 =
    `⣿⣿⣿⣿⣿⣿⣿⣿⣿⠿⠿⠿⠿⠿⠿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⣿⢟⣥⣶⣷⣿⣯⢄⠈⠳⠄⢩⡛⠿⣿⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣿⣿⠃⢩⣾⡮⢝⣭⣤⣭⣭⣭⠀⠀⠱⠱⢈⢿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⢟⠅⠀⢩⠴⣶⣶⣽⣟⡻⣿⣿⣷⣄⠃⡇⢈⠘⣿⣿⣿⣿⣿⣿
⣿⣿⡏⣼⡏⠁⢀⣠⣄⠙⣏⢿⣿⣷⣭⣿⣶⡄⠠⢹⢷⢸⣿⣿⣿⣿⣿
⣿⣿⢠⡏⡄⢰⣿⣿⣿⣷⡜⠪⢍⡉⠉⠙⠋⠥⠂⠀⠛⡎⣿⣿⣿⣿⣿
⣿⣿⡜⢸⠁⢊⣭⣭⢽⣿⣷⣦⡀⠈⣅⠀⠀⠀⢠⠠⢠⢡⢹⣿⣿⣿⣿
⣿⣿⠇⡎⠀⠀⢠⡆⣄⢻⣿⣿⣇⠷⢛⡦⠁⠀⢀⠀⠙⣾⣆⠻⣿⣿⣿
⣭⡅⡌⠁⢄⠀⢀⠡⣬⣾⢿⣿⡿⣯⠛⠁⠎⠀⠀⠀⢠⣿⣿⣿⡄⠉⣿
⣿⣏⡣⢄⠀⠓⠀⠡⡹⣿⡷⠿⢛⣿⣾⡈⠀⠀⠀⣠⡇⣿⠻⢿⡏⢰⣿
⣿⣿⣿⡇⣀⠂⠀⠀⠈⠚⠿⣷⣾⡿⠋⠀⡴⠃⠇⣿⠇⢋⣠⣿⠇⣸⣿
⣿⡿⣫⠞⠁⢠⡆⠆⠀⠀⠀⠀⠁⠐⠀⠀⠁⠠⢰⣷⡾⠟⣛⣥⡆⣿⣿
⡿⠈⡱⢰⣇⡈⠳⣶⠀⠀⠀⠀⠀⠀⣴⣶⠄⡀⠈⠻⠁⢸⡻⠸⣱⣿⣿
⣿⣷⣬⢸⢡⢸⡏⡇⠀⢀⠠⢑⣥⣾⣿⢋⣴⠟⢁⣤⣦⣄⠀⣼⣿⣿⣿
⣿⣿⣿⣦⣬⣄⡁⠀⢀⣷⣤⣿⡿⢛⣴⡿⠃⣰⣿⣿⣿⣿⣷⢸⣿⣿⣿
⣿⣿⣿⣿⣿⡿⠋⢰⣿⡿⠟⢡⣶⣿⣟⠄⣼⣿⣿⣿⣿⣿⣿⣼⣿⣿⣿
⣿⣿⣿⡟⣩⣶⡇⢛⣁⣄⣶⡕⣡⠎⣹⠀⣿⢿⣿⣿⣿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⢸⣿⣿⣷⣿⣿⣿⠏⣴⣿⢰⣿⣷⡘⢂⢻⣿⣿⣿⣿⡏⣿⣿⣿
⣿⣿⣿⡆⢿⣿⢹⡟⢿⢋⣾⣿⣿⣿⣿⣿⣷⡀⢸⣿⣿⣿⣿⡇⣿⣿⣿
⣿⣿⣿⣿⡜⣿⡏⢿⢀⢿⡄⣿⣿⣧⢻⣦⢻⡳⠸⣿⣿⣿⣿⡇⣿⣿⣿
⣿⣿⣿⣿⣧⠈⡛⢈⢾⣮⠳⠻⠿⣿⡎⣿⢦⢷⠀⣿⣿⣿⣿⣷⢹⣿⣿
⣿⣿⣿⣿⣿⡇⠀⠀⠰⠿⢷⡑⠹⣿⣿⡸⣾⠈⢀⣿⣿⣿⣿⣿⢸⣿⣿
⣿⣿⣿⣿⣿⡇⢠⠄⢀⡀⣀⠀⠀⠀⠀⠀⡀⠀⣿⠘⣿⣿⣿⣿⢸⣿⣿
⣿⣿⣿⣿⣿⠁⠘⢀⣿⣷⣿⢰⣿⡌⣆⢿⣿⣄⠹⡄⣿⣿⣿⣿⣸⣿⣿
⣿⣿⣿⣿⡇⠂⣷⣿⣿⡏⣿⢸⣿⣿⢹⣌⢏⢻⣷⠀⢹⡿⣿⣿⡇⣿⣿
⣿⣿⣿⣿⠃⣤⢣⣿⣿⣿⣿⣼⣿⣿⣿⣿⡌⣧⠹⢷⠸⣷⡘⣿⡇⢸⣿
⣿⣿⣿⡏⢰⡏⣼⣿⡇⣿⣿⣿⣿⣿⣿⣿⣿⣾⣷⠀⠀⣿⣿⣼⣧⡌⣿
⣿⣿⣿⠃⣼⢳⡏⢿⢹⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡇⢹⣿⣿⣿⣇⢸`;

  const THEMES = [
    { name: 'Sky Meadow', art: buildArt1(), gradient: 'linear-gradient(155deg, #60a5fa 0%, #5eead4 55%, #3ecf8e 100%)', accent: '#5eead4', accentRGB: '94,234,212' },
    { name: 'Ember Drift', art: ART2, gradient: 'linear-gradient(150deg, #c084fc 0%, #60a5fa 40%, #f2726b 75%, #c9cdd3 100%)', accent: '#c084fc', accentRGB: '192,132,252' },
    { name: 'Violet Sky', art: ART3, gradient: 'linear-gradient(150deg, #a78bfa 0%, #60a5fa 55%, #c9cdd3 100%)', accent: '#60a5fa', accentRGB: '96,165,250' },
    { name: 'Rose Ash', art: ART4, gradient: 'linear-gradient(150deg, #f8a39d 0%, #f2726b 55%, #c9cdd3 100%)', accent: '#f2726b', accentRGB: '242,114,107' },
    { name: 'Neon Bloom', art: ART5, gradient: 'linear-gradient(150deg, #c084fc 0%, #5eead4 45%, #f2c063 85%)', accent: '#a78bfa', accentRGB: '167,139,250' },
    { name: 'Sunset Pastel', art: ART6, gradient: 'linear-gradient(150deg, #f2924b 0%, #f2726b 40%, #f2c063 75%, #c9cdd3 100%)', accent: '#f2924b', accentRGB: '242,146,75' },
    { name: 'Deep Forest', art: ART7, gradient: 'linear-gradient(160deg, #3ecf8e 0%, #7ee2b8 50%, #5eead4 100%)', accent: '#3ecf8e', accentRGB: '62,207,142' }
  ];

  let themeIndex = 0;

  function applyTheme(theme) {
    asciiEl.textContent = theme.art;
    root.style.setProperty('--art-gradient', theme.gradient);
    root.style.setProperty('--accent', theme.accent);
    root.style.setProperty('--accent-rgb', theme.accentRGB);
    fitAsciiBlock();
  }

  const memData = {
    total: 48, free: 26, used: 45,
    banks: [
      { label: 'Memory 0:', used: 45, size: '16GB' },
      { label: 'Memory 1:', used: 45, size: '08GB' },
      { label: 'Memory 2:', used: 45, size: '16GB' },
      { label: 'Memory 3:', used: 45, size: '08GB' },
    ]
  };

  const disks = [
    { type: 'SSD', drive: 'C:', used: 234.20, total: 237.10, pct: 98, fs: 'NTFS', ext: 'Int' },
    { type: 'HDD', drive: 'D:', used: 287.14, total: 465.76, pct: 61, fs: 'NTFS', ext: 'Int' },
    { type: 'USB', drive: 'G:', used: 108.63, total: 112.64, pct: 96, fs: 'NTFS', ext: 'Ext' },
    { type: 'HDD', drive: 'H:', used: 925.86, total: 931.50, pct: 99, fs: 'NTFS', ext: 'Int' },
    { type: 'SSD', drive: 'I:', used: 79.28, total: 110.79, pct: 71, fs: 'NTFS', ext: 'Int' },
    { type: 'HDD', drive: 'Y:', used: 307.79, total: 465.75, pct: 66, fs: 'NTFS', ext: 'Int' },
  ];

  const perf = [
    { drive: 'C:', read: 1240.70, write: 770.78, sn: 'SN-1000', ext: 'Int' },
    { drive: 'D:', read: 75.41, write: 66.31, sn: 'SN-1001', ext: 'Int' },
    { drive: 'G:', read: 150.36, write: 64.16, sn: 'SN-1002', ext: 'Ext' },
    { drive: 'H:', read: 124.15, write: 106.44, sn: 'SN-1003', ext: 'Int' },
    { drive: 'I:', read: 515.14, write: 436.85, sn: 'SN-1004', ext: 'Int' },
    { drive: 'Y:', read: 110.26, write: 84.49, sn: 'SN-1005', ext: 'Int' },
  ];

  const pctClass = p => p >= 90 ? 'pct-high' : p >= 50 ? 'pct-mid' : 'pct-low';
  const typeClass = t => t === 'SSD' ? 'type-ssd' : t === 'HDD' ? 'type-hdd' : 'type-usb';
  const pctField = p => `(${p}%)`.padStart(5);

  function buildMemRows() {
    const rows = [];
    rows.push({
      plain: `~ (Total: ${memData.total} GB) (Free: ${memData.free} GB) (Used: ${memData.used}%)`,
      html: `<span class="tilde">~</span>(Total: <b>${memData.total} GB</b>) (Free: <b>${memData.free} GB</b>) (Used: <span class="pct">${memData.used}%</span>)`
    });
    memData.banks.forEach(b => {
      rows.push({
        plain: `~ ${b.label.padEnd(10)}(Used: ${String(b.used).padStart(2)}%) ${b.size} DDR4 2133 MHz`,
        html: `<span class="tilde">~</span>${b.label.padEnd(10)}(Used: <span class="pct">${String(b.used).padStart(2)}%</span>) <b>${b.size}</b> DDR4 2133 MHz`
      });
    });
    return rows;
  }

  function buildStorageRows() {
    return disks.map(d => {
      const label = `${d.type} Disk (${d.drive})`.padEnd(14);
      const usedStr = d.used.toFixed(2).padStart(6);
      const totalStr = d.total.toFixed(2).padStart(6);
      const pf = pctField(d.pct);
      const extStr = d.ext.padEnd(3);
      return {
        plain: `${label}[ (Used)   ${usedStr} GiB / ${totalStr} GiB  ${pf} - ${d.fs}  ${extStr} ]`,
        html: `<span class="${typeClass(d.type)}">${label}</span><span class="bracket">[</span> (Used)   <span class="size">${usedStr} GiB / ${totalStr} GiB</span>  <span class="pct ${pctClass(d.pct)}">${pf}</span> - <span class="fs">${d.fs}</span>  <span class="${d.ext === 'Int' ? 'int' : 'ext'}">${extStr}</span> <span class="bracket">]</span>`
      };
    });
  }

  function buildPerfRows() {
    return perf.map(p => {
      const label = `Disk (${p.drive})`.padEnd(10);
      const readStr = p.read.toFixed(2).padStart(7);
      const writeStr = p.write.toFixed(2).padStart(7);
      return {
        plain: `${label}[ Read: ${readStr} MB/s | Write: ${writeStr} MB/s | ${p.sn} ${p.ext} ]`,
        html: `<span class="type-generic">${label}</span><span class="bracket">[</span> <span class="read">Read: ${readStr} MB/s</span> <span class="bracket">|</span> <span class="write">Write: ${writeStr} MB/s</span> <span class="bracket">|</span> <span class="sn">${p.sn} ${p.ext}</span> <span class="bracket">]</span>`
      };
    });
  }

  function buildLeftHeader(label, targetWidth) {
    const prefix = '~>> ';
    const head = `${prefix}${label} `;
    const dashes = '-'.repeat(Math.max(3, targetWidth - head.length - 1));
    return {
      plain: `${head}${dashes}*`,
      html: `<span class="prefix">${prefix}</span><span class="hl">${label}</span> ${dashes}*`
    };
  }

  function buildCenteredHeader(label, targetWidth) {
    const inner = ` ${label} `;
    const totalDash = Math.max(4, targetWidth - inner.length);
    const left = Math.floor(totalDash / 2);
    const right = totalDash - left;
    return {
      plain: `${'-'.repeat(left)}${inner}${'-'.repeat(right)}`,
      html: `${'-'.repeat(left)}<span class="hl">${inner}</span>${'-'.repeat(right)}`
    };
  }

  const memContentRows = buildMemRows();
  const memHeader = buildLeftHeader('Memory Info', Math.max(...memContentRows.map(r => r.plain.length)));
  memHeader.isHead = true;
  const memRowsFinal = [memHeader, ...memContentRows];

  const storageContentRows = buildStorageRows();
  const storageHeader = buildCenteredHeader('STORAGE SUMMARY', Math.max(...storageContentRows.map(r => r.plain.length)));
  storageHeader.isHead = true;
  const storageRowsFinal = [storageHeader, ...storageContentRows];

  const perfContentRows = buildPerfRows();
  const perfHeader = buildCenteredHeader('DISK PERFORMANCE & DETAILS', Math.max(...perfContentRows.map(r => r.plain.length)));
  perfHeader.isHead = true;
  const perfRowsFinal = [perfHeader, ...perfContentRows];

  const BASE_MONO_SIZE = 12;

  function fitMonoBlock(id) {
    const el = document.getElementById(id);
    if (!el || !el.firstElementChild) return;
    el.style.fontSize = BASE_MONO_SIZE + 'px';
    const available = el.clientWidth;
    const needed = el.scrollWidth;
    if (needed > available && available > 0) {
      el.style.fontSize = Math.max(7, Math.floor((BASE_MONO_SIZE * (available / needed)) * 100) / 100) + 'px';
    }
  }

  function fitAllMonoBlocks() { ['memRows', 'storageBody', 'perfBody'].forEach(fitMonoBlock); }

  function fitAsciiBlock() {
    if (!asciiEl.textContent) return;
    asciiEl.style.fontSize = '12px';
    const stacked = window.innerWidth <= 760;
    const bodyWidth = termBody.clientWidth || 1;
    const availableWidth = stacked ? bodyWidth - 4 : Math.min(bodyWidth * 0.44, 440);
    const neededWidth = asciiEl.scrollWidth;
    if (neededWidth > availableWidth && availableWidth > 0) {
      asciiEl.style.fontSize = Math.max(8, Math.floor((12 * (availableWidth / neededWidth)) * 100) / 100) + 'px';
    }
  }

  let isFullState = false;
  function lockHeight() {
    termBody.style.minHeight = '0px';
    void termBody.offsetHeight;
    termBody.style.minHeight = termBody.scrollHeight + 'px';
  }

  window.addEventListener('resize', () => {
    if (artInfo.style.display !== 'none') { fitAllMonoBlocks(); fitAsciiBlock(); }
    if (isFullState) lockHeight();
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (artInfo.style.display === 'none') {
        measureFullHeight();
      } else {
        fitAllMonoBlocks();
        fitAsciiBlock();
        if (isFullState) lockHeight();
      }
    });
  }

  async function typeText(el, text, min = 40, max = 85) {
    el.textContent = '';
    for (const ch of text) {
      el.textContent += ch;
      await sleep(min + Math.random() * (max - min));
    }
  }

  async function revealBlock(containerId, rowsData, step = 45) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = rowsData.map(row => `<div class="${row.isHead ? 'mono-row head-row' : 'mono-row'}">${row.html}</div>`).join('');
    fitMonoBlock(containerId);
    for (const r of el.children) {
      r.classList.add('show');
      await sleep(step);
    }
  }

  function resetForTyping() {
    isFullState = false;
    typedCmd.textContent = '';
    cmdCaret.style.display = '';
    artInfo.style.display = 'none';
    asciiEl.classList.remove('show');
    infoRowsEl.querySelectorAll('.info-row').forEach(r => r.classList.remove('show'));
    ['memRows', 'storageBody', 'perfBody'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = '';
    });
    if (idlePrompt) idlePrompt.style.display = 'none';
    if (typedClear) typedClear.textContent = '';
  }

  async function runCycle() {
    resetForTyping();
    applyTheme(THEMES[themeIndex]);
    themeIndex = (themeIndex + 1) % THEMES.length;

    await typeText(typedCmd, 'binaryfetch');
    cmdCaret.style.display = 'none';
    await sleep(250);

    artInfo.style.display = 'flex';
    fitAsciiBlock();
    asciiEl.classList.add('show');
    for (const row of infoRowsEl.querySelectorAll('.info-row')) {
      row.classList.add('show');
      await sleep(50);
    }
    await sleep(150);

    await revealBlock('memRows', memRowsFinal);
    await sleep(100);
    await revealBlock('storageBody', storageRowsFinal);
    await sleep(100);
    await revealBlock('perfBody', perfRowsFinal);

    await sleep(300);
    if (idlePrompt) idlePrompt.style.display = 'flex';
    isFullState = true;
    lockHeight();

    await sleep(HOLD_MS);
    if (typedClear) {
      await typeText(typedClear, 'clear');
      await sleep(450);
    }
    runCycle();
  }

  function renderStatic() {
    applyTheme(THEMES[0]);
    themeIndex = 1;
    typedCmd.textContent = 'binaryfetch';
    cmdCaret.style.display = 'none';
    artInfo.style.display = 'flex';
    fitAsciiBlock();
    asciiEl.classList.add('show');
    infoRowsEl.querySelectorAll('.info-row').forEach(r => r.classList.add('show'));

    const fill = (id, rows) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.innerHTML = rows.map(row => `<div class="${row.isHead ? 'mono-row head-row show' : 'mono-row show'}">${row.html}</div>`).join('');
      fitMonoBlock(id);
    };
    fill('memRows', memRowsFinal);
    fill('storageBody', storageRowsFinal);
    fill('perfBody', perfRowsFinal);

    if (idlePrompt) idlePrompt.style.display = 'flex';
    isFullState = true;
    lockHeight();
  }

  function measureFullHeight() {
    applyTheme(THEMES[0]);
    typedCmd.textContent = 'binaryfetch';
    artInfo.style.display = 'flex';
    fitAsciiBlock();

    const fill = (id, rows) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.innerHTML = rows.map(row => `<div class="${row.isHead ? 'mono-row head-row' : 'mono-row'}">${row.html}</div>`).join('');
      fitMonoBlock(id);
    };
    fill('memRows', memRowsFinal);
    fill('storageBody', storageRowsFinal);
    fill('perfBody', perfRowsFinal);
    if (idlePrompt) idlePrompt.style.display = 'flex';

    termBody.style.minHeight = '0px';
    void termBody.offsetHeight;
    termBody.style.minHeight = termBody.scrollHeight + 'px';
    resetForTyping();
  }

  const splash = document.getElementById('splash');
  const splashCmd = document.getElementById('splashCmd');
  const splashTyped = document.getElementById('splashTyped');
  const splashLogo = document.getElementById('splashLogo');
  const splashTag = document.getElementById('splashTag');
  const page = document.getElementById('page');

  async function runIntro() {
    document.body.classList.add('locked');
    await sleep(300);
    await typeText(splashTyped, 'binaryfetch', 45, 70);
    await sleep(280);
    if (splashCmd) splashCmd.classList.add('hide');
    await sleep(150);
    if (splashLogo) splashLogo.classList.add('show');
    await sleep(350);
    if (splashTag) splashTag.classList.add('show');
    await sleep(900);
    if (splash) splash.classList.add('leaving');
    await sleep(90);
    if (page) page.classList.add('revealed');
    await sleep(950);
    if (splash) splash.style.display = 'none';
    document.body.classList.remove('locked');
    await sleep(250);
    runCycle();
  }

  window.addEventListener('load', () => {
    measureFullHeight();
    if (prefersReduced) {
      renderStatic();
      if (splash) splash.style.display = 'none';
      if (page) page.classList.add('revealed');
      document.body.classList.remove('locked');
    } else {
      runIntro();
    }
  });
})();


/* ──────────────────────────────────────────────────────────
   6. INTERACTIVE CUSTOMIZATION STUDIO & 5-STEP WALKTHROUGH
────────────────────────────────────────────────────────── */
(function () {
  const editorEl = document.getElementById('configEditor');
  const lineNumsEl = document.getElementById('editorLineNumbers');
  const parseStatusEl = document.getElementById('parseStatus');
  const activeFileNameEl = document.getElementById('activeFileName');
  const deletedOverlay = document.getElementById('deletedOverlay');
  const studioInfoCol = document.getElementById('studioInfoCol');
  const studioArtCol = document.getElementById('studioArtCol');
  const studioArtStage = document.getElementById('studioArtStage');
  const studioAsciiOut = document.getElementById('studioAsciiOut');
  const studioSixelWrap = document.getElementById('studioSixelWrap');
  const studioSixelCanvas = document.getElementById('studioSixelCanvas');
  const studioImgSource = document.getElementById('studioImgSource');
  const studioVideoSource = document.getElementById('studioVideoSource');
  const sixelCaption = document.getElementById('sixelCaption');
  const studioArtBadge = document.getElementById('studioArtBadge');
  const studioSizeBadge = document.getElementById('studioSizeBadge');
  const studioTermLog = document.getElementById('studioTermLog');
  const studioCliForm = document.getElementById('studioCliForm');
  const studioCliInput = document.getElementById('studioCliInput');
  const artSizeSlider = document.getElementById('artSizeSlider');
  const artSizeReadout = document.getElementById('artSizeReadout');
  const activeMediaPathLabel = document.getElementById('activeMediaPathLabel');
  const customMediaUpload = document.getElementById('customMediaUpload');

  if (!editorEl || !studioInfoCol || !studioSixelCanvas) return;

  // Read HTML-level defaults from <script id="bf-media-config">
  let siteMediaConfig = {
    asciiPath: 'BF_ascii_art.txt',
    imagePath: 'BF_image.png',
    videoPath: 'BF_video.mp4',
    gifPath: 'BF_gif.gif',
    asciiSizePercentage: 100,
    imageSizePercentage: 47,
    videoSizePercentage: 100,
    gifSizePercentage: 100
  };
  try {
    const rawCfg = document.getElementById('bf-media-config');
    if (rawCfg && rawCfg.textContent) {
      siteMediaConfig = { ...siteMediaConfig, ...JSON.parse(rawCfg.textContent) };
    }
  } catch { /* keep defaults */ }

  const DEFAULT_ASCII_ART =
`$1⠀⠀⠀⠀⠀⠀ ⠀⠀⠀⠀⠀⠀⣀⣀⣀⣀⣀⣀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
$1⠀⠀⠀⠀⠀⠀ ⢀⣤⣴⣾⢿⣻⢯⣿⡽⣯⣟⣿⣳⣦⣄⡀⠀⠀⠀⠀⠀⠀
$1⠀⠀⠀⠀⣠⣾⣟⣯⣟⣾⣟⣯⣿⣳⡿⣯⣟⡾⠹⠷⣻⣟⣧⣄⠀⠀⠀⠀
$1⠀⠀⢀⣾⣟⣾⣽⢾⣯⡷⣯⠟⠞⠙⠛⠳⢯⠀⠀⠀⢸⣯⣟⣾⣶⡀⠀⠀
$1⠀⢀⣾⣟⣾⣽⡾⣟⠗⠉⢷⡀⠀⣀⡀⠀⠈⠳⠤⠴⣿⣻⢾⣻⣞⣷⡄⠀
$1⠀⣾⢿⣽⣾⣳⡿⠃⠀⠀⣨⣟⡿⣽⣻⢿⣶⣄⠀⠀⠘⣟⡿⣽⣻⣞⣷⠀
$8⢸⣿⣻⡞⠗⠻⣇⠀⠀⣼⣟⣾⣟⣯⢿⣻⡾⣽⣧⠀⠀⠸⣟⣯⣷⢿⡽⡇
$8⢸⣷⣻⠀⠀⠀⢸⠆⢘⣿⢾⣳⣯⢿⣻⣽⣟⡷⣿⠶⠶⠶⢯⣷⣟⣯⡿⡇
$8⢸⣷⣻⢷⣦⣴⡏⠀⠀⢻⣯⢿⣽⣻⣟⣾⣽⣻⡝⠀⠀⢰⣿⣳⣯⢿⣽⡇
$8⠀⣻⣽⣟⣾⣳⡿⡄⠀⠀⢙⣯⡷⣿⣽⢾⠳⠋⠀⠀⢠⡿⣞⣷⣟⡿⡞⠀
$7⠀⠈⣷⢿⣽⣳⡿⣟⣦⣀⡾⠁⠀⠁⠈⠀⢠⡴⠒⠲⣿⣻⢯⣷⣻⠿⠁⠀
$7⠀⠀⠈⠿⣞⣯⣿⣻⣽⣻⢷⣶⣦⣤⣤⣴⢯⠀⠀⠀⣸⣟⣯⡿⡽⠁⠀⠀
$7⠀⠀⠀ ⠀⠙⢻⣾⣽⣳⣿⣻⣞⣷⣻⡾⣽⣟⣷⣴⢶⣟⡗⠋⠀⠀⠀⠀
$7⠀⠀⠀⠀⠀ ⠀⠈⠑⠻⡾⣽⣻⣾⣽⣻⣽⣾⣻⠾⠏⠃⠁⠀⠀⠀⠀⠀⠀
$7⠀⠀⠀⠀⠀⠀⠀⠀⠀  ⠀⠀⠉⠁⠉⠉⠁⠉⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀`;

  const ANSI_TOKEN_COLORS = {
    1: '#f2726b', 2: '#3ecf8e', 3: '#f2c063', 4: '#60a5fa',
    5: '#c084fc', 6: '#5eead4', 7: '#e5e7eb',
    8: '#f8a39d', 9: '#7ee2b8', 10: '#f6d68e', 11: '#93c5fd',
    12: '#d8b4fe', 13: '#99f6e4', 14: '#f9fafb', 15: '#c9cdd3'
  };

  function buildDefaultJsonc() {
    return `{
  // BinaryFetch v1.8 — BinaryFetch_Config.jsonc
  // Edit any setting below; changes apply live in the terminal.

  "art": {
    // Only one type renders at a time: Video > Gif > Image > Ascii_Art
    "Ascii_Art": {
      "enabled": true,
      "image_size_percentage": ${siteMediaConfig.asciiSizePercentage},
      "padding_up": 0,
      "padding_left": 0,
      "padding_right": 0
    },

    // Windows paths need DOUBLE backslashes ("\\\\") or forward slashes ("/").
    "Image": {
      "enabled": false,
      "image_path": "${siteMediaConfig.imagePath}",
      "image_size_percentage": ${siteMediaConfig.imageSizePercentage}, // 100 = original size
      "padding_up": 1,
      "padding_left": 0,
      "padding_right": 1
    },

    "Video": {
      "enabled": false,
      "video_path": "${siteMediaConfig.videoPath}",
      "flip_vertical": false,        // turn on if video appears upside down
      "fps": 60,                     // 1-60
      "image_size_percentage": ${siteMediaConfig.videoSizePercentage},  // 100 = original size
      "padding_up": 1,
      "padding_left": 0,
      "padding_right": 1,
      "loop": true,
      "cell_width_px": 0,            // 0 = auto-detect
      "cell_height_px": 0
    },

    "Gif": {
      // Gif uses live rendering, press Ctrl + C to exit
      "enabled": false,
      "gif_path": "${siteMediaConfig.gifPath}",
      "image_size_percentage": ${siteMediaConfig.gifSizePercentage},  // 100 = original size
      "padding_up": 1,
      "padding_left": 0,
      "padding_right": 1,
      "loop": true,
      "viewer_mode": true,
      "speed_multiplier": 1.0,
      "max_frames": 0
    }
  },

  "emoji": {
    "enabled": false,
    "style": "color"               // "auto" | "color" | "text"
  },

  // Bitsmooth Lite truecolor palette (#RRGGBB, "R, G, B", ANSI, or "RESET")
  "colors": {
    "red":            "#F2726B",
    "green":          "#3ECF8E",
    "yellow":         "#F2C063",
    "blue":           "#60A5FA",
    "magenta":        "#C084FC",
    "cyan":           "#5EEAD4",
    "white":          "#E5E7EB",

    "bright_red":     "#F8A39D",
    "bright_green":   "#7EE2B8",
    "bright_yellow":  "#F6D68E",
    "bright_blue":    "#93C5FD",
    "bright_magenta": "#D8B4FE",
    "bright_cyan":    "#99F6E4",
    "bright_white":   "#F9FAFB",

    "reset":          "RESET",

    "purple":         "#A78BFA",
    "amber":          "#F2C063",
    "orange":         "#F2924B",
    "muted":          "#7D8491",
    "muted_2":        "107, 119, 122",
    "fg_dim":         "#C9CDD3"
  },

  // Reorder entries or comment out with // to disable a whole module
  "section_order": [
    "header_settings",
    "compact_date_and_time",
    "compact_operating_system",
    "compact_processor",
    "compact_graphics_card",
    "compact_display_monitor",
    "compact_system_memory",
    "compact_audio_devices",
    "compact_resource_usage",
    "compact_user_account",
    "compact_network_connection",
    "compact_disk_storage",
    "detailed_system_memory",
    "detailed_disk_storage",
    "detailed_resource_usage"
    //"detailed_operating_system",
    //"detailed_processor",
    //"detailed_graphics_card",
    //"detailed_display_monitor",
    //"detailed_bios_and_motherboard",
    //"detailed_user_account",
    //"detailed_network_connection",
    //"detailed_audio_and_power"
  ],

  // Schema: label { prefix, prefix_color, text, color, suffix, suffix_color }
  //         value { prefix, prefix_color, color, suffix, suffix_color }
  "header_settings": {
    "enabled": true,
    "label": { "prefix": "~>> ", "prefix_color": "cyan", "text": "BinaryFetch", "color": "cyan", "suffix": "", "suffix_color": "reset" }
  },

  "compact_date_and_time": {
    "enabled": true,
    "emoji": "📅",
    "label": { "prefix": "", "prefix_color": "blue", "text": "Time:", "color": "blue", "suffix": "", "suffix_color": "reset" },
    "value": { "prefix": "", "prefix_color": "muted", "color": "muted", "suffix": "", "suffix_color": "reset" }
  },

  "compact_operating_system": {
    "enabled": true,
    "emoji": "🚀",
    "label": { "prefix": "", "prefix_color": "red", "text": "OS:", "color": "red", "suffix": "", "suffix_color": "reset" },
    "value": { "prefix": "", "prefix_color": "muted", "color": "muted", "suffix": "", "suffix_color": "reset" }
  },

  "compact_processor": {
    "enabled": true,
    "emoji": "🧠",
    "label": { "prefix": "", "prefix_color": "orange", "text": "CPU:", "color": "orange", "suffix": "", "suffix_color": "reset" },
    "value": { "prefix": "", "prefix_color": "muted", "color": "muted", "suffix": "", "suffix_color": "reset" }
  },

  "compact_graphics_card": {
    "enabled": true,
    "emoji": "🔥",
    "label": { "prefix": "", "prefix_color": "orange", "text": "GPU:", "color": "orange", "suffix": "", "suffix_color": "reset" },
    "value": { "prefix": "", "prefix_color": "muted", "color": "muted", "suffix": "", "suffix_color": "reset" }
  },

  "compact_display_monitor": {
    "enabled": true,
    "emoji": "📺",
    "label": { "prefix": "", "prefix_color": "blue", "text": "Display:", "color": "blue", "suffix": "", "suffix_color": "reset" },
    "value": { "prefix": "", "prefix_color": "muted", "color": "muted", "suffix": "", "suffix_color": "reset" }
  },

  "compact_system_memory": {
    "enabled": true,
    "emoji": "📟",
    "label": { "prefix": "", "prefix_color": "green", "text": "Memory:", "color": "green", "suffix": "", "suffix_color": "reset" },
    "value": { "prefix": "", "prefix_color": "muted", "color": "muted", "suffix": "", "suffix_color": "reset" }
  },

  "compact_audio_devices": {
    "enabled": true,
    "emoji": "🎧",
    "label": { "prefix": "", "prefix_color": "purple", "text": "Audio:", "color": "purple", "suffix": "", "suffix_color": "reset" },
    "value": { "prefix": "", "prefix_color": "muted", "color": "muted", "suffix": "", "suffix_color": "reset" }
  },

  "compact_resource_usage": {
    "enabled": true,
    "emoji": "🔋",
    "label": { "prefix": "", "prefix_color": "orange", "text": "Performance:", "color": "orange", "suffix": "", "suffix_color": "reset" },
    "value": { "prefix": "", "prefix_color": "muted", "color": "muted", "suffix": "", "suffix_color": "reset" }
  },

  "compact_user_account": {
    "enabled": true,
    "emoji": "☕",
    "label": { "prefix": "", "prefix_color": "blue", "text": "User:", "color": "blue", "suffix": "", "suffix_color": "reset" },
    "value": { "prefix": "", "prefix_color": "muted", "color": "muted", "suffix": "", "suffix_color": "reset" }
  },

  "compact_network_connection": {
    "enabled": true,
    "emoji": "🌐",
    "label": { "prefix": "", "prefix_color": "cyan", "text": "Network:", "color": "cyan", "suffix": "", "suffix_color": "reset" },
    "value": { "prefix": "", "prefix_color": "muted", "color": "muted", "suffix": "", "suffix_color": "reset" }
  },

  "compact_disk_storage": {
    "enabled": true,
    "emoji": "📂",
    "label": { "prefix": "", "prefix_color": "orange", "text": "Disk Usage:", "color": "orange", "suffix": "", "suffix_color": "reset" },
    "value": { "prefix": "", "prefix_color": "muted", "color": "muted", "suffix": "", "suffix_color": "reset" }
  },

  "detailed_system_memory": {
    "enabled": true,
    "sections": { "summary": true, "memory_banks": true },
    "labels":   { "header": "Memory Info", "bank_prefix": "Memory" },
    "prefixes": { "header": "~>> ", "item": "~ " },
    "colors":   { "header": "cyan", "value": "fg_dim", "percent": "orange", "muted": "muted" }
  },

  "detailed_disk_storage": {
    "enabled": true,
    "sections": { "ssd": true, "hdd": true, "usb": true },
    "labels":   { "header": "STORAGE SUMMARY", "used": "(Used)", "fs_label": "NTFS" },
    "colors":   { "header": "red", "ssd": "cyan", "hdd": "blue", "usb": "purple", "percent_high": "red", "percent_mid": "orange", "percent_low": "green", "fs": "orange" }
  },

  "detailed_resource_usage": {
    "enabled": true,
    "sections": { "read_speed": true, "write_speed": true, "serial_number": true },
    "labels":   { "header": "DISK PERFORMANCE & DETAILS", "disk_prefix": "Disk" },
    "colors":   { "header": "red", "disk": "white", "read": "green", "write": "orange", "serial": "muted_2" }
  }
}`;
  }

  let jsoncText = buildDefaultJsonc();
  let artText = DEFAULT_ASCII_ART;
  let activeEditorFile = 'jsonc';
  let isConfigDeleted = false;
  let lastValidConfig = null;
  let uploadedMedia = { imageUrl: null, gifUrl: null, videoUrl: null, name: null };
  let localAssetCache = { asciiText: null, checked: {} };
  let animFrameId = null;
  let videoFadeStart = 0;

  // Try loading BF_ascii_art.txt if non-empty
  fetch(siteMediaConfig.asciiPath).then(r => r.ok ? r.text() : '').then(txt => {
    if (txt && txt.trim().length > 0) {
      localAssetCache.asciiText = txt;
      artText = txt;
      if (activeEditorFile === 'art') syncEditorDisplay();
      renderStudioOutput();
    }
  }).catch(() => { /* ignore when opened via file:// */ });

  const COMPACT_SAMPLES = {
    compact_date_and_time: {
      emoji: '📅',
      svg: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
      rows: [{ val: '(16:59:05) (Date: 11 : August : 2026) (Week: 32 - Tuesday)' }]
    },
    compact_operating_system: {
      emoji: '🚀',
      svg: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
      rows: [{ val: 'Windows 11 10.0 (Build 26200) (64-bit) (uptime: 3h 35m)' }]
    },
    compact_processor: {
      emoji: '🧠',
      svg: '<rect x="6" y="6" width="12" height="12" rx="1.5"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
      rows: [{ val: 'AMD Ryzen 5 5600G with Radeon Graphics (6C/12T) @ 3.89 GHz' }]
    },
    compact_graphics_card: {
      emoji: '🔥',
      svg: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10v4M10 10v4M14 10v4M18 10v4"/>',
      rows: [{ val: 'NVIDIA GeForce RTX 4070 SUPER (28%) (11.9941 GB) (@660 MHz)' }]
    },
    compact_display_monitor: {
      emoji: '📺',
      svg: '<rect x="3" y="4" width="18" height="13" rx="1.5"/><path d="M8 21h8M12 17v4"/>',
      rows: [
        { keyOverride: 'Display 1:', val: 'DELL S2240L (3840 x 2160) (Scale: 175%) (@60Hz)' },
        { keyOverride: 'Display 2:', val: 'HP M22f FHD (3840 x 2160) (Scale: 175%) (@60Hz)' }
      ]
    },
    compact_system_memory: {
      emoji: '📟',
      svg: '<rect x="4" y="3" width="16" height="12" rx="2"/><path d="M2 20h20"/>',
      rows: [{ val: '(total: 47.2937 GB) (free: 26.4722 GB) (44%)' }]
    },
    compact_audio_devices: {
      emoji: '🎧',
      svg: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3ZM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3Z"/>',
      rows: [
        { keyOverride: 'Audio Input:', val: 'Microphone (Maono PD 100U) [Active]' },
        { keyOverride: 'Audio Output:', val: 'Headphones (MSL-906) [Active]' }
      ]
    },
    compact_resource_usage: {
      emoji: '🔋',
      svg: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
      rows: [{ val: '(CPU: 23%) (GPU: 34%) (RAM: 44%) (Disk: 98%)' }]
    },
    compact_user_account: {
      emoji: '☕',
      svg: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
      rows: [{ val: '@coffee~ (Domain: InterCentury) (Type: Admin)' }]
    },
    compact_network_connection: {
      emoji: '🌐',
      svg: '<path d="M5 12.5a7 7 0 0 1 14 0M8.5 15.5a3.5 3.5 0 0 1 7 0M12 18.5v.01"/>',
      rows: [{ val: '(Name: InterCentury) (Type: Ethernet) (ip: 192.168.137.1)' }]
    },
    compact_disk_storage: {
      emoji: '📂',
      svg: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
      rows: [{ val: '(C: 98%) (D: 61%) (G: 96%) (H: 99%) (I: 71%) (Y: 66%)' }]
    }
  };

  const STUDIO_MEM_BANKS = [
    { idx: 0, used: 45, size: '16GB' },
    { idx: 1, used: 45, size: '08GB' },
    { idx: 2, used: 45, size: '16GB' },
    { idx: 3, used: 45, size: '08GB' }
  ];
  const STUDIO_DISKS = [
    { type: 'SSD', drive: 'C:', used: '234.20', total: '237.10', pct: 98, fs: 'NTFS', ext: 'Int' },
    { type: 'HDD', drive: 'D:', used: '287.14', total: '465.76', pct: 61, fs: 'NTFS', ext: 'Int' },
    { type: 'USB', drive: 'G:', used: '108.63', total: '112.64', pct: 96, fs: 'NTFS', ext: 'Ext' },
    { type: 'HDD', drive: 'H:', used: '925.86', total: '931.50', pct: 99, fs: 'NTFS', ext: 'Int' },
    { type: 'SSD', drive: 'I:', used: ' 79.28', total: '110.79', pct: 71, fs: 'NTFS', ext: 'Int' },
    { type: 'HDD', drive: 'Y:', used: '307.79', total: '465.75', pct: 66, fs: 'NTFS', ext: 'Int' }
  ];
  const STUDIO_PERF = [
    { drive: 'C:', read: '1240.70', write: ' 770.78', sn: 'SN-1000', ext: 'Int' },
    { drive: 'D:', read: '  75.41', write: '  66.31', sn: 'SN-1001', ext: 'Int' },
    { drive: 'G:', read: ' 150.36', write: '  64.16', sn: 'SN-1002', ext: 'Ext' },
    { drive: 'H:', read: ' 124.15', write: ' 106.44', sn: 'SN-1003', ext: 'Int' },
    { drive: 'I:', read: ' 515.14', write: ' 436.85', sn: 'SN-1004', ext: 'Int' },
    { drive: 'Y:', read: ' 110.26', write: '  84.49', sn: 'SN-1005', ext: 'Int' }
  ];

  function stripJsonComments(str) {
    let out = '';
    let inString = false;
    let escaped = false;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      const next = str[i + 1];
      if (inString) {
        out += ch;
        if (escaped) { escaped = false; }
        else if (ch === '\\') { escaped = true; }
        else if (ch === '"') { inString = false; }
        continue;
      }
      if (ch === '"') {
        inString = true;
        out += ch;
      } else if (ch === '/' && next === '/') {
        while (i < str.length && str[i] !== '\n') i++;
        out += '\n';
      } else if (ch === '/' && next === '*') {
        i += 2;
        while (i < str.length && !(str[i] === '*' && str[i + 1] === '/')) i++;
        i++;
      } else {
        out += ch;
      }
    }
    return out.replace(/,\s*([}\]])/g, '$1');
  }

  function parseJsonc(str) {
    try {
      const cleaned = stripJsonComments(str);
      return { ok: true, data: JSON.parse(cleaned) };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  function parseColorValue(val) {
    if (!val || typeof val !== 'string') return null;
    const trimmed = val.trim();
    if (trimmed === 'RESET') return '#e5e7eb';
    if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
    const rgbMatch = trimmed.match(/^(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})$/);
    if (rgbMatch) {
      return `rgb(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]})`;
    }
    const ansiMatch = trimmed.match(/38;2;(\d{1,3});(\d{1,3});(\d{1,3})/);
    if (ansiMatch) {
      return `rgb(${ansiMatch[1]}, ${ansiMatch[2]}, ${ansiMatch[3]})`;
    }
    return null;
  }

  function resolveColor(palette, name, fallback = '#e5e7eb') {
    if (!palette || typeof palette !== 'object') return fallback;
    const direct = parseColorValue(palette[name]);
    if (direct) return direct;
    const directName = parseColorValue(name);
    if (directName) return directName;
    const whiteFallback = parseColorValue(palette.white);
    return whiteFallback || fallback;
  }

  function appendLog(text, cls = '') {
    if (!studioTermLog) return;
    const div = document.createElement('div');
    if (cls) div.className = cls;
    div.textContent = text;
    studioTermLog.appendChild(div);
    while (studioTermLog.children.length > 5) {
      studioTermLog.removeChild(studioTermLog.firstChild);
    }
  }

  function updateLineNumbers() {
    if (!lineNumsEl) return;
    const lines = editorEl.value.split('\n').length;
    let buf = '';
    for (let i = 1; i <= lines; i++) buf += i + '\n';
    lineNumsEl.textContent = buf;
  }

  function syncEditorDisplay() {
    editorEl.value = activeEditorFile === 'jsonc' ? jsoncText : artText;
    if (activeFileNameEl) {
      activeFileNameEl.textContent = activeEditorFile === 'jsonc' ? 'BinaryFetch_Config.jsonc' : 'BinaryArt.txt';
    }
    updateLineNumbers();
  }

  // Render ASCII with $1-$15 tokens safely via DOM nodes
  function renderColoredAscii(rawArt, pct) {
    studioAsciiOut.textContent = '';
    const scale = Math.max(0.25, Math.min(1.5, (pct || 100) / 100));
    const baseSize = 9.0 * scale;
    studioAsciiOut.style.fontSize = baseSize.toFixed(2) + 'px';

    const lines = rawArt.split('\n');
    lines.forEach((line, idx) => {
      const lineSpan = document.createElement('span');
      const parts = line.split(/(\$\d{1,2})/g);
      let currentColor = '#c9cdd3';

      parts.forEach(part => {
        const m = part.match(/^\$(\d{1,2})$/);
        if (m) {
          const code = parseInt(m[1], 10);
          if (ANSI_TOKEN_COLORS[code]) currentColor = ANSI_TOKEN_COLORS[code];
          return;
        }
        if (part) {
          const seg = document.createElement('span');
          seg.style.color = currentColor;
          seg.textContent = part;
          lineSpan.appendChild(seg);
        }
      });

      studioAsciiOut.appendChild(lineSpan);
      if (idx < lines.length - 1) studioAsciiOut.appendChild(document.createTextNode('\n'));
    });

    // Fit within available studio terminal width so it never crowds or clips
    const termWidth = studioArtCol.parentElement?.clientWidth || 460;
    const maxArtWidth = window.innerWidth <= 600 ? termWidth - 8 : termWidth * 0.4;
    const neededWidth = studioAsciiOut.scrollWidth;
    if (neededWidth > maxArtWidth && maxArtWidth > 0) {
      const fitted = Math.max(5.5, baseSize * (maxArtWidth / neededWidth));
      studioAsciiOut.style.fontSize = fitted.toFixed(2) + 'px';
    }
  }

  // Bayer 4x4 ordered dithering helper for Sixel visual simulation
  const BAYER_4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

  function drawOrderedDitheredFrame(ctx, w, h, drawSourceFn) {
    drawSourceFn(ctx, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (data[i + 3] < 20) continue;
        const threshold = (BAYER_4[y & 3][x & 3] / 16 - 0.5) * 18;
        data[i] = Math.max(0, Math.min(255, Math.round((data[i] + threshold) / 16) * 16));
        data[i + 1] = Math.max(0, Math.min(255, Math.round((data[i + 1] + threshold) / 16) * 16));
        data[i + 2] = Math.max(0, Math.min(255, Math.round((data[i + 2] + threshold) / 16) * 16));
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  function drawProceduralLandscape(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0f172a');
    g.addColorStop(0.55, '#3b2f63');
    g.addColorStop(0.8, '#f2924b');
    g.addColorStop(1, '#1e293b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Sun glow
    const sun = ctx.createRadialGradient(w * 0.52, h * 0.55, 6, w * 0.52, h * 0.55, w * 0.35);
    sun.addColorStop(0, '#f6d68e');
    sun.addColorStop(0.35, '#f2726b');
    sun.addColorStop(1, 'rgba(242,114,107,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);

    // Mountain silhouettes
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.72);
    ctx.lineTo(w * 0.28, h * 0.52);
    ctx.lineTo(w * 0.55, h * 0.7);
    ctx.lineTo(w * 0.78, h * 0.48);
    ctx.lineTo(w, h * 0.66);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Terminal cyan reflection accent
    ctx.fillStyle = 'rgba(94, 234, 212, 0.35)';
    ctx.fillRect(w * 0.36, h * 0.84, w * 0.32, 4);
  }

  function stopSixelLoop() {
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    if (!studioVideoSource.paused) studioVideoSource.pause();
  }

  function getCanvasDims(pct) {
    const scale = Math.max(0.25, Math.min(1.5, (pct || 100) / 100));
    const w = Math.max(56, Math.min(204, Math.round(136 * scale)));
    const h = Math.max(56, Math.min(204, Math.round(136 * scale)));
    return { w, h };
  }

  function startImageSixel(imageCfg) {
    stopSixelLoop();
    const pct = Number(imageCfg.image_size_percentage ?? siteMediaConfig.imageSizePercentage) || 47;
    const { w, h } = getCanvasDims(pct);
    studioSixelCanvas.width = w;
    studioSixelCanvas.height = h;
    const ctx = studioSixelCanvas.getContext('2d', { willReadFrequently: true });
    const srcPath = uploadedMedia.imageUrl || imageCfg.image_path || siteMediaConfig.imagePath;

    const renderFallback = (note) => {
      drawOrderedDitheredFrame(ctx, w, h, drawProceduralLandscape);
      sixelCaption.textContent = note;
    };

    if (srcPath && !/^[A-Za-z]:\\/.test(srcPath)) {
      const probe = new Image();
      probe.onload = () => {
        if (probe.naturalWidth > 0) {
          drawOrderedDitheredFrame(ctx, w, h, (c, cw, ch) => {
            c.clearRect(0, 0, cw, ch);
            c.drawImage(probe, 0, 0, cw, ch);
          });
          sixelCaption.textContent = `Sixel Image (${srcPath}) · ${pct}%`;
        } else {
          renderFallback(`Sixel Dither Preview (${srcPath}) · ${pct}%`);
        }
      };
      probe.onerror = () => renderFallback(`Sixel Dither Preview (${srcPath}) · ${pct}%`);
      probe.src = srcPath;
    } else {
      renderFallback(`Sixel Dither Preview (${srcPath}) · ${pct}%`);
    }
  }

  function startGifSixel(gifCfg) {
    stopSixelLoop();
    const pct = Number(gifCfg.image_size_percentage ?? siteMediaConfig.gifSizePercentage) || 100;
    const speed = Math.max(0.2, Math.min(4, Number(gifCfg.speed_multiplier) || 1));
    const { w, h } = getCanvasDims(pct);
    studioSixelCanvas.width = w;
    studioSixelCanvas.height = h;
    const ctx = studioSixelCanvas.getContext('2d', { willReadFrequently: true });
    const srcPath = uploadedMedia.gifUrl || gifCfg.gif_path || siteMediaConfig.gifPath;

    if (uploadedMedia.gifUrl) {
      studioImgSource.src = uploadedMedia.gifUrl;
      sixelCaption.textContent = `Live GIF (${uploadedMedia.name || 'custom.gif'}) · ${pct}% · Ctrl+C to exit`;
      const drawUploadedGif = () => {
        if (studioImgSource.naturalWidth > 0) {
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(studioImgSource, 0, 0, w, h);
        }
        animFrameId = requestAnimationFrame(drawUploadedGif);
      };
      animFrameId = requestAnimationFrame(drawUploadedGif);
      return;
    }

    sixelCaption.textContent = `Live GIF Playback (${srcPath}) · ${speed}x · ${pct}% · Ctrl+C to exit`;
    let t = 0;
    const loopFrame = () => {
      t += 0.045 * speed;
      drawOrderedDitheredFrame(ctx, w, h, (c, cw, ch) => {
        c.fillStyle = '#0b101b';
        c.fillRect(0, 0, cw, ch);
        const cx = cw / 2 + Math.cos(t) * (cw * 0.16);
        const cy = ch / 2 + Math.sin(t * 1.4) * (ch * 0.14);
        const orb = c.createRadialGradient(cx, cy, 4, cx, cy, cw * 0.44);
        orb.addColorStop(0, '#5eead4');
        orb.addColorStop(0.45, '#a78bfa');
        orb.addColorStop(0.8, '#f2726b');
        orb.addColorStop(1, 'rgba(11,16,27,0)');
        c.fillStyle = orb;
        c.fillRect(0, 0, cw, ch);

        c.strokeStyle = 'rgba(229, 231, 235, 0.45)';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(cw / 2, ch / 2, cw * (0.22 + 0.06 * Math.sin(t * 2)), 0, Math.PI * 2);
        c.stroke();
      });
      animFrameId = requestAnimationFrame(loopFrame);
    };
    animFrameId = requestAnimationFrame(loopFrame);
  }

  function startVideoSixel(videoCfg) {
    stopSixelLoop();
    const pct = Number(videoCfg.image_size_percentage ?? siteMediaConfig.videoSizePercentage) || 100;
    const flipV = Boolean(videoCfg.flip_vertical);
    const fps = Math.max(1, Math.min(60, Number(videoCfg.fps) || 60));
    const { w, h } = getCanvasDims(pct);
    studioSixelCanvas.width = w;
    studioSixelCanvas.height = h;
    const ctx = studioSixelCanvas.getContext('2d', { willReadFrequently: true });
    const srcPath = uploadedMedia.videoUrl || videoCfg.video_path || siteMediaConfig.videoPath;
    videoFadeStart = performance.now();

    const runProceduralVideo = (captionText) => {
      sixelCaption.textContent = captionText;
      let lastTick = 0;
      const frameInterval = 1000 / fps;
      const tick = (now) => {
        if (now - lastTick >= frameInterval) {
          lastTick = now;
          const phase = now * 0.0022;
          const fade = Math.min(1, (now - videoFadeStart) / 900);
          ctx.save();
          if (flipV) { ctx.translate(0, h); ctx.scale(1, -1); }
          drawOrderedDitheredFrame(ctx, w, h, (c, cw, ch) => {
            c.fillStyle = '#090d16';
            c.fillRect(0, 0, cw, ch);
            for (let bar = 0; bar < 7; bar++) {
              const bx = (bar + 0.5) * (cw / 7);
              const bh = (0.22 + 0.5 * Math.abs(Math.sin(phase + bar * 0.7))) * ch;
              const grad = c.createLinearGradient(0, ch - bh, 0, ch);
              grad.addColorStop(0, '#5eead4');
              grad.addColorStop(0.55, '#60a5fa');
              grad.addColorStop(1, '#a78bfa');
              c.fillStyle = grad;
              c.fillRect(bx - 6, ch - bh, 12, bh);
            }
          });
          ctx.restore();
          if (fade < 1) {
            ctx.fillStyle = `rgba(0,0,0,${(1 - fade).toFixed(2)})`;
            ctx.fillRect(0, 0, w, h);
          }
        }
        animFrameId = requestAnimationFrame(tick);
      };
      animFrameId = requestAnimationFrame(tick);
    };

    if (srcPath && !/^[A-Za-z]:\\/.test(srcPath)) {
      studioVideoSource.src = srcPath;
      studioVideoSource.loop = videoCfg.loop !== false;
      studioVideoSource.onloadeddata = () => {
        if (studioVideoSource.videoWidth > 0) {
          studioVideoSource.play().catch(() => { });
          sixelCaption.textContent = `MP4 Video (${uploadedMedia.name || srcPath}) · ${fps}fps · ${pct}%`;
          const renderVid = (now) => {
            const fade = Math.min(1, (now - videoFadeStart) / 900);
            ctx.save();
            if (flipV) { ctx.translate(0, h); ctx.scale(1, -1); }
            ctx.drawImage(studioVideoSource, 0, 0, w, h);
            ctx.restore();
            if (fade < 1) {
              ctx.fillStyle = `rgba(0,0,0,${(1 - fade).toFixed(2)})`;
              ctx.fillRect(0, 0, w, h);
            }
            animFrameId = requestAnimationFrame(renderVid);
          };
          animFrameId = requestAnimationFrame(renderVid);
        } else {
          runProceduralVideo(`Video Fade-In Preview (${srcPath}) · ${fps}fps · ${pct}%`);
        }
      };
      studioVideoSource.onerror = () => runProceduralVideo(`Video Fade-In Preview (${srcPath}) · ${fps}fps · ${pct}%`);
    } else {
      runProceduralVideo(`Video Fade-In Preview (${srcPath}) · ${fps}fps · ${pct}%`);
    }
  }

  function applyArtMode(config) {
    const art = config.art || {};
    const vOn = Boolean(art.Video && art.Video.enabled);
    const gOn = Boolean(art.Gif && art.Gif.enabled);
    const iOn = Boolean(art.Image && art.Image.enabled);
    const aOn = art.Ascii_Art ? Boolean(art.Ascii_Art.enabled) : true;

    let winner = 'none';
    if (vOn) winner = 'Video';
    else if (gOn) winner = 'Gif';
    else if (iOn) winner = 'Image';
    else if (aOn) winner = 'Ascii_Art';

    const activeBtnKey = winner === 'Video' ? 'video' : winner === 'Gif' ? 'gif' : winner === 'Image' ? 'image' : 'ascii';
    document.querySelectorAll('.art-mode-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.artMode === activeBtnKey);
    });

    if (winner === 'none') {
      stopSixelLoop();
      studioArtCol.classList.add('hidden');
      studioArtBadge.textContent = 'ART: Disabled';
      studioSizeBadge.textContent = '0%';
      return;
    }

    studioArtCol.classList.remove('hidden');
    studioArtBadge.textContent = `ART: ${winner}`;

    const sectionCfg = art[winner] || {};
    const pct = Number(sectionCfg.image_size_percentage ?? 100);
    studioSizeBadge.textContent = `${pct}%`;
    if (artSizeSlider) artSizeSlider.value = String(Math.max(25, Math.min(150, pct)));
    if (artSizeReadout) artSizeReadout.textContent = `${pct}%`;

    const padTop = (Number(sectionCfg.padding_up) || 0) * 8;
    const padLeft = (Number(sectionCfg.padding_left) || 0) * 8;
    const padRight = (Number(sectionCfg.padding_right) || 0) * 8;
    studioArtStage.style.padding = `${padTop}px ${padRight}px 0 ${padLeft}px`;

    if (winner === 'Ascii_Art') {
      stopSixelLoop();
      studioAsciiOut.hidden = false;
      studioSixelWrap.hidden = true;
      if (activeMediaPathLabel) activeMediaPathLabel.textContent = siteMediaConfig.asciiPath;
      renderColoredAscii(artText, pct);
    } else {
      studioAsciiOut.hidden = true;
      studioSixelWrap.hidden = false;
      if (winner === 'Image') {
        if (activeMediaPathLabel) activeMediaPathLabel.textContent = sectionCfg.image_path || siteMediaConfig.imagePath;
        startImageSixel(sectionCfg);
      } else if (winner === 'Gif') {
        if (activeMediaPathLabel) activeMediaPathLabel.textContent = sectionCfg.gif_path || siteMediaConfig.gifPath;
        startGifSixel(sectionCfg);
      } else {
        if (activeMediaPathLabel) activeMediaPathLabel.textContent = sectionCfg.video_path || siteMediaConfig.videoPath;
        startVideoSixel(sectionCfg);
      }
    }
  }

  // Surgical JSONC updater — preserves comments, formatting, and section_order comments
  function findBraceRange(text, key) {
    const keyIdx = text.indexOf(`"${key}"`);
    if (keyIdx === -1) return null;
    const openIdx = text.indexOf('{', keyIdx);
    if (openIdx === -1) return null;
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let i = openIdx; i < text.length; i++) {
      const ch = text[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') { inStr = true; continue; }
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) return { start: openIdx, end: i + 1 };
      }
    }
    return null;
  }

  function patchPropInBlock(text, blockKey, propKey, jsonLiteral) {
    const range = findBraceRange(text, blockKey);
    if (!range) return text;
    const block = text.slice(range.start, range.end);
    const re = new RegExp(`("${propKey}"\\s*:\\s*)("(?:\\\\.|[^"])*"|true|false|-?\\d+(?:\\.\\d+)?)`);
    if (!re.test(block)) return text;
    const updated = block.replace(re, `$1${jsonLiteral}`);
    return text.slice(0, range.start) + updated + text.slice(range.end);
  }

  function findArrayRange(text, key) {
    const keyIdx = text.indexOf(`"${key}"`);
    if (keyIdx === -1) return null;
    const openIdx = text.indexOf('[', keyIdx);
    if (openIdx === -1) return null;
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let i = openIdx; i < text.length; i++) {
      const ch = text[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') { inStr = true; continue; }
      if (ch === '[') depth++;
      else if (ch === ']') {
        depth--;
        if (depth === 0) return { start: openIdx, end: i + 1 };
      }
    }
    return null;
  }

  function buildBannerHeader(prefixText, labelText, targetWidth, centered) {
    if (centered) {
      const inner = ` ${labelText} `;
      const total = Math.max(4, targetWidth - inner.length);
      const left = Math.floor(total / 2);
      const right = total - left;
      return { left: '-'.repeat(left), inner, right: '-'.repeat(right) };
    }
    const head = `${prefixText}${labelText} `;
    const dashes = '-'.repeat(Math.max(3, targetWidth - head.length - 1));
    return { prefix: prefixText, label: labelText, dashes: ` ${dashes}*` };
  }

  function renderDetailedMemoryBlock(modCfg, palette) {
    if (modCfg.enabled === false) return null;
    const sections = modCfg.sections || {};
    const labels = modCfg.labels || {};
    const prefixes = modCfg.prefixes || {};
    const mc = modCfg.colors || {};

    const cHead = resolveColor(palette, mc.header || 'cyan', '#5eead4');
    const cVal = resolveColor(palette, mc.value || 'fg_dim', '#e5e7eb');
    const cPct = resolveColor(palette, mc.percent || 'orange', '#f2924b');
    const cMuted = resolveColor(palette, mc.muted || 'muted', '#7d8491');
    const cMuted2 = resolveColor(palette, 'muted_2', '#6b777a');

    const itemPfx = prefixes.item ?? '~ ';
    const bankLabel = labels.bank_prefix ?? 'Memory';
    const headerLabel = labels.header ?? 'Memory Info';
    const headerPfx = prefixes.header ?? '~>> ';

    const rows = [];
    if (sections.summary !== false) {
      rows.push({
        plain: `${itemPfx}(Total: 48 GB) (Free: 26 GB) (Used: 45%)`,
        parts: [
          { t: itemPfx, c: cMuted2 },
          { t: '(Total: ', c: cMuted }, { t: '48 GB', c: cVal, b: true },
          { t: ') (Free: ', c: cMuted }, { t: '26 GB', c: cVal, b: true },
          { t: ') (Used: ', c: cMuted }, { t: '45%', c: cPct, b: true }, { t: ')', c: cMuted }
        ]
      });
    }
    if (sections.memory_banks !== false) {
      STUDIO_MEM_BANKS.forEach(b => {
        const lbl = `${bankLabel} ${b.idx}:`.padEnd(10);
        rows.push({
          plain: `${itemPfx}${lbl}(Used: ${b.used}%) ${b.size} DDR4 2133 MHz`,
          parts: [
            { t: itemPfx, c: cMuted2 },
            { t: lbl, c: cMuted },
            { t: '(Used: ', c: cMuted }, { t: `${b.used}%`, c: cPct, b: true },
            { t: ') ', c: cMuted }, { t: b.size, c: cVal, b: true },
            { t: ' DDR4 2133 MHz', c: cMuted }
          ]
        });
      });
    }

    const width = Math.max(40, ...rows.map(r => r.plain.length));
    const head = buildBannerHeader(headerPfx, headerLabel, width, false);

    const wrap = document.createElement('div');
    wrap.className = 'studio-mono-block';
    const headRow = document.createElement('div');
    headRow.className = 'studio-mono-row';
    headRow.style.fontWeight = '700';
    const hp = document.createElement('span'); hp.textContent = head.prefix; hp.style.color = cMuted2;
    const hl = document.createElement('span'); hl.textContent = head.label; hl.style.color = cHead; hl.style.fontWeight = '800';
    const hd = document.createElement('span'); hd.textContent = head.dashes; hd.style.color = cMuted2;
    headRow.append(hp, hl, hd);
    wrap.appendChild(headRow);

    rows.forEach(r => {
      const div = document.createElement('div');
      div.className = 'studio-mono-row';
      r.parts.forEach(p => {
        const sp = document.createElement('span');
        sp.textContent = p.t;
        sp.style.color = p.c;
        if (p.b) sp.style.fontWeight = '700';
        div.appendChild(sp);
      });
      wrap.appendChild(div);
    });
    return wrap;
  }

  function renderDetailedStorageBlock(modCfg, palette) {
    if (modCfg.enabled === false) return null;
    const sections = modCfg.sections || {};
    const labels = modCfg.labels || {};
    const mc = modCfg.colors || {};

    const cHead = resolveColor(palette, mc.header || 'red', '#f2726b');
    const cMuted = resolveColor(palette, 'muted', '#7d8491');
    const cMuted2 = resolveColor(palette, 'muted_2', '#6b777a');
    const cFs = resolveColor(palette, mc.fs || 'orange', '#f2924b');
    const cExt = resolveColor(palette, 'purple', '#a78bfa');

    const usedLbl = labels.used ?? '(Used)';
    const fsOverride = labels.fs_label;
    const filtered = STUDIO_DISKS.filter(d => {
      if (d.type === 'SSD') return sections.ssd !== false;
      if (d.type === 'HDD') return sections.hdd !== false;
      if (d.type === 'USB') return sections.usb !== false;
      return true;
    });

    const rows = filtered.map(d => {
      const lbl = `${d.type} Disk (${d.drive})`.padEnd(14);
      const typeColor = d.type === 'SSD' ? resolveColor(palette, mc.ssd || 'cyan', '#5eead4')
        : d.type === 'HDD' ? resolveColor(palette, mc.hdd || 'blue', '#60a5fa')
        : resolveColor(palette, mc.usb || 'purple', '#a78bfa');
      const pctColor = d.pct >= 90 ? resolveColor(palette, mc.percent_high || 'red', '#f2726b')
        : d.pct >= 50 ? resolveColor(palette, mc.percent_mid || 'orange', '#f2924b')
        : resolveColor(palette, mc.percent_low || 'green', '#3ecf8e');
      const pf = `(${d.pct}%)`.padStart(5);
      const fs = fsOverride || d.fs;
      const extStr = d.ext.padEnd(3);
      return {
        plain: `${lbl}[ ${usedLbl}   ${d.used} GiB / ${d.total} GiB  ${pf} - ${fs}  ${extStr} ]`,
        parts: [
          { t: lbl, c: typeColor, b: true },
          { t: '[ ', c: cMuted2 },
          { t: `${usedLbl}   ${d.used} GiB / ${d.total} GiB  `, c: cMuted },
          { t: pf, c: pctColor, b: true },
          { t: ' - ', c: cMuted },
          { t: fs, c: cFs },
          { t: '  ', c: cMuted },
          { t: extStr, c: d.ext === 'Ext' ? cExt : cMuted2 },
          { t: ' ]', c: cMuted2 }
        ]
      };
    });

    const width = Math.max(54, ...rows.map(r => r.plain.length));
    const head = buildBannerHeader('', labels.header ?? 'STORAGE SUMMARY', width, true);
    const wrap = document.createElement('div');
    wrap.className = 'studio-mono-block';

    const headRow = document.createElement('div');
    headRow.className = 'studio-mono-row';
    headRow.style.fontWeight = '700';
    const hl = document.createElement('span'); hl.textContent = head.left; hl.style.color = cMuted2;
    const hi = document.createElement('span'); hi.textContent = head.inner; hi.style.color = cHead; hi.style.fontWeight = '800';
    const hr = document.createElement('span'); hr.textContent = head.right; hr.style.color = cMuted2;
    headRow.append(hl, hi, hr);
    wrap.appendChild(headRow);

    rows.forEach(r => {
      const div = document.createElement('div');
      div.className = 'studio-mono-row';
      r.parts.forEach(p => {
        const sp = document.createElement('span');
        sp.textContent = p.t;
        sp.style.color = p.c;
        if (p.b) sp.style.fontWeight = '700';
        div.appendChild(sp);
      });
      wrap.appendChild(div);
    });
    return wrap;
  }

  function renderDetailedPerfBlock(modCfg, palette) {
    if (modCfg.enabled === false) return null;
    const sections = modCfg.sections || {};
    const labels = modCfg.labels || {};
    const mc = modCfg.colors || {};

    const cHead = resolveColor(palette, mc.header || 'red', '#f2726b');
    const cDisk = resolveColor(palette, mc.disk || 'white', '#e5e7eb');
    const cRead = resolveColor(palette, mc.read || 'green', '#3ecf8e');
    const cWrite = resolveColor(palette, mc.write || 'orange', '#f2924b');
    const cSn = resolveColor(palette, mc.serial || 'muted_2', '#6b777a');
    const cMuted2 = resolveColor(palette, 'muted_2', '#6b777a');

    const diskPrefix = labels.disk_prefix ?? 'Disk';
    const rows = STUDIO_PERF.map(p => {
      const lbl = `${diskPrefix} (${p.drive})`.padEnd(10);
      const segs = [];
      if (sections.read_speed !== false) segs.push({ t: `Read: ${p.read} MB/s`, c: cRead });
      if (sections.write_speed !== false) segs.push({ t: `Write: ${p.write} MB/s`, c: cWrite });
      if (sections.serial_number !== false) segs.push({ t: `${p.sn} ${p.ext}`, c: cSn });

      const parts = [{ t: lbl, c: cDisk, b: true }, { t: '[ ', c: cMuted2 }];
      segs.forEach((s, idx) => {
        if (idx > 0) parts.push({ t: ' | ', c: cMuted2 });
        parts.push(s);
      });
      parts.push({ t: ' ]', c: cMuted2 });

      return { plain: parts.map(x => x.t).join(''), parts };
    });

    const width = Math.max(54, ...rows.map(r => r.plain.length));
    const head = buildBannerHeader('', labels.header ?? 'DISK PERFORMANCE & DETAILS', width, true);
    const wrap = document.createElement('div');
    wrap.className = 'studio-mono-block';

    const headRow = document.createElement('div');
    headRow.className = 'studio-mono-row';
    headRow.style.fontWeight = '700';
    const hl = document.createElement('span'); hl.textContent = head.left; hl.style.color = cMuted2;
    const hi = document.createElement('span'); hi.textContent = head.inner; hi.style.color = cHead; hi.style.fontWeight = '800';
    const hr = document.createElement('span'); hr.textContent = head.right; hr.style.color = cMuted2;
    headRow.append(hl, hi, hr);
    wrap.appendChild(headRow);

    rows.forEach(r => {
      const div = document.createElement('div');
      div.className = 'studio-mono-row';
      r.parts.forEach(p => {
        const sp = document.createElement('span');
        sp.textContent = p.t;
        sp.style.color = p.c;
        if (p.b) sp.style.fontWeight = '700';
        div.appendChild(sp);
      });
      wrap.appendChild(div);
    });
    return wrap;
  }

  function fitStudioMonoBlocks() {
    studioInfoCol.querySelectorAll('.studio-mono-block').forEach(block => {
      block.style.fontSize = '10.2px';
      const avail = block.clientWidth;
      const needed = block.scrollWidth;
      if (needed > avail && avail > 0) {
        block.style.fontSize = Math.max(6.8, Math.floor((10.2 * (avail / needed)) * 100) / 100) + 'px';
      }
    });
  }

  function renderStudioOutput() {
    if (isConfigDeleted) {
      studioInfoCol.innerHTML = `<div class="st-row" style="color:#f2726b">Config missing — run binaryfetch to regenerate defaults.</div>`;
      studioArtCol.classList.add('hidden');
      stopSixelLoop();
      return;
    }

    const parsed = parseJsonc(jsoncText);
    if (!parsed.ok) {
      if (parseStatusEl) {
        parseStatusEl.textContent = 'Syntax Error';
        parseStatusEl.className = 'parse-status err';
      }
      return;
    }

    if (parseStatusEl) {
      parseStatusEl.textContent = 'Valid JSONC';
      parseStatusEl.className = 'parse-status ok';
    }
    lastValidConfig = parsed.data;
    const cfg = lastValidConfig;
    const palette = cfg.colors || {};
    const emojiCfg = cfg.emoji || { enabled: false, style: 'auto' };
    const order = Array.isArray(cfg.section_order) ? cfg.section_order : Object.keys(COMPACT_SAMPLES);

    applyArtMode(cfg);

    studioInfoCol.innerHTML = '';
    order.forEach(secName => {
      if (typeof secName !== 'string') return;

      if (secName === 'header_settings') {
        const hs = cfg.header_settings || {};
        if (hs.enabled === false) return;
        const lbl = hs.label || {};
        const banner = document.createElement('div');
        banner.className = 'st-row st-banner';
        if (lbl.prefix) {
          const p = document.createElement('span');
          p.style.color = resolveColor(palette, lbl.prefix_color || lbl.color || 'cyan', '#5eead4');
          p.textContent = lbl.prefix;
          banner.appendChild(p);
        }
        const t = document.createElement('span');
        t.style.color = resolveColor(palette, lbl.color || 'cyan', '#5eead4');
        t.textContent = lbl.text ?? 'BinaryFetch';
        banner.appendChild(t);
        if (lbl.suffix) {
          const s = document.createElement('span');
          s.style.color = resolveColor(palette, lbl.suffix_color || lbl.color || 'cyan', '#5eead4');
          s.textContent = lbl.suffix;
          banner.appendChild(s);
        }
        studioInfoCol.appendChild(banner);
        return;
      }

      if (secName === 'detailed_system_memory') {
        const block = renderDetailedMemoryBlock(cfg[secName] || {}, palette);
        if (block) studioInfoCol.appendChild(block);
        return;
      }
      if (secName === 'detailed_disk_storage') {
        const block = renderDetailedStorageBlock(cfg[secName] || {}, palette);
        if (block) studioInfoCol.appendChild(block);
        return;
      }
      if (secName === 'detailed_resource_usage') {
        const block = renderDetailedPerfBlock(cfg[secName] || {}, palette);
        if (block) studioInfoCol.appendChild(block);
        return;
      }

      const sample = COMPACT_SAMPLES[secName];
      if (!sample) return;
      const modCfg = cfg[secName] || {};
      if (modCfg.enabled === false) return;

      const lbl = modCfg.label || {};
      const val = modCfg.value || {};
      const keyColor = resolveColor(palette, lbl.color || 'cyan', '#5eead4');
      const keyPfxColor = resolveColor(palette, lbl.prefix_color || lbl.color || 'cyan', keyColor);
      const keySfxColor = resolveColor(palette, lbl.suffix_color || lbl.color || 'cyan', keyColor);
      const valColor = resolveColor(palette, val.color || 'muted', '#7d8491');
      const valPfxColor = resolveColor(palette, val.prefix_color || val.color || 'muted', valColor);
      const valSfxColor = resolveColor(palette, val.suffix_color || val.color || 'muted', valColor);

      sample.rows.forEach((subRow, idx) => {
        const row = document.createElement('div');
        row.className = 'st-row';

        if (emojiCfg.enabled) {
          const em = document.createElement('span');
          const styleMode = emojiCfg.style === 'text' ? 'text' : emojiCfg.style === 'auto' ? 'auto' : 'color';
          em.className = styleMode === 'text' ? 'st-emoji text-style' : 'st-emoji';
          const glyph = modCfg.emoji || sample.emoji;
          em.textContent = styleMode === 'text' ? glyph + '\uFE0E' : styleMode === 'auto' ? glyph : glyph + '\uFE0F';
          row.appendChild(em);
        } else {
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svg.setAttribute('viewBox', '0 0 24 24');
          svg.setAttribute('width', '12');
          svg.setAttribute('height', '12');
          svg.setAttribute('fill', 'none');
          svg.setAttribute('stroke', 'currentColor');
          svg.setAttribute('stroke-width', '2');
          svg.setAttribute('class', 'st-icon');
          svg.style.width = '12px';
          svg.style.height = '12px';
          svg.style.flexShrink = '0';
          svg.style.color = keyColor;
          svg.innerHTML = sample.svg;
          row.appendChild(svg);
        }

        const keySpan = document.createElement('span');
        keySpan.className = 'st-key';
        const baseText = (idx === 0 || !subRow.keyOverride) ? (lbl.text ?? secName) : subRow.keyOverride;
        if (lbl.prefix) {
          const kp = document.createElement('span');
          kp.style.color = keyPfxColor;
          kp.textContent = lbl.prefix;
          keySpan.appendChild(kp);
        }
        const kt = document.createElement('span');
        kt.style.color = keyColor;
        kt.textContent = baseText;
        keySpan.appendChild(kt);
        if (lbl.suffix) {
          const ks = document.createElement('span');
          ks.style.color = keySfxColor;
          ks.textContent = lbl.suffix;
          keySpan.appendChild(ks);
        }
        row.appendChild(keySpan);

        const valSpan = document.createElement('span');
        valSpan.className = 'st-val';
        if (val.prefix) {
          const vp = document.createElement('span');
          vp.style.color = valPfxColor;
          vp.textContent = val.prefix;
          valSpan.appendChild(vp);
        }
        const vt = document.createElement('span');
        vt.style.color = valColor;
        vt.textContent = subRow.val;
        valSpan.appendChild(vt);
        if (val.suffix) {
          const vs = document.createElement('span');
          vs.style.color = valSfxColor;
          vs.textContent = val.suffix;
          valSpan.appendChild(vs);
        }
        row.appendChild(valSpan);

        studioInfoCol.appendChild(row);
      });
    });

    fitStudioMonoBlocks();
  }

  // Editor Input & Tab Switching
  editorEl.addEventListener('input', () => {
    if (activeEditorFile === 'jsonc') jsoncText = editorEl.value;
    else artText = editorEl.value;
    updateLineNumbers();
    renderStudioOutput();
  });

  editorEl.addEventListener('scroll', () => {
    if (lineNumsEl) lineNumsEl.scrollTop = editorEl.scrollTop;
  });

  document.querySelectorAll('.ed-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      activeEditorFile = tab.dataset.file;
      document.querySelectorAll('.ed-tab').forEach(t => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      syncEditorDisplay();
    });
  });

  // Surgical Art Mode & Slider mutators (keep comments intact!)
  function setArtModeInJsonc(modeKey) {
    const map = { ascii: 'Ascii_Art', image: 'Image', gif: 'Gif', video: 'Video' };
    const targetKey = map[modeKey];
    if (!targetKey) return;
    isConfigDeleted = false;
    if (deletedOverlay) deletedOverlay.hidden = true;

    let updated = jsoncText;
    ['Ascii_Art', 'Image', 'Gif', 'Video'].forEach(k => {
      updated = patchPropInBlock(updated, k, 'enabled', String(k === targetKey));
    });
    jsoncText = updated;
    activeEditorFile = 'jsonc';
    document.getElementById('tabConfigJsonc')?.click();
    syncEditorDisplay();
    renderStudioOutput();
    appendLog(`[art] Enabled ${targetKey} (Priority: Video > Gif > Image > Ascii_Art)`, 'log-sys');
  }

  document.querySelectorAll('.art-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => setArtModeInJsonc(btn.dataset.artMode));
  });

  if (artSizeSlider) {
    artSizeSlider.addEventListener('input', () => {
      const pct = parseInt(artSizeSlider.value, 10);
      if (artSizeReadout) artSizeReadout.textContent = `${pct}%`;
      const parsed = parseJsonc(jsoncText);
      if (!parsed.ok || !parsed.data.art) return;
      const art = parsed.data.art;
      const activeKey = art.Video?.enabled ? 'Video' : art.Gif?.enabled ? 'Gif' : art.Image?.enabled ? 'Image' : 'Ascii_Art';
      jsoncText = patchPropInBlock(jsoncText, activeKey, 'image_size_percentage', String(pct));
      if (activeEditorFile === 'jsonc') syncEditorDisplay();
      renderStudioOutput();
    });
  }

  if (customMediaUpload) {
    customMediaUpload.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      uploadedMedia.name = file.name;
      if (file.type.startsWith('video/')) {
        uploadedMedia.videoUrl = url;
        setArtModeInJsonc('video');
      } else if (file.type === 'image/gif') {
        uploadedMedia.gifUrl = url;
        setArtModeInJsonc('gif');
      } else {
        uploadedMedia.imageUrl = url;
        setArtModeInJsonc('image');
      }
      appendLog(`[media] Loaded local file: ${file.name}`, 'log-sys');
    });
  }

  // Test 1: Delete Config & Regenerate
  function triggerDeleteConfig() {
    isConfigDeleted = true;
    if (deletedOverlay) deletedOverlay.hidden = false;
    appendLog('PS C:\\Users\\Public\\BinaryFetch> del BinaryFetch_Config.jsonc', 'log-warn');
    appendLog('[fs] BinaryFetch_Config.jsonc removed from disk.', 'log-err');
    renderStudioOutput();
  }

  function triggerRegenerateConfig() {
    isConfigDeleted = false;
    if (deletedOverlay) deletedOverlay.hidden = true;
    jsoncText = buildDefaultJsonc();
    artText = localAssetCache.asciiText || DEFAULT_ASCII_ART;
    syncEditorDisplay();
    appendLog('PS C:\\Users\\Public\\BinaryFetch> binaryfetch', '');
    appendLog('[ConfigManager] Missing config -> extracted embedded default BinaryFetch_Config.jsonc', 'log-sys');
    renderStudioOutput();
  }

  document.getElementById('testDeleteConfigBtn')?.addEventListener('click', triggerDeleteConfig);
  document.getElementById('regenerateNowBtn')?.addEventListener('click', triggerRegenerateConfig);
  document.getElementById('resetEditorBtn')?.addEventListener('click', triggerRegenerateConfig);
  document.querySelector('[data-load-step="1"]')?.addEventListener('click', triggerRegenerateConfig);

  // Test 3: Palette Presets (surgical patch inside "colors")
  const PALETTE_PRESETS = {
    bitsmooth: { red: '#F2726B', green: '#3ECF8E', yellow: '#F2C063', blue: '#60A5FA', magenta: '#C084FC', cyan: '#5EEAD4', white: '#E5E7EB', purple: '#A78BFA', orange: '#F2924B', muted: '#7D8491' },
    sunset: { red: '#FF758F', green: '#F9C74F', yellow: '#F8961E', blue: '#90BE6D', magenta: '#F3722C', cyan: '#F9844A', white: '#FFF1E6', purple: '#F28482', orange: '#F6BD60', muted: '#B8A9C9' },
    mint: { red: '#FF8FA3', green: '#52B788', yellow: '#B7E4C7', blue: '#4CC9F0', magenta: '#72EFDD', cyan: '#64DFDF', white: '#EDF6F9', purple: '#80FFDB', orange: '#74C69D', muted: '#8E9AAF' },
    mono: { red: '#E5E7EB', green: '#D1D5DB', yellow: '#9CA3AF', blue: '#E5E7EB', magenta: '#D1D5DB', cyan: '#F9FAFB', white: '#F9FAFB', purple: '#9CA3AF', orange: '#D1D5DB', muted: '#6B7280' }
  };

  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const preset = PALETTE_PRESETS[btn.dataset.palette];
      if (!preset) return;
      let updated = jsoncText;
      Object.entries(preset).forEach(([k, hex]) => {
        updated = patchPropInBlock(updated, 'colors', k, `"${hex}"`);
      });
      jsoncText = updated;
      activeEditorFile = 'jsonc';
      document.getElementById('tabConfigJsonc')?.click();
      syncEditorDisplay();
      renderStudioOutput();
      appendLog(`[colors] Applied "${btn.textContent}" truecolor theme.`, 'log-sys');
    });
  });

  // Test 4: Section Order & Prefix Controls (scoped to section_order)
  document.getElementById('shuffleOrderBtn')?.addEventListener('click', () => {
    const arrRange = findArrayRange(jsoncText, 'section_order');
    if (!arrRange) return;
    let slice = jsoncText.slice(arrRange.start, arrRange.end);
    const cpuRe = /"compact_processor"/;
    const gpuRe = /"compact_graphics_card"/;
    if (cpuRe.test(slice) && gpuRe.test(slice)) {
      const placeholder = '__BF_SWAP_TEMP__';
      const cpuPos = slice.search(cpuRe);
      const gpuPos = slice.search(gpuRe);
      if (cpuPos < gpuPos) {
        slice = slice.replace(cpuRe, placeholder).replace(gpuRe, '"compact_processor"').replace(placeholder, '"compact_graphics_card"');
      } else {
        slice = slice.replace(gpuRe, placeholder).replace(cpuRe, '"compact_graphics_card"').replace(placeholder, '"compact_processor"');
      }
      jsoncText = jsoncText.slice(0, arrRange.start) + slice + jsoncText.slice(arrRange.end);
      syncEditorDisplay();
      renderStudioOutput();
      appendLog('[section_order] Swapped compact_processor and compact_graphics_card.', 'log-sys');
    }
  });

  document.getElementById('toggleGpuCommentBtn')?.addEventListener('click', () => {
    const arrRange = findArrayRange(jsoncText, 'section_order');
    if (!arrRange) return;
    let slice = jsoncText.slice(arrRange.start, arrRange.end);
    if (/\/\/\s*"compact_graphics_card"/.test(slice)) {
      slice = slice.replace(/\/\/\s*"compact_graphics_card"/, '"compact_graphics_card"');
      appendLog('[section_order] Re-enabled compact_graphics_card.', 'log-sys');
    } else if (/"compact_graphics_card"/.test(slice)) {
      slice = slice.replace(/"compact_graphics_card"/, '// "compact_graphics_card"');
      appendLog('[section_order] Commented out // "compact_graphics_card".', 'log-warn');
    }
    jsoncText = jsoncText.slice(0, arrRange.start) + slice + jsoncText.slice(arrRange.end);
    syncEditorDisplay();
    renderStudioOutput();
  });

  document.getElementById('customPrefixBtn')?.addEventListener('click', () => {
    const parsed = parseJsonc(jsoncText);
    if (!parsed.ok) return;
    const nextPrefix = parsed.data.compact_processor?.label?.prefix === '~> ' ? '' : '~> ';
    let updated = jsoncText;
    Object.keys(COMPACT_SAMPLES).forEach(k => {
      const range = findBraceRange(updated, k);
      if (!range) return;
      const sub = updated.slice(range.start, range.end);
      const patched = sub.replace(/("label"\s*:\s*\{\s*"prefix"\s*:\s*)"[^"]*"/, `$1"${nextPrefix}"`);
      updated = updated.slice(0, range.start) + patched + updated.slice(range.end);
    });
    jsoncText = updated;
    syncEditorDisplay();
    renderStudioOutput();
    appendLog(`[schema] Set label.prefix = "${nextPrefix}" across compact modules.`, 'log-sys');
  });

  // Test 5: Emoji Presets (surgical)
  document.querySelectorAll('[data-emoji-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.emojiPreset;
      let updated = jsoncText;
      if (mode === 'off') {
        updated = patchPropInBlock(updated, 'emoji', 'enabled', 'false');
      } else {
        updated = patchPropInBlock(updated, 'emoji', 'enabled', 'true');
        updated = patchPropInBlock(updated, 'emoji', 'style', `"${mode}"`);
      }
      jsoncText = updated;
      syncEditorDisplay();
      renderStudioOutput();
      appendLog(`[emoji] enabled=${mode !== 'off'}, style="${mode === 'off' ? 'color' : mode}"`, 'log-sys');
    });
  });

  // Interactive Terminal CLI
  if (studioCliForm && studioCliInput) {
    studioCliForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = studioCliInput.value.trim();
      if (!raw) return;
      studioCliInput.value = '';
      const cmd = raw.toLowerCase();
      appendLog(`PS C:\\Users\\Public\\BinaryFetch> ${raw}`, '');

      if (cmd === 'binaryfetch' || cmd === 'bf') {
        if (isConfigDeleted) triggerRegenerateConfig();
        else renderStudioOutput();
      } else if (cmd === 'clear' || cmd === 'cls') {
        studioTermLog.innerHTML = '';
      } else if (cmd === 'del config' || cmd === 'rm config') {
        triggerDeleteConfig();
      } else if (cmd === 'reset') {
        triggerRegenerateConfig();
      } else if (['ascii', 'image', 'photo', 'gif', 'video'].includes(cmd)) {
        setArtModeInJsonc(cmd === 'photo' ? 'image' : cmd);
      } else if (cmd === 'help') {
        appendLog('Commands: binaryfetch, del config, ascii, image, gif, video, reset, clear', 'log-sys');
      } else {
        appendLog(`Unknown command "${raw}". Try: help, binaryfetch, del config, video, image, gif, ascii`, 'log-warn');
      }
    });
  }

  // Quick-Bar Test Switcher & Walkthrough Jump Buttons
  const stepCards = document.querySelectorAll('.wt-step');
  const stepPills = document.querySelectorAll('.wt-pill');
  const quickPanes = document.querySelectorAll('.quick-pane');

  function setActiveStep(stepNum) {
    const key = String(stepNum);
    stepCards.forEach(c => c.classList.toggle('active', c.dataset.step === key));
    stepPills.forEach(p => p.classList.toggle('active', p.dataset.step === key));
    quickPanes.forEach(q => q.classList.toggle('active', q.dataset.step === key));
  }

  stepPills.forEach(pill => {
    pill.addEventListener('click', () => setActiveStep(pill.dataset.step));
  });

  document.querySelectorAll('[data-jump-step]').forEach(btn => {
    btn.addEventListener('click', () => {
      setActiveStep(btn.dataset.jumpStep);
      const studioTarget = document.getElementById('studioQuickBar') || document.getElementById('studio');
      if (studioTarget) studioTarget.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  window.addEventListener('resize', () => {
    if (!studioAsciiOut.hidden && lastValidConfig?.art?.Ascii_Art) {
      renderColoredAscii(artText, lastValidConfig.art.Ascii_Art.image_size_percentage);
    }
    fitStudioMonoBlocks();
  });

  // Initial Studio Boot
  syncEditorDisplay();
  renderStudioOutput();
})();


/* ──────────────────────────────────────────────────────────
   7. MODULES TABS (Compact / Detailed / 27 C++ Classes)
────────────────────────────────────────────────────────── */
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');

    document.querySelectorAll('.module-card, .classes-panel').forEach(el => {
      el.classList.toggle('show', el.dataset.group === tab);
    });
  });
});


/* ──────────────────────────────────────────────────────────
   8. FAQ ACCORDION
────────────────────────────────────────────────────────── */
document.querySelectorAll('.faq-trigger').forEach(trigger => {
  trigger.addEventListener('click', () => {
    const item = trigger.closest('.faq-item');
    const body = item.querySelector('.faq-body');
    const open = item.classList.toggle('open');
    body.classList.toggle('open', open);
    trigger.setAttribute('aria-expanded', String(open));
  });
});


/* ──────────────────────────────────────────────────────────
   9. RIPPLE EFFECT ON BUTTONS
────────────────────────────────────────────────────────── */
document.querySelectorAll('.btn, .download-big, .nav-cta').forEach(btn => {
  btn.addEventListener('click', e => {
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const ripple = document.createElement('span');
    ripple.className = 'ripple-el';
    ripple.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - rect.left - size / 2}px;top:${e.clientY - rect.top - size / 2}px`;
    btn.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  });
});
