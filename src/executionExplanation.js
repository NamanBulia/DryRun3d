
export function explainStep(snapshots, index) {
  const current = snapshots[index];
  const previous = snapshots[index - 1];

  if (!current) {
    return {
      title: "Ready to learn",
      details: ["Run your code to see its execution."]
    };
  }
if (
  current.phase === "calculation" &&
  current.calculation
) {
  const {
    left,
    operator,
    right,
    result
  } = current.calculation;

  return {
    title: "Calculate expression",

    details: [
      `${left} ${operator} ${right} = ${result}.`,

      "These operands and the result were recorded during actual execution."
    ]
  };
}
  const name = current.function || "Program";
  const line = (current.sourceLine || "").trim();

  const id = current.frameId;
  const previousId = previous?.frameId;

  const sameFrame =
    id != null && previousId === id;

  const details = [];

  let title = `Line ${current.line}`;

  // Runtime exception
  if (current.phase === "exception") {
    title = "Exception";

    details.push(
      current.returnValue ||
      "An exception was recorded."
    );
  }

  // Function return
  else if (current.phase === "return") {
    title = `${name} returns`;

    details.push(
      current.returnValue == null
        ? "A return was recorded, but its value is unavailable."
        : `Recorded return value: ${current.returnValue}.`
    );
  }

  // Python execution before a source line
  else if (current.phase === "before") {
    if (/^(if|elif|while)\b/.test(line)) {
      title = "Check a condition";

      details.push(
        `About to evaluate: ${line}`
      );
    }

    else if (/^return\b/.test(line)) {
      title = "Evaluate a return";

      details.push(
        `About to evaluate: ${line}`
      );
    }

    else {
      title = `Execute line ${current.line}`;

      details.push(
        `The next operation is in ${name}.`
      );
    }
  }

  // C++ debugger execution stop
  else {
    details.push(
      `The debugger stopped in ${name}.`
    );
  }

  // Detect a newly entered function frame
  if (
    previousId != null &&
    id != null &&
    id !== previousId &&
    current.callStack?.[1]?.frameId === previousId
  ) {
    details.unshift(
      `Entered ${name}; ${
        previous.function || "the caller"
      } is waiting.`
    );
  }

  // Detect a function returning to its caller
  if (
    id != null &&
    previous?.phase === "return" &&
    previousId != null &&
    id !== previousId &&
    previous.callStack?.[1]?.frameId === id
  ) {
    details.unshift(
      `${name} resumed after ${
        previous.function || "the called function"
      } returned${
        previous.returnValue == null
          ? ""
          : " " + previous.returnValue
      }.`
    );
  }

  // Compare variables only within the same frame
  if (sameFrame) {
    const before = previous.variables || {};
    const after = current.variables || {};

    for (const [key, value] of Object.entries(after)) {
      if (!Object.hasOwn(before, key)) {
        details.push(
          `${key} appeared: ${value}.`
        );
      }

      else if (before[key] !== value) {
        details.push(
          `${key}: ${before[key]} → ${value} (since the previous recorded step).`
        );
      }
    }
  }

  // Detect newly printed output
  const beforeOutput = previous?.stdout || "";
  const nowOutput = current.stdout || "";

  if (
    nowOutput !== beforeOutput &&
    nowOutput.startsWith(beforeOutput)
  ) {
    details.push(
      `New output: ${JSON.stringify(
        nowOutput.slice(beforeOutput.length)
      )}`
    );
  }

  return {
    title,
    details
  };
}
