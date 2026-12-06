import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { Product } from "../lib/types";
import { loadCatalog } from "../lib/catalog";
import { ProductCard } from "../components/ProductCard";
import { ProductImage } from "../components/ProductImage";
import { FAQAccordion } from "../components/FAQAccordion";
import { TrustStrip } from "../components/TrustStrip";
import { Button } from "../components/ui";
import { CampaignHero } from "../components/CampaignHero";
import { HomeReviews } from "../components/HomeReviews";
import { formatINR } from "../lib/format";
import { useCart } from "../context/CartContext";
import {
  CATALOG_CATEGORIES,
  productHasPhoto,
  productMatchesCategory,
  startingPrice,
  type CatalogCategory,
} from "../lib/categories";
import { shuffle, visitSeed } from "../lib/shuffle";
import { SITE } from "../lib/site";

const TICKER = ["Figurines, keyrings, and gifts", "Paint it yourself", "Cash on delivery", "Ships across India"];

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

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState("");
  const [seed] = useState(() => visitSeed());

  useEffect(() => {
    let active = true;
    loadCatalog()
      .then((res) => {
        if (active) setProducts(res.items || []);
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Could not load the shop");
      });
    return () => {
      active = false;
    };
  }, []);

  const shoppable = useMemo(() => products.filter(productHasPhoto), [products]);

  /** Fresh mix every browser visit (session seed). */
  const featured = useMemo(() => shuffle(shoppable, seed).slice(0, 8), [shoppable, seed]);

  const bestsellers = useMemo(() => shuffle(shoppable, seed ^ 0x9e3779b9).slice(0, 8), [shoppable, seed]);

  return (
    <div>
      <CampaignHero />
      <TrustStrip />

      <div className="overflow-hidden border-b border-line bg-wash-gold py-3.5" aria-hidden>
        <div className="ti-marquee gap-10 font-display text-xs font-semibold uppercase tracking-[0.16em] text-muted">
          {[0, 1].map((copy) => (
            <span key={copy} className="flex gap-10">
              {TICKER.map((line) => (
                <span key={line + copy} className="flex items-center gap-10">
                  {line}
                  <span className="text-base text-clay">✳</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <section className="bg-wash-clay">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-5 md:px-8 md:py-10">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 className="font-card text-[1.65rem] font-medium tracking-[-0.04em] text-ink sm:text-3xl md:text-4xl">
              Shop by category.
            </h2>
            <Link
              to="/collections"
              className="shrink-0 text-xs font-medium text-ink underline decoration-gold decoration-2 underline-offset-4 hover:text-clay sm:text-sm"
            >
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-7">
            {CATALOG_CATEGORIES.map((cat, index) => {
              const withPhoto = products.filter((p) => p.thumbnail || p.images?.[0]);
              const product =
                withPhoto.find((p) => productMatchesCategory(p, cat)) || withPhoto[index % Math.max(withPhoto.length, 1)];
              const from = startingPrice(products, cat);
              const designed = Boolean(cat.cover);
              return (
                <Link key={cat.id} to={cat.href} className="group min-w-0">
                  <div className={`relative aspect-[5/4] overflow-hidden rounded-2xl sm:aspect-[4/3] ${cat.well}`}>
                    {cat.cover ? (
                      <img
                        src={cat.cover}
                        alt={cat.label}
                        width={640}
                        height={480}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    ) : product ? (
                      <ProductImage
                        product={product}
                        width={480}
                        rounded="rounded-none"
                        className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    ) : null}
                    {!designed ? (
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-2.5 pb-2 pt-8">
                        <h3 className="font-display text-sm font-medium leading-tight tracking-[-0.02em] text-white">
                          {cat.label}
                        </h3>
                        <p className="mt-0.5 line-clamp-1 text-[11px] leading-snug text-white/85">
                          {from != null ? `From ${formatINR(from)}` : cat.short}
                        </p>
                      </div>
                    ) : (
                      <span className="sr-only">
                        {cat.label}
                        {from != null ? ` — From ${formatINR(from)}` : ""}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-wash-gold py-10 md:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-5 md:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-clay-deep">Best sellers</p>
              <h2 className="mt-3 font-card text-[2rem] font-semibold tracking-[-0.05em] text-ink sm:text-4xl md:text-5xl">
                What people open first.
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
                Favourites from the catalog — featured pieces and ones with real reviews.
              </p>
            </div>
            <Link to="/shop" className="border-b border-line pb-1 text-sm font-semibold text-ink hover:border-clay hover:text-clay">
              Explore everything
            </Link>
          </div>
          {bestsellers.length === 0 ? (
            <p className="text-sm text-muted" role="status">
              {error || "Pieces will show up here as soon as the shop loads."}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4">
              {bestsellers.map((p, i) => (
                <ProductCard key={p.slug} product={p} priority={i < 4} />
              ))}
            </div>
          )}
        </div>
      </section>

      <CategoryStage products={products} fallback={featured} emptyLabel={error} />

      <HomeReviews products={products} />

      <section className="bg-wash-teal">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-5 md:px-8 md:py-14">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-deep">Good to know</p>
          <h2 className="mt-3 font-card text-[2rem] font-semibold tracking-[-0.05em] text-ink sm:text-4xl">Questions, answered.</h2>
          <div className="mt-6">
            <FAQAccordion items={FAQ} />
          </div>
        </div>
      </section>
    </div>
  );
}

function CategoryStage({
  products,
  fallback,
  emptyLabel,
}: {
  products: Product[];
  fallback: Product[];
  emptyLabel: string;
}) {
  const { add } = useCart();
  const browseable = CATALOG_CATEGORIES.filter((c) => !c.page);
  const [world, setWorld] = useState(0);
  const [piece, setPiece] = useState(0);
  const [seed] = useState(() => visitSeed("ti_stage_seed"));
  const cat: CatalogCategory = browseable[world] || browseable[0];

  const list = useMemo(() => {
    const matched = shuffle(
      products.filter((p) => productMatchesCategory(p, cat) && productHasPhoto(p)),
      seed ^ (world + 1) * 2654435761
    );
    if (matched.length) return matched.slice(0, 5);
    // Never cross-contaminate categories — only fall back within same category if possible.
    return shuffle(
      fallback.filter((p) => productMatchesCategory(p, cat) && productHasPhoto(p)),
      seed
    ).slice(0, 5);
  }, [products, fallback, cat, seed, world]);

  const index = list.length ? Math.min(piece, list.length - 1) : 0;
  const active = list[index];

  const step = (dir: number) => {
    if (!list.length) return;
    setPiece((i) => (i + dir + list.length) % list.length);
  };

  return (
    <section className="border-y border-line bg-wash-mix text-ink">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-5 md:px-8 md:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-medium tracking-[-0.04em] sm:text-2xl md:text-3xl">
            Pick a category. <span className="text-gold">Take a piece home.</span>
          </h2>
          <Link to="/pyot" className="shrink-0 rounded-full bg-clay px-4 py-2 text-sm font-semibold text-white hover:bg-clay-deep">
            Your own idea
          </Link>
        </div>

        <div role="tablist" aria-label="Categories" className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {browseable.map((item, i) => {
            const selected = i === world;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`world-tab-${i}`}
                aria-selected={selected}
                aria-controls="world-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => {
                  setWorld(i);
                  setPiece(0);
                }}
                onKeyDown={(e) => {
                  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                  e.preventDefault();
                  const next = e.key === "ArrowRight" ? (i + 1) % browseable.length : (i - 1 + browseable.length) % browseable.length;
                  setWorld(next);
                  setPiece(0);
                  document.getElementById(`world-tab-${next}`)?.focus();
                }}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold sm:text-sm ${
                  selected ? "bg-gold text-ink" : "bg-ink/5 text-ink hover:bg-ink/10"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div role="tabpanel" id="world-panel" aria-labelledby={`world-tab-${world}`} className="mt-4">
          {active ? (
            <div className="overflow-hidden rounded-2xl border border-line bg-elevated sm:rounded-3xl md:grid md:grid-cols-2">
              <div className="relative aspect-[4/3] sm:aspect-[16/10] md:aspect-auto md:h-full md:min-h-[20rem]">
                <Link to={`/product/${active.slug}`} className="absolute inset-0 block">
                  <ProductImage product={active} width={900} fit="cover" rounded="rounded-none" className="object-center" />
                </Link>
                <div className="absolute bottom-3 right-3 flex gap-1.5">
                  <button type="button" onClick={() => step(-1)} className="grid h-9 w-9 place-items-center rounded-full border border-line bg-elevated text-ink shadow-sm backdrop-blur" aria-label="Previous piece">
                    ←
                  </button>
                  <button type="button" onClick={() => step(1)} className="grid h-9 w-9 place-items-center rounded-full bg-clay text-white shadow-sm" aria-label="Next piece">
                    →
                  </button>
                </div>
              </div>
              <div className="flex flex-col gap-4 p-5 md:justify-between md:p-6">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{cat.label}</p>
                  <h3 className="mt-1 font-display text-2xl font-medium leading-tight tracking-[-0.03em] text-ink">{active.name}</h3>
                  <p className="mt-1 text-lg font-semibold text-clay">{formatINR(active.price)}</p>
                </div>
                <div className="flex gap-2 overflow-x-auto">
                  {list.map((product, i) => (
                    <button
                      key={product.slug}
                      type="button"
                      onClick={() => setPiece(i)}
                      aria-label={`Show ${product.name}`}
                      aria-pressed={i === index}
                      className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-ink/5 ring-2 ${i === index ? "ring-clay" : "ring-transparent"}`}
                    >
                      <ProductImage product={product} width={120} fit="cover" rounded="rounded-none" />
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Button to={`/product/${active.slug}`} className="w-full !px-2 !py-2.5 !text-xs sm:!text-sm">
                    Open it
                  </Button>
                  <button
                    type="button"
                    onClick={() => add(active, 1)}
                    className="rounded-full border border-line bg-ink/5 px-2 py-2.5 text-xs font-semibold text-ink hover:bg-ink/10 sm:text-sm"
                  >
                    Add
                  </button>
                  <Button to="/pyot" variant="secondary" className="w-full !px-2 !py-2.5 !text-xs sm:!text-sm">
                    Twist it
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted" role="status">
              {emptyLabel || "Pieces will show up here as soon as the shop loads."}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
