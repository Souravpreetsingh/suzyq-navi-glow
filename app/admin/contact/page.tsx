"use client";

import AdminShell from "@/components/admin/AdminShell";
import {
  AdminCard,
  Field,
  PageIntro,
  ResetButton,
  SaveButton,
  Toggle,
  inputCls,
  useAdminStore,
} from "@/components/admin/AdminKit";
import Icon from "@/components/ui/Icon";

const INITIAL = {
  businessName: "Suzy Q's Navi Glow Salon & Spa",
  address: "48 Avondale Blvd, Brampton, ON L6T 1H3, Canada",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=48+Avondale+Blvd+Brampton+ON+L6T+1H3",
  primaryPhone: "(437) 991-7595",
  secondaryPhone: "(289) 752-7894",
  whatsappEnabled: true,
  whatsappNumber: "(437) 991-7595",
  email: "",
  instagram: "@naviglowstudio",
};

export default function AdminContactPage() {
  const { value, update, save, reset, saved } = useAdminStore(
    "sq-admin-contact",
    INITIAL,
  );

  return (
    <AdminShell title="Contact Information">
      <PageIntro
        icon="contact_phone"
        title="Contact Information"
        description="Manage your studio's public contact details, WhatsApp routing, map pin and social handles."
      >
        <ResetButton onClick={reset} />
        <SaveButton onClick={save} saved={saved} />
      </PageIntro>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <AdminCard
            icon="storefront"
            title="Studio Identity & Address"
            subtitle="Displayed in the website footer, header and contact section."
          >
            <Field label="Business Name" htmlFor="c-name">
              <input
                id="c-name"
                className={inputCls}
                value={value.businessName}
                onChange={(e) => update("businessName", e.target.value)}
              />
            </Field>
            <Field label="Address" htmlFor="c-address">
              <input
                id="c-address"
                className={inputCls}
                value={value.address}
                onChange={(e) => update("address", e.target.value)}
              />
            </Field>
            <Field
              label="Google Maps Destination URL"
              htmlFor="c-maps"
              hint="Used by every “Get directions” link."
            >
              <div className="relative">
                <Icon
                  name="location_on"
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant"
                />
                <input
                  id="c-maps"
                  className={`${inputCls} pl-11`}
                  value={value.mapsUrl}
                  onChange={(e) => update("mapsUrl", e.target.value)}
                />
              </div>
            </Field>
          </AdminCard>

          <AdminCard
            icon="call"
            title="Phone Lines & WhatsApp"
            subtitle="Configure voice lines and an independent WhatsApp number."
          >
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Primary Phone" htmlFor="c-phone1">
                <div className="relative">
                  <Icon
                    name="phone_in_talk"
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant"
                  />
                  <input
                    id="c-phone1"
                    className={`${inputCls} pl-11`}
                    value={value.primaryPhone}
                    onChange={(e) => update("primaryPhone", e.target.value)}
                  />
                </div>
              </Field>
              <Field label="Secondary Phone" htmlFor="c-phone2">
                <div className="relative">
                  <Icon
                    name="call"
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant"
                  />
                  <input
                    id="c-phone2"
                    className={`${inputCls} pl-11`}
                    value={value.secondaryPhone}
                    onChange={(e) => update("secondaryPhone", e.target.value)}
                  />
                </div>
              </Field>
            </div>
            <Toggle
              checked={value.whatsappEnabled}
              onChange={(next) => update("whatsappEnabled", next)}
              label="Independent WhatsApp contact number"
              hint="Enable a dedicated WhatsApp booking line separate from voice phones."
            />
            {value.whatsappEnabled ? (
              <Field label="WhatsApp Number" htmlFor="c-wa">
                <div className="relative">
                  <Icon
                    name="chat"
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant"
                  />
                  <input
                    id="c-wa"
                    className={`${inputCls} pl-11`}
                    value={value.whatsappNumber}
                    onChange={(e) => update("whatsappNumber", e.target.value)}
                  />
                </div>
              </Field>
            ) : null}
          </AdminCard>

          <AdminCard
            icon="alternate_email"
            title="Email & Social Media Links"
            subtitle="Verified inbox for inquiries and official social profiles."
          >
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Verified Contact Email" htmlFor="c-email">
                <div className="relative">
                  <Icon
                    name="verified"
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant"
                  />
                  <input
                    id="c-email"
                    type="email"
                    placeholder="studio@suzyqsnaviglow.ca"
                    className={`${inputCls} pl-11`}
                    value={value.email}
                    onChange={(e) => update("email", e.target.value)}
                  />
                </div>
              </Field>
              <Field label="Instagram Handle" htmlFor="c-ig">
                <div className="relative">
                  <Icon
                    name="photo_camera"
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant"
                  />
                  <input
                    id="c-ig"
                    className={`${inputCls} pl-11`}
                    value={value.instagram}
                    onChange={(e) => update("instagram", e.target.value)}
                  />
                </div>
              </Field>
            </div>
          </AdminCard>
        </div>

        <aside className="space-y-6 xl:col-span-4">
          <AdminCard icon="preview" title="Public Preview">
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs font-bold uppercase tracking-wider text-primary">
                  Studio
                </dt>
                <dd className="font-bold text-on-surface">
                  {value.businessName}
                </dd>
                <dd className="text-on-surface-variant">{value.address}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wider text-secondary">
                  Phone
                </dt>
                <dd className="text-on-surface-variant">
                  {value.primaryPhone} · {value.secondaryPhone}
                </dd>
              </div>
              {value.whatsappEnabled ? (
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wider text-tertiary">
                    WhatsApp
                  </dt>
                  <dd className="text-on-surface-variant">
                    {value.whatsappNumber}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs font-bold uppercase tracking-wider text-primary">
                  Social
                </dt>
                <dd className="text-on-surface-variant">{value.instagram}</dd>
              </div>
            </dl>
          </AdminCard>
          <div className="rounded-lg bg-surface-container-low p-5 text-xs leading-relaxed text-on-surface-variant">
            <Icon name="info" className="mr-1 text-base text-tertiary" />
            Changes are stored in this browser for now. Wiring them to the live
            website needs the CMS backend.
          </div>
        </aside>
      </div>
    </AdminShell>
  );
}
