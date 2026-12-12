import { Link } from "react-router-dom";

type ButtonProps = {
  variant?: "primary" | "secondary" | "ghost" | "dark";
  size?: "sm" | "md" | "lg";
  to?: string;
  href?: string;
  className?: string;
  target?: string;
  rel?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>;

const VARIANTS: Record<string, string> = {
  primary: "bg-clay text-[#1f1a17] hover:bg-clay-deep",
  secondary: "border border-line bg-elevated text-ink hover:bg-ink/5",
  ghost: "text-muted hover:text-ink",
  dark: "bg-ink text-cream hover:opacity-90",
};
const SIZES: Record<string, string> = {
  sm: "px-4 py-2 text-sm",
  md: "px-6 py-3 text-sm",
  lg: "px-8 py-4 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  to,
  href,
  className = "",
  target,
  rel,
  children,
  ...rest
}: ButtonProps) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-wide transition-colors disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
  if (to) return <Link to={to} className={cls}>{children}</Link>;
  if (href)
    return (
      <a href={href} className={cls} target={target} rel={rel}>
        {children}
      </a>
    );
  return (
    <button className={cls} {...rest}>
      {children}
    </button>
  );
}

const BADGE_COLORS: Record<string, string> = {
  premium: "bg-ink text-cream",
  limited: "bg-clay text-[#1f1a17]",
  trending: "bg-teal text-ink",
  fun: "bg-gold text-ink",
  new: "bg-teal-deep text-white",
};

export function Badge({ children }: { children: string }) {
  const cls = BADGE_COLORS[children.toLowerCase()] || "bg-ink/10 text-ink";
  return (
    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${cls}`}>
      {children}
    </span>
  );
}

export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-clay ${className}`}>
      <span className="h-[6px] w-[6px] rounded-full bg-clay" />
      {children}
    </span>
  );
}

const fieldLabel = "mb-1.5 block text-sm font-medium text-muted";
const fieldControl =
  "w-full rounded-2xl border border-line bg-elevated px-4 py-3 text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-clay";

export function Input({ label, className = "", ...rest }: { label?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      {label && <span className={fieldLabel}>{label}</span>}
      <input className={`${fieldControl} ${className}`} {...rest} />
    </label>
  );
}

export function Textarea({ label, className = "", ...rest }: { label?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className="block">
      {label && <span className={fieldLabel}>{label}</span>}
      <textarea className={`${fieldControl} ${className}`} {...rest} />
    </label>
  );
}

export function Select({ label, className = "", children, ...rest }: { label?: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="block">
      {label && <span className={fieldLabel}>{label}</span>}
      <select className={`${fieldControl} ${className}`} {...rest}>
        {children}
      </select>
    </label>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-block h-4 w-4 animate-spin-slow rounded-sm bg-clay ${className}`} aria-label="Loading" />
  );
}
