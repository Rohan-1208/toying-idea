import { filamentHex, filamentName } from "../lib/filament";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../lib/api";
import type { Product } from "../lib/types";
import { loadCatalog, peekProduct } from "../lib/catalog";
import { isStorefrontProduct, normalizeProduct } from "../lib/product-normalize";
import { ProductGallery } from "../components/ProductGallery";
import { ProductReviews } from "../components/ProductReviews";
import { StarRating } from "../components/StarRating";
import { Button, Input, Select, Textarea } from "../components/ui";
import { customizationFields, MAX_LEN, NOTES_LABEL, productSpecs } from "../lib/product-details";
import { ProductCard, PRODUCT_GRID, productTint } from "../components/ProductCard";
import { getCategory, productCategoryId } from "../lib/categories";
import { formatINR } from "../lib/format";
import { resolveProductImage, resolveProductPrice, resolveVariant, isBundleProduct, bundleIncludes } from "../lib/cart";
import { useCart } from "../context/CartContext";
import { SITE, whatsappHref } from "../lib/site";

const ASSURANCES: [string, string, string][] = [
  ["Made to order", "Fresh, just for you", "M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5"],
  ["Pay on delivery", "Cash at your door", "M3 7h18v10H3zM3 11h18M7 15h3"],
  ["Ships India-wide", `Free over ₹${SITE.freeShippingAt.toLocaleString("en-IN")}`, "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z"],
];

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
      setLoading(false);
    };
    setQty(1);
    setCustom({});
    setCustomError("");
    setPicked([]);
    setFinish("");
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

  useEffect(() => {
    if (!product) return;
    const n = product.images?.length || 0;
    const t = customizationFields(product).find((f) => f.type === "choice" && n > 1 && f.options?.length === n);
    if (t) setCustom((c) => (c[t.label] ? c : { ...c, [t.label]: t.options![0] }));
  }, [product]);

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
  // A product asks for input only when it is built to be personalised (a name, a photo...).
  const personal = fields.some((f) => f.label !== NOTES_LABEL && f.type !== "choice");
  const choices = fields.filter((f) => f.type === "choice" && f.options?.length);
  // A choice with one option per photo (e.g. the lighter designs) is tied to the gallery both ways.
  const tied = choices.find((f) => galleryImages.length > 1 && f.options!.length === galleryImages.length);
  const tiedIndex = tied ? tied.options!.indexOf(custom[tied.label] || "") : -1;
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
  // Colours follow what is picked: a design with its own colours, else the picked pieces, else the product.
  const choiceColors = choices
    .map((f) => f.optionColors?.[custom[f.label] || ""])
    .find((c) => c?.length);
  const pieceColors = [...new Set(pickedVariants.flatMap((v) => v?.colors || []))];
  const shownColors = choiceColors || (pieceColors.length ? pieceColors : product.colors || []);

  const focusImage =
    tiedIndex >= 0 ? galleryImages[tiedIndex] : variantChoices.find((v) => v.id === picked[picked.length - 1])?.image;

  const paragraphs = (product.description || product.shortDescription || "")
    .split(/\n\s*\n/)
    .map((para) => para.trim())
    .filter(Boolean);
  // Made to order: about a week to make and ship. Shown as a date range so it feels concrete.
  const arrives = [7, 10]
    .map((d) => new Date(Date.now() + d * 86400000).toLocaleDateString("en-IN", { day: "numeric", month: "short" }))
    .join(" – ");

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

      <div className="mx-auto mt-5 grid max-w-7xl gap-8 px-4 sm:px-5 md:mt-6 md:grid-cols-[minmax(0,auto)_minmax(0,1fr)] md:gap-12 md:px-8 lg:gap-16">
        <div className="md:sticky md:top-24 md:self-start">
          {galleryImages.length > 0 ? (
            <div className={`rounded-[28px] p-2 sm:p-2.5 md:w-fit ${productTint(product.slug)}`}>
              <ProductGallery
                images={galleryImages}
                alt={product.name}
                rounded="rounded-[20px]"
                focus={focusImage}
                onSelect={tied ? (i) => setCustom((c) => ({ ...c, [tied.label]: tied.options![i] })) : undefined}
              />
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
          <h1 className="text-balance font-display text-[1.85rem] font-bold leading-[1.05] tracking-[-0.03em] text-ink sm:text-4xl lg:text-[2.6rem]">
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
          {product.tagline ? <p className="mt-2 line-clamp-2 max-w-prose text-pretty text-muted">{product.tagline}</p> : null}

          <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-[1.9rem] font-bold leading-none tabular-nums tracking-[-0.02em] text-ink">{formatINR(unitPrice)}</span>
            {pickLabel ? <span className="text-sm text-muted">for {pickLabel}</span> : null}
            {product.compareAtPrice ? (
              <span className="text-lg text-muted line-through">{formatINR(product.compareAtPrice)}</span>
            ) : null}
          </div>

          {shownColors.length > 0 ? <PrintedIn colors={shownColors} /> : null}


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


          {choices.map((f) => {
            const value = custom[f.label] || "";
            const set = (v: string) => setCustom((c) => ({ ...c, [f.label]: v }));
            const opts = f.options!;
            const isTied = f === tied;
            return (
              <fieldset key={f.label} className="mt-5">
                <div className="flex items-baseline justify-between gap-3">
                  <legend className="font-display text-lg font-semibold text-ink">{f.label}</legend>
                  {value ? <span className="text-sm text-muted">{value}</span> : null}
                </div>
                {opts.length > 10 ? (
                  <div className="mt-2">
                    <Select value={value} onChange={(e) => set(e.target.value)} aria-label={f.label}>
                      <option value="">Choose…</option>
                      {opts.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </Select>
                  </div>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {opts.map((o, i) => {
                      const on = value === o;
                      return (
                        <button
                          key={o}
                          type="button"
                          aria-pressed={on}
                          onClick={() => set(o)}
                          className={`inline-flex items-center gap-2 rounded-full py-1.5 text-sm font-semibold transition-colors ${
                            isTied ? "pl-1.5 pr-4" : "px-4"
                          } ${on ? "bg-ink text-cream" : "bg-cream-200 text-ink hover:bg-tint-gold"}`}
                        >
                          {isTied ? (
                            <img src={galleryImages[i]} alt="" className="h-8 w-8 rounded-full object-cover" loading="lazy" />
                          ) : null}
                          {o}
                        </button>
                      );
                    })}
                  </div>
                )}
              </fieldset>
            );
          })}
          {!personal && customError ? <p className="mt-3 text-sm text-red-600" role="alert">{customError}</p> : null}

          {personal && (
            <div id="customize" className="mt-5 space-y-3 rounded-2xl border border-line p-4">
              <p className="text-sm font-medium text-ink">Make it yours</p>
              {fields.filter((f) => f.type !== "choice").map((f) => {
                const label = `${f.label}${f.required ? " *" : " (optional)"}`;
                const value = custom[f.label] || "";
                const set = (v: string) => setCustom((c) => ({ ...c, [f.label]: v }));
                if (f.type === "long") {
                  return (
                    <Textarea
                      key={f.label}
                      label={label}
                      rows={2}
                      maxLength={MAX_LEN.long}
                      value={value}
                      onChange={(e) => set(e.target.value)}
                      placeholder="A gift message, or a date it needs to arrive by"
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

          <div className="mt-6 hidden items-center gap-3 md:flex">
            <div className="flex items-center rounded-full border border-line">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-4 py-2.5 text-muted hover:text-ink">−</button>
              <span className="w-8 text-center font-semibold text-ink">{qty}</span>
              <button onClick={() => setQty((q) => q + 1)} className="px-4 py-2.5 text-muted hover:text-ink">+</button>
            </div>
            <Button onClick={onAdd} size="lg" className="flex-1">
              {pickLabel ? `Add ${pickLabel}` : "Add to cart"} · {formatINR(unitPrice * qty)}
            </Button>
          </div>


          {!personal && (
            <div className="mt-4">
              <details className="group" open={!!custom[NOTES_LABEL]}>
                <summary className="cursor-pointer list-none text-sm font-medium text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
                  <span className="underline decoration-line underline-offset-4 group-open:no-underline">Add a gift note</span>
                </summary>
                <div className="mt-2">
                  <Textarea
                    label="Note for us (optional)"
                    rows={2}
                    maxLength={MAX_LEN.long}
                    value={custom[NOTES_LABEL] || ""}
                    onChange={(e) => setCustom((c) => ({ ...c, [NOTES_LABEL]: e.target.value }))}
                    placeholder="A gift message, or a date it needs to arrive by"
                  />
                </div>
              </details>
            </div>
          )}

          <p className="mt-4 flex items-start gap-2 text-sm text-muted">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal" aria-hidden />
            <span>
              Made for you after you order. Arrives around <span className="whitespace-nowrap font-semibold text-ink">{arrives}</span>.
            </span>
          </p>

          <ul className="mt-5 grid grid-cols-3 divide-x divide-line rounded-[20px] border border-line text-center">
            {ASSURANCES.map(([title, text, icon]) => (
              <li key={title} className="px-2 py-3 sm:px-3">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mx-auto text-clay" aria-hidden>
                  <path d={icon} />
                </svg>
                <p className="mt-2 text-[13px] font-semibold leading-tight text-ink">{title}</p>
                <p className="mt-0.5 text-xs leading-snug text-muted">{text}</p>
              </li>
            ))}
          </ul>

          <p className="mt-5 text-sm text-muted">
            Need it bigger, in bulk or as a one-off?{" "}
            <Link to={`/pyot?product=${encodeURIComponent(product.slug)}`} className="font-semibold text-ink underline decoration-clay decoration-2 underline-offset-4 hover:text-clay">
              Ask for a custom piece
            </Link>
            {waCustom ? (
              <>
                {" or "}
                <a href={waCustom} target="_blank" rel="noreferrer" className="font-semibold text-ink underline decoration-clay decoration-2 underline-offset-4 hover:text-clay">
                  WhatsApp us
                </a>
              </>
            ) : null}
          </p>
        </div>
      </div>

      <section className="mx-auto mt-16 grid max-w-7xl gap-8 px-4 sm:mt-24 sm:px-5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-14 md:px-8">
        <div>
          <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">About this piece</h2>
          <div className="mt-6 space-y-4 text-muted">
            {paragraphs.map((para, i) => (
              <p
                key={i}
                className={`whitespace-pre-line text-pretty ${
                  i === 0 ? "font-display text-xl font-medium leading-snug tracking-[-0.01em] text-ink sm:text-2xl" : "text-base leading-relaxed sm:text-lg"
                }`}
              >
                {para}
              </p>
            ))}
          </div>
        </div>

        <div className={`self-start rounded-[28px] p-6 sm:p-8 ${productTint(product.slug)}`}>
          <h3 className="font-display text-xl font-semibold text-ink">The details</h3>
          <dl className="mt-4 text-sm">
            {specs
              .filter((s) => !(product.colors?.length && /^colou?rs?$/i.test(s.label)))
              .map((s) => (
                <div key={s.label} className="grid grid-cols-[minmax(6.5rem,34%)_1fr] gap-4 border-t border-[#1f1a17]/10 py-3 first:border-t-0">
                  <dt className="text-[#1f1a17]/60">{s.label}</dt>
                  <dd className="font-medium text-[#1f1a17]">{s.value}</dd>
                </div>
              ))}
          </dl>
        </div>
      </section>

      <section className="mt-16 bg-[#1f1a17] text-[#fff8ef] sm:mt-24">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-5 sm:py-20 md:px-8">
          <h2 className="max-w-xl text-balance font-display text-3xl font-bold tracking-[-0.03em] sm:text-4xl">How it comes to you</h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-3 sm:gap-10">
            {[
              ["Made after you order", "Nothing sits in a warehouse. Your piece is made fresh, in the colours shown."],
              ["Finished and packed by hand", "Cleaned up, checked and packed so it arrives in one piece."],
              ["Delivered, pay at the door", `Anywhere in India. Free shipping over ₹${SITE.freeShippingAt.toLocaleString("en-IN")}.`],
            ].map(([title, text], i) => (
              <li key={title} className="border-t border-[#fff8ef]/15 pt-5">
                <span className="font-display text-5xl font-bold leading-none tabular-nums text-gold">0{i + 1}</span>
                <p className="mt-4 font-display text-xl font-semibold">{title}</p>
                <p className="mt-2 leading-relaxed text-[#fff8ef]/70">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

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

/**
 * The colours a piece is printed in, shown as material samples: a tile with faint layer lines (how a print
 * really looks up close) and a sheen that is stronger on silk. Read-only.
 */
function PrintedIn({ colors }: { colors: string[] }) {
  return (
    <div className="mt-5">
      <p className="text-sm text-muted">{colors.length > 1 ? `Printed in ${colors.length} colours` : "Printed in"}</p>
      <ul className="mt-2.5 flex flex-wrap gap-x-2 gap-y-3">
        {colors.map((c) => {
          const silk = /^silk/i.test(c);
          return (
            <li key={c} className="flex w-16 flex-col items-center gap-1.5 text-center">
              <span
                aria-hidden
                className="h-10 w-10 rounded-[12px]"
                style={{
                  backgroundColor: filamentHex(c) || "#cfc8c0",
                  backgroundImage: [
                    `linear-gradient(150deg, rgba(255,255,255,${silk ? 0.6 : 0.32}) 0%, transparent ${silk ? 38 : 46}%, rgba(0,0,0,0.14) 100%)`,
                    "repeating-linear-gradient(0deg, rgba(0,0,0,0.045) 0 1px, transparent 1px 3px)",
                  ].join(","),
                  boxShadow: "inset 0 0 0 1px rgba(31,26,23,0.1), 0 1px 1px rgba(31,26,23,0.08), 0 4px 10px -4px rgba(31,26,23,0.25)",
                }}
              />
              <span className="text-xs font-medium leading-tight text-ink/80">{filamentName(c)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
