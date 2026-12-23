"use client";

import { useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import {
  AdminCard,
  PageIntro,
  Pill,
  SaveButton,
  useAdminStore,
} from "@/components/admin/AdminKit";
import Icon from "@/components/ui/Icon";

type SiteStatus = "Draft" | "Published" | "Archived";
type Change = {
  id: string;
  icon: string;
  title: string;
  kind: "Modified" | "Added";
  detail: string;
};

const INITIAL: {
  siteStatus: SiteStatus;
  lastPublished: string;
  changes: Change[];
} = {
  siteStatus: "Draft",
  lastPublished: "Oct 24, 2024 · 2:45 PM",
  changes: [
    { id: "ch1", icon: "home", title: "Homepage Hero Banner", kind: "Modified", detail: "Updated headline copy & Autumn Glow promo CTA." },
    { id: "ch2", icon: "spa", title: "3 New Spa Services", kind: "Added", detail: 'Added "Rose Quartz Facial", "Glow Peel" and "Lash Lift".' },
    { id: "ch3", icon: "photo_library", title: "Gallery & Media", kind: "Added", detail: "Uploaded 4 high-res treatment room photos." },
    { id: "ch4", icon: "schedule", title: "Opening Hours", kind: "Modified", detail: "Extended Friday evening hours until 8:00 PM." },
  ],
};

const STATUSES: SiteStatus[] = ["Draft", "Published", "Archived"];

export default function AdminPublishPage() {
  const { value, update, save, saved, setAll } = useAdminStore(
    "sq-admin-publish",
    INITIAL,
  );
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [justPublished, setJustPublished] = useState(false);

  const pending = value.changes.length;

  const publish = () => {
    if (pending === 0) return;
    setAll(
      {
        ...value,
        siteStatus: "Published",
        changes: [],
        lastPublished: new Date().toLocaleString("en-CA", {
          month: "short",
          day: "2-digit",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        }),
      },
      true,
    );
    setJustPublished(true);
  };

  return (
    <AdminShell title="Preview & Publish">
      <PageIntro
        icon="rocket_launch"
        title="Preview & Publish Workflow"
        description="Review pending updates, inspect desktop & mobile layouts, and push changes to your live salon website."
      >
        <SaveButton onClick={save} saved={saved} />
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-surface-container-low px-5 py-2.5 text-sm font-bold text-on-surface-variant transition-colors hover:text-primary"
        >
          <Icon name="visibility" className="text-base" />
          Preview
        </Link>
        <button
          type="button"
          onClick={publish}
          disabled={pending === 0}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-on-primary shadow-md shadow-primary/25 transition-all hover:scale-[1.02] disabled:opacity-60"
        >
          <Icon name="publish" className="text-base" />
          Publish to Live Website
        </button>
      </PageIntro>

      {justPublished ? (
        <div className="mb-6 flex items-center gap-2 rounded-lg bg-primary-fixed px-4 py-3 text-sm font-bold text-on-primary-fixed">
          <Icon name="check_circle" filled className="text-base" />
          Published. Your live website now shows the latest version.
        </div>
      ) : pending > 0 ? (
        <div className="mb-6 flex items-start gap-2 rounded-lg bg-tertiary-fixed px-4 py-3 text-sm text-on-tertiary-fixed">
          <Icon name="warning" className="mt-0.5 text-base" />
          <span>
            <strong>You have {pending} unsaved &amp; unpublished changes.</strong>{" "}
            Your public website is currently showing the previous version.
            Publish when you&apos;re ready to go live!
          </span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          <AdminCard icon="save" title="Website Status">
            <div className="grid grid-cols-3 gap-2 rounded-full bg-surface-container-low p-1">
              {STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => update("siteStatus", status)}
                  aria-pressed={value.siteStatus === status}
                  className={`rounded-full px-3 py-2 text-sm font-bold transition-all ${
                    value.siteStatus === status
                      ? "bg-surface-container-lowest text-primary shadow-sm"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="rounded-lg bg-surface-container-low p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Last Published
                </p>
                <p className="mt-1 font-bold text-on-surface">
                  {value.lastPublished}
                </p>
              </div>
              <div className="rounded-lg bg-surface-container-low p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Pending Changes
                </p>
                <p className="mt-1 font-bold text-on-surface">
                  {pending} {pending === 1 ? "Update" : "Updates"}
                </p>
              </div>
            </div>
          </AdminCard>

          <AdminCard
            icon="fact_check"
            title="Review & Publish"
            subtitle="Everything changed since the last publish."
            aside={<Pill tone={pending ? "tertiary" : "secondary"}>{pending ? `${pending} pending` : "Up to date"}</Pill>}
          >
            {pending === 0 ? (
              <p className="rounded-lg bg-surface-container-low px-4 py-8 text-center text-sm text-on-surface-variant">
                Nothing to review — the live site matches your latest changes.
              </p>
            ) : (
              <ul className="space-y-3">
                {value.changes.map((change) => (
                  <li
                    key={change.id}
                    className="flex items-start gap-3 rounded-lg border border-outline-variant/50 p-4"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary">
                      <Icon name={change.icon} filled className="text-lg" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-on-surface">{change.title}</p>
                        <Pill tone={change.kind === "Added" ? "secondary" : "tertiary"}>
                          {change.kind}
                        </Pill>
                      </div>
                      <p className="text-sm text-on-surface-variant">
                        {change.detail}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Discard ${change.title}`}
                      onClick={() =>
                        update(
                          "changes",
                          value.changes.filter((c) => c.id !== change.id),
                        )
                      }
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-error-container hover:text-on-error-container"
                    >
                      <Icon name="close" className="text-base" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </AdminCard>
        </div>

        <aside className="space-y-6 xl:col-span-5">
          <AdminCard
            icon="devices"
            title="Live Website Preview"
            aside={
              <div className="flex gap-1 rounded-full bg-surface-container-low p-1">
                {(["desktop", "mobile"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={device === mode}
                    onClick={() => setDevice(mode)}
                    className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition-all ${
                      device === mode
                        ? "bg-surface-container-lowest text-primary shadow-sm"
                        : "text-on-surface-variant"
                    }`}
                  >
                    <Icon name={mode === "desktop" ? "desktop_windows" : "smartphone"} className="text-base" />
                    {mode === "desktop" ? "Desktop" : "Mobile"}
                  </button>
                ))}
              </div>
            }
          >
            <div className="flex justify-center rounded-lg bg-surface-container-low p-4">
              <div
                className={`overflow-hidden rounded-lg border border-outline-variant/60 bg-background shadow-sm transition-all duration-300 ${
                  device === "desktop" ? "w-full" : "w-[220px]"
                }`}
              >
                <div className="flex items-center justify-between bg-surface/95 px-3 py-2 shadow-sm shadow-primary/10">
                  <span className="text-[10px] font-bold text-primary">
                    Suzy Q&apos;s
                  </span>
                  <span className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <span key={i} className="h-1 w-3 rounded-full bg-outline-variant" />
                    ))}
                  </span>
                </div>
                <div className="space-y-2 px-3 py-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
                    Brampton, Ontario
                  </p>
                  <p className="font-display text-lg font-bold leading-tight text-on-surface">
                    Beauty, in its most personal form.
                  </p>
                  <div className="flex gap-2">
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[8px] font-bold text-on-primary">
                      Explore
                    </span>
                    <span className="rounded-full bg-secondary-fixed px-2 py-0.5 text-[8px] font-bold text-on-secondary-fixed">
                      Book
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-1">
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <span key={i} className="h-6 rounded bg-primary-fixed/60" />
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <p className="text-xs text-on-surface-variant">
              Last published {value.lastPublished} · status {value.siteStatus}
            </p>
          </AdminCard>
        </aside>
      </div>
    </AdminShell>
  );
}
