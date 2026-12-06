import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import type { Product, Review } from "../lib/types";
import { MOCK_REVIEWS } from "../lib/mock-reviews";
import { filesToReviewDataUrls } from "../lib/review-images";
import { StarRating, StarRatingInput } from "./StarRating";
import { Button, Input, Textarea } from "./ui";

export function HomeReviews({ products }: { products: Product[] }) {
  const [items, setItems] = useState<Review[]>(MOCK_REVIEWS);
  const [loading, setLoading] = useState(true);
  const [openForm, setOpenForm] = useState(false);
  const [authorName, setAuthorName] = useState("");
  const [body, setBody] = useState("");
  const [title, setTitle] = useState("");
  const [stars, setStars] = useState(5);
  const [slug, setSlug] = useState("site");
  const [previews, setPreviews] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;
    api.reviews
      .recent()
      .then((res) => {
        if (!active) return;
        const live = res.items || [];
        setItems(live.length ? live : MOCK_REVIEWS);
      })
      .catch(() => {
        if (active) setItems(MOCK_REVIEWS);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const productOptions = products
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, 80);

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
    setError("");
    setSaving(true);
    setDone(false);
    try {
      const res = await api.reviews.create({
        slug: slug || "site",
        authorName,
        rating: stars,
        title: title || undefined,
        body,
        images: previews,
      });
      setItems((prev) => [res.review, ...prev].slice(0, 24));
      setAuthorName("");
      setBody("");
      setTitle("");
      setStars(5);
      setPreviews([]);
      setSlug("site");
      setDone(true);
      setOpenForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save review");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="border-y border-line bg-wash-mix py-10 md:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-5 md:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-deep">Reviews</p>
            <h2 className="mt-3 font-card text-[2rem] font-semibold tracking-[-0.05em] text-ink sm:text-4xl">
              From people who ordered.
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
              Real notes and photos. Share yours if a piece already sits on your shelf.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setOpenForm((v) => !v);
              setDone(false);
            }}
            className="shrink-0 rounded-full border border-line bg-ink/5 px-5 py-2.5 text-sm font-semibold text-ink hover:border-clay/50 hover:bg-ink/10"
          >
            {openForm ? "Close" : "Write a review"}
          </button>
        </div>

        {done ? (
          <p className="mb-6 rounded-2xl border border-teal/40 bg-teal/10 px-4 py-3 text-sm text-teal" role="status">
            Thanks — your review is live.
          </p>
        ) : null}

        {openForm ? (
          <form
            onSubmit={onSubmit}
            className="mb-10 overflow-hidden rounded-3xl border border-clay/30 bg-elevated shadow-[0_12px_40px_rgba(255,107,33,0.08)]"
          >
            <div className="border-b border-line bg-ink/5 px-5 py-4 sm:px-6">
              <p className="font-display text-lg font-semibold text-ink">Share your experience</p>
              <p className="mt-1 text-sm text-muted">About a minute. Photos optional — up to three.</p>
            </div>

            <div className="grid gap-0 md:grid-cols-2">
              <div className="space-y-4 border-b border-line p-5 sm:p-6 md:border-b-0 md:border-r md:border-line">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-clay-deep">About you</p>
                <Input label="Your name" value={authorName} onChange={(e) => setAuthorName(e.target.value)} required />
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-muted">Which piece?</span>
                  <select
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="w-full rounded-xl border border-line bg-ink/5 px-4 py-2.5 text-sm text-ink outline-none focus:border-clay"
                  >
                    <option value="site">Toying Idea overall</option>
                    {productOptions.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div>
                  <span className="mb-1.5 block text-sm font-medium text-muted">Your rating</span>
                  <StarRatingInput value={stars} onChange={setStars} />
                </div>
              </div>

              <div className="space-y-4 p-5 sm:p-6">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-clay-deep">Your words</p>
                <Input
                  label="Short title (optional)"
                  placeholder="e.g. Looks great on my desk"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                <Textarea
                  label="Review"
                  rows={4}
                  placeholder="How does it look at home? Would you order again?"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  required
                />
                <div>
                  <span className="mb-1.5 block text-sm font-medium text-muted">Photos (optional)</span>
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-ink/5 px-4 py-6 text-center hover:border-clay/50">
                    <span className="text-sm font-semibold text-ink">Add up to 3 photos</span>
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
                        <div key={i} className="relative h-20 w-20 overflow-hidden rounded-xl bg-ink/5">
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
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-ink/5 px-5 py-4 sm:px-6">
              {error ? <p className="text-sm text-clay-deep">{error}</p> : <span className="text-xs text-muted">Published on the site after you submit.</span>}
              <Button type="submit" disabled={saving} className="ml-auto">
                {saving ? "Publishing…" : "Publish review"}
              </Button>
            </div>
          </form>
        ) : null}

        {loading ? (
          <p className="text-sm text-muted" role="status">
            Loading reviews…
          </p>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line bg-ink/5 px-6 py-12 text-center">
            <p className="font-display text-xl font-medium text-ink">Be the first to leave a note.</p>
            <p className="mt-2 text-sm text-muted">Share how the piece looks at home — photos welcome.</p>
            {!openForm ? (
              <button
                type="button"
                onClick={() => setOpenForm(true)}
                className="mt-5 rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-white hover:bg-clay-deep"
              >
                Write a review
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.slice(0, 9).map((r) => (
              <article
                key={r._id || `${r.slug}-${r.authorName}-${r.createdAt}`}
                className="flex flex-col rounded-3xl border border-line bg-elevated p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">{r.authorName}</p>
                    {r.slug && r.slug !== "site" ? (
                      <Link to={`/product/${r.slug}`} className="mt-0.5 block truncate text-xs text-muted hover:text-clay">
                        {productOptions.find((p) => p.slug === r.slug)?.name || r.slug}
                      </Link>
                    ) : (
                      <p className="mt-0.5 text-xs text-muted">Store review</p>
                    )}
                  </div>
                  <StarRating value={r.rating} size="sm" />
                </div>
                {r.title ? <p className="mt-3 text-sm font-semibold text-ink">{r.title}</p> : null}
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{r.body}</p>
                {r.images && r.images.length > 0 ? (
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {r.images.slice(0, 3).map((src) => (
                      <a
                        key={src}
                        href={src}
                        target="_blank"
                        rel="noreferrer"
                        className="aspect-square overflow-hidden rounded-xl bg-ink/5"
                      >
                        <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
                      </a>
                    ))}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
