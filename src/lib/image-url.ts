/**
 * Normalize image URLs for display — Google Drive, Shopify CDN sizing,
 * relative paths, and responsive srcSet helpers.
 */

const DRIVE_HOSTS = ["drive.google.com", "docs.google.com"];

export function extractGoogleDriveId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!DRIVE_HOSTS.includes(parsed.hostname)) return null;

    const fromPath = parsed.pathname.match(/\/file\/d\/([^/]+)/)?.[1];
    if (fromPath) return fromPath;

    const fromQuery = parsed.searchParams.get("id");
    if (fromQuery) return fromQuery;

    return null;
  } catch {
    return null;
  }
}

export function toGoogleDriveImageUrl(fileId: string, size = 800): string {
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w${Math.round(size)}`;
}

function isShopifyHost(host: string) {
  return host.includes("cdn.shopify.com") || host.includes("shopify.com");
}

/** Request a resized Shopify CDN asset when possible. */
export function withImageWidth(src: string, width?: number): string {
  if (!src || !width || width <= 0) return src;
  try {
    const url = new URL(src);
    if (isShopifyHost(url.hostname)) {
      url.searchParams.set("width", String(Math.round(width)));
      return url.toString();
    }
    const driveId = extractGoogleDriveId(src);
    if (driveId) return toGoogleDriveImageUrl(driveId, Math.min(width, 1600));
  } catch {
    // keep original
  }
  return src;
}

export function normalizeImageUrl(src: string, width = 800): string {
  if (!src) return "";
  if (src.startsWith("data:")) return src;

  const driveId = extractGoogleDriveId(src);
  if (driveId) return toGoogleDriveImageUrl(driveId, Math.min(width, 1600));

  if (src.startsWith("http://") || src.startsWith("https://")) {
    return withImageWidth(src, width);
  }
  return src.startsWith("/") ? src : `/${src}`;
}

export function normalizeImageList(urls?: string[], width = 1200): string[] {
  return (urls || []).map((u) => normalizeImageUrl(u, width)).filter(Boolean);
}

const SRCSET_WIDTHS = [240, 320, 480, 640, 800, 960, 1200, 1600] as const;

/** Build a responsive srcSet for Drive / Shopify URLs. Local paths return "". */
export function buildImageSrcSet(src: string, maxWidth = 1200): string {
  if (!src || src.startsWith("data:") || src.startsWith("/")) return "";
  const widths = SRCSET_WIDTHS.filter((w) => w <= maxWidth + 40);
  if (!widths.length) return "";

  try {
    const url = new URL(src);
    if (isShopifyHost(url.hostname) || extractGoogleDriveId(src)) {
      return widths.map((w) => `${normalizeImageUrl(src, w)} ${w}w`).join(", ");
    }
  } catch {
    return "";
  }
  return "";
}
