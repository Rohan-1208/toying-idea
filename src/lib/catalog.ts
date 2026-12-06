import { api } from "./api";
import { normalizeCatalog } from "./product-normalize";
import type { Product } from "./types";

const STORAGE_KEY = "ti_catalog_v5";
const TTL_MS = 15 * 60 * 1000;
const STALE_MS = 60 * 60 * 1000;

type CatalogSnapshot = {
  at: number;
  items: Product[];
  total: number;
};

let memory: CatalogSnapshot | null = null;
let inflight: Promise<CatalogSnapshot> | null = null;

function readSession(): CatalogSnapshot | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CatalogSnapshot;
    if (!parsed?.items || !Array.isArray(parsed.items) || !parsed.at) return null;
    if (Date.now() - parsed.at > STALE_MS) return null;
    // Re-apply storefront rules so a copy saved before a rule change (e.g. a newly hidden product) obeys it.
    const items = normalizeCatalog(parsed.items);
    return { ...parsed, items, total: items.length };
  } catch {
    return null;
  }
}

function writeSession(snap: CatalogSnapshot) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snap));
  } catch {
    /* ignore quota */
  }
}

async function fetchCatalog(): Promise<CatalogSnapshot> {
  const res = await api.products.list({ limit: "500" });
  const items = normalizeCatalog(res.items || []);
  const snap: CatalogSnapshot = {
    at: Date.now(),
    items,
    total: items.length,
  };
  memory = snap;
  writeSession(snap);
  return snap;
}

function refreshInBackground() {
  if (inflight) return;
  inflight = fetchCatalog().finally(() => {
    inflight = null;
  });
}

/** Shared catalog — warm cache + stale-while-revalidate across Home/Shop/Collections. */
export async function loadCatalog(opts?: { force?: boolean }): Promise<CatalogSnapshot> {
  if (!opts?.force) {
    if (memory && Date.now() - memory.at < TTL_MS) return memory;
    const session = readSession();
    if (session) {
      memory = session;
      if (Date.now() - session.at >= TTL_MS) refreshInBackground();
      return session;
    }
  }
  if (inflight) return inflight;
  inflight = fetchCatalog().finally(() => {
    inflight = null;
  });
  return inflight;
}

/** The catalog's copy of a product, if it is already cached, so a product page can render at once. */
export function peekProduct(slug: string): Product | null {
  const snap = memory || readSession();
  return snap?.items.find((p) => p.slug === slug) || null;
}

/** Kick off catalog fetch early (nav / app boot) without blocking render. */
export function prefetchCatalog() {
  void loadCatalog();
}

export function filterCatalog(
  items: Product[],
  opts: { q?: string; collection?: string; category?: string } = {}
): Product[] {
  let list = items;
  const q = opts.q?.trim().toLowerCase();
  if (q) {
    list = list.filter((p) => {
      const hay = [p.name, p.tagline, p.shortDescription, p.collectionName, ...(p.tags || []), ...(p.categories || [])]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }
  if (opts.collection) {
    const c = opts.collection.toLowerCase();
    list = list.filter((p) => (p.collectionName || "").toLowerCase() === c);
  }
  if (opts.category) {
    const c = opts.category.toLowerCase();
    list = list.filter(
      (p) =>
        (p.category || "").toLowerCase() === c ||
        (p.categories || []).some((x) => x.toLowerCase() === c)
    );
  }
  return list;
}

export function invalidateCatalog() {
  memory = null;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
