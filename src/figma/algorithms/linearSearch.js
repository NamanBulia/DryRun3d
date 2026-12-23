export function createLinearSearch(values, target) {
  if (
    !Array.isArray(values) ||
    values.length < 1 ||
    values.length > 20 ||
    !values.every(Number.isSafeInteger)
  ) {
    throw new Error("Enter 1 to 20 safe integers.");
  }

  if (!Number.isSafeInteger(target)) {
    throw new Error("Enter a valid integer target.");
  }

  const A = [...values];

  const steps = [];
  const visited = [];

  let comparisons = 0;
  let found = -1;

  const code = [
    `A = [${A.join(", ")}]`,
    `target = ${target}`,
    "found = -1",
    "for i in range(len(A)):",
    "    if A[i] == target:",
    "        found = i",
    "        break",
    "print(found)"
  ];

  function record(
    line,
    explanation,
    activeIndex = null,
    variables = {},
    extra = {}
  ) {
    steps.push({
      line,
      array: [...A],
      activeIndex,
      variables: { ...variables },
      visited: [...visited],
      comparisons,
      explanation,
      ...extra
    });
  }

  record(
    1,
    "Create the input array."
  );

  record(
    2,
    `Set the search target to ${target}.`,
    null,
    { target }
  );

  record(
    3,
    "Initialize found to -1 because the target has not been found.",
    null,
    {
      target,
      found
    }
  );

  for (let i = 0; i < A.length; i++) {
    record(
      4,
      `Visit index ${i}.`,
      i,
      {
        target,
        found,
        i
      }
    );

    comparisons++;

    visited.push(i);

    const currentValue = A[i];
    const match = currentValue === target;

    record(
      5,
      match
        ? `${currentValue} == ${target} is True. Target found.`
        : `${currentValue} == ${target} is False. Continue searching.`,
      i,
      {
        target,
        found,
        i
      },
      {
        comparison: {
          left: currentValue,
          operator: "==",
          right: target,
          result: match
        }
      }
    );

    if (match) {
      found = i;

      record(
        6,
        `Store the matching index ${i} in found.`,
        i,
        {
          target,
          found,
          i
        },
        {
          foundIndex: found
        }
      );

      record(
        7,
        "Break the loop because the target has been found.",
        i,
        {
          target,
          found,
          i
        },
        {
          foundIndex: found
        }
      );

      break;
    }
  }

  record(
    8,
    found !== -1
      ? `Search completed. Target found at index ${found}.`
      : `Search completed. Target ${target} does not exist in the array.`,
    found !== -1 ? found : null,
    {
      target,
      found,
      i: visited.at(-1)
    },
    {
      output: found,
      foundIndex: found,
      completed: true
    }
  );

  return {
    code,
    steps,
    operation: "linearSearch"
  };
}