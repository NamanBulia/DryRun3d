export function parseArray(input) {
  const parts = input.split(",").map(part => part.trim());

  if (
    parts.length > 20 ||
    parts.some(part => !/^[+-]?\d+$/.test(part))
  ) {
    throw new Error("Enter 1 to 20 comma-separated integers.");
  }

  const values = parts.map(Number);

  if (!values.every(Number.isSafeInteger)) {
    throw new Error("Enter safe integers only.");
  }

  return values;
}

export function createArraySteps(
  values,
  index,
  operation = "read",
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

  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= values.length
  ) {
    throw new Error("Choose a valid array index.");
  }

  if (operation !== "read" && operation !== "update") {
    throw new Error("Unknown array operation.");
  }

  if (
    operation === "update" &&
    !Number.isSafeInteger(newValue)
  ) {
    throw new Error("Enter a valid integer.");
  }

  const before = [...values];
  const after = [...values];

  if (operation === "update") {
    after[index] = newValue;
  }

  return [
    {
      line: 1,
      array: before,
      activeIndex: null,
      variables: {},
      explanation: "Create the array."
    },
    {
      line: 2,
      array: before,
      activeIndex: index,
      variables: { i: index },
      explanation: `Select index ${index}.`
    },
    {
      line: 3,
      array: after,
      activeIndex: index,
      variables: {
        i: index,
        value: after[index]
      },
      explanation:
        operation === "read"
          ? `A[${index}] is ${before[index]}.`
          : `A[${index}] changes from ${before[index]} to ${newValue}.`
    },
    {
      line: 4,
      array: after,
      activeIndex: index,
      variables: {
        i: index,
        value: after[index]
      },
      output:
        operation === "read"
          ? after[index]
          : [...after],
      explanation:
        operation === "read"
          ? `Output: ${after[index]}.`
          : "The updated array is ready."
    }
  ];
}