import type { Config } from "tailwindcss";

/**
 * Every palette entry is a CSS channel triplet (`--c-<name>`), defined for the
 * light theme in app/globals.css and overridden under `.dark`. The
 * `<alpha-value>` placeholder keeps Tailwind's opacity modifiers
 * (bg-surface/95, shadow-primary/15, …) working exactly as before.
 */
const c = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./content/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        "surface-variant": c("surface-variant"),
        "on-surface-variant": c("on-surface-variant"),
        error: c("error"),
        "surface-bright": c("surface-bright"),
        "on-secondary-fixed-variant": c("on-secondary-fixed-variant"),
        "secondary-fixed": c("secondary-fixed"),
        "on-error-container": c("on-error-container"),
        "tertiary-fixed": c("tertiary-fixed"),
        "on-secondary-container": c("on-secondary-container"),
        "on-tertiary-fixed": c("on-tertiary-fixed"),
        "on-error": c("on-error"),
        "on-primary-fixed-variant": c("on-primary-fixed-variant"),
        "inverse-on-surface": c("inverse-on-surface"),
        "tertiary-fixed-dim": c("tertiary-fixed-dim"),
        "primary-fixed": c("primary-fixed"),
        outline: c("outline"),
        "surface-container-lowest": c("surface-container-lowest"),
        "primary-container": c("primary-container"),
        "on-background": c("on-background"),
        "secondary-container": c("secondary-container"),
        "inverse-surface": c("inverse-surface"),
        "error-container": c("error-container"),
        secondary: c("secondary"),
        background: c("background"),
        "on-primary": c("on-primary"),
        surface: c("surface"),
        "on-secondary": c("on-secondary"),
        "on-tertiary": c("on-tertiary"),
        "on-tertiary-fixed-variant": c("on-tertiary-fixed-variant"),
        "primary-fixed-dim": c("primary-fixed-dim"),
        "surface-container-low": c("surface-container-low"),
        "outline-variant": c("outline-variant"),
        "inverse-primary": c("inverse-primary"),
        "surface-container-high": c("surface-container-high"),
        "on-tertiary-container": c("on-tertiary-container"),
        "on-primary-fixed": c("on-primary-fixed"),
        "on-surface": c("on-surface"),
        "on-secondary-fixed": c("on-secondary-fixed"),
        "surface-container-highest": c("surface-container-highest"),
        "tertiary-container": c("tertiary-container"),
        "secondary-fixed-dim": c("secondary-fixed-dim"),
        primary: c("primary"),
        "surface-dim": c("surface-dim"),
        "on-primary-container": c("on-primary-container"),
        "surface-container": c("surface-container"),
        tertiary: c("tertiary"),
        "surface-tint": c("surface-tint"),
      },
      borderRadius: {
        DEFAULT: "1rem",
        lg: "2rem",
        xl: "3rem",
        full: "9999px",
      },
      fontFamily: {
        headline: ["var(--font-dm-sans)", "sans-serif"],
        display: ["var(--font-playfair)", "serif"],
        body: ["var(--font-dm-sans)", "sans-serif"],
        label: ["var(--font-dm-sans)", "sans-serif"],
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        marquee: "marquee 28s linear infinite",
        "fade-up": "fade-up 500ms ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
