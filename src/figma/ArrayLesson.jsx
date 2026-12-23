import { useEffect, useState } from "react";
import Array3D from "./Array3D.jsx";
import { parseArray, createArraySteps } from "./algorithms/array.js";
import { createArrayOperation } from "./algorithms/arrayOperations.js";

const topics = {
  "Arrays & search": [
    ["Array", "2:2560"],
    ["Linear search", "2:2910"],
    ["Binary search", "2:3258"],
  ],
  Sorting: [
    ["Bubble sort", "2:950"],
    ["Selection sort", "2:3610"],
    ["Insertion sort", "2:3960"],
    ["Merge sort", "2:4310"],
    ["Quick sort", "2:4660"],
  ],
  "Linear structures": [
    ["Singly linked list", "2:5010"],
    ["Doubly linked list", "2:5340"],
    ["Circular linked list", "2:5670"],
    ["Stack", "2:6000"],
    ["Queue", "2:6324"],
    ["Circular queue", "2:6656"],
    ["Deque", "2:7000"],
  ],
  "Trees & heaps": [
    ["Binary tree", "2:7336"],
    ["Binary search tree", "2:7678"],
    ["AVL tree", "2:8020"],
    ["Heap", "2:8354"],
    ["Trie", "2:8724"],
  ],
  Graphs: [
    ["BFS", "2:9070"],
    ["DFS", "2:9404"],
    ["Dijkstra", "2:9738"],
  ],
  Techniques: [
    ["Hash table", "2:10088"],
    ["Recursion", "2:10428"],
    ["Dynamic programming", "2:10754"],
  ],
};

function buildRun(input, indexInput, operation, updateInput) {
  const values = parseArray(input);

  if (operation === "traverse") {
    return createArrayOperation(values, 0, "traverse");
  }

  if (!/^\d+$/.test(indexInput.trim())) {
    throw new Error("Enter a valid non-negative index.");
  }

  const index = Number(indexInput);
  let newValue = 0;

  if (operation === "update" || operation === "insert") {
    if (!/^[+-]?\d+$/.test(updateInput.trim())) {
      throw new Error("Enter a valid integer value.");
    }

    newValue = Number(updateInput);
  }

  if (operation === "insert" || operation === "delete") {
    return createArrayOperation(values, index, operation, newValue);
  }

  const steps = createArraySteps(values, index, operation, newValue);

  const code = [
    `A = [${values.join(", ")}]`,
    `i = ${index}`,
    operation === "read" ? "value = A[i]" : `A[i] = ${newValue}`,
    operation === "read" ? "print(value)" : "print(A)",
  ];

  return {
    steps,
    code,
    operation,
  };
}

function ArrayChart({ values, activeIndex }) {
  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);

  const range = max - min || 1;
  const scale = 207 / range;
  const baseline =
    range === 1 && max === 0 && min === 0 ? 290 : 83 + max * scale;

  const width = Math.max(788, values.length * 90 + 248);

  const barWidth = 70;
  const gap = 20;

  const totalWidth = values.length * barWidth + (values.length - 1) * gap;

  const startX = (width - totalWidth) / 2;

  return (
    <div className="al-chart-scroll">
      <svg
        viewBox={`0 0 ${width} 326`}
        style={{
          minWidth: values.length > 6 ? width : 0,
        }}
        role="img"
        aria-label="Array indexed values"
      >
        <line
          x1={startX - 9}
          x2={startX + totalWidth + 9}
          y1={baseline}
          y2={baseline}
          stroke="#181815"
          strokeWidth="1"
        />

        {values.map((value, index) => {
          const x = startX + index * (barWidth + gap);
          const height = Math.abs(value) * scale;

          const y = value >= 0 ? baseline - height : baseline;

          const active = index === activeIndex;

          return (
            <g key={index}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(height, 1)}
                rx="4"
                fill={active ? "#ff8a1f" : "#e7e1d4"}
                stroke="#181815"
                strokeWidth="0.7"
              />

              <text
                x={x + barWidth / 2}
                y={value >= 0 ? y - 10 : y + height + 14}
                textAnchor="middle"
                fontFamily="IBM Plex Mono, monospace"
                fontSize="12"
                fill="#181815"
              >
                {value}
              </text>

              <text
                x={x + barWidth / 2}
                y="319"
                textAnchor="middle"
                fontFamily="IBM Plex Mono, monospace"
                fontSize="10"
                fill="#58544a"
              >
                {String(index).padStart(2, "0")}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function ArrayLesson() {
  const [input, setInput] = useState("7, 3, 9, 2, 5, 4");
  const [index, setIndex] = useState("2");
  const [updateValue, setUpdateValue] = useState("10");

  const [run, setRun] = useState(() =>
    buildRun("7, 3, 9, 2, 5, 4", "2", "read", "10"),
  );

  const [step, setStep] = useState(0);
  const [viewMode, setViewMode] = useState("2D");
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [error, setError] = useState("");

  const steps = run.steps;
  const current = steps[step];
  const lastStep = steps.length - 1;

  useEffect(() => {
    if (!playing) return;

    if (step >= lastStep) {
      setPlaying(false);
      return;
    }

    const timer = setTimeout(() => {
      setStep((previous) => Math.min(previous + 1, lastStep));
    }, 1100 / speed);

    return () => clearTimeout(timer);
  }, [playing, step, speed, lastStep]);

  function start(operation) {
    setPlaying(false);

    try {
      const nextRun = buildRun(input, index, operation, updateValue);

      setRun(nextRun);
      setStep(0);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  function togglePlay() {
    if (playing) {
      setPlaying(false);
      return;
    }

    if (step === lastStep) {
      setStep(0);
    }

    setPlaying(true);
  }

  function moveStep(direction) {
    setPlaying(false);

    setStep((previous) =>
      Math.max(0, Math.min(previous + direction, lastStep)),
    );
  }

  function reset() {
    setPlaying(false);
    setStep(0);
  }

  return (
    <div className="al-page">
      <style>{styles}</style>

      <header className="al-header">
        <a className="al-brand" href="#2:2">
          <span className="al-logo">&gt;_</span>
          Dryrun 3D
        </a>

        <nav className="al-navigation">
          <a href="#2:8">Topics</a>
          <a href="#2:15863">How it works</a>
        </nav>

        <span className="al-tag">Sample workspace</span>
      </header>

      <main className="al-main">
        <div className="al-heading">
          <div>
            <div className="al-mono">VISUALIZER / ARRAYS & SEARCH</div>

            <h1>Array</h1>
            <p>Inspect and update values by index.</p>
          </div>

          <span className="al-status">
            {playing ? "PLAYING" : step === lastStep ? "COMPLETED" : "PAUSED"}
          </span>
        </div>

        <div className="al-workspace">
          <aside className="al-panel al-sidebar">
            <div className="al-panel-title">TOPICS</div>

            {Object.entries(topics).map(([group, items]) => (
              <div className="al-topic-group" key={group}>
                <small>{group.toUpperCase()}</small>

                {items.map(([name, route]) => (
                  <a
                    key={name}
                    href={`#${route}`}
                    className={name === "Array" ? "selected" : ""}
                    aria-current={name === "Array" ? "page" : undefined}
                  >
                    {name}
                  </a>
                ))}
              </div>
            ))}
          </aside>

          <section className="al-panel al-code">
            <div className="al-panel-title">
              <span>CODE</span>
              <span>array.py</span>
            </div>

            <div className="al-code-lines">
              {run.code.map((line, index) => (
                <div
                  className={
                    current.line === index + 1
                      ? "al-code-line active"
                      : "al-code-line"
                  }
                  key={index}
                >
                  <span>{String(index + 1).padStart(2, "0")}</span>

                  <code>{line}</code>
                </div>
              ))}
            </div>

            <div className="al-variables">
              <div className="al-mono">VARIABLES</div>

              <div className="al-variable-items">
                {Object.entries(current.variables).map(([name, value]) => (
                  <span key={name}>
                    {name === "value" && run.operation === "update"
                      ? "A[i]"
                      : name}{" "}
                    = {Array.isArray(value) ? `[${value.join(", ")}]` : value}
                  </span>
                ))}

                {Object.keys(current.variables).length === 0 && (
                  <span>No variables yet</span>
                )}
              </div>
            </div>
          </section>

          <section className="al-panel al-visualization">
            <div className="al-panel-title">
              <span>VISUALIZATION</span>
              <div style={{ display: "flex", gap: 4 }}>
                <button
                  className={viewMode === "2D" ? "al-primary" : ""}
                  onClick={() => setViewMode("2D")}
                  aria-pressed={viewMode === "2D"}
                >
                  2D
                </button>

                <button
                  className={viewMode === "3D" ? "al-primary" : ""}
                  onClick={() => setViewMode("3D")}
                  aria-pressed={viewMode === "3D"}
                >
                  3D
                </button>
              </div>
            </div>

            <div className="al-stage">
              <div className="al-stage-heading">
                <span>ARRAY / INDEXED VALUES</span>
                <span>● CURRENT INDEX</span>
              </div>

              {current.array.length === 0 ? (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "grid",
                    placeContent: "center",
                    textAlign: "center",
                  }}
                >
                  <h2>Empty array</h2>
                  <p>There are no elements remaining.</p>
                  <code>[]</code>
                </div>
              ) : viewMode === "2D" ? (
                <ArrayChart
                  values={current.array}
                  activeIndex={current.activeIndex}
                />
              ) : (
                <Array3D
                  values={current.array}
                  activeIndex={current.activeIndex}
                />
              )}

              <div className="al-cells">
                {current.array.map((value, index) => (
                  <div className="al-cell" key={index}>
                    <div
                      className={
                        index === current.activeIndex
                          ? "al-cell-value active"
                          : "al-cell-value"
                      }
                    >
                      {value}
                    </div>

                    <small>{index}</small>
                  </div>
                ))}
              </div>
            </div>

            <div className="al-explanation" aria-live="polite">
              <span className="al-step-badge">
                {String(step + 1).padStart(2, "0")}
              </span>

              <span>{current.explanation}</span>
            </div>

            {current.output !== undefined && (
              <div className="al-output">
                <strong>Output: </strong>

                {Array.isArray(current.output)
                  ? `[${current.output.join(", ")}]`
                  : current.output}
              </div>
            )}
          </section>

          <section className="al-panel al-controls">
            <div className="al-input-row">
              <label className="al-array-input">
                Array values
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="7, 3, 9, 2, 5, 4"
                />
              </label>

              <label>
                Index
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={index}
                  onChange={(e) => setIndex(e.target.value)}
                />
              </label>

              <label>
                New value
                <input
                  type="number"
                  step="1"
                  value={updateValue}
                  onChange={(e) => setUpdateValue(e.target.value)}
                />
              </label>

              <button className="al-primary" onClick={() => start("read")}>
                Read
              </button>

              <button onClick={() => start("update")}>Update</button>
              <button onClick={() => start("traverse")}>Traverse</button>

              <button onClick={() => start("insert")}>Insert</button>

              <button onClick={() => start("delete")}>Delete</button>
            </div>

            {error && (
              <p className="al-error" role="alert">
                {error}
              </p>
            )}

            <div className="al-playback">
              <div className="al-buttons">
                <button disabled={step === 0} onClick={() => moveStep(-1)}>
                  ← Back
                </button>

                <button className="al-primary" onClick={togglePlay}>
                  {playing ? "Ⅱ Pause" : "▶ Play"}
                </button>

                <button
                  disabled={step === lastStep}
                  onClick={() => moveStep(1)}
                >
                  Next →
                </button>

                <button onClick={reset}>Reset</button>
              </div>

              <label className="al-speed">
                SPEED
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.5"
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                />
                {speed}×
              </label>

              <span className="al-mono">
                {String(step + 1).padStart(2, "0")} /{" "}
                {String(steps.length).padStart(2, "0")}
              </span>
            </div>

            <div className="al-progress">
              <div
                style={{
                  width: `${((step + 1) / steps.length) * 100}%`,
                }}
              />
            </div>
          </section>
        </div>

        <section className="al-panel al-learning">
          <h2>How arrays work</h2>

          <p>
            An array stores elements in indexed positions. The first element has
            index 0. Reading or replacing an existing array element uses its
            index directly.
          </p>

          <div className="al-complexity">
            <div>
              <small>READ</small>
              <strong>O(1)</strong>
            </div>

            <div>
              <small>UPDATE</small>
              <strong>O(1)</strong>
            </div>

            <div>
              <small>ARRAY STORAGE</small>
              <strong>O(n)</strong>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

const styles = `
.al-page {
  background: #f3f2e9;
  min-height: 100vh;
  color: #181815;
  font-family: Inter, Arial, sans-serif;
}

.al-page a {
  color: inherit;
  text-decoration: none;
}

.al-page button,
.al-page input {
  font: inherit;
}

.al-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 18px 2%;
  border-bottom: 1px solid #393930;
}

.al-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: "Space Grotesk", sans-serif;
  font-size: 24px;
  font-weight: 700;
}

.al-logo {
  background: #ff9229;
  border: 1px solid #393930;
  border-radius: 5px;
  padding: 5px 9px;
  font-family: "IBM Plex Mono", monospace;
  font-size: 18px;
}

.al-navigation {
  display: flex;
  gap: 24px;
  font-weight: 600;
}

.al-tag {
  border: 1px solid #393930;
  border-radius: 5px;
  padding: 8px 12px;
  font-size: 13px;
}

.al-main {
  padding: 28px 2%;
}

.al-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.al-heading h1 {
  font-family: "Space Grotesk", sans-serif;
  font-size: 54px;
  line-height: 1;
  margin: 12px 0 6px;
}

.al-heading p {
  color: #68685d;
  margin: 0;
}

.al-mono,
.al-panel-title,
.al-stage-heading,
.al-status {
  font-family: "IBM Plex Mono", monospace;
  font-size: 12px;
}

.al-status {
  padding: 8px 12px;
  background: #ff9229;
  border-radius: 5px;
}

.al-workspace {
  display: grid;
  grid-template-columns: 230px minmax(250px, 1fr)
    minmax(0, 2.5fr);
  gap: 12px;
  align-items: stretch;
}

.al-panel {
  border: 1px solid #393930;
  border-radius: 8px;
  background: #f8f7ef;
  overflow: hidden;
  min-width: 0;
}

.al-panel-title {
  padding: 14px;
  border-bottom: 1px solid #393930;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 48px;
}

.al-sidebar {
  grid-row: span 2;
}

.al-topic-group {
  padding: 10px 9px 0;
}

.al-topic-group small {
  color: #68685d;
  font-family: "IBM Plex Mono", monospace;
  font-size: 10px;
}

.al-topic-group a {
  display: block;
  padding: 4px 8px;
  border-radius: 3px;
  font-size: 13px;
}

.al-topic-group a:hover {
  background: #e9e6d9;
}

.al-topic-group a.selected {
  background: #ff9229;
  font-weight: 600;
}

.al-code {
  display: flex;
  flex-direction: column;
}

.al-code-lines {
  flex: 1;
  padding: 10px;
  overflow-x: auto;
}

.al-code-line {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 9px 6px;
  border-radius: 4px;
  font-size: 13px;
  font-family: "IBM Plex Mono", monospace;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.al-code-line.active {
  background: #ff9229;
}

.al-code-line > span {
  color: #656558;
}

.al-variables {
  border-top: 1px solid #393930;
  padding: 12px;
}

.al-variable-items {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.al-variable-items span {
  background: #e9e6db;
  border-radius: 4px;
  padding: 6px 8px;
  font-family: "IBM Plex Mono", monospace;
  font-size: 12px;
}

.al-visualization {
  display: flex;
  flex-direction: column;
}

.al-mode {
  background: #ff9229;
  border: 1px solid #393930;
  border-radius: 5px;
  padding: 7px 10px;
}

.al-stage {
  min-height: 440px;
  background: #eeece1;
  padding: 14px;
  flex: 1;
}

.al-stage-heading {
  display: flex;
  justify-content: space-between;
  color: #68685d;
}

.al-stage-heading span:last-child {
  color: #a34b00;
}

.al-chart-scroll {
  width: 100%;
  overflow-x: auto;
}

.al-chart-scroll svg {
  display: block;
  width: 100%;
  max-height: 390px;
}

.al-cells {
  display: flex;
  justify-content: safe center;
  overflow-x: auto;
  gap: 8px;
  padding: 12px 0;
}

.al-cell {
  min-width: 42px;
  text-align: center;
}

.al-cell-value {
  padding: 10px;
  border: 1px solid #393930;
  background: #e4e1d6;
  border-radius: 4px;
  font-family: "IBM Plex Mono", monospace;
}

.al-cell-value.active {
  background: #ff9229;
}

.al-cell small {
  display: block;
  font-size: 11px;
  margin-top: 5px;
  color: #68685d;
}

.al-explanation {
  display: flex;
  align-items: center;
  gap: 10px;
  border-top: 1px solid #393930;
  padding: 12px;
  min-height: 48px;
}

.al-step-badge {
  background: #ff9229;
  border-radius: 4px;
  padding: 5px 7px;
  font-family: "IBM Plex Mono", monospace;
}

.al-output {
  padding: 12px;
  background: #e0ead8;
  border-top: 1px solid #393930;
  overflow-wrap: anywhere;
}

.al-controls {
  grid-column: 2 / 4;
}

.al-input-row {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px;
}

.al-input-row label {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 12px;
}

.al-array-input {
  flex: 1;
  min-width: 180px;
}

.al-page input:not([type="range"]) {
  border: 1px solid #393930;
  background: #f8f7ef;
  border-radius: 5px;
  padding: 10px;
  width: 100%;
  min-width: 0;
}

.al-page input[type="number"] {
  width: 90px;
}

.al-page input[type="range"] {
  accent-color: #ff9229;
  width: 95px;
}

.al-page button {
  background: #f8f7ef;
  color: #181815;
  border: 1px solid #393930;
  border-radius: 5px;
  padding: 9px 13px;
  cursor: pointer;
  white-space: nowrap;
  font-size: 13px;
}

.al-page button.al-primary {
  background: #ff9229;
}

.al-page button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.al-page button:not(:disabled):hover {
  filter: brightness(0.94);
}

.al-page :focus-visible {
  outline: 2px solid #c5650b;
  outline-offset: 2px;
}

.al-playback {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 12px;
  border-top: 1px solid #393930;
}

.al-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.al-speed {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  margin-left: auto;
}

.al-progress {
  height: 5px;
  background: #e0ddd0;
}

.al-progress > div {
  background: #ff9229;
  height: 100%;
  transition: width 0.2s ease;
}

.al-error {
  color: #9c2929;
  background: #f7e4df;
  margin: 0 12px 12px;
  padding: 10px;
  border-radius: 5px;
  font-size: 13px;
}

.al-learning {
  margin-top: 16px;
  padding: 22px;
}

.al-learning h2 {
  margin-top: 0;
  font-family: "Space Grotesk", sans-serif;
}

.al-learning p {
  color: #55554c;
  line-height: 1.6;
}

.al-complexity {
  display: flex;
  flex-wrap: wrap;
  gap: 40px;
  margin-top: 18px;
}

.al-complexity div {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.al-complexity small {
  color: #68685d;
  font-family: "IBM Plex Mono", monospace;
  font-size: 11px;
}

.al-complexity strong {
  font-size: 22px;
}

@media (max-width: 1100px) {
  .al-workspace {
    grid-template-columns: 190px minmax(180px, 1fr)
      minmax(0, 2fr);
  }
}

@media (max-width: 800px) {
  .al-workspace {
    grid-template-columns: minmax(0, 1fr);
  }

  .al-sidebar {
    grid-row: auto;
    max-height: 200px;
    overflow-y: auto;
  }

  .al-controls {
    grid-column: auto;
  }

  .al-heading h1 {
    font-size: 40px;
  }

  .al-header {
    flex-wrap: wrap;
  }

  .al-tag {
    display: none;
  }

  .al-stage {
    min-height: 300px;
  }
}

/* Original Figma layout corrections */

.al-page {
  --u: min(1px, 0.062112vw);

  background: #f7f5ef;
  max-width: 1610px;
  margin: 0 auto;
  font-size: calc(13 * var(--u));
}

.al-header {
  height: calc(60 * var(--u));
  padding: 0 calc(32 * var(--u));
  position: relative;
}

.al-brand {
  font-size: calc(20 * var(--u));
  gap: calc(8 * var(--u));
}

.al-logo {
  display: grid;
  place-items: center;

  width: calc(30 * var(--u));
  height: calc(29 * var(--u));

  padding: 0;
  font-size: calc(13 * var(--u));
  border-radius: 5px;
  background: #ff8a1f;
}

.al-navigation {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);

  gap: calc(19 * var(--u));
  font-size: calc(13 * var(--u));
}

.al-tag {
  background: #eee9de;
  font-size: calc(11 * var(--u));
  font-weight: 600;
  padding: calc(7 * var(--u)) calc(10 * var(--u));
}

.al-main {
  padding: calc(24 * var(--u)) calc(32 * var(--u));
}

.al-heading {
  min-height: calc(90 * var(--u));
  margin-bottom: calc(15 * var(--u));
}

.al-heading h1 {
  font-size: calc(50 * var(--u));
  line-height: 1;

  margin: calc(8 * var(--u)) 0 calc(4 * var(--u));
}

.al-heading p {
  font-size: calc(14 * var(--u));
  color: #58544a;
}

.al-heading .al-mono {
  font-size: calc(10 * var(--u));
  color: #58544a;
}

.al-status {
  font-size: calc(10 * var(--u));
  padding: calc(5 * var(--u)) calc(9 * var(--u));
  background: #ff8a1f;
}

.al-workspace {
  grid-template-columns:
    calc(211 * var(--u))
    minmax(0, 353fr)
    minmax(0, 960fr);

  grid-template-rows:
    calc(522 * var(--u))
    auto;

  gap: calc(10 * var(--u));
}

.al-panel {
  background: #fbf9f3;
  border: 1px solid #181815;
  border-radius: 7px;
}

.al-panel-title {
  padding: 0 calc(12 * var(--u));

  min-height: calc(39 * var(--u));
  height: calc(39 * var(--u));

  font-size: calc(11 * var(--u));
  flex-shrink: 0;
}

.al-sidebar {
  min-height: calc(637 * var(--u));
  padding-bottom: calc(6 * var(--u));
}

.al-sidebar .al-panel-title {
  height: calc(35 * var(--u));
  min-height: calc(35 * var(--u));
}

.al-topic-group {
  padding:
    calc(5 * var(--u))
    calc(8 * var(--u))
    calc(7 * var(--u));
}

.al-topic-group small {
  display: block;
  font-size: calc(9 * var(--u));
  line-height: calc(12 * var(--u));
  color: #58544a;
}

.al-topic-group a {
  font-size: calc(11 * var(--u));
  line-height: calc(17 * var(--u));

  min-height: calc(17 * var(--u));

  padding: 0 calc(6 * var(--u));
  margin-top: calc(1 * var(--u));
  border-radius: 3px;
}

.al-topic-group a.selected {
  background: #ff8a1f;
}

.al-code-lines {
  padding: calc(8 * var(--u));
}

.al-code-line {
  min-height: calc(21 * var(--u));
  font-size: calc(11 * var(--u));
  line-height: calc(15 * var(--u));

  padding: calc(3 * var(--u)) calc(5 * var(--u));
  margin-bottom: calc(3 * var(--u));

  gap: calc(7 * var(--u));
  border-radius: 4px;
}

.al-code-line.active {
  background: #ff8a1f;
}

.al-code-line code {
  font-family: "IBM Plex Mono", monospace;
}

.al-variables {
  min-height: calc(63 * var(--u));
  padding: calc(10 * var(--u));
}

.al-variables .al-mono {
  font-size: calc(10 * var(--u));
}

.al-variable-items {
  margin-top: calc(6 * var(--u));
}

.al-variable-items span {
  font-size: calc(10 * var(--u));
  background: #eee9de;

  padding:
    calc(5 * var(--u))
    calc(7 * var(--u));
}

.al-visualization .al-panel-title {
  min-height: calc(48 * var(--u));
  height: calc(48 * var(--u));
}

.al-mode {
  background: #ff8a1f;
  font-size: calc(11 * var(--u));

  padding:
    calc(7 * var(--u))
    calc(10 * var(--u));
}

.al-stage {
  position: relative;

  padding: 0;
  min-height: 0;
  flex: 1;

  background: #f0ece2;
}

.al-stage-heading {
  position: absolute;

  top: calc(9 * var(--u));
  left: calc(12 * var(--u));
  right: calc(12 * var(--u));

  font-size: calc(9 * var(--u));
}

.al-stage-heading span:last-child {
  color: #58544a;
  margin-right: 18%;
}

.al-chart-scroll {
  position: absolute;

  top: calc(49 * var(--u));
  left: 0;

  width: 82.25%;
  max-height: calc(100% - 49 * var(--u));

  overflow: auto;
}

.al-chart-scroll svg {
  width: 100%;
  height: auto;
  max-height: calc(326 * var(--u));
}

/* Remove the duplicate array blocks */
.al-cells {
  display: none;
}

.al-explanation {
  min-height: calc(42 * var(--u));

  padding:
    calc(8 * var(--u))
    calc(11 * var(--u));

  font-size: calc(12 * var(--u));
  gap: calc(8 * var(--u));
}

.al-step-badge {
  font-size: calc(10 * var(--u));
  background: #ff8a1f;

  padding:
    calc(4 * var(--u))
    calc(6 * var(--u));
}

.al-output {
  padding: calc(8 * var(--u));
  font-size: calc(12 * var(--u));
}

.al-input-row {
  gap: calc(8 * var(--u));
  padding: calc(10 * var(--u));
}

.al-input-row label {
  font-size: calc(10 * var(--u));
  gap: calc(3 * var(--u));
}

.al-page input:not([type="range"]) {
  padding:
    calc(6 * var(--u))
    calc(8 * var(--u));

  font-size: calc(12 * var(--u));
  background: #fbf9f3;
}

.al-page input[type="number"] {
  width: calc(70 * var(--u));
}

.al-page button {
  font-size: calc(11 * var(--u));
  background: #fbf9f3;

  padding:
    calc(7 * var(--u))
    calc(10 * var(--u));
}

.al-page button.al-primary {
  background: #ff8a1f;
}

.al-playback {
  padding: calc(9 * var(--u));
  min-height: calc(47 * var(--u));
}

.al-buttons {
  gap: calc(6 * var(--u));
}

.al-speed {
  font-size: calc(9 * var(--u));
}

.al-playback .al-mono {
  font-size: calc(10 * var(--u));
}

.al-progress {
  height: 3px;
}

.al-progress > div {
  background: #ff8a1f;
}

.al-learning {
  margin-top: calc(16 * var(--u));
  padding: calc(16 * var(--u));
  font-size: calc(13 * var(--u));
}

@media (max-width: 800px) {
  .al-page {
    --u: 1px;
  }

  .al-header {
    height: auto;
    min-height: 60px;
    padding: 12px;
    flex-wrap: wrap;
  }

  .al-navigation {
    position: static;
    transform: none;
  }

  .al-main {
    padding: 16px;
  }

  .al-heading h1 {
    font-size: 40px;
  }

  .al-workspace {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto;
  }

  .al-sidebar {
    min-height: 0;
    max-height: 160px;
    overflow-y: auto;
    grid-row: auto;
  }

  .al-code {
    min-height: 220px;
  }

  .al-stage {
    min-height: 270px;
  }

  .al-chart-scroll {
    width: 100%;
    top: 40px;
    max-height: 230px;
  }

  .al-chart-scroll svg {
    max-height: 230px;
  }

  .al-controls {
    grid-column: auto;
  }

  .al-visualization {
    min-height: 360px;
  }

  .al-array-input {
    flex-basis: 100%;
  }
}
`;
