import type { Metadata } from "next";
import AdminAuth from "@/components/blocks/AdminAuth";

export const metadata: Metadata = {
  title: "Admin Login",
  description: "Sign in to the Suzy Q's Navi Glow CMS admin studio.",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-x-hidden bg-background p-4 text-on-surface antialiased selection:bg-primary-fixed selection:text-on-primary-fixed sm:p-6">
      {/* Subtle Candy ambient background accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -left-24 -top-32 h-96 w-96 rounded-full bg-primary-fixed/50 blur-3xl" />
        <div className="absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-secondary-container/60 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-tertiary-fixed/40 blur-3xl" />
      </div>
      <AdminAuth />
    </div>
  );
}
