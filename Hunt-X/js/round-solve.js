// common behaviors (navigation, active link) moved to common.js

// ============ round-solve.html — page-specific script ============
const solveContent = huntxLoad().content.solve;

const editor = document.getElementById('code-editor');
if (editor) editor.value = solveContent.starterCode;

const TESTS = solveContent.tests;

function arraysMatchAsPair(result, expect, nums, target){
  if (!Array.isArray(result) || result.length !== 2) return false;
  const [a,b] = result;
  if (a === b) return false;
  if (typeof a !== 'number' || typeof b !== 'number') return false;
  if (nums[a] === undefined || nums[b] === undefined) return false;
  return nums[a] + nums[b] === target;
}

const runBtn = document.getElementById('run-btn');

if (runBtn) runBtn.addEventListener('click', () => {
  const resultsBox = document.getElementById('test-results');
  if (resultsBox) {
    resultsBox.style.display = 'block';
    resultsBox.innerHTML = '<span class="bl"></span><span class="br"></span>';
  }
  const wrap = document.createElement('div');
  wrap.className = 'tests';

  let passCount = 0;
  let userFn;
  let compileError = null;

    try {
      const src = editor ? editor.value : '';
      userFn = new Function(`${src}\nreturn pairSum;`)();
      if (typeof userFn !== 'function') throw new Error('pairSum is not defined as a function.');
    } catch (err) {
      compileError = err.message;
    }

  TESTS.forEach((t, i) => {
    const row = document.createElement('div');
    let pass = false, detail = '';
    if (compileError) {
      detail = 'Compile error: ' + compileError;
    } else {
      try {
        const result = userFn(t.nums.slice(), t.target);
        pass = arraysMatchAsPair(result, t.expect, t.nums, t.target);
        detail = `Input: [${t.nums.join(',')}], target=${t.target} → Got: ${JSON.stringify(result)}`;
      } catch (err) {
        detail = 'Runtime error: ' + err.message;
      }
    }
    if (pass) passCount++;
    row.className = 'test-row ' + (pass ? 'pass' : 'fail');
    row.innerHTML = `<div><div>Test ${i+1}</div><div class="test-detail">${detail}</div></div><span class="test-status ${pass ? 'pass' : 'fail'}">${pass ? 'PASS' : 'FAIL'}</span>`;
    wrap.appendChild(row);
  });

  if (resultsBox) resultsBox.appendChild(wrap);
  const passCountEl = document.getElementById('pass-count');
  if (passCountEl) passCountEl.textContent = `${passCount} / ${TESTS.length}`;
  const score = Math.round((passCount / TESTS.length) * 200);
  const runStatusEl = document.getElementById('run-status');
  if (runStatusEl) runStatusEl.textContent = compileError
    ? 'Compile error — see results below'
    : `${passCount}/${TESTS.length} passed · ${score}/200 pts`;
  if (runStatusEl) runStatusEl.style.color = passCount === TESTS.length ? 'var(--solve)' : 'var(--mist)';

  huntxAddSubmission({
    round: 'solve',
    score,
    maxScore: 200,
    detail: compileError ? `Compile error: ${compileError}` : `${passCount}/${TESTS.length} tests passed`
  });
});

const totalSeconds = huntxLoad().rounds.solve.timeLimitMin * 60;
let secondsLeft = totalSeconds;
const timerEl = document.getElementById('timer');
const timerFillEl = document.getElementById('timer-fill');
if (timerEl) {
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
}
