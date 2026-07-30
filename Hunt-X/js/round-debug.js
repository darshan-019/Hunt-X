// common behaviors (navigation, active link) moved to common.js

// ============ round-debug.html — page-specific script ============
const debugPane = document.getElementById('code-pane');
if (debugPane) {

const FILES = huntxLoad().content.debug.files;

let currentFile = Object.keys(FILES)[0];
const flags = {};
Object.keys(FILES).forEach(k => flags[k] = new Set());
let checked = false;

const totalBugsStart = Object.values(FILES).reduce((s, f) => s + f.bugs.length, 0);
const foundCountEl = document.getElementById('found-count');
if (foundCountEl) foundCountEl.textContent = `0 / ${totalBugsStart}`;

function renderFile(key){
  currentFile = key;
  const f = FILES[key];
  const pane = document.getElementById('code-pane');
  pane.innerHTML = f.lines.map((line, idx) => {
    const num = idx + 1;
    const isFlagged = flags[key].has(num);
    return `<div class="code-line" data-line="${num}">
      <div class="line-num ${isFlagged ? 'flagged' : ''}" data-line="${num}">${num}</div>
      <div class="line-code">${escapeHtml(line)}</div>
    </div>`;
  }).join('');

  pane.querySelectorAll('.line-num').forEach(el => {
    el.addEventListener('click', () => {
      if (checked) return;
      const n = parseInt(el.dataset.line, 10);
      if (flags[currentFile].has(n)) flags[currentFile].delete(n);
      else flags[currentFile].add(n);
      renderFile(currentFile);
      updateCounts();
    });
  });

  if (checked) applyResults(key);
}

function escapeHtml(str){
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function updateCounts(){
  const total = Object.values(flags).reduce((s, set) => s + set.size, 0);
  document.getElementById('flag-count').textContent = total;
}

function applyResults(key){
  const f = FILES[key];
  document.querySelectorAll(`#code-pane .code-line`).forEach(row => {
    const n = parseInt(row.dataset.line, 10);
    const isBug = f.bugs.includes(n);
    const isFlagged = flags[key].has(n);
    row.classList.remove('result-correct','result-missed','result-wrong');
    if (isBug && isFlagged) row.classList.add('result-correct');
    else if (isBug && !isFlagged) row.classList.add('result-missed');
    else if (!isBug && isFlagged) row.classList.add('result-wrong');
  });
}

const checkBtn = document.getElementById('check-btn');

checkBtn.addEventListener('click', () => {
  checked = true;
  let correct = 0, wrong = 0;
  Object.keys(FILES).forEach(key => {
    const f = FILES[key];
    f.bugs.forEach(n => { if (flags[key].has(n)) correct++; });
    flags[key].forEach(n => { if (!f.bugs.includes(n)) wrong++; });
  });
  const totalBugs = Object.values(FILES).reduce((s, f) => s + f.bugs.length, 0);
  const score = Math.max(0, correct * 20 - wrong * 5);
  document.getElementById('found-count').textContent = `${correct} / ${totalBugs}`;

  let explainHtml = `<h3 style="margin-top:6px;">// Result</h3>
    <div style="font-family:var(--mono); font-size:26px; font-weight:800; color:var(--signal);">${score} <span style="font-size:14px; color:var(--mist); font-weight:500;">/ 100 pts</span></div>
    <p class="instructions" style="margin-top:6px;">${correct} correct · ${wrong} wrong flags across ${totalBugs} known bugs.</p>`;

  Object.keys(FILES).forEach(key => {
    const f = FILES[key];
    f.bugs.forEach(n => {
      const got = flags[key].has(n);
      explainHtml += `<div class="explain show ${got ? 'correct' : 'missed'}">
        <b>${f.label}:${n}</b> — ${got ? '✓ found' : '✗ missed'} — ${f.explain[n]}
      </div>`;
    });
  });

  document.getElementById('results').innerHTML = explainHtml;
  checkBtn.disabled = true;
  checkBtn.textContent = 'Submitted ✓';
  renderFile(currentFile);

  huntxAddSubmission({
    round: 'debug',
    score,
    maxScore: 100,
    detail: `${correct} correct, ${wrong} wrong, ${totalBugs} known bugs`
  });
});

// timer
const totalSeconds = huntxLoad().rounds.debug.timeLimitMin * 60;
let secondsLeft = totalSeconds;
const timerEl = document.getElementById('timer');
const timerFillEl = document.getElementById('timer-fill');
timerEl.textContent = `${String(Math.floor(secondsLeft/60)).padStart(2,'0')}:${String(secondsLeft%60).padStart(2,'0')}`;
setInterval(() => {
  if (secondsLeft <= 0) return;
  secondsLeft--;
  const m = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const s = String(secondsLeft % 60).padStart(2, '0');
  timerEl.textContent = `${m}:${s}`;
  if (timerFillEl) timerFillEl.style.width = Math.max(0, (secondsLeft / totalSeconds) * 100) + '%';
  if (secondsLeft <= 300) timerEl.classList.add('warn');
}, 1000);

renderFile(currentFile);
}
