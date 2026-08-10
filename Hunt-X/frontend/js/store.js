// ============ store.js — shared client-side data layer ============
// Round metadata only (labels, time limits, blurbs) plus the Build round's
// reference/starter HTML — all display content, nothing that grading
// depends on. The answer keys (debug hidden tests, solve hidden tests, the
// build checklist) live server-side in backend/data/problems.json and are
// never sent to the client; grading happens via POST /api/submit.

const HUNTX_STORE_KEY = 'huntx_store_v1';

const HUNTX_DEFAULTS = {
  rounds: {
    prompt: {
      key: 'prompt', label: 'Prompt Engineering', icon: '✍️', color: 'prompt',
      timeLimitMin: 15, maxPts: 50,
      blurb: "Convert briefs into clear, testable AI prompts with precision and clarity."
    },
    debug: {
      key: 'debug', label: 'Debugging Challenge', icon: '🐞', color: 'debug',
      timeLimitMin: 20, maxPts: 100,
      blurb: "Hunt down bugs in broken code under a ticking clock. Precision and speed decide the winner."
    },
    build: {
      key: 'build', label: 'Frontend Development', icon: '🎨', color: 'build',
      timeLimitMin: 20, maxPts: 150,
      blurb: "Recreate a pixel-accurate, responsive UI from a reference design with live preview grading."
    },
    solve: {
      key: 'solve', label: 'Final Problem Solving', icon: '🧠', color: 'solve',
      timeLimitMin: 25, maxPts: 200,
      blurb: "A LeetCode-style algorithmic gauntlet with hidden test cases and real-time scoring."
    }
  },

  content: {
    build: {
      referenceHtml: `
<html><head><style>
  body{ margin:0; font-family: -apple-system, sans-serif; background:#f4f1ea; display:flex; align-items:center; justify-content:center; height:100vh; }
  .card{ width:260px; background:#fff; border-radius:14px; box-shadow:0 12px 30px rgba(0,0,0,0.12); padding:28px; text-align:center; }
  .badge{ display:inline-block; background:#FFB020; color:#1a1a1a; font-size:11px; font-weight:700; padding:4px 10px; border-radius:999px; margin-bottom:14px; letter-spacing:0.05em; text-transform:uppercase; }
  h2{ margin:0 0 6px; font-size:20px; color:#111; }
  p{ margin:0 0 18px; color:#666; font-size:13px; }
  .price{ font-size:34px; font-weight:800; color:#111; margin-bottom:18px; }
  .price span{ font-size:14px; color:#999; font-weight:500; }
  button{ width:100%; padding:12px; background:#111; color:#fff; border:none; border-radius:8px; font-weight:700; cursor:pointer; }
</style></head>
<body>
  <div class="card">
    <span class="badge">Most Popular</span>
    <h2>Pro Plan</h2>
    <p>For growing teams</p>
    <div class="price">$29<span>/mo</span></div>
    <button>Choose Plan</button>
  </div>
</body></html>`,
      starterHtml: `<div class="card">
  <div class="badge"></div>
  <div class="price">
    $ <span></span>
  </div>
  <button></button>
</div>

<style>
  body{
    margin:0;
    font-family:-apple-system, sans-serif;
    background:#f4f1ea;
    display:flex;
    align-items:center;
    justify-content:center;
    height:100vh;
  }

  .card{
    width:260px;
    background:#fff;
    border-radius:14px;
    box-shadow:0 12px 30px rgba(0,0,0,0.12);
    padding:28px;
    text-align:center;
  }

  .badge{
    display:inline-block;
    background:#FFB020;
    color:#1a1a1a;
    font-size:11px;
    font-weight:700;
    padding:4px 10px;
    border-radius:999px;
    margin-bottom:14px;
    letter-spacing:0.05em;
    text-transform:uppercase;
  }

  h2{
    margin:0 0 6px;
    font-size:20px;
    color:#111;
  }

  p{
    margin:0 0 18px;
    color:#666;
    font-size:13px;
  }

  .price{
    font-size:34px;
    font-weight:800;
    color:#111;
    margin-bottom:18px;
  }

  .price span{
    font-size:14px;
    color:#999;
    font-weight:500;
  }

  button{
    width:100%;
    padding:12px;
    background:#111;
    color:#fff;
    border:none;
    border-radius:8px;
    font-weight:700;
    cursor:pointer;
  }
</style>`
    }
  }
};

function huntxClone(obj) {
  return typeof structuredClone === 'function' ? structuredClone(obj) : JSON.parse(JSON.stringify(obj));
}

function huntxLoad() {
  let parsed = null;
  try {
    const raw = localStorage.getItem(HUNTX_STORE_KEY);
    if (raw) parsed = JSON.parse(raw);
  } catch (e) { parsed = null; }
  const base = huntxClone(HUNTX_DEFAULTS);
  if (!parsed) return base;
  // shallow-merge so older saved data survives schema additions
  // content.build is never written by the app (no huntxSave caller for it) —
  // always use the code's current defaults so edits here can't be shadowed
  // by a stale value left in a browser's localStorage from an earlier version.
  return {
    ...base, ...parsed,
    rounds: { ...base.rounds, ...(parsed.rounds || {}) },
    content: base.content
  };
}

function huntxSave(data) {
  localStorage.setItem(HUNTX_STORE_KEY, JSON.stringify(data));
}
