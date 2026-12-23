"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import Icon from "@/components/ui/Icon";

const ACCOUNTS_KEY = "sq-admin-accounts";
const SESSION_KEY = "sq-admin-session";

/** Seeded on first visit so there is always a working login. */
const DEMO = {
  name: "Studio Admin",
  email: "admin@naviglow.ca",
  password: "NaviGlow2026!",
};

type Account = {
  id: string;
  name: string;
  email: string;
  salt: string;
  hash: string;
  createdAt: string;
};

type Session = { name: string; email: string };
type Status = { type: "error" | "info" | "success"; message: string } | null;

function readAccounts(): Account[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeAccounts(list: Account[]) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
}

function readSession(): Session | null {
  try {
    const raw =
      sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

async function hashPassword(password: string, salt: string) {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const digest = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Non-secure contexts only: a light obfuscation, not security.
  let h = 0x811c9dc5;
  for (const b of data) {
    h ^= b;
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

function makeSalt() {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return Math.random().toString(16).slice(2);
}

function makeId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID)
    return crypto.randomUUID();
  return `acct-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}

const inputClass =
  "w-full rounded-full border border-outline-variant/70 bg-surface-container-low py-3 pl-11 pr-4 text-sm text-on-surface placeholder:text-outline transition-all duration-200 focus:border-primary focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/25";

const trailingInputClass = `${inputClass} pr-12`;

export default function AdminAuth() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);

  // Already signed in: go straight to the panel. Otherwise make sure the demo
  // account exists so there is always a working login.
  useEffect(() => {
    if (readSession()) {
      router.replace("/admin");
      return;
    }
    let cancelled = false;
    const seed = async () => {
      const accounts = readAccounts();
      if (
        !accounts.some(
          (a) => a.email.toLowerCase() === DEMO.email.toLowerCase(),
        )
      ) {
        const salt = makeSalt();
        accounts.push({
          id: "demo-admin",
          name: DEMO.name,
          email: DEMO.email,
          salt,
          hash: await hashPassword(DEMO.password, salt),
          createdAt: new Date().toISOString(),
        });
        writeAccounts(accounts);
      }
      if (!cancelled) setReady(true);
    };
    seed();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const switchMode = (next: "in" | "up") => {
    setMode(next);
    setStatus(null);
    setPassword("");
    setConfirm("");
  };

  const saveSession = (next: Session) => {
    const raw = JSON.stringify(next);
    if (remember) {
      localStorage.setItem(SESSION_KEY, raw);
      sessionStorage.removeItem(SESSION_KEY);
    } else {
      sessionStorage.setItem(SESSION_KEY, raw);
      localStorage.removeItem(SESSION_KEY);
    }
    router.push("/admin");
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !ready) return;
    const clean = email.trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setStatus({
        type: "error",
        message: "Please enter a valid login ID (email address).",
      });
      return;
    }
    if (password.length < 8) {
      setStatus({
        type: "error",
        message: "Password must be at least 8 characters.",
      });
      return;
    }
    if (mode === "up") {
      if (!name.trim()) {
        setStatus({ type: "error", message: "Please enter your full name." });
        return;
      }
      if (password !== confirm) {
        setStatus({ type: "error", message: "The two passwords don't match." });
        return;
      }
    }

    setBusy(true);
    try {
      const accounts = readAccounts();
      if (mode === "up") {
        if (accounts.some((a) => a.email.toLowerCase() === clean)) {
          setStatus({
            type: "error",
            message: "That login ID already exists. Sign in instead.",
          });
          return;
        }
        const salt = makeSalt();
        const account: Account = {
          id: makeId(),
          name: name.trim(),
          email: clean,
          salt,
          hash: await hashPassword(password, salt),
          createdAt: new Date().toISOString(),
        };
        writeAccounts([...accounts, account]);
        saveSession({ name: account.name, email: account.email });
        setStatus({
          type: "success",
          message: "Account created. You're signed in.",
        });
      } else {
        const account = accounts.find(
          (a) => a.email.toLowerCase() === clean,
        );
        if (!account) {
          setStatus({
            type: "error",
            message: "No account found for that login ID. Create one first.",
          });
          return;
        }
        const hash = await hashPassword(password, account.salt);
        if (hash !== account.hash) {
          setStatus({
            type: "error",
            message: "That password doesn't match. Please try again.",
          });
          return;
        }
        saveSession({ name: account.name, email: account.email });
        setStatus({
          type: "success",
          message: `Welcome back, ${account.name}.`,
        });
      }
    } finally {
      setBusy(false);
    }
  };


  return (
    <main className="w-full max-w-[440px]">
      <div className="rounded-lg border border-outline-variant/40 bg-surface-container-lowest p-8 shadow-[0_16px_48px_-12px_rgba(224,64,160,0.14),0_4px_16px_-4px_rgba(124,82,170,0.08)] transition-transform duration-300 ease-out sm:p-10">
        {/* Salon logo & brand */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="relative mb-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-fixed/70 p-1 shadow-sm">
              <Icon name="spa" filled className="text-3xl text-primary" />
            </div>
            <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-on-primary shadow-sm">
              <Icon name="lock" filled className="text-[14px]" />
            </span>
          </div>
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1 text-xs font-bold tracking-wide text-on-primary-fixed">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            CMS Admin Studio
          </span>
          <h2 className="text-xl font-bold tracking-tight text-primary">
            Suzy Q&apos;s Navi Glow
          </h2>
          <p className="mt-0.5 text-xs font-medium text-on-surface-variant">
            Salon &amp; Spa
          </p>
        </div>

        {/* Heading */}
        <div className="mb-6 text-center">
          <h1 className="mb-2 text-2xl font-bold tracking-tight text-on-surface">
            {mode === "in"
              ? "Welcome back to your studio"
              : "Create your studio account"}
          </h1>
          <p className="text-sm leading-relaxed text-on-surface-variant">
            {mode === "in"
              ? "Sign in to manage your public website content, services, and hours."
              : "Set a login ID and password for the CMS admin studio."}
          </p>
        </div>

        {/* Mode switch */}
        <div
          role="tablist"
          aria-label="Admin access"
          className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-surface-container-low p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "in"}
            onClick={() => switchMode("in")}
            className={`rounded-full px-4 py-2 text-sm font-bold transition-all duration-200 ${
              mode === "in"
                ? "bg-surface-container-lowest text-primary shadow-sm"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "up"}
            onClick={() => switchMode("up")}
            className={`rounded-full px-4 py-2 text-sm font-bold transition-all duration-200 ${
              mode === "up"
                ? "bg-surface-container-lowest text-primary shadow-sm"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Feedback */}
        {status ? (
          <div
            role="status"
            aria-live="polite"
            className={`mb-5 flex items-start gap-2.5 rounded px-4 py-3 text-sm font-medium ${
              status.type === "error"
                ? "bg-error-container text-on-error-container"
                : status.type === "success"
                  ? "bg-primary-fixed text-on-primary-fixed"
                  : "bg-tertiary-fixed text-on-tertiary-fixed"
            }`}
          >
            <Icon
              name={
                status.type === "error"
                  ? "error"
                  : status.type === "success"
                    ? "check_circle"
                    : "info"
              }
              className="mt-0.5 shrink-0 text-[20px]"
            />
            <span className="leading-snug">{status.message}</span>
          </div>
        ) : null}

        <form className="space-y-5" onSubmit={onSubmit} noValidate>
          {mode === "up" ? (
            <div>
              <label
                htmlFor="admin-name"
                className="mb-1.5 block pl-1 text-sm font-medium text-on-surface"
              >
                Full name
              </label>
              <div className="relative">
                <Icon
                  name="person"
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant"
                />
                <input
                  id="admin-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          ) : null}

          <div>
            <label
              htmlFor="admin-email"
              className="mb-1.5 block pl-1 text-sm font-medium text-on-surface"
            >
              Login ID (email)
            </label>
            <div className="relative">
              <Icon
                name="mail"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant"
              />
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="admin@naviglow.ca"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block pl-1 text-sm font-medium text-on-surface"
            >
              Password
            </label>
            <div className="relative">
              <Icon
                name="key"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant"
              />
              <input
                id="admin-password"
                name="password"
                type={show ? "text" : "password"}
                autoComplete={
                  mode === "in" ? "current-password" : "new-password"
                }
                placeholder={
                  mode === "in" ? "Enter your password" : "At least 8 characters"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={trailingInputClass}
              />
              <button
                type="button"
                aria-label={show ? "Hide password" : "Show password"}
                onClick={() => setShow((v) => !v)}
                className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-on-surface-variant transition-all duration-200 hover:bg-primary-fixed/60 hover:text-primary"
              >
                <Icon
                  name={show ? "visibility_off" : "visibility"}
                  className="text-[20px]"
                />
              </button>
            </div>
          </div>

          {mode === "up" ? (
            <div>
              <label
                htmlFor="admin-confirm"
                className="mb-1.5 block pl-1 text-sm font-medium text-on-surface"
              >
                Confirm password
              </label>
              <div className="relative">
                <Icon
                  name="lock"
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant"
                />
                <input
                  id="admin-confirm"
                  name="confirm"
                  type={show ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Repeat your password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between px-1 pt-0.5">
              <label className="inline-flex cursor-pointer select-none items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 cursor-pointer rounded border-outline-variant bg-surface-container-low text-primary transition-colors focus:ring-primary/30 focus:ring-offset-0"
                />
                <span className="text-sm font-medium text-on-surface-variant transition-colors hover:text-on-surface">
                  Remember me
                </span>
              </label>
              <button
                type="button"
                onClick={() =>
                  setStatus({
                    type: "info",
                    message:
                      "Please contact your studio administrator to reset your admin credentials.",
                  })
                }
                className="rounded-full px-1.5 py-0.5 text-sm font-medium text-tertiary transition-colors hover:text-on-tertiary-fixed-variant hover:underline underline-offset-4"
              >
                Forgot password?
              </button>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={busy || !ready}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-base font-bold text-on-primary shadow-[0_6px_20px_rgba(224,64,160,0.25)] transition-all duration-200 ease-out hover:scale-[1.03] hover:shadow-[0_10px_26px_rgba(224,64,160,0.35)] active:scale-[0.98] disabled:cursor-wait disabled:opacity-80"
            >
              <span>
                {busy
                  ? "Please wait…"
                  : mode === "in"
                    ? "Sign In"
                    : "Create Account"}
              </span>
              <Icon name="arrow_forward" className="text-[20px]" />
            </button>
          </div>
        </form>

        {mode === "in" ? (
          <div className="mt-5 rounded bg-surface-container-low px-4 py-3 text-xs leading-relaxed text-on-surface-variant">
            <p className="mb-1 font-bold text-on-surface">Demo login</p>
            <p>
              Login ID:{" "}
              <span className="font-mono text-on-surface">{DEMO.email}</span>
            </p>
            <p>
              Password:{" "}
              <span className="font-mono text-on-surface">
                {DEMO.password}
              </span>
            </p>
          </div>
        ) : null}
      </div>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-on-surface-variant/80">
        <Icon name="verified_user" className="text-[15px] text-secondary" />
        <span>Protected studio access for authorized personnel only</span>
      </p>
    </main>
  );
}
