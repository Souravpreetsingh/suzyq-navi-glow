"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import ThemeToggle from "@/components/ui/ThemeToggle";

const navItems = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Studio", href: "/studio" },
  { label: "Gallery", href: "/gallery" },
  { label: "Reviews", href: "/reviews" },
  { label: "FAQ", href: "/faq" },
  { label: "Contact", href: "/contact" },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-50 w-full rounded-b-lg bg-surface/95 shadow-md shadow-primary/15 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[90rem] items-center justify-between px-6 py-4">
        <Link
          href="/"
          className="text-2xl font-extrabold tracking-tight text-primary transition-all duration-300 ease-out hover:scale-105 xl:text-3xl"
        >
          Suzy Q&apos;s <span className="sm:hidden">Navi Glow</span>
          <span className="hidden sm:inline">Navi Glow Salon &amp; Spa</span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 lg:flex"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`font-medium transition-all duration-300 ease-out hover:scale-105 hover:text-primary ${
                isActive(item.href)
                  ? "text-primary"
                  : "text-on-surface-variant"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Button href="/visit" size="sm" className="hidden sm:inline-block">
            Book Now
          </Button>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((value) => !value)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary-fixed text-on-primary-fixed transition-all duration-200 hover:scale-105 active:scale-95 lg:hidden"
          >
            <Icon name={open ? "close" : "menu"} />
          </button>
        </div>
      </div>

      {open ? (
        <div
          id="mobile-menu"
          className="rounded-b-lg bg-surface/95 px-6 pb-6 pt-2 backdrop-blur-md lg:hidden"
        >
          <div className="flex flex-col gap-3">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-4 py-2.5 font-medium transition-colors hover:bg-primary-fixed hover:text-on-primary-fixed ${
                  isActive(item.href)
                    ? "bg-primary-fixed text-on-primary-fixed"
                    : "text-on-surface-variant"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Button
              href="/visit"
              size="sm"
              className="mt-2 self-center"
            >
              Book Now
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
