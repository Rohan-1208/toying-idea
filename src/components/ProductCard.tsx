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

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const { add } = useCart();
  const reviewCount = product.reviewCount ?? 0;
  const category = categoryLabelForProduct(product);
  const href = `/product/${product.slug}`;
  const choose = needsChoice(product);
  const quick =
    "absolute bottom-2.5 right-2.5 z-10 rounded-full px-3.5 py-1.5 text-[11px] font-semibold shadow-md transition duration-300 sm:bottom-3 sm:right-3 sm:px-4 sm:py-2 sm:text-xs md:translate-y-1 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:focus-visible:translate-y-0 md:focus-visible:opacity-100";

  return (
    <article className="group flex flex-col [content-visibility:auto] [contain-intrinsic-size:auto_360px]">
      <div className="relative">
        <Link
          to={href}
          className="block aspect-square overflow-hidden rounded-2xl bg-[#F3EEE6] shadow-[0_1px_2px_rgba(32,33,36,0.06)] transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-[0_14px_30px_-10px_rgba(32,33,36,0.25)]"
        >
          <ProductImage
            product={product}
            width={480}
            priority={priority}
            rounded="rounded-none"
            className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
          />
        </Link>
        {choose ? (
          <Link to={href} className={`${quick} bg-white text-ink shadow-black/15`} aria-label={`Choose options for ${product.name}`}>
            Choose options
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => add(product, 1)}
            className={`${quick} bg-clay text-white shadow-clay/30 hover:bg-clay-deep`}
            aria-label={`Add ${product.name} to cart`}
          >
            Add
          </button>
        )}
      </div>

      <div className="mt-3 flex items-start justify-between gap-3 sm:mt-3.5">
        <div className="min-w-0">
          {category ? (
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">{category}</p>
          ) : null}
          <Link
            to={href}
            className={`line-clamp-2 font-medium leading-snug text-ink transition hover:text-clay ${
              category ? "mt-1" : ""
            } text-sm sm:text-[0.95rem]`}
          >
            {product.name}
          </Link>
          {reviewCount > 0 && product.rating != null ? (
            <div className="mt-1.5 flex items-center gap-1.5">
              <StarRating value={product.rating} size="sm" />
              <span className="text-[11px] text-muted">({reviewCount})</span>
            </div>
          ) : null}
        </div>
        <div className="shrink-0 pt-0.5 text-right">
          <span className="font-card text-lg font-semibold tabular-nums tracking-wide text-ink sm:text-xl">
            {formatINR(product.price)}
          </span>
          {product.compareAtPrice ? (
            <span className="mt-0.5 block text-[11px] text-muted line-through sm:text-xs">
              {formatINR(product.compareAtPrice)}
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );
}

/** Placeholder grid in the exact shape of the real cards, so nothing jumps when products arrive. */
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 sm:gap-y-11 md:grid-cols-3 lg:grid-cols-4" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-square rounded-2xl bg-ink/[0.07]" />
          <div className="mt-3.5 h-2.5 w-16 rounded-full bg-ink/[0.07]" />
          <div className="mt-2 h-3.5 w-3/4 rounded-full bg-ink/[0.07]" />
        </div>
      ))}
    </div>
  );
}
