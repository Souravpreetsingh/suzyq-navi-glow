import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Container from "@/components/ui/Container";
import SectionLabel from "@/components/ui/SectionLabel";
import Icon from "@/components/ui/Icon";
import GalleryGrid from "@/components/blocks/GalleryGrid";
import BookingCta from "@/components/blocks/BookingCta";
import { galleryItems } from "@/content/gallery";
import { business } from "@/content/business";

export const metadata: Metadata = pageMetadata({
  title: "Gallery",
  description: "A look inside recent appointments at Suzy Q's Navi Glow in Brampton: editorial makeup, hair and colour, bridal henna, and the studio itself.",
  path: "/gallery",
});

export default function GalleryPage() {
  return (
    <>
      <section className="py-16 md:py-20">
        <Container>
          <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl space-y-3">
              <SectionLabel>03 — The Work</SectionLabel>
              <h1 className="font-display text-5xl font-extrabold leading-tight tracking-tight text-on-background sm:text-6xl">
                Gold light, real skin.
              </h1>
              <p className="text-xl leading-relaxed text-on-surface-variant">
                A look inside recent appointments. Good light, honest finishes,
                and work we are happy to sign. From editorial metallic eyes and
                bridal henna to lived-in hair colour and our calm Bramalea
                studio.
              </p>
            </div>
            <div className="flex flex-col gap-2 text-sm">
              <span className="inline-flex items-center gap-2 font-medium text-on-surface-variant">
                <Icon name="location_on" className="text-primary" />
                {business.address.line1}, {business.address.city}
              </span>
              <span className="inline-flex items-center gap-2 font-medium text-on-surface-variant">
                <Icon name="photo_camera" className="text-secondary" />
                {business.instagram.handle}
              </span>
            </div>
          </div>

          <GalleryGrid items={galleryItems} />
        </Container>
      </section>

      <BookingCta
        title="Book the appointment."
        text="Tell us what you are hoping for and we will match you to the right service and the right amount of time. Appointment requests are answered in order, within one business day."
      />
    </>
  );
}
