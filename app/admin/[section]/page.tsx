import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import Icon from "@/components/ui/Icon";

const SECTIONS: Record<string, { title: string; note: string }> = {
  homepage: {
    title: "Homepage Content",
    note: "Edit the hero, service menu, studio intro, gallery preview, reviews and FAQ shown on the homepage.",
  },
  services: {
    title: "Services Management",
    note: "Create, edit and retire the 11 salon services, their tags and descriptions.",
  },
  gallery: {
    title: "Gallery & Media Library",
    note: "Upload and organise the studio, hair, makeup and henna imagery.",
  },
  testimonials: {
    title: "Testimonials",
    note: "Approve drafts and curate the seven client stories.",
  },
  faqs: {
    title: "FAQ Management",
    note: "Maintain the six questions shown on the FAQ page and the homepage.",
  },
  about: {
    title: "Studio / About",
    note: "Edit the studio story, stats and philosophy blocks.",
  },
};

export function generateStaticParams() {
  return Object.keys(SECTIONS).map((section) => ({ section }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string }>;
}): Promise<Metadata> {
  const { section } = await params;
  const entry = SECTIONS[section];
  return {
    title: entry ? `Admin · ${entry.title}` : "Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const entry = SECTIONS[section];
  if (!entry) notFound();

  return (
    <AdminShell title={entry.title}>
      <div className="mx-auto max-w-2xl rounded-lg bg-surface-container-lowest p-8 text-center shadow-lg shadow-primary/10 sm:p-12">
        <span className="mb-5 inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary-fixed text-primary">
          <Icon name="construction" filled className="text-3xl" />
        </span>
        <h2 className="mb-2 text-2xl font-extrabold tracking-tight text-on-surface">
          {entry.title}
        </h2>
        <p className="mx-auto mb-6 max-w-md text-sm leading-relaxed text-on-surface-variant">
          {entry.note}
        </p>
        <p className="mx-auto mb-6 max-w-md rounded-full bg-secondary-fixed px-4 py-2 text-xs font-bold text-on-secondary-fixed">
          This screen isn&apos;t built yet
        </p>
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-on-primary shadow-md shadow-primary/25 transition-all duration-200 hover:scale-[1.02]"
        >
          <Icon name="arrow_back" className="text-base" />
          Back to dashboard
        </Link>
      </div>
    </AdminShell>
  );
}
