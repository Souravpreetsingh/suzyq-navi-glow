import Link from "next/link";
import type { Service } from "@/content/services";
import Icon from "@/components/ui/Icon";

const tones = [
  "shadow-primary/10 hover:shadow-primary/20",
  "shadow-secondary/10 hover:shadow-secondary/20",
  "shadow-tertiary/10 hover:shadow-tertiary/20",
];

const badgeTones = [
  "bg-primary-fixed text-on-primary-fixed",
  "bg-secondary-fixed text-on-secondary-fixed",
  "bg-tertiary-fixed text-on-tertiary-fixed",
];

export default function ServiceCard({
  service,
  className = "",
}: {
  service: Service;
  className?: string;
}) {
  const index = (Number(service.number) - 1) % 3;

  return (
    <Link
      href={`/services/${service.slug}`}
      className={`group flex flex-col justify-between rounded bg-surface-container-lowest p-6 shadow-md transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg ${tones[index]} ${className}`}
    >
      <div>
        <div className="mb-4 flex items-center justify-between gap-3">
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${badgeTones[index]}`}
          >
            {service.number}
          </span>
          <span className="rounded-full bg-surface-container px-3 py-1 text-xs font-medium text-on-surface-variant">
            {service.tag}
          </span>
        </div>
        <h3 className="mb-2 text-xl font-bold text-on-surface">
          {service.name}
        </h3>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          {service.intro}
        </p>
      </div>
      <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-primary">
        Explore
        <Icon
          name="arrow_forward"
          className="text-base transition-transform duration-300 group-hover:translate-x-1"
        />
      </span>
    </Link>
  );
}
