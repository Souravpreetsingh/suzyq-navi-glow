"use client";

import type { ReactNode } from "react";
import MohairCapsule from "@/components/blocks/MohairCapsule";
import { useIsDark } from "@/components/ui/ThemeToggle";

const variants = {
  primary: { fur: "#e040a0", ink: "#ffffff" },
  secondary: { fur: "#7c52aa", ink: "#ffffff" },
  tertiary: { fur: "#0096cc", ink: "#ffffff" },
  soft: { fur: "#ffd6ee", ink: "#a02070" },
  white: { fur: "#f2e8f2", ink: "#2e1a28" },
  outline: { fur: "#dcc8e0", ink: "#2e1a28" },
} as const;

// The capsule is drawn at a fixed 2.5:1 proportion; these are the on-page
// sizes. The canvas frame around it is larger (the fur needs room) but is
// pointer-transparent and laid out over the button's own footprint.
const sizes = {
  sm: { w: 160, h: 64 },
  md: { w: 200, h: 80 },
  lg: { w: 240, h: 96 },
} as const;

type ButtonProps = {
  children: ReactNode;
  href?: string;
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  icon?: string;
  iconPosition?: "left" | "right";
  className?: string;
};

/** Plain text out of children, for the fur-dyed label. */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && typeof node === "object" && "props" in node) {
    return textOf((node as { props?: { children?: ReactNode } }).props?.children);
  }
  return "";
}

export default function Button({
  children,
  href,
  variant = "primary",
  size = "md",
  className = "",
}: ButtonProps) {
  const colours = variants[variant];
  const box = sizes[size];
  const frame = { w: box.w * 2.4, h: box.w * 1.6 };
  // The fur canvas is painted once and sleeps; remount it when the theme flips
  // so it is redrawn against the new backdrop instead of keeping the old look.
  const dark = useIsDark();
  // Pink label on every capsule; a deeper pink where the fur is pale.
  const labelColor =
    variant === "primary" || variant === "secondary" || variant === "tertiary"
      ? "#f080c0"
      : "#a02070";

  return (
    <span
      className={`relative inline-block align-middle ${className}`}
      style={{ width: box.w, height: box.h }}
    >
      <span
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{ width: frame.w, height: frame.h }}
      >
        <MohairCapsule
          key={dark ? "dark" : "light"}
          link={href ?? ""}
          label=""
          furColor={colours.fur}
          textColor={colours.ink}
          font={{ fontFamily: "DM Sans", fontWeight: 800, fontSize: "64px" }}
          background="transparent"
          buttonWidth={500}
          buttonHeight={200}
          radius={100}
          sway={5}
          style={{ pointerEvents: "none" }}
        />
      </span>
      <span
        className={`pointer-events-none absolute inset-0 flex items-center justify-center px-5 text-center font-display font-extrabold leading-tight ${
          size === "sm" ? "text-sm" : "text-base"
        }`}
        style={{
          color: labelColor,
          textShadow: "0 1px 3px rgba(0,0,0,0.45), 0 0 1px rgba(0,0,0,0.35)",
        }}
      >
        {children}
      </span>
    </span>
  );
}
