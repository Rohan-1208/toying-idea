import { Link } from "react-router-dom";
import type { CatalogCategory } from "../lib/categories";
import { formatINR } from "../lib/format";

/** One category: its cover photo, name, and live starting price. Used on Home, Shop and Collections. */
export function CategoryTile({
  cat,
  from,
  count,
  size = "md",
}: {
  cat: CatalogCategory;
  from?: number | null;
  count?: number;
  size?: "sm" | "md" | "lg";
}) {
  const meta = [from != null ? `From ${formatINR(from)}` : cat.short, count ? `${count} pieces` : ""]
    .filter(Boolean)
    .join(" · ");
  return (
    <Link
      to={cat.href}
      className="group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-ink/5 outline-none ring-clay ring-offset-2 ring-offset-cream focus-visible:ring-2"
    >
      <img
        src={cat.cover}
        alt=""
        width={960}
        height={720}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-3.5 pb-3 pt-12 sm:px-4 sm:pb-3.5">
        <h3
          className={`font-display font-semibold leading-tight tracking-[-0.02em] text-white ${
            size === "lg" ? "text-2xl" : size === "sm" ? "text-base" : "text-lg"
          }`}
        >
          {cat.label}
        </h3>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/85 sm:text-[13px]">
          <span className="line-clamp-1">{meta}</span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden
            className="shrink-0 transition-transform duration-300 group-hover:translate-x-0.5"
          >
            <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </p>
      </div>
    </Link>
  );
}
