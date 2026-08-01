const SOLVE_LANGUAGES = {
  C: { mode: 'text/x-csrc', code: '#include <stdio.h>\n\nint main(void) {\n  int n, target, nums[10000];\n  scanf("%d", &n);\n  for (int i = 0; i < n; i++) scanf("%d", &nums[i]);\n  scanf("%d", &target);\n  for (int i = 0; i < n; i++) for (int j = i + 1; j < n; j++) if (nums[i] + nums[j] == target) { printf("%d %d\\n", i, j); return 0; }\n  return 0;\n}' },
  Cpp: { mode: 'text/x-c++src', code: '#include <iostream>\n#include <vector>\n#include <unordered_map>\nusing namespace std;\n\nint main() {\n  int n, target; cin >> n;\n  vector<int> nums(n);\n  for (int &x : nums) cin >> x;\n  cin >> target;\n  unordered_map<int, int> seen;\n  for (int i = 0; i < n; i++) {\n    int need = target - nums[i];\n    if (seen.count(need)) { cout << seen[need] << " " << i << "\\n"; return 0; }\n    seen[nums[i]] = i;\n  }\n}' },
  Java: { mode: 'text/x-java', code: 'import java.util.*;\n\nclass Main {\n  public static void main(String[] args) {\n    Scanner in = new Scanner(System.in);\n    int n = in.nextInt();\n    int[] nums = new int[n];\n    for (int i = 0; i < n; i++) nums[i] = in.nextInt();\n    int target = in.nextInt();\n    Map<Integer, Integer> seen = new HashMap<>();\n    for (int i = 0; i < n; i++) {\n      int need = target - nums[i];\n      if (seen.containsKey(need)) { System.out.println(seen.get(need) + " " + i); return; }\n      seen.put(nums[i], i);\n    }\n  }\n}' },
  Python: { mode: 'python', code: 'n = int(input())\nnums = list(map(int, input().split()))\ntarget = int(input())\n\nseen = {}\nfor i, value in enumerate(nums):\n    need = target - value\n    if need in seen:\n        print(seen[need], i)\n        break\n    seen[value] = i' },
  JavaScript: { mode: 'javascript', code: "const fs = require('fs');\nconst data = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst n = data[0], nums = data.slice(1, n + 1), target = data[n + 1];\nconst seen = new Map();\nfor (let i = 0; i < nums.length; i++) {\n  const need = target - nums[i];\n  if (seen.has(need)) { console.log(seen.get(need), i); break; }\n  seen.set(nums[i], i);\n}" }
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
  if (!language || !source || !input || !run || !submit) return;
  input.value = inputValue;
  const editor = CodeMirror.fromTextArea(source, { lineNumbers: true, mode: languages[language.value].mode, theme: 'dracula', indentUnit: 2, tabSize: 2 });
  editor.setValue(languages[language.value].code);
  const drafts = {};
  let currentLanguage = language.value;
  language.addEventListener('change', () => { drafts[currentLanguage] = editor.getValue(); currentLanguage = language.value; editor.setOption('mode', languages[currentLanguage].mode); editor.setValue(drafts[currentLanguage] || languages[currentLanguage].code); });
  const setBusy = (busy, message) => { run.disabled = submit.disabled = busy; if (busy) { if (status) status.textContent = message; meta.textContent = message; output.textContent = 'Please wait…'; } };
  async function execute(isSubmit) {
    setBusy(true, isSubmit ? 'Submitting…' : 'Compiling and running…');
    try {
      const response = await fetch('/compile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: editor.getValue(), lang: language.value, input: input.value }) });
      const result = await response.json().catch(() => ({}));
      const duration = Number.isFinite(result.executionTime) ? ` · ${result.executionTime} ms` : '';
      if (!response.ok || result.status === 'error') { const kind = result.errorType === 'compilation' ? 'Compilation error' : 'Runtime error'; if (status) status.textContent = `${kind}${duration}`; meta.textContent = `${kind}${duration}`; output.textContent = result.error || 'The execution service returned an unknown error.'; return; }
      if (status) status.textContent = `Execution completed${duration}`; meta.textContent = `Success${duration}`; output.textContent = result.output || 'Execution completed with no output.';
      if (isSubmit && typeof huntxAddSubmission === 'function') huntxAddSubmission({ round, score: 0, maxScore: round === 'solve' ? 200 : 100, detail: 'Submitted for execution.' });
    } catch (error) { if (status) status.textContent = 'Connection error'; meta.textContent = 'Connection error'; output.textContent = `Could not reach the compiler service. Start server.js and try again.\n\n${error.message}`; }
    finally { setBusy(false); }
  }
  run.addEventListener('click', () => execute(false));
  submit.addEventListener('click', () => execute(true));
}

initCompilerRound(SOLVE_LANGUAGES, 'solve', '4\n2 7 11 15\n9');

// Timer for solve round
(() => {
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
})();
