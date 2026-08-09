// Anchor relative paths (compilex's internal `./temp`, cleanup-temp's default
// tempDir) to this directory regardless of how/where the process is launched.
process.chdir(__dirname);

const express = require('express');
const path = require('path');
const bodyP = require('body-parser');

const { ensureToolchainsOnPath } = require('./lib/toolchainPath');
ensureToolchainsOnPath();

const { runCode, SUPPORTED_LANGUAGES } = require('./lib/runCode');
const { gradeDebug, gradeSolve, gradeBuild } = require('./lib/grading');
const { addSubmission, listSubmissions } = require('./lib/db');
const { getStatus, startRound, isRoundOpen, resetAll, GATED_ROUNDS } = require('./lib/roundState');

const app = express();
const PORT = process.env.PORT || 8000;
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');

// Start automatic cleanup of compilex's temp files (default: 30min age, every 10min)
const cleanup = require('./cleanup-temp');
cleanup.start({ tempDir: path.join(__dirname, 'temp') });

app.use(bodyP.json({ limit: '256kb' }));
app.use(express.static(FRONTEND_DIR));

app.get('/', function (req, res) {
  res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
});

// Round gate: a round's clock starts the moment its unlock code is entered
// and lives only in server memory — it does not reset on page reload/revisit,
// only on server restart. See lib/roundState.js.
app.get('/api/rounds/:round/status', function (req, res) {
  const status = getStatus(req.params.round);
  if (!status) return res.status(404).send({ error: 'Unknown round.' });
  res.send(status);
});

app.post('/api/rounds/:round/start', function (req, res) {
  const { code } = req.body || {};
  const result = startRound(req.params.round, code);
  if (result.error) return res.status(403).send(result);
  res.send(result);
});

// Organizer escape hatch: re-locks every round for everyone, without
// restarting the server. Gated by its own admin code (see problems.json).
app.post('/api/rounds/reset', function (req, res) {
  const { code } = req.body || {};
  const result = resetAll(code);
  if (result.error) return res.status(403).send(result);
  res.send(result);
});

// Run: arbitrary code + arbitrary input, execute, return output. No grading, no persistence.
app.post('/api/run', async function (req, res) {
  const { code, input = '', lang, round } = req.body || {};
  if (round && GATED_ROUNDS.includes(round) && !isRoundOpen(round)) {
    return res.status(403).send({ status: 'error', error: 'This round is not open — enter the round code to start it, or time may have run out.' });
  }
  const result = await runCode({ lang, code, input });
  res.status(result.status === 'error' && !SUPPORTED_LANGUAGES.has(lang) ? 400 : 200).send(result);
});

// Submit: graded, persisted. The client cannot supply its own score — the
// server always recomputes it from the submitted code.
app.post('/api/submit', async function (req, res) {
  const { round, lang, code } = req.body || {};

  if (!GATED_ROUNDS.includes(round)) {
    return res.status(400).send({ error: 'Unknown round.' });
  }
  if (!isRoundOpen(round)) {
    return res.status(403).send({ error: 'This round is not open — enter the round code to start it, or time may have run out.' });
  }

  try {
    let graded;
    if (round === 'debug') {
      if (!SUPPORTED_LANGUAGES.has(lang)) return res.status(400).send({ error: 'Unsupported language selected.' });
      graded = await gradeDebug(lang, code);
    } else if (round === 'solve') {
      if (!SUPPORTED_LANGUAGES.has(lang)) return res.status(400).send({ error: 'Unsupported language selected.' });
      graded = await gradeSolve(lang, code);
    } else if (round === 'build') {
      graded = gradeBuild(code);
    }

    const record = addSubmission({
      round,
      lang: lang || null,
      score: graded.score,
      maxScore: graded.maxScore,
      passed: graded.passed,
      total: graded.total
    });

    res.send({ ...graded, submissionId: record.id, ts: record.ts });
  } catch (e) {
    console.error('Submit endpoint error:', e);
    res.status(500).send({ error: 'Internal server error while grading the submission.' });
  }
});

app.get('/api/submissions', function (req, res) {
  res.send(listSubmissions());
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
