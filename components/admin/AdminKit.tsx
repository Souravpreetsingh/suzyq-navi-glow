"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Icon from "@/components/ui/Icon";

export const inputCls =
  "w-full rounded-full border border-outline-variant/70 bg-surface-container-low px-4 py-2.5 text-sm text-on-surface placeholder:text-outline transition-all duration-200 focus:border-primary focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/25";

export const textareaCls =
  "w-full rounded-lg border border-outline-variant/70 bg-surface-container-low px-4 py-3 text-sm text-on-surface placeholder:text-outline transition-all duration-200 focus:border-primary focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/25";

export const selectCls =
  "w-full rounded-full border border-outline-variant/70 bg-surface-container-low px-4 py-2.5 text-sm text-on-surface transition-all duration-200 focus:border-primary focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/25";

export function AdminCard({
  icon,
  title,
  subtitle,
  aside,
  children,
  className = "",
}: {
  icon?: string;
  title: string;
  subtitle?: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-lg bg-surface-container-lowest p-6 shadow-md shadow-primary/10 ${className}`}
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {icon ? (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary">
              <Icon name={icon} filled className="text-lg" />
            </span>
          ) : null}
          <div>
            <h2 className="text-lg font-bold text-on-surface">{title}</h2>
            {subtitle ? (
              <p className="text-sm text-on-surface-variant">{subtitle}</p>
            ) : null}
          </div>
        </div>
        {aside}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

export function Field({
  label,
  hint,
  htmlFor,
  children,
  counter,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
  counter?: ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3 pl-1">
        <label
          htmlFor={htmlFor}
          className="text-sm font-medium text-on-surface"
        >
          {label}
        </label>
        {counter}
      </div>
      {children}
      {hint ? (
        <p className="mt-1 pl-1 text-xs text-on-surface-variant">{hint}</p>
      ) : null}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg bg-surface-container-low p-4">
      <div>
        <p className="text-sm font-bold text-on-surface">{label}</p>
        {hint ? (
          <p className="text-xs text-on-surface-variant">{hint}</p>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
          checked ? "bg-primary" : "bg-outline-variant"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all duration-200 ${
            checked ? "left-[22px]" : "left-0.5"
          }`}
        />
      </button>
    </div>
  );
}

export function PageIntro({
  icon,
  title,
  description,
  children,
}: {
  icon: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary">
          <Icon name={icon} filled />
        </span>
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-on-surface">
            {title}
          </h2>
          <p className="max-w-2xl text-sm text-on-surface-variant">
            {description}
          </p>
        </div>
      </div>
      {children ? (
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function SaveButton({
  onClick,
  saved,
  disabled,
}: {
  onClick: () => void;
  saved?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-on-primary shadow-md shadow-primary/25 transition-all duration-200 hover:scale-[1.02] disabled:opacity-60"
    >
      <Icon name={saved ? "check_circle" : "save"} className="text-base" />
      {saved ? "Saved" : "Save Changes"}
    </button>
  );
}

export function ResetButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full bg-surface-container-low px-5 py-2.5 text-sm font-bold text-on-surface-variant transition-colors hover:text-primary"
    >
      <Icon name="restart_alt" className="text-base" />
      Reset
    </button>
  );
}

export function Pill({
  tone = "primary",
  children,
}: {
  tone?: "primary" | "secondary" | "tertiary" | "neutral" | "error";
  children: ReactNode;
}) {
  const tones = {
    primary: "bg-primary-fixed text-on-primary-fixed",
    secondary: "bg-secondary-fixed text-on-secondary-fixed",
    tertiary: "bg-tertiary-fixed text-on-tertiary-fixed",
    neutral: "bg-surface-container text-on-surface-variant",
    error: "bg-error-container text-on-error-container",
  } as const;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

/** Local-storage backed form state with save / reset, standing in for the CMS API. */
export function useAdminStore<T extends object>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue((cur) => ({ ...cur, ...(JSON.parse(raw) as T) }));
    } catch {
      // keep the defaults
    }
  }, [key]);

  const update = useCallback(<K extends keyof T>(field: K, next: T[K]) => {
    setValue((cur) => ({ ...cur, [field]: next }));
    setSaved(false);
  }, []);

  const save = useCallback(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // private mode
    }
    setSaved(true);
  }, [key, value]);

  /** Replace the whole state, optionally persisting it at once (e.g. Publish). */
  const setAll = useCallback(
    (next: T, persist = false) => {
      setValue(next);
      setSaved(false);
      if (persist) {
        try {
          localStorage.setItem(key, JSON.stringify(next));
        } catch {
          // private mode
        }
        setSaved(true);
      }
    },
    [key],
  );

  const reset = useCallback(() => {
    setValue(initial);
    try {
      localStorage.removeItem(key);
    } catch {
      // private mode
    }
    setSaved(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { value, update, save, reset, saved, setAll };
}
