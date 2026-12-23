"use client";

import AdminShell from "@/components/admin/AdminShell";
import {
  AdminCard,
  Field,
  PageIntro,
  Pill,
  ResetButton,
  SaveButton,
  Toggle,
  inputCls,
  selectCls,
  textareaCls,
  useAdminStore,
} from "@/components/admin/AdminKit";
import Icon from "@/components/ui/Icon";

const INITIAL = {
  title: "Suzy Q's Navi Glow Salon & Spa",
  maintenance: false,
  maintenanceMessage:
    "We're giving our digital studio a fresh glow-up! Check back in a few minutes.",
  footerEmail: "",
  footerPhone: "(437) 991-7595",
  footerAddress: "48 Avondale Blvd, Brampton, ON L6T 1H3",
  copyright:
    "© 2026 Suzy Q's Navi Glow Salon & Spa. All rights reserved.",
  sessionTimeout: "30",
  strongPasswords: true,
};

export default function AdminSettingsPage() {
  const { value, update, save, reset, saved } = useAdminStore(
    "sq-admin-settings",
    INITIAL,
  );

  return (
    <AdminShell title="Website Settings">
      <PageIntro
        icon="tune"
        title="Website Settings"
        description="Manage your salon's brand identity, contact defaults, security and site availability."
      >
        <ResetButton onClick={reset} />
        <SaveButton onClick={save} saved={saved} />
      </PageIntro>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <AdminCard
            icon="palette"
            title="Website Identity"
            subtitle="Core branding and metadata shown across the web."
          >
            <Field label="Website Title" htmlFor="set-title">
              <input
                id="set-title"
                className={inputCls}
                value={value.title}
                onChange={(e) => update("title", e.target.value)}
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-outline-variant/50 p-4">
                <p className="mb-1 text-sm font-bold text-on-surface">
                  Logo Management
                </p>
                <p className="mb-3 text-xs text-on-surface-variant">
                  PNG, SVG (Max 2MB)
                </p>
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-primary-fixed text-lg font-extrabold text-primary">
                  SQ
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="rounded-full bg-primary-fixed px-3 py-1.5 text-xs font-bold text-on-primary-fixed"
                  >
                    Upload New Logo
                  </button>
                  <button
                    type="button"
                    className="rounded-full bg-surface-container-low px-3 py-1.5 text-xs font-bold text-on-surface-variant"
                  >
                    Remove current
                  </button>
                </div>
              </div>
              <div className="rounded-lg border border-outline-variant/50 p-4">
                <p className="mb-1 text-sm font-bold text-on-surface">Favicon</p>
                <p className="mb-3 text-xs text-on-surface-variant">
                  32 × 32px ICO / PNG
                </p>
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-xs font-extrabold text-on-primary">
                  SQ
                </div>
                <button
                  type="button"
                  className="rounded-full bg-primary-fixed px-3 py-1.5 text-xs font-bold text-on-primary-fixed"
                >
                  Change Favicon
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-lg border border-outline-variant/50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-on-surface">
                  Default Social Sharing Image (OG Image)
                </p>
                <p className="text-xs text-on-surface-variant">
                  1200 × 630px recommended
                </p>
              </div>
              <button
                type="button"
                className="rounded-full bg-surface-container-low px-4 py-2 text-xs font-bold text-on-surface-variant"
              >
                Replace Image
              </button>
            </div>
          </AdminCard>

          <AdminCard
            icon="construction"
            title="Maintenance Mode"
            subtitle="Temporarily hide the public website from visitors."
            aside={
              <Pill tone={value.maintenance ? "error" : "neutral"}>
                {value.maintenance ? "On" : "Off"}
              </Pill>
            }
          >
            <Toggle
              checked={value.maintenance}
              onChange={(next) => update("maintenance", next)}
              label="Enable Maintenance Mode"
              hint="Visitors see a custom “We'll be right back!” screen. Admins can still log in."
            />
            <div className="flex items-start gap-2 rounded-lg bg-error-container px-4 py-3 text-sm text-on-error-container">
              <Icon name="warning" className="mt-0.5 shrink-0 text-base" />
              <span>
                Enabling Maintenance Mode will temporarily hide the public
                website from visitors. Requires confirmation.
              </span>
            </div>
            <Field label="Visitor Message" htmlFor="set-maintenance">
              <textarea
                id="set-maintenance"
                rows={3}
                className={textareaCls}
                value={value.maintenanceMessage}
                onChange={(e) => update("maintenanceMessage", e.target.value)}
              />
            </Field>
            <p className="text-xs text-on-surface-variant">
              Last toggled: Never
            </p>
          </AdminCard>

          <AdminCard
            icon="contact_mail"
            title="Footer & Default Contact"
            subtitle="Global footer text and fallback studio contact details."
          >
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Default Email" htmlFor="set-email">
                <input
                  id="set-email"
                  className={inputCls}
                  placeholder="studio@suzyqsnaviglow.ca"
                  value={value.footerEmail}
                  onChange={(e) => update("footerEmail", e.target.value)}
                />
              </Field>
              <Field label="Default Phone" htmlFor="set-phone">
                <input
                  id="set-phone"
                  className={inputCls}
                  value={value.footerPhone}
                  onChange={(e) => update("footerPhone", e.target.value)}
                />
              </Field>
            </div>
            <Field label="Studio Address" htmlFor="set-address">
              <input
                id="set-address"
                className={inputCls}
                value={value.footerAddress}
                onChange={(e) => update("footerAddress", e.target.value)}
              />
            </Field>
            <Field label="Footer Copyright Text" htmlFor="set-copy">
              <input
                id="set-copy"
                className={inputCls}
                value={value.copyright}
                onChange={(e) => update("copyright", e.target.value)}
              />
            </Field>
          </AdminCard>
        </div>

        <aside className="space-y-6 xl:col-span-4">
          <AdminCard icon="shield_person" title="Security">
            <Field label="Admin session timeout" htmlFor="set-session">
              <select
                id="set-session"
                className={selectCls}
                value={value.sessionTimeout}
                onChange={(e) => update("sessionTimeout", e.target.value)}
              >
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="60">1 hour</option>
                <option value="240">4 hours</option>
              </select>
            </Field>
            <Toggle
              checked={value.strongPasswords}
              onChange={(next) => update("strongPasswords", next)}
              label="Require strong passwords"
              hint="At least 8 characters, a number and a symbol."
            />
            <button
              type="button"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-surface-container-low px-4 py-2.5 text-sm font-bold text-on-surface-variant transition-colors hover:text-primary"
            >
              <Icon name="logout" className="text-base" />
              Sign out all sessions
            </button>
          </AdminCard>

          <div className="rounded-lg bg-surface-container-low p-5 text-xs leading-relaxed text-on-surface-variant">
            <Icon name="info" className="mr-1 text-base text-tertiary" />
            These settings are saved in this browser only. The live website
            keeps its current configuration until the CMS backend is connected.
          </div>
        </aside>
      </div>
    </AdminShell>
  );
}
