// In-memory only, by design: a round's clock starts the moment its unlock
// code is entered and never resets on its own — including across page
// reloads/revisits, since the state lives here, not in the browser. The
// only thing that resets it is restarting the server (fresh process,
// fresh state), which matches "clean slate before the competition".
const problems = require('../data/problems.json');

const GATED_ROUNDS = ['debug', 'build', 'solve'];

const state = {};
for (const round of GATED_ROUNDS) state[round] = { startedAt: null };

function getStatus(round) {
  const config = problems[round];
  if (!config) return null;
  const { startedAt } = state[round];
  const { timeLimitMin } = config;
  if (!startedAt) {
    return { round, started: false, startedAt: null, timeLimitMin, remainingSeconds: timeLimitMin * 60 };
  }
  const elapsedSeconds = Math.floor((Date.now() - startedAt) / 1000);
  const remainingSeconds = Math.max(0, timeLimitMin * 60 - elapsedSeconds);
  return { round, started: true, startedAt, timeLimitMin, remainingSeconds };
}

// Idempotent: once a round has started, calling this again just returns its
// current status (correct code or not) — the clock is never restarted.
function startRound(round, code) {
  const config = problems[round];
  if (!config) return { error: 'Unknown round.' };
  if (!state[round].startedAt) {
    if (code !== config.unlockCode) return { error: 'Incorrect code.' };
    state[round].startedAt = Date.now();
  }
  return getStatus(round);
}

function isRoundOpen(round) {
  const status = getStatus(round);
  return !!status && status.started && status.remainingSeconds > 0;
}

// Organizer-only escape hatch: re-locks every round (clears startedAt) without
// restarting the server, so a live round can be restarted for everyone if
// something goes wrong. Gated by its own admin code, separate from the
// per-round unlock codes.
function resetAll(code) {
  if (code !== problems.adminResetCode) return { error: 'Incorrect code.' };
  for (const round of GATED_ROUNDS) state[round].startedAt = null;
  return { reset: true, rounds: GATED_ROUNDS.map(getStatus) };
}

module.exports = { getStatus, startRound, isRoundOpen, resetAll, GATED_ROUNDS };
