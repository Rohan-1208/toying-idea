import { Link } from "react-router-dom";
import { BrandLogo } from "./BrandLogo";
import { CATALOG_CATEGORIES } from "../lib/categories";
import { SITE, mailtoHref, whatsappHref } from "../lib/site";

function IconLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target={href.startsWith("mailto:") ? undefined : "_blank"}
      rel={href.startsWith("mailto:") ? undefined : "noreferrer"}
      aria-label={label}
      title={label}
      className="grid h-10 w-10 place-items-center rounded-full border border-line text-ink transition-colors hover:border-clay hover:text-clay"
    >
      {children}
    </a>
  );
}

export function Footer() {
  const wa = whatsappHref();

  return (
    <footer className="mt-20 border-t-[3px] border-clay bg-elevated text-ink">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:gap-12 sm:px-5 sm:py-16 md:grid-cols-[1.4fr_1fr_1fr] md:px-8">
        <div>
          <BrandLogo to="/" size="md" wordmarkClassName="text-ink" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted">
            Small objects with a lot of personality. Pick one off the shelf of ideas, or tell us the thing you wish existed. Made in{" "}
            {SITE.madeIn}.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <IconLink href={mailtoHref()} label={`Email ${SITE.email}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 7 9-7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </IconLink>
            <IconLink href={SITE.instagramUrl} label={`Instagram ${SITE.instagramHandle}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
            </IconLink>
            <IconLink href={SITE.linkedinUrl} label="LinkedIn Toying Idea">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M6.94 8.5H3.75V20h3.19V8.5ZM5.34 7.1a1.85 1.85 0 1 0 0-3.7 1.85 1.85 0 0 0 0 3.7ZM20.25 20h-3.18v-5.6c0-1.34-.48-2.25-1.68-2.25-.92 0-1.46.62-1.7 1.22-.09.21-.11.5-.11.8V20H10.4s.04-9.76 0-10.77h3.18v1.53c.42-.65 1.18-1.58 2.88-1.58 2.1 0 3.79 1.37 3.79 4.32V20Z" />
              </svg>
            </IconLink>
            {wa ? (
              <IconLink href={wa} label="WhatsApp us">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M12.04 2C6.58 2 2.15 6.37 2.15 11.75c0 1.95.52 3.78 1.43 5.36L2 22l5.05-1.52a10.1 10.1 0 0 0 4.99 1.27h.01c5.46 0 9.89-4.37 9.89-9.75S17.5 2 12.04 2Zm5.76 13.95c-.24.67-1.39 1.23-1.92 1.31-.49.07-1.11.1-1.79-.11-.41-.13-.94-.31-1.62-.6-2.85-1.23-4.71-4.1-4.85-4.29-.14-.19-1.15-1.53-1.15-2.92 0-1.39.73-2.07.99-2.35.26-.28.57-.35.76-.35h.55c.17 0 .41-.07.64.49.24.58.82 2 .89 2.14.07.14.12.31.02.5-.1.19-.14.31-.28.48-.14.17-.29.37-.42.5-.14.14-.28.29-.12.56.16.28.7 1.15 1.5 1.86 1.03.92 1.9 1.2 2.17 1.34.27.14.43.12.59-.07.16-.19.68-.79.86-1.06.18-.28.36-.23.61-.14.24.1 1.55.73 1.81.86.27.14.45.2.51.31.07.11.07.64-.17 1.31Z" />
                </svg>
              </IconLink>
            ) : null}
          </div>
        </div>

        <div>
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-clay">Shop</h2>
          <ul className="mt-4 space-y-2.5">
            <li>
              <Link to="/shop" className="text-sm text-muted hover:text-ink">
                All products
              </Link>
            </li>
            {CATALOG_CATEGORIES.map((c) => (
              <li key={c.id}>
                <Link to={c.href} className="text-sm text-muted hover:text-ink">
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-clay">Studio</h2>
          <ul className="mt-4 space-y-2.5">
            <li>
              <Link to="/pyot" className="text-sm text-muted hover:text-ink">
                Custom orders
              </Link>
            </li>
            <li>
              <Link to="/about" className="text-sm text-muted hover:text-ink">
                Our story
              </Link>
            </li>
            <li>
              <Link to="/contact" className="text-sm text-muted hover:text-ink">
                Contact
              </Link>
            </li>
            <li>
              <Link to="/track" className="text-sm text-muted hover:text-ink">
                Track an order
              </Link>
            </li>
            <li>
              <Link to="/careers" className="text-sm text-muted hover:text-ink">
                Careers
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl px-5 py-5 text-xs text-muted md:px-8">
          <span>
            © {new Date().getFullYear()} {SITE.name}
          </span>
        </div>
      </div>
    </footer>
  );
}
