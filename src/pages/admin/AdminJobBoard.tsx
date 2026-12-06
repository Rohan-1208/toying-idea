import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, type WorkshopSettings } from "../../lib/api";
import type { Order, OrderStatus } from "../../lib/types";
import { formatINR } from "../../lib/format";
import { Spinner } from "../../components/ui";
import { PageHeader } from "./ui";

const COLUMNS: Array<{
  id: string;
  label: string;
  statuses: OrderStatus[];
  next?: OrderStatus;
  nextLabel?: string;
}> = [
  { id: "quote", label: "Quote", statuses: ["pending"], next: "confirmed", nextLabel: "Approve" },
  { id: "approved", label: "Approved", statuses: ["confirmed"], next: "printing", nextLabel: "Printing" },
  { id: "printing", label: "Printing", statuses: ["printing"], next: "post-process", nextLabel: "Post-process" },
  { id: "finish", label: "Post-process", statuses: ["post-process"], next: "shipped", nextLabel: "Ship" },
  { id: "shipped", label: "Shipped", statuses: ["shipped", "delivered"] },
];

function ageDays(order: Order): number {
  const at = new Date(order.createdAt || 0).getTime();
  if (!at) return 0;
  return Math.floor((Date.now() - at) / 86400000);
}

function whatsappHref(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, "");
  const number = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

function summary(order: Order): string {
  return (order.items || []).map((item) => `${item.name}${item.qty > 1 ? ` ×${item.qty}` : ""}`).join(", ") || "Order";
}

export default function AdminJobBoard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [dragId, setDragId] = useState("");
  const [settings, setSettings] = useState<WorkshopSettings | null>(null);

  const load = () => {
    setLoading(true);
    api.orders
      .adminList({ limit: "300" })
      .then((res) => setOrders(res.items))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load jobs"))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);
  useEffect(() => {
    api.workshop.settings.get().then((res) => setSettings(res.settings)).catch(() => undefined);
  }, []);

  const move = async (order: Order, status: OrderStatus) => {
    const id = order._id || order.orderNumber;
    if (!id || order.status === status) return;
    setBusy(id);
    setError("");
    try {
      const { order: next } = await api.orders.adminUpdate(id, { status });
      setOrders((rows) => rows.map((row) => ((row._id || row.orderNumber) === id ? next : row)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not move the job");
    } finally {
      setBusy("");
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (order.status === "cancelled") return false;
      if (!q) return true;
      const hay = `${order.orderNumber} ${order.customer.name} ${order.customer.email} ${summary(order)}`.toLowerCase();
      return hay.includes(q);
    });
  }, [orders, query]);

  const stale = filtered.filter((order) => (order.status === "pending" || order.status === "confirmed") && ageDays(order) >= 7).length;

  return (
    <div>
      <PageHeader
        title="Job board"
        description="Move a job to the next stage. The customer gets an email when the status changes."
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search orders, customers…"
          className="w-full max-w-md rounded-lg border border-line bg-elevated px-3 py-2 text-sm outline-none"
        />
        <p className="text-sm text-muted">
          {stale} open {stale === 1 ? "job is" : "jobs are"} older than a week
        </p>
      </div>
      {error ? <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-6 w-6" />
        </div>
      ) : (
        <div className="grid gap-3 xl:grid-cols-5">
          {COLUMNS.map((column) => {
            const cards = filtered.filter((order) => {
              if (!column.statuses.includes(order.status)) return false;
              if (column.id !== "shipped") return true;
              const at = new Date(order.updatedAt || order.createdAt || 0).getTime();
              return Date.now() - at < 30 * 86400000;
            });
            return (
              <section
                key={column.id}
                className="rounded-xl border border-line bg-cream-100/70 p-2"
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  const order = orders.find((row) => (row._id || row.orderNumber) === dragId);
                  if (order) {
                    const target = column.statuses[0];
                    if (target) void move(order, target);
                  }
                  setDragId("");
                }}
              >
                <header className="mb-2 flex items-center justify-between px-1 py-1">
                  <h2 className="text-sm font-semibold text-ink">{column.label}</h2>
                  <span className="text-xs text-muted">{cards.length}</span>
                </header>
                <div className="space-y-2">
                  {cards.length === 0 ? <p className="px-2 py-6 text-center text-xs text-muted">Nothing here</p> : null}
                  {cards.map((order) => {
                    const id = order._id || order.orderNumber;
                    const unpaid = (order.paymentStatus || "unpaid") !== "paid";
                    return (
                      <article
                        key={id}
                        draggable
                        onDragStart={() => setDragId(id)}
                        className="rounded-lg border border-line bg-elevated p-3 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-medium text-muted">{order.orderNumber}</p>
                          <span className={`text-xs font-medium ${unpaid ? "text-red-600" : "text-emerald-700"}`}>
                            {unpaid ? "Unpaid" : "Paid"}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-ink">{order.customer.name}</p>
                        <p className="line-clamp-2 text-xs text-muted">{summary(order)}</p>
                        <p className="mt-2 text-sm font-semibold">{formatINR(order.total)}</p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2">
                            <Link to={`/admin/orders?focus=${encodeURIComponent(order.orderNumber)}`} className="text-xs text-muted hover:text-ink">
                              Edit
                            </Link>
                            {settings?.whatsappEnabled && order.customer.phone ? (
                              <a
                                className="text-xs text-muted hover:text-ink"
                                href={whatsappHref(order.customer.phone, `Hi ${order.customer.name}, update on Toying Idea order ${order.orderNumber}: ${order.status}.`)}
                                target="_blank"
                                rel="noreferrer"
                              >
                                WhatsApp
                              </a>
                            ) : null}
                          </span>
                          {column.next && column.nextLabel ? (
                            <button
                              type="button"
                              disabled={busy === id}
                              onClick={() => void move(order, column.next!)}
                              className="rounded-md bg-ink px-2 py-1 text-xs font-medium text-cream-50 disabled:opacity-50"
                            >
                              {busy === id ? "Saving…" : `${column.nextLabel} →`}
                            </button>
                          ) : null}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
