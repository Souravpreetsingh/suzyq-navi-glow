"use client";

import { useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { PageIntro, Pill } from "@/components/admin/AdminKit";
import Icon from "@/components/ui/Icon";

type LogType = "Content Update" | "Publish" | "Media Upload" | "Settings Change";

type LogEntry = {
  id: string;
  user: string;
  role: string;
  action: string;
  target: string;
  type: LogType;
  at: string;
};

const LOGS: LogEntry[] = [
  { id: "l1", user: "Suzy Q.", role: "Owner & Admin", action: "Homepage content updated", target: "Hero Banner & Welcome Copy", type: "Content Update", at: "Today, 2:45 PM" },
  { id: "l2", user: "Elena M.", role: "Content Editor", action: "Service published", target: "Navi Glow Hydra-Facial", type: "Publish", at: "Today, 11:20 AM" },
  { id: "l3", user: "Marcus T.", role: "Media Manager", action: "Gallery image uploaded", target: "Spring Spa Suite Showcase (4 photos)", type: "Media Upload", at: "Yesterday, 4:15 PM" },
  { id: "l4", user: "Elena M.", role: "Content Editor", action: "Testimonial edited", target: "Client Review – Priya S.", type: "Content Update", at: "Yesterday, 2:30 PM" },
  { id: "l5", user: "Maya Lin", role: "Administrator", action: "Opening hours changed", target: "Friday · 10:00 AM – 8:00 PM", type: "Settings Change", at: "Oct 22, 5:05 PM" },
  { id: "l6", user: "Suzy Q.", role: "Owner & Admin", action: "SEO settings updated", target: "Homepage meta description", type: "Settings Change", at: "Oct 22, 9:12 AM" },
  { id: "l7", user: "Marcus T.", role: "Media Manager", action: "Hero image replaced", target: "Homepage hero", type: "Media Upload", at: "Oct 21, 3:48 PM" },
  { id: "l8", user: "Maya Lin", role: "Administrator", action: "User invited", target: "Priya S. (Content Editor)", type: "Settings Change", at: "Oct 20, 1:20 PM" },
  { id: "l9", user: "Elena M.", role: "Content Editor", action: "FAQ updated", target: "Parking & transit", type: "Content Update", at: "Oct 19, 11:02 AM" },
  { id: "l10", user: "Suzy Q.", role: "Owner & Admin", action: "Website published", target: "Version 1.4", type: "Publish", at: "Oct 18, 6:30 PM" },
];

const TYPES: LogType[] = ["Content Update", "Publish", "Media Upload", "Settings Change"];

const typeTone = (type: LogType) =>
  type === "Content Update"
    ? "primary"
    : type === "Publish"
      ? "secondary"
      : type === "Media Upload"
        ? "tertiary"
        : "neutral";

export default function AdminLogsPage() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState<"All" | LogType>("All");

  const filtered = LOGS.filter((entry) => {
    const matchesSearch =
      !search ||
      `${entry.user} ${entry.action} ${entry.target}`
        .toLowerCase()
        .includes(search.toLowerCase());
    return matchesSearch && (type === "All" || entry.type === type);
  });

  const reset = () => {
    setSearch("");
    setType("All");
  };

  return (
    <AdminShell title="Activity Logs">
      <PageIntro
        icon="history"
        title="Activity Logs"
        description="Track every content update, media upload and configuration change across Suzy Q's Navi Glow."
      >
        <Pill tone="secondary">
          <Icon name="verified_user" className="text-[12px]" />
          Audit trail
        </Pill>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-full bg-surface-container-low px-5 py-2.5 text-sm font-bold text-on-surface-variant transition-colors hover:text-primary"
        >
          <Icon name="refresh" className="text-base" />
          Reset Filters
        </button>
      </PageIntro>

      <div className="rounded-lg bg-surface-container-lowest p-6 shadow-md shadow-primary/10">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-sm">
            <Icon
              name="search"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant"
            />
            <input
              className="w-full rounded-full border border-outline-variant/70 bg-surface-container-low py-2.5 pl-11 pr-4 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
              placeholder="Search user, action or content…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <span className="font-medium text-on-surface-variant">
              Activity Type:
            </span>
            <select
              className="rounded-full border border-outline-variant/70 bg-surface-container-low px-4 py-2 text-sm focus:border-primary focus:outline-none"
              value={type}
              onChange={(e) => setType(e.target.value as "All" | LogType)}
            >
              <option>All</option>
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-outline-variant/50 text-xs uppercase tracking-wider text-on-surface-variant">
                <th className="px-3 py-3 font-bold">User</th>
                <th className="px-3 py-3 font-bold">Action</th>
                <th className="px-3 py-3 font-bold">Affected Content</th>
                <th className="px-3 py-3 font-bold">Activity Type</th>
                <th className="px-3 py-3 font-bold">Date &amp; Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/40">
              {filtered.map((entry) => (
                <tr key={entry.id} className="hover:bg-surface-container-low/60">
                  <td className="px-3 py-3">
                    <span className="block font-bold text-on-surface">
                      {entry.user}
                    </span>
                    <span className="block text-xs text-on-surface-variant">
                      {entry.role}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-on-surface-variant">
                    {entry.action}
                  </td>
                  <td className="px-3 py-3 font-medium text-on-surface">
                    {entry.target}
                  </td>
                  <td className="px-3 py-3">
                    <Pill tone={typeTone(entry.type)}>{entry.type}</Pill>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-on-surface-variant">
                    {entry.at}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-on-surface-variant">
              No activity matches those filters.
            </p>
          ) : null}
        </div>

        <p className="mt-4 text-xs text-on-surface-variant">
          Showing {filtered.length} of {LOGS.length} entries · retained for 90
          days
        </p>
      </div>
    </AdminShell>
  );
}
