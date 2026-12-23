"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Header from "./Header";
import Footer from "./Footer";

/**
 * Wraps the site content with the shop header and footer, except on /admin
 * routes, which are their own (CMS) surface.
 */
export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin") ?? false;

  return (
    <>
      {isAdmin ? null : <Header />}
      <main id="main">{children}</main>
      {isAdmin ? null : <Footer />}
    </>
  );
}
