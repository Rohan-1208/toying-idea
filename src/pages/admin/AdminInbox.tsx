import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import type { Inquiry, InquiryStatus } from "../../lib/types";
import { formatDateTime } from "../../lib/format";
import { Spinner } from "../../components/ui";
import {
  AdminButton,
  AdminInput,
  AdminSelect,
  AdminTextarea,
  DetailDrawer,
  EmptyState,
  PageHeader,
  Panel,
  StatusPill,
  inquiryStatusTone,
} from "./ui";

const STATUSES: InquiryStatus[] = [
  "new",
  "in-review",
  "quoted",
  "approved",
  "printing",
  "completed",
  "closed",
];

export default function AdminInbox() {
  const [items, setItems] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState<Inquiry | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState("");

  const load = () => {
    setLoading(true);
    api.inquiries
      .adminList({
        type: typeFilter || undefined,
        status: statusFilter || undefined,
      })
      .then((res) => setItems(res.items))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load inbox"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeFilter, statusFilter]);

  const open = (inq: Inquiry) => {
    setSelected(inq);
    setMsg("");
    setSubject(`Re: your ${inq.type} request — Toying Idea`);
    setBody(`Hi ${inq.name.split(" ")[0] || inq.name},\n\nThanks for writing in.\n\n\n\n— Toying Idea`);
  };

  const setStatus = async (status: string) => {
    if (!selected?._id) return;
    try {
      const { inquiry } = await api.inquiries.adminUpdate(selected._id, status);
      setSelected(inquiry);
      setItems((prev) => prev.map((i) => (i._id === inquiry._id ? inquiry : i)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    }
  };

  const sendReply = async () => {
    if (!selected?.email) return;
    setSending(true);
    setMsg("");
    try {
      await api.email.send({
        to: selected.email,
        subject,
        body,
        inquiryId: selected._id,
      });
      setMsg("Reply sent. Inquiry marked closed.");
      if (selected._id) {
        const updated = { ...selected, status: "closed" as InquiryStatus };
        setSelected(updated);
        setItems((prev) => prev.map((i) => (i._id === updated._id ? updated : i)));
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Send failed");
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <PageHeader title="Inbox" description="PYOT, gifting, and contact requests. Reply sends email via Resend." />

      <div className="mb-4 flex flex-wrap gap-2">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-line bg-elevated px-3 py-2 text-sm"
        >
          <option value="">All types</option>
          <option value="pyot">PYOT</option>
          <option value="gifting">Gifting</option>
          <option value="contact">Contact</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-line bg-elevated px-3 py-2 text-sm"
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
      ) : items.length === 0 ? (
        <EmptyState title="Inbox empty" description="Custom order and contact forms land here." />
      ) : (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line bg-cream-100/80 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">From</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Preview</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((i) => (
                  <tr key={i._id} className="cursor-pointer hover:bg-cream-100/60" onClick={() => open(i)}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{i.name}</p>
                      <p className="text-xs text-muted">{i.email}</p>
                    </td>
                    <td className="px-4 py-3 capitalize">{i.type}</td>
                    <td className="max-w-[240px] truncate px-4 py-3 text-muted">{i.message || "—"}</td>
                    <td className="px-4 py-3">
                      <StatusPill tone={inquiryStatusTone(String(i.status || "new"))}>{i.status || "new"}</StatusPill>
                    </td>
                    <td className="px-4 py-3 text-muted">{formatDateTime(i.createdAt)}</td>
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
        title={selected ? `${selected.type} · ${selected.name}` : "Inquiry"}
        widthClass="max-w-xl"
      >
        {selected ? (
          <div className="space-y-4">
            <div className="text-sm">
              <p className="text-muted">{selected.email}</p>
              {selected.phone ? <p className="text-muted">{selected.phone}</p> : null}
              <p className="mt-1 text-xs text-muted">{formatDateTime(selected.createdAt)}</p>
            </div>

            <div className="rounded-lg bg-cream-100 px-3 py-3 text-sm whitespace-pre-wrap text-ink">
              {selected.message || "No message"}
            </div>

            {selected.type === "pyot" && selected.details ? <RequestDetails details={selected.details} /> : null}

            <AdminSelect
              label="Status"
              value={selected.status || "new"}
              onChange={(e) => setStatus(e.target.value)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </AdminSelect>

            <div className="space-y-3 border-t border-line pt-4">
              <p className="text-sm font-medium text-ink">Reply by email</p>
              <AdminInput label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
              <AdminTextarea label="Message" rows={6} value={body} onChange={(e) => setBody(e.target.value)} />
              <AdminButton onClick={sendReply} disabled={sending || !subject.trim() || !body.trim()}>
                {sending ? "Sending…" : "Send reply"}
              </AdminButton>
              {msg ? <p className="text-sm text-muted">{msg}</p> : null}
            </div>
          </div>
        ) : null}
      </DetailDrawer>
    </div>
  );
}

const DETAIL_LABELS: [string, string][] = [
  ["kind", "Idea"],
  ["product", "Shop piece"],
  ["fileLinks", "File link"],
  ["fileNames", "File names"],
  ["quantity", "Quantity"],
  ["deadline", "Needed"],
  ["color", "Colours"],
  ["finish", "Finish"],
  ["material", "Material"],
  ["budget", "Budget"],
];

/** Every answer from the custom order form, plus the customer's reference photos. */
function RequestDetails({ details }: { details: Record<string, unknown> }) {
  const photos = Array.isArray(details.referenceImages) ? (details.referenceImages as string[]) : [];
  const rows = DETAIL_LABELS.filter(([k]) => typeof details[k] === "string" && (details[k] as string).trim());
  return (
    <div className="space-y-3">
      <dl className="divide-y divide-line rounded-lg border border-line text-sm">
        {rows.map(([k, label]) => {
          const value = String(details[k]);
          return (
            <div key={k} className="flex gap-3 px-3 py-2">
              <dt className="w-24 shrink-0 text-muted">{label}</dt>
              <dd className="min-w-0 break-words text-ink">
                {/^https?:\/\//.test(value) ? (
                  <a href={value} target="_blank" rel="noreferrer" className="underline">
                    {value}
                  </a>
                ) : (
                  value
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      {photos.length ? (
        <div className="flex flex-wrap gap-2">
          {photos.map((src) => (
            <a key={src} href={src} target="_blank" rel="noreferrer">
              <img src={src} alt="Customer reference" className="h-24 w-24 rounded-lg object-cover" />
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}
