import React, { useState, useEffect, useLayoutEffect } from "react";

import ArrayLesson from "./ArrayLesson.jsx";

import design from "./design.json";

const { screens, styles } = design;

const byName = Object.fromEntries(
  Object.entries(screens).map(([key, screen]) => [screen.name, key]),
);

const home = "2:2";

function getRoute() {
  try {
    const key = decodeURIComponent(window.location.hash.slice(1));

    return screens[key] ? key : home;
  } catch {
    return home;
  }
}

function mobileName(screen, mobile) {
  return screen.name.replace(
    / · (Desktop|Mobile)$/,
    mobile ? " · Mobile" : " · Desktop",
  );
}

function Layer({ node, onNavigate, root = false }) {
  const style = styles[node.s];

  const active = node.to && screens[node.to];

  const opensPlayground = node.c?.some(
    (child) => child.t === "Try the visualizer ↗" || child.t === "Try it ↗",
  );

  function handleClick(event) {
    event.stopPropagation();

    if (opensPlayground) {
      window.location.assign(
        new URL("playground.html", window.location.href).href,
      );

      return;
    }

    onNavigate(node.to, node.keep);
  }

  return (
    <div
      className={
        "layer" +
        (root ? " root-layer" : "") +
        (active ? " linked" : "") +
        (node.t !== undefined ? " text-layer" : "")
      }
      style={
        node.t !== undefined
          ? {
              ...style,
              fontFamily: `"${style.fontFamily}", DryrunSymbols, sans-serif`,
            }
          : style
      }
      role={active ? "button" : undefined}
      tabIndex={active ? 0 : undefined}
      aria-label={
        active
          ? opensPlayground
            ? "Try the visualizer"
            : node.label || screens[node.to].name
          : undefined
      }
      onClick={active ? handleClick : undefined}
      onKeyDown={
        active
          ? (event) => {
              if (
                event.target === event.currentTarget &&
                (event.key === "Enter" || event.key === " ")
              ) {
                event.preventDefault();
                handleClick(event);
              }
            }
          : undefined
      }
    >
      {node.t !== undefined &&
        (node.l?.length
          ? node.l.map(([from, to, x, y, h], i) => (
              <span
                key={i}
                className="text-line"
                style={{
                  left: x,
                  top: y,
                  lineHeight: `${h}px`,
                }}
              >
                {node.t.slice(from, to).replace(/\n/g, "")}
              </span>
            ))
          : node.t)}

      {node.v?.length > 0 && (
        <svg
          aria-hidden="true"
          className="vector"
          width={Math.max(style.width, 1)}
          height={Math.max(style.height, 1)}
          style={{ overflow: "visible" }}
        >
          {node.v.map(([d, fill, rule], i) => (
            <path
              key={i}
              d={d}
              fill={fill}
              fillRule={rule === "evenodd" ? "evenodd" : "nonzero"}
            />
          ))}
        </svg>
      )}

      {node.c?.map((child, i) => (
        <Layer key={i} node={child} onNavigate={onNavigate} />
      ))}
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState(getRoute);

  const [width, setWidth] = useState(() => window.innerWidth);

  useEffect(() => {
    function resize() {
      setWidth(window.innerWidth);
    }

    function handleRoute() {
      setRoute(getRoute());
    }

    window.addEventListener("resize", resize);
    window.addEventListener("hashchange", handleRoute);
    window.addEventListener("popstate", handleRoute);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("hashchange", handleRoute);
      window.removeEventListener("popstate", handleRoute);
    };
  }, []);

  const selected = screens[route] || screens[home];

  const current = byName[mobileName(selected, width < 700)] || route;

  const screen = screens[current] || selected;

  const scale = Math.min(1.15, width / screen.w, screen.w > 500 ? 1 : 1.15);

  function navigate(to, keep = false) {
    if (!screens[to]) return;

    if (to !== route) {
      window.history.pushState(null, "", `#${to}`);
      setRoute(to);
    }

    if (!keep) {
      window.scrollTo(0, 0);
    }
  }

  useEffect(() => {
    document.title =
      screen.name.replace(/ · (Desktop|Mobile)$/, "") + " | DryRun3D";

    if (!screen.timer) return;

    const [destination, seconds] = screen.timer;

    const timer = setTimeout(() => {
      if (screens[destination]) {
        window.history.pushState(null, "", `#${destination}`);
        setRoute(destination);
      }
    }, seconds * 1000);

    return () => clearTimeout(timer);
  }, [screen]);

  useLayoutEffect(() => {
    document.body.style.background =
      styles[screen.s].backgroundColor || "#f7f5ef";
  }, [screen]);

  if (/^Array(?: · | \/ )/.test(screen.name)) {
    return <ArrayLesson />;
  }

  return (
    <main
      aria-label={screen.name}
      className="screen"
      style={{
        width: screen.w * scale,
        height: screen.h * scale,
      }}
    >
      <div
        className="scene"
        style={{
          width: screen.w,
          height: screen.h,
          transform: `scale(${scale})`,
        }}
      >
        <Layer key={current} root node={screen} onNavigate={navigate} />
      </div>
    </main>
  );
}
