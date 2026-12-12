import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-start px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Search products">
      <button type="button" className="absolute inset-0 bg-scrim backdrop-blur-sm" aria-label="Close search" onClick={onClose} />
      <form
        className="relative w-full max-w-xl rounded-2xl border border-clay/40 bg-elevated p-4 shadow-2xl shadow-clay/10"
        onSubmit={(e) => {
          e.preventDefault();
          const query = q.trim();
          onClose();
          navigate(query ? `/shop?q=${encodeURIComponent(query)}` : "/shop");
        }}
      >
        <label htmlFor="site-search" className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">
          Search the collection
        </label>
        <input
          id="site-search"
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Name, collection, or idea"
          className="mt-3 w-full border-b border-line bg-transparent pb-3 text-lg text-ink outline-none placeholder:text-muted/60 focus:border-clay"
        />
        <div className="mt-4 flex items-center justify-between text-xs text-muted">
          <span>Enter to search · Esc to close</span>
          <button type="submit" className="rounded-full bg-clay px-4 py-2 text-sm font-semibold text-[#1f1a17] hover:bg-clay-deep">
            Search
          </button>
        </div>
      </form>
    </div>
  );
}
