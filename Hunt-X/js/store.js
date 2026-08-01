// ============ store.js — shared client-side data layer ============
// localStorage in this browser only. Round definitions and challenge
// content live here and are read by rounds.html and the three round
// pages so the whole prototype behaves like one connected app.
// All rounds are open by default — there is no lock/unlock state.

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
    debug: {
      files: {
        cart: {
          label: "cart.js",
          bugs: [3, 7],
          lines: [
            "function calculateTotal(items) {",
            "  let total = 0;",
            "  for (let i = 0; i <= items.length; i++) {",
            "    total += items[i].price * items[i].qty;",
            "  }",
            "  const discount = total > 100 ? 0.1 : 0;",
            "  return total + (total * discount);",
            "}"
          ],
          explain: {
            3: "Off-by-one: `i <= items.length` reads past the end of the array. Should be `i < items.length`.",
            7: "Discount should reduce the total, not increase it: `total - (total * discount)`."
          }
        },
        auth: {
          label: "auth.js",
          bugs: [2, 6],
          lines: [
            "function isValidLogin(user, password) {",
            "  if (user.password = password) {",
            "    return true;",
            "  }",
            "  const attempts = user.failedAttempts || 0;",
            "  if (attempts < 5) {",
            "    return false;",
            "  }",
            "  return { locked: true };",
            "}"
          ],
          explain: {
            2: "Assignment `=` instead of comparison `===`. This always evaluates truthy and never actually checks the password.",
            6: "Logic is inverted: fewer than 5 attempts should allow a retry, not immediately return false."
          }
        },
        utils: {
          label: "utils.js",
          bugs: [4],
          lines: [
            "function unique(arr) {",
            "  const seen = new Set();",
            "  return arr.filter(item => {",
            "    if (seen.has(item)) return true;",
            "    seen.add(item);",
            "    return false;",
            "  });",
            "}"
          ],
          explain: {
            4: "Condition is backwards — items already seen should be filtered OUT (`return false`), not kept."
          }
        }
      }
    },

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
  <span class="badge">Most Popular</span>
  <h2>Pro Plan</h2>
  <p>For growing teams</p>
  <div class="price">$29<span>/mo</span></div>
  <button>Choose Plan</button>
</div>

<style>
  body{ margin:0; font-family: sans-serif; background:#f4f1ea; display:flex; align-items:center; justify-content:center; height:100vh; }
  /* recreate the reference design's styles here */

</style>`,
      // Simple grading checklist. Matching is whitespace-stripped substring search
      // (so "display: flex" and "display:flex" both match "display:flex").
      checklist: [
        { label: 'Uses flexbox', needle: 'display:flex' },
        { label: 'Rounded corners', needle: 'border-radius' },
        { label: 'Drop shadow', needle: 'box-shadow' },
        { label: 'Badge element present', needle: 'badge' },
        { label: 'Button element present', needle: '<button' }
      ]
    },

    solve: {
      starterCode: `function pairSum(nums, target) {
  // your code here

}`,
      tests: [
        { nums: [2, 7, 11, 15], target: 9, expect: [0, 1] },
        { nums: [3, 2, 4], target: 6, expect: [1, 2] },
        { nums: [3, 3], target: 6, expect: [0, 1] },
        { nums: [1, 5, 3, 9, 2], target: 11, expect: [1, 3] },
        { nums: [-3, 4, 3, 90], target: 0, expect: [0, 2] }
      ]
    }
  },

  submissions: []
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
  return {
    ...base, ...parsed,
    rounds: { ...base.rounds, ...(parsed.rounds || {}) },
    content: {
      debug: { ...base.content.debug, ...(parsed.content && parsed.content.debug) },
      build: { ...base.content.build, ...(parsed.content && parsed.content.build) },
      solve: { ...base.content.solve, ...(parsed.content && parsed.content.solve) }
    },
    submissions: parsed.submissions || []
  };
}

function huntxSave(data) {
  localStorage.setItem(HUNTX_STORE_KEY, JSON.stringify(data));
}

function huntxAddSubmission(sub) {
  const data = huntxLoad();
  data.submissions.unshift({
    id: 'sub_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    ts: Date.now(),
    ...sub
  });
  huntxSave(data);
  return data;
}
