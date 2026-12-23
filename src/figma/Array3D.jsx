import { Component, useLayoutEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, Html, Edges } from "@react-three/drei";

class SceneBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <p style={{ padding: 20, textAlign: "center" }}>
          3D rendering is unavailable. Please select 2D mode.
        </p>
      );
    }

    return this.props.children;
  }
}

function CameraSetup() {
  const { camera, size, invalidate } = useThree();

  useLayoutEffect(() => {
    camera.zoom = Math.min(
      size.width / 11,
      size.height / 6
    );

    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, size.height, invalidate]);

  return null;
}

function ArrayScene({ values, activeIndex }) {
  const maxAbsolute = Math.max(
    1,
    ...values.map(value => Math.abs(value))
  );

  const spacing = Math.min(
    1.15,
    8 / Math.max(values.length, 1)
  );

  const width = spacing * 0.74;

  const minimumHeight = Math.min(
    0,
    ...values.map(value => (value / maxAbsolute) * 1.8)
  );

  return (
    <>
      <CameraSetup />

      <ambientLight intensity={1.6} />

      <directionalLight
        position={[4, 7, 5]}
        intensity={2}
      />

      {values.map((value, index) => {
        const actualHeight =
          (Math.abs(value) / maxAbsolute) * 1.8;

        const height = Math.max(0.025, actualHeight);

        const x =
          (index - (values.length - 1) / 2) * spacing;

        const y = value < 0 ? -height / 2 : height / 2;

        const active = index === activeIndex;

        const labelY =
          value < 0
            ? -height - 0.18
            : height + 0.18;

        return (
          <group key={index}>
            <mesh position={[x, y, 0]}>
              <boxGeometry
                args={[width, height, width]}
              />

              <meshStandardMaterial
                color={active ? "#ff8a1f" : "#e7e1d4"}
                roughness={0.85}
                metalness={0}
              />

              <Edges color="#393930" />
            </mesh>

            <Html
              position={[x, labelY, 0]}
              center
              style={{ pointerEvents: "none" }}
            >
              <div
                style={{
                  color: "#181815",
                  fontFamily: "IBM Plex Mono, monospace",
                  fontSize: values.length > 12 ? 9 : 12,
                  whiteSpace: "nowrap",
                }}
              >
                {value}
              </div>
            </Html>

            <Html
              position={[x, minimumHeight - 0.45, 0]}
              center
              style={{ pointerEvents: "none" }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontFamily: "IBM Plex Mono, monospace",
                  color: active ? "#a34b00" : "#58544a",
                }}
              >
                {String(index).padStart(2, "0")}
              </div>
            </Html>
          </group>
        );
      })}

      <OrbitControls
        enablePan={false}
        enableZoom
        enableRotate
        minZoom={15}
        maxZoom={150}
        target={[0, 0, 0]}
      />
    </>
  );
}

export default function Array3D({
  values,
  activeIndex
}) {
  return (
    <div
      style={{
        position: "absolute",
        top: "calc(35 * var(--u, 1px))",
        left: 0,
        right: 0,
        bottom: 0,
      }}
    >
      <SceneBoundary>
        <Canvas
          orthographic
          frameloop="demand"
          dpr={[1, 1.5]}
          camera={{
            position: [5, 4, 10],
            zoom: 45,
            near: 0.1,
            far: 100,
          }}
          fallback={
            <p style={{ padding: 20 }}>
              WebGL is unavailable. Please use 2D mode.
            </p>
          }
        >
          <ArrayScene
            values={values}
            activeIndex={activeIndex}
          />
        </Canvas>
      </SceneBoundary>
    </div>
  );
}