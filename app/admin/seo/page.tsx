"use client";

import AdminShell from "@/components/admin/AdminShell";
import {
  AdminCard,
  Field,
  PageIntro,
  Pill,
  ResetButton,
  SaveButton,
  textareaCls,
  inputCls,
  useAdminStore,
} from "@/components/admin/AdminKit";
import Icon from "@/components/ui/Icon";

const INITIAL = {
  siteUrl: "https://suzyqsnaviglowsalonandspa.ca",
  title: "Suzy Q's Navi Glow Salon & Spa | Brampton, Ontario",
  description:
    "Experience radiant hair styling, rejuvenating facials, and luxury spa treatments at Suzy Q's Navi Glow Salon & Spa. Book your glow session today!",
  keywords:
    "salon Brampton, threading Brampton, waxing, facial services, hair colour, bridal makeup, henna",
};

function Counter({ value, min, max }: { value: number; min: number; max: number }) {
  const optimal = value >= min && value <= max;
  return (
    <span
      className={`text-xs font-bold ${optimal ? "text-primary" : "text-on-surface-variant"}`}
    >
      {value} / {max} chars {optimal ? "· Optimal" : ""}
    </span>
  );
}

export default function AdminSeoPage() {
  const { value, update, save, reset, saved } = useAdminStore(
    "sq-admin-seo",
    INITIAL,
  );

  const host = value.siteUrl
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");

  return (
    <AdminShell title="SEO Settings">
      <PageIntro
        icon="travel_explore"
        title="SEO Settings"
        description="Manage how Suzy Q's Navi Glow Salon & Spa appears on Google Search and social platforms."
      >
        <ResetButton onClick={reset} />
        <SaveButton onClick={save} saved={saved} />
      </PageIntro>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          <AdminCard
            icon="edit_note"
            title="Homepage SEO & Domain"
            subtitle="Primary search listing"
          >
            <Field label="Website URL" htmlFor="seo-url">
              <div className="flex items-center gap-3">
                <input
                  id="seo-url"
                  className={inputCls}
                  value={value.siteUrl}
                  onChange={(e) => update("siteUrl", e.target.value)}
                />
                <Pill tone="secondary">
                  <Icon name="lock" className="text-[12px]" />
                  SSL Active
                </Pill>
              </div>
            </Field>
            <Field
              label="Homepage SEO Title"
              htmlFor="seo-title"
              counter={<Counter value={value.title.length} min={50} max={60} />}
              hint="Recommended: 50–60 characters so your title doesn't get truncated on Google."
            >
              <input
                id="seo-title"
                className={inputCls}
                value={value.title}
                onChange={(e) => update("title", e.target.value)}
              />
            </Field>
            <Field
              label="Homepage Meta Description"
              htmlFor="seo-desc"
              counter={
                <Counter value={value.description.length} min={120} max={160} />
              }
              hint="Recommended: 120–160 characters for compelling search snippets."
            >
              <textarea
                id="seo-desc"
                rows={3}
                className={textareaCls}
                value={value.description}
                onChange={(e) => update("description", e.target.value)}
              />
            </Field>
            <Field
              label="Keywords"
              htmlFor="seo-keywords"
              hint="Comma separated; a light hint for search engines."
            >
              <input
                id="seo-keywords"
                className={inputCls}
                value={value.keywords}
                onChange={(e) => update("keywords", e.target.value)}
              />
            </Field>
          </AdminCard>

          <AdminCard
            icon="image"
            title="Default SEO / Social Share Image"
            subtitle="Shown when pages are shared on Facebook, X, or iMessage (1200 × 630px)."
          >
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-outline-variant/70 bg-surface-container-low px-6 py-10 text-center">
              <Icon name="cloud_upload" className="text-4xl text-primary" />
              <p className="text-sm font-bold text-on-surface">
                Click to upload new image
              </p>
              <p className="text-xs text-on-surface-variant">
                PNG, JPG or WebP up to 5MB · 1200 × 630px
              </p>
              <button
                type="button"
                className="mt-1 rounded-full bg-primary-fixed px-4 py-2 text-sm font-bold text-on-primary-fixed"
              >
                Choose file
              </button>
            </div>
          </AdminCard>
        </div>

        <aside className="space-y-6 xl:col-span-5">
          <AdminCard icon="visibility" title="Live Preview">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Google
              </p>
              <div className="rounded-lg border border-outline-variant/50 p-4">
                <div className="mb-2 flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-on-primary">
                    SQ
                  </span>
                  <span className="text-xs">
                    <span className="block font-medium text-on-surface">
                      Suzy Q&apos;s Navi Glow
                    </span>
                    <span className="block text-on-surface-variant">
                      {host}
                    </span>
                  </span>
                </div>
                <p className="text-lg leading-snug text-[#681da8] dark:text-[#8ab4f8]">
                  {value.title || "Homepage SEO Title"}
                </p>
                <p className="line-clamp-2 text-sm leading-snug text-on-surface-variant">
                  {value.description || "Your meta description appears here."}
                </p>
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Social
              </p>
              <div className="overflow-hidden rounded-lg border border-outline-variant/50">
                <div className="flex aspect-[1200/630] flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary-fixed via-secondary-fixed to-tertiary-fixed text-center">
                  <Icon name="spa" filled className="text-4xl text-primary" />
                  <p className="text-sm font-bold text-on-surface">
                    Suzy Q&apos;s Navi Glow
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs uppercase text-on-surface-variant">
                    {host}
                  </p>
                  <p className="line-clamp-2 text-sm font-bold text-on-surface">
                    {value.title || "Page title"}
                  </p>
                  <p className="line-clamp-2 text-xs text-on-surface-variant">
                    {value.description || "Page description"}
                  </p>
                </div>
              </div>
            </div>
          </AdminCard>

          <div className="rounded-lg bg-surface-container-low p-5 text-xs leading-relaxed text-on-surface-variant">
            <Icon name="info" className="mr-1 text-base text-tertiary" />
            The public site already ships titles, descriptions, Open Graph tags
            and HairSalon structured data. These fields are stored locally until
            the CMS backend is connected.
          </div>
        </aside>
      </div>
    </AdminShell>
  );
}
