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
const gradeScoreEl = document.getElementById('grade-score');
const testResultsEl = document.getElementById('test-results');

if (submitBtn) submitBtn.addEventListener('click', async () => {
  submitBtn.disabled = true;
  gradeScoreEl.textContent = 'Grading…';
  if (testResultsEl) testResultsEl.innerHTML = '';
  try {
    const response = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ round: 'build', code: editor.value })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      gradeScoreEl.textContent = result.error || 'Grading service returned an unknown error.';
      gradeScoreEl.style.color = 'var(--debug)';
      return;
    }
    gradeScoreEl.textContent = `Score: ${result.score} / ${result.maxScore} pts`;
    gradeScoreEl.style.color = result.score > 100 ? 'var(--solve)' : result.score > 50 ? 'var(--signal)' : 'var(--debug)';
    if (typeof huntxRenderResults === 'function') huntxRenderResults(testResultsEl, result);
  } catch (error) {
    gradeScoreEl.textContent = `Could not reach the server: ${error.message}`;
    gradeScoreEl.style.color = 'var(--debug)';
  } finally {
    submitBtn.disabled = false;
  }
});

huntxInitRoundGate('build');
