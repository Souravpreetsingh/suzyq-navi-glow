import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Image from "next/image";
import Container from "@/components/ui/Container";
import SectionLabel from "@/components/ui/SectionLabel";
import Icon from "@/components/ui/Icon";
import CrystalBloom from "@/components/blocks/CrystalBloom";
import { business, whatsappLink } from "@/content/business";

export const metadata: Metadata = pageMetadata({
  title: "Contact",
  description: "Contact Suzy Q's Navi Glow in Brampton: call or WhatsApp (437) 991-7595 or (289) 752-7894, with hours, address and directions.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <section className="py-16 md:py-20">
        <Container>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <SectionLabel>Bramalea, Brampton · Ontario</SectionLabel>
              <h1 className="font-display text-5xl font-extrabold leading-tight tracking-tight text-on-background sm:text-6xl">
                Say hello &amp; book your glow.
              </h1>
              <p className="max-w-2xl text-xl leading-relaxed text-on-surface-variant">
                Tell us what you are hoping for and we will match you to the
                right service and the right amount of time. Appointment
                requests are answered in order, within one business day.
                Walk-in threading and waxing are welcome when the chair is free.
              </p>
              <div className="flex flex-wrap gap-4">
                <a
                  href={`tel:${business.phones[0].tel}`}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 font-bold text-on-primary shadow-lg shadow-primary/25 transition-all duration-300 hover:scale-[1.03]"
                >
                  <Icon name="call" className="text-lg" />
                  Call {business.phones[0].label}
                </a>
                <a
                  href={whatsappLink(
                    "Hi Suzy Q's Navi Glow, I would like to book an appointment.",
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-surface-container-lowest px-6 py-3.5 font-bold text-on-surface shadow-md shadow-primary/15 transition-all duration-300 hover:scale-[1.03]"
                >
                  <Icon name="chat" className="text-lg text-tertiary" />
                  Message on WhatsApp
                </a>
              </div>
              <p className="inline-flex items-center gap-2 rounded-full bg-secondary-fixed px-4 py-2 text-sm font-bold text-on-secondary-fixed">
                <Icon name="bolt" filled className="text-base" />
                Quick response · replies within 1 business day
              </p>
            </div>
            <div className="lg:col-span-7">
              <div className="h-[460px] animate-crystal-drift sm:h-[620px] lg:h-[800px]">
                <CrystalBloom
                  background="transparent"
                  scale={150}
                  style={{ minWidth: 0, minHeight: 0 }}
                />
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="pb-16 md:pb-20">
        <Container>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-lg bg-surface-container-lowest p-7 shadow-lg shadow-primary/10">
              <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                <Icon name="phone_in_talk" className="text-base" />
                Phone &amp; WhatsApp
              </p>
              <h2 className="mb-3 text-xl font-bold text-on-surface">
                Call or text the studio
              </h2>
              <p className="mb-4 text-sm text-on-surface-variant">
                Reach either of our studio lines to book, reschedule, or ask
                about a service.
              </p>
              <div className="space-y-2">
                {business.phones.map((phone, index) => (
                  <a
                    key={phone.tel}
                    href={`tel:${phone.tel}`}
                    className="flex items-center justify-between gap-3 rounded bg-surface-container-low px-4 py-3 font-bold text-on-surface hover:text-primary"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Icon name="call" className="text-base text-primary" />
                      {phone.label}
                    </span>
                    <span className="text-xs font-medium text-on-surface-variant">
                      {index === 0 ? "Primary" : "Studio line"}
                    </span>
                  </a>
                ))}
                <a
                  href={business.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded bg-tertiary-fixed px-4 py-3 font-bold text-on-tertiary-fixed"
                >
                  <Icon name="chat" className="text-base" />
                  Chat on WhatsApp
                </a>
              </div>
            </div>

            <div className="rounded-lg bg-surface-container-lowest p-7 shadow-lg shadow-tertiary/10">
              <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-tertiary">
                <Icon name="schedule" className="text-base" />
                Studio hours
              </p>
              <h2 className="mb-3 text-xl font-bold text-on-surface">
                Opening hours
              </h2>
              <p className="mb-4 text-sm text-on-surface-variant">
                Threading, skin, nails and hair by appointment. Walk-ins welcome
                when free.
              </p>
              <dl className="space-y-2 text-sm">
                {business.hours.map((entry) => (
                  <div
                    key={entry.day}
                    className="flex items-center justify-between gap-3 border-b border-outline-variant/50 pb-2 last:border-0"
                  >
                    <dt className="font-bold text-on-surface">{entry.day}</dt>
                    <dd className="text-on-surface-variant">{entry.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-on-surface-variant">
                <Icon name="info" className="text-base text-tertiary" />
                Arrive 5 minutes early for facials &amp; consultations.
              </p>
            </div>

            <div className="rounded-lg bg-surface-container-lowest p-7 shadow-lg shadow-secondary/10">
              <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-secondary">
                <Icon name="storefront" className="text-base" />
                Visit us
              </p>
              <h2 className="mb-3 text-xl font-bold text-on-surface">
                {business.address.line1}
              </h2>
              <p className="text-sm text-on-surface-variant">
                {business.address.city}, {business.address.region}{" "}
                {business.address.postal}, {business.address.country}
              </p>
              <a
                href={business.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-secondary px-5 py-2.5 text-sm font-bold text-on-secondary shadow-md shadow-secondary/20"
              >
                <Icon name="directions" className="text-base" />
                Get directions
              </a>
              <div className="mt-5 border-t border-outline-variant/50 pt-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-primary">
                  Verified social
                </p>
                <a
                  href={business.instagram.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-bold text-on-surface hover:text-primary"
                >
                  <Icon name="photo_camera" className="text-base text-primary" />
                  {business.instagram.handle}
                  <Icon name="arrow_forward" className="text-base" />
                </a>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="pb-20 md:pb-24">
        <Container>
          <div className="grid grid-cols-1 items-center gap-10 rounded-xl bg-surface-container-low p-8 shadow-sm shadow-primary/10 sm:p-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <SectionLabel tone="tertiary">
                Directions &amp; Parking
              </SectionLabel>
              <h2 className="text-2xl font-extrabold text-on-background sm:text-3xl">
                Find us in Bramalea, Brampton.
              </h2>
              <p className="text-on-surface-variant">
                The studio is located at{" "}
                <strong className="text-on-surface">
                  {business.address.line1}
                </strong>{" "}
                in Brampton, Ontario, right in the Bramalea area. Message us
                before your visit and we will share the parking and entrance
                details, along with the easiest way to reach us by transit.
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded bg-surface-container-lowest p-5 text-sm text-on-surface-variant shadow-sm shadow-primary/10">
                  <p className="mb-1 inline-flex items-center gap-2 font-bold text-on-surface">
                    <Icon name="local_parking" className="text-primary" />
                    Convenient parking
                  </p>
                  Easy access near Avondale Blvd. Text us when you arrive if you
                  need entrance guidance.
                </div>
                <div className="rounded bg-surface-container-lowest p-5 text-sm text-on-surface-variant shadow-sm shadow-secondary/10">
                  <p className="mb-1 inline-flex items-center gap-2 font-bold text-on-surface">
                    <Icon name="directions_bus" className="text-secondary" />
                    Brampton Transit
                  </p>
                  Minutes from the Bramalea City Centre transit hub and major
                  routes.
                </div>
              </div>
              <a
                href={business.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-bold text-tertiary hover:underline"
              >
                Open in Google Maps
                <Icon name="open_in_new" className="text-base" />
              </a>
            </div>
            <div className="lg:col-span-5">
              <div className="relative h-[260px] overflow-hidden rounded-lg shadow-xl shadow-secondary/15 sm:h-[320px]">
                <Image
                  src="/images/contact-2.jpg"
                  alt="Bramalea neighbourhood illustration around the studio location"
                  fill
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
