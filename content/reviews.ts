export type Review = {
  quote: string;
  author: string;
  service: string;
  initials: string;
};

export const reviews: Review[] = [
  {
    quote:
      "I came in for threading and left booked for a facial. My brows finally look like mine, and the room is calm enough to fall asleep in.",
    author: "Amrit K.",
    service: "Threading & facial",
    initials: "AK",
  },
  {
    quote:
      "I asked for a colour that would grow out kindly and that is exactly what I got. Four weeks on, the tone still looks fresh.",
    author: "Jasmine R.",
    service: "Hair colour",
    initials: "JR",
  },
  {
    quote:
      "They did my makeup and henna for the wedding. Both held through a long day, and the photos still look like me.",
    author: "Simran D.",
    service: "Bridal makeup & henna",
    initials: "SD",
  },
  {
    quote:
      "Best manicure I have had in Brampton. Neat cuticles, no rushing, and the polish still looked fresh two weeks later.",
    author: "Priya M.",
    service: "Mani & pedi",
    initials: "PM",
  },
  {
    quote:
      "My skin had been congested for months. One facial here and the difference was obvious by the next morning. I have been back twice since.",
    author: "Harleen S.",
    service: "Facial services",
    initials: "HS",
  },
  {
    quote:
      "A haircut that actually works with my hair. They listened, cut it dry, and showed me how to keep the shape at home.",
    author: "Navdeep B.",
    service: "Haircut & styling",
    initials: "NB",
  },
  {
    quote:
      "Quick, clean and about as painless as waxing gets. Everything is explained first and the room is spotless.",
    author: "Aisha R.",
    service: "Waxing",
    initials: "AR",
  },
];
