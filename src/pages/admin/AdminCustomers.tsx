import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type AdminCustomer } from "../../lib/api";
import type { Inquiry, Order } from "../../lib/types";
import { formatINR, formatDate, formatDateTime } from "../../lib/format";
import { Spinner } from "../../components/ui";
import {
  AdminButton,
  AdminInput,
  AdminTextarea,
  DetailDrawer,
  EmptyState,
  PageHeader,
  Panel,
  StatusPill,
  orderStatusTone,
} from "./ui";

export default function AdminCustomers() {
  const [items, setItems] = useState<AdminCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<AdminCustomer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [sendMsg, setSendMsg] = useState("");

  const load = (query?: string) => {
    setLoading(true);
    api.customers
      .list({ q: query || undefined })
      .then((res) => setItems(res.items))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load customers"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCustomer = async (c: AdminCustomer) => {
    setSelected(c);
    setComposeOpen(false);
    setSendMsg("");
    setDetailLoading(true);
    try {
      const res = await api.customers.get(c.key);
      setSelected(res.customer);
      setOrders(res.orders);
      setInquiries(res.inquiries);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load customer");
    } finally {
      setDetailLoading(false);
    }
  };

  const sendEmail = async () => {
    if (!selected?.email) return;
    setSending(true);
    setSendMsg("");
    try {
      await api.email.send({ to: selected.email, subject, body });
      setSendMsg("Email sent.");
      setSubject("");
      setBody("");
      setComposeOpen(false);
    } catch (e) {
      setSendMsg(e instanceof Error ? e.message : "Send failed");
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <PageHeader title="Customers" description="Contacts from orders and inquiries — no separate accounts." />

      <form
        className="mb-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          load(q);
        }}
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, email, phone"
          className="w-full max-w-sm rounded-lg border border-line bg-elevated px-3 py-2 text-sm outline-none focus:border-ink/40"
        />
        <AdminButton type="submit" variant="secondary">
          Search
        </AdminButton>
      </form>

      {error && !selected ? <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner className="h-6 w-6" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState title="No customers yet" description="They appear when someone orders or submits an inquiry." />
      ) : (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line bg-cream-100/80 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Orders</th>
                  <th className="px-4 py-3 font-medium">Spend</th>
                  <th className="px-4 py-3 font-medium">Open inbox</th>
                  <th className="px-4 py-3 font-medium">Last order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((c) => (
                  <tr key={c.key} className="cursor-pointer hover:bg-cream-100/60" onClick={() => openCustomer(c)}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{c.name || "—"}</p>
                      <p className="text-xs text-muted">{c.email || c.phone || "—"}</p>
                    </td>
                    <td className="px-4 py-3">{c.orderCount}</td>
                    <td className="px-4 py-3 font-medium">{formatINR(c.spend)}</td>
                    <td className="px-4 py-3">{c.openInquiries}</td>
                    <td className="px-4 py-3 text-muted">{formatDate(c.lastOrderAt || undefined)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <DetailDrawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.name || selected?.email || "Customer"}
        widthClass="max-w-xl"
      >
        {selected ? (
          <div className="space-y-5">
            <div className="text-sm">
              <p className="text-muted">{selected.email || "No email"}</p>
              {selected.phone ? <p className="text-muted">{selected.phone}</p> : null}
              <p className="mt-2 text-ink">
                {selected.orderCount} orders · {formatINR(selected.spend)} · {selected.inquiryCount} inquiries
              </p>
            </div>

            {selected.email ? (
              <div className="flex flex-wrap gap-2">
                <AdminButton variant="secondary" onClick={() => setComposeOpen((v) => !v)}>
                  {composeOpen ? "Cancel email" : "Compose email"}
                </AdminButton>
                <Link to={`/admin/inbox`} className="inline-flex items-center rounded-lg border border-line px-3.5 py-2 text-sm font-medium text-ink hover:bg-cream-200">
                  Open inbox
                </Link>
              </div>
            ) : null}

            {composeOpen ? (
              <div className="space-y-3 rounded-lg border border-line p-3">
                <AdminInput label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
                <AdminTextarea label="Message" rows={5} value={body} onChange={(e) => setBody(e.target.value)} />
                <AdminButton onClick={sendEmail} disabled={sending || !subject.trim() || !body.trim()}>
                  {sending ? "Sending…" : "Send"}
                </AdminButton>
              </div>
            ) : null}
            {sendMsg ? <p className="text-sm text-muted">{sendMsg}</p> : null}

            {detailLoading ? (
              <div className="flex justify-center py-8">
                <Spinner className="h-5 w-5" />
              </div>
            ) : (
              <>
                <div>
                  <p className="mb-2 text-sm font-medium text-ink">Orders</p>
                  {orders.length === 0 ? (
                    <p className="text-sm text-muted">No orders</p>
                  ) : (
                    <ul className="space-y-2">
                      {orders.map((o) => (
                        <li key={o._id || o.orderNumber}>
                          <Link
                            to={`/admin/orders?focus=${encodeURIComponent(o.orderNumber)}`}
                            className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm hover:bg-cream-100"
                          >
                            <span>
                              {o.orderNumber}
                              <span className="ml-2 text-xs text-muted">{formatDateTime(o.createdAt)}</span>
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
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium text-ink">Inquiries</p>
                  {inquiries.length === 0 ? (
                    <p className="text-sm text-muted">No inquiries</p>
                  ) : (
                    <ul className="space-y-2 text-sm">
                      {inquiries.map((i) => (
                        <li key={i._id} className="rounded-lg border border-line px-3 py-2">
                          <span className="font-medium capitalize">{i.type}</span>
                          <span className="ml-2 text-muted">{i.status}</span>
                          <p className="mt-1 line-clamp-2 text-muted">{i.message || "—"}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}
          </div>
        ) : null}
      </DetailDrawer>
    </div>
  );
}
