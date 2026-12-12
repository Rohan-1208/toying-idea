import { useState } from "react";

export function FAQAccordion({ items }: { items: Array<{ q: string; a: string }> }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="grid gap-2">
      {items.map((item, i) => {
        const on = open === i;
        return (
          <div key={item.q} className={`rounded-[18px] transition-colors ${on ? "bg-elevated shadow-[0_8px_24px_-14px_rgba(31,26,23,0.3)]" : "bg-cream-200"}`}>
            <button
              type="button"
              className="flex w-full items-center justify-between gap-6 px-5 py-4 text-left"
              aria-expanded={on}
              onClick={() => setOpen(on ? null : i)}
            >
              <span className="font-display text-[1.05rem] font-medium text-ink">{item.q}</span>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full transition-transform duration-300 ${on ? "rotate-45 bg-clay text-[#1f1a17]" : "bg-elevated text-ink"}`} aria-hidden>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </span>
            </button>
            {on ? <p className="max-w-2xl px-5 pb-5 text-sm leading-relaxed text-muted sm:text-[15px]">{item.a}</p> : null}
          </div>
        );
      })}
    </div>
  );
}
