"use client";

import { useEffect, useState } from "react";
import Icon from "./Icon";

const THEME_KEY = "sq-theme";

/** Whether the document is in dark mode, kept in sync with the `.dark` class. */
export function useIsDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const update = () => setDark(root.classList.contains("dark"));
    update();
    const observer = new MutationObserver(update);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  return dark;
}

export default function ThemeToggle({ className = "" }: { className?: string }) {
  const dark = useIsDark();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const toggle = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {
      // private mode
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={dark}
      className={`flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant transition-colors duration-200 hover:bg-primary-fixed hover:text-on-primary-fixed ${className}`}
    >
      <Icon
        name={mounted && dark ? "light_mode" : "dark_mode"}
        className="text-[20px]"
      />
    </button>
  );
}
