import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { CartDrawer } from "./CartDrawer";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-cream text-ink">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="bg-wash-mix">
      <div className="mx-auto max-w-7xl px-4 pb-2 pt-8 sm:px-5 sm:pt-10 md:px-8 md:pt-14">
        {eyebrow && (
          <p className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-clay">
            {eyebrow}
            <span className="h-0.5 w-10 bg-clay" aria-hidden />
          </p>
        )}
        <h1 className="mt-4 max-w-3xl font-card text-[2.5rem] font-semibold leading-[0.95] tracking-[0.02em] text-ink sm:text-5xl md:text-6xl">
          {title}
        </h1>
        {subtitle && <p className="mt-4 max-w-xl text-base leading-relaxed text-muted md:text-lg">{subtitle}</p>}
      </div>
    </div>
  );
}
