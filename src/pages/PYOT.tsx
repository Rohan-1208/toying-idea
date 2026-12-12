import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { Product } from "../lib/types";
import { api } from "../lib/api";
import { loadCatalog } from "../lib/catalog";
import { formatINR } from "../lib/format";
import { filesToReviewDataUrls } from "../lib/review-images";
import { SITE, mailtoHref, whatsappHref } from "../lib/site";
import { ProductImage } from "../components/ProductImage";

type Kind = "remix" | "gift" | "file" | "bulk";

const KINDS: { id: Kind; title: string; body: string }[] = [
  { id: "remix", title: "Change a shop piece", body: "New colour, bigger size, or a name added." },
  { id: "gift", title: "A gift for someone", body: "A figure, keyring or desk piece made around one person." },
  { id: "file", title: "Print my own design", body: "You have an STL, OBJ, STEP or 3MF file." },
  { id: "bulk", title: "Lots of pieces", body: "Return gifts, events, teams or a small shop run." },
];

const PROMPT: Record<Kind, { q: string; placeholder: string }> = {
  remix: { q: "What should change?", placeholder: "e.g. Same figure in blue, about 15 cm tall, with “Aria” on the base." },
  gift: { q: "Who is it for, and what should it look like?", placeholder: "e.g. My brother loves F1 and his cat Momo. Something for his desk." },
  file: { q: "Anything we should know about the print?", placeholder: "e.g. About 10 cm tall, the joints should move." },
  bulk: { q: "What do you need, and for what?", placeholder: "e.g. 40 keyrings with our café logo for an opening on the 20th." },
};

const DEADLINES = ["No rush", "Within 2 weeks", "Within a week", "On a date"];
const FINISHES = ["Not sure", "Matte", "Silk", "Glossy", "Hand-painted"];
const BUDGETS = ["Not sure", "Under ₹500", "₹500–1,500", "₹1,500–5,000", "₹5,000+"];
const STEPS = ["Idea", "Details", "Amount", "Look", "Contact", "Send"];

const DRAFT_KEY = "ti_custom_draft_v1";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WA = whatsappHref("Hi Toying Idea, I want to start a custom order.");

type Draft = {
  kind: Kind | "";
  productSlug: string;
  message: string;
  fileLink: string;
  quantity: number;
  deadline: string;
  date: string;
  color: string;
  finish: string;
  budget: string;
  name: string;
  phone: string;
  email: string;
};

const EMPTY: Draft = {
  kind: "",
  productSlug: "",
  message: "",
  fileLink: "",
  quantity: 1,
  deadline: "No rush",
  date: "",
  color: "",
  finish: "Not sure",
  budget: "Not sure",
  name: "",
  phone: "",
  email: "",
};

function readDraft(): Draft {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

/** One step's problem, in words a customer can act on; empty when the step is complete. */
function stepError(step: number, d: Draft): string {
  if (step === 0 && !d.kind) return "Pick the option closest to your idea.";
  if (step === 1) {
    if (d.kind === "remix" && !d.productSlug) return "Choose the shop piece you want changed.";
    if (d.kind === "file" && !d.fileLink.trim() && !d.message.trim()) return "Paste a link to your file, or describe what to print.";
    if (d.kind !== "file" && d.message.trim().length < 8) return "Tell us a little more, a sentence or two is enough.";
    if (d.fileLink.trim() && !/^https?:\/\//i.test(d.fileLink.trim())) return "File links should start with https://";
  }
  if (step === 2 && d.deadline === "On a date" && !d.date) return "Pick the date you need it by.";
  if (step === 4) {
    if (!d.name.trim()) return "Add your name.";
    if (!EMAIL_RE.test(d.email.trim())) return "Add an email we can send the quote to.";
    if (d.phone.trim() && !/^[6-9]\d{9}$/.test(d.phone.replace(/\D/g, "").slice(-10))) return "Phone should be a 10-digit Indian mobile number.";
  }
  return "";
}

function Chip({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-full px-4 py-2.5 text-sm font-semibold transition-colors ${on ? "bg-ink text-cream" : "bg-cream-200 text-ink hover:bg-tint-gold"}`}
    >
      {children}
    </button>
  );
}

const field =
  "w-full rounded-[14px] border-0 bg-cream-200 px-4 py-3.5 text-base text-ink outline-none placeholder:text-muted focus:bg-elevated focus:ring-2 focus:ring-clay";

export default function PYOT() {
  const [params] = useSearchParams();
  const [d, setD] = useState<Draft>(readDraft);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [reading, setReading] = useState(false);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  // "Customise this piece" from a product page lands here with the piece chosen.
  useEffect(() => {
    const slug = params.get("product");
    if (slug) {
      setD((x) => ({ ...x, kind: "remix", productSlug: slug, message: x.productSlug === slug ? x.message : "" }));
      setStep(1);
    }
  }, [params]);

  useEffect(() => {
    loadCatalog()
      .then((res) => setCatalog(res.items || []))
      .catch(() => setCatalog([]));
  }, []);

  // Keep a draft so a half-finished request survives a closed tab.
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    } catch {
      /* storage full or blocked */
    }
  }, [d]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    heading.current?.focus();
  }, [step, done]);

  const product = catalog.find((p) => p.slug === d.productSlug);
  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q ? catalog.filter((p) => p.name.toLowerCase().includes(q)) : catalog;
    return list.slice(0, 12);
  }, [catalog, search]);

  const go = (to: number) => {
    if (to > step) {
      const problem = stepError(step, d);
      if (problem) {
        setError(problem);
        return;
      }
    }
    setError("");
    setStep(to);
  };

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    setReading(true);
    try {
      const next = await filesToReviewDataUrls(files, 3 - images.length, 600_000);
      setImages((x) => [...x, ...next].slice(0, 3));
    } catch {
      setError("That photo could not be read. Try a JPG or PNG.");
    } finally {
      setReading(false);
    }
  };

  const send = async () => {
    setSending(true);
    setError("");
    try {
      const kind = KINDS.find((k) => k.id === d.kind)?.title || "";
      const deadline = d.deadline === "On a date" ? `By ${d.date}` : d.deadline;
      await api.inquiries.create({
        type: "pyot",
        name: d.name.trim(),
        email: d.email.trim(),
        phone: d.phone.replace(/\D/g, "").slice(-10),
        message: d.message.trim(),
        details: {
          kind,
          product: product ? `${product.name} (/product/${product.slug})` : "",
          fileLinks: d.fileLink.trim(),
          quantity: String(d.quantity),
          deadline,
          color: d.color.trim(),
          finish: d.finish,
          budget: d.budget,
          material: "Not sure",
          images,
        },
      });
      localStorage.removeItem(DRAFT_KEY);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  };

  const restart = () => {
    setD(EMPTY);
    setImages([]);
    setDone(false);
    setStep(0);
  };

  const kindPrompt = d.kind ? PROMPT[d.kind] : PROMPT.gift;
  const summary: [string, string, number][] = [
    ["Idea", KINDS.find((k) => k.id === d.kind)?.title || "—", 0],
    ...(product ? ([["Piece", product.name, 1]] as [string, string, number][]) : []),
    ["Details", d.message.trim() || (d.fileLink ? "See file link" : "—"), 1],
    ...(d.fileLink ? ([["File", d.fileLink, 1]] as [string, string, number][]) : []),
    ["Photos", images.length ? `${images.length} attached` : "None", 1],
    ["Amount", `${d.quantity} · ${d.deadline === "On a date" ? `by ${d.date}` : d.deadline.toLowerCase()}`, 2],
    ["Look", [d.color.trim(), d.finish !== "Not sure" ? d.finish : ""].filter(Boolean).join(", ") || "Your call", 3],
    ["Budget", d.budget, 3],
    ["Contact", [d.name, d.email, d.phone].filter(Boolean).join(" · "), 4],
  ];

  return (
    <div className="pb-8">
      <section className="wave-b bg-tint-gold">
        <div className="mx-auto max-w-7xl px-4 pb-6 pt-6 sm:px-5 md:px-8 md:pb-14 md:pt-12">
          <h1 className="max-w-3xl text-balance font-display text-[2.1rem] font-semibold leading-[1] tracking-[-0.02em] text-ink sm:text-5xl md:text-6xl">
            Tell us your idea. We’ll quote it.
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted md:mt-4 md:text-lg">
            A few quick questions, about two minutes. You get a price within 1–2 business days, and nothing prints until you say yes.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 pt-2 sm:px-5 md:px-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12">
        <section aria-label="Custom order request" className="min-w-0 rounded-[28px] bg-elevated p-5 shadow-[0_18px_50px_-24px_rgba(31,26,23,0.35)] sm:p-8">
          {done ? (
            <div className="py-6 text-center sm:py-10">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-teal text-[#1f1a17]">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </span>
              <h2 ref={heading} tabIndex={-1} className="mt-5 font-display text-3xl font-semibold text-ink outline-none">
                Request sent, {d.name.split(" ")[0] || "thanks"}
              </h2>
              <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
                We’ll email {d.email || "you"} a price and timeline within 1–2 business days. Nothing prints until you approve it.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                {WA ? (
                  <a href={WA} target="_blank" rel="noreferrer" className="rounded-full bg-ink px-6 py-3.5 text-sm font-semibold text-cream">
                    Add more on WhatsApp
                  </a>
                ) : null}
                <Link to="/shop" className="rounded-full bg-cream-200 px-6 py-3.5 text-sm font-semibold text-ink hover:bg-tint-gold">
                  Browse the shop
                </Link>
                <button type="button" onClick={restart} className="rounded-full px-6 py-3.5 text-sm font-semibold text-muted hover:text-ink">
                  Start another request
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (step === STEPS.length - 1) void send();
                else go(step + 1);
              }}
              noValidate
            >
              {/* Progress */}
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-semibold tabular-nums text-muted">
                  Step {step + 1} of {STEPS.length} · {STEPS[step]}
                </p>
                {step > 0 ? (
                  <button type="button" onClick={() => go(step - 1)} className="text-sm font-semibold text-ink underline decoration-clay decoration-2 underline-offset-4">
                    Back
                  </button>
                ) : null}
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-cream-200" aria-hidden>
                <div className="h-full rounded-full bg-clay transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
              </div>

              <div key={step} className="animate-fade-in pt-7">
                {step === 0 ? (
                  <>
                    <h2 ref={heading} tabIndex={-1} className="font-display text-2xl font-semibold text-ink outline-none sm:text-3xl">
                      What are we making?
                    </h2>
                    <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                      {KINDS.map((k) => (
                        <button
                          key={k.id}
                          type="button"
                          aria-pressed={d.kind === k.id}
                          onClick={() => {
                            set("kind", k.id);
                            setError("");
                            setStep(1);
                          }}
                          className={`rounded-[20px] p-4 text-left transition-colors sm:p-5 ${
                            d.kind === k.id ? "bg-ink text-cream" : "bg-cream-200 text-ink hover:bg-tint-gold"
                          }`}
                        >
                          <span className="block font-display text-lg font-semibold">{k.title}</span>
                          <span className={`mt-1 block text-sm leading-relaxed ${d.kind === k.id ? "text-cream/80" : "text-muted"}`}>{k.body}</span>
                        </button>
                      ))}
                    </div>
                  </>
                ) : null}

                {step === 1 ? (
                  <>
                    {d.kind === "remix" ? (
                      <>
                        <h2 ref={heading} tabIndex={-1} className="font-display text-2xl font-semibold text-ink outline-none sm:text-3xl">
                          Which piece?
                        </h2>
                        {product ? (
                          <div className="mt-4 flex items-center gap-3 rounded-[20px] bg-tint-gold p-2.5 pr-4">
                            <span className="h-16 w-16 shrink-0 overflow-hidden rounded-[12px] bg-elevated">
                              <ProductImage product={product} width={160} rounded="rounded-none" className="h-full w-full object-cover" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="line-clamp-2 block font-display font-semibold leading-snug text-ink">{product.name}</span>
                              <span className="text-sm tabular-nums text-muted">{formatINR(product.price)} in the shop</span>
                            </span>
                            <button type="button" onClick={() => set("productSlug", "")} className="text-sm font-semibold text-ink underline underline-offset-4">
                              Change
                            </button>
                          </div>
                        ) : (
                          <div className="mt-4">
                            <input
                              className={field}
                              placeholder="Search the shop, e.g. Groot, Porsche, keychain"
                              value={search}
                              onChange={(e) => setSearch(e.target.value)}
                              aria-label="Search shop pieces"
                            />
                            <div className="mt-3 grid max-h-72 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
                              {catalog.length === 0
                                ? Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-square animate-pulse rounded-[14px] bg-cream-200" />)
                                : matches.map((p) => (
                                    <button
                                      key={p.slug}
                                      type="button"
                                      onClick={() => {
                                        set("productSlug", p.slug);
                                        setError("");
                                      }}
                                      className="group overflow-hidden rounded-[14px] bg-cream-200 text-left"
                                    >
                                      <span className="block aspect-square overflow-hidden">
                                        <ProductImage product={p} width={200} rounded="rounded-none" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                                      </span>
                                      <span className="block truncate px-2 py-1.5 text-xs font-semibold text-ink">{p.name}</span>
                                    </button>
                                  ))}
                              {catalog.length > 0 && matches.length === 0 ? (
                                <p className="col-span-full py-4 text-sm text-muted">No piece by that name. Pick “A gift for someone” instead and describe it.</p>
                              ) : null}
                            </div>
                          </div>
                        )}
                        <label className="mt-6 block">
                          <span className="mb-2 block font-display text-lg font-semibold text-ink">{kindPrompt.q}</span>
                          <textarea className={field} rows={3} placeholder={kindPrompt.placeholder} value={d.message} onChange={(e) => set("message", e.target.value)} />
                        </label>
                      </>
                    ) : (
                      <>
                        {d.kind === "file" ? (
                          <>
                            <h2 ref={heading} tabIndex={-1} className="font-display text-2xl font-semibold text-ink outline-none sm:text-3xl">
                              Share your file
                            </h2>
                            <input
                              className={`${field} mt-4`}
                              type="url"
                              inputMode="url"
                              placeholder="Google Drive, WeTransfer or Dropbox link"
                              value={d.fileLink}
                              onChange={(e) => set("fileLink", e.target.value)}
                              aria-label="File link"
                            />
                            <p className="mt-2 text-sm text-muted">Set the link to “anyone with the link can view”.</p>
                            <label className="mt-6 block">
                              <span className="mb-2 block font-display text-lg font-semibold text-ink">{kindPrompt.q}</span>
                              <textarea className={field} rows={3} placeholder={kindPrompt.placeholder} value={d.message} onChange={(e) => set("message", e.target.value)} />
                            </label>
                          </>
                        ) : (
                          <label className="block">
                            <h2 ref={heading} tabIndex={-1} className="font-display text-2xl font-semibold text-ink outline-none sm:text-3xl">
                              {kindPrompt.q}
                            </h2>
                            <textarea className={`${field} mt-4`} rows={4} placeholder={kindPrompt.placeholder} value={d.message} onChange={(e) => set("message", e.target.value)} />
                          </label>
                        )}
                      </>
                    )}

                    {/* Reference photos, uploaded for real. */}
                    <div className="mt-6">
                      <p className="font-display text-lg font-semibold text-ink">
                        Photos or sketches <span className="font-sans text-sm font-normal text-muted">(optional, up to 3)</span>
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {images.map((src, i) => (
                          <span key={i} className="relative h-20 w-20 overflow-hidden rounded-[14px] bg-cream-200">
                            <img src={src} alt={`Reference ${i + 1}`} className="h-full w-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setImages((x) => x.filter((_, j) => j !== i))}
                              className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-ink text-cream"
                              aria-label={`Remove photo ${i + 1}`}
                            >
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
                                <path d="M6 6l12 12M18 6 6 18" />
                              </svg>
                            </button>
                          </span>
                        ))}
                        {images.length < 3 ? (
                          <label className="grid h-20 w-20 cursor-pointer place-items-center rounded-[14px] border-2 border-dashed border-line text-muted hover:border-clay hover:text-clay">
                            {reading ? (
                              <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-label="Adding photo" />
                            ) : (
                              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                                <path d="M12 5v14M5 12h14" />
                              </svg>
                            )}
                            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => {
                                void addPhotos(e.target.files);
                                e.target.value = "";
                              }}
                              aria-label="Add photos"
                            />
                          </label>
                        ) : null}
                      </div>
                    </div>
                  </>
                ) : null}

                {step === 2 ? (
                  <>
                    <h2 ref={heading} tabIndex={-1} className="font-display text-2xl font-semibold text-ink outline-none sm:text-3xl">
                      How many, and by when?
                    </h2>
                    <div className="mt-5 flex items-center gap-3">
                      <button type="button" onClick={() => setD((x) => ({ ...x, quantity: Math.max(1, x.quantity - 1) }))} className="grid h-12 w-12 place-items-center rounded-full bg-cream-200 text-ink hover:bg-tint-gold" aria-label="Fewer">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                          <path d="M5 12h14" />
                        </svg>
                      </button>
                      <input
                        type="number"
                        min={1}
                        inputMode="numeric"
                        value={d.quantity}
                        onChange={(e) => set("quantity", Math.max(1, Math.min(5000, parseInt(e.target.value, 10) || 1)))}
                        className="w-24 rounded-[14px] border-0 bg-cream-200 py-3 text-center font-display text-2xl font-semibold tabular-nums text-ink outline-none focus:ring-2 focus:ring-clay"
                        aria-label="Quantity"
                      />
                      <button type="button" onClick={() => setD((x) => ({ ...x, quantity: Math.min(5000, x.quantity + 1) }))} className="grid h-12 w-12 place-items-center rounded-full bg-cream-200 text-ink hover:bg-tint-gold" aria-label="More">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                      </button>
                      <span className="text-sm text-muted">{d.quantity >= 10 ? "Bigger runs cost less per piece." : "pieces"}</span>
                    </div>
                    <p className="mt-7 font-display text-lg font-semibold text-ink">When do you need it?</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {DEADLINES.map((x) => (
                        <Chip key={x} on={d.deadline === x} onClick={() => set("deadline", x)}>
                          {x}
                        </Chip>
                      ))}
                    </div>
                    {d.deadline === "On a date" ? (
                      <input
                        type="date"
                        min={new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10)}
                        value={d.date}
                        onChange={(e) => set("date", e.target.value)}
                        className={`${field} mt-3 max-w-xs`}
                        aria-label="Needed by"
                      />
                    ) : null}
                  </>
                ) : null}

                {step === 3 ? (
                  <>
                    <h2 ref={heading} tabIndex={-1} className="font-display text-2xl font-semibold text-ink outline-none sm:text-3xl">
                      Any colours or finish in mind?
                    </h2>
                    <input className={`${field} mt-4`} placeholder="e.g. coral orange and soft teal, or “surprise me”" value={d.color} onChange={(e) => set("color", e.target.value)} aria-label="Colours" />
                    <div className="mt-3 flex flex-wrap gap-2">
                      {FINISHES.map((x) => (
                        <Chip key={x} on={d.finish === x} onClick={() => set("finish", x)}>
                          {x}
                        </Chip>
                      ))}
                    </div>
                    <p className="mt-7 font-display text-lg font-semibold text-ink">Rough budget?</p>
                    <p className="text-sm text-muted">Helps us suggest the right size and material.</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {BUDGETS.map((x) => (
                        <Chip key={x} on={d.budget === x} onClick={() => set("budget", x)}>
                          {x}
                        </Chip>
                      ))}
                    </div>
                  </>
                ) : null}

                {step === 4 ? (
                  <>
                    <h2 ref={heading} tabIndex={-1} className="font-display text-2xl font-semibold text-ink outline-none sm:text-3xl">
                      Where should we send the quote?
                    </h2>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <input className={field} autoComplete="name" placeholder="Your name" value={d.name} onChange={(e) => set("name", e.target.value)} aria-label="Your name" />
                      <input className={field} type="email" autoComplete="email" inputMode="email" placeholder="Email" value={d.email} onChange={(e) => set("email", e.target.value)} aria-label="Email" />
                      <input
                        className={`${field} sm:col-span-2`}
                        type="tel"
                        autoComplete="tel-national"
                        inputMode="numeric"
                        placeholder="WhatsApp number (optional, faster replies)"
                        value={d.phone}
                        onChange={(e) => set("phone", e.target.value)}
                        aria-label="WhatsApp number"
                      />
                    </div>
                  </>
                ) : null}

                {step === 5 ? (
                  <>
                    <h2 ref={heading} tabIndex={-1} className="font-display text-2xl font-semibold text-ink outline-none sm:text-3xl">
                      Check and send
                    </h2>
                    <dl className="mt-5 divide-y divide-line rounded-[20px] bg-cream-200 px-4">
                      {summary.map(([label, value, at]) => (
                        <div key={label} className="flex items-start gap-3 py-3 text-sm">
                          <dt className="w-20 shrink-0 font-semibold text-ink">{label}</dt>
                          <dd className="min-w-0 flex-1 break-words text-muted">{value}</dd>
                          <button type="button" onClick={() => go(at)} className="shrink-0 font-semibold text-ink underline underline-offset-4 hover:text-clay">
                            Edit
                          </button>
                        </div>
                      ))}
                    </dl>
                    {images.length ? (
                      <div className="mt-3 flex gap-2">
                        {images.map((src, i) => (
                          <img key={i} src={src} alt={`Reference ${i + 1}`} className="h-14 w-14 rounded-[12px] object-cover" />
                        ))}
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>

              {error ? (
                <p className="mt-5 rounded-[14px] bg-tint-clay px-4 py-3 text-sm font-medium text-ink" role="alert">
                  {error}
                </p>
              ) : null}

              {step > 0 ? (
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={sending || reading}
                    className="group inline-flex items-center gap-2 rounded-full bg-clay px-7 py-4 text-base font-semibold text-[#1f1a17] transition-transform hover:-translate-y-0.5 disabled:opacity-60"
                  >
                    {step === STEPS.length - 1 ? (sending ? "Sending…" : "Send request") : step === 3 ? "Continue" : "Next"}
                    {!sending ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden className="transition-transform group-hover:translate-x-1">
                        <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : null}
                  </button>
                  {step === 3 ? (
                    <button type="button" onClick={() => go(4)} className="text-sm font-semibold text-muted hover:text-ink">
                      Skip, I’m not sure yet
                    </button>
                  ) : null}
                </div>
              ) : null}
            </form>
          )}
        </section>

        <aside className="space-y-6 lg:pt-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">What happens next</h2>
            <ol className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
              <li>
                <span className="font-semibold text-ink">You get a quote</span> with the price and timeline, usually within 1–2 business days.
              </li>
              <li>
                <span className="font-semibold text-ink">You approve.</span> Nothing prints before that.
              </li>
              <li>
                <span className="font-semibold text-ink">We print and ship</span> across India. Pay cash on delivery.
              </li>
            </ol>
          </div>
          <div className="rounded-[22px] bg-tint-teal p-5">
            <p className="font-display text-lg font-semibold text-ink">Rather just talk?</p>
            <p className="mt-1 text-sm text-muted">Send a photo and a line, we’ll take it from there.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {WA ? (
                <a href={WA} target="_blank" rel="noreferrer" className="rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-cream">
                  WhatsApp us
                </a>
              ) : null}
              <a href={mailtoHref("Custom order")} className="rounded-full bg-elevated px-4 py-2.5 text-sm font-semibold text-ink">
                Email {SITE.email}
              </a>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
