import type { Metadata } from "next";
import type { ReactNode } from "react";

// Every /admin route is private: keep crawlers out of the CMS entirely.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
