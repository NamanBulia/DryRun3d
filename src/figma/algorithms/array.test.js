import test from "node:test";
import assert from "node:assert/strict";
import { createArrayOperation } from "./arrayOperations.js";

import {
  parseArray,
  createArraySteps
} from "./array.js";

test("Parse comma-separated array", () => {
  assert.deepEqual(
    parseArray("7, 3, 9, 2, 5, 4"),
    [7, 3, 9, 2, 5, 4]
  );
});

test("Read array element", () => {
  const steps = createArraySteps([7, 3, 9], 2);

  assert.equal(steps.at(-1).output, 9);
});

test("Read first element", () => {
  const steps = createArraySteps([10, 20, 30], 0);

  assert.equal(steps.at(-1).output, 10);
});

test("Read single-element array", () => {
  const steps = createArraySteps([42], 0);

  assert.equal(steps.at(-1).output, 42);
});

test("Update array element", () => {
  const steps = createArraySteps(
    [10, 20, 30],
    1,
    "update",
    99
  );

  assert.deepEqual(
    steps.at(-1).output,
    [10, 99, 30]
  );
});

test("Preserve original array", () => {
  const original = [10, 20, 30];

  createArraySteps(original, 1, "update", 99);

  assert.deepEqual(original, [10, 20, 30]);
});

test("Preserve previous execution state", () => {
  const steps = createArraySteps(
    [10, 20, 30],
    1,
    "update",
    99
  );

  assert.deepEqual(steps[1].array, [10, 20, 30]);
  assert.deepEqual(steps[2].array, [10, 99, 30]);
});

test("Support negative numbers and zero", () => {
  assert.deepEqual(
    parseArray("-5, 0, 8"),
    [-5, 0, 8]
  );
});

test("Read zero correctly", () => {
  const steps = createArraySteps([-5, 0, 8], 1);

  assert.equal(steps.at(-1).output, 0);
});

test("Support duplicate values", () => {
  const steps = createArraySteps([5, 5, 5], 1);

  assert.equal(steps.at(-1).output, 5);
  assert.equal(steps[2].activeIndex, 1);
});

test("Reject invalid index", () => {
  assert.throws(() =>
    createArraySteps([1, 2, 3], 5)
  );
});

test("Reject negative index", () => {
  assert.throws(() =>
    createArraySteps([1, 2, 3], -1)
  );
});

test("Reject empty input", () => {
  assert.throws(() => parseArray(""));
});

test("Reject invalid array values", () => {
  assert.throws(() => parseArray("1, abc, 3"));
  assert.throws(() => parseArray("1,,3"));
});

test("Reject decimal values", () => {
  assert.throws(() => parseArray("1.5, 2, 3"));
});

test("Reject invalid update values", () => {
  assert.throws(() =>
    createArraySteps([1, 2, 3], 1, "update", NaN)
  );
});

test("Reject arrays exceeding visualization limit", () => {
  const input = Array(21).fill(1).join(",");

  assert.throws(() => parseArray(input));
});

test("Correct execution line sequence", () => {
  const steps = createArraySteps([4, 1, 3], 1);

  assert.deepEqual(
    steps.map(step => step.line),
    [1, 2, 3, 4]
  );
});

test("Array traversal", () => {
  const run = createArrayOperation(
    [4, 1, 3, 2], 0, "traverse"
  );

  assert.deepEqual(
    run.steps.at(-1).output,
    [4, 1, 3, 2]
  );
});

test("Traversal visits every index in order", () => {
  const run = createArrayOperation(
    [4, 1, 3, 2], 0, "traverse"
  );

  const visited = run.steps
    .filter(step => step.line === 4)
    .map(step => step.activeIndex);

  assert.deepEqual(visited, [0, 1, 2, 3]);
});

test("Insert at beginning", () => {
  const run = createArrayOperation(
    [4, 1, 3, 2], 0, "insert", 9
  );

  assert.deepEqual(
    run.steps.at(-1).output,
    [9, 4, 1, 3, 2]
  );
});

test("Insert at middle", () => {
  const run = createArrayOperation(
    [4, 1, 3, 2], 2, "insert", 9
  );

  assert.deepEqual(
    run.steps.at(-1).output,
    [4, 1, 9, 3, 2]
  );
});

test("Insert at end", () => {
  const run = createArrayOperation(
    [4, 1, 3, 2], 4, "insert", 9
  );

  assert.deepEqual(
    run.steps.at(-1).output,
    [4, 1, 3, 2, 9]
  );
});

test("Insertion records individual shifts", () => {
  const run = createArrayOperation(
    [4, 1, 3, 2], 2, "insert", 9
  );

  const shifts = run.steps.filter(
    step => step.line === 5
  );

  assert.equal(shifts.length, 2);

  assert.deepEqual(
    shifts[0].array,
    [4, 1, 3, 2, 2]
  );

  assert.deepEqual(
    shifts[1].array,
    [4, 1, 3, 3, 2]
  );
});

test("Delete first element", () => {
  const run = createArrayOperation(
    [4, 1, 3, 2], 0, "delete"
  );

  assert.deepEqual(
    run.steps.at(-1).output,
    [1, 3, 2]
  );
});

test("Delete middle element", () => {
  const run = createArrayOperation(
    [4, 1, 3, 2], 1, "delete"
  );

  assert.deepEqual(
    run.steps.at(-1).output,
    [4, 3, 2]
  );
});

test("Delete last element", () => {
  const run = createArrayOperation(
    [4, 1, 3, 2], 3, "delete"
  );

  assert.deepEqual(
    run.steps.at(-1).output,
    [4, 1, 3]
  );
});

test("Delete only element", () => {
  const run = createArrayOperation(
    [10], 0, "delete"
  );

  assert.deepEqual(
    run.steps.at(-1).output,
    []
  );
});

test("Deletion records individual shifts", () => {
  const run = createArrayOperation(
    [4, 1, 3, 2], 1, "delete"
  );

  const shifts = run.steps.filter(
    step => step.line === 4
  );

  assert.equal(shifts.length, 2);

  assert.deepEqual(
    shifts[0].array,
    [4, 3, 3, 2]
  );

  assert.deepEqual(
    shifts[1].array,
    [4, 3, 2, 2]
  );
});

test("Insertion preserves original input", () => {
  const original = [4, 1, 3, 2];

  createArrayOperation(
    original, 2, "insert", 9
  );

  assert.deepEqual(original, [4, 1, 3, 2]);
});

test("Reject invalid insertion index", () => {
  assert.throws(() => {
    createArrayOperation(
      [4, 1, 3], 10, "insert", 9
    );
  });
});

test("Reject invalid deletion index", () => {
  assert.throws(() => {
    createArrayOperation(
      [4, 1, 3], -1, "delete"
    );
  });
});

test("Reject insertion beyond array limit", () => {
  assert.throws(() => {
    createArrayOperation(
      Array(20).fill(1), 0, "insert", 9
    );
  });
});

test("Insertion records copy direction", () => {
  const run = createArrayOperation(
    [4, 1, 3, 2],
    2,
    "insert",
    9
  );

  const transfers = run.steps
    .filter(step => step.transfer)
    .map(step => step.transfer);

  assert.deepEqual(transfers, [
    {
      type: "copy",
      from: 3,
      to: 4,
      value: 2
    },
    {
      type: "copy",
      from: 2,
      to: 3,
      value: 3
    }
  ]);
});

test("Deletion records copy direction", () => {
  const run = createArrayOperation(
    [4, 1, 3, 2],
    1,
    "delete"
  );

  const transfers = run.steps
    .filter(step => step.transfer)
    .map(step => step.transfer);

  assert.deepEqual(transfers, [
    {
      type: "copy",
      from: 2,
      to: 1,
      value: 3
    },
    {
      type: "copy",
      from: 3,
      to: 2,
      value: 2
    }
  ]);
});