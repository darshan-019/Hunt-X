const express = require("express");
const path = require("path");
const bodyP = require("body-parser");
const compiler = require("compilex");
const fs = require("fs");
const os = require("os");
const { execFile } = require("child_process");

const app = express();
const PORT = process.env.PORT || 8000;

// Start automatic cleanup of project temp files (default: 30min age, every 10min)
const cleanup = require('./cleanup-temp');
const cleanupHandle = cleanup.start({ tempDir: path.join(__dirname, 'temp') });

// Initialize Compilex
const options = { stats: true };
compiler.init(options);

// Middleware
app.use(bodyP.json({ limit: "256kb" }));
app.use(express.static(__dirname));

// Serve static CodeMirror files relative to project directory
app.use(
  "/codemirror-5.65.21",
  express.static(path.join(__dirname, "codemirror-5.65.21"))
);

// Serve Main Page
app.get("/", function (req, res) {
  // Flush temp files in background
  compiler.flush(function () {
    console.log("Temporary compilation files flushed.");
  });

  res.sendFile(path.join(__dirname, "index.html"));
});

// Compile Endpoint
app.post("/compile", function (req, res) {
  const { code, input = "", lang } = req.body || {};
  const startedAt = Date.now();

  if (typeof code !== "string" || !code.trim()) {
    return res.status(400).send({ status: "error", error: "No source code was provided." });
  }
  if (typeof input !== "string") {
    return res.status(400).send({ status: "error", error: "Custom input must be text." });
  }
  if (!new Set(["C", "Cpp", "Java", "Python", "JavaScript"]).has(lang)) {
    return res.status(400).send({ status: "error", error: "Unsupported language selected." });
  }

  const envData = { OS: "windows", cmd: "g++", options: { timeout: 10000 } };

  try {
    // Standard response callback helper
    let responded = false;
    const send = (payload) => {
      if (!responded && !res.headersSent) {
        responded = true;
        res.send({ ...payload, executionTime: Date.now() - startedAt });
      }
    };
    const handleResult = (data) => {
      const executionTime = Date.now() - startedAt;
      if (data.output) {
        send({ status: "success", output: data.output, executionTime });
      } else if (data.error) {
        send({ status: "error", error: data.error, errorType: /error:|syntaxerror|compile/i.test(data.error) ? "compilation" : "runtime", executionTime });
      } else {
        send({ status: "success", output: "Execution completed with no output.", executionTime });
      }
    };

    if (lang === "C") {
      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "huntx-c-"));
      const sourcePath = path.join(tempDir, "main.c");
      const executablePath = path.join(tempDir, process.platform === "win32" ? "main.exe" : "main");
      fs.writeFileSync(sourcePath, code, "utf8");
      execFile("gcc", [sourcePath, "-O2", "-o", executablePath], { timeout: 10000, maxBuffer: 1024 * 1024 }, (compileError, _compileOutput, compileStderr) => {
        if (compileError) {
          fs.rm(tempDir, { recursive: true, force: true }, () => {});
          return send({ status: "error", error: compileError.killed ? "Compilation timed out after 10 seconds." : (compileStderr || compileError.message), errorType: "compilation" });
        }
        const processHandle = execFile(executablePath, { timeout: 10000, maxBuffer: 1024 * 1024 }, (runError, stdout, stderr) => {
          fs.rm(tempDir, { recursive: true, force: true }, () => {});
          if (runError) return send({ status: "error", error: runError.killed ? "Execution timed out after 10 seconds." : (stderr || runError.message), errorType: "runtime" });
          send({ status: "success", output: stdout || stderr || "Execution completed with no output." });
        });
        processHandle.stdin.end(input);
      });
    } else if (lang === "Cpp") {
      if (input) {
        compiler.compileCPPWithInput(envData, code, input, handleResult);
      } else {
        compiler.compileCPP(envData, code, handleResult);
      }
    } else if (lang === "Java") {
      if (input) {
        compiler.compileJavaWithInput(envData, code, input, handleResult);
      } else {
        compiler.compileJava(envData, code, handleResult);
      }
    } else if (lang === "Python") {
      if (input) {
        compiler.compilePythonWithInput(envData, code, input, handleResult);
      } else {
        compiler.compilePython(envData, code, handleResult);
      }
    } else if (lang === "JavaScript") {
      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "huntx-js-"));
      const sourcePath = path.join(tempDir, "main.js");
      fs.writeFileSync(sourcePath, code, "utf8");
      const child = execFile(process.execPath, [sourcePath], { timeout: 10000, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
        fs.rm(tempDir, { recursive: true, force: true }, () => {});
        if (error) return send({ status: "error", error: error.killed ? "Execution timed out after 10 seconds." : (stderr || error.message), errorType: stderr && /SyntaxError/.test(stderr) ? "compilation" : "runtime" });
        send({ status: "success", output: stdout || stderr || "Execution completed with no output." });
      });
      child.stdin.end(input || "");
    }
  } catch (e) {
    console.error("Compilation endpoint error:", e);
    res.status(500).send({ status: "error", error: "Internal server error during execution." });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
