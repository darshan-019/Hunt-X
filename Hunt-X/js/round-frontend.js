// common behaviors (navigation, active link) moved to common.js

// ============ round-frontend.html — page-specific script ============
const buildContent = huntxLoad().content.build;

const refFrame = document.getElementById('ref-frame');
if (refFrame) refFrame.srcdoc = buildContent.referenceHtml;

const editor = document.getElementById('code-editor');
const preview = document.getElementById('preview-frame');
const charCount = document.getElementById('char-count');

function updatePreview(){
  if (!editor) return;
  if (preview) preview.srcdoc = editor.value;
  if (charCount) charCount.textContent = editor.value.length + ' chars';
}
if (editor) {
  editor.value = buildContent.starterHtml;
  editor.addEventListener('input', updatePreview);
  updatePreview();
}

const submitBtn = document.getElementById('submit-btn');

if (submitBtn) submitBtn.addEventListener('click', () => {
  // simulated pixel-accuracy grading: whitespace-stripped substring checks
  const normalized = editor.value.replace(/\s+/g, '').toLowerCase();
  const checklist = buildContent.checklist;
  const hits = checklist.filter(c => normalized.includes(c.needle.replace(/\s+/g, '').toLowerCase()));
  const score = Math.round((hits.length / checklist.length) * 150);
  document.getElementById('grade-score').textContent = `Simulated score: ${score} / 150 pts`;
  document.getElementById('grade-score').style.color = score > 100 ? 'var(--solve)' : score > 50 ? 'var(--signal)' : 'var(--debug)';

  huntxAddSubmission({
    round: 'build',
    score,
    maxScore: 150,
    detail: `${hits.length}/${checklist.length} checklist items matched (${hits.map(h => h.label).join(', ') || 'none'})`
  });
});

const totalSeconds = huntxLoad().rounds.build.timeLimitMin * 60;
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
