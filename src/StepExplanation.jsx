
import { explainStep } from "./executionExplanation";

export default function StepExplanation({
  snapshots,
  currentIndex
}) {
  const current = snapshots[currentIndex];

  const explanation = explainStep(
    snapshots,
    currentIndex
  );

  return (
    <section
      className="learning-explanation"
      aria-live="polite"
    >
      <div className="learning-header">
        <span>EXECUTION EXPLANATION</span>

        <span className="learning-step">
          {current
            ? `${currentIndex + 1} / ${snapshots.length}`
            : "0 / 0"}
        </span>
      </div>

      <h3>{explanation.title}</h3>

      {current?.sourceLine && (
        <div className="learning-code">
          <span>Line {current.line}</span>
          <code>{current.sourceLine.trim()}</code>
        </div>
      )}

      <div className="learning-details">
        {explanation.details.map((detail, index) => (
          <p key={index}>{detail}</p>
        ))}
      </div>
    </section>
  );
}
