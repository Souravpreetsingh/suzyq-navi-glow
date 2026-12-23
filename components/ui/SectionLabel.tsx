import type { ReactNode } from "react";

const tones = {
  primary: "bg-primary-fixed text-on-primary-fixed",
  secondary: "bg-secondary-fixed text-on-secondary-fixed",
  tertiary: "bg-tertiary-fixed text-on-tertiary-fixed",
  white: "bg-surface-container-lowest text-primary",
} as const;

export default function SectionLabel({
  children,
  tone = "primary",
  className = "",
}: {
  children: ReactNode;
  tone?: keyof typeof tones;
  className?: string;
}) {
  return (
    <span
      className={`inline-block rounded-full px-4 py-1.5 text-sm font-bold ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
