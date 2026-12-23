import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Image from "next/image";
import Container from "@/components/ui/Container";
import SectionLabel from "@/components/ui/SectionLabel";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import HoursCard from "@/components/blocks/HoursCard";
import { business } from "@/content/business";

export const metadata: Metadata = pageMetadata({
  title: "Our Studio",
  description: "Inside Suzy Q's Navi Glow Salon & Spa at 48 Avondale Blvd in Bramalea, Brampton: calm rooms, honest assessments and unhurried appointments.",
  path: "/studio",
});

const philosophy = [
  {
    icon: "meeting_room",
    title: "Separate rooms, calm pace",
    text: "Threading, waxing and facials in one quiet room; hair and nails in the next.",
    tone: "bg-primary-fixed text-on-primary-fixed",
  },
  {
    icon: "visibility",
    title: "Honest assessment",
    text: "We tell you what will genuinely help your skin, brows or hair today, and what can wait until next time.",
    tone: "bg-secondary-fixed text-on-secondary-fixed",
  },
  {
    icon: "schedule",
    title: "Built-in reset time",
    text: "Every booking includes buffer time between clients to sanitise, reset the room, and keep your visit unhurried.",
    tone: "bg-tertiary-fixed text-on-tertiary-fixed",
  },
];

const process = [
  {
    title: "Consult",
    text: "Ten minutes, no rush. We look at your skin, hair and nails, talk through what you want, and set the plan for today.",
    icon: "forum",
  },
  {
    title: "Ritual",
    text: "The service itself. Warm towels, precise hands, and a room set to keep the light soft and the noise out.",
    icon: "spa",
  },
  {
    title: "Aftercare",
    text: "You leave with a short, realistic routine and a rebooking window. No twelve-step homework, no upsell.",
    icon: "verified",
  },
];

export default function StudioPage() {
  return (
    <>
      <section className="py-16 md:py-20">
        <Container>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <SectionLabel>Bramalea, Brampton · Est. 2019</SectionLabel>
              <h1 className="font-display text-5xl font-extrabold leading-tight tracking-tight text-on-background sm:text-6xl">
                A SPACE CREATED AROUND BEAUTY, CARE AND YOU.
              </h1>
              <p className="max-w-xl text-xl leading-relaxed text-on-surface-variant">
                Suzy Q&apos;s Navi Glow Salon and Spa is a full-service beauty
                house at 48 Avondale Blvd in Bramalea, Brampton. Precise work,
                warm hands, and a room that feels like a pause.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Button href="/visit" icon="arrow_forward">
                  Book Now
                </Button>
                <span className="inline-flex items-center gap-2 rounded-full bg-surface-container-lowest px-4 py-2 text-sm font-medium text-on-surface-variant shadow-sm shadow-primary/10">
                  <Icon name="location_on" className="text-primary" />
                  {business.address.line1} · {business.address.neighbourhood}
                </span>
              </div>
              <div className="flex flex-wrap gap-3 pt-2 text-sm font-bold">
                <span className="rounded-full bg-primary-fixed px-4 py-1.5 text-on-primary-fixed">
                  1:1 Format
                </span>
                <span className="rounded-full bg-secondary-fixed px-4 py-1.5 text-on-secondary-fixed">
                  By appointment
                </span>
                <span className="rounded-full bg-tertiary-fixed px-4 py-1.5 text-on-tertiary-fixed">
                  Walk-ins when free
                </span>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="relative h-[380px] overflow-hidden rounded-lg shadow-xl shadow-primary/20 sm:h-[460px]">
                <Image
                  src="/images/studio-1.jpg"
                  alt="The calm, modern interior of Suzy Q's Navi Glow Salon & Spa in Brampton"
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                  priority
                />
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="pb-16 md:pb-20">
        <Container>
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="relative h-[320px] overflow-hidden rounded-lg shadow-xl shadow-secondary/15 sm:h-[380px]">
                <Image
                  src="/images/studio-2.jpg"
                  alt="A softbox-lit mirror and treatment chair at the salon"
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            </div>
            <div className="space-y-6 lg:col-span-6">
              <SectionLabel tone="secondary">02 — The Studio</SectionLabel>
              <h2 className="text-3xl font-extrabold tracking-tight text-on-background sm:text-4xl">
                Gold light, calm and very good hands.
              </h2>
              <p className="text-lg leading-relaxed text-on-surface-variant">
                We built the studio as the opposite of a rushed salon. Black
                microcement, brushed metal and a mirror lit like a softbox.
                Threading, waxing and facials in one room, hair and nails in the
                next, and enough time between clients to reset properly.
              </p>
              <p className="leading-relaxed text-on-surface-variant">
                Every service starts with a proper look, not a sales pitch. We
                tell you what will help, what can wait, and what to do at home
                between visits. Then we get to work.
              </p>
              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: "Established", value: business.established },
                  { label: "Rituals", value: "11" },
                  { label: "Format", value: "1:1" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded bg-surface-container-low p-4 text-center shadow-sm shadow-primary/10"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-primary">
                      {stat.label}
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-on-surface">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="pb-16 md:pb-20">
        <Container>
          <div className="mb-8 max-w-2xl space-y-2">
            <SectionLabel tone="tertiary">
              Atmosphere &amp; Philosophy
            </SectionLabel>
            <h2 className="text-3xl font-extrabold tracking-tight text-on-background sm:text-4xl">
              A proper look, not a sales pitch.
            </h2>
            <p className="text-on-surface-variant">
              Good light, honest finishes, and enough time between clients so
              your appointment never feels like an assembly line.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {philosophy.map((item) => (
              <div
                key={item.title}
                className="rounded-lg bg-surface-container-lowest p-7 shadow-lg shadow-primary/10"
              >
                <span
                  className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full ${item.tone}`}
                >
                  <Icon name={item.icon} filled />
                </span>
                <h3 className="mb-2 text-lg font-bold text-on-surface">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-on-surface-variant">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="pb-16 md:pb-20">
        <Container>
          <div className="mb-8 max-w-2xl space-y-2">
            <SectionLabel>04 — The Visit</SectionLabel>
            <h2 className="text-3xl font-extrabold tracking-tight text-on-background sm:text-4xl">
              Three unhurried parts.
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {process.map((step, index) => (
              <div
                key={step.title}
                className="rounded-lg bg-surface-container-low p-8 shadow-md shadow-primary/10"
              >
                <span
                  className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full ${
                    index === 0
                      ? "bg-primary-fixed text-on-primary-fixed"
                      : index === 1
                        ? "bg-secondary-fixed text-on-secondary-fixed"
                        : "bg-tertiary-fixed text-on-tertiary-fixed"
                  }`}
                >
                  <Icon name={step.icon} filled />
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

      <section className="pb-20 md:pb-24">
        <Container>
          <div className="rounded-xl bg-primary-fixed p-8 shadow-xl shadow-primary/20 sm:p-12">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <SectionLabel tone="white">Visit the Studio</SectionLabel>
                <h2 className="text-3xl font-extrabold tracking-tight text-on-primary-fixed sm:text-4xl">
                  Book your visit at 48 Avondale Blvd.
                </h2>
                <p className="text-on-primary-fixed-variant">
                  Tell us what you are hoping for and we will match you to the
                  right service and the right amount of time. Appointment
                  requests are answered in order, within one business day.
                </p>
                <div className="flex flex-wrap gap-4 pt-2">
                  <Button href="/visit" icon="arrow_forward">
                    Book Now
                  </Button>
                  <Button
                    href={business.mapsUrl}
                    variant="white"
                    icon="arrow_outward"
                  >
                    Get directions
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6">
                <HoursCard />
                <div className="rounded bg-surface-container-lowest p-6 shadow-md shadow-secondary/10">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-secondary">
                    Direct Line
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
                </div>
                <div className="rounded bg-surface-container-lowest p-6 shadow-md shadow-tertiary/10 sm:col-span-2">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-tertiary">
                    Studio
                  </p>
                  <p className="font-bold text-on-surface">
                    {business.address.full}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
