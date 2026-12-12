import { uploadImageBytes } from "./openai.js";

const MAX_DATA_URL_CHARS = 1_800_000; // ~1.3MB binary

function parseDataUrl(dataUrl: string): { bytes: Buffer; contentType: string; ext: string } | null {
  const m = /^data:(image\/(jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl.trim());
  if (!m) return null;
  const contentType = m[1].toLowerCase().replace("image/jpg", "image/jpeg");
  const ext = contentType === "image/jpeg" ? "jpg" : contentType.split("/")[1] || "jpg";
  try {
    const bytes = Buffer.from(m[3].replace(/\s+/g, ""), "base64");
    if (!bytes.length || bytes.length > 1_400_000) return null;
    return { bytes, contentType, ext };
  } catch {
    return null;
  }
}

/** Customer photos arrive as data URLs; store them and keep only public links. */
export async function resolveDataImages(input: unknown, prefix: string, max = 3): Promise<string[]> {
  if (!Array.isArray(input)) return [];
  const out: string[] = [];
  for (const item of input.slice(0, max)) {
    if (typeof item !== "string" || !item.trim()) continue;
    const value = item.trim();
    if (/^https?:\/\//i.test(value)) {
      out.push(value.slice(0, 500));
      continue;
    }
    if (value.startsWith("data:image/") && value.length <= MAX_DATA_URL_CHARS) {
      const parsed = parseDataUrl(value);
      if (!parsed) continue;
      out.push(await uploadImageBytes(parsed.bytes, `${prefix}-${Date.now()}.${parsed.ext}`, parsed.contentType));
    }
  }
  return out;
}
