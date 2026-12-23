import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Image from "next/image";
import Container from "@/components/ui/Container";
import SectionLabel from "@/components/ui/SectionLabel";
import Icon from "@/components/ui/Icon";
import BookingCalendar from "@/components/blocks/BookingCalendar";
import { business, whatsappLink } from "@/content/business";

export const metadata: Metadata = pageMetadata({
  title: "Visit & Book",
  description: "Book at Suzy Q's Navi Glow in Brampton by WhatsApp or phone, with studio hours, address, directions and parking details.",
  path: "/visit",
});

const steps = [
  {
    number: "01",
    title: "Consult",
    text: "Ten minutes, no rush. We look at your skin, hair and nails, talk through what you want, and set the plan for today.",
  },
  {
    number: "02",
    title: "Ritual",
    text: "The service itself. Warm towels, precise hands, and a room set to keep the light soft and the noise out.",
  },
  {
    number: "03",
    title: "Aftercare",
    text: "You leave with a short, realistic routine and a rebooking window. No twelve-step homework, no upsell.",
  },
];

export default function VisitPage() {
  return (
    <>
      <section className="py-16 md:py-20">
        <Container>
          <div className="mx-auto max-w-3xl space-y-6 text-center">
            <SectionLabel>07 — Visit</SectionLabel>
            <h1 className="font-display text-5xl font-extrabold leading-tight tracking-tight text-on-background sm:text-6xl">
              YOUR NEXT BEAUTY MOMENT STARTS HERE.
            </h1>
            <p className="text-xl leading-relaxed text-on-surface-variant">
              Every appointment starts with a short consultation. Tell us what
              you are hoping for and we will match you to the right service,
              timing and price. Booking is handled exclusively via WhatsApp or
              telephone.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <a
                href={whatsappLink(
                  "Hi Suzy Q's Navi Glow, I would like to book an appointment.",
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-4 font-bold text-on-primary shadow-lg shadow-primary/25 transition-all duration-300 hover:scale-[1.03] active:scale-95"
              >
                <Icon name="chat" className="text-lg" />
                Book on WhatsApp
              </a>
              <a
                href={`tel:${business.phones[0].tel}`}
                className="inline-flex items-center gap-2 rounded-full bg-surface-container-lowest px-7 py-4 font-bold text-on-surface shadow-md shadow-primary/15 transition-all duration-300 hover:scale-[1.03] active:scale-95"
              >
                <Icon name="call" className="text-lg text-primary" />
                Call {business.phones[0].label}
              </a>
            </div>
            <p className="inline-flex items-center gap-2 rounded-full bg-secondary-fixed px-4 py-2 text-sm font-bold text-on-secondary-fixed">
              <Icon name="verified" filled className="text-base" />
              Direct booking only · no online forms
            </p>
          </div>
        </Container>
      </section>

      <section className="pb-16 md:pb-20">
        <Container>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-lg bg-surface-container-lowest p-7 shadow-lg shadow-primary/10">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-primary">
                Primary studio line
              </p>
              <a
                href={`tel:${business.phones[0].tel}`}
                className="text-2xl font-extrabold text-on-surface hover:text-primary"
              >
                {business.phones[0].label}
              </a>
              <p className="mt-2 text-sm text-on-surface-variant">
                Appointment requests are answered in order, within one business
                day.
              </p>
            </div>
            <div className="rounded-lg bg-surface-container-lowest p-7 shadow-lg shadow-secondary/10">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-secondary">
                Secondary studio line
              </p>
              <a
                href={`tel:${business.phones[1].tel}`}
                className="text-2xl font-extrabold text-on-surface hover:text-primary"
              >
                {business.phones[1].label}
              </a>
              <p className="mt-2 text-sm text-on-surface-variant">
                Reach either line to book, reschedule or ask about a service.
              </p>
            </div>
            <div className="rounded-lg bg-surface-container-lowest p-7 shadow-lg shadow-tertiary/10">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-tertiary">
                WhatsApp concierge
              </p>
              <a
                href={business.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-lg font-extrabold text-on-surface hover:text-primary"
              >
                <Icon name="chat" className="text-tertiary" />
                Message the studio
              </a>
              <p className="mt-2 text-sm text-on-surface-variant">
                The fastest way to confirm services, timing and pricing.
              </p>
            </div>
          </div>
        </Container>
      </section>

      <section className="pb-16 md:pb-20">
        <Container>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="relative h-[300px] overflow-hidden rounded-lg shadow-xl shadow-primary/15 sm:h-[380px]">
                <Image
                  src="/images/visit-1.jpg"
                  alt="Map-style illustration of the Bramalea area highlighting 48 Avondale Blvd"
                  fill
                  sizes="(min-width: 1024px) 55vw, 100vw"
                  className="object-cover"
                />
              </div>
            </div>
            <div className="space-y-4 lg:col-span-5">
              <SectionLabel tone="tertiary">Visit the Studio</SectionLabel>
              <h2 className="text-2xl font-extrabold text-on-background sm:text-3xl">
                {business.address.full}
              </h2>
              <p className="text-on-surface-variant">
                Located in the Bramalea area of Brampton, Ontario. Message us
                before your visit and we will share the parking and entrance
                details, along with the easiest way to reach us by transit.
              </p>
              <a
                href={business.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-tertiary px-6 py-3.5 font-bold text-on-tertiary shadow-lg shadow-tertiary/20 transition-all duration-300 hover:scale-[1.03]"
              >
                <Icon name="directions" className="text-lg" />
                Get Directions
              </a>
              <div className="rounded bg-surface-container-low p-5 text-sm text-on-surface-variant">
                <p className="mb-1 inline-flex items-center gap-2 font-bold text-on-surface">
                  <Icon name="local_parking" className="text-primary" />
                  Parking &amp; transit
                </p>
                Convenient parking near Avondale Blvd. Minutes from the Bramalea
                City Centre transit hub and major routes. Text us when you
                arrive if you need entrance guidance.
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="pb-16 md:pb-20">
        <Container>
          <div className="mb-8 max-w-2xl space-y-2">
            <SectionLabel>Opening Hours</SectionLabel>
            <h2 className="text-2xl font-extrabold text-on-background sm:text-3xl">
              Studio hours
            </h2>
            <p className="text-on-surface-variant">
              Booking ahead is recommended, especially for hair colour, facials
              and weekends.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {business.hours.map((entry, index) => (
              <div
                key={entry.day}
                className={`rounded-lg bg-surface-container-lowest p-6 shadow-md ${
                  index === 0
                    ? "shadow-primary/10"
                    : index === 1
                      ? "shadow-secondary/10"
                      : "shadow-tertiary/10"
                }`}
              >
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  {entry.day}
                </p>
                <p
                  className={`mt-1 text-xl font-extrabold ${
                    "closed" in entry && entry.closed
                      ? "text-on-surface-variant"
                      : "text-on-surface"
                  }`}
                >
                  {entry.value}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="pb-16 md:pb-20" id="book-appointment">
        <Container>
          <div className="mb-8 max-w-2xl space-y-3">
            <SectionLabel>Book your appointment</SectionLabel>
            <h2 className="text-3xl font-extrabold tracking-tight text-on-background sm:text-4xl">
              Pick a day that glows.
            </h2>
            <p className="text-lg text-on-surface-variant">
              Choose a service, a date and a time. The studio approves every
              request, and you can check its status here any time.
            </p>
          </div>
          <BookingCalendar />
        </Container>
      </section>

      <section className="pb-20 md:pb-24">
        <Container>
          <div className="mb-8 max-w-2xl space-y-2">
            <SectionLabel tone="secondary">01–03 · The Visit</SectionLabel>
            <h2 className="text-2xl font-extrabold text-on-background sm:text-3xl">
              What to expect
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {steps.map((step, index) => (
              <div
                key={step.number}
                className="rounded-lg bg-surface-container-low p-8 shadow-md shadow-primary/10"
              >
                <span
                  className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full text-lg font-extrabold ${
                    index === 0
                      ? "bg-primary-fixed text-on-primary-fixed"
                      : index === 1
                        ? "bg-secondary-fixed text-on-secondary-fixed"
                        : "bg-tertiary-fixed text-on-tertiary-fixed"
                  }`}
                >
                  {step.number}
                </span>
                <h3 className="mb-2 text-xl font-bold text-on-surface">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-on-surface-variant">
                  {step.text}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
