"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  galleryCategories,
  type GalleryItem,
} from "@/content/gallery";
import Icon from "@/components/ui/Icon";

type Filter = "All" | (typeof galleryCategories)[number];

export default function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const [filter, setFilter] = useState<Filter>("All");
  const [lightbox, setLightbox] = useState<number | null>(null);

  const visible =
    filter === "All" ? items : items.filter((item) => item.category === filter);

  const active = lightbox !== null ? visible[lightbox] : null;

  useEffect(() => {
    if (active === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightbox(null);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [active]);

  return (
    <div>
      <div className="mb-10 flex flex-wrap gap-3">
        {(["All", ...galleryCategories] as Filter[]).map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => {
              setFilter(category);
              setLightbox(null);
            }}
            aria-pressed={filter === category}
            className={`rounded-full px-5 py-2.5 text-sm font-bold transition-all duration-300 ${
              filter === category
                ? "bg-primary text-on-primary shadow-lg shadow-primary/25"
                : "bg-surface-container-lowest text-on-surface-variant shadow-md shadow-primary/10 hover:text-primary"
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((item, index) => (
          <button
            key={item.src}
            type="button"
            onClick={() => setLightbox(index)}
            className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-surface-container-lowest text-left shadow-lg shadow-primary/15"
          >
            <Image
              src={item.src}
              alt={item.alt}
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
            <span className="absolute bottom-3 left-3 rounded-full bg-surface/90 px-3 py-1.5 text-xs font-bold text-on-surface backdrop-blur-md">
              {item.title}
            </span>
            <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 text-on-surface shadow-sm backdrop-blur-md">
              <Icon name="zoom_in" className="text-lg" />
            </span>
          </button>
        ))}
      </div>

      {active ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={active.title}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-on-surface/60 p-4 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative w-full max-w-3xl rounded-lg bg-surface p-4 shadow-2xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close gallery image"
              onClick={() => setLightbox(null)}
              className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-lowest text-on-surface shadow-md"
            >
              <Icon name="close" />
            </button>
            <div className="relative aspect-[4/3] overflow-hidden rounded">
              <Image
                src={active.src}
                alt={active.alt}
                fill
                sizes="(min-width: 768px) 768px, 100vw"
                className="object-cover"
              />
            </div>
            <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  {active.category}
                </p>
                <h3 className="text-lg font-bold text-on-surface">
                  {active.title}
                </h3>
                <p className="text-sm text-on-surface-variant">{active.note}</p>
              </div>
              <Link
                href="/visit"
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-on-primary shadow-md shadow-primary/25"
              >
                Book this look
                <Icon name="arrow_forward" className="text-base" />
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
