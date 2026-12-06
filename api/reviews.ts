import type { VercelRequest, VercelResponse } from "@vercel/node";
import { withApi, methodNotAllowed, readBody } from "./_lib/http.js";
import { getSupabase } from "./_lib/supabase.js";
import { mapReview, packReviewBody, throwIf } from "./_lib/map.js";
import { verifyAdmin } from "./_lib/auth.js";
import { requireString } from "./_lib/validate.js";
import { uploadImageBytes } from "./_lib/openai.js";

const MAX_IMAGES = 3;
const MAX_DATA_URL_CHARS = 1_800_000; // ~1.3MB binary

async function reviewSummary(slug: string) {
  const sb = getSupabase();
  const { data, error } = await sb.from("reviews").select("rating").eq("slug", slug.toLowerCase()).eq("status", "approved");
  throwIf(error);
  const ratings = (data || []).map((r) => Number(r.rating));
  const count = ratings.length;
  const average = count ? Math.round((ratings.reduce((s, n) => s + n, 0) / count) * 10) / 10 : 5;
  return { average, count };
}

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

async function resolveReviewImages(input: unknown): Promise<string[]> {
  if (!Array.isArray(input)) return [];
  const out: string[] = [];
  for (const item of input.slice(0, MAX_IMAGES)) {
    if (typeof item !== "string" || !item.trim()) continue;
    const value = item.trim();
    if (/^https?:\/\//i.test(value)) {
      out.push(value.slice(0, 500));
      continue;
    }
    if (value.startsWith("data:image/") && value.length <= MAX_DATA_URL_CHARS) {
      const parsed = parseDataUrl(value);
      if (!parsed) continue;
      const url = await uploadImageBytes(parsed.bytes, `review-${Date.now()}.${parsed.ext}`, parsed.contentType);
      out.push(url);
    }
  }
  return out;
}

async function insertReview(row: {
  slug: string;
  author_name: string;
  rating: number;
  title: string;
  body: string;
  images: string[];
  status: string;
}) {
  const sb = getSupabase();
  const withColumn = {
    slug: row.slug,
    author_name: row.author_name,
    rating: row.rating,
    title: row.title,
    body: row.body,
    images: row.images,
    status: row.status,
  };
  let { data, error } = await sb.from("reviews").insert(withColumn).select("*").single();
  if (error && /images|column|schema/i.test(error.message || "")) {
    const packed = {
      slug: row.slug,
      author_name: row.author_name,
      rating: row.rating,
      title: row.title,
      body: packReviewBody(row.body, row.images),
      status: row.status,
    };
    ({ data, error } = await sb.from("reviews").insert(packed).select("*").single());
  }
  throwIf(error);
  return data;
}

export default withApi(async (req: VercelRequest, res: VercelResponse) => {
  const sb = getSupabase();
  const slug = ((req.query.slug as string) || "").trim().toLowerCase();
  const recent = String(req.query.recent || "") === "1" || String(req.query.recent || "") === "true";

  if (req.method === "GET") {
    if (recent || !slug) {
      const { data, error } = await sb
        .from("reviews")
        .select("*")
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(24);
      throwIf(error);
      res.status(200).json({ items: (data || []).map(mapReview) });
      return;
    }
    const { data, error } = await sb
      .from("reviews")
      .select("*")
      .eq("slug", slug)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(30);
    throwIf(error);
    res.status(200).json({ items: (data || []).map(mapReview), summary: await reviewSummary(slug) });
    return;
  }

  if (req.method === "POST") {
    const body = readBody<{
      slug?: string;
      authorName?: string;
      rating?: number;
      title?: string;
      body?: string;
      images?: string[];
    }>(req);
    const productSlug = requireString(body.slug || slug || "site", "Product").toLowerCase();
    const authorName = requireString(body.authorName, "Your name");
    const reviewBody = requireString(body.body, "Review text");
    const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 0)));
    if (!rating) throw new Error("Rating must be between 1 and 5");
    const images = await resolveReviewImages(body.images);
    const data = await insertReview({
      slug: productSlug,
      author_name: authorName,
      rating,
      title: body.title?.trim().slice(0, 120) || "",
      body: reviewBody,
      images,
      status: "approved",
    });
    res.status(201).json({
      review: mapReview(data),
      summary: productSlug === "site" ? { average: rating, count: 1 } : await reviewSummary(productSlug),
    });
    return;
  }

  if (req.method === "PATCH") {
    verifyAdmin(req);
    const id = req.query.id as string;
    if (!id) throw new Error("Review id is required");
    const body = readBody<{ status?: string }>(req);
    if (!body.status || !["approved", "rejected", "pending"].includes(body.status)) {
      throw new Error("Invalid status");
    }
    const { data, error } = await sb.from("reviews").update({ status: body.status }).eq("id", id).select("*").maybeSingle();
    throwIf(error);
    if (!data) throw new Error("Review not found");
    res.status(200).json({ review: mapReview(data), summary: await reviewSummary(data.slug) });
    return;
  }

  return methodNotAllowed(res, ["GET", "POST", "PATCH"]);
});
