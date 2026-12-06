import { TRUST } from "../lib/site";

export function TrustStrip({ tone = "light" }: { tone?: "light" | "dark" }) {
  void tone;
  return (
    <section className="border-y border-line bg-wash-mix text-ink" aria-label="Why shop with us">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-4 gap-y-6 px-4 py-7 sm:px-5 md:grid-cols-4 md:gap-6 md:px-8 md:py-10">
        {TRUST.map((item) => (
          <div key={item.title} className="min-w-0">
            <h3 className="font-card text-lg font-semibold tracking-wide text-clay sm:text-xl">{item.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">{item.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
