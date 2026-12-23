const express = require("express");
const cors = require("cors");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { execFile, spawn } = require("node:child_process");
const { buildTraceEvents } = require("./traceEvents");
const { promisify } = require("node:util");

const {
  buildGeneratedToOriginalLineMap,
  getOriginalLine,
} = require("./sourceMap");

const execFileAsync = promisify(execFile);
const app = express();

const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT || 3001);

const MAX_CODE_CHARS = 50000;
const MAX_TRACE_STEPS = 300;
const COMPILE_TIMEOUT_MS = 15000;
const RUN_TIMEOUT_MS = 2000;
const TRACE_TIMEOUT_MS = 20000;

app.use(cors());
app.use(express.json({ limit: "100kb" }));

process.on("unhandledRejection", (err) => {
  console.error("Unhandled Rejection:", err && err.message ? err.message : err);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err && err.message ? err.message : err);
});

// ------------------------------------------------------
// HEALTH CHECK
// ------------------------------------------------------

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    message: "DryRun3D backend is running",
  });
});

// ------------------------------------------------------
// CHECK COMPILER AND DEBUGGER
// ------------------------------------------------------

function checkTool(commandName) {
  return new Promise((resolve) => {
    execFile(
      commandName,
      ["--version"],
      { timeout: 5000, windowsHide: true },
      (error, stdout) => {
        if (error) {
          resolve({
            available: false,
            error: error.message,
          });
          return;
        }

        resolve({
          available: true,
          version: String(stdout || "").split(/\r?\n/)[0],
        });
      },
    );
  });
}

app.get("/api/tool-check", async (_req, res) => {
  const [compiler, debuggerTool] = await Promise.all([
    checkTool("g++"),
    checkTool("gdb"),
  ]);

  res.json({
    compiler,
    debugger: debuggerTool,
  });
});

// ------------------------------------------------------
// VALIDATE CODE
// ------------------------------------------------------

function validateCode(code, res) {
  if (typeof code !== "string" || !code.trim()) {
    res.status(400).json({
      ok: false,
      message: "Please provide C++ code.",
    });

    return false;
  }

  if (code.length > MAX_CODE_CHARS) {
    res.status(413).json({
      ok: false,
      message: `Code must be ${MAX_CODE_CHARS} characters or fewer.`,
    });

    return false;
  }

  return true;
}

// ------------------------------------------------------
// COMPILE C++
// ------------------------------------------------------

async function compileCpp(code, workDir) {
  const sourcePath = path.join(workDir, "main.cpp");

  const executablePath = path.join(
    workDir,
    process.platform === "win32" ? "program.exe" : "program",
  );

  await fs.writeFile(sourcePath, code, "utf8");

  await execFileAsync(
    "g++",
    [
      "-std=c++14",
      "-O0",
      "-g",
      "-static-libgcc",
      "-static-libstdc++",
      sourcePath,
      "-o",
      executablePath,
    ],
    {
      cwd: workDir,
      timeout: COMPILE_TIMEOUT_MS,
      maxBuffer: 1024 * 1024,
      windowsHide: true,
    },
  );

  return {
    sourcePath,
    executablePath,
  };
}

// ------------------------------------------------------
// RUN COMPILED PROGRAM
// ------------------------------------------------------

async function executeCompiledProgram(executablePath, cwd, rawStdin = "") {
  return new Promise((resolve) => {
    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const child = spawn(executablePath, [], {
      cwd,
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
    });

    if (child.stdin) {
      child.stdin.on("error", () => {});
    }

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, RUN_TIMEOUT_MS);

    if (rawStdin && child.stdin) {
      child.stdin.write(rawStdin);
      child.stdin.end();
    } else if (child.stdin) {
      child.stdin.end();
    }

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString("utf8");
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });

    child.on("close", (exitCode) => {
      clearTimeout(timer);
      if (timedOut) {
        resolve({
          ok: false,
          stdout,
          stderr,
          exitCode,
          timedOut: true,
          message: `Execution exceeded the ${RUN_TIMEOUT_MS} ms time limit.`,
        });
      } else {
        resolve({
          ok: exitCode === 0,
          stdout,
          stderr,
          exitCode,
          timedOut: false,
          message: exitCode === 0 ? "" : "The program exited with an error.",
        });
      }
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({
        ok: false,
        stdout,
        stderr: err.message,
        exitCode: null,
        timedOut: false,
        message: err.message,
      });
    });
  });
}

// ------------------------------------------------------
// API: RUN C++
// ------------------------------------------------------

app.post("/api/run", async (req, res) => {
  const code = req.body?.code;

  if (!validateCode(code, res)) {
    return;
  }

  let workDir;

  try {
    workDir = await fs.mkdtemp(path.join(os.tmpdir(), "dryrun3d-run-"));

    let compiled;

    try {
      compiled = await compileCpp(code, workDir);
    } catch (error) {
      return res.status(422).json({
        ok: false,
        stage: "compile",
        message: "Compilation failed.",
        stderr: String(error.stderr || error.message),
      });
    }

    const result = await executeCompiledProgram(
      compiled.executablePath,
      workDir,
    );

    if (result.ok) {
      return res.json({
        ok: true,
        stdout: result.stdout,
        stderr: result.stderr,
        exitCode: result.exitCode,
      });
    }

    return res.status(result.timedOut ? 408 : 422).json({
      ok: false,
      stage: "run",
      message: result.message,
      stdout: result.stdout,
      stderr: result.stderr,
      exitCode: result.exitCode,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Backend error.",
      details: error.message,
    });
  } finally {
    if (workDir) {
      await fs
        .rm(workDir, {
          recursive: true,
          force: true,
        })
        .catch(() => {});
    }
  }
});

// ------------------------------------------------------
// GDB/MI STRING HELPERS
// ------------------------------------------------------

function miDecode(raw) {
  let value = String(raw ?? "");

  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    value = value.slice(1, -1);
  }

  try {
    return JSON.parse(`"${value}"`);
  } catch {
    return value
      .replace(/\\\\/g, "\\")
      .replace(/\\n/g, "\n")
      .replace(/\\t/g, "\t")
      .replace(/\\r/g, "\r")
      .replace(/\\"/g, '"');
  }
}

function parseMiStringField(response, field) {
  const escapedField = field.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const match = String(response).match(
    new RegExp(`${escapedField}="((?:\\\\.|[^"\\\\])*)"`),
  );

  return match ? miDecode(match[1]) : "";
}

function extractMiObjects(text) {
  const objects = [];

  let start = -1;
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }

      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }

    if (char === "{") {
      if (depth === 0) {
        start = i;
      }

      depth += 1;
    } else if (char === "}") {
      if (depth > 0) {
        depth -= 1;
      }

      if (depth === 0 && start !== -1) {
        objects.push(text.slice(start + 1, i));
        start = -1;
      }
    }
  }

  return objects;
}

function parseMiVariables(response) {
  const variables = {};
  const isArg = new Set();

  for (const objectText of extractMiObjects(String(response || ""))) {
    const nameMatch = objectText.match(/(?:^|,)name="((?:\\.|[^"\\])*)"/);

    const valueMatch = objectText.match(/(?:^|,)value="((?:\\.|[^"\\])*)"/);

    if (!nameMatch || !valueMatch) {
      continue;
    }

    const name = miDecode(nameMatch[1]);
    const value = miDecode(valueMatch[1]);

    variables[name] = value;
    if (objectText.includes('arg="1"')) {
      isArg.add(name);
    }
  }

  return { variables, isArg };
}

// ------------------------------------------------------
// IDENTIFY USER FUNCTIONS
// ------------------------------------------------------

function collectUserFunctionNames(sourceCode) {
  const names = new Set(["main"]);

  const controlKeywords = new Set([
    "if",
    "for",
    "while",
    "switch",
    "catch",
    "sizeof",
    "alignof",
  ]);

  const functionPattern =
    /\b([A-Za-z_]\w*)\s*\([^;{}]*\)\s*(?:const\s*)?(?:noexcept\s*)?\{/g;

  for (const match of String(sourceCode).matchAll(functionPattern)) {
    if (!controlKeywords.has(match[1])) {
      names.add(match[1]);
    }
  }

  return names;
}

function normalizeFunctionName(functionName) {
  return String(functionName || "")
    .split("::")
    .pop()
    .replace(/\s*\(.*$/, "")
    .replace(/<.*$/, "")
    .trim();
}

// ------------------------------------------------------
// HIDE VARIABLES BEFORE THEIR DECLARATION
// ------------------------------------------------------

function collectDeclarationLines(sourceCode) {
  const declarationLines = new Map();
  const forVariables = new Set();

  const lines = String(sourceCode).split(/\r?\n/);

  const declarationPattern =
    /^\s*(?:(?:const|static|constexpr|volatile|unsigned|signed|long|short)\s+)*(?:auto|bool|char|int|float|double|size_t|string|std::string|[A-Za-z_]\w*(?:::\w+)*(?:\s*<[^;=]+>)?)\s*(?:[*&]\s*)?([A-Za-z_]\w*)\s*(?:\[[^\]]*\])?\s*(?:=[^;]*)?;\s*(?:\/\/.*)?$/;

  const forDeclarationPattern =
    /^\s*for\s*\(\s*(?:(?:const|unsigned|signed|long|short)\s+)*(?:auto|bool|char|int|float|double|[A-Za-z_]\w*)\s+([A-Za-z_]\w*)\s*=/;

  lines.forEach((line, index) => {
    const lineNumber = index + 1;

    const declarationMatch = line.match(declarationPattern);

    if (declarationMatch && !declarationLines.has(declarationMatch[1])) {
      declarationLines.set(declarationMatch[1], lineNumber);
    }

    const forMatch = line.match(forDeclarationPattern);

    if (forMatch && !declarationLines.has(forMatch[1])) {
      declarationLines.set(forMatch[1], lineNumber);
      forVariables.add(forMatch[1]);
    }
  });

  return { declarationLines, forVariables };
}

function hideNotYetDeclaredVariables(
  variables,
  currentLine,
  declarationLines,
  forVariables = new Set(),
  isArg = new Set(),
) {
  if (!Number.isInteger(currentLine)) {
    return variables;
  }

  const visibleVariables = { ...variables };

  for (const [name, declarationLine] of declarationLines) {
    if (isArg.has(name)) {
      continue;
    }
    if (declarationLine > currentLine) {
      delete visibleVariables[name];
    } else if (declarationLine === currentLine) {
      if (!forVariables.has(name)) {
        delete visibleVariables[name];
      } else {
        const num = Number(visibleVariables[name]);
        if (Number.isFinite(num) && (num > 100000 || num < -100000)) {
          delete visibleVariables[name];
        }
      }
    }
  }

  return visibleVariables;
}

// ------------------------------------------------------
// STEP NOTE GENERATOR (generic, works for any algorithm)
//
// A debugger stops BEFORE a line runs, so a snapshot holds the state
// *before* its line. To describe what a line did, we compare it with
// the NEXT snapshot (the state after the line ran).
// ------------------------------------------------------

function fillVars(expr, vars) {
  return String(expr).replace(/\b[A-Za-z_]\w*\b/g, (name) =>
    Object.prototype.hasOwnProperty.call(vars, name)
      ? `${name}(${vars[name]})`
      : name,
  );
}

// Parse "if (cond) ...", "else if (cond) ...", "while (cond) ..." with nested parentheses.
function parseCondition(text) {
  const head = text.match(/^(?:\}\s*)?(?:else\s+)?(if|while)\s*\(/);
  if (!head) return null;
  let depth = 1;
  let i = head[0].length;
  const start = i;

  for (; i < text.length && depth > 0; i += 1) {
    if (text[i] === "(") depth += 1;
    else if (text[i] === ")") depth -= 1;
  }

  if (depth !== 0) return null;

  const rest = text
    .slice(i)
    .replace(/^\s*\{?\s*/, "")
    .trim();

  return {
    cond: text.slice(start, i - 1),
    inlineBody: rest.length > 0 && rest !== "{",
  };
}

function describeChanges(before, after) {
  const changes = [];

  for (const [name, value] of Object.entries(after)) {
    if (name.includes(".") || name.startsWith("_")) continue;

    if (before[name] !== value) {
      changes.push(`${name}: ${before[name] ?? "-"} -> ${value}`);
    }
  }

  return changes.length > 4
    ? `${changes.slice(0, 4).join(", ")} (+${changes.length - 4} more)`
    : changes.join(", ");
}

function buildStepNote(snap, next) {
  const text = String(snap?.sourceLine || "").trim();

  if (!text || /^[{}]+;?$/.test(text)) return "";

  const before = snap.variables || {};

  const after =
    next && next.function === snap.function ? next.variables || before : before;

  // Python: a 'return' event carries the real return value.
  if (snap.reason === "exception") {
    return `Raised ${snap.returnValue || "an exception"}`;
  }

  if (snap.reason === "return" && snap.depth === 1) {
    return "Program finished";
  }

  if (snap.reason === "return") {
    return `Returns ${snap.returnValue ?? ""}`.trim();
  }

  // Control flow was moved by a call.
  if (next && next.function !== snap.function) {
    return `Calls ${next.function}()`;
  }

  // if / else if / while -> show the condition with live values + TRUE/FALSE
  const parsed = parseCondition(text);

  if (parsed) {
    const filled = fillVars(parsed.cond, before);

    if (parsed.inlineBody) {
      // "if (c) stmt;" - whether the body ran is not visible from line numbers,
      // so show the values and whatever actually changed.
      const changed = describeChanges(before, after);

      return changed ? `${filled}  =>  ${changed}` : filled;
    }

    const taken = next ? next.line === snap.line + 1 : null;

    return `${filled}${taken === null ? "" : taken ? " -> TRUE" : " -> FALSE"}`;
  }

  // Python: if / elif / while <cond>:
  const pyCond = text.match(/^(?:(?:el)?if|while)\s+(.+):\s*$/);

  if (pyCond) {
    const taken = next ? next.line === snap.line + 1 : null;

    const verdict = taken === null ? "" : taken ? " -> TRUE" : " -> FALSE";

    return `${fillVars(pyCond[1], before)}${verdict}`;
  }

  const pyFor = text.match(/^for\s+(.+?)\s+in\s+(.+):\s*$/);

  if (pyFor) {
    return next && next.line === snap.line + 1
      ? `${pyFor[1]} = ${next.variables?.[pyFor[1].trim()] ?? "?"} (next item of ${fillVars(pyFor[2], before)})`
      : "for loop finished";
  }

  // for (init; cond; step)
  const forMatch = text.match(/^for\s*\((.*)\)\s*\{?\s*$/);

  if (forMatch) {
    const parts = forMatch[1].split(";");

    if (parts.length === 3 && parts[1].trim()) {
      const taken = next ? next.line === snap.line + 1 : null;

      const verdict =
        taken === null ? "" : taken ? " -> TRUE" : " -> FALSE (loop ends)";

      return `${fillVars(parts[1].trim(), before)}${verdict}`;
    }

    return `Loop: ${text.replace(/\s*\{$/, "")}`;
  }

  if (/^break\b/.test(text)) return "break: leave the loop";

  if (/^continue\b/.test(text)) return "continue: next iteration";

  if (/^return\b/.test(text)) {
    return `Return ${fillVars(text.replace(/^return\s*/, "").replace(/;$/, "") || "(nothing)", before)}`;
  }

  // Anything else: show exactly what changed because this line ran.
  const changed = describeChanges(before, after);

  if (changed) return changed;

  return text.length > 60 ? `${text.slice(0, 57)}...` : text;
}

// Clean a raw Python trace so it only contains steps the user can see in the editor.
function finalizePythonTrace(trace, rawCode) {
  const pyLines = String(rawCode).split(/\r?\n/);

  let steps = (trace.snapshots || []).filter(
    (snap) =>
      snap.line <= pyLines.length && // auto-generated driver lines are not in the editor
      !/^(?:async\s+def|def|class)\b/.test(
        (pyLines[snap.line - 1] || "").trim(),
      ), // definitions, not execution
  );

  // A return x line followed by its return event is one logical step.
  steps = steps.filter((snap, i) => {
    const next = steps[i + 1];

    return !(
      snap.reason === "line" &&
      next &&
      (next.reason === "return" || next.reason === "exception") &&
      next.line === snap.line &&
      next.depth === snap.depth &&
      /^return\b/.test((pyLines[snap.line - 1] || "").trim())
    );
  });

  steps.forEach((snap, index) => {
    snap.step = index + 1;
    snap.sourceLine = (pyLines[snap.line - 1] || "").trim();
  });

  addStepNotes(steps);

  if (trace.error && steps.length > 0) {
    steps[steps.length - 1].note = `Raised ${trace.error}`;
  }

  trace.snapshots = steps;
  trace.steps = steps.length;

  return trace;
}

function normalizePointerIdentity(value) {
  const raw = String(value ?? "").trim();

  if (!raw) return undefined;

  if (/^(?:nullptr|null|NULL|0+)$/i.test(raw)) return null;

  const match = raw.match(/0x[0-9a-f]+/i);

  if (!match) return undefined;

  return /^0x0+$/i.test(match[0]) ? null : match[0].toLowerCase();
}

function readLinkedNodeValue(variables, pointerName) {
  if (!pointerName) return null;

  const direct =
    variables?.[`${pointerName}->data`] ?? variables?.[`${pointerName}->val`];

  if (direct !== undefined && direct !== null && String(direct).trim() !== "") {
    const numeric = String(direct).match(/-?\d+/);

    return numeric ? numeric[0] : String(direct).trim();
  }

  const rawStruct = String(variables?.[`*${pointerName}`] ?? "");

  const valueMatch = rawStruct.match(/\b(?:data|val)\s*=\s*(-?\d+)\b/);

  return valueMatch ? valueMatch[1] : null;
}

function linkedNodeLabelForAddress(variables, address) {
  if (address === null) return "NULL";

  if (!address) return "unknown node";

  for (const [name, rawAddress] of Object.entries(variables || {})) {
    if (name.startsWith("*") || name.includes("->")) continue;

    if (normalizePointerIdentity(rawAddress) !== address) continue;

    const value = readLinkedNodeValue(variables, name);

    if (value !== null) return `Node ${value}`;
  }

  return `node at ${address}`;
}

function linkedPointerLabel(variables, pointerName) {
  const address = normalizePointerIdentity(variables?.[pointerName]);

  if (address === undefined) return `${pointerName}: not captured`;

  return `${pointerName} → ${linkedNodeLabelForAddress(variables, address)}`;
}

function buildLinkedListVisualizationStep(snap, next) {
  const sourceLine = String(snap?.sourceLine || "").trim();

  const before = snap?.variables || {};

  const after =
    next && next.function === snap.function ? next.variables || before : before;

  const hasLinkedListState =
    Object.keys(before).some((key) =>
      /^(?:head|prev|curr|next|nextNode|result|res)(?:->(?:next|data|val))?$/.test(
        key,
      ),
    ) && Object.keys(before).some((key) => /->next$/.test(key));

  if (!hasLinkedListState || !sourceLine) return null;

  const pointerState = {};
  const nextPointerState = {};

  for (const name of ["prev", "curr", "next"]) {
    if (Object.prototype.hasOwnProperty.call(before, name)) {
      pointerState[name] = linkedPointerLabel(before, name);
    }

    if (Object.prototype.hasOwnProperty.call(after, name)) {
      nextPointerState[name] = linkedPointerLabel(after, name);
    }
  }

  const makeResult = (action, title, description, edgeChange = null) => ({
    type: "linked_list",
    action,
    title,
    description,
    codeLine: sourceLine,
    pointerState,
    nextPointerState,
    ...(edgeChange ? { edgeChange } : {}),
  });

  // Save the old forward connection before changing curr->next.
  if (/\bnext\s*=\s*curr\s*->\s*next\s*;?/.test(sourceLine)) {
    const saved = linkedPointerLabel(after, "next");

    return makeResult(
      "save_next",
      "1 · Save the remaining list",
      `This line copies the current node's original next address into the temporary pointer. After this line, ${saved}. This keeps the unprocessed nodes reachable.`,
    );
  }

  // This is the actual pointer reversal: curr->next changes from its old target to prev.
  if (/\bcurr\s*->\s*next\s*=\s*prev\s*;?/.test(sourceLine)) {
    const sourceAddress = normalizePointerIdentity(before.curr);

    const fromAddress = normalizePointerIdentity(before["curr->next"]);

    const toAddress = normalizePointerIdentity(after["curr->next"]);

    const combined = { ...before, ...after };

    const sourceLabel = linkedNodeLabelForAddress(combined, sourceAddress);

    const fromLabel = linkedNodeLabelForAddress(combined, fromAddress);

    const toLabel = linkedNodeLabelForAddress(combined, toAddress);

    return makeResult(
      "reverse_link",
      "2 · Reverse this node's next pointer",
      `When this line executes, ${sourceLabel}'s next pointer changes from ${fromLabel} to ${toLabel}. The current node then points backward to the already-reversed part.`,
      {
        sourceAddress,
        fromAddress,
        toAddress,
        sourceLabel,
        fromLabel,
        toLabel,
      },
    );
  }

  if (/\bprev\s*=\s*curr\s*;?/.test(sourceLine)) {
    const destination = linkedPointerLabel(after, "prev");

    return makeResult(
      "move_prev",
      "3 · Move prev forward",
      `After this assignment, ${destination}. prev becomes the first node of the reversed portion.`,
    );
  }

  if (/\bcurr\s*=\s*next\s*;?/.test(sourceLine)) {
    const destination = linkedPointerLabel(after, "curr");

    return makeResult(
      "advance_curr",
      "4 · Advance curr to the saved node",
      `After this assignment, ${destination}. curr advances to the remaining, not-yet-reversed part of the list.`,
    );
  }

  if (
    /^while\s*\(\s*curr\s*!=\s*(?:nullptr|null|NULL|0)\s*\)/.test(sourceLine)
  ) {
    const currentAddress = normalizePointerIdentity(before.curr);

    const conditionIsTrue =
      currentAddress !== null && currentAddress !== undefined;

    const currentLabel = linkedNodeLabelForAddress(before, currentAddress);

    return makeResult(
      "loop_check",
      "Check whether another node remains",
      conditionIsTrue
        ? `curr points to ${currentLabel}, so curr != nullptr is TRUE. Start the next reversal iteration.`
        : "curr is NULL, so curr != nullptr is FALSE. The loop ends because every node has been processed.",
    );
  }

  if (/^return\s+prev\s*;?/.test(sourceLine)) {
    const headLabel = linkedPointerLabel(before, "prev");

    return makeResult(
      "return_head",
      "Return the new head",
      `${headLabel}. The reversed chain is complete; returning prev gives the caller the new head of the list.`,
    );
  }

  return null;
}

function addStepNotes(snapshots) {
  for (let i = 0; i < snapshots.length; i += 1) {
    const snap = snapshots[i];

    const next = snapshots[i + 1];

    const linkedListStep = buildLinkedListVisualizationStep(snap, next);

    if (linkedListStep) {
      snap.visualization = linkedListStep;
      snap.note = linkedListStep.description;
    } else {
      snap.note = buildStepNote(snap, next);
    }
  }
}

// ------------------------------------------------------
// GDB TRACE ENGINE
// ------------------------------------------------------

function runGdbTrace(
  executablePath,
  cwd,
  sourceCode = "",
  sourceMap = [],
  rawStdin = "",
  originalSource = "",
) {
  // Prepared code (headers/helpers/main added) is what GDB sees; the user's
  // own text is what the UI shows, so source lines are read from the original.
  const sourceCodeLines = String(originalSource || sourceCode || "").split(
    /\r?\n/,
  );

  const userFunctionNames = collectUserFunctionNames(sourceCode);

  const { declarationLines, forVariables } =
    collectDeclarationLines(sourceCode);

  return new Promise((resolve, reject) => {
    const gdb = spawn("gdb", ["--quiet", "--interpreter=mi2", executablePath], {
      cwd,
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
    });

    if (gdb.stdin) {
      gdb.stdin.on("error", () => {});
    }

    let lineBuffer = "";
    let targetOutput = "";
    let stderrOutput = "";
    let tokenCounter = 0;
    let finished = false;
    let stopCount = 0;

    const pending = new Map();
    const stopQueue = [];
    const stopWaiters = [];
    const snapshots = [];

    const watchdog = setTimeout(() => {
      cleanup();
      gdb.kill();

      if (snapshots.length > 0) {
        addStepNotes(snapshots);

        resolve({
          ok: true,
          snapshots,
          stdout: targetOutput,
          debuggerStderr: stderrOutput,
          steps: snapshots.length,
          truncated: true,
          timedOut: true,
          executionOk: false,
          executionMessage:
            "Execution reached time limit. Partial dry run captured.",
        });
      } else {
        reject(new Error("GDB trace timed out. Try a smaller C++ example."));
      }
    }, TRACE_TIMEOUT_MS);

    function cleanup() {
      if (finished) {
        return;
      }

      finished = true;
      clearTimeout(watchdog);

      for (const entry of pending.values()) {
        clearTimeout(entry.timer);
        entry.reject(new Error("GDB process ended."));
      }

      pending.clear();

      for (const waiter of stopWaiters) {
        clearTimeout(waiter.timer);
        waiter.reject(new Error("GDB process ended."));
      }

      stopWaiters.length = 0;
      stopQueue.length = 0;
    }

    function notifyStopped(line) {
      const waiter = stopWaiters.shift();

      if (waiter) {
        clearTimeout(waiter.timer);
        waiter.resolve(line);
      } else {
        stopQueue.push(line);
      }
    }

    function waitForStop(timeoutMs = 6000) {
      if (stopQueue.length) {
        return Promise.resolve(stopQueue.shift());
      }

      const p = new Promise((resolveWait, rejectWait) => {
        const waiter = {
          resolve: resolveWait,
          reject: rejectWait,
          timer: null,
        };

        waiter.timer = setTimeout(() => {
          const index = stopWaiters.indexOf(waiter);

          if (index >= 0) {
            stopWaiters.splice(index, 1);
          }

          rejectWait(new Error("Timed out waiting for GDB to stop."));
        }, timeoutMs);

        stopWaiters.push(waiter);
      });

      p.catch(() => {});
      return p;
    }

    function command(commandText, timeoutMs = 6000) {
      if (finished) {
        return Promise.reject(new Error("GDB is no longer running."));
      }

      const token = ++tokenCounter;

      return new Promise((resolveCommand, rejectCommand) => {
        const timer = setTimeout(() => {
          pending.delete(token);

          rejectCommand(new Error(`GDB command timed out: ${commandText}`));
        }, timeoutMs);

        pending.set(token, {
          resolve: resolveCommand,
          reject: rejectCommand,
          timer,
        });

        gdb.stdin.write(`${token}${commandText}\n`, (error) => {
          if (error) {
            clearTimeout(timer);
            pending.delete(token);
            rejectCommand(error);
          }
        });
      });
    }

    function handleLine(line) {
      if (!line) {
        return;
      }

      // MI stream records: target output, console output, logs.
      if (line.startsWith("@") || line.startsWith("~")) {
        const decoded = miDecode(line.slice(1));

        if (line.startsWith("@")) {
          targetOutput += decoded;
        }

        return;
      }

      if (line.startsWith("&")) {
        return;
      }

      if (line.startsWith("*stopped,")) {
        notifyStopped(line);
        return;
      }

      const resultMatch = line.match(
        /^(\d+)\^(done|running|connected|error|exit)(?:,(.*))?$/,
      );

      if (!resultMatch) {
        return;
      }

      const token = Number(resultMatch[1]);
      const entry = pending.get(token);

      if (!entry) {
        return;
      }

      clearTimeout(entry.timer);
      pending.delete(token);

      if (resultMatch[2] === "error") {
        entry.reject(new Error(resultMatch[3] || "GDB command failed."));
      } else {
        entry.resolve({
          type: resultMatch[2],
          body: resultMatch[3] || "",
          raw: line,
        });
      }
    }

    gdb.stdout.on("data", (chunk) => {
      lineBuffer += chunk.toString("utf8");

      const lines = lineBuffer.split(/\r?\n/);

      lineBuffer = lines.pop() || "";

      for (const line of lines) {
        handleLine(line.trim());
      }
    });

    gdb.stderr.on("data", (chunk) => {
      stderrOutput += chunk.toString("utf8");
    });

    gdb.on("error", (error) => {
      cleanup();
      reject(error);
    });

    gdb.on("close", (code) => {
      if (stderrOutput && stderrOutput.trim()) {
        console.warn("[GDB STDERR]", stderrOutput.trim());
      }

      if (finished) {
        return;
      }

      cleanup();

      if (snapshots.length) {
        addStepNotes(snapshots);

        resolve({
          ok: true,
          snapshots,
          stdout: targetOutput,
          debuggerStderr: stderrOutput,
          steps: snapshots.length,
          truncated: snapshots.length >= MAX_TRACE_STEPS,
        });
      } else {
        reject(
          new Error(
            `GDB closed before tracing started (exit ${code}). ${stderrOutput}`,
          ),
        );
      }
    });

    async function trace() {
      try {
        await command("-gdb-set pagination off");

        await command("-gdb-set confirm off");

        await command("-gdb-set print pretty on");

        await command("-break-insert main");

        if (rawStdin && typeof rawStdin === "string" && rawStdin.trim()) {
          const stdinPath = path.join(cwd, "stdin.txt");

          await fs.writeFile(stdinPath, rawStdin, "utf8");

          const normPath = stdinPath.replace(/\\/g, "/");

          await command(`-exec-arguments < "${normPath}"`);
        }

        const firstStopPromise = waitForStop();

        await command("-exec-run");

        let stop = await firstStopPromise;

        const matrixCache = new Map();

        const ptrCache = new Map();

        // Trace only a bounded number of source-level steps.
        while (
          snapshots.length < MAX_TRACE_STEPS &&
          stopCount < MAX_TRACE_STEPS * 8
        ) {
          stopCount += 1;

          if (/reason="exited(-normally|-signalled)?"/.test(stop)) {
            break;
          }

          // Node links can mutate during algorithms such as linked-list reversal.
          // Cache aliases only within this GDB stop, never across later steps.
          ptrCache.clear();

          const frameResult = await command("-stack-info-frame");

          const frame = frameResult.body || "";

          const frameFile =
            parseMiStringField(frame, "file") ||
            parseMiStringField(frame, "fullname") ||
            "";

          const functionName = parseMiStringField(frame, "func") || "main";

          const normalizedFunctionName = normalizeFunctionName(functionName);

          const isUserFile = frameFile.endsWith("main.cpp");

          const isUserFunc = userFunctionNames.has(normalizedFunctionName);

          const isUserCode = isUserFile || isUserFunc;

          const displayFunctionName = isUserFunc
            ? normalizedFunctionName
            : "main";

          const lineMatch = frame.match(/line="(\d+)"/);

          const currentLine = lineMatch ? Number(lineMatch[1]) : null;

          // Skip library/internal frames outside user code. GDB 7.6 may reject
          // -exec-finish at the outermost frame, so check depth
          // and fall back to continue if the frame cannot finish.
          if (!isUserCode) {
            let stackDepth = 1;

            try {
              const depthResult = await command("-stack-info-depth");

              const depthMatch = depthResult.body.match(/depth="(\d+)"/);

              if (depthMatch) {
                stackDepth = Number(depthMatch[1]);
              }
            } catch {
              stackDepth = 1;
            }

            const nextStopPromise = waitForStop();

            if (stackDepth > 1) {
              try {
                await command("-exec-finish");
              } catch {
                await command("-exec-continue");
              }
            } else {
              await command("-exec-continue");
            }

            stop = await nextStopPromise;

            continue;
          }

          // Only record lines that belong to the original editor text.
          const mappedLine = isUserFile
            ? getOriginalLine(sourceMap, currentLine)
            : null;

          if (mappedLine === null) {
            const nextStopPromise = waitForStop();

            await command("-exec-step");

            stop = await nextStopPromise;

            continue;
          }

          // Skip trivial constructors / structs (Node, TreeNode, ListNode, compare, operator())
          if (
            /^(?:Node|TreeNode|ListNode|compare)$/.test(displayFunctionName) ||
            displayFunctionName.includes("operator()")
          ) {
            const nextStopPromise = waitForStop();

            try {
              await command("-exec-finish");
            } catch {
              await command("-exec-step");
            }

            stop = await nextStopPromise;

            continue;
          }

          const variablesResult = await command(
            "-stack-list-variables --all-values",
          );

          const { variables: allVariables, isArg } = parseMiVariables(
            variablesResult.body,
          );

          // Clean compiler internals and evaluate vectors and pointers
          delete allVariables["this"];
          delete allVariables["sol"];

          for (const [varName, varVal] of Object.entries(allVariables)) {
            if (typeof varVal === "string") {
              // Priority queue / Heap extraction (fast 1-command query)
              if (
                varVal.includes("priority_queue") ||
                (varVal.includes("{c = {") && varVal.includes("_Vector_base"))
              ) {
                try {
                  const sizeEval = await command(
                    `-data-evaluate-expression "${varName}.c._M_impl._M_finish - ${varName}.c._M_impl._M_start"`,
                  );

                  const sizeMatch = sizeEval.body.match(/value="(-?\d+)"/);

                  const heapSize = sizeMatch
                    ? Math.max(0, Number(sizeMatch[1]))
                    : 0;

                  allVariables[varName] = `MinHeap (size: ${heapSize})`;

                  allVariables[`${varName}.size`] = String(heapSize);
                } catch {
                  allVariables[varName] = "MinHeap";
                }

                continue;
              }

              // Dynamic 2D vectors / matrices extraction from GDB (live evaluation on each step)
              if (
                varVal.includes("_Vector_base<std::vector") ||
                varVal.includes("<std::_Vector_base<std::vector") ||
                varVal.includes("std::vector<std::vector") ||
                (varVal.includes("_Vector_base") &&
                  varVal.includes("vector<int>")) ||
                (/mat|matrix|grid/i.test(varName) &&
                  varVal.includes("_Vector_base"))
              ) {
                try {
                  const numRowsEval = await command(
                    `-data-evaluate-expression "${varName}._M_impl._M_finish - ${varName}._M_impl._M_start"`,
                    600,
                  );

                  const numRowsMatch =
                    numRowsEval.body.match(/value="(-?\d+)"/);

                  const numRows = numRowsMatch ? Number(numRowsMatch[1]) : 0;

                  if (numRows > 0 && numRows <= 10) {
                    const rows = [];

                    for (let r = 0; r < numRows; r++) {
                      const rowSizeEval = await command(
                        `-data-evaluate-expression "${varName}._M_impl._M_start[${r}]._M_impl._M_finish - ${varName}._M_impl._M_start[${r}]._M_impl._M_start"`,
                        600,
                      );

                      const rowSizeMatch =
                        rowSizeEval.body.match(/value="(-?\d+)"/);

                      const rowSize = rowSizeMatch
                        ? Number(rowSizeMatch[1])
                        : 0;

                      if (rowSize > 0 && rowSize <= 20) {
                        const rowElemsEval = await command(
                          `-data-evaluate-expression "*${varName}._M_impl._M_start[${r}]._M_impl._M_start@${rowSize}"`,
                          800,
                        );

                        const match = rowElemsEval.body.match(
                          /value="((?:\\.|[^"\\])*)"/,
                        );

                        if (match) {
                          const rawRow = miDecode(match[1]);

                          rows.push(
                            rawRow.replace(/\{/g, "[").replace(/\}/g, "]"),
                          );
                        }
                      }
                    }

                    if (rows.length === numRows) {
                      const matStr = `[${rows.join(", ")}]`;

                      matrixCache.set(varName, matStr);

                      allVariables[varName] = matStr;

                      continue;
                    }
                  }
                } catch {
                  // Fallback to last known matrix state if evaluation temporary fails
                }

                const fallbackMat = matrixCache.get(varName) || "<unavailable>";

                allVariables[varName] = fallbackMat;

                continue;
              }

              // Evaluate std::vector internals to show elements safely
              if (
                varVal.includes("_Vector_base") ||
                varVal.includes("_M_impl")
              ) {
                try {
                  const sizeEval = await command(
                    `-data-evaluate-expression "${varName}._M_impl._M_finish - ${varName}._M_impl._M_start"`,
                  );

                  const sizeMatch = sizeEval.body.match(/value="(-?\d+)"/);

                  const size = sizeMatch ? Number(sizeMatch[1]) : -1;

                  if (size === 0) {
                    allVariables[varName] = "[]";

                    continue;
                  } else if (size > 0 && size <= 50) {
                    const vecEval = await command(
                      `-data-evaluate-expression "*${varName}._M_impl._M_start@${size}"`,
                    );

                    const match = vecEval.body.match(
                      /value="((?:\\.|[^"\\])*)"/,
                    );

                    if (match) {
                      allVariables[varName] = miDecode(match[1]);

                      continue;
                    }
                  }
                } catch {
                  // Ignore if vector cannot be evaluated
                }
              }

              // Evaluate std::unordered_map / std::unordered_set / std::map / std::set internals safely
              if (
                varVal.includes("_Hashtable") ||
                varVal.includes("_M_h =") ||
                varVal.includes("<std::__detail::_Hashtable") ||
                varVal.includes("_Rb_tree")
              ) {
                const countMatch =
                  varVal.match(/_M_element_count\s*=\s*(\d+)/) ||
                  varVal.match(/_M_node_count\s*=\s*(\d+)/);

                const elemCount = countMatch ? countMatch[1] : null;

                const isSet =
                  /set/i.test(varName) ||
                  (!varVal.includes("_Select2nd") &&
                    varVal.includes("_Identity"));

                const typeLabel = isSet ? "unordered_set" : "unordered_map";

                if (elemCount !== null) {
                  allVariables[varName] =
                    `${typeLabel} (${elemCount} ${Number(elemCount) === 1 ? "element" : "elements"})`;

                  allVariables[`${varName}.size`] = elemCount;
                } else {
                  allVariables[varName] = typeLabel;
                }

                continue;
              }

              // Remove empty dummy struct/class objects (sol, comp, compare, etc.)
              if (
                (varVal.trim() === "{<No data fields>}" ||
                  varVal.trim() === "<No data fields>" ||
                  varVal.includes("<No data fields>")) &&
                !varVal.includes("_Vector_base") &&
                !varVal.includes("_M_impl")
              ) {
                delete allVariables[varName];

                continue;
              }

              // Dereference pointer to structs / nodes (cached by pointer address)
              const ptrAddress = varVal.trim();

              if (/^0x[0-9a-fA-F]+$/.test(ptrAddress)) {
                if (ptrCache.has(ptrAddress)) {
                  const cachedFields = ptrCache.get(ptrAddress);

                  for (const [k, v] of Object.entries(cachedFields)) {
                    allVariables[`${varName}->${k}`] = v;
                  }
                } else {
                  try {
                    const ptrEval = await command(
                      `-data-evaluate-expression "*${varName}"`,
                      800,
                    );

                    const match = ptrEval.body.match(
                      /value="((?:\\.|[^"\\])*)"/,
                    );

                    if (match) {
                      const deref = miDecode(match[1]);

                      if (
                        deref &&
                        !deref.includes("<No data fields>") &&
                        !deref.includes("error")
                      ) {
                        allVariables[`*${varName}`] = deref;

                        const fieldMap = {};

                        const fieldMatches = [
                          ...deref.matchAll(/([A-Za-z_]\w*)\s*=\s*([^,}]+)/g),
                        ];

                        for (const fm of fieldMatches) {
                          allVariables[`${varName}->${fm[1]}`] = fm[2].trim();

                          fieldMap[fm[1]] = fm[2].trim();
                        }

                        ptrCache.set(ptrAddress, fieldMap);
                      }
                    }
                  } catch {
                    // Ignore
                  }
                }
              }
            }
          }

          const variables = hideNotYetDeclaredVariables(
            allVariables,
            currentLine,
            declarationLines,
            forVariables,
            isArg,
          );

          let depth = null;

          try {
            const depthResult = await command("-stack-info-depth");

            const depthMatch = depthResult.body.match(/depth="(\d+)"/);

            if (depthMatch) {
              depth = Number(depthMatch[1]);
            }
          } catch {
            // Leave depth unknown if GDB cannot provide it.
          }

          let callStack = [];

          if (Number.isInteger(depth) && depth > 0) {
            try {
              const maxLevel = Math.min(depth - 1, 29);

              const stackResult = await command(
                `-stack-list-frames 0 ${maxLevel}`,
              );

              const frames = extractMiObjects(stackResult.body);

              for (const frameInfo of frames) {
                const levelText = parseMiStringField(frameInfo, "level");

                const lineText = parseMiStringField(frameInfo, "line");

                const file =
                  parseMiStringField(frameInfo, "file") ||
                  parseMiStringField(frameInfo, "fullname");

                if (!/^\d+$/.test(levelText)) continue;

                if (!file.endsWith("main.cpp")) continue;

                const originalLine = getOriginalLine(
                  sourceMap,
                  Number(lineText),
                );

                if (originalLine === null) continue;

                callStack.push({
                  level: Number(levelText),
                  function: normalizeFunctionName(
                    parseMiStringField(frameInfo, "func"),
                  ),
                  line: originalLine,
                });
              }
            } catch {
              callStack = [];
            }
          }
          const lastSnap = snapshots[snapshots.length - 1];

          const isSameLine =
            lastSnap &&
            lastSnap.line === mappedLine &&
            lastSnap.function === displayFunctionName &&
            lastSnap.depth === depth;

          const isSameVars =
            lastSnap &&
            JSON.stringify(lastSnap.variables) === JSON.stringify(variables);

          if (!isSameLine || !isSameVars) {
            const rawSrcLine = (sourceCodeLines[mappedLine - 1] || "").trim();

            snapshots.push({
              step: snapshots.length + 1,
              line: mappedLine,
              sourceLine: rawSrcLine,
              note: "",
              function: displayFunctionName,
              variables,
              stdout: targetOutput,
              reason: (stop.match(/reason="([^"]+)"/) || [])[1] || "stopped",
              phase: "source-stop",
              depth,
              callStack,
            });
          }

          // Decide whether to step into or step over:
          // If the line calls a custom user helper function (e.g. solve, merge, dfs), step into it.
          // Otherwise, step over with -exec-next to keep the dry run clean and fast without constructor noise.
          const currentSrcLine = (sourceCodeLines[mappedLine - 1] || "").trim();

          const callsUserHelper = Array.from(userFunctionNames).some(
            (fn) =>
              fn !== "main" &&
              !/^(?:Node|TreeNode|ListNode|compare)$/.test(fn) &&
              new RegExp(`\\b${fn}\\s*\\(`).test(currentSrcLine),
          );

          const stepCmd = callsUserHelper ? "-exec-step" : "-exec-next";

          const nextStopPromise = waitForStop();

          await command(stepCmd);

          stop = await nextStopPromise;
        }

        addStepNotes(snapshots);

        const result = {
          ok: true,
          snapshots,
          stdout: targetOutput,
          steps: snapshots.length,
          truncated:
            snapshots.length >= MAX_TRACE_STEPS ||
            stopCount >= MAX_TRACE_STEPS * 8,
        };

        try {
          await command("-gdb-exit", 1500);
        } catch {
          // GDB may already have exited.
        }

        cleanup();

        gdb.kill();

        resolve(result);
      } catch (error) {
        cleanup();

        gdb.kill();

        if (snapshots.length > 0) {
          addStepNotes(snapshots);

          resolve({
            ok: true,
            snapshots,
            stdout: targetOutput,
            steps: snapshots.length,
            truncated: true,
            timedOut: true,
            executionOk: false,
            executionMessage: `Trace stopped: ${error.message}`,
          });

          return;
        }

        reject(
          new Error(
            `${error.message}${stderrOutput ? `\n${stderrOutput}` : ""}`,
          ),
        );
      }
    }

    trace();
  });
}

// ------------------------------------------------------
// PYTHON TRACE ENGINE (Milestone 6)
// ------------------------------------------------------

function runPythonTrace(code, rawStdin = "") {
  return new Promise((resolve, reject) => {
    const runnerScript = `
import sys, json, io, os, base64, types, ast, operator, uuid

class TraceRunner:
    def __init__(self, max_steps=300):
        self.max_steps = max_steps
        self.snapshots = []
        self.step_count = 0
        self.exc_frames = {}
        self.frame_ids = {}
        self.next_frame_id = 0
        self.stdout_capture = io.StringIO()
        self.orig_stdout = sys.stdout

    def tracer(self, frame, event, arg):
        if self.step_count >= self.max_steps:
            return None

        if frame.f_code.co_filename != '<user_code>':
            return self.tracer

        if '__qualname__' in frame.f_locals and frame.f_code.co_name != '<module>':
            return self.tracer

        if event == 'exception':
            self.exc_frames[id(frame)] = type(arg[1]).__name__ + ': ' + str(arg[1])
            return self.tracer

        if event == 'line':
            self.exc_frames.pop(id(frame), None)

        if event in ('line', 'return', 'calculation'):
            frame_key = id(frame)

            if frame_key not in self.frame_ids:
                self.next_frame_id += 1
                self.frame_ids[frame_key] = self.next_frame_id

            frame_id = self.frame_ids[frame_key]

            reason = 'exception' if event == 'return' and frame_key in self.exc_frames else event

            phase = 'before' if reason == 'line' else reason

            self.step_count += 1

            visible_vars = {}
            call_stack = []

            f = frame

            while f is not None:
                if f.f_code.co_filename == '<user_code>':
                    call_stack.append({
                        'level': len(call_stack),
                        'frameId': self.frame_ids.get(id(f)),
                        'function': f.f_code.co_name if f.f_code.co_name != '<module>' else 'main',
                        'line': f.f_lineno
                    })

                f = f.f_back

            depth = len(call_stack)

            for k, v in frame.f_locals.items():
                if k.startswith('__'):
                    continue

                if isinstance(v, (
                    types.FunctionType,
                    types.BuiltinFunctionType,
                    types.MethodType,
                    types.ModuleType,
                    type
                )):
                    continue

                if isinstance(v, (int, float, bool, str)):
                    visible_vars[k] = str(v)

                elif isinstance(v, (list, tuple)):
                    visible_vars[k] = str(v)

                elif hasattr(v, '__dict__'):
                    visible_vars[k] = str(v.__dict__)

                else:
                    visible_vars[k] = repr(v)

            self.snapshots.append({
                'step': self.step_count,
                'line': arg['line'] if event == 'calculation' else frame.f_lineno,
                'function': frame.f_code.co_name if frame.f_code.co_name != '<module>' else 'main',
                'variables': visible_vars,
                'stdout': self.stdout_capture.getvalue(),
                'reason': reason,
                'phase': phase,
                'calculation': arg if event == 'calculation' else None,
                'frameId': frame_id,
                'depth': depth,
                'callStack': call_stack,
                'returnValue': (
                    self.exc_frames.get(frame_key)
                    if frame_key in self.exc_frames
                    else repr(arg)
                ) if event == 'return' else None
            })

            if event == 'return':
                self.frame_ids.pop(frame_key, None)
                self.exc_frames.pop(frame_key, None)

        return self.tracer


user_code = base64.b64decode(
    os.environ.get('DRYRUN_USER_CODE', '')
).decode('utf8')

runner = TraceRunner()

sys.stdout = runner.stdout_capture


helper_name = '__dryrun_calc_' + uuid.uuid4().hex + '__'

operators = {
    'Add': ('+', operator.add),
    'Sub': ('-', operator.sub),
    'Mult': ('*', operator.mul),
    'Div': ('/', operator.truediv),
    'FloorDiv': ('//', operator.floordiv),
    'Mod': ('%', operator.mod),
    'Pow': ('**', operator.pow),

    'IAdd': ('+', operator.iadd),
    'ISub': ('-', operator.isub),
    'IMult': ('*', operator.imul),
    'IDiv': ('/', operator.itruediv),
    'IFloorDiv': ('//', operator.ifloordiv),
    'IMod': ('%', operator.imod),
    'IPow': ('**', operator.ipow)
}


class CalculationTransformer(ast.NodeTransformer):

    def visit_FunctionDef(self, node):
        node.body = [
            self.visit(stmt)
            for stmt in node.body
        ]

        return node

    visit_AsyncFunctionDef = visit_FunctionDef

    def visit_Lambda(self, node):
        node.body = self.visit(node.body)

        return node

    def visit_AnnAssign(self, node):
        if node.value is not None:
            node.value = self.visit(node.value)

        return node

    def visit_Match(self, node):
        return node

    def visit_AugAssign(self, node):
        node = self.generic_visit(node)

        kind = 'I' + type(node.op).__name__

        if (
            kind not in operators
            or not isinstance(node.target, ast.Name)
        ):
            return node

        call = ast.Call(
            func=ast.Name(
                id=helper_name,
                ctx=ast.Load()
            ),
            args=[
                ast.Constant(kind),
                ast.Name(
                    id=node.target.id,
                    ctx=ast.Load()
                ),
                node.value,
                ast.Constant(node.lineno)
            ],
            keywords=[]
        )

        assignment = ast.Assign(
            targets=[node.target],
            value=call
        )

        return ast.copy_location(assignment, node)

    def visit_BinOp(self, node):
        node = self.generic_visit(node)

        kind = type(node.op).__name__

        if kind not in operators:
            return node

        call = ast.Call(
            func=ast.Name(
                id=helper_name,
                ctx=ast.Load()
            ),
            args=[
                ast.Constant(kind),
                node.left,
                node.right,
                ast.Constant(node.lineno)
            ],
            keywords=[]
        )

        return ast.copy_location(call, node)


def calculate(kind, left, right, line):

    symbol, operation = operators[kind]

    result = operation(left, right)

    if (
        runner.step_count < runner.max_steps
        and type(left) in (int, float)
        and type(right) in (int, float)
        and type(result) in (int, float)
    ):
        try:
            data = {
                'left': repr(left),
                'operator': symbol,
                'right': repr(right),
                'result': repr(result),
                'line': line
            }

            if max(
                len(data[key])
                for key in ('left', 'right', 'result')
            ) <= 100:

                runner.tracer(
                    sys._getframe(1),
                    'calculation',
                    data
                )

        except Exception:
            pass

    return result


try:
    original = compile(
        user_code,
        '<user_code>',
        'exec'
    )

    tree = ast.parse(
        user_code,
        filename='<user_code>'
    )

    tree = CalculationTransformer().visit(tree)

    ast.fix_missing_locations(tree)

    try:
        compiled = compile(
            tree,
            '<user_code>',
            'exec'
        )

    except (SyntaxError, ValueError, TypeError):
        compiled = original

    sys.settrace(runner.tracer)

    exec(compiled, {
        helper_name: calculate
    })

except BaseException as e:

    sys.settrace(None)

    sys.stdout = runner.orig_stdout

    if isinstance(e, SyntaxError) or not runner.snapshots:

        print(json.dumps({
            'ok': False,
            'message': type(e).__name__ + ': ' + str(e)
        }))

    else:

        print(json.dumps({
            'ok': True,
            'snapshots': runner.snapshots,
            'stdout': runner.stdout_capture.getvalue(),
            'steps': len(runner.snapshots),
            'truncated': False,
            'error': type(e).__name__ + ': ' + str(e)
        }))

    sys.exit(0)


sys.settrace(None)

sys.stdout = runner.orig_stdout

print(json.dumps({
    'ok': True,
    'snapshots': runner.snapshots,
    'stdout': runner.stdout_capture.getvalue(),
    'steps': len(runner.snapshots),
    'truncated': len(runner.snapshots) >= runner.max_steps
}))
`;

    const py = spawn("python", ["-u", "-c", runnerScript], {
      windowsHide: true,

      stdio: ["pipe", "pipe", "pipe"],

      env: {
        ...process.env,

        DRYRUN_USER_CODE: Buffer.from(code, "utf8").toString("base64"),
      },
    });

    if (py.stdin) {
      py.stdin.on("error", () => {});
    }

    let stdoutData = "";
    let stderrData = "";

    const timer = setTimeout(() => {
      py.kill();

      reject(
        new Error("Python execution timed out. Check for infinite loops."),
      );
    }, 12000);

    py.on("error", (error) => {
      clearTimeout(timer);

      reject(error);
    });

    py.stdout.on("data", (chunk) => {
      stdoutData += chunk.toString("utf8");
    });

    py.stderr.on("data", (chunk) => {
      stderrData += chunk.toString("utf8");
    });

    py.on("close", (code) => {
      clearTimeout(timer);

      try {
        const parsed = JSON.parse(stdoutData.trim());

        if (!parsed.ok) {
          reject(new Error(parsed.message || "Python execution failed."));
        } else {
          resolve(parsed);
        }
      } catch {
        reject(
          new Error(
            stderrData || stdoutData || "Python exited with code " + code,
          ),
        );
      }
    });

    if (rawStdin && py.stdin) {
      py.stdin.write(rawStdin);

      py.stdin.end();
    } else if (py.stdin) {
      py.stdin.end();
    }
  });
}

// ------------------------------------------------------
// AI EXPLANATION ENGINE (Milestone 5)
// ------------------------------------------------------

function generateHeuristicExplanation({
  code,
  currentSnapshot,
  previousSnapshot,
  stepIndex,
  totalSteps,
}) {
  const lineNo = currentSnapshot?.line;

  const currVars = currentSnapshot?.variables || {};

  const prevVars = previousSnapshot?.variables || {};

  const codeLines = String(code || "").split(/\r?\n/);

  const codeLine =
    lineNo && codeLines[lineNo - 1] ? codeLines[lineNo - 1].trim() : "";

  const changed = [];

  for (const [key, val] of Object.entries(currVars)) {
    if (prevVars[key] !== val) {
      changed.push({
        name: key,
        from: prevVars[key] ?? "undefined",
        to: val,
      });
    }
  }

  let intent = "Code Execution";

  let why = `The debugger reached line ${lineNo}: \`${codeLine}\`.`;

  let complexityHint = "O(1) step execution";

  if (codeLine.startsWith("for") || codeLine.startsWith("while")) {
    intent = "Loop Condition Check";

    why = `Evaluating loop boundary condition: \`${codeLine}\`. If condition evaluates to true, the loop body executes; otherwise, execution breaks past the loop.`;

    complexityHint = "Controls loop iterations";
  } else if (codeLine.startsWith("if")) {
    intent = "Conditional Branching";

    why = `Evaluating decision condition: \`${codeLine}\`. Decides whether to enter branch or skip.`;

    complexityHint = "Branch condition evaluation";
  } else if (
    /swap|temp/i.test(codeLine) ||
    changed.some((c) => /temp|a\[|arr\[/i.test(c.name))
  ) {
    intent = "Data Structure Swap / Update";

    why = `Physical memory mutation: values are being swapped or reassigned in place.`;

    complexityHint = "In-place memory mutation O(1)";
  } else if (
    /left\+\+|right--|\+\+i|\+\+j|low =|high =|curr =/i.test(codeLine)
  ) {
    intent = "Pointer Window Update";

    why = `Advancing or shifting pointers (\`${codeLine}\`) to adjust the active search or iteration window.`;

    complexityHint = "Pointer shift O(1)";
  } else if (currentSnapshot?.reason === "return") {
    intent = "Function Return";

    why = "The current function is returning control to its caller.";
  } else if (/^return\b/.test(codeLine)) {
    intent = "Return Statement";

    why = "Execution reached a return statement.";
  } else if (stepIndex >= totalSteps - 1) {
    intent = "Last Recorded Step";

    why = "This is the last recorded execution step.";
  }

  const detailLines = [];

  if (changed.length > 0) {
    detailLines.push("Memory mutations at this step:");

    changed.forEach((c) => {
      detailLines.push(`• **${c.name}**: ${c.from} ➔ ${c.to}`);
    });
  } else {
    detailLines.push(
      "No variable values were mutated at this step (condition or evaluation check).",
    );
  }

  return {
    summary: `${intent} · Line ${lineNo || "?"}`,
    intent,
    codeLine,
    explanation: why,
    mutations: changed,
    details: detailLines.join("\n"),
    complexityHint,
  };
}

async function explainExecutionStep(payload) {
  const {
    code,
    language,
    currentSnapshot,
    previousSnapshot,
    stepIndex,
    totalSteps,
  } = payload;

  const heuristic = generateHeuristicExplanation({
    code,
    currentSnapshot,
    previousSnapshot,
    stepIndex,
    totalSteps,
  });

  if (process.env.GEMINI_API_KEY) {
    try {
      const prompt = `You are an expert Data Structures & Algorithms (DSA) tutor in DryRun3D.
Explain this single execution step for a student:
Language: ${language || "C++"}
Code:
\`\`\`
${code}
\`\`\`
Current Step: ${stepIndex + 1} of ${totalSteps}
Line executing: Line ${currentSnapshot?.line}: "${heuristic.codeLine}"
Variables at this step: ${JSON.stringify(currentSnapshot?.variables || {})}
Variables before this step: ${JSON.stringify(previousSnapshot?.variables || {})}

Provide a concise, friendly, 3-sentence explanation:
1. What physical action happens (e.g., pointer moves, elements compare/swap).
2. Why this happened (the logic or invariant behind it).
3. The algorithmic progress (how this moves toward the final goal).
Be clear and educational for LeetCode learners.`;

      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        },
      );

      if (resp.ok) {
        const geminiData = await resp.json();

        const aiText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (aiText) {
          return {
            ...heuristic,
            aiExplanation: aiText.trim(),
            source: "gemini",
          };
        }
      }
    } catch {
      // Fallback to heuristic
    }
  }

  return {
    ...heuristic,
    aiExplanation: heuristic.explanation,
    source: "heuristic",
  };
}

// ------------------------------------------------------
// AUTO-HARNESS FOR LEETCODE / GFG SNIPPETS
// ------------------------------------------------------

/**
 * Parse a raw C++ parameter list string into individual param descriptors.
 * E.g. "vector<vector<int>>& mat, int target" → [{type:"vector<vector<int>>&", name:"mat"}, {type:"int", name:"target"}]
 * Handles nested angle brackets (vector<vector<int>>), references (&), pointers (*), const, etc.
 */
function parseCppParams(paramString) {
  const params = [];
  const raw = (paramString || "").trim();

  if (!raw) return params;

  // Split on commas respecting angle-bracket nesting
  const parts = [];

  let depth = 0;
  let current = "";

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];

    if (ch === "<") depth++;
    else if (ch === ">") depth--;
    else if (ch === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
      continue;
    }

    current += ch;
  }

  if (current.trim()) parts.push(current.trim());

  for (const part of parts) {
    // Extract name (last word) and type (everything before it)
    const cleaned = part.replace(/\s+/g, " ").trim();

    const nameMatch = cleaned.match(/([A-Za-z_]\w*)(\s*(?:\[\d*\]))*\s*$/);

    if (nameMatch) {
      const name = nameMatch[1];

      let type = cleaned.slice(0, cleaned.lastIndexOf(name)).trim();

      if (nameMatch[2]) type += nameMatch[2];

      params.push({
        type,
        name,
        raw: cleaned,
      });
    }
  }

  return params;
}

/**
 * Convert raw user input into valid C++ literal syntax.
 */
function formatCppLiteral(typeStr, rawVal) {
  if (rawVal === undefined || rawVal === null) return null;

  let valStr = String(rawVal).trim();

  if (!valStr) return null;

  // Insert missing commas between bracketed inner lists
  valStr = valStr.replace(/\]\s*\[/g, "], [");

  const t = typeStr
    .replace(/\bconst\b/g, "")
    .replace(/&/g, "")
    .trim();

  // 2D vector
  if (/vector\s*<\s*vector/.test(t)) {
    try {
      const parsed = JSON.parse(valStr);

      if (Array.isArray(parsed)) {
        const rows = parsed.map((r) =>
          Array.isArray(r) ? `{${r.join(", ")}}` : `{${r}}`,
        );

        return `{\n        ${rows.join(",\n        ")}\n    }`;
      }
    } catch {
      return valStr
        .replace(/\]\s*\[/g, "], [")
        .replace(/\[/g, "{")
        .replace(/\]/g, "}");
    }
  }

  // 1D vector
  if (/vector\s*</.test(t)) {
    try {
      const parsed = JSON.parse(valStr);

      if (Array.isArray(parsed)) {
        return `{${parsed
          .map((x) => (typeof x === "string" ? `"${x}"` : x))
          .join(", ")}}`;
      }
    } catch {
      const cleaned = valStr.replace(/^\[|\s*\]$/g, "").trim();

      return `{${cleaned}}`;
    }
  }

  // string
  if (/\bstring\b/.test(t) || /char\s*\*/.test(t)) {
    if (valStr.startsWith('"') && valStr.endsWith('"')) {
      return valStr;
    }

    return JSON.stringify(valStr);
  }

  // bool
  if (/\bbool\b/.test(t)) {
    return /true|1/i.test(valStr) ? "true" : "false";
  }

  // Numbers (int, double, float, long)
  if (/\b(?:int|double|float|long|short|unsigned|size_t)\b/.test(t)) {
    const num = Number(valStr);

    return isNaN(num) ? valStr : String(num);
  }

  return valStr;
}

/**
 * Given a parsed parameter, generate a C++ variable declaration + initialization
 * that provides reasonable test data for dry-running, respecting customArgs if provided.
 */
function generateTestArg(param, funcName = "", customArgs = {}) {
  const t = param.type
    .replace(/\bconst\b/g, "")
    .replace(/&/g, "")
    .trim();

  const n = param.name;

  const customVal =
    customArgs && customArgs[n] !== undefined ? customArgs[n] : null;

  // vector<vector<int>>
  if (/vector\s*<\s*vector\s*<\s*int/.test(t)) {
    const defaultVal =
      "[[4, 7, 9, 12, 15], [0, 8, 10, 14, 20], [6, 12, 16, 30, 50]]";

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : `{\n        {4, 7, 9, 12, 15},\n        {0, 8, 10, 14, 20},\n        {6, 12, 16, 30, 50}\n    }`;

    return {
      decl: `vector<vector<int>> ${n} = ${init};`,
      arg: n,
      detectedParam: {
        name: n,
        type: param.type,
        defaultVal,
      },
    };
  }

  // vector<vector<string>>
  if (/vector\s*<\s*vector\s*<\s*string/.test(t)) {
    const defaultVal = '[["a", "b"], ["c", "d"]]';

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : `{{"a","b"},{"c","d"}}`;

    return {
      decl: `vector<vector<string>> ${n} = ${init};`,
      arg: n,
      detectedParam: {
        name: n,
        type: param.type,
        defaultVal,
      },
    };
  }

  // vector<pair<int,int>>
  if (/vector\s*<\s*pair/.test(t)) {
    const defaultVal = "[[1, 2], [3, 4], [5, 6]]";

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : `{{1,2},{3,4},{5,6}}`;

    return {
      decl: `vector<pair<int,int>> ${n} = ${init};`,
      arg: n,
      detectedParam: {
        name: n,
        type: param.type,
        defaultVal,
      },
    };
  }

  // vector<string>
  if (/vector\s*<\s*string/.test(t)) {
    const defaultVal = '["flower", "flow", "flight"]';

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : `{"flower", "flow", "flight"}`;

    return {
      decl: `vector<string> ${n} = ${init};`,
      arg: n,
      detectedParam: {
        name: n,
        type: param.type,
        defaultVal,
      },
    };
  }

  // vector<char>
  if (/vector\s*<\s*char/.test(t)) {
    const defaultVal = '["h", "e", "l", "l", "o"]';

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : `{'h', 'e', 'l', 'l', 'o'}`;

    return {
      decl: `vector<char> ${n} = ${init};`,
      arg: n,
      detectedParam: {
        name: n,
        type: param.type,
        defaultVal,
      },
    };
  }

  // vector<bool>
  if (/vector\s*<\s*bool/.test(t)) {
    const defaultVal = "[true, false, true, true]";

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : `{true, false, true, true}`;

    return {
      decl: `vector<bool> ${n} = ${init};`,
      arg: n,
      detectedParam: {
        name: n,
        type: param.type,
        defaultVal,
      },
    };
  }

  // vector<double> / vector<float>
  if (/vector\s*<\s*(?:double|float)/.test(t)) {
    const defaultVal = "[1.5, 2.7, 3.14, 0.5]";

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : `{1.5, 2.7, 3.14, 0.5}`;

    return {
      decl: `vector<double> ${n} = ${init};`,
      arg: n,
      detectedParam: {
        name: n,
        type: param.type,
        defaultVal,
      },
    };
  }

  // vector<int> (most common)
  if (/vector\s*<\s*(?:int|long|unsigned)/.test(t)) {
    const defaultVal = /freq|duplicate|majority|mode|count/i.test(funcName)
      ? "[1, 3, 2, 1, 4, 1]"
      : /search|binary|bisect|lower|upper/i.test(funcName)
        ? "[1, 3, 5, 8, 9]"
        : "[5, 2, 8, 1, 9]";

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : defaultVal.replace(/\[/g, "{").replace(/\]/g, "}");

    return {
      decl: `vector<int> ${n} = ${init};`,
      arg: n,
      detectedParam: {
        name: n,
        type: param.type,
        defaultVal,
      },
    };
  }

  // vector<Node*> / vector<ListNode*> (e.g. Merge K Sorted Lists)
  if (/vector\s*<\s*(?:Node|ListNode)\s*\*/.test(t)) {
    const isNode = /Node\s*\*/.test(t) && !/ListNode/.test(t);

    const structName = isNode ? "Node" : "ListNode";

    const defaultVal = "[[1, 3, 7], [2, 4, 8], [9]]";

    let lists = [[1, 3, 7], [2, 4, 8], [9]];

    if (customVal !== null && String(customVal).trim() !== "") {
      try {
        const cleanedVal = String(customVal)
          .trim()
          .replace(/\]\s*\[/g, "], [");

        const parsed = JSON.parse(cleanedVal);

        if (Array.isArray(parsed) && parsed.length > 0) {
          lists = parsed.map((row) =>
            Array.isArray(row) ? row.map(Number) : [Number(row)],
          );
        }
      } catch {
        // Fallback
      }
    }

    const listCalls = lists
      .map((row) => `makeList({${row.join(", ")}})`)
      .join(",\n        ");

    const decl = `auto makeList = [](const vector<int>& vals) -> ${structName}* {
        ${structName}* head = nullptr;
        ${structName}* tail = nullptr;
        for (int v : vals) {
            ${structName}* n = new ${structName}(v);
            if (!head) head = tail = n;
            else { tail->next = n; tail = n; }
        }
        return head;
    };
    vector<${structName}*> ${n} = {
        ${listCalls}
    };`;

    return {
      decl,
      arg: n,
      detectedParam: {
        name: n,
        type: param.type,
        defaultVal,
      },
    };
  }

  // generic vector<T>
  if (/vector\s*</.test(t)) {
    const defaultVal = "[5, 2, 8, 1]";

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : `{5, 2, 8, 1}`;

    return {
      decl: `vector<int> ${n} = ${init};`,
      arg: n,
      detectedParam: {
        name: n,
        type: param.type,
        defaultVal,
      },
    };
  }

  // set / unordered_set
  if (/(?:unordered_)?set\s*<\s*int/.test(t)) {
    const defaultVal = "[1, 3, 5, 7]";

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : `{1, 3, 5, 7}`;

    return {
      decl: `${t.replace(/&/g, "")} ${n} = ${init};`,
      arg: n,
      detectedParam: {
        name: n,
        type: param.type,
        defaultVal,
      },
    };
  }

  // map / unordered_map
  if (/(?:unordered_)?map\s*</.test(t)) {
    const defaultVal = "[[1, 2], [3, 4]]";

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : `{{1, 2}, {3, 4}}`;

    return {
      decl: `${t.replace(/&/g, "")} ${n} = ${init};`,
      arg: n,
      detectedParam: {
        name: n,
        type: param.type,
        defaultVal,
      },
    };
  }

  // queue / stack / deque / priority_queue
  if (/(?:queue|stack|deque|priority_queue)\s*</.test(t)) {
    return {
      decl: `${t.replace(/&/g, "")} ${n};`,
      arg: n,
      detectedParam: {
        name: n,
        type: param.type,
        defaultVal: "",
      },
    };
  }

  // string
  if (/\bstring\b/.test(t)) {
    const defaultVal = '"hello"';

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : defaultVal;

    return {
      decl: `string ${n} = ${init};`,
      arg: n,
      detectedParam: {
        name: n,
        type: param.type,
        defaultVal,
      },
    };
  }

  // C-string
  if (/char\s*\*/.test(t)) {
    const defaultVal = '"hello"';

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : defaultVal;

    return {
      decl: `const char* ${n} = ${init};`,
      arg: n,
      detectedParam: { name: n, type: param.type, defaultVal },
    };
  }

  // Node* (e.g. singly-linked list / tree node)
  if (/\bNode\s*\*/.test(t)) {
    const defaultVal = "[1, 2, 3, 4, 5]";

    let vals = [1, 2, 3, 4, 5];

    if (customVal !== null && String(customVal).trim() !== "") {
      try {
        const parsed = JSON.parse(String(customVal).trim());

        if (Array.isArray(parsed) && parsed.length > 0)
          vals = parsed.map(Number);
      } catch {
        // Fallback
      }
    }

    const decl = `auto makeSingleNodeList = [](const vector<int>& vals) -> Node* {
        Node* head = nullptr;
        Node* tail = nullptr;
        for (int v : vals) {
            Node* n = new Node(v);
            if (!head) head = tail = n;
            else { tail->next = n; tail = n; }
        }
        return head;
    };
    Node* ${n} = makeSingleNodeList({${vals.join(", ")}});`;

    return {
      decl,
      arg: n,
      detectedParam: { name: n, type: param.type, defaultVal },
    };
  }

  // ListNode*
  if (/ListNode/.test(t)) {
    const defaultVal = "[1, 2, 3, 4, 5]";

    let vals = [1, 2, 3, 4, 5];

    if (customVal !== null && String(customVal).trim() !== "") {
      try {
        const parsed = JSON.parse(String(customVal).trim());

        if (Array.isArray(parsed) && parsed.length > 0)
          vals = parsed.map(Number);
      } catch {
        // Fallback
      }
    }

    const decl = `auto makeSingleList = [](const vector<int>& vals) -> ListNode* {
        ListNode* head = nullptr;
        ListNode* tail = nullptr;
        for (int v : vals) {
            ListNode* n = new ListNode(v);
            if (!head) head = tail = n;
            else { tail->next = n; tail = n; }
        }
        return head;
    };
    ListNode* ${n} = makeSingleList({${vals.join(", ")}});`;

    return {
      decl,
      arg: n,
      detectedParam: { name: n, type: param.type, defaultVal },
    };
  }

  // TreeNode*
  if (/TreeNode/.test(t)) {
    const defaultVal = "[4, 2, 7, 1, 3]";

    return {
      decl: `TreeNode* ${n} = new TreeNode(4, new TreeNode(2, new TreeNode(1), new TreeNode(3)), new TreeNode(7));`,
      arg: n,
      detectedParam: { name: n, type: param.type, defaultVal },
    };
  }

  // C-array
  if (/int\s*\[\s*\]/.test(param.raw) || /int\s*\*/.test(t)) {
    const defaultVal = "[5, 2, 8, 1]";

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : `{5, 2, 8, 1}`;

    return {
      decl: `int ${n}[] = ${init};`,
      arg: n,
      isArray: true,
      detectedParam: { name: n, type: param.type, defaultVal },
    };
  }

  // bool
  if (/\bbool\b/.test(t)) {
    const defaultVal = "true";

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : defaultVal;

    return {
      decl: `bool ${n} = ${init};`,
      arg: n,
      detectedParam: { name: n, type: param.type, defaultVal },
    };
  }

  // double/float
  if (/\b(?:double|float)\b/.test(t)) {
    const defaultVal = "3.14";

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : defaultVal;

    return {
      decl: `double ${n} = ${init};`,
      arg: n,
      detectedParam: { name: n, type: param.type, defaultVal },
    };
  }

  // int / size_t / short / long / unsigned
  if (/\b(?:int|size_t|short|long|unsigned)\b/.test(t)) {
    let defaultVal = "5";

    if (/^n$|^size$|^len|^count/i.test(n)) defaultVal = "5";
    else if (/target|sum|val|key/i.test(n)) defaultVal = "8";
    else if (/^k$|^m$/i.test(n)) defaultVal = "3";

    const init =
      customVal !== null && String(customVal).trim() !== ""
        ? formatCppLiteral(t, customVal)
        : defaultVal;

    return {
      decl: `int ${n} = ${init};`,
      arg: n,
      detectedParam: { name: n, type: param.type, defaultVal },
    };
  }

  return {
    decl: `${t.replace(/&/g, "")} ${n};`,
    arg: n,
    detectedParam: {
      name: n,
      type: param.type,
      defaultVal: "",
    },
  };
}

/**
 * Build a complete call expression for a Solution method
 * by parsing all its parameters and generating test data.
 */
function buildUniversalCall(
  methodName,
  paramString,
  returnType,
  customArgs = {},
) {
  const params = parseCppParams(paramString);

  const decls = [];
  const args = [];
  const detectedParams = [];

  for (const param of params) {
    const gen = generateTestArg(param, methodName, customArgs);

    if (gen.decl) decls.push(`    ${gen.decl}`);

    args.push(gen.arg);

    if (gen.detectedParam) {
      detectedParams.push(gen.detectedParam);
    }
  }

  const callExpr = `sol.${methodName}(${args.join(", ")})`;

  const printInput =
    args.length > 0
      ? `    cout << "Running test input: ${methodName}(${args.join(", ")})" << endl;\n`
      : "";

  // Decide how to capture and print the result
  const retType = returnType.trim();

  let resultLine;

  if (/^void$/.test(retType)) {
    resultLine = `    ${callExpr};\n    cout << "Execution completed successfully." << endl;`;
  } else if (/vector/.test(retType)) {
    resultLine = `    auto result = ${callExpr};\n    cout << "Result: [ ";\n    for (auto& x : result) cout << x << " ";\n    cout << "]" << endl;`;
  } else if (/string/.test(retType)) {
    resultLine = `    cout << "Result: " << ${callExpr} << endl;`;
  } else if (/bool/.test(retType)) {
    resultLine = `    cout << "Result: " << (${callExpr} ? "true" : "false") << endl;`;
  } else if (/ListNode|TreeNode|Node/.test(retType)) {
    resultLine = `    auto* result = ${callExpr};\n    cout << "Execution completed." << endl;`;
  } else {
    resultLine = `    cout << "Result: " << ${callExpr} << endl;`;
  }

  return {
    codeBlock: [...decls, printInput + resultLine].join("\n"),
    detectedParams,
  };
}

// ------------------------------------------------------
// PREPARE C++ CODE
// ------------------------------------------------------

function prepareCppCode(rawCode, customArgs = {}) {
  let code = String(rawCode || "").trim();

  // Strip accidental remarks at the very end of code after the final brace/semicolon
  code = code.replace(/(\}\s*;?\s*)(?:[a-zA-Z][\w\s]*)$/, "$1").trim();

  const embeddedSource = code;

  const hasMain = /\b(?:int|void)\s+main\s*\(/.test(code);

  const hasStd = /using\s+namespace\s+std;/.test(code);

  const hasBits = /#include\s+<bits\/stdc\+\+\.h>/.test(code);

  let headerBlock = "";

  if (!hasBits) {
    headerBlock = `#include <bits/stdc++.h>\n${hasStd ? "" : "using namespace std;\n"}`;
  } else if (!hasStd) {
    headerBlock = "using namespace std;\n";
  }

  let detectedParams = [];

  // Preserve original editor line numbers after trimming leading blank lines
  const leadingBlankLines = (
    String(rawCode).match(/^\s*/)[0].match(/\n/g) || []
  ).length;

  const headerText = headerBlock ? headerBlock + "\n" : "";

  // Inspect code without comments
  const codeWithoutComments = code
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");

  let helperDefs = "";

  let prefix;

  if (
    /\bNode\b/.test(codeWithoutComments) &&
    !/\b(?:struct|class)\s+Node\b/.test(codeWithoutComments)
  ) {
    helperDefs += `struct Node {
    int data;
    int val;
    Node *next;
    Node *left;
    Node *right;
    Node(int x = 0, Node *n = nullptr) : data(x), val(x), next(n), left(nullptr), right(nullptr) {}
    Node(int x, Node *l, Node *r) : data(x), val(x), next(nullptr), left(l), right(r) {}
};\n`;
  }

  if (
    /\bListNode\b/.test(codeWithoutComments) &&
    !/\b(?:struct|class)\s+ListNode\b/.test(codeWithoutComments)
  ) {
    helperDefs += `struct ListNode {
    int val;
    int data;
    ListNode *next;
    ListNode(int x = 0, ListNode *n = nullptr) : val(x), data(x), next(n) {}
};\n`;
  }

  if (
    /\bTreeNode\b/.test(codeWithoutComments) &&
    !/\b(?:struct|class)\s+TreeNode\b/.test(codeWithoutComments)
  ) {
    helperDefs += `struct TreeNode {
    int val;
    int data;
    TreeNode *left;
    TreeNode *right;
    TreeNode(int x = 0, TreeNode *l = nullptr, TreeNode *r = nullptr) : val(x), data(x), left(l), right(r) {}
};\n`;
  }

  if (!hasMain) {
    if (/class\s+Solution\b/.test(code)) {
      // Detect Solution methods and generate test code
      const solutionMatch = code.match(/class\s+Solution\b/);

      const solutionBody = solutionMatch
        ? code.slice(solutionMatch.index)
        : code;

      const methodRegex =
        /((?:(?:const|static|virtual|inline)\s+)*(?:(?:pair|vector|(?:unordered_)?(?:map|set)|queue|stack|deque|priority_queue)\s*<[^;{]+>|(?:void|int|bool|char|short|long\s+long|long|unsigned|signed|string|double|float|size_t|auto)\s*\*?|(?:Node|ListNode|TreeNode|[A-Za-z_]\w*)\s*\*|[A-Za-z_]\w*))\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*(?:const\s*)?(?:override\s*)?(?:noexcept\s*)?\{/;

      const methodMatch = solutionBody.match(methodRegex);

      let call = 'cout << "Solution executed" << endl;';

      if (methodMatch) {
        const returnType = methodMatch[1]
          .replace(/(?:const|static|virtual|inline)\s+/g, "")
          .trim();

        const methodName = methodMatch[2];

        const paramString = methodMatch[3];

        const res = buildUniversalCall(
          methodName,
          paramString,
          returnType,
          customArgs,
        );

        call = res.codeBlock;

        detectedParams = res.detectedParams;
      }

      prefix = `${headerText}${helperDefs}`;

      code = `${prefix}${code}\n\nint main() {\n    Solution sol;\n${call}\n    return 0;\n}\n`;
    } else {
      // Standalone function (not in a class)
      const funcRegex =
        /((?:(?:const|static|inline)\s+)*(?:(?:pair|vector|(?:unordered_)?(?:map|set)|queue|stack|deque|priority_queue)\s*<[^;{]+>|(?:void|int|bool|char|short|long\s+long|long|unsigned|string|double|float|size_t|auto)\s*\*?|(?:Node|ListNode|TreeNode|[A-Za-z_]\w*)\s*\*|[A-Za-z_]\w*))\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{/;

      const funcMatch = code.match(funcRegex);

      if (funcMatch) {
        const returnType = funcMatch[1]
          .replace(/(?:const|static|inline)\s+/g, "")
          .trim();

        const funcName = funcMatch[2];

        const paramString = funcMatch[3];

        const res = buildUniversalCall(
          funcName,
          paramString,
          returnType,
          customArgs,
        );

        const call = res.codeBlock.replace(/sol\./g, "");

        detectedParams = res.detectedParams;

        prefix = `${headerText}${helperDefs}`;

        code = `${prefix}${code}\n\nint main() {\n${call}\n    return 0;\n}\n`;
      } else {
        // Plain code snippet — just wrap in main()
        prefix = `${headerText}${helperDefs}int main() {\n`;

        code = `${prefix}    ${code}\n    return 0;\n}\n`;
      }
    }
  } else {
    // Code already has main, prepend headers and helpers
    prefix = `${headerText}${helperDefs}`;

    code = `${prefix}${code}`;
  }

  // Updated accurate source line mapping
  const sourceMap = buildGeneratedToOriginalLineMap(
    code,
    embeddedSource,
    leadingBlankLines + 1,
    prefix.length,
  );

  return {
    code,
    hasMain,
    detectedParams,
    sourceMap,
  };
}

function preparePythonCode(rawCode, customArgs = {}) {
  let code = String(rawCode ?? "");

  let detectedParams = [];

  if (/class\s+Solution\b/.test(code) && !/Solution\s*\(\)/.test(code)) {
    const methodMatch = code.match(
      /def\s+([A-Za-z_]\w*)\s*\(self(?:,\s*([^)]*))?\)/,
    );

    if (methodMatch) {
      const methodName = methodMatch[1];

      const params = methodMatch[2] || "";

      const res = buildPythonCall(methodName, params, true, customArgs);

      detectedParams = res.detectedParams;

      code = `${code}\n\n# Auto-generated driver\nsol = Solution()\n${res.callBlock}\n`;
    }
  } else {
    const funcMatches = [
      ...code.matchAll(/^def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/gm),
    ];

    if (funcMatches.length > 0) {
      const lastFunc = funcMatches[funcMatches.length - 1];

      const funcName = lastFunc[1];

      const afterFunc = code.slice(lastFunc.index + lastFunc[0].length);

      const hasCall = new RegExp(`\\b${funcName}\\s*\\(`).test(
        afterFunc
          .split("\n")
          .filter(
            (line) =>
              !line.startsWith(" ") &&
              !line.startsWith("\t") &&
              !line.startsWith("def"),
          )
          .join("\n"),
      );

      if (!hasCall) {
        const params = lastFunc[2];

        const res = buildPythonCall(funcName, params, false, customArgs);

        detectedParams = res.detectedParams;

        code = `${code}\n\n# Auto-generated driver\n${res.callBlock}\n`;
      }
    }
  }

  return {
    code,
    detectedParams,
  };
}

/**
 * Build a Python call expression with test data for any parameter pattern.
 */
function buildPythonCall(funcName, paramString, isMethod, customArgs = {}) {
  const prefix = isMethod ? "sol." : "";

  const params = (paramString || "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  const detectedParams = [];

  if (params.length === 0) {
    return {
      callBlock: `result = ${prefix}${funcName}()\nprint("Result:", result)`,
      detectedParams: [],
    };
  }

  const args = [];

  const decls = [];

  for (const param of params) {
    // Extract just the name (Python params may have type hints: name: List[int])
    const name = param.split(":")[0].split("=")[0].trim();

    const typeHint = param.includes(":") ? param.split(":")[1].trim() : "";

    let defaultVal = "5";

    // Generate test value based on name and type hint
    if (
      /List\s*\[\s*List\s*\[\s*int/i.test(typeHint) ||
      /mat|matrix|grid|board/i.test(name)
    ) {
      defaultVal =
        "[[4, 7, 9, 12, 15], [0, 8, 10, 14, 20], [6, 12, 16, 30, 50]]";
    } else if (/List\s*\[\s*str/i.test(typeHint) || /words|strs/i.test(name)) {
      defaultVal = '["flower", "flow", "flight"]';
    } else if (
      /List/i.test(typeHint) ||
      /nums|arr|numbers|heights|prices|candidates|stones|cost/i.test(name)
    ) {
      defaultVal = /search|binary|bisect|lower|upper/i.test(funcName)
        ? "[1, 3, 5, 8, 9]"
        : "[5, 2, 8, 1, 9]";
    } else if (
      /str/i.test(typeHint) ||
      /^s$|^s[12]$|string|word|text|pattern/i.test(name)
    ) {
      defaultVal = '"hello"';
    } else if (/bool/i.test(typeHint)) {
      defaultVal = "True";
    } else if (/float/i.test(typeHint)) {
      defaultVal = "3.14";
    } else if (/target|sum|val|key/i.test(name)) {
      defaultVal = "8";
    } else if (/^n$|^k$|^m$/i.test(name)) {
      defaultVal = "5";
    } else if (
      /int/i.test(typeHint) ||
      /num|count|size|len|index|left|right/i.test(name)
    ) {
      defaultVal = "5";
    } else if (/head|node|root/i.test(name)) {
      defaultVal = "None";
    }

    const valToUse =
      customArgs &&
      customArgs[name] !== undefined &&
      String(customArgs[name]).trim() !== ""
        ? String(customArgs[name]).trim()
        : defaultVal;

    decls.push(`${name} = ${valToUse}`);

    args.push(name);

    detectedParams.push({
      name,
      type: typeHint || "Any",
      defaultVal,
    });
  }

  const declBlock = decls.length > 0 ? decls.join("\n") + "\n" : "";

  return {
    callBlock: `${declBlock}result = ${prefix}${funcName}(${args.join(", ")})\nprint("Result:", result)`,
    detectedParams,
  };
}

// ------------------------------------------------------
// SERVER-SIDE LANGUAGE DETECTION
// ------------------------------------------------------

function detectLanguageServer(source) {
  const text = String(source || "").trim();

  if (!text) return "cpp";

  let cppScore = 0;
  let pyScore = 0;

  // C++ Strong Indicators
  if (/#include\s*<|using\s+namespace\s+std|std::|nullptr/i.test(text))
    cppScore += 10;

  if (/\b(?:cout\s*<<|cin\s*>>|endl\b)/.test(text)) cppScore += 6;

  if (
    /\b(?:vector|unordered_map|unordered_set|map|set|priority_queue|stack|queue|pair|list|deque)\s*</.test(
      text,
    )
  )
    cppScore += 8;

  if (/\b(?:class\s+Solution\b|public:|private:|protected:)/.test(text))
    cppScore += 8;

  if (
    /\b(?:int|void|double|float|char|bool|long\s+long|size_t|auto)\s+main\s*\(/.test(
      text,
    )
  )
    cppScore += 10;

  if (
    /\b(?:int|void|double|float|char|bool|long|long\s+long|size_t)\s+[*&]?\s*[A-Za-z_]\w*\s*\(/.test(
      text,
    )
  )
    cppScore += 6;

  if (/[A-Za-z_]\w*->[A-Za-z_]\w*/.test(text)) cppScore += 5;

  if (/::/.test(text)) cppScore += 4;

  if (/\b(?:new|delete)\s+[A-Za-z_]/.test(text)) cppScore += 5;

  // Semicolons and braces
  const semicolonLines = (text.match(/;\s*(?:\/\/.*)?$/gm) || []).length;

  if (semicolonLines >= 2) cppScore += Math.min(semicolonLines * 2, 14);

  const braceCount = (text.match(/[{}]/g) || []).length;

  if (braceCount >= 2) cppScore += Math.min(braceCount, 8);

  // Python Strong Indicators
  if (/\bdef\s+[A-Za-z_]\w*\s*\(/.test(text)) pyScore += 10;

  if (/\b(?:import\s+[A-Za-z_]\w*|from\s+[A-Za-z_]\w*\s+import)/.test(text))
    pyScore += 10;

  if (/\b(?:self|elif)\b/.test(text)) pyScore += 8;

  if (/\bprint\s*\(/.test(text) && !/cout\b/.test(text)) pyScore += 5;

  if (/\b(?:None|True|False)\b/.test(text)) pyScore += 4;

  if (/__init__|__main__|__name__/.test(text)) pyScore += 8;

  if (
    /^\s*(?:if|while|for|with|try|except|finally|class|def)\s+.*:\s*$/m.test(
      text,
    )
  )
    pyScore += 6;

  if (pyScore > cppScore) return "python";

  return "cpp";
}

// ------------------------------------------------------
// API: TRACE (C++ AND PYTHON)
// ------------------------------------------------------

app.post("/api/trace", async (req, res) => {
  const rawCode = req.body?.code;

  const requestedLang = (req.body?.language || "").toLowerCase();

  const customArgs = req.body?.customArgs || {};

  const rawStdin = typeof req.body?.stdin === "string" ? req.body.stdin : "";

  if (!validateCode(rawCode, res)) {
    return;
  }

  const detected = detectLanguageServer(rawCode);

  const isDefinitelyCpp =
    /\b(?:vector\s*<|unordered_map\s*<|unordered_set\s*<|#include|public:|private:|class\s+Solution\b|\bint\s+[A-Za-z_]\w*\s*\()/.test(
      rawCode,
    ) && (rawCode.match(/;/g) || []).length >= 2;

  const isDefinitelyPy =
    /\bdef\s+[A-Za-z_]\w*\s*\(|\bimport\s+[A-Za-z_]|\bself\b/.test(rawCode) &&
    !rawCode.includes(";");

  let language;

  if (isDefinitelyCpp) {
    language = "cpp";
  } else if (isDefinitelyPy) {
    language = "python";
  } else if (requestedLang === "python" || requestedLang === "py") {
    language = "python";
  } else {
    language = detected;
  }

  // Multi-language: Python execution
  if (language === "python") {
    const { code: preparedPyCode, detectedParams } = preparePythonCode(
      rawCode,
      customArgs,
    );

    try {
      const trace = await runPythonTrace(preparedPyCode, rawStdin);

      finalizePythonTrace(trace, rawCode);

      return res.json({
        ...trace,
        events: buildTraceEvents(trace.snapshots),
        detectedParams,
        language: "python",
      });
    } catch (error) {
      return res.status(422).json({
        ok: false,
        stage: "python",
        message: "Python trace failed.",
        details: error.message,
      });
    }
  }

  const { code, hasMain, detectedParams, sourceMap } = prepareCppCode(
    rawCode,
    customArgs,
  );

  let workDir;

  try {
    workDir = await fs.mkdtemp(path.join(os.tmpdir(), "dryrun3d-trace-"));

    let compiled;

    try {
      compiled = await compileCpp(code, workDir);
    } catch (error) {
      console.error("[COMPILE ERROR]", error.stderr || error.message);

      return res.status(422).json({
        ok: false,
        stage: "compile",
        message: "Compilation failed.",
        stderr: String(error.stderr || error.message),
      });
    }

    let trace;

    try {
      trace = await runGdbTrace(
        compiled.executablePath,
        workDir,
        code,
        sourceMap,
        rawStdin,
        rawCode,
      );
    } catch (error) {
      console.error("[TRACE DEBUGGER ERROR]", error.message || error);

      return res.json({
        ok: false,
        stage: "debugger",
        message: "Could not trace this program with GDB.",
        details: error.message,
      });
    }

    // GDB's target-output stream may be empty on some Windows
    // builds. Run a separate pass to capture final program output.
    let execution = {
      ok: true,
      stdout: "",
      stderr: "",
      exitCode: 0,
    };

    try {
      execution = await executeCompiledProgram(
        compiled.executablePath,
        workDir,
        rawStdin,
      );
    } catch (execErr) {
      console.warn("[EXECUTION PASS WARN]", execErr.message || execErr);
    }

    trace.stdout = execution.stdout || trace.stdout || "";

    trace.stderr = execution.stderr || "";

    trace.exitCode = execution.exitCode;

    trace.executionOk = execution.ok;

    trace.detectedParams = detectedParams;

    trace.hasMain = hasMain;

    trace.language = "cpp";

    if (!execution.ok) {
      trace.executionMessage = execution.message;
    }

    trace.events = buildTraceEvents(trace.snapshots);

    return res.json(trace);
  } catch (error) {
    console.error("[TRACE BACKEND ERROR]", error);

    return res.status(500).json({
      ok: false,
      message: "Backend trace error.",
      details: error.message || String(error),
    });
  } finally {
    if (workDir) {
      await fs
        .rm(workDir, {
          recursive: true,
          force: true,
        })
        .catch(() => {});
    }
  }
});

// ------------------------------------------------------
// API: EXPLAIN EXECUTION STEP (Milestone 5)
// ------------------------------------------------------

app.post("/api/explain", async (req, res) => {
  try {
    const {
      code,
      language,
      currentSnapshot,
      previousSnapshot,
      stepIndex,
      totalSteps,
    } = req.body || {};

    if (!currentSnapshot) {
      return res
        .status(400)
        .json({ ok: false, message: "Missing currentSnapshot" });
    }

    const explanation = await explainExecutionStep({
      code: code || "",
      language: language || "cpp",
      currentSnapshot,
      previousSnapshot,
      stepIndex: Number(stepIndex) || 0,
      totalSteps: Number(totalSteps) || 1,
    });

    return res.json({
      ok: true,
      explanation,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      message: err.message,
    });
  }
});

// ------------------------------------------------------
// START SERVER
// ------------------------------------------------------

app.listen(PORT, HOST, () => {
  console.log(`DryRun3D backend running on http://${HOST}:${PORT}`);

  console.log(
    "Local development only: do not expose arbitrary C++ execution publicly.",
  );
});
