
import { useMemo, useEffect } from "react";

import {
  Canvas,
  useThree
} from "@react-three/fiber";

import {
  OrbitControls,
  RoundedBox,
  Text
} from "@react-three/drei";

const LIMIT = 6;
const GAP = 1.02;

function shorten(value, max) {
  const text = String(value);

  return text.length > max
    ? text.slice(0, max - 1) + "…"
    : text;
}

function getFrameVariables(
  frame,
  snapshots,
  index,
  active
) {
  if (active) {
    return snapshots[index]?.variables || {};
  }

  if (frame.frameId == null) {
    return null;
  }

  for (let i = index; i >= 0; i--) {
    const snap = snapshots[i];

    if (snap.frameId === frame.frameId) {
      return snap.variables || {};
    }
  }

  return null;
}

function getFrameStatus(active, phase) {
  if (!active) {
    return "WAITING";
  }

  if (phase === "return") {
    return "RETURNING";
  }

  if (phase === "exception") {
    return "EXCEPTION";
  }

  return "ACTIVE";
}

function FitCamera({ capacity }) {
  const { camera, size } = useThree();

  useEffect(() => {
    camera.zoom = Math.min(
      size.width / 8.4,
      size.height / (capacity * GAP + 1.9)
    );

    camera.updateProjectionMatrix();
  }, [
    camera,
    size.width,
    size.height,
    capacity
  ]);

  return null;
}

function StackFrame({
  frame,
  variables,
  active,
  phase,
  y
}) {
  const status = getFrameStatus(active, phase);

  const palette = {
    ACTIVE: [
      "#4338ca",
      "#ffffff",
      "#e0e7ff"
    ],

    RETURNING: [
      "#087f5b",
      "#ffffff",
      "#d1fae5"
    ],

    EXCEPTION: [
      "#b91c1c",
      "#ffffff",
      "#fee2e2"
    ],

    WAITING: [
      "#dbe4ff",
      "#172033",
      "#334155"
    ]
  };

  const [
    background,
    foreground,
    muted
  ] = palette[status];

  const entries = Object.entries(variables || {});

  const valueLabel =
    variables == null
      ? "Local values unavailable"
      : entries.length
        ? entries
            .slice(0, 2)
            .map(
              ([key, value]) =>
                shorten(key, 11) +
                " = " +
                shorten(value, 15)
            )
            .join("   ") +
            (entries.length > 2 ? " …" : "")
        : "No recorded locals";

  return (
    <group position={[0, y, 0]}>

      <RoundedBox
        args={[5.9, 0.84, 0.72]}
        radius={0.06}
        smoothness={4}
      >
        <meshStandardMaterial
          color={background}
          roughness={0.75}
        />
      </RoundedBox>

      <Text
        position={[-2.7, 0.17, 0.37]}
        fontSize={0.31}
        color={foreground}
        anchorX="left"
        maxWidth={3.5}
      >
        {shorten(
          frame.function || "Unknown",
          22
        )}
      </Text>

      <Text
        position={[-2.7, -0.18, 0.37]}
        fontSize={0.23}
        color={muted}
        anchorX="left"
        maxWidth={5.25}
      >
        {shorten(valueLabel, 37)}
      </Text>

      <Text
        position={[2.72, 0.17, 0.37]}
        fontSize={0.16}
        anchorX="right"
        color={foreground}
      >
        {status}
      </Text>

    </group>
  );
}

export default function ExecutionStack({
  snapshots,
  currentIndex,
  controlsRef
}) {
  const current = snapshots[currentIndex];

  const frames = Array.isArray(current?.callStack)
    ? current.callStack
    : [];

  const visible = frames.slice(0, LIMIT);

  const hidden =
    frames.length - visible.length;

  const capacity = useMemo(() => {
    return Math.max(
      1,
      ...snapshots.map(snapshot =>
        Math.min(
          LIMIT,
          Array.isArray(snapshot.callStack)
            ? snapshot.callStack.length
            : 0
        )
      )
    );
  }, [snapshots]);

  const centerY =
    (capacity - 1) * GAP / 2;

  const target = useMemo(
    () => [0, centerY, 0],
    [centerY]
  );

  const camera = useMemo(() => ({
    position: [4.5, centerY + 3, 13],

    zoom: 50,

    near: 0.1,

    far: 100
  }), [centerY]);

  return (
    <div className="execution-stack">

      <div className="execution-stack-header">

        <div>
          <h2>Call Stack</h2>

          <p>
            {frames.length} recorded frames
          </p>
        </div>

        <div className="execution-step-badge">
          Step {current ? currentIndex + 1 : 0}
          {" / "}
          {snapshots.length}
        </div>

      </div>

      <div className="execution-stack-canvas stack-isometric">

        {visible.length > 0 ? (

          <Canvas
            orthographic
            camera={camera}
            dpr={[1, 1.5]}
          >

            <color
              attach="background"
              args={["#f8fafc"]}
            />

            <ambientLight intensity={1.05} />

            <directionalLight
              position={[5, 9, 8]}
              intensity={1.6}
            />

            <FitCamera capacity={capacity} />

            <gridHelper
              args={[
                16,
                16,
                "#cbd5e1",
                "#e2e8f0"
              ]}
              position={[0, -0.47, 0]}
            />

            {visible.map((frame, index) => (

              <StackFrame

                key={
                  frame.frameId ??
                  `level-${index}`
                }

                frame={frame}

                active={index === 0}

                phase={current.phase}

                y={
                  (visible.length - 1 - index) * GAP
                }

                variables={getFrameVariables(
                  frame,
                  snapshots,
                  currentIndex,
                  index === 0
                )}

              />

            ))}

            <OrbitControls
              ref={controlsRef}
              target={target}
              enablePan={false}
              enableDamping
              minZoom={15}
              maxZoom={160}
            />

          </Canvas>

        ) : (

          <div className="execution-empty">
            No recorded call stack for this step.
          </div>

        )}

        {hidden > 0 && (

          <div className="execution-hidden-frames">
            + {hidden} additional recorded frames
          </div>

        )}

      </div>

      <div className="stack-guide">

        <span>
          <i className="stack-dot active-dot" />
          Active
        </span>

        <span>
          <i className="stack-dot waiting-dot" />
          Waiting
        </span>

        <span>
          <i className="stack-dot returning-dot" />
          Returning
        </span>

        <span>
          <i className="stack-dot exception-dot" />
          Exception
        </span>

      </div>

      <div className="execution-output">

        <span>PROGRAM OUTPUT</span>

        <pre>
          {current?.stdout || "No output yet."}
        </pre>

      </div>

    </div>
  );
}
