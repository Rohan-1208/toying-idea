import type { Product } from "../lib/types";
import { buildImageSrcSet, normalizeImageUrl } from "../lib/image-url";

const GRADIENTS: [string, string][] = [
  ["#F8F5EF", "#E6E1D9"],
  ["#FFFFFF", "#EFEAE2"],
  ["#F8F5EF", "#FFD52E"],
  ["#FFFFFF", "#28C6D8"],
  ["#F8F5EF", "#FF6B21"],
  ["#EFEAE2", "#202124"],
];

function hash(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function ProductImage({
  product,
  className = "",
  rounded = "rounded-2xl",
  width = 600,
  priority = false,
  fit = "cover",
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw",
}: {
  product: Product;
  className?: string;
  rounded?: string;
  /** Target display width for CDN/Drive resizing */
  width?: number;
  priority?: boolean;
  fit?: "cover" | "contain";
  sizes?: string;
}) {
  const raw = product.thumbnail || product.images?.[0] || "";
  const img = normalizeImageUrl(raw, width);
  const srcSet = buildImageSrcSet(raw, Math.max(width, 960));

  if (img) {
    return (
      <img
        src={img}
        srcSet={srcSet || undefined}
        alt={product.name}
        width={width}
        height={width}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "low"}
        sizes={sizes}
        className={`h-full w-full ${fit === "contain" ? "object-contain" : "object-cover"} ${rounded} ${className}`}
      />
    );
  }

  const [a, b] = GRADIENTS[hash(product.slug) % GRADIENTS.length];
  const initials = product.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${rounded} ${className}`}
      style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}
    >
      <svg className="absolute inset-0 h-full w-full opacity-30" viewBox="0 0 100 100" preserveAspectRatio="none">
        <g fill="#FBF6EC">
          <rect x="14" y="60" width="14" height="14" rx="2" transform="rotate(-8 21 67)" />
          <rect x="68" y="20" width="12" height="12" rx="2" transform="rotate(12 74 26)" />
          <rect x="74" y="64" width="16" height="16" rx="2" transform="rotate(-6 82 72)" />
        </g>
      </svg>
      <span className="relative font-display text-4xl font-semibold text-ink/70">{initials}</span>
    </div>
  );
}
