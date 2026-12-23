import Link from "next/link";
import { business, whatsappLink } from "@/content/business";
import Icon from "@/components/ui/Icon";
import HoursCard from "./HoursCard";

export default function BookingCta({
  title = "Book the appointment.",
  text = "Tell us what you are hoping for and we will match you to the right service and the right amount of time. Appointment requests are answered in order, within one business day.",
  service,
}: {
  title?: string;
  text?: string;
  service?: string;
}) {
  const message = service
    ? `Hi Suzy Q's Navi Glow, I would like to book a ${service} appointment.`
    : undefined;

  return (
    <section className="py-20 md:py-24" id="book">
      <div className="mx-auto w-full max-w-[90rem] px-6">
        <div className="rounded-xl bg-primary-fixed p-8 shadow-xl shadow-primary/20 sm:p-12 lg:p-16">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-6">
              <span className="inline-block rounded-full bg-surface-container-lowest px-4 py-1.5 text-sm font-bold text-primary">
                07 — Visit
              </span>
              <h2 className="text-3xl font-extrabold tracking-tight text-on-primary-fixed sm:text-4xl lg:text-5xl">
                {title}
              </h2>
              <p className="text-lg leading-relaxed text-on-primary-fixed-variant">
                {text}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href={`tel:${business.phones[0].tel}`}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-4 font-bold text-on-primary shadow-lg shadow-primary/30 transition-all duration-300 ease-out hover:scale-[1.03] active:scale-95"
                >
                  <Icon name="call" className="text-lg" />
                  Call {business.phones[0].label}
                </a>
                <a
                  href={whatsappLink(message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-surface-container-lowest px-7 py-4 font-bold text-on-surface shadow-md shadow-primary/15 transition-all duration-300 ease-out hover:scale-[1.03] active:scale-95"
                >
                  <Icon name="chat" className="text-lg text-tertiary" />
                  WhatsApp Studio
                </a>
                <Link
                  href="/visit#book-appointment"
                  className="inline-flex items-center gap-2 rounded-full bg-secondary px-7 py-4 font-bold text-on-secondary shadow-md shadow-secondary/25 transition-all duration-300 ease-out hover:scale-[1.03] active:scale-95"
                >
                  <Icon name="calendar_month" className="text-lg" />
                  Book your appointment
                </Link>
              </div>
              <Link
                href="/visit"
                className="inline-flex items-center gap-1 text-sm font-bold text-on-primary-fixed-variant underline decoration-primary/40 underline-offset-4 hover:text-primary"
              >
                All booking details
                <Icon name="arrow_forward" className="text-base" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6">
              <div className="rounded bg-surface-container-lowest p-6 shadow-md shadow-primary/10">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-primary">
                  Studio
                </p>
                <p className="font-bold text-on-surface">
                  {business.address.line1}
                </p>
                <p className="text-sm text-on-surface-variant">
                  {business.address.city}, {business.address.region}{" "}
                  {business.address.postal}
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
              <div className="rounded bg-surface-container-lowest p-6 shadow-md shadow-secondary/10">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-secondary">
                  Contact
                </p>
                <div className="space-y-1.5">
                  {business.phones.map((phone) => (
                    <a
                      key={phone.tel}
                      href={`tel:${phone.tel}`}
                      className="block font-bold text-on-surface transition-colors hover:text-primary"
                    >
                      {phone.label}
                    </a>
                  ))}
                </div>
              </div>
              <HoursCard className="sm:col-span-2" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
