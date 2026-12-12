import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import type { Product } from "../lib/types";
import { filterCatalog, loadCatalog } from "../lib/catalog";
import { ProductCard, ProductGridSkeleton, PRODUCT_GRID } from "../components/ProductCard";
import { Button } from "../components/ui";
import { CATALOG_CATEGORIES, getCategory, listQueryForCategory, productMatchesCategory } from "../lib/categories";
import { formatINR } from "../lib/format";

const SORTS = [
  { id: "-createdAt", label: "Newest" },
  { id: "price", label: "Price: Low to High" },
  { id: "-price", label: "Price: High to Low" },
  { id: "name", label: "Name A–Z" },
];

export default function Collection() {
  const { id = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const cat = getCategory(id);
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const sort = params.get("sort") || "-createdAt";
  const query = listQueryForCategory(cat);

  useEffect(() => {
    if (!cat || cat.page) return;
    let active = true;
    setLoading(true);
    setError("");
    loadCatalog()
      .then((res) => {
        if (!active) return;
        const list = filterCatalog(res.items || [], {
          collection: query.collection,
          q: query.q,
        });
        setItems(list.filter((p) => productMatchesCategory(p, cat)));
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Could not load this category");
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [cat, query.collection, query.q]);

  const sorted = useMemo(() => {
    const arr = [...items];
    switch (sort) {
      case "price":
        return arr.sort((a, b) => a.price - b.price);
      case "-price":
        return arr.sort((a, b) => b.price - a.price);
      case "name":
        return arr.sort((a, b) => a.name.localeCompare(b.name));
      default:
        return arr;
    }
  }, [items, sort]);

  if (cat?.page) return <Navigate to={cat.page} replace />;
  if (!cat) return <Navigate to="/shop" replace />;

  const from = sorted.length ? Math.min(...sorted.map((p) => p.price)) : null;

  return (
    <div className="pb-16">
      <section className="wave-b bg-tint-gold">
        <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 pb-8 pt-8 sm:px-5 md:grid-cols-[1.1fr_1fr] md:gap-10 md:px-8 md:pb-12 md:pt-12">
          <div>
            <nav className="text-sm text-muted">
              <Link to="/shop" className="hover:text-clay">
                Shop
              </Link>
              <span className="px-2">/</span>
              <span className="text-ink">{cat.label}</span>
            </nav>
            <h1 className="mt-4 max-w-3xl font-display text-[2.75rem] font-semibold leading-[0.95] tracking-[-0.02em] text-ink sm:text-5xl md:text-6xl">
              {cat.label}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted md:text-lg">{cat.description}</p>
            <p className="mt-5 text-sm font-medium tabular-nums text-ink">
              {loading ? "Loading pieces…" : `${sorted.length} pieces${from != null ? ` · from ${formatINR(from)}` : ""}`}
            </p>
          </div>
          <div className="aspect-[16/9] overflow-hidden rounded-[28px] shadow-[0_18px_40px_-18px_rgba(31,26,23,0.45)] md:aspect-[4/3]">
            <img src={cat.cover} alt="" width={960} height={720} decoding="async" fetchPriority="high" className="h-full w-full object-cover" />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-5 md:px-8">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex max-w-full gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {CATALOG_CATEGORIES.filter((c) => !c.page).map((c) => (
              <Link
                key={c.id}
                to={c.href}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  c.id === cat.id ? "bg-ink text-cream" : "bg-cream-200 text-ink hover:bg-tint-gold"
                }`}
              >
                {c.label}
              </Link>
            ))}
          </div>
          <select
            value={sort}
            onChange={(e) => {
              const next = new URLSearchParams(params);
              next.set("sort", e.target.value);
              setParams(next, { replace: true });
            }}
            className="w-full rounded-full border-0 bg-cream-200 px-4 py-2 text-sm font-semibold text-ink outline-none focus:ring-2 focus:ring-clay sm:w-auto"
            aria-label="Sort products"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <ProductGridSkeleton />
        ) : error ? (
          <p className="py-24 text-center text-clay-deep">{error}</p>
        ) : sorted.length === 0 ? (
          <div className="py-24 text-center">
            <p className="text-muted">Nothing in this category yet.</p>
            <Button to="/shop" className="mt-6">
              Browse the full shop
            </Button>
          </div>
        ) : (
          <div className={PRODUCT_GRID}>
            {sorted.map((p, i) => (
              <ProductCard key={p.slug} product={p} priority={i < 4} showCategory={false} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
