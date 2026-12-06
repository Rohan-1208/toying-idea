import type { Product } from "./types";

export type CatalogCategory = {
  id: string;
  label: string;
  short: string;
  description: string;
  /** Path used in links and collection pages. */
  href: string;
  /** Supabase collection_name when the category maps 1:1. */
  collection?: string;
  /** Client/API search when there is no collection id (e.g. F1). */
  q?: string;
  /** Static page instead of a product grid (custom orders). */
  page?: string;
  /** Optional designed cover for home / collections cards. */
  cover?: string;
  well: string;
  accent: string;
  hero: string;
};

/**
 * Single public category model for home, shop filters, nav, footer, and collection pages.
 * Collection ids must match products.collection_name in Supabase.
 */
export const CATALOG_CATEGORIES: CatalogCategory[] = [
  {
    id: "character-figures",
    label: "Figurines",
    short: "Heroes, small enough to keep.",
    description: "Character pieces and shelf companions — printed to order.",
    href: "/collections/character-figures",
    collection: "character-figures",
    well: "bg-gold",
    accent: "text-clay-deep",
    hero: "bg-[#fff4ea]",
  },
  {
    id: "f1-motorsport",
    label: "F1 & motorsport",
    short: "From the track to the table.",
    description: "Racing-inspired desk pieces, logos, and track maps.",
    href: "/collections/f1-motorsport",
    collection: "f1-motorsport",
    q: "f1",
    well: "bg-teal-light",
    accent: "text-teal-deep",
    hero: "bg-[#e7f8fb]",
  },
  {
    id: "keychains-charms",
    label: "Keyrings",
    short: "Letters, charms, and clips.",
    description: "Pocket-sized pieces for keys, bags, and everyday carry.",
    href: "/collections/keychains-charms",
    collection: "keychains-charms",
    cover: "/categories/keyrings.jpg",
    well: "bg-clay-light",
    accent: "text-clay-deep",
    hero: "bg-[#fff0e8]",
  },
  {
    id: "pyot",
    label: "Paint-your-own",
    short: "Same figure. Your colours.",
    description: "Bring a model or idea — we quote it before anything is printed.",
    href: "/pyot",
    page: "/pyot",
    well: "bg-gold-light",
    accent: "text-clay-deep",
    hero: "bg-[#fff8dc]",
  },
  {
    id: "home-decor",
    label: "Home & desk",
    short: "For the shelf and the desk.",
    description: "Lamps, planters, organisers, and objects for a room.",
    href: "/collections/home-decor",
    collection: "home-decor",
    cover: "/categories/home-desk.jpg",
    well: "bg-teal",
    accent: "text-teal-deep",
    hero: "bg-[#e7f8fb]",
  },
  {
    id: "festive-seasonal",
    label: "Festive",
    short: "For the season you are in.",
    description: "Seasonal pieces and festival gifts, printed when you order.",
    href: "/collections/festive-seasonal",
    collection: "festive-seasonal",
    cover: "/categories/festive.jpg",
    well: "bg-[#ffe0c2]",
    accent: "text-clay-deep",
    hero: "bg-[#fff0e8]",
  },
  {
    id: "custom-personal",
    label: "Gifts",
    short: "Made with a name on it.",
    description: "Personalised pieces built around a person, not a shelf.",
    href: "/collections/custom-personal",
    collection: "custom-personal",
    cover: "/categories/gifts.jpg",
    well: "bg-clay",
    accent: "text-clay-deep",
    hero: "bg-[#fff4ea]",
  },
];

export const SHOP_FILTERS = [
  { id: "", label: "All" },
  ...CATALOG_CATEGORIES.filter((c) => !c.page).map((c) => ({ id: c.id, label: c.label })),
] as const;

const LEGACY_CATEGORY_MAP: Record<string, string> = {
  home: "home-decor",
  collectibles: "character-figures",
  keychains: "keychains-charms",
  seasonal: "festive-seasonal",
  custom: "custom-personal",
  racing: "f1-motorsport",
  automotive: "f1-motorsport",
  lighting: "home-decor",
  "home decor": "home-decor",
  toys: "character-figures",
};

function normalizeCategoryToken(value: string): string {
  const raw = value.trim().toLowerCase();
  if (!raw) return "";
  if (CATALOG_CATEGORIES.some((c) => c.id === raw)) return raw;
  return LEGACY_CATEGORY_MAP[raw] || raw;
}

/** Product's canonical storefront category id, if known. */
export function productCategoryId(product: Product): string | null {
  const tokens = [product.collectionName, product.category, ...(product.categories || [])]
    .filter(Boolean)
    .map((t) => normalizeCategoryToken(String(t)));
  for (const id of tokens) {
    if (CATALOG_CATEGORIES.some((c) => c.id === id && !c.page)) return id;
  }
  return null;
}

export function categoryLabelForProduct(product: Product): string {
  const id = productCategoryId(product);
  return getCategory(id)?.label || product.collectionName || product.category || "";
}

export function getCategory(id: string | null | undefined): CatalogCategory | undefined {
  if (!id) return undefined;
  return CATALOG_CATEGORIES.find((c) => c.id === id);
}

export function resolveCategoryId(params: { collection?: string | null; category?: string | null; q?: string | null }): string {
  const collection = params.collection || "";
  if (collection && CATALOG_CATEGORIES.some((c) => c.id === collection)) return collection;
  if (params.category && LEGACY_CATEGORY_MAP[params.category]) return LEGACY_CATEGORY_MAP[params.category];
  if (params.q && /f1|racing|motor/i.test(params.q)) return "f1-motorsport";
  return collection;
}

export function listQueryForCategory(cat: CatalogCategory | undefined): { collection?: string; q?: string } {
  if (!cat || cat.page) return {};
  if (cat.collection) return { collection: cat.collection };
  if (cat.q) return { q: cat.q };
  return {};
}

/** Strict match on collection / categories — no loose name regex. */
export function productMatchesCategory(product: Product, cat: CatalogCategory): boolean {
  if (!cat || cat.page) return false;
  return productCategoryId(product) === cat.id;
}

export function startingPrice(products: Product[], cat: CatalogCategory): number | null {
  const prices = products.filter((p) => productMatchesCategory(p, cat)).map((p) => p.price).filter((n) => n > 0);
  if (!prices.length) return null;
  return Math.min(...prices);
}

export function productHasPhoto(product: Product): boolean {
  return Boolean(product.thumbnail || product.images?.[0]);
}
