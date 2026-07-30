document.addEventListener('DOMContentLoaded', () => {
  const burger = document.querySelector('.hamburger');
  const links = document.querySelector('.navlinks');
  if (burger && links) {
    burger.addEventListener('click', () => {
      links.classList.toggle('open');
      burger.setAttribute('aria-expanded', links.classList.contains('open'));
    });
    links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => links.classList.remove('open')));
  }

  // mark active nav link
  const path = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.navlinks a[data-page]').forEach(a => {
    if (a.dataset.page === path) a.classList.add('active');
  });

  huntxInitTheme();
  huntxCardGlow();
});

// Tracks the pointer over any .hud card and exposes its position as
// --mx/--my (percentages) so the card's CSS can render a soft glow
// that follows the cursor. Delegated on document so it works for
// cards rendered later by round-*.js without re-binding.
function huntxCardGlow() {
  let raf = null, pending = null;
  document.addEventListener('mousemove', (e) => {
    const card = e.target.closest && e.target.closest('.hud');
    if (!card) return;
    pending = { card, e };
    if (raf) return;
    raf = requestAnimationFrame(() => {
      if (pending) {
        const { card, e } = pending;
        const rect = card.getBoundingClientRect();
        const mx = ((e.clientX - rect.left) / rect.width) * 100;
        const my = ((e.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mx', mx + '%');
        card.style.setProperty('--my', my + '%');
      }
      raf = null;
    });
  }, { passive: true });
}

// export nothing; this file is included as a shared script

// ============================================================
// Purely cosmetic HUNT X theme layer: top loading bar, ambient
// particle field, and a soft cursor spotlight. None of this
// touches app state, storage, or any existing element/class
// used by the round scripts — it only adds new elements.
// ============================================================
function huntxInitTheme() {
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  huntxPageLoader();
  if (!reduceMotion) {
    huntxParticleField();
    huntxCursorSpotlight();
  }
}

function huntxPageLoader() {
  const bar = document.createElement('div');
  bar.id = 'page-loader';
  document.body.appendChild(bar);
  requestAnimationFrame(() => { bar.style.width = '70%'; });
  window.addEventListener('load', () => {
    bar.style.width = '100%';
    setTimeout(() => { bar.style.opacity = '0'; }, 250);
    setTimeout(() => { bar.remove(); }, 700);
  }, { once: true });
}

function huntxCursorSpotlight() {
  const el = document.createElement('div');
  el.id = 'cursor-spotlight';
  document.body.appendChild(el);
  let raf = null;
  window.addEventListener('mousemove', (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      el.style.setProperty('--mx', e.clientX + 'px');
      el.style.setProperty('--my', e.clientY + 'px');
      raf = null;
    });
  }, { passive: true });
  window.addEventListener('mouseleave', () => { el.style.opacity = '0'; });
  window.addEventListener('mouseenter', () => { el.style.opacity = '1'; });
}

function huntxParticleField() {
  const canvas = document.createElement('canvas');
  canvas.id = 'particles-canvas';
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const COLORS = ['rgba(0,168,255,', 'rgba(47,212,255,', 'rgba(99,230,255,'];
  let w, h, particles;

  function sizeCanvas() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }

  function makeParticles() {
    const count = Math.min(60, Math.round((w * h) / 26000));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.6 + 0.6,
      speed: Math.random() * 0.35 + 0.08,
      drift: (Math.random() - 0.5) * 0.25,
      opacity: Math.random() * 0.5 + 0.15,
      color: COLORS[Math.floor(Math.random() * COLORS.length)]
    }));
  }

  sizeCanvas();
  makeParticles();
  window.addEventListener('resize', () => { sizeCanvas(); makeParticles(); });

  function tick() {
    ctx.clearRect(0, 0, w, h);
    particles.forEach(p => {
      p.y -= p.speed;
      p.x += p.drift;
      if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color + p.opacity + ')';
      ctx.shadowBlur = 6;
      ctx.shadowColor = 'rgba(0,168,255,0.6)';
      ctx.fill();
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
