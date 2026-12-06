import { NavLink, Outlet, Navigate, Link } from "react-router-dom";
import { useAdminAuth } from "../../context/AdminAuth";
import { Spinner } from "../../components/ui";

const STORE = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/orders", label: "Orders", end: false },
  { to: "/admin/customers", label: "Customers", end: false },
  { to: "/admin/inbox", label: "Inbox", end: false },
  { to: "/admin/products", label: "Products", end: false },
  { to: "/admin/catalogue", label: "Catalogue", end: false },
];

const WORKSHOP = [
  { to: "/admin/jobs", label: "Job board", end: false },
  { to: "/admin/calculator", label: "Price calculator", end: false },
  { to: "/admin/materials", label: "Materials", end: false },
  { to: "/admin/printers", label: "Printers", end: false },
  { to: "/admin/expenses", label: "Expenses", end: false },
  { to: "/admin/finances", label: "Finances", end: false },
  { to: "/admin/forecast", label: "Forecast", end: false },
  { to: "/admin/workshop-settings", label: "Workshop settings", end: false },
];

const NAV = [...STORE, ...WORKSHOP];

export default function AdminLayout() {
  const { admin, loading, logout } = useAdminAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f4f0]">
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  return (
    <div className="flex min-h-screen bg-[#f5f4f0] text-ink dark:bg-[#0c0c0c]">
      <aside className="hidden w-56 shrink-0 flex-col border-r border-black/8 bg-[#fafaf7] print:hidden dark:border-white/10 dark:bg-[#111] md:sticky md:top-0 md:flex md:h-screen">
        <div className="px-4 pb-2 pt-5">
          <Link to="/admin" className="block">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Studio</p>
            <p className="mt-0.5 text-sm font-semibold tracking-tight text-ink">Toying Idea</p>
          </Link>
        </div>
        <nav className="mt-4 flex flex-1 flex-col gap-0.5 overflow-y-auto px-2 pb-4">
          <p className="px-3 pb-1 pt-2 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Store</p>
          {STORE.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? "bg-ink font-medium text-cream-50"
                    : "text-ink/65 hover:bg-black/5 hover:text-ink dark:hover:bg-white/5"
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
          <p className="px-3 pb-1 pt-4 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Workshop</p>
          {WORKSHOP.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? "bg-ink font-medium text-cream-50"
                    : "text-ink/65 hover:bg-black/5 hover:text-ink dark:hover:bg-white/5"
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-black/8 px-4 py-4 dark:border-white/10">
          <p className="truncate text-xs text-muted">{admin.email}</p>
          <div className="mt-2 flex items-center gap-3">
            <Link to="/" className="text-xs font-medium text-muted hover:text-ink">
              Storefront
            </Link>
            <button type="button" onClick={logout} className="text-xs font-medium text-muted hover:text-ink">
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-black/8 bg-[#fafaf7] px-4 py-3 print:hidden dark:border-white/10 dark:bg-[#111] md:hidden">
          <span className="text-sm font-semibold text-ink">Toying Idea</span>
          <button type="button" onClick={logout} className="text-sm text-muted">
            Sign out
          </button>
        </header>
        <div className="flex gap-1 overflow-x-auto border-b border-black/8 bg-[#fafaf7] px-3 py-2 print:hidden dark:border-white/10 dark:bg-[#111] md:hidden">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${
                  isActive ? "bg-ink text-cream-50" : "text-ink/60"
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </div>
        <main className="flex-1 overflow-auto px-4 py-5 md:px-8 md:py-7 print:overflow-visible print:p-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
