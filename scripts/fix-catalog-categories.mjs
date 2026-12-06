/**
 * Deactivate seed mocks and assign each product to the correct public collection.
 * Usage: node scripts/fix-catalog-categories.mjs
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvFile(name) {
  const path = resolve(process.cwd(), name);
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split(/\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (!v) continue;
    if (!process.env[m[1]]) process.env[m[1]] = v;
  }
}

loadEnvFile(".env");
loadEnvFile(".env.local");

const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "";
if (!url || !key) {
  console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false } });

const MOCK_SLUGS = ["aura-rocket", "nova-bear", "orbit-dino", "hearth-keychain"];

/** Prefer explicit overrides, then heuristics. */
const FORCE = {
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
  "valentines-collection": "festive-seasonal",
  "love-box-surprise": "festive-seasonal",
  "christmas-santa-decor": "festive-seasonal",
  "holiday-capybara-collection": "festive-seasonal",
  "ho-ho-ho-decor-set": "festive-seasonal",
  "articulated-sitting-snowman": "festive-seasonal",
  "2026-party-glasses": "festive-seasonal",
};

const RULES = [
  { id: "f1-motorsport", re: /\bf1\b|motorsport|motogp|formula|mustang|porsche|racing|circuit|track map/i },
  { id: "keychains-charms", re: /keychain|keyring|charm|hair stick|pet batman/i },
  { id: "festive-seasonal", re: /festive|season|christmas|santa|valentine|diwali|holiday|party glasses|love heart|love box/i },
  { id: "custom-personal", re: /custom|make it yours|photo figure|name décor|name decor|art blank/i },
  { id: "home-decor", re: /lamp|planter|organiser|organizer|coaster|vase|desk|shelf|frame|wall art|decor|décor|lighting/i },
  { id: "character-figures", re: /figure|figurine|collectible|flexi|fidget|sculpt|idol|murti|buddy|helmet|jeep|sword|stance|guardian|chicken|snowman|stitch|simpson|harry|potter|pikachu|psyduck|charizard|ganesha|parshwanath|skeleton|skull|robo|galactic|armored|anime|rebel|caterpillar|gecko|maze|piggy/i },
];

function resolveCollection(row) {
  const slug = String(row.slug || "");
  if (FORCE[slug]) return FORCE[slug];
  const blob = [row.name, row.slug, row.category, row.collection_name, ...(row.categories || []), ...(row.tags || [])]
    .filter(Boolean)
    .join(" ");
  for (const rule of RULES) {
    if (rule.re.test(blob)) return rule.id;
  }
  const existing = String(row.collection_name || "");
  if (
    [
      "character-figures",
      "f1-motorsport",
      "keychains-charms",
      "home-decor",
      "festive-seasonal",
      "custom-personal",
    ].includes(existing)
  ) {
    return existing;
  }
  return "character-figures";
}

function mergeCategories(existing, collection) {
  const set = new Set(
    (existing || [])
      .map((c) => String(c).trim())
      .filter(Boolean)
      .filter((c) => !/^(collectibles|toys|home decor|lighting|racing|automotive|seasonal|keychains|custom|gifts)$/i.test(c))
  );
  set.add(collection);
  return [...set];
}

const { data, error } = await sb.from("products").select("id,slug,name,category,categories,collection_name,tags,active");
if (error) {
  console.error(error);
  process.exit(1);
}

let deactivated = 0;
let updated = 0;

for (const row of data || []) {
  if (MOCK_SLUGS.includes(row.slug)) {
    const { error: err } = await sb
      .from("products")
      .update({ active: false, featured: false, featured_rank: null, updated_at: new Date().toISOString() })
      .eq("id", row.id);
    if (err) console.error("deactivate", row.slug, err.message);
    else {
      deactivated += 1;
      console.log("deactivated mock", row.slug);
    }
    continue;
  }

  const collection = resolveCollection(row);
  const categories = mergeCategories(row.categories, collection);
  const same =
    row.collection_name === collection &&
    JSON.stringify([...(row.categories || [])].sort()) === JSON.stringify([...categories].sort());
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
  if (err) console.error("update", row.slug, err.message);
  else {
    updated += 1;
    console.log("categorized", row.slug, "→", collection);
  }
}

console.log(JSON.stringify({ deactivated, updated, total: (data || []).length }, null, 2));
