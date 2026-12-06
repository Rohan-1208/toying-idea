import { Link } from "react-router-dom";
import type { Product } from "../lib/types";
import { categoryLabelForProduct } from "../lib/categories";
import { ProductImage } from "./ProductImage";
import { StarRating } from "./StarRating";
import { formatINR } from "../lib/format";
import { useCart } from "../context/CartContext";

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const { add } = useCart();
  const reviewCount = product.reviewCount ?? 0;
  const category = categoryLabelForProduct(product);

  return (
    <article className="group flex flex-col [content-visibility:auto] [contain-intrinsic-size:auto_360px]">
      <Link
        to={`/product/${product.slug}`}
        className="relative block aspect-square overflow-hidden rounded-2xl border border-line bg-[#F3EEE6] shadow-[0_1px_0_rgba(32,33,36,0.04)] transition duration-300 group-hover:-translate-y-0.5 group-hover:border-clay/35 group-hover:shadow-[0_12px_28px_rgba(32,33,36,0.08)]"
      >
        <ProductImage
          product={product}
          width={480}
          priority={priority}
          rounded="rounded-none"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/25 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            add(product, 1);
          }}
          className="absolute bottom-2.5 right-2.5 rounded-full bg-clay px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-md shadow-clay/30 transition sm:bottom-3 sm:right-3 sm:px-4 sm:py-2 sm:text-xs md:translate-y-1 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100"
        >
          Add
        </button>
      </Link>

      <div className="mt-3 flex items-start justify-between gap-3 sm:mt-3.5">
        <div className="min-w-0">
          {category ? (
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">{category}</p>
          ) : null}
          <Link
            to={`/product/${product.slug}`}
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
          <span className="font-card text-lg font-semibold tracking-wide text-ink sm:text-xl">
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
