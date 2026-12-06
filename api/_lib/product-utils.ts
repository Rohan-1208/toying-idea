import type { Product } from "./app-types.js";

type VariantLike = {
  id: string;
  label: string;
  inStock?: boolean;
  price?: { amount?: number };
};

export function isBundleProduct(product: Pick<Product, "pricingMode">): boolean {
  return product.pricingMode === "bundle";
}

export function resolveVariantPrice(product: Product, variantId?: string): number {
  if (isBundleProduct(product)) return product.price;
  const variants = (product.variants || []) as VariantLike[];
  if (!variants.length) return product.price;
  const variant =
    variants.find((v) => v.id === variantId && v.inStock !== false) ||
    variants.find((v) => v.inStock !== false);
  return variant?.price?.amount ?? product.price;
}

export function resolveVariantLabel(product: Product, variantId?: string): string {
  const variants = (product.variants || []) as VariantLike[];
  // A single option ("PLA / Standard") isn't a choice, so keep it out of the order line name.
  if (variants.length < 2 || !variantId) return "";
  return variants.find((v) => v.id === variantId)?.label || "";
}
