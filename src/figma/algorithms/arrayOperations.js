export function createArrayOperation(
  values,
  index,
  operation,
  newValue = 0
) {
  if (
    !Array.isArray(values) ||
    values.length < 1 ||
    values.length > 20 ||
    !values.every(Number.isSafeInteger)
  ) {
    throw new Error("Enter 1 to 20 safe integers.");
  }

  if (!["traverse", "insert", "delete"].includes(operation)) {
    throw new Error("Unknown array operation.");
  }

  const A = [...values];
  const steps = [];

  const code = [
    `A = [${A.join(", ")}]`
  ];

  function record(
    line,
    explanation,
    activeIndex = null,
    variables = {},
    output,
    transfer = null
  ) {
    steps.push({
      line,
      array: [...A],
      activeIndex,
      variables: { ...variables },
      explanation,

      transfer: transfer
        ? { ...transfer }
        : null,

      ...(output === undefined
        ? {}
        : { output: [...output] })
    });
  }

  record(1, "Create the array.");

  // ARRAY TRAVERSAL

  if (operation === "traverse") {
    const result = [];

    code.push(
      "result = []",
      "for i in range(len(A)):",
      "    result.append(A[i])",
      "print(result)"
    );

    record(
      2,
      "Create an empty result list.",
      null,
      { result: [] }
    );

    for (let i = 0; i < A.length; i++) {
      record(
        3,
        `Visit index ${i}.`,
        i,
        {
          i,
          result: [...result]
        }
      );

      result.push(A[i]);

      record(
        4,
        `Read A[${i}] = ${A[i]} and append it to result.`,
        i,
        {
          i,
          result: [...result]
        }
      );
    }

    record(
      5,
      "Traversal complete.",
      null,
      {
        i: A.length - 1,
        result: [...result]
      },
      result
    );
  }

  // ARRAY INSERTION

  else if (operation === "insert") {
    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index > A.length
    ) {
      throw new Error(
        "Insertion index must be between 0 and the array length."
      );
    }

    if (!Number.isSafeInteger(newValue)) {
      throw new Error("Enter a valid integer.");
    }

    if (A.length === 20) {
      throw new Error(
        "Insertion would exceed the 20-element limit."
      );
    }

    code.push(
      `i = ${index}`,
      "A.append(0)",
      "for j in range(len(A) - 1, i, -1):",
      "    A[j] = A[j - 1]",
      `A[i] = ${newValue}`,
      "print(A)"
    );

    record(
      2,
      `Choose insertion index ${index}.`,
      index < A.length ? index : null,
      { i: index }
    );

    A.push(0);

    record(
      3,
      "Append a temporary zero to create a new slot.",
      A.length - 1,
      { i: index }
    );

    let lastJ;

    for (let j = A.length - 1; j > index; j--) {
      lastJ = j;

      record(
        4,
        `Prepare to shift index ${j - 1} to index ${j}.`,
        j,
        {
          i: index,
          j
        }
      );

      A[j] = A[j - 1];

      record(
        5,
        `Copy ${A[j]} from index ${j - 1} to index ${j}.`,
        j,
        {
          i: index,
          j
        },
        undefined,
        {
          type: "copy",
          from: j - 1,
          to: j,
          value: A[j]
        }
      );
    }

    A[index] = newValue;

    const variables =
      lastJ === undefined
        ? { i: index }
        : { i: index, j: lastJ };

    record(
      6,
      `Place ${newValue} at index ${index}.`,
      index,
      variables
    );

    record(
      7,
      "Insertion complete.",
      null,
      variables,
      A
    );
  }

  // ARRAY DELETION

  else if (operation === "delete") {
    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= A.length
    ) {
      throw new Error(
        "Choose a valid deletion index."
      );
    }

    code.push(
      `i = ${index}`,
      "for j in range(i, len(A) - 1):",
      "    A[j] = A[j + 1]",
      "A.pop()",
      "print(A)"
    );

    record(
      2,
      `Choose index ${index} containing ${A[index]} for deletion.`,
      index,
      { i: index }
    );

    let lastJ;

    for (let j = index; j < A.length - 1; j++) {
      lastJ = j;

      record(
        3,
        `Prepare to shift index ${j + 1} to index ${j}.`,
        j,
        {
          i: index,
          j
        }
      );

      A[j] = A[j + 1];

      record(
        4,
        `Copy ${A[j]} from index ${j + 1} to index ${j}.`,
        j,
        {
          i: index,
          j
        },
        undefined,
        {
          type: "copy",
          from: j + 1,
          to: j,
          value: A[j]
        }
      );
    }

    A.pop();

    const variables =
      lastJ === undefined
        ? { i: index }
        : { i: index, j: lastJ };

    record(
      5,
      "Remove the last slot. The array is now shorter.",
      null,
      variables
    );

    record(
      6,
      "Deletion complete.",
      null,
      variables,
      A
    );
  }

  return {
    steps,
    code,
    operation
  };
}