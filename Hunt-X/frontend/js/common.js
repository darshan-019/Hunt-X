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

// ============================================================
// Shared results-panel renderer for the Debug and Solve rounds.
// Renders the { score, maxScore, passed, total, results } shape
// returned by POST /api/submit into the .tests/.test-row markup.
// ============================================================
function huntxEscapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function huntxRenderResults(container, data) {
  if (!container) return;
  if (!data || !Array.isArray(data.results)) { container.innerHTML = ''; return; }

  const rows = data.results.map((r) => {
    const cls = r.pass ? 'pass' : 'fail';
    const label = r.label || `Hidden test ${r.index}`;
    const detailBits = [];
    if (r.input) detailBits.push(`input: ${r.input.replace(/\n/g, ' / ')}`);
    if (r.expect) detailBits.push(`expected: ${r.expect}`);
    if (r.actual) detailBits.push(`got: ${r.actual}`);
    if (r.error) detailBits.push(`error: ${r.error}`);
    const detail = detailBits.length ? `<div class="test-detail">${huntxEscapeHtml(detailBits.join(' — '))}</div>` : '';
    return `<div class="test-row ${cls}"><div><div>${huntxEscapeHtml(label)}</div>${detail}</div><span class="test-status ${cls}">${r.pass ? 'PASS' : 'FAIL'}</span></div>`;
  }).join('');

  const summary = `<div class="test-detail" style="margin-bottom:10px;font-size:13px;">Score: <b>${data.score} / ${data.maxScore}</b> — ${data.passed}/${data.total} passed</div>`;
  container.innerHTML = summary + rows;
}

// ============================================================
// Round gate: shows a code-entry overlay (#round-gate) until the round's
// server-side clock has been started (POST /api/rounds/:round/start), then
// drives the #timer/#timer-fill display from the server's remaining time.
// The clock lives on the server (see backend/lib/roundState.js) — reloading
// or revisiting this page does not reset it, only a server restart does.
// Fires a `huntx-round-expired` event on the document when time runs out.
// ============================================================
async function huntxInitRoundGate(round) {
  const gate = document.getElementById('round-gate');
  const form = document.getElementById('round-gate-form');
  const codeInput = document.getElementById('round-gate-code');
  const errorEl = document.getElementById('round-gate-error');
  const timerEl = document.getElementById('timer');
  const timerFillEl = document.getElementById('timer-fill');

  function startTimer(timeLimitMin, remainingSeconds) {
    const totalSeconds = timeLimitMin * 60;
    let secondsLeft = remainingSeconds;
    const render = () => {
      const clamped = Math.max(0, secondsLeft);
      const m = String(Math.floor(clamped / 60)).padStart(2, '0');
      const s = String(clamped % 60).padStart(2, '0');
      if (timerEl) timerEl.textContent = `${m}:${s}`;
      if (timerFillEl) timerFillEl.style.width = Math.max(0, (clamped / totalSeconds) * 100) + '%';
      if (timerEl && clamped <= 300) timerEl.classList.add('warn');
    };
    render();
    if (secondsLeft <= 0) { document.dispatchEvent(new CustomEvent('huntx-round-expired')); return; }
    const interval = setInterval(() => {
      secondsLeft--;
      render();
      if (secondsLeft <= 0) {
        clearInterval(interval);
        document.dispatchEvent(new CustomEvent('huntx-round-expired'));
      }
    }, 1000);
  }

  function unlock(status) {
    if (gate) gate.style.display = 'none';
    startTimer(status.timeLimitMin, status.remainingSeconds);
  }

  try {
    const res = await fetch(`/api/rounds/${round}/status`);
    const status = await res.json();
    if (res.ok && status.started) { unlock(status); return; }
  } catch (e) { /* couldn't reach the server yet — fall through, gate stays up */ }

  if (gate) gate.style.display = 'grid';
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (errorEl) errorEl.textContent = '';
      try {
        const res = await fetch(`/api/rounds/${round}/start`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: codeInput.value })
        });
        const result = await res.json();
        if (!res.ok) {
          if (errorEl) errorEl.textContent = result.error || 'Incorrect code.';
          codeInput.select();
          return;
        }
        unlock(result);
      } catch (err) {
        if (errorEl) errorEl.textContent = 'Could not reach the server.';
      }
    });
  }
}

document.addEventListener('huntx-round-expired', () => {
  ['run-btn', 'submit-btn'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.disabled = true;
  });
  ['console-meta', 'run-status', 'grade-score'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = "Time's up — this round is closed.";
  });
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
