"use client";

import SmokyText from "./SmokyText";
import { useIsDark } from "@/components/ui/ThemeToggle";

/**
 * Hero heading: the studio name line rendered as smoke that condenses into
 * type. The real heading text lives in the <h1> as sr-only copy, so the
 * animation is purely presentational.
 */
export default function SmokyHeading() {
  const dark = useIsDark();
  return (
    <div aria-hidden="true">
      <SmokyText
        text={"BEAUTY,\nIN ITS MOST\nPERSONAL FORM."}
        font={{
          fontFamily: "var(--font-playfair), serif",
          fontWeight: 800,
          fontSize: "clamp(2.25rem, 5.5vw, 4.5rem)",
          lineHeight: 1.05,
          letterSpacing: "-0.01em",
          textAlign: "left",
        }}
        color={dark ? "#ffb3d2" : "#a02070"}
        appearTrigger="default"
        appearTransition={{
          type: "tween",
          ease: "easeOut",
          duration: 1.6,
          delay: 0.1,
        }}
        intensity={12}
        position="bottomLeft"
        animationMode="singleLine"
      />
    </div>
  );
}
