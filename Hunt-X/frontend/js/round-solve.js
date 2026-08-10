const SOLVE_LANGUAGES = {
  C: { mode: 'text/x-csrc', code: '' },
  Cpp: { mode: 'text/x-c++src', code: '' },
  Java: { mode: 'text/x-java', code: '' },
  Python: { mode: 'python', code: '' },
  JavaScript: { mode: 'javascript', code: '' }
};

function initCompilerRound(languages, round, inputValue) {
  const language = document.getElementById('language-selector');
  const source = document.getElementById('code-editor');
  const input = document.getElementById('custom-input');
  const run = document.getElementById('run-btn');
  const submit = document.getElementById('submit-btn');
  const output = document.getElementById('console-output');
  const meta = document.getElementById('console-meta');
  const status = document.getElementById('run-status');
  const results = document.getElementById('test-results');
  if (!language || !source || !input || !run || !submit) return;
  input.value = inputValue;
  const editor = CodeMirror.fromTextArea(source, { lineNumbers: true, mode: languages[language.value].mode, theme: 'dracula', indentUnit: 2, tabSize: 2 });
  editor.setValue(languages[language.value].code);
  const drafts = {};
  let currentLanguage = language.value;
  language.addEventListener('change', () => { drafts[currentLanguage] = editor.getValue(); currentLanguage = language.value; editor.setOption('mode', languages[currentLanguage].mode); editor.setValue(drafts[currentLanguage] || languages[currentLanguage].code); });
  const setBusy = (busy, message) => { run.disabled = submit.disabled = busy; if (busy) { if (status) status.textContent = message; meta.textContent = message; output.textContent = 'Please wait…'; } };

  async function execute(isSubmit) {
    setBusy(true, isSubmit ? 'Grading submission…' : 'Compiling and running…');
    if (isSubmit && results) results.innerHTML = '';
    try {
      if (isSubmit) {
        const response = await fetch('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ round, lang: language.value, code: editor.getValue() }) });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) { if (status) status.textContent = 'Grading error'; meta.textContent = 'Grading error'; output.textContent = result.error || 'The grading service returned an unknown error.'; return; }
        if (status) status.textContent = `Graded: ${result.score} / ${result.maxScore} pts`;
        meta.textContent = `Graded: ${result.score} / ${result.maxScore} pts`;
        output.textContent = `${result.passed}/${result.total} hidden tests passed.`;
        huntxRenderResults(results, result);
      } else {
        const response = await fetch('/api/run', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ round, code: editor.getValue(), lang: language.value, input: input.value }) });
        const result = await response.json().catch(() => ({}));
        const duration = Number.isFinite(result.executionTime) ? ` · ${result.executionTime} ms` : '';
        if (!response.ok || result.status === 'error') { const kind = result.errorType === 'compilation' ? 'Compilation error' : 'Runtime error'; if (status) status.textContent = `${kind}${duration}`; meta.textContent = `${kind}${duration}`; output.textContent = result.error || 'The execution service returned an unknown error.'; return; }
        if (status) status.textContent = `Execution completed${duration}`; meta.textContent = `Success${duration}`; output.textContent = result.output || 'Execution completed with no output.';
      }
    } catch (error) { if (status) status.textContent = 'Connection error'; meta.textContent = 'Connection error'; output.textContent = `Could not reach the server. Start the backend and try again.\n\n${error.message}`; }
    finally { setBusy(false); }
  }
  run.addEventListener('click', () => execute(false));
  submit.addEventListener('click', () => execute(true));
}

initCompilerRound(SOLVE_LANGUAGES, 'solve', 'Rahul\n350');

huntxInitRoundGate('solve');
