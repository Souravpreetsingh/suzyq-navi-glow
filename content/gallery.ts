export type GalleryCategory = "Editorial Makeup" | "Hair & Colour" | "Henna" | "Studio";

export type GalleryItem = {
  src: string;
  alt: string;
  category: GalleryCategory;
  title: string;
  note: string;
};

export const galleryCategories: GalleryCategory[] = [
  "Editorial Makeup",
  "Hair & Colour",
  "Henna",
  "Studio",
];

export const galleryItems: GalleryItem[] = [
  {
    src: "/images/gallery-1.jpg",
    alt: "Editorial makeup with a metallic eye and glowing skin at the Brampton studio",
    category: "Editorial Makeup",
    title: "Editorial makeup · metallic eye",
    note: "Skin-first base with warm metallic shimmer, designed to photograph effortlessly.",
  },
  {
    src: "/images/gallery-2.jpg",
    alt: "The interior of Suzy Q's Navi Glow Salon & Spa with softbox-lit mirrors",
    category: "Studio",
    title: "The studio, Avondale Boulevard",
    note: "Softbox-lit mirrors and calm, unhurried rooms.",
  },
  {
    src: "/images/gallery-3.jpg",
    alt: "Dimensional hair gloss and blowout waves",
    category: "Hair & Colour",
    title: "Dimensional gloss & blowout",
    note: "Colour that grows out kindly.",
  },
  {
    src: "/images/gallery-4.jpg",
    alt: "Bridal and party henna drawn by hand",
    category: "Henna",
    title: "Bridal & party henna",
    note: "Drawn by hand, set to last.",
  },
  {
    src: "/images/gallery-5.jpg",
    alt: "Bridal soft-glam makeup with defined brows",
    category: "Editorial Makeup",
    title: "Bridal soft-glam & brows",
    note: "Luminous finish with a touch-up plan for the day.",
  },
  {
    src: "/images/gallery-6.jpg",
    alt: "Layered haircut with feathered ends",
    category: "Hair & Colour",
    title: "Layered cut & feathering",
    note: "Clean shapes for all hair types.",
  },
];
