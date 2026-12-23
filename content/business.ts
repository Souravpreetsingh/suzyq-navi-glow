export const business = {
  name: "Suzy Q's Navi Glow Salon & Spa",
  shortName: "Suzy Q's",
  tagline:
    "Threading, waxing, facials and hair in Bramalea, Brampton. Booking recommended.",
  description:
    "Suzy Q's Navi Glow Salon & Spa is a full-service beauty house in Brampton for threading, waxing, facials, nails, massage, hair and makeup. Precise work, warm hands, and a room that feels like a pause.",
  address: {
    line1: "48 Avondale Blvd",
    city: "Brampton",
    region: "ON",
    postal: "L6T 1H3",
    country: "Canada",
    full: "48 Avondale Blvd, Brampton, ON L6T 1H3, Canada",
    neighbourhood: "Bramalea",
  },
  phones: [
    { label: "(437) 991-7595", tel: "+14379917595" },
    { label: "(289) 752-7894", tel: "+12897527894" },
  ],
  whatsapp: "https://wa.me/14379917595",
  instagram: {
    handle: "@naviglowstudio",
    url: "https://www.instagram.com/naviglowstudio",
  },
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=48+Avondale+Blvd+Brampton+ON+L6T+1H3",
  hours: [
    { day: "Monday", short: "Mon", value: "Closed", closed: true },
    { day: "Tuesday – Saturday", short: "Tue–Sat", value: "10 AM – 8 PM" },
    { day: "Sunday", short: "Sun", value: "10 AM – 6 PM" },
  ],
  hoursSummary: "Mon: Closed · Tue–Sat: 10 AM – 8 PM · Sun: 10 AM – 6 PM",
  established: "2019",
} as const;

export function whatsappLink(message?: string) {
  if (!message) return business.whatsapp;
  return `${business.whatsapp}?text=${encodeURIComponent(message)}`;
}
