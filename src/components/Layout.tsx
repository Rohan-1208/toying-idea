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
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="wave-b bg-tint-gold">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-8 sm:px-5 sm:pb-10 sm:pt-10 md:px-8 md:pt-14">
        <h1 className="max-w-3xl text-balance font-display text-[2.5rem] font-semibold leading-[1] tracking-[-0.02em] text-ink sm:text-5xl md:text-6xl">
          {title}
        </h1>
        {subtitle && <p className="mt-4 max-w-xl text-base leading-relaxed text-muted md:text-lg">{subtitle}</p>}
      </div>
    </div>
  );
}
