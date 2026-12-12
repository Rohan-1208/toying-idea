import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../lib/api";
import type { Product } from "../lib/types";
import { loadCatalog, peekProduct } from "../lib/catalog";
import { isStorefrontProduct, normalizeProduct } from "../lib/product-normalize";
import { ProductGallery } from "../components/ProductGallery";
import { ProductReviews } from "../components/ProductReviews";
import { StarRating } from "../components/StarRating";
import { Badge, Button, Input, Select, Textarea } from "../components/ui";
import { customizationFields, MAX_LEN, productSpecs } from "../lib/product-details";
import { ProductCard, PRODUCT_GRID, productTint } from "../components/ProductCard";
import { categoryLabelForProduct, getCategory, productCategoryId } from "../lib/categories";
import { formatINR } from "../lib/format";
import { resolveProductImage, resolveProductPrice, resolveVariant, isBundleProduct, bundleIncludes } from "../lib/cart";
import { useCart } from "../context/CartContext";
import { SITE, whatsappHref } from "../lib/site";

export default function ProductDetail() {
  const { slug = "" } = useParams();
  const { add } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  // Customers can pick several options at once (e.g. pieces of a collection); each becomes its own cart line.
  const [picked, setPicked] = useState<string[]>([]);
  const [finish, setFinish] = useState("");
  const [color, setColor] = useState("");
  const [custom, setCustom] = useState<Record<string, string>>({});
  const [customError, setCustomError] = useState("");

  useEffect(() => {
    let active = true;
    const show = (p: Product) => {
      setProduct(p);
      const variant = resolveVariant(p, "");
      setPicked((cur) => {
        const kept = cur.filter((id) => p.variants?.some((v) => v.id === id));
        return kept.length ? kept : variant?.id ? [variant.id] : [];
      });
      setFinish((cur) => cur || p.finishes?.[0] || variant?.finish || "");
      setColor((cur) => cur || p.colors?.[0] || "");
      setLoading(false);
    };
    setQty(1);
    setCustom({});
    setCustomError("");
    setPicked([]);
    setFinish("");
    setColor("");
    setRelated([]);
    // Render the cached card data at once; the full row (description, specs) replaces it when it lands.
    const cached = peekProduct(slug);
    if (cached) show(cached);
    else {
      setProduct(null);
      setLoading(true);
    }
    api.products
      .get(slug)
      .then((res) => {
        if (!active) return;
        if (!isStorefrontProduct(res.product)) throw new Error("hidden");
        const p = normalizeProduct(res.product);
        show(p);
        loadCatalog()
          .then((r) => {
            if (!active) return;
            setRelated(r.items.filter((item) => item.slug !== slug && item.collectionName === p.collectionName).slice(0, 4));
          })
          .catch(() => {});
      })
      .catch((e) => {
        // Keep the cached view through a network blip; a hidden product is gone either way.
        if (!active || (cached && !(e instanceof Error && e.message === "hidden"))) return;
        setProduct(null);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const pickedVariants = useMemo(
    () => (product ? (picked.length ? picked : [""]).map((id) => resolveVariant(product, id)) : []),
    [product, picked]
  );

  // Price of one of each picked option; the add button multiplies by quantity.
  const unitPrice = product
    ? (picked.length ? picked : [""]).reduce((sum, id) => sum + resolveProductPrice(product, id), 0)
    : 0;
  const galleryImages = useMemo(() => {
    if (!product) return [];
    // The thumbnail is a small card-sized copy, so only fall back to it when there are no full images.
    if (product.images?.length) return product.images;
    return product.thumbnail ? [product.thumbnail] : [];
  }, [product]);

  if (loading) {
    return (
      <div className="mx-auto mt-14 grid max-w-7xl animate-pulse gap-8 px-4 sm:px-5 md:grid-cols-2 md:gap-10 md:px-8" aria-busy="true" aria-label="Loading product">
        <div className="aspect-square rounded-3xl bg-ink/[0.07]" />
        <div className="space-y-4 md:py-2">
          <div className="h-10 w-3/4 rounded-xl bg-ink/[0.07]" />
          <div className="h-4 w-1/3 rounded-full bg-ink/[0.07]" />
          <div className="h-8 w-24 rounded-xl bg-ink/[0.07]" />
          <div className="h-24 rounded-2xl bg-ink/[0.07]" />
          <div className="h-12 rounded-full bg-ink/[0.07]" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-32 text-center">
        <h1 className="font-display text-3xl font-bold text-ink">Product not found</h1>
        <p className="mt-3 text-muted">It may have been removed or the link is incorrect.</p>
        <Button to="/shop" className="mt-6">Back to shop</Button>
      </div>
    );
  }

  const bundle = product ? isBundleProduct(product) : false;
  const includes = product ? bundleIncludes(product) : [];

  const variantChoices = (product.variants || []).filter((v) => v.inStock !== false);
  const fields = customizationFields(product);
  const collection = getCategory(productCategoryId(product));
  const specs = productSpecs(product);

  const onAdd = () => {
    const missing = fields.find((f) => f.required && !custom[f.label]?.trim());
    if (missing) {
      setCustomError(`Please fill in “${missing.label}” before adding to cart.`);
      document.getElementById("customize")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const badLink = fields.find(
      (f) => f.type === "link" && custom[f.label]?.trim() && !/^https?:\/\/\S+$/i.test(custom[f.label].trim())
    );
    if (badLink) {
      setCustomError(`“${badLink.label}” must be a link starting with https://`);
      document.getElementById("customize")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setCustomError("");
    const filled = Object.fromEntries(
      Object.entries(custom)
        .map(([k, v]) => [k, v.trim()])
        .filter(([, v]) => v)
    );
    const lines = bundle ? [undefined] : pickedVariants;
    for (const variant of lines) {
      add(product, qty, {
        ...(bundle
          ? { bundle: "1" }
          : {
              variantId: variant?.id || "",
              // A lone "PLA / Standard" option isn't a choice the customer made, so don't echo it in the cart.
              variantLabel: variantChoices.length > 1 ? variant?.label || "" : "",
            }),
        finish,
        color,
        ...filled,
      });
    }
  };

  const isWhole = (label: string) => /whole|full set|complete/i.test(label);
  const togglePick = (id: string) => {
    const label = variantChoices.find((v) => v.id === id)?.label || "";
    setPicked((cur) => {
      if (cur.includes(id)) return cur.length > 1 ? cur.filter((x) => x !== id) : cur;
      // The whole set replaces single pieces, and a single piece replaces the whole set.
      if (isWhole(label)) return [id];
      return [...cur.filter((x) => !isWhole(variantChoices.find((v) => v.id === x)?.label || "")), id];
    });
  };
  const pickLabel = picked.length > 1 ? `${picked.length} pieces` : "";
  // Show the photo of the piece picked last.
  const focusImage = variantChoices.find((v) => v.id === picked[picked.length - 1])?.image;

  const waCustom = whatsappHref(`Hi Toying Idea — I’d like a custom version of ${product.name}.`);

  return (
    <div className="pb-16">
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-5 md:px-8">
        <nav className="truncate text-sm text-muted">
          <Link to="/shop" className="hover:text-clay">Shop</Link>
          {collection ? (
            <>
              <span className="px-2">/</span>
              <Link to={collection.href} className="hover:text-clay">{collection.label}</Link>
            </>
          ) : null}
          <span className="px-2">/</span>
          <span className="text-ink">{product.name}</span>
        </nav>
      </div>

      <div className="mx-auto mt-5 grid max-w-7xl gap-8 px-4 sm:px-5 md:mt-6 md:grid-cols-2 md:gap-10 md:px-8">
        <div className="md:sticky md:top-24 md:self-start">
          {galleryImages.length > 0 ? (
            <div className={`rounded-[28px] p-2 sm:p-2.5 md:w-fit ${productTint(product.slug)}`}>
              <ProductGallery images={galleryImages} alt={product.name} rounded="rounded-[20px]" focus={focusImage} />
            </div>
          ) : (
            <div className="aspect-square overflow-hidden rounded-[28px] bg-cream-200">
              <img
                src={resolveProductImage(product, 900)}
                alt={product.name}
                width={900}
                height={900}
                decoding="async"
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
            </div>
          )}
        </div>

        <div className="md:py-2">
          {product.badges && product.badges.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-1.5">
              {product.badges.map((b) => (
                <Badge key={b}>{b}</Badge>
              ))}
            </div>
          )}
          <h1 className="text-balance font-display text-[1.9rem] font-semibold leading-[1.02] tracking-[-0.02em] text-ink sm:text-4xl lg:text-[2.75rem]">
            {product.name}
          </h1>
          {(product.reviewCount ?? 0) > 0 && product.rating != null && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StarRating value={product.rating} />
              <span className="text-sm text-muted">
                {product.rating.toFixed(1)} · {product.reviewCount} reviews
              </span>
            </div>
          )}
          {(product.tagline || product.collectionName) && (
            <p className="mt-2 text-muted">
              {product.tagline || `${categoryLabelForProduct(product)} collection`}
            </p>
          )}

          <div className="mt-5 flex items-baseline gap-3">
            <span className="font-display text-3xl font-bold tabular-nums text-ink">{formatINR(unitPrice)}</span>
            {pickLabel ? <span className="text-sm text-muted">for {pickLabel}</span> : null}
            {product.compareAtPrice ? (
              <span className="text-lg text-muted line-through">{formatINR(product.compareAtPrice)}</span>
            ) : null}
          </div>

          <div className="mt-5 space-y-3 leading-relaxed text-muted">
            {(product.description || product.shortDescription || "")
              .split(/\n\s*\n/)
              .map((para) => para.trim())
              .filter(Boolean)
              .map((para, i) => (
                <p key={i} className="whitespace-pre-line">
                  {para}
                </p>
              ))}
          </div>

          {bundle && includes.length > 0 && (
            <div className="mt-6">
              <span className="text-sm font-medium text-muted">This collection includes</span>
              <ul className="mt-2 space-y-1.5">
                {includes.map((item) => (
                  <li key={item} className="flex items-center gap-2 text-sm text-muted">
                    <span className="h-1.5 w-1.5 rounded-full bg-clay" />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-muted">Sold as one complete collection for {formatINR(product.price)}.</p>
            </div>
          )}

          {!bundle && variantChoices.length > 1 && (
            <fieldset className="mt-6">
              <legend className="font-display text-lg font-semibold text-ink">Pick one or more</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {variantChoices.map((v) => {
                  const on = picked.includes(v.id);
                  return (
                    <button
                      key={v.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => togglePick(v.id)}
                      className={`inline-flex items-center gap-2 rounded-full py-2 pl-2.5 pr-4 text-sm font-semibold transition-colors ${
                        on ? "bg-ink text-cream" : "bg-cream-200 text-ink hover:bg-tint-gold"
                      }`}
                    >
                      <span className={`grid h-5 w-5 place-items-center rounded-full ${on ? "bg-clay text-[#1f1a17]" : "bg-elevated"}`} aria-hidden>
                        {on ? (
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        ) : null}
                      </span>
                      {v.label}
                      <span className={`tabular-nums ${on ? "text-cream/75" : "text-muted"}`}>{formatINR(v.price.amount)}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {product.finishes && product.finishes.length > 0 && !product.variants?.length && (
            <div className="mt-6">
              <span className="text-sm font-medium text-muted">Finish</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.finishes.map((f) => (
                  <button
                    key={f}
                    onClick={() => setFinish(f)}
                    className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                      finish === f ? "border-clay bg-clay text-[#1f1a17]" : "border-line text-muted hover:border-clay/40"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.colors && product.colors.length > 0 && (
            <div className="mt-4">
              <span className="text-sm font-medium text-muted">Color</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                      color === c ? "border-clay bg-clay text-[#1f1a17]" : "border-line text-muted hover:border-clay/40"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {fields.length > 0 && (
            <div id="customize" className="mt-6 space-y-3 rounded-2xl border border-line p-4">
              <p className="text-sm font-medium text-ink">Make it yours</p>
              {fields.map((f) => {
                const label = `${f.label}${f.required ? " *" : " (optional)"}`;
                const value = custom[f.label] || "";
                const set = (v: string) => setCustom((c) => ({ ...c, [f.label]: v }));
                if (f.type === "choice") {
                  return (
                    <Select key={f.label} label={label} value={value} onChange={(e) => set(e.target.value)}>
                      <option value="">Choose…</option>
                      {(f.options || []).map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </Select>
                  );
                }
                if (f.type === "long") {
                  return (
                    <Textarea
                      key={f.label}
                      label={label}
                      rows={2}
                      maxLength={MAX_LEN.long}
                      value={value}
                      onChange={(e) => set(e.target.value)}
                      placeholder="Anything we should know: colours, a message, a deadline…"
                    />
                  );
                }
                return (
                  <Input
                    key={f.label}
                    label={label}
                    type={f.type === "link" ? "url" : "text"}
                    inputMode={f.type === "link" ? "url" : undefined}
                    maxLength={MAX_LEN[f.type]}
                    value={value}
                    onChange={(e) => set(e.target.value)}
                    placeholder={f.type === "link" ? "https://" : undefined}
                  />
                );
              })}
              {customError ? <p className="text-sm text-red-600" role="alert">{customError}</p> : null}
            </div>
          )}

          <div className="mt-8 hidden items-center gap-3 md:flex">
            <div className="flex items-center rounded-full border border-line">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-4 py-2.5 text-muted hover:text-ink">−</button>
              <span className="w-8 text-center font-semibold text-ink">{qty}</span>
              <button onClick={() => setQty((q) => q + 1)} className="px-4 py-2.5 text-muted hover:text-ink">+</button>
            </div>
            <Button onClick={onAdd} size="lg" className="flex-1">
              {pickLabel ? `Add ${pickLabel}` : "Add to cart"} · {formatINR(unitPrice * qty)}
            </Button>
          </div>

          <Link
            to={`/pyot?product=${encodeURIComponent(product.slug)}`}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink underline decoration-clay decoration-2 underline-offset-4 hover:text-clay"
          >
            Want it bigger, in other colours, or in bulk? Customise this piece
          </Link>

          <div className="mt-6">
            <h2 className="text-sm font-medium text-ink">Specifications</h2>
            <dl className="mt-2 divide-y divide-line rounded-2xl border border-line text-sm">
              {specs.map((s) => (
                <div key={s.label} className="grid grid-cols-[minmax(7rem,35%)_1fr] gap-3 px-4 py-2.5">
                  <dt className="text-muted">{s.label}</dt>
                  <dd className="text-ink">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <ul className="mt-6 divide-y divide-line rounded-2xl bg-ink/5 text-sm">
            {[
              ["Made to order", "Printed for you after you order."],
              ["Cash on delivery", "Pay the courier when it arrives, anywhere in India."],
              ["Shipping", `₹${SITE.shippingFee}, free when your order is ₹${SITE.freeShippingAt.toLocaleString("en-IN")} or more.`],
              ["Custom changes", "Quoted first. Nothing prints until you approve."],
            ].map(([title, text]) => (
              <li key={title} className="grid grid-cols-[minmax(7rem,35%)_1fr] gap-3 px-4 py-2.5">
                <span className="font-medium text-ink">{title}</span>
                <span className="text-muted">{text}</span>
              </li>
            ))}
          </ul>

          <p className="mt-6 text-sm text-muted">
            Want a custom version?{" "}
            <Link to="/pyot" className="font-semibold text-clay hover:underline">
              Start a custom order →
            </Link>
            {waCustom ? (
              <>
                {" · "}
                <a href={waCustom} target="_blank" rel="noreferrer" className="font-semibold text-clay hover:underline">
                  WhatsApp us
                </a>
              </>
            ) : null}
          </p>
        </div>
      </div>

      <ProductReviews
        slug={product.slug}
        productName={product.name}
        rating={product.rating}
        reviewCount={product.reviewCount}
      />

      {/* Mobile sticky add-to-cart */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-cream/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <div className="flex items-center rounded-full border border-line">
            <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-3 py-2 text-muted">−</button>
            <span className="w-6 text-center text-sm font-semibold text-ink">{qty}</span>
            <button onClick={() => setQty((q) => q + 1)} className="px-3 py-2 text-muted">+</button>
          </div>
          <Button onClick={onAdd} size="lg" className="min-h-[48px] flex-1">
            Add · {formatINR(unitPrice * qty)}
          </Button>
        </div>
      </div>

      <div className="h-24 md:hidden" />

      {related.length > 0 && (
        <div className="mx-auto mt-16 max-w-7xl px-4 sm:mt-20 sm:px-5 md:px-8">
          <h2 className="mb-6 font-display text-2xl font-semibold tracking-[-0.04em] text-ink sm:text-3xl">More in this category</h2>
          <div className={PRODUCT_GRID}>
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
