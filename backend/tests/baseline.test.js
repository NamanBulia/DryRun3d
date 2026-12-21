const { test } = require("node:test");

const assert = require("node:assert/strict");

const API = "http://127.0.0.1:3001";

async function request(endpoint, body) {
    const response = await fetch(API + endpoint, {
        method: body === undefined ? "GET" : "POST",
        headers: {
            "Content-Type": "application/json"
        },
        ...(body === undefined
            ? {}
            : { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(45000)
    });

    return {
        status: response.status,
        data: await response.json()
    };
}

test("Backend health check", async () => {
    const result = await request("/api/health");

    assert.equal(result.status, 200);
    assert.equal(result.data.status, "ok");
});

test("Empty code validation", async () => {
    const result = await request("/api/trace", {
        code: ""
    });

    assert.equal(result.status, 400);
    assert.equal(result.data.ok, false);
});

test("C++ compilation and execution", async () => {
    const result = await request("/api/run", {
        code: `
#include <iostream>
using namespace std;

int main() {
    int a = 10;
    int b = 20;

    cout << a + b;

    return 0;
}
`
    });

    assert.equal(result.data.ok, true);
    assert.equal(result.data.stdout.trim(), "30");
});

test("Python execution", async () => {
    const result = await request("/api/trace", {
        language: "python",
        code: "a = 10\nb = 20\nprint(a+b)"
    });

    assert.equal(result.data.ok, true);
    assert.equal(result.data.stdout.trim(), "30");
    assert.ok(result.data.snapshots.length > 0);
});

test("Python array tracing", async () => {
    const result = await request("/api/trace", {
        language: "python",
        code: "arr = [3, 2, 1]\narr.sort()\nprint(arr)"
    });

    assert.equal(result.data.ok, true);
    assert.equal(result.data.stdout.trim(), "[1, 2, 3]");

    const snapshots = result.data.snapshots;
    const finalSnapshot = snapshots[snapshots.length - 1];

    assert.equal(finalSnapshot.variables.arr, "[1, 2, 3]");
});

test("Python runtime error detection", async () => {
    const result = await request("/api/trace", {
        language: "python",
        code: "a = 10\nb = 0\nprint(a/b)"
    });

    assert.match(result.data.error, /ZeroDivisionError/);
    assert.ok(result.data.snapshots.length > 0);
});

test("Python custom input", async () => {
    const result = await request("/api/trace", {
        language: "python",
        code: "n = int(input())\nprint(n * 2)",
        stdin: "10\n"
    });

    assert.equal(result.data.ok, true);
    assert.equal(result.data.stdout.trim(), "20");
});

test("C++ execution tracing", async () => {
    const result = await request("/api/trace", {
        language: "cpp",
        code: `

#include <iostream>
using namespace std;

int main() {
    int x = 5;
    x = x + 10;
    cout << x;
    return 0;
}
`
    });

    assert.equal(result.data.ok, true);
    assert.equal(result.data.stdout.trim(), "15");

    assert.ok(
        result.data.snapshots.some(
            snapshot => snapshot.variables.x === "15"
        )
    );
});

test("Final assignment is not a function return", async () => {
    const result = await request("/api/explain", {
        language: "python",
        code: "x = 1\nx = 2",

        previousSnapshot: {
            line: 1,
            variables: { x: "1" }
        },

        currentSnapshot: {
            line: 2,
            reason: "line",
            variables: { x: "2" }
        },

        stepIndex: 1,
        totalSteps: 2
    });

    assert.equal(result.data.ok, true);

    assert.notEqual(
        result.data.explanation.intent,
        "Algorithm Termination"
    );

    assert.equal(
        result.data.explanation.intent,
        "Last Recorded Step"
    );
});

test("C++ snippet source line mapping", async () => {
  const code = "int x = 5;\nx += 10;\ncout << x;";

  const result = await request("/api/trace", {
    language: "cpp",
    code,
  });

  assert.equal(result.data.ok, true);

  assert.equal(result.data.stdout.trim(), "15");

  const snapshots = result.data.snapshots;

  assert.ok(snapshots.length > 0);

  const lines = code.split("\n");

  for (const snapshot of snapshots) {
    assert.ok(snapshot.line >= 1);

    assert.ok(snapshot.line <= lines.length);

    assert.equal(
      snapshot.sourceLine,
      lines[snapshot.line - 1].trim()
    );
  }

  assert.ok(
    snapshots.some(
      snapshot => snapshot.variables.x === "15"
    )
  );
});

test("Python preserves final assignment", async () => {
  const result = await request("/api/trace", {
    language: "python",
    code: "x = 1\nx += 1\nx += 1\nx += 1",
  });

  assert.equal(result.data.ok, true);

  const finalSnapshot = result.data.snapshots.at(-1);

  assert.equal(finalSnapshot.variables.x, "4");
});

test("Python preserves invalid indentation errors", async () => {
  const result = await request("/api/trace", {
    language: "python",
    code: "    x = 1\nprint(x)",
  });

  assert.equal(result.status, 422);

  assert.equal(result.data.ok, false);

  assert.match(result.data.details, /IndentationError/);
});

test("Python snapshot execution timing", async () => {
  const result = await request("/api/trace", {
    language: "python",
    code: "x = 1\nx += 2\nprint(x)",
  });

  assert.equal(result.data.ok, true);

  const before = result.data.snapshots.find(
    snapshot => snapshot.line === 2
  );

  const after = result.data.snapshots.find(
    snapshot =>
      snapshot.line === 3 &&
      snapshot.phase === "before"
  );

  assert.equal(before.phase, "before");
  assert.equal(before.variables.x, "1");
  assert.equal(after.variables.x, "3");

  assert.equal(before.frameId, after.frameId);
});

test("Python recursion tracks separate frames", async () => {
  const code = `
def fact(n):
    if n == 0:
        return 1
    return n * fact(n - 1)

print(fact(3))
`;

  const result = await request("/api/trace", {
    language: "python",
    code,
  });

  assert.equal(result.data.ok, true);
  assert.equal(result.data.stdout.trim(), "6");

  const recursiveSnapshots = result.data.snapshots.filter(
    snapshot => snapshot.function === "fact"
  );

  const uniqueFrames = new Set(
    recursiveSnapshots.map(snapshot => snapshot.frameId)
  );

  assert.equal(uniqueFrames.size, 4);
});

test("Python snapshot exception phase", async () => {
  const result = await request("/api/trace", {
    language: "python",
    code: "x = 3\ny = 0\nprint(x/y)",
  });

  const lastSnapshot = result.data.snapshots.at(-1);

  assert.equal(lastSnapshot.reason, "exception");
  assert.equal(lastSnapshot.phase, "exception");
});

test("C++ snapshot includes stack depth", async () => {
  const code = `
int main() {
    int x = 5;
    x += 10;
    cout << x;
    return 0;
}
`;

  const result = await request("/api/trace", {
    language: "cpp",
    code,
  });

  assert.equal(result.data.ok, true);
  assert.equal(result.data.stdout.trim(), "15");

  assert.ok(
    result.data.snapshots.some(
      snapshot =>
        Number.isInteger(snapshot.depth) &&
        snapshot.depth >= 1
    )
  );

  assert.ok(
    result.data.snapshots.every(
      snapshot => snapshot.phase === "source-stop"
    )
  );
});

test("C++ recursive function tracing", async () => {
  const code = `
int fact(int n) {
    if (n == 0)
        return 1;

    return n * fact(n - 1);
}

int main() {
    cout << fact(3);
    return 0;
}
`;

  const result = await request("/api/trace", {
    language: "cpp",
    code,
  });

  assert.equal(result.data.ok, true);
  assert.equal(result.data.stdout.trim(), "6");

  const recursiveSnapshots =
    result.data.snapshots.filter(
      snapshot => snapshot.function === "fact"
    );

  const values = new Set(
    recursiveSnapshots.map(
      snapshot => snapshot.variables.n
    )
  );

  assert.ok(values.has("3"));
  assert.ok(values.has("2"));
  assert.ok(values.has("1"));
  assert.ok(values.has("0"));

  const depths = new Set(
    recursiveSnapshots
      .map(snapshot => snapshot.depth)
      .filter(Number.isInteger)
  );

  assert.equal(depths.size, 4);
});

test("Python captures complete recursive call stack", async () => {
  const code = `
def fact(n):
    if n == 0:
        return 1
    return n * fact(n - 1)

print(fact(3))
`;

  const result = await request("/api/trace", {
    language: "python",
    code,
  });

  assert.equal(result.data.ok, true);

  const deepest = result.data.snapshots.find(
    snapshot => snapshot.callStack?.length === 5
  );

  assert.ok(deepest);

  assert.deepEqual(
    deepest.callStack.map(frame => frame.function),
    ["fact", "fact", "fact", "fact", "main"]
  );

  assert.equal(
    new Set(
      deepest.callStack.map(frame => frame.frameId)
    ).size,
    5
  );
});

test("C++ captures recursive call stack", async () => {
  const code = `
int fact(int n) {
    if (n == 0)
        return 1;

    return n * fact(n - 1);
}

int main() {
    cout << fact(3);
    return 0;
}
`;

  const result = await request("/api/trace", {
    language: "cpp",
    code,
  });

  assert.equal(result.data.ok, true);

  const deepest = result.data.snapshots.find(
    snapshot =>
      snapshot.callStack?.filter(
        frame => frame.function === "fact"
      ).length === 4
  );

  assert.ok(deepest);

  assert.equal(
    deepest.callStack[0].function,
    "fact"
  );

  assert.ok(
    deepest.callStack.some(
      frame => frame.function === "main"
    )
  );
});