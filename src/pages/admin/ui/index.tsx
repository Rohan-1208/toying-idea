import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-ink md:text-2xl">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function AdminButton({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  const styles = {
    primary: "bg-ink text-cream-50 hover:opacity-90",
    secondary: "border border-line bg-elevated text-ink hover:bg-cream-200",
    ghost: "text-muted hover:bg-cream-200 hover:text-ink",
    danger: "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300",
  }[variant];
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:opacity-50 ${styles} ${className}`}
      type="button"
      {...props}
    >
      {children}
    </button>
  );
}

export function AdminInput({
  label,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <label className="block text-sm">
      {label ? <span className="mb-1.5 block font-medium text-ink/80">{label}</span> : null}
      <input
        className={`w-full rounded-lg border border-line bg-elevated px-3 py-2 text-sm text-ink outline-none placeholder:text-muted focus:border-ink/40 ${className}`}
        {...props}
      />
    </label>
  );
}

export function AdminTextarea({
  label,
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <label className="block text-sm">
      {label ? <span className="mb-1.5 block font-medium text-ink/80">{label}</span> : null}
      <textarea
        className={`w-full rounded-lg border border-line bg-elevated px-3 py-2 text-sm text-ink outline-none placeholder:text-muted focus:border-ink/40 ${className}`}
        {...props}
      />
    </label>
  );
}

export function AdminSelect({
  label,
  className = "",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <label className="block text-sm">
      {label ? <span className="mb-1.5 block font-medium text-ink/80">{label}</span> : null}
      <select
        className={`w-full rounded-lg border border-line bg-elevated px-3 py-2 text-sm text-ink outline-none focus:border-ink/40 ${className}`}
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

export function StatusPill({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "warn" | "ok" | "info" | "danger";
}) {
  const tones = {
    neutral: "bg-cream-200 text-ink/70",
    warn: "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200",
    ok: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200",
    info: "bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-200",
    danger: "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-200",
  }[tone];
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium capitalize ${tones}`}>
      {children}
    </span>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-line px-6 py-14 text-center">
      <p className="text-sm font-medium text-ink">{title}</p>
      {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
    </div>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-line bg-elevated ${className}`}>{children}</div>;
}

export function DetailDrawer({
  open,
  onClose,
  title,
  children,
  widthClass = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  widthClass?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close" onClick={onClose} />
      <aside
        className={`relative flex h-full w-full ${widthClass} flex-col border-l border-line bg-elevated shadow-2xl`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="truncate text-base font-semibold text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-muted hover:bg-cream-200 hover:text-ink"
          >
            Close
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </aside>
    </div>
  );
}

export function Kpi({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <Panel className="px-4 py-3.5">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1.5 text-2xl font-semibold tracking-tight text-ink">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </Panel>
  );
}

export function orderStatusTone(status: string): "neutral" | "warn" | "ok" | "info" | "danger" {
  switch (status) {
    case "pending":
      return "warn";
    case "confirmed":
    case "printing":
    case "post-process":
      return "info";
    case "shipped":
      return "info";
    case "delivered":
      return "ok";
    case "cancelled":
      return "danger";
    default:
      return "neutral";
  }
}

export function inquiryStatusTone(status: string): "neutral" | "warn" | "ok" | "info" | "danger" {
  switch (status) {
    case "new":
      return "warn";
    case "in-review":
    case "quoted":
      return "info";
    case "completed":
    case "closed":
      return "ok";
    default:
      return "neutral";
  }
}
