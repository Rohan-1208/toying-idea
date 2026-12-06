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
  /** Photo-only cover (4:3); labels and prices are drawn live on top. */
  cover: string;
};

/**
 * Single public category model for home, shop filters, nav, footer, and collection pages.
 * Collection ids must match products.collection_name in Supabase.
 */
export const CATALOG_CATEGORIES: CatalogCategory[] = [
  {
    id: "character-figures",
    cover: "/categories/cover-character-figures.jpg",
    label: "Figurines",
    short: "Heroes, small enough to keep.",
    description: "Character pieces and shelf companions — printed to order.",
    href: "/collections/character-figures",
    collection: "character-figures",
  },
  {
    id: "f1-motorsport",
    cover: "/categories/cover-f1-motorsport.jpg",
    label: "F1 & motorsport",
    short: "From the track to the table.",
    description: "Racing-inspired desk pieces, logos, and track maps.",
    href: "/collections/f1-motorsport",
    collection: "f1-motorsport",
    q: "f1",
  },
  {
    id: "keychains-charms",
    cover: "/categories/cover-keychains-charms.jpg",
    label: "Keyrings",
    short: "Letters, charms, and clips.",
    description: "Pocket-sized pieces for keys, bags, and everyday carry.",
    href: "/collections/keychains-charms",
    collection: "keychains-charms",
  },
  {
    id: "pyot",
    cover: "/categories/cover-pyot.jpg",
    label: "Paint-your-own",
    short: "Same figure. Your colours.",
    description: "Bring a model or idea — we quote it before anything is printed.",
    href: "/pyot",
    page: "/pyot",
  },
  {
    id: "home-decor",
    cover: "/categories/cover-home-decor.jpg",
    label: "Home & desk",
    short: "For the shelf and the desk.",
    description: "Lamps, planters, organisers, and objects for a room.",
    href: "/collections/home-decor",
    collection: "home-decor",
  },
  {
    id: "festive-seasonal",
    cover: "/categories/cover-festive-seasonal.jpg",
    label: "Festive",
    short: "For the season you are in.",
    description: "Seasonal pieces and festival gifts, printed when you order.",
    href: "/collections/festive-seasonal",
    collection: "festive-seasonal",
  },
  {
    id: "custom-personal",
    cover: "/categories/cover-custom-personal.jpg",
    label: "Gifts",
    short: "Personal, practical, a little cheeky.",
    description: "Personalised pieces, accessories and quirky gifts for the people you know.",
    href: "/collections/custom-personal",
    collection: "custom-personal",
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

export function categoryCount(products: Product[], cat: CatalogCategory): number {
  return products.filter((p) => productMatchesCategory(p, cat)).length;
}

export function productHasPhoto(product: Product): boolean {
  return Boolean(product.thumbnail || product.images?.[0]);
}
