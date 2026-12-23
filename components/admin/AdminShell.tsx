"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import Icon from "@/components/ui/Icon";
import ThemeToggle from "@/components/ui/ThemeToggle";

export const ADMIN_SECTIONS = [
  { label: "Dashboard", icon: "dashboard", href: "/admin" },
  { label: "Appointments", icon: "calendar_month", href: "/admin/appointments" },
  { label: "Homepage", icon: "home", href: "/admin/homepage" },
  { label: "Services", icon: "spa", href: "/admin/services" },
  { label: "Gallery & Media", icon: "photo_library", href: "/admin/gallery" },
  { label: "Testimonials", icon: "format_quote", href: "/admin/testimonials" },
  { label: "FAQs", icon: "help", href: "/admin/faqs" },
  { label: "Studio / About", icon: "info", href: "/admin/about" },
  { label: "Contact Information", icon: "contact_phone", href: "/admin/contact" },
  { label: "Opening Hours", icon: "schedule", href: "/admin/hours" },
  { label: "SEO Settings", icon: "search", href: "/admin/seo" },
  { label: "Users & Permissions", icon: "group", href: "/admin/users" },
  { label: "Activity Logs", icon: "history", href: "/admin/logs" },
  { label: "Website Settings", icon: "settings", href: "/admin/settings" },
  { label: "Preview & Publish", icon: "publish", href: "/admin/publish" },
] as const;

type Session = { name: string; email: string };

const SESSION_KEY = "sq-admin-session";

function NavList({
  pathname,
  onNavigate,
  pendingCount = 0,
}: {
  pathname: string;
  onNavigate?: () => void;
  pendingCount?: number;
}) {
  return (
    <nav aria-label="Admin sections" className="flex flex-1 flex-col gap-1 overflow-y-auto">
      {ADMIN_SECTIONS.map((item) => {
        const active =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
              active
                ? "bg-primary text-on-primary shadow-md shadow-primary/25"
                : "text-on-surface-variant hover:bg-primary-fixed/60 hover:text-primary"
            }`}
          >
            <Icon name={item.icon} className="text-[20px]" />
            <span className="truncate">{item.label}</span>
            {item.href === "/admin/appointments" && pendingCount > 0 ? (
              <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-on-primary">
                {pendingCount}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <div className="mb-8 flex items-center gap-3 px-2">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-fixed/70 text-primary">
        <Icon name="spa" filled className="text-2xl" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-base font-bold leading-tight text-primary">
          Suzy Q&apos;s Navi Glow
        </span>
        <span className="block text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
          CMS Admin Studio
        </span>
      </span>
    </div>
  );
}

export default function AdminShell({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<Session | null>(null);
  const [checked, setChecked] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const read = () => {
      try {
        const list = JSON.parse(
          localStorage.getItem("sq-appointments") || "[]",
        );
        setPendingCount(
          Array.isArray(list)
            ? list.filter(
                (entry: { status?: string }) => entry.status === "pending",
              ).length
            : 0,
        );
      } catch {
        setPendingCount(0);
      }
    };
    read();
    window.addEventListener("sq-appointments-changed", read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener("sq-appointments-changed", read);
      window.removeEventListener("storage", read);
    };
  }, []);

  useEffect(() => {
    let stored: Session | null = null;
    try {
      const raw =
        sessionStorage.getItem(SESSION_KEY) ??
        localStorage.getItem(SESSION_KEY);
      stored = raw ? (JSON.parse(raw) as Session) : null;
    } catch {
      stored = null;
    }
    if (!stored) {
      router.replace("/admin/login");
      return;
    }
    setSession(stored);
    setChecked(true);
  }, [router]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const signOut = () => {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    router.replace("/admin/login");
  };

  if (!checked || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <span className="flex items-center gap-2 text-sm font-medium text-on-surface-variant">
          <Icon name="progress_activity" className="animate-spin text-primary" />
          Checking studio access…
        </span>
      </div>
    );
  }

  const initials = session.name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const sidebar = (
    <>
      <Brand />
      <NavList pathname={pathname} onNavigate={() => setMenuOpen(false)} pendingCount={pendingCount} />
      <div className="mt-6 rounded-lg bg-surface-container-low p-4">
        <div className="mb-3 flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary">
            {initials || "SQ"}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold text-on-surface">
              {session.name}
            </span>
            <span className="block truncate text-[11px] text-on-surface-variant">
              {session.email}
            </span>
          </span>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-surface-container-lowest px-4 py-2 text-sm font-bold text-on-surface-variant transition-colors hover:text-primary"
        >
          <Icon name="logout" className="text-lg" />
          Logout
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background text-on-surface">
      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-r border-outline-variant/40 bg-surface-container-lowest p-6 lg:flex">
          {sidebar}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-outline-variant/40 bg-surface/95 px-4 py-4 backdrop-blur-md sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open admin menu"
                onClick={() => setMenuOpen(true)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-fixed text-on-primary-fixed lg:hidden"
              >
                <Icon name="menu" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                  Admin Dashboard / {title}
                </p>
                <h1 className="truncate text-lg font-bold tracking-tight text-on-surface">
                  {title}
                </h1>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <ThemeToggle className="h-9 w-9" />
              <span className="hidden items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1 text-xs font-bold text-on-primary-fixed sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                Live
              </span>
              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden items-center gap-1.5 rounded-full bg-surface-container-low px-4 py-2 text-sm font-bold text-on-surface-variant transition-colors hover:text-primary sm:inline-flex"
              >
                View Website
                <Icon name="open_in_new" className="text-base" />
              </Link>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary">
                {initials || "SQ"}
              </span>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>

      {menuOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin menu"
        >
          <button
            type="button"
            aria-label="Close admin menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-on-surface/40 backdrop-blur-sm"
          />
          <div className="relative flex h-full w-72 max-w-[85%] flex-col bg-surface-container-lowest p-6 shadow-2xl">
            {sidebar}
          </div>
        </div>
      ) : null}
    </div>
  );
}
