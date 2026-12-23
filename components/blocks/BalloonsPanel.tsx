"use client";

import FoilBalloons from "./FoilBalloons";
import { useIsDark } from "@/components/ui/ThemeToggle";

/**
 * Foil-balloon cluster for the right-hand side of the hero. The studio
 * background is the site surface colour, so it reads as if the balloons float
 * directly on the page. The component's animation settings are its own.
 */
export default function BalloonsPanel() {
  const dark = useIsDark();
  const studio = dark ? "#140d13" : "#fef7ff";
  return (
    <div className="w-full">
      <div className="h-[320px] w-full sm:h-[400px] lg:h-[480px]">
        <FoilBalloons
          backdrop="solid"
          solidBackground={studio}
          background={studio}
          scale={120}
        />
      </div>
    </div>
  );
}
