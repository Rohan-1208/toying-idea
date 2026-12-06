import type { Product } from "./types";

/** Listings kept in the database but hidden from the storefront. */
export const HIDDEN_PRODUCT_SLUGS = new Set([
  // Legacy seed listings with no photos.
  "aura-rocket",
  "nova-bear",
  "orbit-dino",
  "hearth-keychain",
  // Stall keyrings with cut-out catalogue photos; removed at the owner's request.
  "eevee-keyring",
  "ms-pac-man-keyring",
  "deadpool-keyring",
  "black-panther-keyring",
  "mclaren-keyring",
  "spider-keyring",
  "lego-love-couple-keyring",
  "kitty-outline-keyring",
  "bear-keyring",
  "donut-keyring",
]);

/** Explicit collection overrides for known mis-tagged catalog rows. */
const SLUG_COLLECTION: Record<string, string> = {
  "f1-collection": "f1-motorsport",
  "mustang-display-stand": "f1-motorsport",
  "porsche-gt3-wall-art": "f1-motorsport",
  "motogp-circuit-board": "f1-motorsport",
  "warm-glow-lamp": "home-decor",
  "plantosaurus-planter": "home-decor",
  "geometric-planters": "home-decor",
  "desk-organizer": "home-decor",
  "mini-organizer-shelf": "home-decor",
  "mini-jacket-organizer": "home-decor",
  "abstract-vase": "home-decor",
  "forever-tulip": "home-decor",
  "ocean-wave-coasters": "home-decor",
  "snowflake-coaster-set": "home-decor",
  "canvas-photo-frame": "home-decor",
  "naruto-wall-art": "home-decor",
  "make-it-yours-custom": "custom-personal",
  "custom-photo-figure": "custom-personal",
  "custom-name-decor": "custom-personal",
  "kakashi-art-blank": "custom-personal",
  "custom-name-keychain": "keychains-charms",
  "custom-spotify-keychain": "keychains-charms",
  "flexi-love-cat-keyring": "keychains-charms",
  "valentines-collection": "festive-seasonal",
  "love-box-surprise": "festive-seasonal",
  "christmas-santa-decor": "festive-seasonal",
  "holiday-capybara-collection": "festive-seasonal",
  "ho-ho-ho-decor-set": "festive-seasonal",
  "articulated-sitting-snowman": "festive-seasonal",
  "2026-party-glasses": "festive-seasonal",
  "porsche-keychain": "keychains-charms",
  "layered-skulls": "home-decor",
  // Not keyrings: accessories and quirky gifts.
  "lighter-collection": "custom-personal",
  "pet-batman-mask": "custom-personal",
  "skull-hair-stick": "custom-personal",
  // Figures that were filed under home & desk.
  "angry-baby-chicken": "character-figures",
  "psyduck-figure": "character-figures",
  "rebel-mini-figure": "character-figures",
  "stitch-figure": "character-figures",
  "galactic-buddy": "character-figures",
  "coffee-cup-buddy": "character-figures",
  // Decor pieces and desk toys that were filed under figurines.
  "balance-freedom-sculpture": "home-decor",
  "floating-form-sculpt": "home-decor",
  "twist-maze-puzzle": "home-decor",
  "fidget-cubes": "home-decor",
  // Car culture belongs with motorsport.
  "garage-key-holder": "f1-motorsport",
};

const RULES: Array<{ id: string; re: RegExp }> = [
  { id: "f1-motorsport", re: /\bf1\b|motorsport|motogp|formula|mustang|porsche|racing|circuit/i },
  { id: "keychains-charms", re: /keychain|keyring|charm|hair stick/i },
  { id: "festive-seasonal", re: /festive|season|christmas|santa|valentine|diwali|holiday|party glasses|love box|love heart/i },
  { id: "custom-personal", re: /custom|make it yours|photo figure|name décor|name decor|art blank/i },
  { id: "home-decor", re: /lamp|planter|organiser|organizer|coaster|vase|desk|shelf|frame|wall art|lighting/i },
  {
    id: "character-figures",
    re: /figure|figurine|collectible|flexi|fidget|sculpt|idol|murti|buddy|helmet|jeep|sword|stitch|simpson|potter|pikachu|psyduck|charizard|ganesha|skeleton|skull|caterpillar|gecko|maze/i,
  },
];

const KNOWN = new Set([
  "character-figures",
  "f1-motorsport",
  "keychains-charms",
  "home-decor",
  "festive-seasonal",
  "custom-personal",
]);

function resolveCollection(product: Product): string {
  const slug = product.slug || "";
  if (SLUG_COLLECTION[slug]) return SLUG_COLLECTION[slug];

  const blob = [product.name, product.slug, product.category, product.collectionName, ...(product.categories || []), ...(product.tags || [])]
    .filter(Boolean)
    .join(" ");

  for (const rule of RULES) {
    if (rule.re.test(blob)) return rule.id;
  }

  if (product.collectionName && KNOWN.has(product.collectionName)) return product.collectionName;
  return "character-figures";
}

export function isStorefrontProduct(product: Product): boolean {
  if (!product?.slug) return false;
  if (HIDDEN_PRODUCT_SLUGS.has(product.slug)) return false;
  if (!product.thumbnail && !(product.images && product.images[0])) return false;
  return product.active !== false;
}

/** Rewrite collection fields so shop filters and category pages stay consistent. */
export function normalizeProduct(product: Product): Product {
  const collection = resolveCollection(product);
  const categories = Array.from(
    new Set([...(product.categories || []).filter((c) => KNOWN.has(c) || c === collection), collection])
  );
  return {
    ...product,
    collectionName: collection,
    category: collection,
    categories,
  };
}

export function normalizeCatalog(items: Product[]): Product[] {
  return items.filter(isStorefrontProduct).map(normalizeProduct);
}
