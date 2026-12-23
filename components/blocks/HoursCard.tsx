import { business } from "@/content/business";
import Icon from "@/components/ui/Icon";

const tones = {
  primary: "text-primary",
  secondary: "text-secondary",
  tertiary: "text-tertiary",
} as const;

export default function HoursCard({
  tone = "tertiary",
  className = "",
}: {
  tone?: keyof typeof tones;
  className?: string;
}) {
  return (
    <div
      className={`rounded bg-surface-container-lowest p-6 shadow-md shadow-primary/10 ${className}`}
    >
      <p
        className={`mb-3 text-xs font-bold uppercase tracking-wider ${tones[tone]}`}
      >
        Studio opening hours
      </p>
      <dl className="grid grid-cols-3 gap-4 text-sm">
        {business.hours.map((entry) => (
          <div key={entry.day}>
            <dt className="font-bold text-on-surface">{entry.short}</dt>
            <dd className="text-on-surface-variant">{entry.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
