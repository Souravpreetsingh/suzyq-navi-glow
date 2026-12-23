import Link from "next/link";
import Container from "@/components/ui/Container";
import Icon from "@/components/ui/Icon";
import { business } from "@/content/business";

const quickLinks = [
  {
    icon: "face_retouching_natural",
    eyebrow: "01 · Brows & Face",
    title: "Threading & Waxing",
    text: "Precise lines, calm hands, and a cooling finish.",
    href: "/services/threading",
  },
  {
    icon: "water_drop",
    eyebrow: "03 · Custom by Skin",
    title: "Facial Services",
    text: "Cleanse, exfoliation, massage, and a tailored mask.",
    href: "/services/facial-services",
  },
  {
    icon: "content_cut",
    eyebrow: "06 · Cut & Colour",
    title: "Hair Styling & Gloss",
    text: "Clean shapes, blowouts, highlights, and colour.",
    href: "/services/hair-styling",
  },
  {
    icon: "brush",
    eyebrow: "09 · Events & Bridal",
    title: "Makeup & Henna",
    text: "Skin-first base and hand-drawn bridal henna.",
    href: "/services/makeup",
  },
];

export default function NotFound() {
  return (
    <section className="py-20 md:py-24">
      <Container>
        <div className="mx-auto max-w-3xl space-y-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary-fixed px-4 py-2 text-sm font-bold text-on-primary-fixed">
            <Icon name="spa" filled className="text-base text-primary" />
            Bramalea, Brampton · Beauty · Hair · Skin
          </span>
          <p className="text-7xl font-extrabold leading-none tracking-tight text-primary sm:text-8xl">
            404
          </p>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-on-background sm:text-5xl">
            This page has stepped out for a moment
          </h1>
          <p className="text-xl leading-relaxed text-on-surface-variant">
            It looks like the page you were looking for has moved, been renamed,
            or is taking a quiet pause between appointments. Let&apos;s get you
            back to our Brampton studio for threading, waxing, facials, hair and
            makeup.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-4 font-bold text-on-primary shadow-lg shadow-primary/25 transition-all duration-300 hover:scale-[1.03] active:scale-95"
            >
              <Icon name="home" className="text-lg" />
              Return to Homepage
            </Link>
            <Link
              href="/services"
              className="inline-flex items-center gap-2 rounded-full bg-surface-container-lowest px-7 py-4 font-bold text-on-surface shadow-md shadow-primary/15 transition-all duration-300 hover:scale-[1.03] active:scale-95"
            >
              <Icon name="auto_awesome" className="text-lg text-secondary" />
              Browse Services
            </Link>
            <a
              href={`tel:${business.phones[0].tel}`}
              className="inline-flex items-center gap-2 rounded-full bg-tertiary px-7 py-4 font-bold text-on-tertiary shadow-lg shadow-tertiary/20 transition-all duration-300 hover:scale-[1.03] active:scale-95"
            >
              <Icon name="call" className="text-lg" />
              Call {business.phones[0].label}
            </a>
          </div>
        </div>

        <div className="mx-auto mt-14 max-w-5xl">
          <h2 className="mb-6 text-center text-xl font-extrabold text-on-background">
            Explore our most requested rituals
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {quickLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group rounded-lg bg-surface-container-lowest p-6 shadow-lg shadow-primary/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <Icon
                  name={link.icon}
                  filled
                  className="mb-3 text-3xl text-primary"
                />
                <p className="text-xs font-bold uppercase tracking-wider text-secondary">
                  {link.eyebrow}
                </p>
                <h3 className="mt-1 text-lg font-bold text-on-surface">
                  {link.title}
                </h3>
                <p className="mt-1 text-sm text-on-surface-variant">
                  {link.text}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-primary">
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

        <p className="mx-auto mt-12 max-w-xl text-center text-sm text-on-surface-variant">
          Precise work, warm hands, and a room that feels like a pause — just
          not on this URL. {business.address.full}.
        </p>
      </Container>
    </section>
  );
}
