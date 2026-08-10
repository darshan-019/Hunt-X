const DEBUG_LANGUAGES = {
  C: {
    mode: 'text/x-csrc',
    code: `#include <stdio.h>

int main() {

    int maths = 78;
    int physics = 85;
    int programming = 92;
    int english = 74;

    int total;
    float percentage;

    total = maths + physics * programming - english;

    percentage = total / 500 * 100;

    printf("Total Marks: %d\\n", total);
    printf("Percentage: %.2f%%\\n", percentage);

    if (percentage >= 60)
        printf("Grade: B\\n");
    else if (percentage >= 75)
        printf("Grade: A\\n");
    else if (percentage >= 90)
        printf("Grade: A+\\n");
    else
        printf("Grade: C\\n");

    return 0;
}`
  },

  Cpp: {
    mode: 'text/x-c++src',
    code: `#include <iostream>
using namespace std;

int main() {

    int maths = 78;
    int physics = 85;
    int programming = 92;
    int english = 74;

    int total;
    float percentage;

    total = maths + physics * programming - english;

    percentage = total / 500 * 100;

    cout << "Total Marks: " << total << endl;
    cout << "Percentage: " << percentage << "%" << endl;

    if (percentage >= 60) {
        cout << "Grade: B" << endl;
    }
    else if (percentage >= 75) {
        cout << "Grade: A" << endl;
    }
    else if (percentage >= 90) {
        cout << "Grade: A+" << endl;
    }
    else {
        cout << "Grade: C" << endl;
    }

    return 0;
}`
  },

  Java: {
    mode: 'text/x-java',
    code: `public class Main {

    public static void main(String[] args) {

        int maths = 78;
        int physics = 85;
        int programming = 92;
        int english = 74;

        int total;
        float percentage;

        total = maths + physics * programming - english;

        percentage = total / 500 * 100;

        System.out.println("Total Marks: " + total);
        System.out.printf("Percentage: %.2f%%\\n", percentage);

        if (percentage >= 60) {
            System.out.println("Grade: B");
        }
        else if (percentage >= 75) {
            System.out.println("Grade: A");
        }
        else if (percentage >= 90) {
            System.out.println("Grade: A+");
        }
        else {
            System.out.println("Grade: C");
        }
    }
}`
  },

  Python: {
    mode: 'python',
    code: `maths = 78
physics = 85
programming = 92
english = 74

total = maths + physics * programming - english

percentage = total / 500 * 100

print("Total Marks:", total)
print(f"Percentage: {percentage:.2f}%")

if percentage >= 60:
    print("Grade: B")
elif percentage >= 75:
    print("Grade: A")
elif percentage >= 90:
    print("Grade: A+")
else:
    print("Grade: C")`
  },

  JavaScript: {
    mode: 'javascript',
    code: `const maths = 78;
const physics = 85;
const programming = 92;
const english = 74;

let total;
let percentage;

total = maths + physics * programming - english;

percentage = Math.floor(total / 500 * 100);

console.log("Total Marks: " + total);
console.log("Percentage: " + percentage.toFixed(2) + "%");

if (percentage >= 60) {
    console.log("Grade: B");
}
else if (percentage >= 75) {
    console.log("Grade: A");
}
else if (percentage >= 90) {
    console.log("Grade: A+");
}
else {
    console.log("Grade: C");
}`
  }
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
initCompilerRound(DEBUG_LANGUAGES, 'debug', '');

huntxInitRoundGate('debug');
