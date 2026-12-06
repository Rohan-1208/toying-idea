import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import type { Product } from "../lib/types";
import { filterCatalog, loadCatalog } from "../lib/catalog";
import { ProductCard } from "../components/ProductCard";
import { Spinner } from "../components/ui";
import { CATALOG_CATEGORIES, getCategory, resolveCategoryId, SHOP_FILTERS } from "../lib/categories";

const SORTS = [
  { id: "-createdAt", label: "Newest" },
  { id: "price", label: "Price: Low to High" },
  { id: "-price", label: "Price: High to Low" },
  { id: "name", label: "Name A–Z" },
];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState(params.get("q") || "");

  const collectionParam = params.get("collection");
  const categoryParam = params.get("category");
  const sort = params.get("sort") || "-createdAt";
  const q = params.get("q") || "";

  const resolvedId = resolveCategoryId({
    collection: collectionParam,
    category: categoryParam,
    q,
  });
  const resolved = getCategory(resolvedId);
  const shouldRedirect =
    Boolean(resolved && !resolved.page && (collectionParam || categoryParam)) ||
    Boolean(resolved?.id === "f1-motorsport" && q && !collectionParam);

  useEffect(() => {
    if (shouldRedirect) return;
    let active = true;
    setLoading(true);
    setError("");
    loadCatalog()
      .then((res) => {
        if (active) setItems(filterCatalog(res.items, { q: q || undefined }));
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Could not load products");
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [q, shouldRedirect]);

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

  if (shouldRedirect && resolved) {
    const sortQ = sort && sort !== "-createdAt" ? `?sort=${encodeURIComponent(sort)}` : "";
    return <Navigate to={`/collections/${resolved.id}${sortQ}`} replace />;
  }

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === "collection") next.delete("category");
    setParams(next, { replace: true });
  };

  const browseCategories = CATALOG_CATEGORIES.filter((c) => !c.page);

  return (
    <div className="pb-20">
      {/* Hero — matches homepage type scale + wash */}
      <section className="relative overflow-hidden border-b border-line bg-wash-mix">
        <div
          className="pointer-events-none absolute -right-16 top-0 h-56 w-56 rounded-full bg-clay/10 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -left-10 bottom-0 h-40 w-40 rounded-full bg-gold/20 blur-3xl"
          aria-hidden
        />
        <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-10 sm:px-5 sm:pb-10 sm:pt-12 md:px-8 md:pb-12 md:pt-14">
          <p className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-clay">
            Shop
            <span className="h-0.5 w-10 bg-clay" aria-hidden />
          </p>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h1 className="font-card text-[2.5rem] font-semibold leading-[0.95] tracking-[0.02em] text-ink sm:text-5xl md:text-6xl">
                {q ? (
                  <>
                    Results for <span className="text-clay">“{q}”</span>
                  </>
                ) : (
                  <>
                    The <span className="italic text-clay">collection</span>
                  </>
                )}
              </h1>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-muted md:text-lg">
                {loading
                  ? "Loading pieces from the shelf…"
                  : q
                    ? `${sorted.length} match${sorted.length === 1 ? "" : "es"} — tweak search or browse a category.`
                    : `${sorted.length} pieces ready to print. Pick a lane below, or search by name.`}
              </p>
            </div>
            {!loading && !error ? (
              <div className="rounded-2xl border border-line bg-elevated/80 px-5 py-4 backdrop-blur">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">In stock now</p>
                <p className="mt-1 font-card text-3xl font-semibold text-ink">{sorted.length}</p>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Category lane — homepage-adjacent visual anchors */}
      {!q ? (
        <section className="border-b border-line bg-wash-clay">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-5 md:px-8 md:py-7">
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className="font-card text-xl font-semibold tracking-tight text-ink sm:text-2xl">Browse by category</h2>
              <Link
                to="/collections"
                className="text-xs font-semibold text-ink underline decoration-gold decoration-2 underline-offset-4 hover:text-clay sm:text-sm"
              >
                View all
              </Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0 md:grid-cols-6 md:gap-3">
              {browseCategories.map((cat) => (
                <Link
                  key={cat.id}
                  to={cat.href}
                  className={`group relative min-w-[9.5rem] shrink-0 overflow-hidden rounded-2xl border border-line sm:min-w-0 ${cat.well}`}
                >
                  {cat.cover ? (
                    <img
                      src={cat.cover}
                      alt=""
                      className="aspect-[5/4] h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex aspect-[5/4] flex-col justify-end p-3">
                      <p className="font-display text-sm font-semibold text-ink">{cat.label}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-ink/65">{cat.short}</p>
                    </div>
                  )}
                  {!cat.cover ? null : <span className="sr-only">{cat.label}</span>}
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <div className="mx-auto max-w-7xl px-4 sm:px-5 md:px-8">
        {/* Filters */}
        <div className="-mx-4 mb-8 border-b border-line bg-cream px-4 py-3 sm:-mx-5 sm:px-5 md:mx-0 md:mt-8 md:rounded-2xl md:border md:bg-elevated md:px-5 md:py-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible md:pb-0">
            {SHOP_FILTERS.map((c) =>
              c.id ? (
                <Link
                  key={c.id}
                  to={getCategory(c.id)?.href || `/collections/${c.id}`}
                  className="shrink-0 rounded-full border border-line bg-cream px-3.5 py-1.5 text-sm font-medium text-muted transition hover:border-clay/40 hover:bg-white hover:text-ink"
                >
                  {c.label}
                </Link>
              ) : (
                <button
                  key="all"
                  type="button"
                  onClick={() =>
                    setParams(new URLSearchParams(sort !== "-createdAt" ? { sort } : {}), { replace: true })
                  }
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                    !q
                      ? "bg-clay text-white shadow-sm shadow-clay/25"
                      : "border border-line bg-cream text-muted hover:border-clay/40 hover:text-ink"
                  }`}
                >
                  {c.label}
                </button>
              )
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <form
              className="min-w-0 flex-1"
              onSubmit={(e) => {
                e.preventDefault();
                update("q", search);
              }}
            >
              <label className="relative block md:max-w-sm">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
                    <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                </span>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search the shelf…"
                  className="w-full rounded-full border border-line bg-cream py-2 pl-10 pr-4 text-sm text-ink outline-none placeholder:text-muted/60 focus:border-clay focus:bg-white"
                  aria-label="Search products"
                />
              </label>
            </form>
            <select
              value={sort}
              onChange={(e) => update("sort", e.target.value)}
              className="rounded-full border border-line bg-cream px-3.5 py-2 text-sm text-ink outline-none focus:border-clay focus:bg-white"
              aria-label="Sort products"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            {q ? (
              <button
                type="button"
                className="rounded-full border border-line px-3.5 py-2 text-sm font-medium text-muted hover:border-clay/40 hover:text-ink"
                onClick={() => {
                  setSearch("");
                  setParams(new URLSearchParams(sort !== "-createdAt" ? { sort } : {}), { replace: true });
                }}
              >
                Clear search
              </button>
            ) : null}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-28">
            <Spinner className="h-6 w-6" />
          </div>
        ) : error ? (
          <p className="py-28 text-center text-clay-deep">{error}</p>
        ) : sorted.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line bg-cream-100/60 px-6 py-24 text-center">
            <p className="font-card text-2xl font-semibold text-ink">Nothing on this shelf.</p>
            <p className="mt-2 text-sm text-muted">Try another word, or clear filters and browse everything.</p>
            <button
              type="button"
              className="mt-6 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-cream-50 hover:opacity-90"
              onClick={() => setParams(new URLSearchParams())}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 sm:gap-y-11 md:grid-cols-3 lg:grid-cols-4">
            {sorted.map((p, i) => (
              <ProductCard key={p.slug} product={p} priority={i < 4} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
