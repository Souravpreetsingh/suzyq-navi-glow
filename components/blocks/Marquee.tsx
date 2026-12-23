const items = [
  "Threading",
  "Waxing",
  "Facials",
  "Mani & Pedi",
  "Massage",
  "Hair Styling",
  "Hair Colour",
  "Makeup",
  "Henna",
  "Ear Piercing",
];

export default function Marquee() {
  const row = [...items, ...items];
  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden bg-primary-fixed py-3.5 shadow-sm shadow-primary/10"
    >
      <div className="flex w-max animate-marquee items-center gap-8 text-sm font-bold tracking-wide text-on-primary-fixed">
        {row.map((item, index) => (
          <span key={`${item}-${index}`} className="flex items-center gap-8">
            {item}
            <span>·</span>
          </span>
        ))}
      </div>
    </div>
  );
}
