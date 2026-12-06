import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type WorkshopOps } from "../../lib/api";
import type { Inquiry, Order } from "../../lib/types";
import { formatINR, formatDateTime } from "../../lib/format";
import { Spinner } from "../../components/ui";
import { EmptyState, Kpi, PageHeader, Panel, StatusPill, inquiryStatusTone, orderStatusTone } from "./ui";

type Stats = {
  totalOrders: number;
  totalProducts: number;
  openInquiries: number;
  openOrders: number;
  lowStock: number;
  revenue: number;
  byStatus: Record<string, number>;
  recentOrders: Order[];
  attentionOrders: Order[];
  attentionInquiries: Inquiry[];
};

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [ops, setOps] = useState<WorkshopOps | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .stats()
      .then(setStats)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load stats"))
      .finally(() => setLoading(false));
    api.workshop
      .ops()
      .then(setOps)
      .catch(() => setOps(null));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-800">
        <p className="font-semibold">Couldn’t load dashboard</p>
        <p className="mt-1 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Orders, cash, and the print pipeline for this month."
        actions={
          <>
            <Link
              to="/admin/orders"
              className="inline-flex rounded-lg border border-line bg-elevated px-3.5 py-2 text-sm font-medium text-ink hover:bg-cream-200"
            >
              Orders
            </Link>
            <Link
              to="/admin/products"
              className="inline-flex rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-cream-50 hover:opacity-90"
            >
              Products
            </Link>
          </>
        }
      />

      {ops ? (
        <>
          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ["Quote", ops.pipeline.quote],
              ["Approved", ops.pipeline.approved],
              ["Printing", ops.pipeline.printing],
              ["Post-process", ops.pipeline.postProcess],
              ["Shipped", ops.pipeline.shipped],
              ["Unpaid", `${ops.unpaid.count} · ${formatINR(ops.unpaid.amount)}`],
            ].map(([label, value]) => (
              <Link key={label} to={label === "Unpaid" ? "/admin/finances" : "/admin/jobs"} className="rounded-xl border border-line bg-elevated px-3 py-3">
                <p className="text-2xl font-semibold tracking-tight">{value}</p>
                <p className="text-xs text-muted">{label}</p>
              </Link>
            ))}
          </div>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi label="Revenue" value={formatINR(ops.month.revenue)} hint="This month, excluding cancelled" />
            <Kpi label="Expenses" value={formatINR(ops.month.expenses)} hint="This month" />
            <Kpi label="Net profit" value={formatINR(ops.month.profit)} hint={`${ops.month.margin}% after expenses`} />
            <Kpi label="Orders" value={ops.month.orders} hint={`${ops.allTime.orders} all time`} />
          </div>
          <div className="mb-4 grid gap-4 lg:grid-cols-2">
            <Panel className="p-4">
              <h2 className="mb-3 text-sm font-semibold">Revenue trend</h2>
              <div className="flex h-36 items-end gap-2">
                {ops.trend.map((row) => {
                  const max = Math.max(1, ...ops.trend.map((item) => item.revenue));
                  return (
                    <div key={row.month} className="flex h-full flex-1 flex-col justify-end text-center">
                      <div className="rounded-t bg-ink/80" style={{ height: `${Math.max(4, (row.revenue / max) * 100)}%` }} />
                      <p className="mt-1 text-[11px] text-muted">{row.label}</p>
                    </div>
                  );
                })}
              </div>
            </Panel>
            <Panel className="p-4">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Recent sales</h2>
                <Link to="/admin/orders" className="text-xs text-muted hover:text-ink">View all</Link>
              </div>
              {ops.recent.length === 0 ? (
                <EmptyState title="No sales this month" />
              ) : (
                <ul className="divide-y divide-line">
                  {ops.recent.map((sale) => (
                    <li key={sale.id || sale.orderNumber} className="flex items-center justify-between gap-3 py-2 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{sale.name}</p>
                        <p className="truncate text-xs text-muted">{sale.summary}</p>
                      </div>
                      <span className="shrink-0">{formatINR(sale.total)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
          {ops.lowStock.length > 0 ? (
            <Panel className="mb-4 p-4">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Low stock</h2>
                <Link to="/admin/materials" className="text-xs text-muted hover:text-ink">Materials</Link>
              </div>
              <ul className="divide-y divide-line text-sm">
                {ops.lowStock.map((item) => (
                  <li key={item.id} className="flex justify-between py-2">
                    <span>{item.name}</span>
                    <span className="text-red-600">{item.qty} left</span>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Open orders" value={stats.openOrders} hint="Pending · confirmed · printing" />
        <Kpi label="Revenue" value={formatINR(stats.revenue)} hint={`${stats.totalOrders} total orders`} />
        <Kpi label="Open inbox" value={stats.openInquiries} hint="Needs a reply or update" />
        <Kpi
          label="Catalog"
          value={stats.totalProducts}
          hint={stats.lowStock ? `${stats.lowStock} low stock` : "All healthy"}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Needs attention — orders</h2>
            <Link to="/admin/orders" className="text-xs font-medium text-muted hover:text-ink">
              View all
            </Link>
          </div>
          {stats.attentionOrders.length === 0 ? (
            <EmptyState title="All clear" description="No pending or confirmed orders waiting." />
          ) : (
            <ul className="divide-y divide-line">
              {stats.attentionOrders.map((o) => (
                <li key={o._id || o.orderNumber}>
                  <Link
                    to={`/admin/orders?focus=${encodeURIComponent(o.orderNumber)}`}
                    className="flex items-center justify-between gap-3 py-2.5 hover:opacity-80"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{o.orderNumber}</p>
                      <p className="truncate text-xs text-muted">
                        {o.customer.name} · {formatDateTime(o.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <StatusPill tone={orderStatusTone(o.status)}>{o.status}</StatusPill>
                      <span className="text-sm font-medium">{formatINR(o.total)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Needs attention — inbox</h2>
            <Link to="/admin/inbox" className="text-xs font-medium text-muted hover:text-ink">
              View all
            </Link>
          </div>
          {stats.attentionInquiries.length === 0 ? (
            <EmptyState title="Inbox clear" description="No open inquiries." />
          ) : (
            <ul className="divide-y divide-line">
              {stats.attentionInquiries.map((i) => (
                <li key={i._id}>
                  <Link to="/admin/inbox" className="flex items-center justify-between gap-3 py-2.5 hover:opacity-80">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        {i.name} · <span className="capitalize">{i.type}</span>
                      </p>
                      <p className="truncate text-xs text-muted">{i.message || i.email}</p>
                    </div>
                    <StatusPill tone={inquiryStatusTone(String(i.status || "new"))}>{i.status || "new"}</StatusPill>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel className="mt-4 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">Recent orders</h2>
          <div className="flex flex-wrap gap-2 text-xs text-muted">
            {["pending", "confirmed", "printing", "shipped", "delivered", "cancelled"].map((s) => (
              <span key={s} className="rounded-md bg-cream-200 px-2 py-0.5 capitalize">
                {s} {stats.byStatus[s] || 0}
              </span>
            ))}
          </div>
        </div>
        {stats.recentOrders.length === 0 ? (
          <EmptyState title="No orders yet" />
        ) : (
          <ul className="divide-y divide-line">
            {stats.recentOrders.map((o) => (
              <li key={o._id || o.orderNumber}>
                <Link
                  to={`/admin/orders?focus=${encodeURIComponent(o.orderNumber)}`}
                  className="flex items-center justify-between py-2.5 text-sm hover:opacity-80"
                >
                  <span>
                    <span className="font-medium text-ink">{o.orderNumber}</span>
                    <span className="ml-2 text-muted">
                      {o.customer.name} · {formatDateTime(o.createdAt)}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <StatusPill tone={orderStatusTone(o.status)}>{o.status}</StatusPill>
                    {formatINR(o.total)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
