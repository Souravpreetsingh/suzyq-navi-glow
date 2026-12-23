import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import SectionLabel from "@/components/ui/SectionLabel";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Marquee from "@/components/blocks/Marquee";
import SpinCarousel from "@/components/blocks/SpinCarousel";
import SmokyHeading from "@/components/blocks/SmokyHeading";
import BalloonsPanel from "@/components/blocks/BalloonsPanel";
import ServiceCard from "@/components/blocks/ServiceCard";
import ReviewCarousel from "@/components/blocks/ReviewCarousel";
import FaqAccordion from "@/components/blocks/FaqAccordion";
import BookingCta from "@/components/blocks/BookingCta";
import { services } from "@/content/services";
import { reviews } from "@/content/reviews";
import { faqs } from "@/content/faqs";
import { business } from "@/content/business";

export const metadata: Metadata = pageMetadata({
  title: "Suzy Q's Navi Glow Salon & Spa | Brampton, Ontario",
  description: "Full-service salon & spa in Brampton: threading, waxing, facials, nails, massage, hair, makeup and bridal. Precise work, warm hands.",
  path: "/",
  absoluteTitle: true,
});

const visitSteps = [
  {
    number: "01",
    title: "Consult",
    text: "Ten minutes, no rush. We look at your skin, hair and nails, talk through what you want, and set the plan for today.",
    tone: "bg-primary-fixed text-on-primary-fixed",
  },
  {
    number: "02",
    title: "Ritual",
    text: "The service itself. Warm towels, precise hands, and a room set to keep the light soft and the noise out.",
    tone: "bg-secondary-fixed text-on-secondary-fixed",
  },
  {
    number: "03",
    title: "Aftercare",
    text: "You leave with a short, realistic routine and a rebooking window. No twelve-step homework, no upsell.",
    tone: "bg-tertiary-fixed text-on-tertiary-fixed",
  },
];

const galleryPreview = [
  {
    src: "/images/home-4.jpg",
    alt: "Editorial makeup close-up with metallic shimmer eye at the Brampton studio",
    caption: "Editorial makeup · metallic eye",
  },
  {
    src: "/images/home-5.jpg",
    alt: "Bridal and party henna drawn by hand",
    caption: "Bridal & party henna",
  },
  {
    src: "/images/home-6.jpg",
    alt: "Glossy hair colour and blowout waves",
    caption: "Hair colour · gloss & blowout",
  },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden py-12 md:py-16">
        <Container>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="max-w-2xl space-y-7 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary-fixed px-4 py-2 text-sm font-bold text-on-primary-fixed-variant shadow-sm shadow-primary/10">
                <Icon name="spa" filled className="text-base text-primary" />
                <span>Brampton, Ontario · Beauty · Hair · Skin</span>
              </div>
              <h1 className="font-display text-5xl font-extrabold leading-[1.08] tracking-tight text-on-background sm:text-6xl lg:text-7xl">
                <span className="sr-only">
                  BEAUTY, IN ITS MOST PERSONAL FORM.
                </span>
                <SmokyHeading />
              </h1>
              <p className="max-w-xl text-xl leading-relaxed text-on-surface-variant sm:text-2xl">
                Discover a beauty experience shaped around you. Thoughtful
                care, timeless techniques, and the confidence to express your
                own kind of beauty.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Button href="/services" icon="arrow_downward">
                  Explore our services
                </Button>
                <Button
                  href="/visit#book-appointment"
                  variant="secondary"
                  icon="calendar_month"
                >
                  Book your appointment
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-4">
                <span className="rounded-full bg-surface-container-lowest px-4 py-1.5 text-sm font-medium text-on-surface-variant shadow-sm shadow-primary/10">
                  Threading &amp; waxing
                </span>
                <span className="rounded-full bg-surface-container-lowest px-4 py-1.5 text-sm font-medium text-on-surface-variant shadow-sm shadow-secondary/10">
                  Hair, nails &amp; skin
                </span>
                <span className="rounded-full bg-tertiary-fixed px-4 py-1.5 text-sm font-bold text-on-tertiary-fixed shadow-sm shadow-tertiary/10">
                  By appointment
                </span>
              </div>
            </div>
            <div className="lg:col-span-6">
              <BalloonsPanel />
            </div>
          </div>
        </Container>
      </section>

      <Marquee />

      {/* Services */}
      <section className="py-20 md:py-24" id="services">
        <Container>
          <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl space-y-3">
              <SectionLabel tone="secondary">01 — Services</SectionLabel>
              <h2 className="text-3xl font-extrabold tracking-tight text-on-background sm:text-4xl lg:text-5xl">
                The service menu
              </h2>
              <p className="text-lg leading-relaxed text-on-surface-variant">
                Every appointment starts with a short consultation. Tell us
                what you need and we will confirm the service, the timing and
                the price when we book you in.
              </p>
            </div>
            <Button
              href="/services"
              variant="tertiary"
              icon="arrow_forward"
              className="self-start md:self-auto"
            >
              View full service menu
            </Button>
          </div>

          <div className="mb-12 h-[380px] sm:h-[460px] lg:h-[540px]">
            <SpinCarousel
              items={services.map((service) => service.image)}
              background="transparent"
              scale={90}
              aspect={75}
              rounded={18}
              speed={50}
              style={{ minWidth: 0, minHeight: 0 }}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <ServiceCard
                key={service.slug}
                service={service}
                className={
                  service.number === "11"
                    ? "md:col-span-2 lg:col-span-2"
                    : ""
                }
              />
            ))}
          </div>
        </Container>
      </section>

      {/* Studio */}
      <section
        className="mx-2 rounded-xl bg-surface-container-low py-20 shadow-sm shadow-primary/10 sm:mx-6 md:py-24"
        id="studio"
      >
        <Container>
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="relative lg:col-span-6">
              <div className="relative h-[380px] overflow-hidden rounded-lg bg-surface-container-lowest shadow-xl shadow-secondary/15 sm:h-[440px]">
                <Image
                  src="/images/home-3.jpg"
                  alt="Interior of the Brampton salon and spa with softbox mirror lighting and treatment chairs"
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-surface-container-lowest px-4 py-2 text-sm font-medium text-on-surface-variant shadow-sm shadow-primary/10">
                <Icon name="location_on" className="text-base text-primary" />
                <span>The studio, 48 Avondale Blvd, Brampton</span>
              </div>
            </div>

            <div className="space-y-6 lg:col-span-6">
              <SectionLabel>02 — The Studio</SectionLabel>
              <h2 className="text-3xl font-extrabold tracking-tight text-on-background sm:text-4xl lg:text-5xl">
                Gold light, calm and very good hands.
              </h2>
              <p className="text-lg leading-relaxed text-on-surface-variant">
                We built Suzy Q&apos;s Navi Glow Salon &amp; Spa as the opposite
                of a rushed salon. Black microcement, brushed metal and a mirror
                lit like a softbox. Threading, waxing and facials in one room,
                hair and nails in the next, and enough time between clients to
                reset properly.
              </p>
              <p className="text-base leading-relaxed text-on-surface-variant">
                Every service starts with a proper look, not a sales pitch. We
                tell you what will help, what can wait, and what to do at home
                between visits. Then we get to work.
              </p>
              <div className="grid grid-cols-3 gap-4 pt-2">
                {[
                  { label: "Est.", value: business.established, tone: "primary" },
                  { label: "Rituals", value: "11", tone: "secondary" },
                  { label: "Format", value: "1:1", tone: "tertiary" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded bg-surface-container-lowest p-4 text-center shadow-md shadow-primary/10"
                  >
                    <p
                      className={`text-xs font-bold uppercase tracking-wider ${
                        stat.tone === "primary"
                          ? "text-primary"
                          : stat.tone === "secondary"
                            ? "text-secondary"
                            : "text-tertiary"
                      }`}
                    >
                      {stat.label}
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-on-surface">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
              <div className="pt-2">
                <Button href="/studio" icon="arrow_forward">
                  Plan your first visit
                </Button>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* The visit */}
      <section className="py-20 md:py-24">
        <Container>
          <div className="mb-12 max-w-2xl space-y-3">
            <SectionLabel tone="tertiary">04 — The Visit</SectionLabel>
            <h2 className="text-3xl font-extrabold tracking-tight text-on-background sm:text-4xl">
              Three unhurried parts.
            </h2>
            <p className="text-lg text-on-surface-variant">
              The structure is simple on purpose. It leaves room for the parts
              that matter.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {visitSteps.map((step) => (
              <div
                key={step.number}
                className="rounded-lg bg-surface-container-lowest p-8 shadow-lg shadow-primary/10 transition-transform duration-300 ease-out hover:-translate-y-1"
              >
                <span
                  className={`mb-5 inline-flex h-12 w-12 items-center justify-center rounded-full text-lg font-extrabold ${step.tone}`}
                >
                  {step.number}
                </span>
                <h3 className="mb-3 text-2xl font-bold text-on-surface">
                  {step.title}
                </h3>
                <p className="leading-relaxed text-on-surface-variant">
                  {step.text}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Gallery preview */}
      <section
        className="mx-2 rounded-xl bg-surface-container py-20 sm:mx-6 md:py-24"
        id="gallery"
      >
        <Container>
          <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-xl space-y-3">
              <SectionLabel>03 — The Work</SectionLabel>
              <h2 className="text-3xl font-extrabold tracking-tight text-on-background sm:text-4xl">
                Gold light, real skin.
              </h2>
              <p className="text-lg text-on-surface-variant">
                A look inside recent appointments. Good light, honest finishes,
                and work we are happy to sign.
              </p>
            </div>
            <a
              href={business.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 self-start rounded-full bg-surface-container-lowest px-6 py-3 font-bold text-primary shadow-md shadow-primary/15 transition-all duration-300 ease-out hover:scale-[1.03] md:self-auto"
            >
              {business.instagram.handle}
              <Icon name="arrow_outward" className="text-lg" />
            </a>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
            <Link
              href="/gallery"
              className="group relative h-80 overflow-hidden rounded-lg bg-surface-container-lowest shadow-lg shadow-primary/15 md:col-span-7 sm:h-96"
            >
              <Image
                src={galleryPreview[0].src}
                alt={galleryPreview[0].alt}
                fill
                sizes="(min-width: 768px) 58vw, 100vw"
                className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
              <span className="absolute bottom-4 left-4 rounded-full bg-surface/90 px-4 py-2 text-xs font-bold text-on-surface shadow-sm backdrop-blur-md">
                {galleryPreview[0].caption}
              </span>
            </Link>
            <div className="grid grid-cols-1 gap-6 md:col-span-5">
              {galleryPreview.slice(1).map((item) => (
                <Link
                  key={item.src}
                  href="/gallery"
                  className="group relative h-44 overflow-hidden rounded-lg bg-surface-container-lowest shadow-lg shadow-secondary/15"
                >
                  <Image
                    src={item.src}
                    alt={item.alt}
                    fill
                    sizes="(min-width: 768px) 30vw, 100vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <span className="absolute bottom-3 left-3 rounded-full bg-surface/90 px-3 py-1.5 text-xs font-bold text-on-surface backdrop-blur-md">
                    {item.caption}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* Reviews */}
      <section className="py-20 md:py-24" id="reviews">
        <Container>
          <div className="mb-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="space-y-3">
              <SectionLabel tone="secondary">05 — In Their Words</SectionLabel>
              <h2 className="text-3xl font-extrabold tracking-tight text-on-background sm:text-4xl">
                Notes from the chair.
              </h2>
            </div>
          </div>
          <ReviewCarousel reviews={reviews} />
        </Container>
      </section>

      {/* FAQ */}
      <section
        className="mx-2 rounded-xl bg-surface-container-low py-20 sm:mx-6 md:py-24"
        id="faq"
      >
        <Container>
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-4">
              <SectionLabel tone="tertiary">06 — Questions</SectionLabel>
              <h2 className="text-3xl font-extrabold tracking-tight text-on-background sm:text-4xl">
                Before you book.
              </h2>
              <p className="leading-relaxed text-on-surface-variant">
                The short answers to what clients ask most. Anything else, call
                or send a message and we will reply within one business day.
              </p>
              <Button
                href={`tel:${business.phones[0].tel}`}
                icon="arrow_forward"
              >
                Call the studio
              </Button>
            </div>
            <div className="lg:col-span-8">
              <FaqAccordion items={faqs} />
            </div>
          </div>
        </Container>
      </section>

      <BookingCta />
    </>
  );
}
