const DEBUG_LANGUAGES = {
  C: { mode: 'text/x-csrc', code: '#include <stdio.h>\n\nint main(void) {\n  int n, value, total = 0;\n  scanf("%d", &n);\n  for (int i = 0; i <= n; i++) {\n    scanf("%d", &value);\n    total += value;\n  }\n  printf("%d\\n", total);\n  return 0;\n}' },
  Cpp: { mode: 'text/x-c++src', code: '#include <iostream>\nusing namespace std;\n\nint main() {\n  int n, value, total = 0;\n  cin >> n;\n  for (int i = 0; i <= n; i++) {\n    cin >> value;\n    total += value;\n  }\n  cout << total << "\\n";\n}' },
  Java: { mode: 'text/x-java', code: 'import java.util.*;\n\nclass Main {\n  public static void main(String[] args) {\n    Scanner in = new Scanner(System.in);\n    int n = in.nextInt(), total = 0;\n    for (int i = 0; i <= n; i++) total += in.nextInt();\n    System.out.println(total);\n  }\n}' },
  Python: { mode: 'python', code: 'n = int(input())\nvalues = list(map(int, input().split()))\ntotal = 0\nfor i in range(n + 1):\n    total += values[i]\nprint(total)' },
  JavaScript: { mode: 'javascript', code: "const fs = require('fs');\nconst data = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst n = data[0];\nlet total = 0;\nfor (let i = 1; i <= n + 1; i++) total += data[i];\nconsole.log(total);" }
};

function initCompilerRound(languages, round, inputValue) {
  const language = document.getElementById('language-selector'), source = document.getElementById('code-editor'), input = document.getElementById('custom-input'), run = document.getElementById('run-btn'), submit = document.getElementById('submit-btn'), output = document.getElementById('console-output'), meta = document.getElementById('console-meta');
  const results = document.getElementById('test-results');
  if (!language || !source || !input || !run || !submit) return;
  input.value = inputValue;
  const editor = CodeMirror.fromTextArea(source, { lineNumbers: true, mode: languages[language.value].mode, theme: 'dracula', indentUnit: 2, tabSize: 2 });
  editor.setValue(languages[language.value].code);
  const drafts = {}; let currentLanguage = language.value;
  language.addEventListener('change', () => { drafts[currentLanguage] = editor.getValue(); currentLanguage = language.value; editor.setOption('mode', languages[currentLanguage].mode); editor.setValue(drafts[currentLanguage] || languages[currentLanguage].code); });

  async function run_(isSubmit) {
    run.disabled = submit.disabled = true;
    meta.textContent = isSubmit ? 'Grading submission…' : 'Compiling and running…';
    output.textContent = 'Please wait…';
    if (isSubmit && results) results.innerHTML = '';
    try {
      if (isSubmit) {
        const response = await fetch('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ round, lang: language.value, code: editor.getValue() }) });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) { meta.textContent = 'Grading error'; output.textContent = result.error || 'The grading service returned an unknown error.'; return; }
        meta.textContent = `Graded: ${result.score} / ${result.maxScore} pts`;
        output.textContent = `${result.passed}/${result.total} hidden tests passed.`;
        huntxRenderResults(results, result);
      } else {
        const response = await fetch('/api/run', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ round, code: editor.getValue(), lang: language.value, input: input.value }) });
        const result = await response.json().catch(() => ({}));
        const duration = Number.isFinite(result.executionTime) ? ` · ${result.executionTime} ms` : '';
        if (!response.ok || result.status === 'error') { meta.textContent = `${result.errorType === 'compilation' ? 'Compilation error' : 'Runtime error'}${duration}`; output.textContent = result.error || 'The execution service returned an unknown error.'; return; }
        meta.textContent = `Success${duration}`; output.textContent = result.output || 'Execution completed with no output.';
      }
    } catch (error) { meta.textContent = 'Connection error'; output.textContent = `Could not reach the server. Start the backend and try again.\n\n${error.message}`; }
    finally { run.disabled = submit.disabled = false; }
  }
  run.addEventListener('click', () => run_(false)); submit.addEventListener('click', () => run_(true));
}
initCompilerRound(DEBUG_LANGUAGES, 'debug', '4\n2 7 11 15');

huntxInitRoundGate('debug');
