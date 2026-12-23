import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Container from "@/components/ui/Container";
import SectionLabel from "@/components/ui/SectionLabel";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import FaqAccordion from "@/components/blocks/FaqAccordion";
import BookingCta from "@/components/blocks/BookingCta";
import { faqs } from "@/content/faqs";
import { business } from "@/content/business";

export const metadata: Metadata = pageMetadata({
  title: "FAQ",
  description: "Answers about booking, threading and facial prep, hair colour, bridal makeup, and finding Suzy Q's Navi Glow in Brampton.",
  path: "/faq",
});

export default function FaqPage() {
  return (
    <>
      <section className="py-16 md:py-20">
        <Container>
          <div className="mb-10 max-w-2xl space-y-4">
            <SectionLabel tone="tertiary">06 — Questions</SectionLabel>
            <h1 className="font-display text-5xl font-extrabold leading-tight tracking-tight text-on-background sm:text-6xl">
              Before you book.
            </h1>
            <p className="text-xl leading-relaxed text-on-surface-variant">
              The short answers to what clients ask most. Anything else, call
              or send a message and we will reply within one business day.
            </p>
            <Button href={`tel:${business.phones[0].tel}`} icon="arrow_forward">
              Call the studio
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <aside className="space-y-4 lg:col-span-4">
              <div className="rounded-lg bg-surface-container-low p-6 shadow-sm shadow-primary/10">
                <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                  <Icon name="location_on" className="text-base" />
                  The studio
                </p>
                <p className="font-bold text-on-surface">
                  {business.address.line1}
                </p>
                <p className="text-sm text-on-surface-variant">
                  {business.address.city}, {business.address.region}{" "}
                  {business.address.postal}
                </p>
                <p className="mt-3 text-sm text-on-surface-variant">
                  Threading, waxing, facials, nails, massage, hair and makeup.
                </p>
                <a
                  href={business.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-tertiary hover:underline"
                >
                  Get directions
                  <Icon name="arrow_forward" className="text-base" />
                </a>
              </div>

              <div className="rounded-lg bg-surface-container-low p-6 shadow-sm shadow-primary/10">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-tertiary">
                  Opening hours
                </p>
                <dl className="space-y-2 text-sm">
                  {business.hours.map((entry) => (
                    <div
                      key={entry.day}
                      className="flex items-center justify-between gap-4"
                    >
                      <dt className="font-bold text-on-surface">
                        {entry.day}
                      </dt>
                      <dd className="text-on-surface-variant">{entry.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="rounded-lg bg-surface-container-low p-6 shadow-sm shadow-primary/10">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-secondary">
                  Call or message
                </p>
                {business.phones.map((phone) => (
                  <a
                    key={phone.tel}
                    href={`tel:${phone.tel}`}
                    className="block font-bold text-on-surface hover:text-primary"
                  >
                    {phone.label}
                  </a>
                ))}
                <a
                  href={business.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-tertiary hover:underline"
                >
                  <Icon name="chat" className="text-base" />
                  WhatsApp the studio
                </a>
              </div>
            </aside>

            <div className="lg:col-span-8">
              <h2 className="mb-6 text-2xl font-extrabold text-on-background">
                Frequently asked questions
              </h2>
              <FaqAccordion items={faqs} />
            </div>
          </div>
        </Container>
      </section>

      <BookingCta />
    </>
  );
}
