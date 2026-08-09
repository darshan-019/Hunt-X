const fs = require('fs').promises;
const path = require('path');

async function cleanupOnce(tempDir, maxAgeMs) {
  const base = path.resolve(tempDir);
  let entries;
  try {
    entries = await fs.readdir(base, { withFileTypes: true });
  } catch (e) {
    // Directory might not exist; nothing to do
    return;
  }

  const now = Date.now();
  await Promise.all(entries.map(async (dirent) => {
    const full = path.join(base, dirent.name);
    try {
      const st = await fs.stat(full);
      const age = now - st.mtimeMs;
      if (age > maxAgeMs) {
        // Safety: ensure target is inside tempDir
        const resolved = path.resolve(full);
        if (!resolved.startsWith(base)) return;
        await fs.rm(full, { recursive: true, force: true });
        console.log("cleanup-temp: removed", full);
      }
    } catch (err) {
      // Ignore individual file errors
      console.warn('cleanup-temp: error checking', full, err && err.message);
    }
  }));
}

function start(opts = {}) {
  const tempDir = opts.tempDir || path.join(__dirname, 'temp');
  const maxAgeMs = typeof opts.maxAgeMs === 'number' ? opts.maxAgeMs : 30 * 60 * 1000; // 30 minutes
  const intervalMs = typeof opts.intervalMs === 'number' ? opts.intervalMs : 10 * 60 * 1000; // 10 minutes

  // Run an immediate cleanup, then schedule
  cleanupOnce(tempDir, maxAgeMs).catch((e) => console.warn('cleanup-temp:init error', e && e.message));
  const id = setInterval(() => {
    cleanupOnce(tempDir, maxAgeMs).catch((e) => console.warn('cleanup-temp:error', e && e.message));
  }, intervalMs);

  return {
    stop() {
      clearInterval(id);
    },
  };
}

module.exports = { start };
