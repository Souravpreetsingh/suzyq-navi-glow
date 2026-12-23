"use client";

import { useState } from "react";
import type { Faq } from "@/content/faqs";
import Icon from "@/components/ui/Icon";

export default function FaqAccordion({
  items,
  defaultOpen = 0,
}: {
  items: Faq[];
  defaultOpen?: number;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(defaultOpen);

  return (
    <div className="space-y-4">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div
            key={item.question}
            className="rounded bg-surface-container-lowest p-6 shadow-md shadow-primary/10"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`faq-panel-${index}`}
              id={`faq-button-${index}`}
              onClick={() => setOpenIndex(isOpen ? null : index)}
              className="flex w-full items-center justify-between gap-4 text-left text-lg font-bold text-on-surface"
            >
              <span>{item.question}</span>
              <Icon
                name="expand_more"
                className={`shrink-0 text-primary transition-transform duration-300 ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            <div
              id={`faq-panel-${index}`}
              role="region"
              aria-labelledby={`faq-button-${index}`}
              hidden={!isOpen}
              className="mt-3 text-sm leading-relaxed text-on-surface-variant"
            >
              {item.answer}
            </div>
          </div>
        );
      })}
    </div>
  );
}
