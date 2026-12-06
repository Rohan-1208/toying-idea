import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type WorkshopForecast } from "../../lib/api";
import { formatINR } from "../../lib/format";
import { Spinner } from "../../components/ui";
import { PageHeader, Panel } from "./ui";

export default function AdminForecast() {
  const [report, setReport] = useState<WorkshopForecast | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.workshop
      .forecast()
      .then(setReport)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load the forecast"))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const max = Math.max(1, ...(report?.trend.map((row) => row.revenue) || [1]));

  return (
    <div>
      <PageHeader
        title="Forecast"
        description="Completed work is shipped or delivered this month. Next month is the average of the last three months."
        actions={
          <button type="button" onClick={load} className="rounded-lg border border-line bg-elevated px-3 py-2 text-sm">
            Refresh
          </button>
        }
      />
      {error ? <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {loading || !report ? (
        <div className="flex justify-center py-16"><Spinner className="h-6 w-6" /></div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Panel className="p-4">
              <p className="text-xs uppercase text-muted">Confirmed this month</p>
              <p className="mt-1 text-2xl font-semibold">{formatINR(report.confirmed.amount)}</p>
              <p className="text-xs text-muted">{report.confirmed.count} orders shipped or delivered</p>
            </Panel>
            <Panel className="p-4">
              <p className="text-xs uppercase text-muted">Pipeline</p>
              <p className="mt-1 text-2xl font-semibold">{formatINR(report.pipeline.amount)}</p>
              <p className="text-xs text-muted">{report.pipeline.count} quotes and approved jobs</p>
            </Panel>
            <Panel className="p-4">
              <p className="text-xs uppercase text-muted">In production</p>
              <p className="mt-1 text-2xl font-semibold">{formatINR(report.production.amount)}</p>
              <p className="text-xs text-muted">{report.production.count} printing or finishing</p>
            </Panel>
            <Panel className="p-4">
              <p className="text-xs uppercase text-muted">Next month forecast</p>
              <p className="mt-1 text-2xl font-semibold">{formatINR(report.nextMonth)}</p>
              <p className="text-xs text-muted">Average of the last 3 months</p>
            </Panel>
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Panel className="p-4">
              <h2 className="text-sm font-semibold">Follow-up queue</h2>
              {report.followUps.length === 0 ? (
                <p className="mt-4 text-sm text-muted">No stale quotes. Follow-ups are current.</p>
              ) : (
                <ul className="mt-3 divide-y divide-line text-sm">
                  {report.followUps.map((row) => (
                    <li key={row.id || row.orderNumber} className="flex items-center justify-between gap-3 py-2">
                      <div>
                        <p className="font-medium">{row.name}</p>
                        <p className="text-xs text-muted">{row.orderNumber} · {row.days} days old</p>
                      </div>
                      <div className="text-right">
                        <p>{formatINR(row.total)}</p>
                        <Link to="/admin/jobs" className="text-xs text-muted hover:text-ink">Open board</Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            <Panel className="p-4">
              <h2 className="mb-4 text-sm font-semibold">6-month revenue</h2>
              <div className="flex h-40 items-end gap-2">
                {report.trend.map((row) => (
                  <div key={row.month} className="flex h-full flex-1 flex-col justify-end">
                    <div className="rounded-t bg-ink/80" style={{ height: `${Math.max(4, (row.revenue / max) * 100)}%` }} />
                    <p className="mt-1 text-center text-[11px] text-muted">{row.label}</p>
                    <p className="text-center text-[11px]">{formatINR(row.revenue)}</p>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
