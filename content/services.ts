export type ServiceGroupId = "skin" | "hair" | "artistry";

export type Highlight = {
  icon: string;
  title: string;
  text: string;
};

export type Service = {
  slug: string;
  number: string;
  name: string;
  tag: string;
  group: ServiceGroupId;
  heroTitle: string;
  intro: string;
  image: string;
  imageAlt: string;
  highlights: Highlight[];
  process?: { title: string; text: string }[];
  prep?: string[];
  note?: { quote: string; author: string; service: string };
  related: string[];
  whatsappMessage: string;
};

export const serviceGroups: {
  id: ServiceGroupId;
  label: string;
  range: string;
  heading: string;
  blurb: string;
}[] = [
  {
    id: "skin",
    label: "Brows, Skin & Body",
    range: "01–05",
    heading: "Precision care & quiet reset",
    blurb:
      "Walk-in threading and waxing welcome when the chair is free; facials and massage by appointment.",
  },
  {
    id: "hair",
    label: "Hair Studio",
    range: "06–08",
    heading: "Cut, texture & colour",
    blurb:
      "Every chemical and colour service begins with a consultation and a look at your hair's history.",
  },
  {
    id: "artistry",
    label: "Artistry & Events",
    range: "09–11",
    heading: "Bridal, events & finishing touches",
    blurb:
      "On-location makeup available across Brampton, Mississauga and the GTA.",
  },
];

export const services: Service[] = [
  {
    slug: "threading",
    number: "01",
    name: "Threading",
    tag: "Brows · face",
    group: "skin",
    heroTitle: "Precision Threading for Brows & Face.",
    intro:
      "Brows, upper lip, chin or full face, shaped with thread and finished with a light wax. Precise lines, calm hands, and a shape that suits your face.",
    image: "/images/threading-1.jpg",
    imageAlt:
      "Threading appointment shaping a client's brows in the salon studio",
    highlights: [
      {
        icon: "calendar_month",
        title: "Grow for 2–3 weeks",
        text: "Let your brows and facial hair grow for two to three weeks before your visit so there is enough length for the thread to catch cleanly.",
      },
      {
        icon: "spa",
        title: "Pause actives 48h prior",
        text: "Skip retinol, exfoliating acids and strong scrubs for 48 hours before your appointment to keep your skin barrier calm and comfortable.",
      },
      {
        icon: "content_cut",
        title: "Avoid plucking in between",
        text: "Avoid tweezing or plucking between appointments so your natural brow arch stays balanced and consistent from visit to visit.",
      },
    ],
    related: ["waxing", "facial-services", "makeup"],
    whatsappMessage:
      "Hi Suzy Q's Navi Glow, I would like to book a Threading appointment.",
  },
  {
    slug: "waxing",
    number: "02",
    name: "Waxing",
    tag: "Full body",
    group: "skin",
    heroTitle: "Calm, thorough waxing with a cooling finish.",
    intro:
      "Full body waxing with warm wax and a cooling finish. Legs, arms, underarms, bikini and back, with post-care to keep skin calm.",
    image: "/images/waxing-1.jpg",
    imageAlt: "Warm wax and cooling finish during a waxing appointment",
    highlights: [
      {
        icon: "arrow_back_ios_new",
        title: "Full Body & Targeted Areas",
        text: "Book a single area or combine areas for a full-body session. We work at a steady, comfortable pace with warm wax suited to your skin.",
      },
      {
        icon: "ac_unit",
        title: "Warm Wax & Cooling Finish",
        text: "Each session finishes with a cooling application and simple post-care guidance so your skin stays calm, smooth and comfortable after you leave.",
      },
      {
        icon: "schedule",
        title: "Walk-ins & Appointments",
        text: "Walk-in threading and waxing are welcome when the chair is free. For guaranteed timing, especially on weekends, call or message ahead.",
      },
    ],
    note: {
      quote:
        "Quick, clean and about as painless as waxing gets. Everything is explained first and the room is spotless.",
      author: "Aisha R.",
      service: "Waxing",
    },
    related: ["threading", "facial-services", "relaxing-massage"],
    whatsappMessage:
      "Hi Suzy Q's Navi Glow Salon & Spa, I would like to book a waxing appointment.",
  },
  {
    slug: "facial-services",
    number: "03",
    name: "Facial Services",
    tag: "Custom · by skin",
    group: "skin",
    heroTitle: "Facial Services for a proper reset.",
    intro:
      "Cleanse, exfoliation, massage and a mask chosen for your skin that day. For congestion, dullness, dryness or simply a proper reset.",
    image: "/images/facial-services-1.jpg",
    imageAlt: "A facial treatment with a custom mask in a calm treatment room",
    highlights: [
      {
        icon: "water_drop",
        title: "01. Cleanse",
        text: "A thorough, gentle cleanse to remove surface buildup and prepare your skin barrier without stripping moisture.",
      },
      {
        icon: "grain",
        title: "02. Exfoliation",
        text: "Targeted exfoliation chosen for your skin's tolerance that day to clear congestion and brighten dullness.",
      },
      {
        icon: "self_improvement",
        title: "03. Massage",
        text: "Slow, steady facial massage to ease tension, boost circulation and leave your skin feeling visibly rested.",
      },
      {
        icon: "face_retouching_natural",
        title: "04. Custom Mask",
        text: "A finishing mask selected for hydration, calming or clarity so you leave with balanced, glowing skin.",
      },
    ],
    prep: [
      "Come with clean skin if you can so we can begin your assessment right away.",
      "Pause retinols and exfoliating acids for 48 hours before your appointment.",
      "Arrive five minutes early so your treatment starts on time and unhurried.",
      "We review your skin and adjust the facial in a short consultation before starting.",
    ],
    related: ["threading", "relaxing-massage", "manicure-pedicure"],
    whatsappMessage:
      "Hi Suzy Q's Navi Glow, I would like to book a Facial Service.",
  },
  {
    slug: "manicure-pedicure",
    number: "04",
    name: "Manicure & Pedicure",
    tag: "Hands · feet",
    group: "skin",
    heroTitle: "Manicure & Pedicure",
    intro:
      "Manicure and pedicure with shaping, cuticle care and a polish of your choice. Booked together or on their own.",
    image: "/images/manicure-pedicure-1.jpg",
    imageAlt: "Neat manicure with shaped nails and cuticle care",
    highlights: [
      {
        icon: "content_cut",
        title: "Shaping & Cuticle Care",
        text: "Clean, even nail shaping and careful cuticle work with zero rushing, so your hands and feet feel neat and refreshed.",
      },
      {
        icon: "palette",
        title: "Polish of Your Choice",
        text: "Finish with the shade you love, applied with steady hands for a smooth, even coat that lasts.",
      },
      {
        icon: "event_available",
        title: "Together or Solo",
        text: "Booked together for a full reset, or on their own when you just need hands or feet refreshed.",
      },
    ],
    note: {
      quote:
        "Best manicure I have had in Brampton. Neat cuticles, no rushing, and the polish still looked fresh two weeks later.",
      author: "Priya M.",
      service: "Mani & pedi",
    },
    related: ["waxing", "relaxing-massage", "henna"],
    whatsappMessage:
      "Hi Suzy Q's Navi Glow Salon & Spa, I would like to book a Manicure & Pedicure.",
  },
  {
    slug: "relaxing-massage",
    number: "05",
    name: "Relaxing Massage",
    tag: "Relaxation",
    group: "skin",
    heroTitle: "Quiet warmth for head, neck & shoulders.",
    intro:
      "Slow, unhurried massage for the head, neck, shoulders and back. Warm oil, steady pressure, and a room kept quiet.",
    image: "/images/relaxing-massage-1.jpg",
    imageAlt: "Warm oil and a quiet massage room",
    highlights: [
      {
        icon: "forum",
        title: "Consult",
        text: "Ten minutes, no rush. We talk through pressure and focus areas and set the plan for today.",
      },
      {
        icon: "self_improvement",
        title: "Ritual",
        text: "Warm oil, steady pressure, and a room set to keep the light soft and the noise out.",
      },
      {
        icon: "wb_twilight",
        title: "Aftercare",
        text: "You leave with a short, realistic routine and a rebooking window. No twelve-step homework, no upsell.",
      },
    ],
    related: ["facial-services", "manicure-pedicure", "hair-styling"],
    whatsappMessage:
      "Hi Suzy Q's Navi Glow, I would like to book a Relaxing Massage.",
  },
  {
    slug: "hair-styling",
    number: "06",
    name: "Hair Styling",
    tag: "Cut · style · all hair types",
    group: "hair",
    heroTitle: "Hair Styling & Blowouts",
    intro:
      "Haircuts including layering, feathering, short, medium and long lengths, for all hair types. Blowouts and styling for the day, plus wash and blow-dry for special occasions. Clean shapes and a finish you can repeat at home, with an honest note on upkeep.",
    image: "/images/hair-styling-1.jpg",
    imageAlt: "Blowout styling with a clean, layered shape",
    highlights: [
      {
        icon: "content_cut",
        title: "Layering & Feathering",
        text: "Precision haircuts for short, medium and long lengths across all hair types, designed to grow out cleanly.",
      },
      {
        icon: "air",
        title: "Blowouts & Occasions",
        text: "Bouncy blowouts and styling for the day, plus wash and blow-dry for weddings, evenings and special events.",
      },
      {
        icon: "auto_awesome",
        title: "Repeatable at Home",
        text: "We show you how to keep the shape between visits, with a straightforward note on upkeep and no twelve-step homework.",
      },
    ],
    note: {
      quote:
        "A haircut that actually works with my hair. They listened, cut it dry, and showed me how to keep the shape at home.",
      author: "Navdeep B.",
      service: "Haircut & styling",
    },
    related: ["hair-colour", "perming-straightening", "makeup"],
    whatsappMessage:
      "Hi Suzy Q's Navi Glow Salon & Spa, I would like to book a Hair Styling appointment.",
  },
  {
    slug: "perming-straightening",
    number: "07",
    name: "Perming & Straightening",
    tag: "Perm · straighten",
    group: "hair",
    heroTitle: "Perming & Straightening",
    intro:
      "Perming for curls and waves, or straightening for a smooth, sleek finish, suited to your hair type. Every chemical service starts with a consultation and a look at your hair's history.",
    image: "/images/perming-straightening-1.jpg",
    imageAlt: "Soft curls and sleek straight texture after a chemical service",
    highlights: [
      {
        icon: "waves",
        title: "Perming for Curls & Waves",
        text: "Whether you want soft, natural movement or defined, bouncy curls, we select rod sizes and solution strengths suited to your hair's texture and elasticity.",
      },
      {
        icon: "straighten",
        title: "Straightening for a Sleek Finish",
        text: "Designed to smooth frizz, soften stubborn texture and leave your hair sleek and manageable. We assess your hair's history first so the finish stays healthy.",
      },
    ],
    process: [
      {
        title: "Consult",
        text: "Ten minutes, no rush. We look at your hair's history, talk through what you want, and set the plan for today.",
      },
      {
        title: "Ritual",
        text: "The service itself. Warm towels, precise hands, and a room set to keep the light soft and the noise out.",
      },
      {
        title: "Aftercare",
        text: "You leave with a short, realistic routine and a rebooking window. No twelve-step homework, no upsell.",
      },
    ],
    related: ["hair-styling", "hair-colour", "relaxing-massage"],
    whatsappMessage:
      "Hi Suzy Q's Navi Glow, I would like to book a Perming or Straightening consultation.",
  },
  {
    slug: "hair-colour",
    number: "08",
    name: "Hair Colour",
    tag: "Colour · gloss",
    group: "hair",
    heroTitle: "Luminous tone, custom to your hair.",
    intro:
      "Global colour, highlights or a gloss to refresh tone. Every colour starts with a consultation, and a patch test 48 hours before a first visit.",
    image: "/images/hair-colour-1.jpg",
    imageAlt: "Dimensional hair colour with a glossy finish",
    highlights: [
      {
        icon: "photo_filter",
        title: "Dimensional Highlights",
        text: "Soft ribbons of light blended for a natural grow-out.",
      },
      {
        icon: "palette",
        title: "Global Colour",
        text: "Root-to-tip richness and even coverage.",
      },
      {
        icon: "auto_awesome",
        title: "Tone & Gloss Refresh",
        text: "Neutralise brassiness and boost shine.",
      },
    ],
    process: [
      {
        title: "Consultation",
        text: "We look at your hair's history, texture and tone, talk through what you want, and confirm the service and timing when we book you in.",
      },
      {
        title: "48-Hour Patch Test",
        text: "Every first-time colour visit includes a quick patch test 48 hours beforehand so your scalp stays comfortable and safe.",
      },
      {
        title: "Colour & Aftercare",
        text: "Unhurried application, a calming wash, and a simple, realistic upkeep plan so your tone stays fresh between visits.",
      },
    ],
    note: {
      quote:
        "I asked for a colour that would grow out kindly and that is exactly what I got. Four weeks on, the tone still looks fresh.",
      author: "Jasmine R.",
      service: "Hair colour",
    },
    related: ["hair-styling", "perming-straightening", "makeup"],
    whatsappMessage:
      "Hi Suzy Q's Navi Glow, I'd like to book a Hair Colour consultation.",
  },
  {
    slug: "makeup",
    number: "09",
    name: "Makeup",
    tag: "Events · bridal",
    group: "artistry",
    heroTitle: "Skin-first makeup for weddings, events & evenings.",
    intro:
      "Makeup for weddings, events and evenings. A skin-first base, a look that photographs well, and a touch-up plan for the day.",
    image: "/images/makeup-1.jpg",
    imageAlt: "Bridal soft-glam makeup with a luminous skin-first base",
    highlights: [
      {
        icon: "favorite",
        title: "Bridal Bookings",
        text: "Bridal makeup, trial and henna, planned for the full day. A skin-first base that stays comfortable from morning ceremonies through evening receptions.",
      },
      {
        icon: "location_on",
        title: "On-Location Across the GTA",
        text: "On-location makeup is available across Brampton, Mississauga and the Greater Toronto Area, with travel quoted separately when you book.",
      },
      {
        icon: "flare",
        title: "Photographs Cleanly",
        text: "A finish that reads well in flash and daylight, with a touch-up kit for bridal bookings.",
      },
    ],
    process: [
      {
        title: "Consult",
        text: "Ten minutes, no rush. We look at your skin, talk through your outfit, lighting and the finish you want, and set the plan for today.",
      },
      {
        title: "Ritual",
        text: "Skin-first prep, seamless complexion work, and precise eye and lip detail in a calm room lit like a softbox.",
      },
      {
        title: "Touch-Up Plan",
        text: "You leave with a clear touch-up plan for the day, and for bridal bookings a curated touch-up kit to keep your look fresh.",
      },
    ],
    note: {
      quote:
        "They did my makeup and henna for the wedding. Both held through a long day, and the photos still look like me.",
      author: "Simran D.",
      service: "Bridal makeup & henna",
    },
    related: ["henna", "hair-styling", "threading"],
    whatsappMessage:
      "Hi Suzy Q's Navi Glow, I'd like to book a makeup appointment.",
  },
  {
    slug: "henna",
    number: "10",
    name: "Henna",
    tag: "Bridal · party",
    group: "artistry",
    heroTitle: "Henna artistry, drawn by hand and set to last.",
    intro:
      "Bridal and party henna, drawn by hand. Traditional motifs or something modern, placed where you want it and set to last.",
    image: "/images/henna-1.jpg",
    imageAlt: "Intricate hand-drawn henna motifs on hands",
    highlights: [
      {
        icon: "brush",
        title: "Full Bridal Motifs",
        text: "Intricate traditional paisleys, florals and custom storytelling elements extending from fingertips to forearms, planned in a short consultation.",
      },
      {
        icon: "eco",
        title: "Contemporary & Botanical",
        text: "Clean negative space, delicate finger accents and airy floral vines for guests, engagements and everyday celebrations.",
      },
      {
        icon: "blur_circular",
        title: "Mandalas & Wrist Cuffs",
        text: "Balanced geometric mandalas and bracelet-style wrist cuffs that photograph beautifully and dry cleanly.",
      },
      {
        icon: "verified",
        title: "Rich Stain & Aftercare",
        text: "We guide you on drying, sealing and water-free hours so your stain develops into a deep, even tone.",
      },
    ],
    process: [
      {
        title: "Consult",
        text: "We review your inspiration, placement preferences and event timeline so the design and drying window work seamlessly.",
      },
      {
        title: "Draw",
        text: "Unhurried, hand-drawn application in a calm room. Crisp lines, balanced spacing and steady hands from start to finish.",
      },
      {
        title: "Set & Stain",
        text: "Simple, realistic aftercare instructions to protect the paste and deepen the stain over the next 24 to 48 hours.",
      },
    ],
    related: ["makeup", "manicure-pedicure", "threading"],
    whatsappMessage:
      "Hi Suzy Q's Navi Glow, I would like to book a Henna appointment.",
  },
  {
    slug: "ear-piercing",
    number: "11",
    name: "Ear Piercing",
    tag: "Ears · piercing",
    group: "artistry",
    heroTitle: "Ear Piercing",
    intro:
      "Clean, careful ear piercing with simple aftercare guidance. Tell us the style and placement you have in mind when you book.",
    image: "/images/ear-piercing-1.jpg",
    imageAlt: "Ear piercing with careful placement and aftercare guidance",
    highlights: [
      {
        icon: "chat_bubble",
        title: "Style & Placement",
        text: "Share the style and placement you have in mind when you book, and we review everything together before we begin.",
      },
      {
        icon: "verified",
        title: "Clean & Careful",
        text: "Unhurried, precise work in a calm room with softbox lighting and enough time between clients to reset properly.",
      },
      {
        icon: "spa",
        title: "Simple Guidance",
        text: "You leave with simple aftercare guidance and a clear plan. No twelve-step homework, no upsell.",
      },
    ],
    related: ["threading", "facial-services", "makeup"],
    whatsappMessage:
      "Hi Suzy Q's Navi Glow Salon & Spa, I would like to book an ear piercing appointment.",
  },
];

export function getService(slug: string) {
  return services.find((service) => service.slug === slug);
}

export function getRelatedServices(service: Service) {
  return service.related
    .map((slug) => getService(slug))
    .filter((related): related is Service => Boolean(related));
}
