import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import Container from "@/components/ui/Container";
import SectionLabel from "@/components/ui/SectionLabel";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import ServiceCard from "@/components/blocks/ServiceCard";
import BookingCta from "@/components/blocks/BookingCta";
import PlushMorph from "@/components/blocks/PlushMorph";
import { serviceGroups, services } from "@/content/services";
import { business } from "@/content/business";

export const metadata: Metadata = pageMetadata({
  title: "Services",
  description: "The full service menu at Suzy Q's Navi Glow in Brampton: threading, waxing, facials, nails, massage, hair, colour, makeup, henna and piercing.",
  path: "/services",
});

const pairings = [
  {
    title: "Glow Reset",
    detail: "Threading + Facial Services",
    href: "/services/facial-services",
    icon: "spa",
  },
  {
    title: "Wedding & Events",
    detail: "Bridal Makeup + Henna",
    href: "/services/makeup",
    icon: "favorite",
  },
  {
    title: "Hair Refresh",
    detail: "Hair Styling + Hair Colour",
    href: "/services/hair-colour",
    icon: "content_cut",
  },
];

export default function ServicesPage() {
  return (
    <>
      <section className="py-16 md:py-20">
        <Container>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <SectionLabel>01 — Services · Bramalea, Brampton</SectionLabel>
              <h1 className="font-display text-5xl font-extrabold leading-tight tracking-tight text-on-background sm:text-6xl">
                The service menu
              </h1>
              <p className="max-w-2xl text-xl leading-relaxed text-on-surface-variant">
                Every appointment starts with a short consultation. Tell us
                what you need and we will confirm the service, the timing and
                the price when we book you in.
              </p>
              <div className="flex flex-wrap gap-3">
                <span className="rounded-full bg-primary-fixed px-4 py-2 text-sm font-bold text-on-primary-fixed">
                  01–05 · Brows, Skin &amp; Body
                </span>
                <span className="rounded-full bg-secondary-fixed px-4 py-2 text-sm font-bold text-on-secondary-fixed">
                  06–08 · Hair Studio
                </span>
                <span className="rounded-full bg-tertiary-fixed px-4 py-2 text-sm font-bold text-on-tertiary-fixed">
                  09–11 · Makeup, Henna &amp; Piercing
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Button href="/visit" icon="arrow_forward">
                  Book your visit
                </Button>
                <span className="inline-flex items-center gap-2 text-sm font-medium text-on-surface-variant">
                  <Icon name="location_on" className="text-primary" />
                  {business.address.line1} · {business.address.city}
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-[340px] sm:h-[420px] lg:h-[540px]">
                <PlushMorph
                  background={{ source: "none" }}
                  scale={110}
                />
              </div>
            </div>
          </div>
        </Container>
      </section>

      {serviceGroups.map((group, groupIndex) => {
        const groupServices = services.filter(
          (service) => service.group === group.id,
        );
        const tone =
          groupIndex === 0
            ? "primary"
            : groupIndex === 1
              ? "secondary"
              : "tertiary";

        return (
          <section key={group.id} className="pb-16 md:pb-20" id={group.id}>
            <Container>
              <div className="mb-8 flex flex-col justify-between gap-4 border-t border-outline-variant/60 pt-8 md:flex-row md:items-end">
                <div className="space-y-2">
                  <SectionLabel tone={tone as "primary" | "secondary" | "tertiary"}>
                    {group.range} · {group.label}
                  </SectionLabel>
                  <h2 className="text-2xl font-extrabold tracking-tight text-on-background sm:text-3xl">
                    {group.heading}
                  </h2>
                  <p className="max-w-2xl text-on-surface-variant">
                    {group.blurb}
                  </p>
                </div>
                <span className="text-sm font-bold text-on-surface-variant">
                  {groupServices.length} services
                </span>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {groupServices.map((service) => (
                  <ServiceCard key={service.slug} service={service} />
                ))}
              </div>
            </Container>
          </section>
        );
      })}

      <section className="pb-16 md:pb-20">
        <Container>
          <div className="rounded-xl bg-surface-container-low p-8 shadow-sm shadow-primary/10 sm:p-10">
            <div className="mb-8 max-w-xl space-y-2">
              <SectionLabel tone="secondary">Popular Pairings</SectionLabel>
              <h2 className="text-2xl font-extrabold text-on-background sm:text-3xl">
                Combine your visit
              </h2>
              <p className="text-on-surface-variant">
                Not sure what to book together? Ask us when you call.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {pairings.map((pairing) => (
                <Link
                  key={pairing.title}
                  href={pairing.href}
                  className="group rounded-lg bg-surface-container-lowest p-6 shadow-md shadow-primary/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <Icon
                    name={pairing.icon}
                    filled
                    className="mb-4 text-3xl text-primary"
                  />
                  <h3 className="text-lg font-bold text-on-surface">
                    {pairing.title}
                  </h3>
                  <p className="mb-4 text-sm text-on-surface-variant">
                    {pairing.detail}
                  </p>
                  <span className="inline-flex items-center gap-1 text-sm font-bold text-primary">
                    Explore
                    <Icon
                      name="arrow_forward"
                      className="text-base transition-transform group-hover:translate-x-1"
                    />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <BookingCta />
    </>
  );
}
