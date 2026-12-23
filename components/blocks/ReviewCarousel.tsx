"use client";

import { useState } from "react";
import type { Review } from "@/content/reviews";
import Icon from "@/components/ui/Icon";

export default function ReviewCarousel({ reviews }: { reviews: Review[] }) {
  const [index, setIndex] = useState(0);
  const review = reviews[index];

  const go = (direction: number) =>
    setIndex((current) => (current + direction + reviews.length) % reviews.length);

  return (
    <div>
      <div className="mb-8 flex items-center justify-end gap-3">
        <button
          type="button"
          aria-label="Previous review"
          onClick={() => go(-1)}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-container-lowest text-on-surface shadow-md shadow-primary/15 transition-all hover:bg-primary hover:text-on-primary active:scale-95"
        >
          <Icon name="arrow_back" />
        </button>
        <span className="rounded-full bg-primary-fixed px-4 py-1.5 text-sm font-bold text-on-primary-fixed">
          {String(index + 1).padStart(2, "0")}/{String(reviews.length).padStart(2, "0")}
        </span>
        <button
          type="button"
          aria-label="Next review"
          onClick={() => go(1)}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-container-lowest text-on-surface shadow-md shadow-primary/15 transition-all hover:bg-primary hover:text-on-primary active:scale-95"
        >
          <Icon name="arrow_forward" />
        </button>
      </div>

      <div
        aria-live="polite"
        className="rounded-lg bg-surface-container-lowest p-8 shadow-xl shadow-primary/15 sm:p-12"
      >
        <Icon
          name="format_quote"
          filled
          className="mb-4 text-4xl text-primary"
        />
        <blockquote className="mb-6 text-2xl font-bold leading-snug text-on-surface sm:text-3xl">
          &ldquo;{review.quote}&rdquo;
        </blockquote>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-lg font-bold text-primary">
            {review.author}
          </span>
          <span className="text-outline">·</span>
          <span className="rounded-full bg-secondary-fixed px-3 py-1 text-xs font-bold text-on-secondary-fixed">
            {review.service}
          </span>
        </div>
      </div>
    </div>
  );
}
