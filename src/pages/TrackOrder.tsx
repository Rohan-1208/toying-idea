import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import type { TrackedOrder, TrackStep } from "../lib/types";
import { Button, Input, Spinner } from "../components/ui";
import { readLastOrder } from "../lib/last-order";
import { whatsappHref } from "../lib/site";

const STEPS: { id: TrackStep; label: string; short: string; text: string }[] = [
  { id: "placed", label: "Order placed", short: "Placed", text: "We have your order." },
  { id: "confirmed", label: "Confirmed", short: "Confirmed", text: "Checked and queued for making." },
  { id: "printing", label: "Being made", short: "Making", text: "Printed, cleaned up and packed by hand." },
  { id: "shipped", label: "Shipped", short: "Shipped", text: "Handed to the courier." },
  { id: "delivered", label: "Delivered", short: "Delivered", text: "At your door." },
];

const HEADLINE: Record<TrackStep, string> = {
  placed: "Order received",
  confirmed: "Confirmed and in the queue",
  printing: "Being made",
  shipped: "On its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

function withTiPrefix(raw: string): string {
  const upper = raw.toUpperCase().replace(/\s+/g, "");
  if (!upper || upper === "#" || upper === "#T" || upper === "#TI") return "TI";
  const bare = upper.replace(/^#+/, "").replace(/^TI-/, "TI");
  if (bare.startsWith("TI")) return bare;
  if (/^\d+$/.test(bare)) return `TI${bare}`;
  return bare;
}

const when = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
    : "";

const day = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  return isNaN(+d) ? iso : d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
};

/** Latest time each step was reached; "placed" falls back to the order date. */
function stepTimes(order: TrackedOrder): Partial<Record<TrackStep, string>> {
  const out: Partial<Record<TrackStep, string>> = { placed: order.processedAt };
  for (const h of order.history || []) if (h.step !== "placed") out[h.step] = h.at;
  return out;
}

function Check() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function Result({ order, onReset }: { order: TrackedOrder; onReset: () => void }) {
  const [copied, setCopied] = useState(false);
  const cancelled = order.step === "cancelled";
  const active = STEPS.findIndex((s) => s.id === order.step);
  const times = stepTimes(order);
  const ship = order.fulfillments[0];
  const wa = whatsappHref(`Hi Toying Idea, I have a question about order ${order.orderNumber}.`);

  const sub = cancelled
    ? "This order was cancelled. Message us if that is a surprise."
    : order.step === "delivered"
      ? `Delivered ${when(times.delivered)}.`
      : order.estimatedDelivery
        ? `Expected by ${day(order.estimatedDelivery)}`
        : order.step === "shipped"
          ? "Usually 3–6 days from dispatch."
          : "Made to order, then shipped. Usually 7–10 days in all.";

  const copy = async () => {
    if (!ship?.number) return;
    try {
      await navigator.clipboard.writeText(ship.number);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked; the number is visible to copy by hand */
    }
  };

  return (
    <div className="space-y-4" aria-live="polite">
      <section className={`rounded-[28px] p-6 sm:p-8 ${cancelled ? "bg-cream-200" : order.step === "delivered" ? "bg-tint-teal" : "bg-tint-gold"}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <span className="font-semibold tabular-nums text-ink">{order.orderNumber}</span>
          {order.destination ? <span>To {order.destination}</span> : null}
        </div>
        <h2 className="mt-4 text-balance font-display text-4xl font-semibold leading-none text-ink sm:text-5xl">
          {HEADLINE[order.step]}
        </h2>
        <p className="mt-2 text-lg text-ink/75">{sub}</p>

        {!cancelled && (
          <div className="mt-7" aria-hidden>
            <div className="relative h-2 rounded-full bg-[#1f1a17]/10">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-clay transition-[width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{ width: `${(Math.max(active, 0) / (STEPS.length - 1)) * 100}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between gap-1 text-[11px] font-semibold text-muted sm:text-xs">
              {STEPS.map((s, i) => (
                <span key={s.id} className={i <= active ? "text-ink" : ""}>
                  {s.short}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {ship && (ship.number || ship.url) ? (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] bg-elevated p-5 ring-1 ring-line">
          <div>
            <p className="text-sm text-muted">{ship.carrier || "Courier"} tracking number</p>
            {ship.number ? (
              <button onClick={copy} className="mt-0.5 font-display text-xl font-semibold tabular-nums text-ink hover:text-clay" title="Copy">
                {ship.number} <span className="ml-1 text-sm font-medium text-muted">{copied ? "Copied" : "Copy"}</span>
              </button>
            ) : null}
          </div>
          {ship.url ? (
            <a
              href={ship.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center rounded-full bg-ink px-5 py-3 text-sm font-semibold text-cream hover:bg-ink/90"
            >
              Live courier updates
            </a>
          ) : null}
        </section>
      ) : null}

      {!cancelled && (
        <section className="rounded-[22px] bg-elevated p-5 ring-1 ring-line sm:p-6">
          <h3 className="font-display text-lg font-semibold text-ink">Journey</h3>
          <ol className="mt-4">
            {STEPS.map((s, i) => {
              const done = i <= active;
              const current = i === active;
              return (
                <li key={s.id} className="relative flex gap-4 pb-6 last:pb-0">
                  {i < STEPS.length - 1 ? (
                    <span className={`absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-0.5 ${i < active ? "bg-clay" : "bg-line"}`} aria-hidden />
                  ) : null}
                  <span
                    className={`relative grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                      done ? "bg-clay text-[#1f1a17]" : "bg-cream-200 text-muted"
                    } ${current ? "ring-4 ring-clay/25" : ""}`}
                  >
                    {done ? <Check /> : <span className="h-2 w-2 rounded-full bg-current" />}
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p className={`font-semibold ${done ? "text-ink" : "text-muted"}`}>
                      {s.label}
                      {done && times[s.id] ? (
                        <span className="ml-2 text-sm font-normal tabular-nums text-muted">{when(times[s.id])}</span>
                      ) : null}
                    </p>
                    <p className="text-sm text-muted">{s.text}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <section className="rounded-[22px] bg-elevated p-5 ring-1 ring-line sm:p-6">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-display text-lg font-semibold text-ink">In this order</h3>
          <span className="text-sm text-muted">{order.financialStatus === "paid" ? "Paid" : "Cash on delivery"}</span>
        </div>
        <ul className="mt-3 divide-y divide-line text-sm">
          {order.items.map((it, i) => (
            <li key={i} className="flex justify-between gap-3 py-2.5">
              <span className="text-ink">{it.title}</span>
              <span className="shrink-0 tabular-nums text-muted">×{it.quantity}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-3">
        {wa ? (
          <a
            href={wa}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center rounded-full bg-[#25D366] px-5 py-3 text-sm font-semibold text-[#08311a] hover:brightness-95"
          >
            Ask about this order
          </a>
        ) : (
          <Button to="/contact" variant="secondary">Ask about this order</Button>
        )}
        <button onClick={onReset} className="rounded-full bg-cream-200 px-5 py-3 text-sm font-semibold text-ink hover:bg-tint-gold">
          Track another order
        </button>
      </div>
    </div>
  );
}

export default function TrackOrder() {
  const [params] = useSearchParams();
  const last = readLastOrder();
  const [orderNumber, setOrderNumber] = useState(() => withTiPrefix(params.get("order") || last?.orderNumber || "TI"));
  const [contact, setContact] = useState(
    params.get("email") || params.get("phone") || params.get("contact") || last?.customer?.email || last?.customer?.phone || ""
  );
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const lookup = async (number: string, contactValue: string) => {
    setError("");
    setLoading(true);
    try {
      const { order: result } = await api.orders.trackPublic(withTiPrefix(number).trim(), contactValue.trim());
      setOrder(result);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : "Order not found.");
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const normalized = withTiPrefix(orderNumber);
    if (!normalized.replace(/^TI$/i, "").trim() || !contact.trim()) {
      setError("Enter your order number and the email or phone from checkout.");
      return;
    }
    setOrderNumber(normalized);
    lookup(normalized, contact);
  };

  // Open straight on the result when the link (or this tab's last order) already says which order.
  useEffect(() => {
    const o = params.get("order") || last?.orderNumber || "";
    const c = params.get("email") || params.get("phone") || params.get("contact") || last?.customer?.email || last?.customer?.phone || "";
    if (o && c) lookup(o, c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  return (
    <div className="mx-auto max-w-2xl px-4 pb-20 pt-8 sm:px-5 sm:pt-12">
      {order ? (
        <Result
          order={order}
          onReset={() => {
            setOrder(null);
            setOrderNumber("TI");
            setContact("");
          }}
        />
      ) : (
        <>
          <h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">Where's my order?</h1>
          <p className="mt-2 text-lg text-muted">Your order number is in the confirmation email, and starts with TI.</p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-[28px] bg-tint-gold p-5 sm:p-7">
            <Input
              label="Order number"
              placeholder="TI1005"
              value={orderNumber}
              onChange={(e) => setOrderNumber(withTiPrefix(e.target.value))}
              onFocus={(e) => {
                const el = e.currentTarget;
                if (el.value === "TI") requestAnimationFrame(() => el.setSelectionRange(2, 2));
              }}
              autoComplete="off"
              required
            />
            <Input
              label="Email or phone used at checkout"
              placeholder="you@email.com or 10-digit mobile"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              autoComplete="email"
              required
            />
            {error && <p className="rounded-xl bg-[#fff8ef] px-4 py-3 text-sm font-medium text-clay-deep" role="alert">{error}</p>}
            <Button className="w-full" size="lg" disabled={loading}>
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <Spinner className="h-4 w-4" /> Finding your order…
                </span>
              ) : (
                "Track order"
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Lost the number?{" "}
            <Link to="/contact" className="font-semibold text-clay hover:underline">
              Message us
            </Link>{" "}
            with your name and phone.
          </p>
        </>
      )}
    </div>
  );
}
