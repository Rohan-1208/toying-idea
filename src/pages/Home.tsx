import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { Product } from "../lib/types";
import { loadCatalog } from "../lib/catalog";
import { ProductCard, ProductGridSkeleton, PRODUCT_GRID } from "../components/ProductCard";
import { ProductImage } from "../components/ProductImage";
import { FAQAccordion } from "../components/FAQAccordion";
import { TrustStrip } from "../components/TrustStrip";
import { HomeReviews } from "../components/HomeReviews";
import { formatINR } from "../lib/format";
import { CATALOG_CATEGORIES, categoryCount, getCategory, productHasPhoto, productMatchesCategory, startingPrice } from "../lib/categories";
import { shuffle, visitSeed } from "../lib/shuffle";
import { SITE } from "../lib/site";
import { useDeviceProfile } from "../hooks/useDeviceProfile";

const FAQ = [
  {
    q: "How does payment work?",
    a: "Cash on delivery across India. You pay the courier when your print arrives — nothing is charged online at checkout.",
  },
  {
    q: "What does shipping cost?",
    a: `Shipping is ₹${SITE.shippingFee} nationwide. It’s free when your order is ₹${SITE.freeShippingAt.toLocaleString("en-IN")} or more.`,
  },
  {
    q: "Can I change the colour, size, or add a name?",
    a: "Often yes. Tell us the product and what you want different. We’ll confirm it’s possible and send a quote before anything is printed — nothing custom goes on the printer until you approve.",
  },
  {
    q: "I have an idea that isn’t in the shop. What next?",
    a: "Open Custom orders, share a description, sketch, or file link, plus quantity and colour notes. We reply with a quote and timeline. You approve first; then we print and ship.",
  },
  {
    q: "Will it look exactly like the photo?",
    a: "The listing photo is the piece we make. Small shifts in colour or finish can happen between screen and real life — that’s normal with 3D prints.",
  },
  {
    q: "How do I track my order?",
    a: "Use Track an order with your order number (from the confirmation email) and either the email or phone you used at checkout. Both are required so only you can open it.",
  },
  {
    q: "What if it arrives damaged?",
    a: `Message us from Contact with your order number and a clear photo of the damage. We’ll help sort a replacement or next step — write to ${SITE.email} if you prefer email.`,
  },
];

// A "wide" drop spans the whole row as a banner; the rest sit in cards below it.
const DROPS: { src: string; cat: string; product: string; title: string; alt: string; wide?: boolean }[] = [
  { src: "/campaigns/lighter-collection.jpg", cat: "keychains-charms", product: "lighter-collection", title: "The lighter collection", alt: "Lighter sleeves: black skull, white skull, three wise monkeys, pink floral, Hello Kitty and wavy orange.", wide: true },
  { src: "/campaigns/couple-keyrings.jpg", cat: "keychains-charms", product: "couple-keyring-collection", title: "Couple keyrings", alt: "Matching keyring pairs: yin-yang cats, bunnies, brick heart, pixel heart and heart with key." },
  { src: "/campaigns/f1-2026-products.jpg", cat: "f1-motorsport", product: "f1-collection", title: "The 2026 F1 drop", alt: "F1 logo stand, 2026 track map board, F1 keyrings and coasters." },
  { src: "/campaigns/valentines-products.jpg", cat: "festive-seasonal", product: "valentines-collection", title: "Valentine's gifts", alt: "Hugging couple sculpture, rose, heart robots, pixel heart keyring and I-love-you card." },
];

const STEPS = [
  { title: "Tell us the idea", body: "A description, a sketch or a file link, plus quantity and colours." },
  { title: "Get a quote", body: "We reply with the price and timeline. Nothing prints yet." },
  { title: "Approve, we make it", body: "Say yes and we make it, then ship it to your door." },
];

const BROWSE = CATALOG_CATEGORIES.filter((c) => !c.page);
const FAN = ["-rotate-6 translate-y-6", "z-10 -translate-y-2", "rotate-6 translate-y-8"];
const FAN_TINT = ["bg-tint-gold", "bg-tint-teal", "bg-cream-50"];

function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden className={className}>
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A toy brick drawn like the logo's: flat colour, ink outline, studs on top. */
function Brick({ color, studs = 2, className = "" }: { color: string; studs?: number; className?: string }) {
  const w = studs === 1 ? 60 : 120;
  const xs = studs === 1 ? [16] : [18, 66];
  return (
    <svg viewBox={`0 0 ${w} 84`} className={className} aria-hidden>
      {xs.map((x) => (
        <rect key={x} x={x} y="4" width={w === 60 ? 28 : 36} height="18" rx="5" fill={color} stroke="#1f1a17" strokeWidth="3" />
      ))}
      <rect x="2" y="18" width={w - 4} height="62" rx="10" fill={color} stroke="#1f1a17" strokeWidth="3" />
    </svg>
  );
}

function SectionHead({ title, sub, link }: { title: string; sub?: string; link?: { to: string; label: string } }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 md:mb-8">
      <div className="max-w-2xl">
        <h2 className="text-balance font-display text-[2rem] font-semibold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[2.6rem]">{title}</h2>
        {sub ? <p className="mt-2 text-base leading-relaxed text-muted">{sub}</p> : null}
      </div>
      {link ? (
        <Link to={link.to} className="group inline-flex items-center gap-1.5 rounded-full bg-cream-200 px-4 py-2 text-sm font-semibold text-ink hover:bg-ink hover:text-cream">
          {link.label}
          <Arrow className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      ) : null}
    </div>
  );
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [seed] = useState(() => visitSeed());
  const [tab, setTab] = useState("all");

  useEffect(() => {
    let active = true;
    loadCatalog()
      .then((res) => active && setProducts(res.items || []))
      .catch((e) => active && setError(e instanceof Error ? e.message : "Could not load the shop"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const shoppable = useMemo(() => products.filter(productHasPhoto), [products]);
  // A fresh random mix on every refresh.
  const mixed = useMemo(() => shuffle(shoppable, seed), [shoppable, seed]);
  // The hero cards move along the mix every few seconds; the rest of the mix rides the strip.
  const [turn, setTurn] = useState(0);
  const [paused, setPaused] = useState(false);
  const { reducedMotion } = useDeviceProfile();
  useEffect(() => {
    if (reducedMotion || paused || mixed.length < 12) return;
    const id = window.setInterval(() => !document.hidden && setTurn((t) => t + 1), 4500);
    return () => window.clearInterval(id);
  }, [reducedMotion, paused, mixed.length]);
  const pool = Math.min(9, mixed.length);
  const fan = pool ? [0, 1, 2].map((i) => mixed[(turn * 3 + i) % pool]) : [];
  const strip = mixed.slice(pool, pool + 16);
  const tabCat = BROWSE.find((c) => c.id === tab);
  const grid = useMemo(
    () => (tabCat ? mixed.filter((p) => productMatchesCategory(p, tabCat)) : mixed.slice(strip.length + pool)).slice(0, 8),
    [mixed, tabCat, strip.length, pool]
  );

  return (
    <div className="space-y-16 md:space-y-24">
      {/* Hero: the brand's orange brick, real pieces from the shelf, and the logo's toy bricks. */}
      <section className="wave-b relative overflow-hidden bg-clay text-[#1f1a17]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-8 pt-10 sm:px-5 md:grid-cols-[1.05fr_1fr] md:px-8 md:pb-10 md:pt-14">
          <div>
            <h1 className="text-balance font-display text-[clamp(2.7rem,6.4vw,5.4rem)] font-bold leading-[0.95] tracking-[-0.025em]">
              Toys and gifts, made just for you.
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-[#3a2416]">
              Figurines, keyrings, F1 pieces and desk friends, made to order in {SITE.madeIn}. Pay cash when it arrives.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/shop"
                className="group inline-flex items-center gap-2 rounded-full bg-[#1f1a17] px-7 py-4 text-base font-semibold text-[#fff8ef] shadow-[0_10px_24px_-10px_rgba(31,26,23,0.6)] transition-transform hover:-translate-y-0.5"
              >
                {products.length ? `Shop ${products.length} pieces` : "Shop the shelf"}
                <Arrow className="transition-transform group-hover:translate-x-1" />
              </Link>
              <Link to="/pyot" className="inline-flex items-center rounded-full bg-[#fff8ef]/90 px-6 py-4 text-base font-semibold text-[#1f1a17] hover:bg-[#fff8ef]">
                Start a custom order
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-2 text-sm font-semibold">
              {BROWSE.slice(0, 4).map((c) => (
                <Link key={c.id} to={c.href} className="rounded-full border-2 border-[#1f1a17]/15 px-3.5 py-1.5 text-[#1f1a17] transition-colors hover:border-[#1f1a17] hover:bg-[#1f1a17] hover:text-[#fff8ef]">
                  {c.label}
                </Link>
              ))}
            </div>
            <p className="mt-5 text-sm font-medium text-[#3a2416]">
              Free shipping over {formatINR(SITE.freeShippingAt)} · otherwise {formatINR(SITE.shippingFee)}
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-[22rem] sm:max-w-lg lg:max-w-[34rem]" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            <Brick color="#FFD52E" className="ti-bob absolute -left-6 -top-4 w-24 -rotate-12 sm:-left-10 sm:w-32" />
            <Brick color="#28C6D8" className="ti-bob absolute -bottom-6 left-[38%] w-28 rotate-6 [animation-delay:-2s] sm:w-36" />
            <Brick color="#FFF8EF" studs={1} className="ti-bob absolute -right-3 top-[42%] w-14 rotate-12 [animation-delay:-4s] sm:-right-8 sm:w-20" />
            <div className="relative grid grid-cols-3 items-start px-3 pb-10 pt-6 sm:px-0 sm:pb-14">
              {(fan.length ? fan : [null, null, null]).map((p, i) => (
                <div key={p?.slug || i} className={`relative -mx-2 transition-transform duration-500 hover:z-20 hover:-translate-y-3 hover:rotate-0 sm:-mx-3 ${FAN[i]}`}>
                  {p ? (
                    <Link
                      to={`/product/${p.slug}`}
                      className={`block animate-scale-in rounded-[22px] p-2 shadow-[0_18px_40px_-16px_rgba(31,26,23,0.55)] ${FAN_TINT[i]}`}
                      style={{ animationDelay: `${i * 90}ms` }}
                    >
                      <div className="aspect-[3/4] overflow-hidden rounded-[14px] bg-elevated">
                        <ProductImage product={p} width={420} priority fit="cover" rounded="rounded-none" className="h-full w-full object-cover" />
                      </div>
                      <p className="truncate px-1 pt-2 font-display text-sm font-medium text-ink">{p.name}</p>
                      <p className="px-1 pb-0.5 font-display text-sm font-semibold tabular-nums text-ink">{formatINR(p.price)}</p>
                    </Link>
                  ) : (
                    <div className={`animate-pulse rounded-[22px] p-2 ${FAN_TINT[i]}`}>
                      <div className="aspect-[3/4] rounded-[14px] bg-black/5" />
                      <div className="h-12" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* A slow conveyor of real pieces along the bottom of the hero. */}
        {strip.length ? (
          <div className="relative overflow-hidden pb-6 pt-2 md:pb-8">
            <div className="ti-marquee ti-marquee-pause gap-3" style={{ animationDuration: "70s" }}>
              {[0, 1].map((copy) => (
                <div key={copy} className="flex gap-3 pr-3" aria-hidden={copy === 1}>
                  {strip.map((p) => (
                    <Link
                      key={p.slug + copy}
                      to={`/product/${p.slug}`}
                      tabIndex={copy === 1 ? -1 : undefined}
                      className="flex shrink-0 items-center gap-2.5 rounded-full bg-[#fff8ef] py-1.5 pl-1.5 pr-4 shadow-[0_8px_20px_-12px_rgba(31,26,23,0.5)] transition-transform hover:-translate-y-0.5"
                    >
                      <span className="h-10 w-10 overflow-hidden rounded-full bg-[#f6ecdf]">
                        <ProductImage product={p} width={96} rounded="rounded-none" className="h-full w-full object-cover" />
                      </span>
                      <span className="max-w-[11rem] truncate text-sm font-semibold text-[#1f1a17]">{p.name}</span>
                      <span className="font-display text-sm font-semibold tabular-nums text-[#c2410c]">{formatINR(p.price)}</span>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* Round category chips. */}
      <section className="mx-auto max-w-7xl px-4 sm:px-5 md:px-8">
        <SectionHead title="Shop by category" link={{ to: "/collections", label: "All collections" }} />
        <div className="rail -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-3 sm:gap-6 lg:mx-0 lg:grid lg:grid-cols-7 lg:overflow-visible lg:px-0">
          {CATALOG_CATEGORIES.map((cat, i) => {
            const from = cat.page ? null : startingPrice(products, cat);
            return (
              <Link key={cat.id} to={cat.href} className="group flex w-28 shrink-0 snap-start flex-col items-center text-center sm:w-32 lg:w-auto">
                <span className={`block aspect-square w-full overflow-hidden rounded-full p-1.5 transition-transform duration-300 group-hover:-translate-y-1 ${["bg-tint-gold", "bg-tint-teal", "bg-tint-clay"][i % 3]}`}>
                  <img src={cat.cover} alt="" width={240} height={240} loading="lazy" decoding="async" className="h-full w-full rounded-full object-cover transition-transform duration-500 group-hover:scale-105" />
                </span>
                <span className="mt-3 font-display text-base font-semibold leading-tight text-ink group-hover:text-clay">{cat.label}</span>
                <span className="mt-0.5 text-xs tabular-nums text-muted">{from != null ? `From ${formatINR(from)}` : cat.page ? "Quoted for you" : "\u00a0"}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Tabbed product mix. */}
      <section className="mx-auto max-w-7xl px-4 sm:px-5 md:px-8">
        <SectionHead
          title="Picked from the shelf"
          sub="A new mix from the shelf every time you visit."
          link={{ to: tabCat ? tabCat.href : "/shop", label: tabCat ? `All ${tabCat.label.toLowerCase()}` : "Shop everything" }}
        />
        <div role="tablist" aria-label="Filter by category" className="rail -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ id: "all", label: "All" }, ...BROWSE].map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={tab === c.id}
              onClick={() => setTab(c.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                tab === c.id ? "bg-ink text-cream" : "bg-cream-200 text-ink hover:bg-tint-gold"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : grid.length ? (
          <div className={PRODUCT_GRID}>
            {grid.map((p, i) => (
              <ProductCard key={p.slug} product={p} priority={i < 4} />
            ))}
          </div>
        ) : (
          <p className="rounded-[22px] bg-cream-200 p-8 text-center text-muted" role="status">
            {error || "Nothing here yet. Try another category."}
          </p>
        )}
      </section>

      {/* Current drops: the campaign artwork, as real banners. */}
      <section className="mx-auto max-w-7xl px-4 sm:px-5 md:px-8">
        <SectionHead title="On the shelf right now" sub="Our current drops." />
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {DROPS.map((d) => {
            const cat = getCategory(d.cat);
            // A drop can point at one product (its pieces and prices) or at a whole collection.
            const item = d.product ? products.find((p) => p.slug === d.product) : undefined;
            const prices = (item?.variants || []).map((v) => v.price.amount);
            const designs = item?.customizations?.find((f) => f.type === "choice")?.options?.length || 0;
            const meta = item
              ? designs > 1
                ? `${designs} designs · ${formatINR(item.price)}`
                : prices.length > 1
                ? `${prices.length} options · from ${formatINR(Math.min(...prices))}`
                : formatINR(item.price)
              : cat
                ? `${categoryCount(products, cat)} pieces · from ${formatINR(startingPrice(products, cat) ?? 0)}`
                : "";
            const href = d.product ? `/product/${d.product}` : cat?.href || "/shop";
            return (
              <Link key={d.src} to={href} className={`group block overflow-hidden rounded-[22px] bg-cream-200 ${d.wide ? "sm:col-span-2 lg:col-span-3" : ""}`}>
                <div className={`relative overflow-hidden ${d.wide ? "aspect-[16/10] sm:aspect-[21/9]" : "aspect-[5/4]"}`}>
                  <img
                    src={d.src}
                    alt={d.alt}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-ink group-hover:text-clay">{d.title}</h3>
                    {products.length && meta ? <p className="text-sm tabular-nums text-muted">{meta}</p> : null}
                  </div>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-cream transition-transform group-hover:translate-x-1">
                    <Arrow />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Custom orders: how it works. */}
      <section className="mx-auto max-w-7xl px-4 sm:px-5 md:px-8">
        <div className="grid overflow-hidden rounded-[28px] bg-tint-teal md:grid-cols-[1.2fr_1fr]">
          <div className="p-6 sm:p-10 md:p-12">
            <h2 className="text-balance font-display text-[2rem] font-semibold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[2.6rem]">
              Got an idea that isn’t in the shop?
            </h2>
            <p className="mt-3 max-w-md text-base leading-relaxed text-muted">
              Names, colours, a bigger size, or something brand new. We print one-offs and small batches.
            </p>
            <ol className="mt-8 grid gap-4">
              {STEPS.map((step, i) => (
                <li key={step.title} className="flex gap-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teal font-display text-lg font-bold text-[#1f1a17]">{i + 1}</span>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-ink">{step.title}</h3>
                    <p className="text-sm leading-relaxed text-muted">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link
              to="/pyot"
              className="group mt-8 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-semibold text-cream transition-transform hover:-translate-y-0.5"
            >
              Start a custom order
              <Arrow className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <img src="/categories/cover-pyot.jpg" alt="Unpainted figurines ready to be coloured in" loading="lazy" decoding="async" className="h-64 w-full object-cover md:h-full" />
        </div>
      </section>

      <TrustStrip />

      <HomeReviews products={products} />

      <section className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-5 md:grid-cols-[1fr_1.6fr] md:gap-12 md:px-8">
        <div>
          <h2 className="font-display text-[2rem] font-semibold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[2.6rem]">Questions, answered</h2>
          <p className="mt-3 max-w-xs text-base leading-relaxed text-muted">
            Still stuck?{" "}
            <Link to="/contact" className="font-semibold text-ink underline decoration-clay decoration-2 underline-offset-4 hover:text-clay">
              Message us
            </Link>
            .
          </p>
        </div>
        <FAQAccordion items={FAQ} />
      </section>
    </div>
  );
}
