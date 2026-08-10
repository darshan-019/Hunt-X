const problems = require('../data/problems.json');
const { runCode } = require('./runCode');

async function gradeDebug(lang, code) {
  const { maxScore, hiddenTests } = problems.debug;
  const results = [];
  for (let i = 0; i < hiddenTests.length; i++) {
    const test = hiddenTests[i];
    const run = await runCode({ lang, code, input: test.input });
    const actual = run.status === 'success' ? (run.output || '').replace(/\r\n/g, '\n').trim() : null;
    const pass = actual === test.expect;
    results.push({ index: i + 1, pass, error: run.status === 'error' ? run.error : undefined });
  }
  const passed = results.filter((r) => r.pass).length;
  const score = Math.round((passed / hiddenTests.length) * maxScore);
  return { score, maxScore, passed, total: hiddenTests.length, results };
}

async function gradeSolve(lang, code) {
  const { maxScore, hiddenTests } = problems.solve;
  const results = [];
  for (let i = 0; i < hiddenTests.length; i++) {
    const test = hiddenTests[i];
    const input = `${test.nums.length}\n${test.nums.join(' ')}\n${test.target}`;
    const run = await runCode({ lang, code, input });
    const actual = run.status === 'success' ? (run.output || '').trim() : null;
    const expect = test.expect.join(' ');
    const pass = actual === expect;
    const entry = { index: i + 1, pass };
    if (test.public) {
      entry.input = input;
      entry.expect = expect;
      entry.actual = actual;
    }
    if (run.status === 'error') entry.error = run.error;
    results.push(entry);
  }
  const passed = results.filter((r) => r.pass).length;
  const score = Math.round((passed / hiddenTests.length) * maxScore);
  return { score, maxScore, passed, total: hiddenTests.length, results };
}

function gradeBuild(html) {
  const { maxScore, checklist } = problems.build;
  const normalized = (typeof html === 'string' ? html : '').replace(/\s+/g, '').toLowerCase();
  const results = checklist.map((item) => ({
    label: item.label,
    pass: normalized.includes(item.needle.replace(/\s+/g, '').toLowerCase())
  }));
  const passed = results.filter((r) => r.pass).length;
  const score = Math.round((passed / checklist.length) * maxScore);
  return { score, maxScore, passed, total: checklist.length, results };
}

module.exports = { gradeDebug, gradeSolve, gradeBuild };
