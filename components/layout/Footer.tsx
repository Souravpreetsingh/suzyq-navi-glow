import Link from "next/link";
import { business } from "@/content/business";
import Icon from "@/components/ui/Icon";

const salonLinks = [
  { label: "Our Studio", href: "/studio" },
  { label: "Gallery", href: "/gallery" },
  { label: "Reviews", href: "/reviews" },
  { label: "FAQ", href: "/faq" },
  { label: "Visit & Book", href: "/visit" },
  { label: "Contact", href: "/contact" },
];

const serviceLinks = [
  { label: "All services", href: "/services" },
  { label: "Threading & waxing", href: "/services/threading" },
  { label: "Facial services", href: "/services/facial-services" },
  { label: "Hair & colour", href: "/services/hair-colour" },
  { label: "Bridal makeup & henna", href: "/services/makeup" },
];

export default function Footer() {
  return (
    <footer className="w-full rounded-t-xl bg-surface-container-low shadow-sm shadow-primary/10">
      <div className="mx-auto w-full max-w-[90rem] px-6 py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="max-w-sm space-y-3">
            <Link href="/" className="text-xl font-bold text-primary">
              {business.name}
            </Link>
            <p className="text-sm leading-relaxed text-on-surface-variant">
              {business.address.full}
            </p>
            <p className="text-xs text-on-surface-variant">
              {business.hoursSummary}
            </p>
            <a
              href={business.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm font-bold text-tertiary hover:underline"
            >
              Get directions
              <Icon name="arrow_outward" className="text-base" />
            </a>
          </div>

          <div>
            <h2 className="mb-4 text-xs font-bold uppercase tracking-wider text-primary">
              Salon
            </h2>
            <ul className="space-y-2 text-sm">
              {salonLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-on-surface-variant transition-all duration-300 hover:scale-105 hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-xs font-bold uppercase tracking-wider text-secondary">
              Services
            </h2>
            <ul className="space-y-2 text-sm">
              {serviceLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-on-surface-variant transition-all duration-300 hover:scale-105 hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-xs font-bold uppercase tracking-wider text-tertiary">
              Connect
            </h2>
            <ul className="space-y-2 text-sm">
              {business.phones.map((phone) => (
                <li key={phone.tel}>
                  <a
                    href={`tel:${phone.tel}`}
                    className="inline-flex items-center gap-2 text-on-surface-variant hover:text-primary"
                  >
                    <Icon name="call" className="text-base" />
                    {phone.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={business.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-on-surface-variant hover:text-primary"
                >
                  <Icon name="chat" className="text-base" />
                  WhatsApp
                </a>
              </li>
              <li>
                <a
                  href={business.instagram.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-on-surface-variant hover:text-primary"
                >
                  <Icon name="photo_camera" className="text-base" />
                  {business.instagram.handle}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-outline-variant/60 pt-6 text-xs text-on-surface-variant sm:flex-row">
          <p>
            © 2026 {business.name}. Brampton, Ontario, Canada.
          </p>
          <p className="flex items-center gap-2">
            <Icon name="spa" className="text-base text-primary" />
            Threading · Waxing · Facials · Nails · Hair · Makeup · Henna
          </p>
        </div>
      </div>
    </footer>
  );
}
