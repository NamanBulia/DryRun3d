
import { useEffect } from "react";

import {
  Canvas,
  useThree
} from "@react-three/fiber";

import {
  OrbitControls,
  RoundedBox,
  Text
} from "@react-three/drei";

function Fit() {
  const { camera, size } = useThree();

  useEffect(() => {
    camera.zoom = Math.min(
      size.width / 12,
      size.height / 5
    );

    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  return null;
}

function NumberBlock({
  value,
  label,
  x,
  color
}) {
  const text = String(value);

  return (
    <group position={[x, 0, 0]}>

      <RoundedBox
        args={[2.5, 1.65, 0.9]}
        radius={0.1}
        smoothness={4}
      >
        <meshStandardMaterial
          color={color}
          roughness={0.8}
        />
      </RoundedBox>

      <Text
        position={[0, 0, 0.46]}
        fontSize={0.48}
        color="#ffffff"
        maxWidth={2.2}
      >
        {
          text.length > 8
            ? text.slice(0, 7) + "…"
            : text
        }
      </Text>

      <Text
        position={[0, -1.2, 0.46]}
        fontSize={0.22}
        color="#334155"
      >
        {label}
      </Text>

    </group>
  );
}

export default function CalculationView({
  snapshot,
  controlsRef
}) {
  const c = snapshot.calculation;

  return (
    <div className="execution-stack">

      <div className="execution-stack-header">

        <div>
          <h2>Calculation</h2>

          <p>
            {snapshot.function} · Line {c.line}
          </p>
        </div>

        <div className="execution-step-badge">
          Evaluated
        </div>

      </div>

      <div className="execution-stack-canvas">

        <Canvas
          orthographic
          camera={{
            position: [3, 3, 13],
            zoom: 50
          }}
          dpr={[1, 1.5]}
        >

          <color
            attach="background"
            args={["#f8fafc"]}
          />

          <ambientLight intensity={1.1} />

          <directionalLight
            position={[5, 8, 10]}
            intensity={1.3}
          />

          <Fit />

          <NumberBlock
            value={c.left}
            label="Left operand"
            x={-3.7}
            color="#4338ca"
          />

          <Text
            position={[-1.85, 0, 0.46]}
            fontSize={0.65}
            color="#172033"
          >
            {c.operator}
          </Text>

          <NumberBlock
            value={c.right}
            label="Right operand"
            x={0}
            color="#0369a1"
          />

          <Text
            position={[1.85, 0, 0.46]}
            fontSize={0.65}
            color="#172033"
          >
            =
          </Text>

          <NumberBlock
            value={c.result}
            label="Result"
            x={3.7}
            color="#047857"
          />

          <OrbitControls
            ref={controlsRef}
            enablePan={false}
            enableDamping
          />

        </Canvas>

      </div>

      <div className="calculation-equation">
        {c.left}
        {" "}
        {c.operator}
        {" "}
        {c.right}
        {" = "}
        {c.result}
      </div>

      <div className="execution-output">

        <span>PROGRAM OUTPUT</span>

        <pre>
          {snapshot.stdout || "No output yet."}
        </pre>

      </div>

    </div>
  );
}
