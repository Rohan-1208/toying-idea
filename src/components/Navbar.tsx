import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { BrandLogo } from "./BrandLogo";
import { SearchDialog } from "./SearchDialog";
import { ThemeToggle } from "./ThemeToggle";

const LINKS = [
  { to: "/shop", label: "Shop" },
  { to: "/collections", label: "Collections" },
  { to: "/pyot", label: "Custom orders" },
];

export function Navbar() {
  const { count, setOpen } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  const mobileMenu =
    menu &&
    createPortal(
      <div className="fixed inset-0 z-[100] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
        <button
          type="button"
          className="absolute inset-0 bg-black/45"
          aria-label="Close menu"
          onClick={() => setMenu(false)}
        />
        <div className="absolute inset-y-0 right-0 flex h-full w-[min(100%,20rem)] flex-col border-l border-line bg-cream text-ink shadow-2xl">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <span className="font-display text-xl font-semibold text-ink">Menu</span>
            <button type="button" onClick={() => setMenu(false)} className="text-sm font-medium text-muted hover:text-ink">
              Close
            </button>
          </div>
          <nav className="grid flex-1 content-start gap-0 overflow-y-auto px-5 pb-8" aria-label="Mobile">
            {LINKS.map((l) => (
              <NavLink
                key={l.label}
                to={l.to}
                onClick={() => setMenu(false)}
                className="border-b border-line py-4 font-display text-xl font-medium text-ink"
              >
                {l.label}
              </NavLink>
            ))}
            <Link to="/contact" onClick={() => setMenu(false)} className="border-b border-line py-4 font-display text-xl font-medium text-ink">
              Contact
            </Link>
            <Link to="/track" onClick={() => setMenu(false)} className="border-b border-line py-4 font-display text-xl font-medium text-ink">
              Track an order
            </Link>
            <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
              <span className="text-sm text-muted">Appearance</span>
              <ThemeToggle />
            </div>
          </nav>
        </div>
      </div>,
      document.body
    );

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,box-shadow] duration-300 ${
        scrolled ? "bg-cream/92 shadow-[0_6px_20px_-12px_rgba(31,26,23,0.25)] backdrop-blur-md" : "bg-cream"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:h-[4.5rem] sm:px-5 md:px-8">
        <BrandLogo to="/" size="md" className="min-w-0" wordmarkClassName="text-ink" />

        <nav className="hidden items-center gap-1 rounded-full bg-cream-200 p-1 lg:flex" aria-label="Primary">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === "/shop"}
              className={({ isActive }) =>
                `rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  isActive ? "bg-elevated text-clay shadow-sm" : "text-muted hover:text-ink"
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <ThemeToggle className="hidden sm:grid" />
          <button
            type="button"
            onClick={() => setSearch(true)}
            className="grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-ink/5"
            aria-label="Search products"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex h-10 items-center gap-2 rounded-full bg-ink pl-3 pr-3.5 text-sm font-semibold text-cream transition-transform hover:-translate-y-px active:translate-y-0"
            aria-label={count > 0 ? `Bag, ${count} items` : "Bag"}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M6 8h12l-1 12H7L6 8Z" strokeLinejoin="round" />
              <path d="M9 8V7a3 3 0 0 1 6 0v1" strokeLinecap="round" />
            </svg>
            <span className="tabular-nums">{count > 9 ? "9+" : count}</span>
          </button>
          <button
            type="button"
            className="ml-0.5 grid h-10 w-10 place-items-center rounded-full bg-cream-200 text-ink lg:hidden"
            onClick={() => setMenu(true)}
            aria-label="Open menu"
            aria-expanded={menu}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>

      {mobileMenu}

      <SearchDialog open={search} onClose={() => setSearch(false)} />
    </header>
  );
}
