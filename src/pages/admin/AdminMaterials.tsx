import { useEffect, useMemo, useState } from "react";
import { api, type WorkshopMaterial } from "../../lib/api";
import { formatINR } from "../../lib/format";
import { Spinner } from "../../components/ui";
import { AdminButton, AdminInput, EmptyState, PageHeader, Panel } from "./ui";

const EMPTY = { name: "", type: "", color: "", supplier: "", qty: "0", unitCost: "0", reorderAt: "0" };

export default function AdminMaterials() {
  const [items, setItems] = useState<WorkshopMaterial[]>([]);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = () => {
    api.workshop.materials
      .list()
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load materials"))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => `${item.name} ${item.type} ${item.color} ${item.supplier}`.toLowerCase().includes(q));
  }, [items, query]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const body = {
      name: form.name,
      type: form.type,
      color: form.color,
      supplier: form.supplier,
      qty: Number(form.qty) || 0,
      unitCost: Number(form.unitCost) || 0,
      reorderAt: Number(form.reorderAt) || 0,
    };
    try {
      if (editing) {
        const { item } = await api.workshop.materials.update(editing, body);
        setItems((rows) => rows.map((row) => (row.id === item.id ? item : row)));
      } else {
        const { item } = await api.workshop.materials.create(body);
        setItems((rows) => [item, ...rows]);
      }
      setForm(EMPTY);
      setEditing("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save material");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: WorkshopMaterial) => {
    if (!window.confirm(`Remove ${item.name}?`)) return;
    setError("");
    try {
      await api.workshop.materials.remove(item.id);
      setItems((rows) => rows.filter((row) => row.id !== item.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove material");
    }
  };

  return (
    <div>
      <PageHeader title="Inventory / materials" description="Filament and shop materials. Value is quantity times unit cost." />
      {error ? <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      <Panel className="mb-4 p-4">
        <form onSubmit={save} className="grid gap-3 md:grid-cols-4">
          <AdminInput label="Material" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <AdminInput label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} />
          <AdminInput label="Color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
          <AdminInput label="Supplier" value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} />
          <AdminInput label="Qty" inputMode="decimal" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} />
          <AdminInput label="Unit cost" inputMode="decimal" value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: e.target.value })} />
          <AdminInput label="Reorder at" inputMode="decimal" value={form.reorderAt} onChange={(e) => setForm({ ...form, reorderAt: e.target.value })} />
          <div className="flex items-end gap-2">
            <AdminButton type="submit" disabled={saving}>
              {editing ? "Update" : "Add material"}
            </AdminButton>
            {editing ? (
              <AdminButton type="button" variant="ghost" onClick={() => { setEditing(""); setForm(EMPTY); }}>
                Cancel
              </AdminButton>
            ) : null}
          </div>
        </form>
      </Panel>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search materials…"
        className="mb-3 w-full max-w-sm rounded-lg border border-line bg-elevated px-3 py-2 text-sm outline-none"
      />
      {loading ? (
        <div className="flex justify-center py-16"><Spinner className="h-6 w-6" /></div>
      ) : visible.length === 0 ? (
        <EmptyState title="No materials yet" description="Add filament or other stock you buy for the shop." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-cream-100 text-xs uppercase tracking-wide text-muted">
              <tr>
                {["Material", "Type", "Color", "Supplier", "Qty", "Unit cost", "Value", "Stock", ""].map((h) => (
                  <th key={h} className="px-3 py-2 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item.id} className="border-t border-line">
                  <td className="px-3 py-2 font-medium">{item.name}</td>
                  <td className="px-3 py-2">{item.type || "—"}</td>
                  <td className="px-3 py-2">{item.color || "—"}</td>
                  <td className="px-3 py-2">{item.supplier || "—"}</td>
                  <td className="px-3 py-2">{item.qty}</td>
                  <td className="px-3 py-2">{formatINR(item.unitCost)}</td>
                  <td className="px-3 py-2">{formatINR(item.value)}</td>
                  <td className="px-3 py-2">{item.low ? <span className="text-red-600">Low</span> : "OK"}</td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      className="mr-3 text-xs text-muted hover:text-ink"
                      onClick={() => {
                        setEditing(item.id);
                        setForm({
                          name: item.name,
                          type: item.type,
                          color: item.color,
                          supplier: item.supplier,
                          qty: String(item.qty),
                          unitCost: String(item.unitCost),
                          reorderAt: String(item.reorderAt),
                        });
                      }}
                    >
                      Edit
                    </button>
                    <button type="button" className="text-xs text-red-600" onClick={() => void remove(item)}>
                      Remove
                    </button>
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
