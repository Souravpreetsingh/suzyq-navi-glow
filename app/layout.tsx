import type { Metadata } from "next";
import { DM_Sans, Playfair_Display } from "next/font/google";
import "./globals.css";
import SiteChrome from "@/components/layout/SiteChrome";
import JsonLd from "@/components/seo/JsonLd";
import { business } from "@/content/business";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const SEO_DESCRIPTION =
  "Full-service salon & spa in Brampton: threading, waxing, facials, nails, massage, hair, makeup and bridal. Precise work, warm hands.";

export const metadata: Metadata = {
  metadataBase: new URL("https://suzyqsnaviglowsalonandspa.ca"),
  title: {
    default: "Suzy Q's Navi Glow Salon & Spa | Brampton, Ontario",
    template: "%s | Suzy Q's Navi Glow Salon & Spa",
  },
  description: SEO_DESCRIPTION,
  keywords: [
    "salon Brampton",
    "threading Brampton",
    "waxing Brampton",
    "facial Brampton",
    "manicure pedicure Brampton",
    "hair salon Brampton",
    "bridal makeup Brampton",
    "henna Brampton",
    "ear piercing Brampton",
    "Bramalea salon",
  ],
  openGraph: {
    type: "website",
    locale: "en_CA",
    url: "https://suzyqsnaviglowsalonandspa.ca",
    siteName: business.name,
    title: "Suzy Q's Navi Glow Salon & Spa | Brampton, Ontario",
    description: SEO_DESCRIPTION,
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Suzy Q's Navi Glow Salon & Spa, Brampton, Ontario",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Suzy Q's Navi Glow Salon & Spa | Brampton, Ontario",
    description: SEO_DESCRIPTION,
    images: ["/og-image.jpg"],
  },
};

const businessSchema = {
  "@context": "https://schema.org",
  "@type": "HairSalon",
  name: business.name,
  description: business.description,
  url: "https://suzyqsnaviglowsalonandspa.ca",
  telephone: business.phones[0].tel,
  image: "https://suzyqsnaviglowsalonandspa.ca/images/home-1.jpg",
  priceRange: "$$",
  address: {
    "@type": "PostalAddress",
    streetAddress: business.address.line1,
    addressLocality: business.address.city,
    addressRegion: business.address.region,
    postalCode: business.address.postal,
    addressCountry: "CA",
  },
  areaServed: ["Brampton", "Mississauga", "Greater Toronto Area"],
  sameAs: [business.instagram.url],
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "10:00",
      closes: "20:00",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Sunday",
      opens: "10:00",
      closes: "18:00",
    },
  ],
  contactPoint: business.phones.map((phone) => ({
    "@type": "ContactPoint",
    telephone: phone.tel,
    contactType: "reservations",
    areaServed: "CA",
    availableLanguage: "English",
  })),
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Salon & spa services",
    itemListElement: [
      "Threading",
      "Waxing",
      "Facial services",
      "Manicure & pedicure",
      "Relaxing massage",
      "Hair styling",
      "Perming & straightening",
      "Hair colour",
      "Makeup",
      "Henna",
      "Ear piercing",
    ].map((name) => ({
      "@type": "Offer",
      itemOffered: { "@type": "Service", name },
    })),
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${dmSans.variable} ${playfair.variable} scroll-smooth`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('sq-theme');var d=t?t==='dark':window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.classList.add('dark');}catch(e){}})();`,
          }}
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
        />
      </head>
      <body className="bg-background text-on-background font-body antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 focus:font-bold focus:text-on-primary"
        >
          Skip to content
        </a>
        <SiteChrome>{children}</SiteChrome>
        <JsonLd data={businessSchema} />
      </body>
    </html>
  );
}
