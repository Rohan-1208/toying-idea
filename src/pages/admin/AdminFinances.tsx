import { useEffect, useState } from "react";
import { EXPENSE_CATEGORIES, api, type WorkshopFinance, type WorkshopSettings } from "../../lib/api";
import { formatINR } from "../../lib/format";
import { Spinner } from "../../components/ui";
import { AdminButton, AdminInput, PageHeader, Panel } from "./ui";

const TABS = ["Overview", "Profit & loss", "Cash flow", "Money owed", "Tax", "Budgets"] as const;

function monthStart() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
}
function monthEnd() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);
}

function delta(current: number, previous: number) {
  if (!previous) return current ? "new" : "0%";
  const pct = Math.round(((current - previous) / Math.abs(previous)) * 100);
  return `${pct > 0 ? "+" : ""}${pct}%`;
}

export default function AdminFinances() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(monthEnd);
  const [compare, setCompare] = useState<"period" | "year">("year");
  const [report, setReport] = useState<WorkshopFinance | null>(null);
  const [settings, setSettings] = useState<WorkshopSettings | null>(null);
  const [budgets, setBudgets] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    setError("");
    Promise.all([api.workshop.finance({ from, to, compare }), api.workshop.settings.get()])
      .then(([finance, saved]) => {
        setReport(finance);
        setSettings(saved.settings);
        const next: Record<string, string> = {};
        for (const category of EXPENSE_CATEGORIES) next[category] = String(saved.settings.budgets[category] || "");
        setBudgets(next);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load finances"))
      .finally(() => setLoading(false));
  };

  useEffect(load, [from, to, compare]);

  const monthKey = from.slice(0, 7);
  const locked = Boolean(report?.lockedMonths.includes(monthKey));

  const toggleLock = async () => {
    if (!settings) return;
    setSaving(true);
    setError("");
    const lockedMonths = locked
      ? settings.lockedMonths.filter((month) => month !== monthKey)
      : [...settings.lockedMonths, monthKey];
    try {
      const saved = await api.workshop.settings.save({ ...settings, lockedMonths });
      setSettings(saved.settings);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the lock");
    } finally {
      setSaving(false);
    }
  };

  const saveBudgets = async () => {
    if (!settings) return;
    setSaving(true);
    setError("");
    const next: Record<string, number> = {};
    for (const category of EXPENSE_CATEGORIES) {
      const amount = Number(budgets[category]);
      if (amount > 0) next[category] = amount;
    }
    try {
      const saved = await api.workshop.settings.save({ ...settings, budgets: next });
      setSettings(saved.settings);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save budgets");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Finances"
        description="Sales come from orders. Costs come from expenses. GST is an estimate from the rate in Settings until checkout collects it."
      />
      <div className="mb-4 flex flex-wrap items-end gap-2">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setTab(name)}
            className={`rounded-full px-3 py-1.5 text-sm ${tab === name ? "bg-ink text-cream-50" : "bg-elevated text-muted"}`}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <AdminInput label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <AdminInput label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        <AdminButton type="button" variant={compare === "period" ? "primary" : "secondary"} onClick={() => setCompare("period")}>
          Vs previous period
        </AdminButton>
        <AdminButton type="button" variant={compare === "year" ? "primary" : "secondary"} onClick={() => setCompare("year")}>
          Vs last year
        </AdminButton>
        <AdminButton type="button" variant="secondary" disabled={saving || !settings} onClick={() => void toggleLock()}>
          {locked ? `Unlock ${monthKey}` : `Lock ${monthKey}`}
        </AdminButton>
      </div>
      {error ? <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {loading || !report ? (
        <div className="flex justify-center py-16"><Spinner className="h-6 w-6" /></div>
      ) : (
        <>
          {tab === "Overview" || tab === "Profit & loss" ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Panel className="p-4">
                <p className="text-xs uppercase text-muted">Net sales</p>
                <p className="mt-1 text-2xl font-semibold">{formatINR(report.current.sales)}</p>
                <p className="text-xs text-muted">{delta(report.current.sales, report.previous.sales)} vs comparison</p>
              </Panel>
              <Panel className="p-4">
                <p className="text-xs uppercase text-muted">Total costs</p>
                <p className="mt-1 text-2xl font-semibold text-red-600">{formatINR(report.current.costs)}</p>
                <p className="text-xs text-muted">Expenses in this range</p>
              </Panel>
              <Panel className="p-4">
                <p className="text-xs uppercase text-muted">Net profit</p>
                <p className="mt-1 text-2xl font-semibold text-emerald-700">{formatINR(report.current.profit)}</p>
                <p className="text-xs text-muted">{delta(report.current.profit, report.previous.profit)} vs comparison</p>
              </Panel>
              <Panel className="p-4">
                <p className="text-xs uppercase text-muted">Owed to you</p>
                <p className="mt-1 text-2xl font-semibold">{formatINR(report.current.owed)}</p>
                <p className="text-xs text-muted">Unpaid orders, all time</p>
              </Panel>
            </div>
          ) : null}
          {tab === "Profit & loss" ? (
            <Panel className="mt-4 p-4">
              <h2 className="text-sm font-semibold">Costs by category</h2>
              <ul className="mt-3 divide-y divide-line text-sm">
                {report.byCategory.length === 0 ? <li className="py-3 text-muted">No expenses in this range.</li> : null}
                {report.byCategory.map((row) => (
                  <li key={row.category} className="flex justify-between py-2">
                    <span>{row.category}</span>
                    <span>{formatINR(row.amount)} · {row.share}%</span>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
          {tab === "Cash flow" ? (
            <Panel className="p-4">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase text-muted">
                  <tr>
                    {["Month", "In", "Out", "Net"].map((h) => <th key={h} className="py-2 pr-4 font-medium">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {report.cashflow.map((row) => (
                    <tr key={row.month} className="border-t border-line">
                      <td className="py-2 pr-4">{row.label}</td>
                      <td className="py-2 pr-4">{formatINR(row.inflow)}</td>
                      <td className="py-2 pr-4">{formatINR(row.outflow)}</td>
                      <td className="py-2 pr-4 font-medium">{formatINR(row.net)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
          ) : null}
          {tab === "Money owed" ? (
            <Panel className="p-4">
              {report.owed.length === 0 ? <p className="text-sm text-muted">Nothing outstanding.</p> : null}
              <ul className="divide-y divide-line text-sm">
                {report.owed.map((order) => (
                  <li key={order.id || order.orderNumber} className="flex items-center justify-between py-2">
                    <span>
                      <span className="font-medium">{order.orderNumber}</span>
                      <span className="ml-2 text-muted">{order.name} · {order.status}</span>
                    </span>
                    <span>{formatINR(order.total)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
          {tab === "Tax" ? (
            <div className="grid gap-3 md:grid-cols-3">
              <Panel className="p-4">
                <p className="text-xs uppercase text-muted">GST in sales</p>
                <p className="mt-1 text-2xl font-semibold">{formatINR(report.tax.collected)}</p>
                <p className="text-xs text-muted">{report.tax.rate}% treated as included in the sale price</p>
              </Panel>
              <Panel className="p-4">
                <p className="text-xs uppercase text-muted">GST on expenses</p>
                <p className="mt-1 text-2xl font-semibold">{formatINR(report.tax.paid)}</p>
              </Panel>
              <Panel className="p-4">
                <p className="text-xs uppercase text-muted">GST payable</p>
                <p className="mt-1 text-2xl font-semibold">{formatINR(report.tax.payable)}</p>
              </Panel>
            </div>
          ) : null}
          {tab === "Budgets" ? (
            <Panel className="p-4">
              <div className="grid gap-3 md:grid-cols-2">
                {EXPENSE_CATEGORIES.map((category) => (
                  <AdminInput
                    key={category}
                    label={`${category} monthly budget`}
                    inputMode="decimal"
                    value={budgets[category] || ""}
                    onChange={(e) => setBudgets((current) => ({ ...current, [category]: e.target.value }))}
                  />
                ))}
              </div>
              <ul className="mt-4 space-y-2 text-sm">
                {report.budgets.map((row) => (
                  <li key={row.category} className="flex justify-between">
                    <span>{row.category}</span>
                    <span>{formatINR(row.spent)} / {formatINR(row.budget || 0)}</span>
                  </li>
                ))}
              </ul>
              <AdminButton className="mt-4" type="button" disabled={saving} onClick={() => void saveBudgets()}>
                Save budgets
              </AdminButton>
            </Panel>
          ) : null}
        </>
      )}
    </div>
  );
}
