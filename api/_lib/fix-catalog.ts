import { getSupabase, publicStorageUrl } from "./supabase.js";
import { throwIf } from "./map.js";

const isShopifyUrl = (u: string) => /(^|\.)shopify\.com$/i.test(safeHost(u));

function safeHost(u: string) {
  try {
    return new URL(u).hostname;
  } catch {
    return "";
  }
}

async function copyToStorage(src: string, path: string): Promise<string> {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`${res.status} fetching ${src}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  const { error } = await getSupabase()
    .storage.from("product-images")
    .upload(path, bytes, { contentType: res.headers.get("content-type") || "image/jpeg", upsert: true });
  throwIf(error);
  return publicStorageUrl(path);
}

/**
 * Copy product photos off the retired Shopify CDN into Supabase Storage, a few products per call
 * (serverless time limit). Call again until `remaining` is 0. Safe to re-run: paths are deterministic.
 */
export async function runImageMirror(limit = 4) {
  const sb = getSupabase();
  const { data, error } = await sb.from("products").select("id,slug,images,thumbnail");
  throwIf(error);
  const pending = (data || []).filter(
    (r) => isShopifyUrl(String(r.thumbnail || "")) || ((r.images as string[]) || []).some(isShopifyUrl)
  );

  const failed: string[] = [];
  let migrated = 0;
  for (const row of pending.slice(0, limit)) {
    const slug = String(row.slug);
    try {
      const images = await Promise.all(
        ((row.images as string[]) || []).map((u, i) => {
          if (!isShopifyUrl(u)) return u;
          const name = new URL(u).pathname.split("/").pop() || `${i}.jpg`;
          return copyToStorage(u, `products/${slug}/${name}`);
        })
      );
      // Shop cards load the thumbnail: store a 480px copy so the grid stays light.
      const thumbSrc = String(row.thumbnail || "") || ((row.images as string[]) || [])[0] || "";
      let thumbnail = String(row.thumbnail || "");
      if (isShopifyUrl(thumbSrc)) {
        const url = new URL(thumbSrc);
        url.searchParams.set("width", "480");
        thumbnail = await copyToStorage(url.toString(), `products/${slug}/thumb-${url.pathname.split("/").pop()}`);
      }
      const { error: err } = await sb
        .from("products")
        .update({ images, thumbnail, updated_at: new Date().toISOString() })
        .eq("id", row.id);
      throwIf(err);
      migrated += 1;
    } catch (e) {
      failed.push(`${slug}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return { ok: true as const, migrated, failed, remaining: pending.length - migrated };
}

const MOCK_SLUGS = ["aura-rocket", "nova-bear", "orbit-dino", "hearth-keychain"];

const FORCE: Record<string, string> = {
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

function resolveCollection(row: Record<string, unknown>) {
  const slug = String(row.slug || "");
  if (FORCE[slug]) return FORCE[slug];
  const blob = [
    row.name,
    row.slug,
    row.category,
    row.collection_name,
    ...((row.categories as string[]) || []),
    ...((row.tags as string[]) || []),
  ]
    .filter(Boolean)
    .join(" ");
  for (const rule of RULES) {
    if (rule.re.test(blob)) return rule.id;
  }
  const existing = String(row.collection_name || "");
  return KNOWN.has(existing) ? existing : "character-figures";
}

export async function runCatalogFix() {
  const sb = getSupabase();
  const { data, error } = await sb.from("products").select("id,slug,name,category,categories,collection_name,tags,active");
  throwIf(error);

  let deactivated = 0;
  let updated = 0;

  for (const row of data || []) {
    if (MOCK_SLUGS.includes(String(row.slug))) {
      const { error: err } = await sb
        .from("products")
        .update({ active: false, featured: false, featured_rank: null, updated_at: new Date().toISOString() })
        .eq("id", row.id);
      throwIf(err);
      deactivated += 1;
      continue;
    }

    const collection = resolveCollection(row as Record<string, unknown>);
    const categories = Array.from(
      new Set([...(((row.categories as string[]) || []).filter((c) => KNOWN.has(c) || c === collection)), collection])
    );
    const same =
      row.collection_name === collection &&
      JSON.stringify([...((row.categories as string[]) || [])].sort()) === JSON.stringify([...categories].sort());
    if (same) continue;

    const { error: err } = await sb
      .from("products")
      .update({
        collection_name: collection,
        categories,
        category: collection,
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id);
    throwIf(err);
    updated += 1;
  }

  return { ok: true as const, deactivated, updated, total: (data || []).length };
}
