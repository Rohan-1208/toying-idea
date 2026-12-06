import { useState } from "react";

export function FAQAccordion({ items }: { items: Array<{ q: string; a: string }> }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((item, i) => {
        const on = open === i;
        return (
          <div key={item.q}>
            <button
              type="button"
              className="flex w-full items-center justify-between gap-6 py-5 text-left"
              aria-expanded={on}
              onClick={() => setOpen(on ? null : i)}
            >
              <span className="font-medium text-ink">{item.q}</span>
              <span className="text-muted" aria-hidden>
                {on ? "–" : "+"}
              </span>
            </button>
            {on ? <p className="max-w-2xl pb-5 text-sm leading-relaxed text-muted">{item.a}</p> : null}
          </div>
        );
      })}
    </div>
  );
}
