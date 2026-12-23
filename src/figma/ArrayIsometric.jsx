export default function ArrayIsometric({
  values,
  activeIndex,
  transfer = null,
  previousValues = [],
  step = 0,
}) {
  const spacing = 94;

  const width = Math.max(
    560,
    values.length * spacing + 48
  );

  const startX =
    (width - (values.length - 1) * spacing) / 2;

  const getX = (index) =>
    startX + index * spacing;

  const copying =
    transfer?.type === "copy" &&
    Number.isInteger(transfer.from) &&
    Number.isInteger(transfer.to) &&
    transfer.from >= 0 &&
    transfer.to >= 0 &&
    transfer.from < values.length &&
    transfer.to < values.length;

  const distance = copying
    ? getX(transfer.to) - getX(transfer.from)
    : 0;

  function valueSize(value) {
    const length = String(value).length;

    return length > 10
      ? 8
      : length > 5
        ? 12
        : 18;
  }

  return (
    <div className="iso-array-stage">
      <style>{`
        .iso-array-stage {
          position: absolute;
          inset: 35px 12px 8px;
          display: flex;
          align-items: center;
          overflow-x: auto;
        }

        .iso-array-svg {
          display: block;
          width: 100%;
          flex-shrink: 0;
        }

        .iso-block {
          transition: transform 300ms
            cubic-bezier(0.22, 1, 0.36, 1);
        }

        .iso-block.active {
          transform: translateY(-14px);
        }

        .iso-face {
          transition: fill 220ms ease;
        }

        .iso-copy-token {
          pointer-events: none;
          animation: iso-copy-movement 420ms
            ease-in-out both;
        }

        .iso-new-value {
          animation: iso-value-appear 420ms
            ease both;
        }

        .iso-old-value {
          animation: iso-value-disappear 420ms
            ease both;
        }

        @keyframes iso-copy-movement {
          0% {
            opacity: 1;
            transform: translate(0, 0);
          }

          50% {
            opacity: 1;
            transform: translate(
              var(--copy-half),
              -48px
            );
          }

          85% {
            opacity: 1;
            transform: translate(
              var(--copy-distance),
              -14px
            );
          }

          100% {
            opacity: 0;
            transform: translate(
              var(--copy-distance),
              -14px
            );
          }
        }

        @keyframes iso-value-appear {
          0%, 75% {
            opacity: 0;
          }

          100% {
            opacity: 1;
          }
        }

        @keyframes iso-value-disappear {
          0%, 75% {
            opacity: 1;
          }

          100% {
            opacity: 0;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .iso-block,
          .iso-face {
            transition: none;
          }

          .iso-copy-token,
          .iso-old-value {
            display: none;
            animation: none;
          }

          .iso-new-value {
            animation: none;
            opacity: 1;
          }
        }
      `}</style>

      <svg
        className="iso-array-svg"
        viewBox={`0 0 ${width} 260`}
        style={{
          minWidth: Math.max(
            340,
            values.length * 82 + 40
          ),
        }}
        role="img"
        aria-label={`Array: ${values.join(", ")}${
          copying
            ? `. Copy ${transfer.value} from index ${transfer.from} to index ${transfer.to}`
            : ""
        }`}
      >
        {/* Current movement description */}

        {copying && (
          <text
            x={width / 2}
            y="25"
            textAnchor="middle"
            fontFamily="IBM Plex Mono, monospace"
            fontSize="13"
            fill="#a34b00"
          >
            {`Copy ${transfer.value}: A[${transfer.from}] → A[${transfer.to}]`}
          </text>
        )}

        {/* Array blocks */}

        {values.map((value, index) => {
          const x = getX(index);

          const active = index === activeIndex;

          const source =
            copying && index === transfer.from;

          const destination =
            copying && index === transfer.to;

          const previousValue =
            previousValues[index];

          const animateValue =
            destination &&
            previousValue !== undefined &&
            previousValue !== value;

          const frontColor = active
            ? "#ff9229"
            : source
              ? "#f4d9ab"
              : "#e7e1d4";

          const topColor = active
            ? "#ffbd73"
            : source
              ? "#fff0d6"
              : "#faf6eb";

          const sideColor = active
            ? "#c76b18"
            : source
              ? "#c9aa7c"
              : "#c5beb0";

          return (
            <g
              key={index}
              transform={`translate(${x}, 130)`}
            >
              {/* Shadow */}

              <ellipse
                cx="0"
                cy="58"
                rx="40"
                ry="10"
                fill="#181815"
                opacity="0.07"
              />

              <g
                className={`iso-block ${
                  active ? "active" : ""
                }`}
              >
                <title>
                  {`Index ${index}: ${value}`}
                </title>

                {/* Top face */}

                <polygon
                  className="iso-face"
                  points="0,-42 42,-18 0,6 -42,-18"
                  fill={topColor}
                  stroke="#393930"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />

                {/* Front face */}

                <polygon
                  className="iso-face"
                  points="-42,-18 0,6 0,54 -42,30"
                  fill={frontColor}
                  stroke="#393930"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />

                {/* Right face */}

                <polygon
                  className="iso-face"
                  points="0,6 42,-18 42,30 0,54"
                  fill={sideColor}
                  stroke="#393930"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />

                {/* Previous destination value */}

                {animateValue && (
                  <text
                    key={`old-${step}`}
                    className="iso-old-value"
                    x="0"
                    y="-13"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontFamily="IBM Plex Mono, monospace"
                    fontSize={valueSize(previousValue)}
                    fontWeight="600"
                    fill="#181815"
                    aria-hidden="true"
                  >
                    {previousValue}
                  </text>
                )}

                {/* Current value */}

                <text
                  key={`value-${index}-${destination ? step : "static"}`}
                  className={
                    animateValue
                      ? "iso-new-value"
                      : ""
                  }
                  x="0"
                  y="-13"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontFamily="IBM Plex Mono, monospace"
                  fontSize={valueSize(value)}
                  fontWeight="600"
                  fill="#181815"
                >
                  {value}
                </text>
              </g>

              {/* Index */}

              <text
                x="0"
                y="88"
                textAnchor="middle"
                fontFamily="IBM Plex Mono, monospace"
                fontSize="12"
                fill={
                  active
                    ? "#a34b00"
                    : "#58544a"
                }
                fontWeight={active ? "700" : "400"}
              >
                {String(index).padStart(2, "0")}
              </text>

              {/* Current operation labels */}

              {(source || destination || active) && (
                <text
                  x="0"
                  y="112"
                  textAnchor="middle"
                  fontFamily="IBM Plex Mono, monospace"
                  fontSize="10"
                  fill="#a34b00"
                >
                  {source
                    ? "SOURCE"
                    : destination
                      ? "TARGET"
                      : `i = ${index}`}
                </text>
              )}
            </g>
          );
        })}

        {/* Animated copying value */}

        {copying && (
          <g
            key={`copy-${step}-${transfer.from}-${transfer.to}`}
            transform={`translate(${getX(transfer.from)}, 117)`}
            aria-hidden="true"
          >
            <g
              className="iso-copy-token"
              style={{
                "--copy-distance": `${distance}px`,
                "--copy-half": `${distance / 2}px`,
              }}
            >
              <rect
                x="-32"
                y="-15"
                width="64"
                height="30"
                rx="5"
                fill="#ff9229"
                stroke="#393930"
                strokeWidth="1"
              />

              <text
                x="0"
                y="0"
                textAnchor="middle"
                dominantBaseline="middle"
                fontFamily="IBM Plex Mono, monospace"
                fontSize={valueSize(transfer.value)}
                fontWeight="700"
                fill="#181815"
              >
                {transfer.value}
              </text>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}