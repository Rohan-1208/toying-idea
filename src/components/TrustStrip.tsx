import { TRUST } from "../lib/site";

const ICONS = [
  // Made to order: a printer nozzle laying a line.
  <path key="a" d="M8 3h8v5l-2 3h-4L8 8V3Zm4 8v3M5 20h14M7 17h10" />,
  // Cash on delivery: a note.
  <g key="b"><rect x="3" y="6" width="18" height="12" rx="2.5" /><circle cx="12" cy="12" r="2.5" /></g>,
  // Shipping: a parcel.
  <g key="c"><path d="M4 8l8-4 8 4v8l-8 4-8-4V8Z" /><path d="M4 8l8 4 8-4M12 12v8" /></g>,
  // Approve: a check in a circle.
  <g key="d"><circle cx="12" cy="12" r="8.5" /><path d="m8.5 12.2 2.4 2.3 4.6-4.8" /></g>,
];

/** The four shop promises, each with its own drawn icon. */
export function TrustStrip() {
  return (
    <section aria-label="Why shop with us" className="mx-auto max-w-7xl px-4 sm:px-5 md:px-8">
      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {TRUST.map((item, i) => (
          <li key={item.title} className="flex items-start gap-3.5 rounded-[22px] bg-cream-200 p-4 sm:p-5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold text-[#1f1a17]">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {ICONS[i]}
              </svg>
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-lg font-semibold leading-tight text-ink">{item.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{item.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
