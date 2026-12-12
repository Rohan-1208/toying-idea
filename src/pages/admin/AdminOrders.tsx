import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../../lib/api";
import type { Order, OrderStatus } from "../../lib/types";
import { formatINR, formatDateTime } from "../../lib/format";
import { formatLineOptions } from "../../lib/product-details";
import { Spinner } from "../../components/ui";
import { whatsappTo } from "../../lib/site";
import {
  AdminButton,
  AdminInput,
  AdminSelect,
  AdminTextarea,
  DetailDrawer,
  EmptyState,
  PageHeader,
  Panel,
  orderStatusTone,
} from "./ui";

const STATUSES: OrderStatus[] = ["pending", "confirmed", "printing", "post-process", "shipped", "delivered", "cancelled"];

export default function AdminOrders() {
  const [params] = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [q, setQ] = useState(params.get("focus") || "");
  const [selected, setSelected] = useState<Order | null>(null);
  const [notes, setNotes] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [carrier, setCarrier] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [rowBusy, setRowBusy] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    api.orders
      .adminList({ status: statusFilter || undefined, q: q || undefined })
      .then((res) => {
        setOrders(res.items);
        const focus = params.get("focus");
        if (focus) {
          const match = res.items.find((o) => o.orderNumber === focus || o._id === focus);
          if (match) selectOrder(match);
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load orders"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const selectOrder = (order: Order) => {
    setSelected(order);
    setNotes(order.notes || "");
    setStatusNote("");
    setCarrier(order.tracking?.carrier || "");
    setTrackingNumber(order.tracking?.number || "");
    setTrackingUrl(order.tracking?.url || "");
  };

  const patch = async (id: string, body: Parameters<typeof api.orders.adminUpdate>[1]) => {
    setSaving(true);
    setRowBusy(id);
    setError("");
    try {
      const { order: updated } = await api.orders.adminUpdate(id, body);
      setOrders((prev) => prev.map((o) => (o._id === updated._id || o.orderNumber === updated.orderNumber ? updated : o)));
      setSelected((s) => (s && (s._id === updated._id || s.orderNumber === updated.orderNumber) ? updated : s));
      if (selected && (selected._id === updated._id || selected.orderNumber === updated.orderNumber)) {
        setNotes(updated.notes || "");
        setCarrier(updated.tracking?.carrier || "");
        setTrackingNumber(updated.tracking?.number || "");
        setTrackingUrl(updated.tracking?.url || "");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setSaving(false);
      setRowBusy(null);
    }
  };

  const statusSelectClass = (status: string) => {
    const tone = orderStatusTone(status);
    const tones: Record<string, string> = {
      warn: "border-amber-200 bg-amber-50 text-amber-900",
      ok: "border-emerald-200 bg-emerald-50 text-emerald-800",
      info: "border-sky-200 bg-sky-50 text-sky-800",
      danger: "border-red-200 bg-red-50 text-red-800",
      neutral: "border-line bg-cream-100 text-ink/80",
    };
    return `rounded-md border px-2 py-1 text-xs font-medium capitalize outline-none ${tones[tone] || tones.neutral}`;
  };

  return (
    <div>
      <PageHeader title="Orders" description="Update status, payment, tracking, and notes. Status changes email the customer." />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="flex gap-2"
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search order / email / name"
            className="w-56 rounded-lg border border-line bg-elevated px-3 py-2 text-sm outline-none focus:border-ink/40"
          />
          <AdminButton type="submit" variant="secondary">
            Search
          </AdminButton>
        </form>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-line bg-elevated px-3 py-2 text-sm outline-none"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {error && !selected ? <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner className="h-6 w-6" />
        </div>
      ) : orders.length === 0 ? (
        <EmptyState title="No orders" description="New COD checkouts will show up here." />
      ) : (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-line bg-cream-100/80 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.map((o) => {
                  const id = o._id || o.orderNumber;
                  const busy = rowBusy === id;
                  return (
                    <tr
                      key={id}
                      className="cursor-pointer hover:bg-cream-100/60"
                      onClick={() => selectOrder(o)}
                    >
                      <td className="px-4 py-3 font-medium text-ink">{o.orderNumber}</td>
                      <td className="px-4 py-3">
                        <p className="text-ink">{o.customer.name}</p>
                        <p className="text-xs text-muted">{o.customer.email}</p>
                      </td>
                      <td className="px-4 py-3 font-medium">{formatINR(o.total)}</td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          aria-label={`Status for ${o.orderNumber}`}
                          value={o.status}
                          disabled={busy || saving}
                          className={statusSelectClass(o.status)}
                          onChange={(e) => {
                            const next = e.target.value as OrderStatus;
                            if (next === o.status) return;
                            void patch(id, { status: next });
                          }}
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          aria-label={`Payment for ${o.orderNumber}`}
                          value={o.paymentStatus || "unpaid"}
                          disabled={busy || saving}
                          className="rounded-md border border-line bg-elevated px-2 py-1 text-xs capitalize text-ink outline-none"
                          onChange={(e) => {
                            const next = e.target.value;
                            if (next === (o.paymentStatus || "unpaid")) return;
                            void patch(id, { paymentStatus: next });
                          }}
                        >
                          <option value="unpaid">unpaid</option>
                          <option value="paid">paid</option>
                          <option value="refunded">refunded</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-muted">{formatDateTime(o.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <DetailDrawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? selected.orderNumber : "Order"}
        widthClass="max-w-xl"
      >
        {selected ? (
          <div className="space-y-5">
            <div>
              <p className="text-sm font-medium text-ink">{selected.customer.name}</p>
              <p className="text-sm text-muted">{selected.customer.email}</p>
              {selected.customer.phone ? (
                <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
                  {selected.customer.phone}
                  <a
                    href={whatsappTo(
                      selected.customer.phone,
                      `Hi ${selected.customer.name}, this is Toying Idea about your order ${selected.orderNumber || ""}. `
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-[#25D366] px-2.5 py-0.5 text-xs font-semibold text-[#08311a]"
                  >
                    WhatsApp
                  </a>
                </p>
              ) : null}
            </div>

            {selected.shippingAddress ? (
              <div className="rounded-lg bg-cream-100 px-3 py-2 text-sm text-ink/80">
                {[
                  selected.shippingAddress.line1,
                  selected.shippingAddress.line2,
                  [selected.shippingAddress.city, selected.shippingAddress.state, selected.shippingAddress.pincode]
                    .filter(Boolean)
                    .join(", "),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            ) : null}

            <div className="divide-y divide-line rounded-lg border border-line">
              {selected.items.map((item, i) => (
                <div key={i} className="flex justify-between gap-3 px-3 py-2 text-sm">
                  <span>
                    {item.name} × {item.qty}
                    {formatLineOptions({ ...item.options, variantLabel: "" }) ? (
                      <span className="mt-0.5 block whitespace-pre-line text-xs text-muted">
                        {formatLineOptions({ ...item.options, variantLabel: "" }).split(" · ").join("\n")}
                      </span>
                    ) : null}
                  </span>
                  <span className="font-medium">{formatINR(item.price * item.qty)}</span>
                </div>
              ))}
              <div className="flex justify-between px-3 py-2 text-sm font-semibold">
                <span>Total</span>
                <span>{formatINR(selected.total)}</span>
              </div>
            </div>

            <AdminSelect
              label="Status"
              value={selected.status}
              disabled={saving}
              onChange={(e) =>
                patch(selected._id || selected.orderNumber, {
                  status: e.target.value,
                  statusNote: statusNote || undefined,
                })
              }
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </AdminSelect>
            <AdminInput
              label="Status note (emailed with next status change)"
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="Optional note for customer"
            />

            <AdminSelect
              label="Payment"
              value={selected.paymentStatus || "unpaid"}
              disabled={saving}
              onChange={(e) =>
                patch(selected._id || selected.orderNumber, { paymentStatus: e.target.value })
              }
            >
              <option value="unpaid">unpaid</option>
              <option value="paid">paid</option>
              <option value="refunded">refunded</option>
            </AdminSelect>

            <div className="space-y-2 rounded-lg border border-line p-3">
              <p className="text-sm font-medium text-ink">Tracking</p>
              <AdminInput label="Carrier" value={carrier} onChange={(e) => setCarrier(e.target.value)} />
              <AdminInput
                label="Tracking number"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
              />
              <AdminInput label="Tracking URL" value={trackingUrl} onChange={(e) => setTrackingUrl(e.target.value)} />
              <AdminButton
                variant="secondary"
                disabled={saving}
                onClick={() =>
                  patch(selected._id || selected.orderNumber, {
                    tracking: {
                      carrier: carrier || undefined,
                      number: trackingNumber || undefined,
                      url: trackingUrl || undefined,
                    },
                  })
                }
              >
                Save tracking
              </AdminButton>
            </div>

            <AdminTextarea label="Internal notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
            <AdminButton
              variant="secondary"
              disabled={saving}
              onClick={() => patch(selected._id || selected.orderNumber, { notes })}
            >
              Save notes
            </AdminButton>

            {selected.statusHistory?.length ? (
              <div>
                <p className="mb-2 text-sm font-medium text-ink">History</p>
                <ul className="space-y-2 text-sm text-muted">
                  {selected.statusHistory.map((h, i) => (
                    <li key={i} className="rounded-lg bg-cream-100 px-3 py-2">
                      <span className="font-medium capitalize text-ink">{h.status}</span>
                      {h.note ? ` — ${h.note}` : ""}
                      <span className="ml-2 text-xs">{formatDateTime(h.at)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
          </div>
        ) : null}
      </DetailDrawer>
    </div>
  );
}
