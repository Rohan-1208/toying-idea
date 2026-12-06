import { useEffect, useRef, useState } from "react";
import { Button } from "../components/ui";
import { SITE } from "../lib/site";

function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.18, rootMargin: "0px 0px -8% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`about-reveal ${on ? "is-in" : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

const STEPS = [
  {
    n: "01",
    title: "Designed to hold",
    body: "Forms start as something you want on a desk or in a hand — joints that flex, edges that catch light, scale that feels intentional.",
  },
  {
    n: "02",
    title: "Printed when you order",
    body: "No dusty warehouse shelf. Your piece starts after you buy, so the finish stays consistent with what we quote.",
  },
  {
    n: "03",
    title: "Finished like a keepable",
    body: "Cleanup, fit checks, and a last pass so it looks display-ready — not like it just left a print bed.",
  },
  {
    n: "04",
    title: "Shipped across India",
    body: `Packed to arrive intact. Cash on delivery. Shipping ₹${SITE.shippingFee}, free over ₹${SITE.freeShippingAt.toLocaleString("en-IN")}.`,
  },
];

const BELIEFS = [
  {
    title: "Keepable, not disposable",
    body: "Toys and desk pieces should feel worth keeping — weight, snap, surface. The small details that make an object feel real.",
  },
  {
    title: "Personal beats mass",
    body: "A colour change, a name on the base, or a one-off idea for one person beats a million identical SKUs. That’s why custom orders exist.",
  },
  {
    title: "You approve first",
    body: "For anything custom, we quote the look and price before it prints. Nothing goes on the printer until you say yes.",
  },
];

export default function About() {
  return (
    <div>
      <section className="border-b border-line bg-wash-clay">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-5 sm:py-20 md:px-8 md:py-28">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-clay-deep">Our story</p>
          <h1 className="mt-5 max-w-3xl font-card text-[2.75rem] font-semibold leading-[0.95] tracking-tightish text-ink sm:text-5xl md:text-7xl">
            Small objects. Made for someone.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Toying Idea prints figurines, keyrings, desk pieces, and gifts to order in India — finished with care, paid when they arrive.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button to="/shop" variant="dark">
              Shop the collection
            </Button>
            <Button to="/pyot" variant="secondary">
              Start a custom order
            </Button>
          </div>
        </div>
      </section>

      <section className="bg-wash-mix px-4 py-16 sm:px-5 md:px-8 md:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-[1.05fr_0.95fr] md:items-end md:gap-16">
          <Reveal>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-teal-deep">Why we exist</p>
            <h2 className="mt-4 font-card text-3xl font-semibold leading-[1.02] tracking-tightish text-ink sm:text-4xl md:text-5xl">
              We wanted toys that feel made — not massed.
            </h2>
          </Reveal>
          <Reveal delay={100}>
            <p className="text-base leading-relaxed text-muted sm:text-lg">
              3D printing can make objects that feel precious: the snap of a flexi joint, the crispness of a track map, the weight of a piece that belongs on a shelf.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
              Toying Idea is that workshop turned outward. Pick something from the collection, or tell us the thing you wish existed — we quote custom work before it prints.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="border-y border-line bg-wash-gold px-4 py-16 sm:px-5 md:px-8 md:py-24">
        <div className="mx-auto max-w-7xl">
          <Reveal>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-clay-deep">How we make</p>
            <h2 className="mt-4 max-w-2xl font-card text-3xl font-semibold tracking-tightish text-ink sm:text-4xl md:text-5xl">
              From first layer to your door.
            </h2>
          </Reveal>

          <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <li key={step.n}>
                <Reveal delay={i * 80}>
                  <div className="h-full rounded-3xl border border-line bg-elevated p-5">
                    <span className="font-display text-sm font-bold tracking-[0.16em] text-clay">{step.n}</span>
                    <h3 className="mt-3 font-display text-xl font-semibold text-ink">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{step.body}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-wash-teal px-4 py-16 sm:px-5 md:px-8 md:py-24">
        <div className="mx-auto max-w-7xl">
          <Reveal>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-teal-deep">What we believe</p>
            <h2 className="mt-4 font-card text-3xl font-semibold tracking-tightish text-ink sm:text-4xl md:text-5xl">
              Three ideas we don’t bend.
            </h2>
          </Reveal>

          <div className="mt-12 space-y-0 rounded-3xl border border-line bg-elevated px-5 sm:px-8">
            {BELIEFS.map((b, i) => (
              <Reveal key={b.title} delay={i * 70}>
                <div
                  className={`grid gap-3 py-8 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-12 md:py-10 ${
                    i > 0 ? "border-t border-line" : ""
                  }`}
                >
                  <h3 className="font-display text-2xl font-semibold tracking-tightish text-ink">{b.title}</h3>
                  <p className="text-base leading-relaxed text-muted">{b.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-wash-clay px-4 py-16 sm:px-5 md:px-8 md:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <Reveal>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-clay-deep">{SITE.name}</p>
            <h2 className="mt-5 font-card text-3xl font-semibold leading-[1.02] tracking-tightish text-ink sm:text-4xl md:text-5xl">
              Pick a piece — or invent one.
            </h2>
            <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-muted">
              Browse what’s ready to order, or send a custom idea. Either way, it’s made for you.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Button to="/shop" variant="dark" size="lg">
                Browse the shop
              </Button>
              <Button to="/pyot" variant="secondary" size="lg">
                Custom order
              </Button>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
