import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/ui/Container";
import SectionLabel from "@/components/ui/SectionLabel";
import Icon from "@/components/ui/Icon";
import ServiceCard from "@/components/blocks/ServiceCard";
import BookingCta from "@/components/blocks/BookingCta";
import {
  getRelatedServices,
  getService,
  services,
} from "@/content/services";
import { business, whatsappLink } from "@/content/business";
import { pageMetadata, shortDescription } from "@/lib/seo";

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return services.map((service) => ({ slug: service.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) return { title: "Service not found" };
  return pageMetadata({
    title: service.name,
    description: shortDescription(service.intro),
    path: `/services/${service.slug}`,
  });
}

export default async function ServicePage({ params }: PageProps) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) notFound();

  const related = getRelatedServices(service);
  const waHref = whatsappLink(service.whatsappMessage);

  return (
    <>
      <section className="pb-16 pt-8 md:pb-20 md:pt-10">
        <Container>
          <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-sm text-on-surface-variant">
            <Link href="/services" className="hover:text-primary">
              Services
            </Link>
            <Icon name="chevron_right" className="text-base" />
            <span className="font-bold text-on-surface">{service.name}</span>
          </nav>

          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-3">
                <SectionLabel>
                  {service.number} · {service.tag}
                </SectionLabel>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-on-surface-variant">
                  <Icon name="location_on" className="text-base text-primary" />
                  Bramalea, Brampton
                </span>
              </div>
              <h1 className="font-display text-5xl font-extrabold leading-tight tracking-tight text-on-background sm:text-6xl">
                {service.heroTitle}
              </h1>
              <p className="max-w-2xl text-xl leading-relaxed text-on-surface-variant">
                {service.intro}
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 font-bold text-on-primary shadow-lg shadow-primary/25 transition-all duration-300 hover:scale-[1.03] active:scale-95"
                >
                  <Icon name="chat" className="text-lg" />
                  Book on WhatsApp
                </a>
                <a
                  href={`tel:${business.phones[0].tel}`}
                  className="inline-flex items-center gap-2 rounded-full bg-surface-container-lowest px-6 py-3.5 font-bold text-on-surface shadow-md shadow-primary/15 transition-all duration-300 hover:scale-[1.03] active:scale-95"
                >
                  <Icon name="call" className="text-lg text-primary" />
                  {business.phones[0].label}
                </a>
              </div>
              <p className="inline-flex items-center gap-2 rounded-full bg-secondary-fixed px-4 py-2 text-sm font-bold text-on-secondary-fixed">
                <Icon name="event_available" className="text-base" />
                Walk-ins welcome when the chair is free
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-[320px] overflow-hidden rounded-lg shadow-xl shadow-primary/20 sm:h-[400px]">
                <Image
                  src={service.image}
                  alt={service.imageAlt}
                  fill
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  className="object-cover"
                  priority
                />
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Highlights */}
      <section className="pb-16 md:pb-20">
        <Container>
          <div className="mb-8 max-w-2xl space-y-2">
            <SectionLabel tone="tertiary">What&apos;s included</SectionLabel>
            <h2 className="text-2xl font-extrabold tracking-tight text-on-background sm:text-3xl">
              The details, before your chair time.
            </h2>
            <p className="text-on-surface-variant">
              Every appointment starts with a short consultation. Tell us what
              you need and we will confirm the service, the timing and the
              price when we book you in.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {service.highlights.map((highlight, index) => (
              <div
                key={highlight.title}
                className={`rounded-lg bg-surface-container-lowest p-7 shadow-lg transition-transform duration-300 hover:-translate-y-1 ${
                  index % 3 === 0
                    ? "shadow-primary/10"
                    : index % 3 === 1
                      ? "shadow-secondary/10"
                      : "shadow-tertiary/10"
                }`}
              >
                <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary-fixed text-on-primary-fixed">
                  <Icon name={highlight.icon} filled />
                </span>
                <h3 className="mb-2 text-lg font-bold text-on-surface">
                  {highlight.title}
                </h3>
                <p className="text-sm leading-relaxed text-on-surface-variant">
                  {highlight.text}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Process */}
      {service.process ? (
        <section className="pb-16 md:pb-20">
          <Container>
            <div className="mb-8 max-w-2xl space-y-2">
              <SectionLabel tone="secondary">The Visit</SectionLabel>
              <h2 className="text-2xl font-extrabold tracking-tight text-on-background sm:text-3xl">
                Three unhurried parts.
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {service.process.map((step, index) => (
                <div
                  key={step.title}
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
                    0{index + 1}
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
      ) : null}

      {/* Prep */}
      {service.prep ? (
        <section className="pb-16 md:pb-20">
          <Container>
            <div className="rounded-xl bg-surface-container-low p-8 shadow-sm shadow-primary/10 sm:p-10">
              <div className="mb-6 max-w-xl space-y-2">
                <SectionLabel>Before you arrive</SectionLabel>
                <h2 className="text-2xl font-extrabold text-on-background sm:text-3xl">
                  How to prepare
                </h2>
              </div>
              <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {service.prep.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 rounded bg-surface-container-lowest p-5 text-sm text-on-surface-variant shadow-sm shadow-primary/5"
                  >
                    <Icon
                      name="check_circle"
                      filled
                      className="mt-0.5 shrink-0 text-primary"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </Container>
        </section>
      ) : null}

      {/* Client note */}
      {service.note ? (
        <section className="pb-16 md:pb-20">
          <Container>
            <div className="mx-auto max-w-3xl rounded-lg bg-surface-container-lowest p-8 text-center shadow-xl shadow-primary/15 sm:p-12">
              <Icon
                name="format_quote"
                filled
                className="mb-4 text-4xl text-primary"
              />
              <blockquote className="text-xl font-bold leading-snug text-on-surface sm:text-2xl">
                &ldquo;{service.note.quote}&rdquo;
              </blockquote>
              <p className="mt-5 text-sm font-bold text-primary">
                {service.note.author}
                <span className="ml-2 rounded-full bg-secondary-fixed px-3 py-1 text-xs text-on-secondary-fixed">
                  {service.note.service}
                </span>
              </p>
            </div>
          </Container>
        </section>
      ) : null}

      {/* Related */}
      <section className="pb-16 md:pb-20">
        <Container>
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <SectionLabel tone="tertiary">Pair your visit</SectionLabel>
              <h2 className="text-2xl font-extrabold text-on-background sm:text-3xl">
                Related services
              </h2>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline"
            >
              View full service menu
              <Icon name="arrow_forward" className="text-base" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ServiceCard key={item.slug} service={item} />
            ))}
          </div>
        </Container>
      </section>

      <BookingCta service={service.name} />
    </>
  );
}
