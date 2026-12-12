import { Link } from "react-router-dom";
import type { Product } from "../lib/types";
import { categoryLabelForProduct } from "../lib/categories";
import { customizationFields } from "../lib/product-details";
import { ProductImage } from "./ProductImage";
import { StarRating } from "./StarRating";
import { formatINR } from "../lib/format";
import { useCart } from "../context/CartContext";

/** Products with a required choice can't be quick-added: the order would be rejected without it. */
export function needsChoice(product: Product): boolean {
  const variants = (product.variants || []).filter((v) => v.inStock !== false);
  return variants.length > 1 || customizationFields(product).some((f) => f.required);
}

const TINTS = ["bg-tint-gold", "bg-tint-teal", "bg-tint-clay"] as const;

/** Stable brick tint per product, so a piece keeps its colour on every page. */
export function productTint(slug: string): (typeof TINTS)[number] {
  let h = 0;
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length];
}

export function ProductCard({
  product,
  priority = false,
  showCategory = true,
}: {
  product: Product;
  priority?: boolean;
  showCategory?: boolean;
}) {
  const { add } = useCart();
  const reviewCount = product.reviewCount ?? 0;
  const category = showCategory ? categoryLabelForProduct(product) : "";
  const href = `/product/${product.slug}`;
  const choose = needsChoice(product);

  return (
    <article
      className={`group flex flex-col rounded-[22px] p-2 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 [content-visibility:auto] [contain-intrinsic-size:auto_380px] ${productTint(product.slug)}`}
    >
      <Link to={href} className="block aspect-square overflow-hidden rounded-[14px] bg-elevated" tabIndex={-1} aria-hidden>
        <ProductImage
          product={product}
          width={480}
          priority={priority}
          rounded="rounded-none"
          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
        />
      </Link>

      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3 sm:px-2">
        {category ? <p className="text-xs font-medium text-muted">{category}</p> : null}
        <Link to={href} className="mt-0.5 line-clamp-2 font-display text-base font-medium leading-snug text-ink hover:text-clay sm:text-[1.05rem]">
          {product.name}
        </Link>
        {reviewCount > 0 && product.rating != null ? (
          <div className="mt-1.5 flex items-center gap-1.5">
            <StarRating value={product.rating} size="sm" />
            <span className="text-[11px] text-muted">({reviewCount})</span>
          </div>
        ) : null}

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="leading-none">
            <span className="font-display text-xl font-semibold tabular-nums text-ink">{formatINR(product.price)}</span>
            {product.compareAtPrice ? (
              <span className="ml-1.5 text-xs tabular-nums text-muted line-through">{formatINR(product.compareAtPrice)}</span>
            ) : null}
          </div>
          {choose ? (
            <Link
              to={href}
              className="shrink-0 rounded-full bg-ink px-3.5 py-2 text-xs font-semibold text-cream transition-transform hover:-translate-y-px"
              aria-label={`Choose options for ${product.name}`}
            >
              Choose
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => add(product, 1)}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-clay text-[#1f1a17] transition-transform hover:-translate-y-px hover:bg-clay-deep active:scale-90"
              aria-label={`Add ${product.name} to cart`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/** The one product grid used everywhere. */
export const PRODUCT_GRID = "grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4";

/** Placeholder grid in the exact shape of the real cards, so nothing jumps when products arrive. */
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className={PRODUCT_GRID} aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-pulse rounded-[22px] bg-cream-200 p-2">
          <div className="aspect-square rounded-[14px] bg-ink/[0.06]" />
          <div className="mx-2 mt-3.5 h-2.5 w-16 rounded-full bg-ink/[0.07]" />
          <div className="mx-2 mb-3 mt-2 h-3.5 w-3/4 rounded-full bg-ink/[0.07]" />
        </div>
      ))}
    </div>
  );
}
