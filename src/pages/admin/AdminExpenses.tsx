import { useEffect, useMemo, useState } from "react";
import { EXPENSE_CATEGORIES, api, type WorkshopExpense } from "../../lib/api";
import { formatINR } from "../../lib/format";
import { Spinner } from "../../components/ui";
import { AdminButton, AdminInput, AdminSelect, EmptyState, PageHeader, Panel } from "./ui";

const today = () => new Date().toISOString().slice(0, 10);
const EMPTY: {
  spentOn: string;
  category: (typeof EXPENSE_CATEGORIES)[number];
  description: string;
  vendor: string;
  amount: string;
  gst: string;
} = { spentOn: today(), category: EXPENSE_CATEGORIES[0], description: "", vendor: "", amount: "", gst: "" };

export default function AdminExpenses() {
  const [items, setItems] = useState<WorkshopExpense[]>([]);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.workshop.expenses
      .list()
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load expenses"))
      .finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = q
      ? items.filter((item) => `${item.description} ${item.vendor} ${item.category}`.toLowerCase().includes(q))
      : items;
    return [...rows].sort((a, b) => b.spentOn.localeCompare(a.spentOn));
  }, [items, query]);

  const total = visible.reduce((sum, item) => sum + item.amount, 0);
  const byCategory = EXPENSE_CATEGORIES.map((category) => {
    const amount = visible.filter((item) => item.category === category).reduce((sum, item) => sum + item.amount, 0);
    return { category, amount, share: total > 0 ? Math.round((amount / total) * 100) : 0 };
  }).filter((row) => row.amount > 0);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const body = {
      spentOn: form.spentOn,
      category: form.category,
      description: form.description,
      vendor: form.vendor,
      amount: Number(form.amount),
      gst: Number(form.gst) || 0,
    };
    try {
      if (editing) {
        const { item } = await api.workshop.expenses.update(editing, body);
        setItems((rows) => rows.map((row) => (row.id === item.id ? item : row)));
      } else {
        const { item } = await api.workshop.expenses.create(body);
        setItems((rows) => [item, ...rows]);
      }
      setForm({ ...EMPTY, spentOn: today() });
      setEditing("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save expense");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: WorkshopExpense) => {
    if (!window.confirm(`Delete ${item.description}?`)) return;
    try {
      await api.workshop.expenses.remove(item.id);
      setItems((rows) => rows.filter((row) => row.id !== item.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete expense");
    }
  };

  return (
    <div>
      <PageHeader title="Expenses" description="Shop spending. A locked month in Finances rejects new entries for that month." />
      {error ? <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Panel className="p-4">
          <p className="text-sm text-muted">Showing</p>
          <p className="mt-1 text-3xl font-semibold text-red-600">{formatINR(total)}</p>
          <p className="text-xs text-muted">{visible.length} entries</p>
        </Panel>
        <Panel className="p-4">
          <p className="mb-2 text-sm font-semibold">Categories</p>
          {byCategory.length === 0 ? <p className="text-sm text-muted">No expenses in this view.</p> : null}
          <ul className="space-y-2">
            {byCategory.map((row) => (
              <li key={row.category}>
                <div className="flex justify-between text-sm">
                  <span>{row.category}</span>
                  <span>{formatINR(row.amount)}</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-cream-200">
                  <div className="h-1.5 rounded-full bg-red-400" style={{ width: `${row.share}%` }} />
                </div>
                <p className="text-xs text-muted">{row.share}% of this view</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <Panel className="mb-4 p-4">
        <form onSubmit={save} className="grid gap-3 md:grid-cols-3">
          <AdminInput label="Date" type="date" value={form.spentOn} onChange={(e) => setForm({ ...form, spentOn: e.target.value })} required />
          <AdminSelect label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as typeof form.category })}>
            {EXPENSE_CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </AdminSelect>
          <AdminInput label="Amount (INR)" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          <AdminInput label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          <AdminInput label="Vendor" value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} />
          <AdminInput label="GST included (INR)" inputMode="decimal" value={form.gst} onChange={(e) => setForm({ ...form, gst: e.target.value })} />
          <div className="flex items-end gap-2 md:col-span-3">
            <AdminButton type="submit" disabled={saving}>{editing ? "Update expense" : "Add expense"}</AdminButton>
            {editing ? <AdminButton type="button" variant="ghost" onClick={() => { setEditing(""); setForm({ ...EMPTY, spentOn: today() }); }}>Cancel</AdminButton> : null}
          </div>
        </form>
      </Panel>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search expenses…"
        className="mb-3 w-full max-w-sm rounded-lg border border-line bg-elevated px-3 py-2 text-sm outline-none"
      />
      {loading ? (
        <div className="flex justify-center py-16"><Spinner className="h-6 w-6" /></div>
      ) : visible.length === 0 ? (
        <EmptyState title="No expenses yet" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-cream-100 text-xs uppercase tracking-wide text-muted">
              <tr>
                {["Date", "Category", "Description", "Vendor", "Amount", ""].map((h) => (
                  <th key={h} className="px-3 py-2 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item.id} className="border-t border-line">
                  <td className="px-3 py-2">{item.spentOn}</td>
                  <td className="px-3 py-2">{item.category}</td>
                  <td className="px-3 py-2">{item.description}</td>
                  <td className="px-3 py-2">{item.vendor || "—"}</td>
                  <td className="px-3 py-2 font-medium">{formatINR(item.amount)}</td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      className="mr-3 text-xs text-muted hover:text-ink"
                      onClick={() => {
                        setEditing(item.id);
                        setForm({
                          spentOn: item.spentOn,
                          category: item.category,
                          description: item.description,
                          vendor: item.vendor,
                          amount: String(item.amount),
                          gst: item.gst ? String(item.gst) : "",
                        });
                      }}
                    >
                      Edit
                    </button>
                    <button type="button" className="text-xs text-red-600" onClick={() => void remove(item)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
