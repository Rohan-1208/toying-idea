import { useEffect, useState } from "react";
import { EXPENSE_CATEGORIES, api, type WorkshopSettings } from "../../lib/api";
import { AdminButton, AdminInput, PageHeader, Panel } from "./ui";

const EMPTY: WorkshopSettings = {
  laborRate: 50,
  failureRate: 10,
  gstPercent: 0,
  whatsappEnabled: false,
  whatsappPhone: "",
  notifyEmail: "",
  budgets: {},
  lockedMonths: [],
};

export default function AdminWorkshopSettings() {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.workshop.settings
      .get()
      .then((res) => setForm(res.settings))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load settings"))
      .finally(() => setLoading(false));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      const res = await api.workshop.settings.save(form);
      setForm(res.settings);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  const testWhatsapp = () => {
    const digits = form.whatsappPhone.replace(/\D/g, "");
    const phone = digits.length === 10 ? `91${digits}` : digits;
    if (phone.length < 11) {
      setError("Enter a WhatsApp number with country code, or a 10-digit Indian mobile.");
      return;
    }
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent("Test from Toying Idea admin")}`, "_blank", "noopener,noreferrer");
  };

  if (loading) return null;

  return (
    <div>
      <PageHeader title="Workshop settings" description="These values are used by the calculator, tax estimate, and new-order alerts." />
      {error ? <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {saved ? <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Saved.</p> : null}
      <form onSubmit={save} className="grid gap-4 lg:grid-cols-2">
        <Panel className="p-4">
          <h2 className="text-sm font-semibold">Quote defaults</h2>
          <div className="mt-3 grid gap-3">
            <AdminInput label="Labor rate (INR/hr)" inputMode="decimal" value={String(form.laborRate)} onChange={(e) => setForm({ ...form, laborRate: Number(e.target.value) })} />
            <AdminInput label="Failure rate (%)" inputMode="decimal" value={String(form.failureRate)} onChange={(e) => setForm({ ...form, failureRate: Number(e.target.value) })} />
            <AdminInput label="GST rate (%)" inputMode="decimal" value={String(form.gstPercent)} onChange={(e) => setForm({ ...form, gstPercent: Number(e.target.value) })} />
            <p className="text-xs text-muted">Checkout prices stay as entered. GST here is only for the Finances estimate.</p>
          </div>
        </Panel>
        <Panel className="p-4">
          <h2 className="text-sm font-semibold">WhatsApp</h2>
          <div className="mt-3 grid gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.whatsappEnabled}
                onChange={(e) => setForm({ ...form, whatsappEnabled: e.target.checked })}
              />
              Show a WhatsApp follow-up after status changes on the job board
            </label>
            <AdminInput label="WhatsApp number" value={form.whatsappPhone} onChange={(e) => setForm({ ...form, whatsappPhone: e.target.value })} placeholder="+91…" />
            <AdminButton type="button" variant="secondary" onClick={testWhatsapp}>Test WhatsApp</AdminButton>
            <p className="text-xs text-muted">Opens WhatsApp on this device. No API key is required.</p>
          </div>
        </Panel>
        <Panel className="p-4 lg:col-span-2">
          <h2 className="text-sm font-semibold">New order email</h2>
          <div className="mt-3 max-w-md">
            <AdminInput
              label="Also notify"
              type="email"
              value={form.notifyEmail}
              onChange={(e) => setForm({ ...form, notifyEmail: e.target.value })}
              placeholder="name@email.com"
            />
            <p className="mt-2 text-xs text-muted">
              Leave blank to keep the existing alert only. A saved address gets a copy when a customer places an order.
            </p>
          </div>
          <AdminButton className="mt-4" disabled={saving}>{saving ? "Saving…" : "Save settings"}</AdminButton>
        </Panel>
        <p className="text-xs text-muted lg:col-span-2">
          Monthly budgets are edited under Finances. Categories: {EXPENSE_CATEGORIES.join(", ")}.
        </p>
      </form>
    </div>
  );
}
