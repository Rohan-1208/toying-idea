import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { formatINR } from "../lib/format";
import { formatLineOptions } from "../lib/product-details";

export function CartDrawer() {
  const { lines, isOpen, setOpen, setQty, remove, subtotal, count } = useCart();

  return (
    <>
      <div
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-50 bg-scrim backdrop-blur-sm transition-opacity ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-clay bg-elevated text-ink shadow-2xl transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <h3 className="font-card text-2xl font-semibold tracking-wide">
            Your cart {count > 0 && <span className="text-muted">({count})</span>}
          </h3>
          <button onClick={() => setOpen(false)} className="text-muted hover:text-ink" aria-label="Close">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="text-muted">Your cart is empty.</p>
            <Link
              to="/shop"
              onClick={() => setOpen(false)}
              className="rounded-full bg-clay px-6 py-3 text-sm font-semibold text-[#1f1a17] hover:bg-clay-deep"
            >
              Browse the collection
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              {lines.map((l) => (
                <div key={l.key} className="flex gap-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-ink/5">
                    {l.image ? (
                      <img src={l.image} alt={l.name} width={80} height={80} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-card text-xl text-muted">
                        {l.name[0]}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between gap-2">
                      <Link
                        to={`/product/${l.slug}`}
                        onClick={() => setOpen(false)}
                        className="line-clamp-2 min-w-0 font-medium text-ink hover:text-clay"
                      >
                        {l.name}
                      </Link>
                      <button onClick={() => remove(l.key)} className="text-muted hover:text-clay" aria-label="Remove">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M3 6h18M19 6l-1 14H6L5 6m5 0V4h4v2" />
                        </svg>
                      </button>
                    </div>
                    {formatLineOptions(l.options) && <p className="text-xs text-muted">{formatLineOptions(l.options)}</p>}
                    <div className="mt-auto flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-line">
                        <button onClick={() => setQty(l.key, l.qty - 1)} className="px-3 py-1 text-muted hover:text-ink">
                          −
                        </button>
                        <span className="w-6 text-center text-sm font-semibold">{l.qty}</span>
                        <button onClick={() => setQty(l.key, l.qty + 1)} className="px-3 py-1 text-muted hover:text-ink">
                          +
                        </button>
                      </div>
                      <span className="font-semibold text-ink">{formatINR(l.price * l.qty)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-line px-6 py-5">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-muted">Subtotal</span>
                <span className="font-card text-xl font-semibold text-ink">{formatINR(subtotal)}</span>
              </div>
              <p className="mb-4 text-xs text-muted">
                {subtotal >= 1500 ? "Free shipping unlocked." : "Free shipping over ₹1,500."}
              </p>
              <Link
                to="/checkout"
                onClick={() => setOpen(false)}
                className="block w-full rounded-full bg-clay py-3.5 text-center text-sm font-semibold text-[#1f1a17] transition-colors hover:bg-clay-deep"
              >
                Checkout
              </Link>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
