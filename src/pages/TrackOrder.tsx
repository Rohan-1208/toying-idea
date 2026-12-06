import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import type { TrackedOrder } from "../lib/types";
import { Button, Input, Spinner } from "../components/ui";
import { PageHeader } from "../components/Layout";

const STEPS: { id: TrackedOrder["step"]; label: string }[] = [
  { id: "placed", label: "Placed" },
  { id: "confirmed", label: "Confirmed" },
  { id: "printing", label: "Preparing" },
  { id: "shipped", label: "Shipped" },
  { id: "delivered", label: "Delivered" },
];

function formatLabel(value: string) {
  return value
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function withTiPrefix(raw: string): string {
  const upper = raw.toUpperCase().replace(/\s+/g, "");
  if (!upper || upper === "#" || upper === "#T" || upper === "#TI") return "TI";
  const bare = upper.replace(/^#+/, "").replace(/^TI-/, "TI");
  if (bare.startsWith("TI")) return bare;
  if (/^\d+$/.test(bare)) return `TI${bare}`;
  return bare;
}

export default function TrackOrder() {
  const [params] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(() => withTiPrefix(params.get("order") || "TI"));
  const [contact, setContact] = useState(params.get("email") || params.get("phone") || params.get("contact") || "");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const lookup = async (number: string, contactValue: string) => {
    setError("");
    setOrder(null);
    setLoading(true);
    try {
      const { order: result } = await api.orders.trackPublic(withTiPrefix(number).trim(), contactValue.trim());
      setOrder(result);
    } catch (err) {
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

  useEffect(() => {
    const initialOrder = params.get("order") || "";
    const initialContact = params.get("email") || params.get("phone") || params.get("contact") || "";
    if (initialOrder && initialContact) {
      lookup(initialOrder, initialContact);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const activeStep = order ? STEPS.findIndex((s) => s.id === order.step) : -1;
  const cancelled = order?.step === "cancelled";

  return (
    <div className="pb-20">
      <PageHeader
        eyebrow="Support"
        title="Track your order"
        subtitle="Order number plus the email or phone you used at checkout."
      />

      <div className="mx-auto mt-6 max-w-xl space-y-6 px-4 sm:px-5 md:px-8">
        <form onSubmit={onSubmit} className="space-y-4 rounded-3xl border border-line bg-elevated p-5 sm:p-6">
          <Input
            label="Order number"
            placeholder="TI1005"
            value={orderNumber}
            onChange={(e) => setOrderNumber(withTiPrefix(e.target.value))}
            onFocus={(e) => {
              const el = e.currentTarget;
              if (el.value === "TI") {
                requestAnimationFrame(() => el.setSelectionRange(2, 2));
              }
            }}
            autoComplete="off"
            required
          />
          <Input
            label="Email or phone from checkout"
            placeholder="you@email.com or 10-digit mobile"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            autoComplete="username"
            required
          />
          <Button className="w-full" disabled={loading}>
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <Spinner className="h-4 w-4" /> Looking…
              </span>
            ) : (
              "Find my order"
            )}
          </Button>
        </form>

        {error && <p className="rounded-xl bg-clay/10 px-4 py-3 text-sm text-clay-deep">{error}</p>}

        {order && (
          <div className="rounded-3xl border border-clay/30 bg-elevated p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm text-muted">Order</p>
                <p className="font-display text-2xl font-bold text-ink">{order.orderNumber}</p>
                {order.processedAt && (
                  <p className="mt-1 text-xs text-muted">
                    Placed {new Date(order.processedAt).toLocaleString("en-IN")}
                  </p>
                )}
              </div>
              <div className="text-right text-sm">
                <p className="text-muted">Payment</p>
                <p className="font-medium text-ink">{formatLabel(order.financialStatus)}</p>
                <p className="mt-2 text-muted">Status</p>
                <p className="font-medium text-ink">{formatLabel(order.fulfillmentStatus)}</p>
              </div>
            </div>

            {!cancelled && (
              <ol className="mt-8 flex flex-wrap gap-2">
                {STEPS.map((s, i) => {
                  const done = activeStep >= i;
                  return (
                    <li
                      key={s.id}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                        done ? "bg-teal text-white" : "bg-ink/5 text-muted"
                      }`}
                    >
                      {s.label}
                    </li>
                  );
                })}
              </ol>
            )}

            {cancelled && (
              <p className="mt-6 rounded-xl bg-clay/10 px-4 py-3 text-sm text-clay-deep">This order was cancelled.</p>
            )}

            {order.fulfillments.length > 0 && (
              <div className="mt-8 border-t border-line pt-6">
                <h3 className="font-display text-lg font-bold text-ink">Shipping</h3>
                <ul className="mt-3 space-y-3">
                  {order.fulfillments.map((f, i) => (
                    <li key={i} className="rounded-2xl border border-line bg-ink/5 px-4 py-3 text-sm">
                      <p className="font-medium text-ink">{formatLabel(f.status)}</p>
                      {(f.carrier || f.number) && (
                        <p className="mt-1 text-muted">{[f.carrier, f.number].filter(Boolean).join(" · ")}</p>
                      )}
                      {f.url && (
                        <a
                          href={f.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-block font-semibold text-clay-deep underline"
                        >
                          Open carrier tracking
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-8 border-t border-line pt-6">
              <h3 className="font-display text-lg font-bold text-ink">Items</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {order.items.map((it, i) => (
                  <li key={i} className="flex justify-between gap-3 text-muted">
                    <span>{it.title}</span>
                    <span className="shrink-0 font-medium text-ink">×{it.quantity}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <Button to="/contact" variant="secondary">
                Need help?
              </Button>
            </div>
          </div>
        )}

        <p className="text-center text-sm text-muted">
          Can’t find it?{" "}
          <Link to="/contact" className="font-semibold text-clay hover:underline">
            Contact us
          </Link>{" "}
          with your order number.
        </p>
      </div>
    </div>
  );
}
