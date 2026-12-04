'use strict';

(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const bar = document.querySelector('.bar');
  const hero = document.querySelector('.hero');
  const menu = document.querySelector('#menu');
  const menuBtn = document.querySelector('.menu-btn');
  const motionBtn = document.querySelector('.motion-btn');

  root.classList.add('js');

  let motion = !reduce.matches;
  try {
    const saved = localStorage.getItem('wellseed-motion');
    if (saved === 'off') motion = false;
    if (saved === 'on') motion = true;
  } catch {}

  function applyMotion(on, remember) {
    motion = on;
    root.classList.toggle('motion', on);
    root.classList.toggle('no-motion', !on);
    const label = on ? 'Остановить анимацию' : 'Включить анимацию';
    motionBtn.setAttribute('aria-pressed', String(!on));
    motionBtn.title = label;
    motionBtn.querySelector('.sr-only').textContent = label;
    if (!on) document.querySelectorAll('[data-tilt]').forEach(el => {
      el.style.removeProperty('--rx');
      el.style.removeProperty('--ry');
    });
    if (remember) {
      try { localStorage.setItem('wellseed-motion', on ? 'on' : 'off'); } catch {}
    }
    window.dispatchEvent(new CustomEvent('wellseed:motion', {detail: on}));
  }
  motionBtn.addEventListener('click', () => applyMotion(!motion, true));
  reduce.addEventListener('change', event => applyMotion(!event.matches, false));
  applyMotion(motion, false);

  // Header: transparent over the photo, solid over the page.
  // Product stages get --sp from scroll position, so the doses assemble as they reach the middle.
  const stages = [...document.querySelectorAll('.product-stage')];
  let ticking = false;
  function updateBar() {
    ticking = false;
    const pastHero = !hero || window.scrollY > hero.offsetHeight - bar.offsetHeight - 1;
    bar.classList.toggle('is-solid', pastHero || !menu.hidden);
    const vh = window.innerHeight;
    stages.forEach(stage => {
      if (!motion) { stage.style.removeProperty('--sp'); return; }
      const r = stage.getBoundingClientRect();
      if (r.bottom < -vh * .5 || r.top > vh * 1.5) return;
      const raw = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
      const eased = Math.sign(raw) * Math.abs(raw) ** 1.3;
      stage.style.setProperty('--sp', eased.toFixed(4));
    });
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(updateBar); }
  }, {passive: true});
  window.addEventListener('resize', updateBar, {passive: true});
  window.addEventListener('wellseed:motion', updateBar);
  updateBar();

  // Mobile menu
  function setMenu(open) {
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('.menu-btn-text').textContent = open ? 'Закрыть' : 'Меню';
    updateBar();
  }
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) {
      setMenu(false);
      menuBtn.focus();
    }
  });
  window.matchMedia('(min-width: 901px)').addEventListener('change', event => {
    if (event.matches) setMenu(false);
  });

  // Day strips fill day by day when they come into view.
  const calendars = document.querySelectorAll('.calendar');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, {threshold: .35});
    calendars.forEach(c => io.observe(c));
  } else {
    calendars.forEach(c => c.classList.add('is-in'));
  }

  // Page-to-page transitions follow the motion setting.
  const skipTransition = event => { if (!motion && event.viewTransition) event.viewTransition.skipTransition(); };
  window.addEventListener('pageswap', skipTransition);
  window.addEventListener('pagereveal', skipTransition);

  // The dose turns slightly toward the pointer.
  document.querySelectorAll('.product-stage').forEach(stage => {
    const dose = stage.querySelector('[data-tilt]');
    stage.addEventListener('pointermove', event => {
      if (!motion || !finePointer.matches) return;
      const r = stage.getBoundingClientRect();
      const x = (event.clientX - r.left) / r.width - .5;
      const y = (event.clientY - r.top) / r.height - .5;
      dose.style.setProperty('--ry', (x * 22).toFixed(2) + 'deg');
      dose.style.setProperty('--rx', (-y * 16).toFixed(2) + 'deg');
    });
    stage.addEventListener('pointerleave', () => {
      dose.style.setProperty('--ry', '0deg');
      dose.style.setProperty('--rx', '0deg');
    });
  });
})();
