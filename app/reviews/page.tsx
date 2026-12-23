import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Container from "@/components/ui/Container";
import SectionLabel from "@/components/ui/SectionLabel";
import Icon from "@/components/ui/Icon";
import ReviewCarousel from "@/components/blocks/ReviewCarousel";
import BookingCta from "@/components/blocks/BookingCta";
import PlasmaRing from "@/components/blocks/PlasmaRing";
import { reviews } from "@/content/reviews";
import { business } from "@/content/business";

export const metadata: Metadata = pageMetadata({
  title: "Customer Reviews",
  description: "Real words from clients of Suzy Q's Navi Glow Salon & Spa in Brampton on threading, waxing, facials, nails, hair and bridal work.",
  path: "/reviews",
});

export default function ReviewsPage() {
  return (
    <>
      <section className="py-16 md:py-20">
        <Container>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <SectionLabel tone="secondary">05 — In Their Words</SectionLabel>
              <h1 className="font-display text-5xl font-extrabold leading-tight tracking-tight text-on-background sm:text-6xl">
                Notes from the chair.
              </h1>
              <p className="max-w-2xl text-xl leading-relaxed text-on-surface-variant">
                Real words from clients who visit our Bramalea studio in
                Brampton for threading, waxing, facials, nails, hair and bridal
                work. Precise work, warm hands, and a room that feels like a
                pause.
              </p>
              <div className="flex flex-wrap gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-primary-fixed px-4 py-2 text-sm font-bold text-on-primary-fixed">
                  <Icon name="verified" filled className="text-base" />7
                  verified client stories
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-surface-container-lowest px-4 py-2 text-sm font-medium text-on-surface-variant shadow-sm shadow-primary/10">
                  <Icon name="location_on" className="text-base text-primary" />
                  Brampton, Ontario
                </span>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="h-[360px] sm:h-[440px] lg:h-[520px]">
                <PlasmaRing
                  background="transparent"
                  scale={60}
                  style={{ minWidth: 0, minHeight: 0 }}
                />
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="pb-16 md:pb-20">
        <Container>
          <div className="mb-10 grid grid-cols-1 items-end gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <SectionLabel>Featured Client Note</SectionLabel>
              <h2 className="text-2xl font-extrabold text-on-background sm:text-3xl">
                Gold light, calm and very good hands.
              </h2>
              <p className="text-on-surface-variant">
                Browse all seven testimonials.
              </p>
            </div>
          </div>
          <ReviewCarousel reviews={reviews} />
        </Container>
      </section>

      <section className="pb-16 md:pb-20">
        <Container>
          <div className="mb-8 max-w-xl space-y-2">
            <SectionLabel tone="tertiary">All Client Stories</SectionLabel>
            <h2 className="text-2xl font-extrabold text-on-background sm:text-3xl">
              Honest finishes, unhurried care.
            </h2>
            <p className="text-on-surface-variant">
              Every note below is shared directly from clients who visited
              Suzy Q&apos;s Navi Glow Salon &amp; Spa in Brampton.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((review) => (
              <figure
                key={review.author}
                className="flex flex-col rounded-lg bg-surface-container-lowest p-7 shadow-lg shadow-primary/10"
              >
                <span className="mb-3 inline-flex w-fit items-center gap-2 rounded-full bg-secondary-fixed px-3 py-1 text-xs font-bold text-on-secondary-fixed">
                  {review.service}
                </span>
                <blockquote className="flex-1 text-sm leading-relaxed text-on-surface-variant">
                  &ldquo;{review.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-5 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-fixed text-sm font-bold text-on-primary-fixed">
                    {review.initials}
                  </span>
                  <span className="font-bold text-primary">
                    {review.author}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="mt-8 inline-flex items-center gap-2 rounded-full bg-surface-container-low px-5 py-3 text-sm font-medium text-on-surface-variant">
            <Icon name="location_on" className="text-primary" />
            {business.address.full} · {business.instagram.handle}
          </p>
        </Container>
      </section>

      <BookingCta />
    </>
  );
}
