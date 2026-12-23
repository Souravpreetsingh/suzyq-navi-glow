"use client";

import WishDandelion from "./WishDandelion";

/**
 * The dandelion seed head, used either as a framed hero card or as the
 * full-bleed painted backdrop of the home hero.
 *
 * The props mirror the published Originkit demo defaults (400 seeds / 64
 * bristles / 10 bracts / 34 drifters, Look 10 · 0 · 0 · 5.3). The component
 * source itself is unmodified.
 */
export default function DandelionHero({
  mode = "card",
}: {
  mode?: "card" | "background";
}) {
  const dandelion = (
    <WishDandelion
      background="#fef7ff"
      seedhead={{ seeds: 400, bristles: 64, bracts: 10, drifters: 34 }}
      look={{ glow: 10, bokeh: 0, paint: 0, depthBlur: 5.3 }}
    />
  );

  if (mode === "background") {
    return (
      <div aria-hidden="true" className="relative h-full w-full">
        {dandelion}
        <span className="pointer-events-none absolute bottom-4 right-6 hidden items-center gap-2 rounded-full bg-surface/80 px-4 py-2 text-xs font-medium text-on-surface-variant shadow-sm shadow-primary/10 backdrop-blur-md md:inline-flex">
          Hold to blow the seeds
        </span>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="aspect-[1200/610] w-full overflow-hidden rounded-xl shadow-xl shadow-primary/15">
        {dandelion}
      </div>
      <p className="mt-3 text-center text-xs font-medium text-on-surface-variant">
        Hold to blow the seeds · hover to scatter them
      </p>
    </div>
  );
}
