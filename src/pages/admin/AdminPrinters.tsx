import { useEffect, useState } from "react";
import { api, type WorkshopPrinter } from "../../lib/api";
import { Spinner } from "../../components/ui";
import { AdminButton, AdminInput, AdminSelect, AdminTextarea, EmptyState, PageHeader, Panel } from "./ui";

const EMPTY = { name: "", model: "", status: "idle" as WorkshopPrinter["status"], notes: "" };

export default function AdminPrinters() {
  const [items, setItems] = useState<WorkshopPrinter[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.workshop.printers
      .list()
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load printers"))
      .finally(() => setLoading(false));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (editing) {
        const { item } = await api.workshop.printers.update(editing, form);
        setItems((rows) => rows.map((row) => (row.id === item.id ? item : row)));
      } else {
        const { item } = await api.workshop.printers.create(form);
        setItems((rows) => [item, ...rows]);
      }
      setForm(EMPTY);
      setEditing("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save printer");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: WorkshopPrinter) => {
    if (!window.confirm(`Remove ${item.name}?`)) return;
    try {
      await api.workshop.printers.remove(item.id);
      setItems((rows) => rows.filter((row) => row.id !== item.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove printer");
    }
  };

  return (
    <div>
      <PageHeader title="Printers" description="Machines on the floor. Status is what you set — it does not read the printer." />
      {error ? <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      <Panel className="mb-4 p-4">
        <form onSubmit={save} className="grid gap-3 md:grid-cols-2">
          <AdminInput label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <AdminInput label="Model" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
          <AdminSelect label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as WorkshopPrinter["status"] })}>
            <option value="idle">Idle</option>
            <option value="printing">Printing</option>
            <option value="maintenance">Maintenance</option>
          </AdminSelect>
          <AdminTextarea label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <div className="flex items-center gap-2">
            <AdminButton type="submit" disabled={saving}>{editing ? "Update printer" : "Add printer"}</AdminButton>
            {editing ? (
              <AdminButton type="button" variant="ghost" onClick={() => { setEditing(""); setForm(EMPTY); }}>Cancel</AdminButton>
            ) : null}
          </div>
        </form>
      </Panel>
      {loading ? (
        <div className="flex justify-center py-16"><Spinner className="h-6 w-6" /></div>
      ) : items.length === 0 ? (
        <EmptyState title="No printers yet" />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((item) => (
            <Panel key={item.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink">{item.name}</p>
                  <p className="text-sm text-muted">{item.model || "No model"}</p>
                </div>
                <span className="rounded-md bg-cream-200 px-2 py-0.5 text-xs capitalize">{item.status}</span>
              </div>
              {item.notes ? <p className="mt-2 text-sm text-muted">{item.notes}</p> : null}
              <div className="mt-3 flex gap-3 text-xs">
                <button
                  type="button"
                  className="text-muted hover:text-ink"
                  onClick={() => {
                    setEditing(item.id);
                    setForm({ name: item.name, model: item.model, status: item.status, notes: item.notes });
                  }}
                >
                  Edit
                </button>
                <button type="button" className="text-red-600" onClick={() => void remove(item)}>Remove</button>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
