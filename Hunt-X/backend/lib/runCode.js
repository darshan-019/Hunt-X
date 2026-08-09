const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const compiler = require('compilex');

compiler.init({ stats: false });

const SUPPORTED_LANGUAGES = new Set(['C', 'Cpp', 'Java', 'Python', 'JavaScript']);
const ENV_DATA = { OS: 'windows', cmd: 'g++', options: { timeout: 10000 } };

function classifyError(message) {
  return /error:|syntaxerror|compile/i.test(message || '') ? 'compilation' : 'runtime';
}

function withTempDir(prefix, fn) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const cleanup = () => fs.rm(tempDir, { recursive: true, force: true }, () => {});
  return fn(tempDir, cleanup);
}

// Shared by C and C++: compile with an absolute source/output path, then run
// the compiled binary via its absolute path. Deliberately avoids compilex's
// approach of running the binary as a bare command name from inside the temp
// dir — some Windows machines set NoDefaultCurrentDirectoryInExePath=1, which
// disables cmd.exe's implicit "search the current directory" behavior and
// makes a bare `filename` (no path, no extension) fail with "not recognized".
// An absolute path to execFile sidesteps that entirely (no shell involved).
function runCFamily(compilerBin, extraArgs, sourceExt, code, input) {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    withTempDir(`huntx-${sourceExt}-`, (tempDir, cleanup) => {
      const sourcePath = path.join(tempDir, `main.${sourceExt}`);
      const executablePath = path.join(tempDir, 'main.exe');
      fs.writeFileSync(sourcePath, code, 'utf8');
      execFile(compilerBin, [sourcePath, ...extraArgs, '-o', executablePath], { timeout: 10000, maxBuffer: 1024 * 1024 }, (compileError, _out, compileStderr) => {
        if (compileError) {
          cleanup();
          return resolve({ status: 'error', error: compileError.killed ? 'Compilation timed out after 10 seconds.' : (compileStderr || compileError.message), errorType: 'compilation', executionTime: Date.now() - startedAt });
        }
        const child = execFile(executablePath, { timeout: 10000, maxBuffer: 1024 * 1024 }, (runError, stdout, stderr) => {
          cleanup();
          if (runError) return resolve({ status: 'error', error: runError.killed ? 'Execution timed out after 10 seconds.' : (stderr || runError.message), errorType: 'runtime', executionTime: Date.now() - startedAt });
          resolve({ status: 'success', output: stdout || stderr || 'Execution completed with no output.', executionTime: Date.now() - startedAt });
        });
        child.stdin.end(input || '');
      });
    });
  });
}

function runC(code, input) {
  // Static linking avoids depending on MinGW runtime DLLs being resolvable
  // at execution time (they aren't always on the child process's DLL search
  // path even when they're on PATH at compile time).
  return runCFamily('gcc', ['-O2', '-static'], 'c', code, input);
}

function runCpp(code, input) {
  return runCFamily('g++', ['-O2', '-std=c++17', '-static', '-static-libgcc', '-static-libstdc++'], 'cpp', code, input);
}

function runJavaScript(code, input) {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    withTempDir('huntx-js-', (tempDir, cleanup) => {
      const sourcePath = path.join(tempDir, 'main.js');
      fs.writeFileSync(sourcePath, code, 'utf8');
      const child = execFile(process.execPath, [sourcePath], { timeout: 10000, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
        cleanup();
        if (error) return resolve({ status: 'error', error: error.killed ? 'Execution timed out after 10 seconds.' : (stderr || error.message), errorType: stderr && /SyntaxError/.test(stderr) ? 'compilation' : 'runtime', executionTime: Date.now() - startedAt });
        resolve({ status: 'success', output: stdout || stderr || 'Execution completed with no output.', executionTime: Date.now() - startedAt });
      });
      child.stdin.end(input || '');
    });
  });
}

function runViaCompilex(lang, code, input) {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const handleResult = (data) => {
      const executionTime = Date.now() - startedAt;
      if (data.output) {
        resolve({ status: 'success', output: data.output, executionTime });
      } else if (data.error) {
        resolve({ status: 'error', error: data.error, errorType: classifyError(data.error), executionTime });
      } else {
        resolve({ status: 'success', output: 'Execution completed with no output.', executionTime });
      }
    };

    const withInput = `compile${lang}WithInput`;
    const noInput = `compile${lang}`;
    if (input) {
      compiler[withInput](ENV_DATA, code, input, handleResult);
    } else {
      compiler[noInput](ENV_DATA, code, handleResult);
    }
  });
}

/**
 * Executes user-submitted source in one of the supported languages.
 * @returns {Promise<{status:'success'|'error', output?:string, error?:string, errorType?:string, executionTime:number}>}
 */
async function runCode({ lang, code, input = '' }) {
  if (typeof code !== 'string' || !code.trim()) {
    return { status: 'error', error: 'No source code was provided.', executionTime: 0 };
  }
  if (typeof input !== 'string') {
    return { status: 'error', error: 'Custom input must be text.', executionTime: 0 };
  }
  if (!SUPPORTED_LANGUAGES.has(lang)) {
    return { status: 'error', error: 'Unsupported language selected.', executionTime: 0 };
  }

  try {
    if (lang === 'C') return await runC(code, input);
    if (lang === 'Cpp') return await runCpp(code, input);
    if (lang === 'JavaScript') return await runJavaScript(code, input);
    return await runViaCompilex(lang, code, input);
  } catch (e) {
    return { status: 'error', error: 'Internal error during execution.', executionTime: 0 };
  }
}

module.exports = { runCode, SUPPORTED_LANGUAGES };
