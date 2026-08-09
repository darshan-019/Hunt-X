// Windows-only, best-effort: winget-installed toolchains (MinGW gcc/g++, Python)
// land under %LOCALAPPDATA% but a shell launched before the install won't see
// the updated PATH until it restarts. Since we can't control how/when the
// Node process gets started, scan the known winget install locations here
// and prepend anything we find so `execFile('gcc', ...)` etc. work regardless
// of the launching shell's stale PATH.
const fs = require('fs');
const path = require('path');
const os = require('os');

function firstExistingDir(baseDir, matcher) {
  let entries;
  try {
    entries = fs.readdirSync(baseDir, { withFileTypes: true });
  } catch (e) {
    return null;
  }
  const hit = entries.find((e) => e.isDirectory() && matcher(e.name));
  return hit ? path.join(baseDir, hit.name) : null;
}

function findMingwBin(localAppData) {
  const wingetPackages = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages');
  const pkgDir = firstExistingDir(wingetPackages, (name) => /winlibs/i.test(name));
  if (!pkgDir) return null;
  const candidate = path.join(pkgDir, 'mingw64', 'bin');
  return fs.existsSync(path.join(candidate, 'gcc.exe')) ? candidate : null;
}

function findPythonDir(localAppData) {
  const pythonRoot = path.join(localAppData, 'Programs', 'Python');
  const pyDir = firstExistingDir(pythonRoot, (name) => /^Python3/i.test(name));
  if (!pyDir) return null;
  return fs.existsSync(path.join(pyDir, 'python.exe')) ? pyDir : null;
}

function ensureToolchainsOnPath() {
  if (process.platform !== 'win32') return;
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const additions = [findMingwBin(localAppData), findPythonDir(localAppData)].filter(Boolean);
  if (!additions.length) return;
  const existing = (process.env.PATH || '').split(path.delimiter);
  const missing = additions.filter((dir) => !existing.includes(dir));
  if (missing.length) {
    process.env.PATH = [...missing, ...existing].join(path.delimiter);
  }
}

module.exports = { ensureToolchainsOnPath };
