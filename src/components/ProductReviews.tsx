import { useEffect, useState, type FormEvent } from "react";
import { StarRating, StarRatingInput } from "./StarRating";
import { api } from "../lib/api";
import type { Review } from "../lib/types";
import { filesToReviewDataUrls } from "../lib/review-images";
import { Button, Input, Textarea } from "./ui";

export function ProductReviews({
  slug,
  productName,
  rating,
  reviewCount,
}: {
  slug?: string;
  productName: string;
  rating?: number;
  reviewCount?: number;
}) {
  const [items, setItems] = useState<Review[]>([]);
  const [average, setAverage] = useState(rating ?? 0);
  const [count, setCount] = useState(reviewCount ?? 0);
  const [authorName, setAuthorName] = useState("");
  const [body, setBody] = useState("");
  const [stars, setStars] = useState(5);
  const [previews, setPreviews] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!slug) return;
    api.reviews
      .list(slug)
      .then((res) => {
        setItems(res.items);
        setAverage(res.summary.average);
        setCount(res.summary.count);
      })
      .catch(() => {
        setItems([]);
      });
  }, [slug]);

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setError("");
    try {
      const urls = await filesToReviewDataUrls(files);
      setPreviews((prev) => [...prev, ...urls].slice(0, 3));
    } catch {
      setError("Could not read one of the photos. Try a smaller JPG or PNG.");
    }
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    setError("");
    setSaving(true);
    try {
      const res = await api.reviews.create({
        slug,
        authorName,
        rating: stars,
        body,
        images: previews,
      });
      setItems((prev) => [res.review, ...prev]);
      setAverage(res.summary.average);
      setCount(res.summary.count);
      setAuthorName("");
      setBody("");
      setStars(5);
      setPreviews([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save review");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mx-auto mt-16 max-w-7xl border-t border-line px-4 pt-12 sm:px-5 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">Customer reviews</h2>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {count > 0 ? (
              <>
                <StarRating value={average} />
                <span className="text-sm text-muted">
                  {average.toFixed(1)} · {count} review{count === 1 ? "" : "s"}
                </span>
              </>
            ) : (
              <span className="text-sm text-muted">No published reviews yet for {productName}.</span>
            )}
          </div>
        </div>
      </div>

      <ul className="mt-6 space-y-3">
        {items.map((r) => (
          <li key={r._id} className="rounded-2xl border border-line bg-elevated p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-medium text-ink">{r.authorName}</p>
              <StarRating value={r.rating} />
            </div>
            {r.title ? <p className="mt-1 text-sm font-semibold text-ink">{r.title}</p> : null}
            <p className="mt-1 text-sm text-muted">{r.body}</p>
            {r.images && r.images.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {r.images.map((src) => (
                  <a
                    key={src}
                    href={src}
                    target="_blank"
                    rel="noreferrer"
                    className="h-20 w-20 overflow-hidden rounded-xl bg-cream"
                  >
                    <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
                  </a>
                ))}
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      {slug ? (
        <form onSubmit={onSubmit} className="mt-8 max-w-2xl overflow-hidden rounded-3xl border border-line bg-elevated">
          <div className="border-b border-line bg-ink/5 px-5 py-4">
            <p className="font-display text-lg font-bold text-ink">Leave a review</p>
            <p className="mt-1 text-sm text-muted">For {productName}. Photos optional.</p>
          </div>
          <div className="space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Your name" value={authorName} onChange={(e) => setAuthorName(e.target.value)} required />
              <div>
                <span className="mb-1.5 block text-sm font-medium text-muted">Rating</span>
                <StarRatingInput value={stars} onChange={setStars} />
              </div>
            </div>
            <Textarea label="Review" rows={4} value={body} onChange={(e) => setBody(e.target.value)} required />
            <div>
              <span className="mb-1.5 block text-sm font-medium text-muted">Photos (optional, up to 3)</span>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-ink/5 px-4 py-5 text-center hover:border-clay/40">
                <span className="text-sm font-semibold text-ink">Add photos</span>
                <span className="mt-1 text-xs text-muted">JPG, PNG, or WebP</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  multiple
                  className="sr-only"
                  onChange={(e) => onFiles(e.target.files)}
                />
              </label>
              {previews.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {previews.map((src, i) => (
                    <div key={i} className="relative h-20 w-20 overflow-hidden rounded-xl bg-cream">
                      <img src={src} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        aria-label="Remove photo"
                        onClick={() => setPreviews((prev) => prev.filter((_, j) => j !== i))}
                        className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-ink/80 text-xs text-white"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
            {error && <p className="text-sm text-clay-deep">{error}</p>}
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Publish review"}
            </Button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
