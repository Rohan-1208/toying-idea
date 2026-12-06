import type { Product, ProductVariant } from "./types";
import { normalizeImageUrl } from "./image-url";

export function isBundleProduct(product: Pick<Product, "pricingMode" | "variants">): boolean {
  return product.pricingMode === "bundle";
}

const NON_CUSTOM_KEYS = new Set(["variantId", "variantLabel", "bundle", "finish", "color"]);

export function cartLineKey(slug: string, options?: Record<string, string>) {
  const base = options?.variantId && !options.bundle ? `${slug}::${options.variantId}` : slug;
  // Different customizations (e.g. two names) must stay separate lines.
  const custom = Object.entries(options || {})
    .filter(([k, v]) => v && !NON_CUSTOM_KEYS.has(k))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("|");
  return custom ? `${base}::${custom}` : base;
}

export function resolveVariant(product: Product, variantId?: string): ProductVariant | undefined {
  if (isBundleProduct(product)) return undefined;
  const variants = product.variants?.filter((v) => v.inStock !== false) || [];
  if (!variants.length) return undefined;
  return variants.find((v) => v.id === variantId) || variants[0];
}

export function resolveProductPrice(product: Product, variantId?: string): number {
  if (isBundleProduct(product)) return product.price;
  const variant = resolveVariant(product, variantId);
  return variant?.price?.amount ?? product.price;
}

export function resolveProductImage(product: Product, width = 320): string {
  const raw = product.thumbnail || product.images?.[0] || "";
  return normalizeImageUrl(raw, width);
}

export function bundleIncludes(product: Product): string[] {
  if (!isBundleProduct(product)) return [];
  return (product.variants || [])
    .map((v) => v.label)
    .filter((label) => label && !/^whole collection$/i.test(label.trim()));
}
