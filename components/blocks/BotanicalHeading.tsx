"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

// Three.js is only needed once this is on screen, so it stays out of the
// initial hero bundle.
const FlowerType = dynamic(() => import("./FlowerType"), { ssr: false });

const LINES = ["BEAUTY,", "IN ITS MOST", "PERSONAL FORM."];
const LINE_HEIGHT = 1.05;

type Metrics = { fontSize: number; fontFamily: string };

export default function BotanicalHeading() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [metrics, setMetrics] = useState<Metrics | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;

    const measure = () => {
      if (cancelled) return;
      const width = host.clientWidth;
      if (!width) return;
      const fontFamily = getComputedStyle(host).fontFamily || "sans-serif";

      // Measure the real glyphs at a reference size instead of estimating a
      // character width, so the longest line fills the column edge to edge.
      let fontSize = 64;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.font = `800 100px ${fontFamily}`;
        const widest = LINES.reduce(
          (max, line) => Math.max(max, ctx.measureText(line).width),
          0,
        );
        if (widest > 0) fontSize = (width * 0.99 * 100) / widest;
      }
      fontSize =
        Math.round(Math.max(24, Math.min(160, fontSize)) * 10) / 10;

      setMetrics((current) =>
        current &&
        current.fontSize === fontSize &&
        current.fontFamily === fontFamily
          ? current
          : { fontSize, fontFamily },
      );
    };

    // Canvas metrics depend on the webfont actually being loaded.
    const start = () => {
      if (cancelled) return;
      measure();
      requestAnimationFrame(measure);
    };
    if (document.fonts?.ready)
      document.fonts.ready.then(start).catch(start);
    else start();

    const ro = new ResizeObserver(measure);
    ro.observe(host);
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, []);

  const stringHeight = metrics
    ? metrics.fontSize * LINE_HEIGHT * LINES.length
    : 0;

  return (
    <div ref={hostRef} className="relative w-full font-body">
      {metrics ? (
        // 1.15 leaves the margin the scene needs around the string box.
        <div style={{ height: stringHeight * 1.15 }}>
          <FlowerType
            text={LINES.join("\n")}
            font={{
              fontFamily: metrics.fontFamily,
              fontSize: metrics.fontSize,
              fontWeight: 800,
              lineHeight: LINE_HEIGHT,
            }}
            bloom="#a02070"
            leaf="#4a3068"
            hueSpread={20}
            opacity={20}
            bloomSize={10}
            leafSize={10}
            leafMix={4}
            spread={4}
            transition={{ type: "tween", duration: 0.9, ease: "circOut" }}
            hoverOn
            hover={{ radius: 9, boost: 12 }}
          />
        </div>
      ) : (
        <span aria-hidden="true" className="block">
          BEAUTY, IN ITS MOST PERSONAL FORM.
        </span>
      )}
    </div>
  );
}
