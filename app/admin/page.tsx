import type { Metadata } from "next";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import Icon from "@/components/ui/Icon";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

const stats = [
  {
    label: "Total Services",
    value: "11",
    note: "Published",
    icon: "spa",
    tone: "bg-primary-fixed text-on-primary-fixed",
    shadow: "shadow-primary/10",
  },
  {
    label: "Gallery Images",
    value: "12",
    note: "Active",
    icon: "photo_library",
    tone: "bg-secondary-fixed text-on-secondary-fixed",
    shadow: "shadow-secondary/10",
  },
  {
    label: "Published Testimonials",
    value: "7",
    note: "5.0 Avg",
    icon: "format_quote",
    tone: "bg-tertiary-fixed text-on-tertiary-fixed",
    shadow: "shadow-tertiary/10",
  },
  {
    label: "FAQs",
    value: "6",
    note: "Up to date",
    icon: "help",
    tone: "bg-primary-fixed text-on-primary-fixed",
    shadow: "shadow-primary/10",
  },
];

const quickActions = [
  { label: "Edit Homepage", icon: "edit", href: "/admin/homepage" },
  { label: "Add Service", icon: "add_circle", href: "/admin/services" },
  { label: "Upload to Gallery", icon: "add_photo_alternate", href: "/admin/gallery" },
];

const attention = [
  {
    icon: "search",
    title: "Missing SEO Meta Description",
    text: 'Service: "Bridal Glow Package" needs a search snippet.',
    action: "Fix",
    href: "/admin/seo",
  },
  {
    icon: "format_quote",
    title: "1 Draft Testimonial",
    text: "Client review from Elena K. is waiting for approval.",
    action: "Review",
    href: "/admin/testimonials",
  },
  {
    icon: "schedule",
    title: "Opening hours need a check",
    text: "Confirm the holiday hours before they go live.",
    action: "Update",
    href: "/admin/hours",
  },
];

export default function AdminDashboardPage() {
  return (
    <AdminShell title="Overview">
      <div className="space-y-6">
        <section className="rounded-lg bg-surface-container-lowest p-6 shadow-lg shadow-primary/10 sm:p-8">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div>
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1 text-xs font-bold text-on-primary-fixed">
                <Icon name="auto_awesome" filled className="text-base" />
                CMS Studio Overview
              </span>
              <h2 className="text-2xl font-extrabold tracking-tight text-on-surface sm:text-3xl">
                Welcome back, Suzy Q&apos;s Studio
              </h2>
              <p className="mt-1 text-sm text-on-surface-variant">
                Manage your salon services, glowing gallery, client
                testimonials, and live website content.
              </p>
            </div>
            <div className="rounded-lg bg-surface-container-low p-4 text-sm">
              <p className="inline-flex items-center gap-2 font-bold text-on-surface">
                <Icon name="public" className="text-primary" />
                Website Status: Published
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                Last updated: Today at 2:15 PM
              </p>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className={`rounded-lg bg-surface-container-lowest p-5 shadow-md ${stat.shadow}`}
            >
              <div className="mb-3 flex items-center justify-between">
                <span className={`flex h-10 w-10 items-center justify-center rounded-full ${stat.tone}`}>
                  <Icon name={stat.icon} filled />
                </span>
                <span className="rounded-full bg-surface-container px-2.5 py-0.5 text-[11px] font-bold text-on-surface-variant">
                  {stat.note}
                </span>
              </div>
              <p className="text-3xl font-extrabold text-on-surface">{stat.value}</p>
              <p className="text-xs font-medium text-on-surface-variant">
                {stat.label}
              </p>
            </div>
          ))}
        </section>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <section className="rounded-lg bg-surface-container-lowest p-6 shadow-lg shadow-secondary/10 xl:col-span-7">
            <h2 className="mb-4 inline-flex items-center gap-2 text-lg font-bold text-on-surface">
              <Icon name="bolt" filled className="text-secondary" />
              Quick Actions
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {quickActions.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="flex items-center gap-2 rounded-full bg-surface-container-low px-4 py-3 text-sm font-bold text-on-surface transition-all duration-200 hover:bg-primary-fixed hover:text-on-primary-fixed"
                >
                  <Icon name={action.icon} className="text-lg text-primary" />
                  {action.label}
                </Link>
              ))}
            </div>

            <div className="mt-6 overflow-hidden rounded-lg border border-outline-variant/50">
              <div className="flex items-center justify-between bg-surface-container-low px-4 py-3">
                <p className="inline-flex items-center gap-2 text-sm font-bold text-on-surface">
                  <Icon name="notifications_active" className="text-primary" />
                  Content Needing Attention
                </p>
                <span className="rounded-full bg-primary-fixed px-2.5 py-0.5 text-[11px] font-bold text-on-primary-fixed">
                  3 Items
                </span>
              </div>
              <ul className="divide-y divide-outline-variant/40">
                {attention.map((item) => (
                  <li
                    key={item.title}
                    className="flex flex-col gap-2 bg-surface-container-lowest px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="flex min-w-0 items-start gap-2.5">
                      <Icon name={item.icon} className="mt-0.5 shrink-0 text-base text-secondary" />
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-on-surface">
                          {item.title}
                        </span>
                        <span className="block text-xs text-on-surface-variant">
                          {item.text}
                        </span>
                      </span>
                    </span>
                    <Link
                      href={item.href}
                      className="shrink-0 self-start rounded-full bg-primary-fixed px-3 py-1 text-xs font-bold text-on-primary-fixed transition-colors hover:bg-primary hover:text-on-primary sm:self-auto"
                    >
                      {item.action}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="rounded-lg bg-surface-container-lowest p-6 shadow-lg shadow-tertiary/10 xl:col-span-5">
            <h2 className="mb-4 inline-flex items-center gap-2 text-lg font-bold text-on-surface">
              <Icon name="visibility" filled className="text-tertiary" />
              Website Preview
            </h2>
            <p className="mb-4 text-sm text-on-surface-variant">
              Live storefront appearance for Suzy Q&apos;s Navi Glow.
            </p>
            <div className="mb-4 flex aspect-[16/10] flex-col items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-primary-fixed/70 via-surface-container-low to-tertiary-fixed/50 text-center">
              <Icon name="spa" filled className="text-4xl text-primary" />
              <p className="text-sm font-bold text-on-surface">
                Suzy Q&apos;s Navi Glow
              </p>
              <p className="text-xs text-on-surface-variant">Salon &amp; Spa · Brampton</p>
            </div>
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-tertiary px-5 py-2.5 text-sm font-bold text-on-tertiary shadow-md shadow-tertiary/20 transition-all duration-200 hover:scale-[1.02]"
            >
              View Website
              <Icon name="open_in_new" className="text-base" />
            </Link>
            <p className="mt-3 text-xs text-on-surface-variant">
              suzyqsnaviglowsalonandspa.ca
            </p>
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
