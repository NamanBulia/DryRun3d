function buildTraceEvents(snapshots = []) {
  const previousByFrame = new Map();
  let previousOutput = "";

  return snapshots.map((snapshot, snapshotIndex) => {
    const frameId = snapshot.frameId ?? null;
    const variables = snapshot.variables || {};

    const previous = frameId === null
      ? null
      : previousByFrame.get(frameId);

    const changes = [];

    if (previous) {
      for (const name of new Set([
        ...Object.keys(previous),
        ...Object.keys(variables)
      ])) {
        const had = Object.hasOwn(previous, name);
        const has = Object.hasOwn(variables, name);

        if (!had || !has || previous[name] !== variables[name]) {
          changes.push({
            name,
            type: !had
              ? "added"
              : !has
                ? "removed"
                : "changed",
            before: had ? previous[name] : null,
            after: has ? variables[name] : null
          });
        }
      }
    }

    if (frameId !== null) {
      if (
        snapshot.phase === "return" ||
        snapshot.phase === "exception"
      ) {
        previousByFrame.delete(frameId);
      } else {
        previousByFrame.set(frameId, {
          ...variables
        });
      }
    }

    const stdout =
      typeof snapshot.stdout === "string"
        ? snapshot.stdout
        : previousOutput;

    const outputAdded =
      stdout.startsWith(previousOutput)
        ? stdout.slice(previousOutput.length)
        : null;

    previousOutput = stdout;

    return {
      snapshotIndex,
      kind: snapshot.phase || "unknown",
      line: snapshot.line ?? null,
      frameId,
      function: snapshot.function ?? null,
      changes,
      calculation: snapshot.calculation ?? null,
      returnValue:
        snapshot.phase === "return"
          ? snapshot.returnValue ?? null
          : null,
      outputAdded
    };
  });
}

module.exports = { buildTraceEvents };