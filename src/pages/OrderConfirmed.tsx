import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { formatINR } from "../lib/format";
import { formatLineOptions } from "../lib/product-details";
import { readLastOrder } from "../lib/last-order";
import { SITE, whatsappHref } from "../lib/site";
import type { Order } from "../lib/types";

function addressLines(order: Order) {
  const a = order.shippingAddress;
  if (!a) return [];
  return [
    a.line1,
    a.line2,
    [a.city, a.state, a.pincode].filter(Boolean).join(", "),
    a.country || "India",
  ].filter(Boolean) as string[];
}

function Panel({
  children,
  className = "",
  glow = "warm",
}: {
  children: React.ReactNode;
  className?: string;
  glow?: "warm" | "cool";
}) {
  return (
    <section className={`ti-panel ${className}`}>
      <div
        className={`ti-panel-glow ${glow === "cool" ? "opacity-[0.45]" : ""}`}
        aria-hidden
        style={
          glow === "cool"
            ? {
                background: `
                  radial-gradient(ellipse 60% 50% at 50% 45%, rgba(255,107,33,0.35) 0%, transparent 65%),
                  radial-gradient(ellipse 40% 35% at 25% 60%, rgba(255,213,46,0.25) 0%, transparent 55%),
                  radial-gradient(ellipse 40% 35% at 75% 40%, rgba(40,198,216,0.3) 0%, transparent 55%)
                `,
              }
            : undefined
        }
      />
      {children}
    </section>
  );
}

export default function OrderConfirmed() {
  const [params] = useSearchParams();
  const orderParam = params.get("order") || "";
  const emailParam = params.get("email") || "";

  const order = useMemo(() => readLastOrder(), []);

  const orderNumber = order?.orderNumber || orderParam;
  const email = order?.customer?.email || emailParam;
  const name = order?.customer?.name || "";
  const phone = order?.customer?.phone || "";
  const trackHref =
    orderNumber && email
      ? `/track?order=${encodeURIComponent(orderNumber)}&email=${encodeURIComponent(email)}`
      : orderNumber && phone
        ? `/track?order=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`
        : "/track";

  return (
    <div className="pb-16 text-ink">
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-6 sm:space-y-5 sm:px-5 md:py-10">
        {/* 1 — Compact thank-you */}
        <Panel className="px-5 py-6 text-center sm:px-8 sm:py-7">
          <div className="relative flex flex-col items-center gap-1 sm:flex-row sm:justify-between sm:gap-4 sm:text-left">
            <div>
              <p className="font-card text-3xl font-semibold tracking-[0.06em] sm:text-4xl">THANK YOU</p>
              <p className="mt-1 font-card text-xs uppercase tracking-[0.28em] text-muted">
                For your purchase{name ? ` · ${name}` : ""}
              </p>
            </div>
            {orderNumber ? (
              <p className="mt-2 font-display text-sm font-medium tracking-wide text-clay sm:mt-0">{orderNumber}</p>
            ) : null}
          </div>
        </Panel>

        {/* 2 — Order details */}
        <Panel className="px-5 py-6 sm:px-8 sm:py-8">
          <div className="relative">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-clay">Your order</p>
                <p className="mt-2 font-card text-3xl font-semibold tracking-wide sm:text-4xl">
                  {orderNumber || "Confirmed"}
                </p>
                <p className="mt-2 text-sm text-muted">Cash on delivery · confirmation emailed</p>
              </div>
              {order ? (
                <div className="text-right">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-clay">Total due on delivery</p>
                  <p className="mt-2 font-card text-3xl font-semibold text-clay sm:text-4xl">{formatINR(order.total)}</p>
                </div>
              ) : null}
            </div>

            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              <div>
                <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-clay">Deliver to</h2>
                {name || phone || email || (order && addressLines(order).length) ? (
                  <div className="mt-2 space-y-1 text-sm leading-relaxed text-muted">
                    {name ? <p className="font-semibold text-ink">{name}</p> : null}
                    {phone ? <p>{phone}</p> : null}
                    {email ? <p className="break-all">{email}</p> : null}
                    {order
                      ? addressLines(order).map((line) => (
                          <p key={line}>{line}</p>
                        ))
                      : null}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted">Details were sent to your email.</p>
                )}
              </div>
              <div>
                <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-clay">Track later with</h2>
                <ul className="mt-2 space-y-1 text-sm text-muted">
                  <li>Order number{orderNumber ? `: ${orderNumber}` : ""}</li>
                  <li>Email or phone from checkout</li>
                </ul>
              </div>
            </div>

            {order?.items?.length ? (
              <div className="mt-8 border-t border-line pt-6">
                <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-clay">Things ordered</h2>
                <ul className="mt-4 divide-y divide-line">
                  {order.items.map((item, i) => (
                    <li key={`${item.slug || item.name}-${i}`} className="flex gap-4 py-3">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt=""
                          className="h-16 w-16 rounded-xl border border-line object-cover"
                        />
                      ) : (
                        <div className="grid h-16 w-16 place-items-center rounded-xl border border-line bg-ink/5 font-card text-xl text-muted">
                          {item.name[0]}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-medium leading-snug text-ink">{item.name}</p>
                        {formatLineOptions({ ...item.options, variantLabel: "" }) ? (
                          <p className="mt-0.5 text-xs text-muted">{formatLineOptions({ ...item.options, variantLabel: "" })}</p>
                        ) : null}
                        <p className="mt-1 text-sm text-muted">Qty {item.qty}</p>
                      </div>
                      <p className="shrink-0 font-medium text-ink">{formatINR(item.price * item.qty)}</p>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
                  <div className="flex justify-between text-muted">
                    <span>Subtotal</span>
                    <span>{formatINR(order.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-muted">
                    <span>Shipping</span>
                    <span>{order.shipping === 0 ? "Free" : formatINR(order.shipping)}</span>
                  </div>
                  <div className="flex justify-between font-card text-xl font-semibold text-ink">
                    <span>Total (COD)</span>
                    <span className="text-clay">{formatINR(order.total)}</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-6 rounded-2xl border border-line bg-ink/5 px-4 py-3 text-sm text-muted">
                Full item details are in your confirmation email
                {email ? ` (${email})` : ""}.
              </p>
            )}

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={trackHref}
                className="inline-flex items-center justify-center rounded-full bg-clay px-6 py-3 text-sm font-semibold text-[#1f1a17] hover:bg-clay-deep"
              >
                Track order
              </Link>
              {orderNumber && whatsappHref() ? (
                <a
                  href={whatsappHref(`Hi Toying Idea, I just placed order ${orderNumber}. Please keep me posted here.`) || undefined}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center rounded-full bg-[#25D366] px-6 py-3 text-sm font-semibold text-[#08311a] hover:brightness-95"
                >
                  Get updates on WhatsApp
                </a>
              ) : null}
              <Link
                to="/shop"
                className="inline-flex items-center justify-center rounded-full border border-line bg-transparent px-6 py-3 text-sm font-semibold text-ink hover:border-clay/50 hover:bg-ink/5"
              >
                Continue shopping
              </Link>
            </div>

            <p className="mt-6 text-sm text-muted">
              Questions?{" "}
              <Link to="/contact" className="font-semibold text-clay underline decoration-clay/40 underline-offset-2">
                Contact us
              </Link>{" "}
              or write to {SITE.email}.
            </p>
          </div>
        </Panel>

        {/* 3 — Quote */}
        <Panel className="px-5 py-8 text-center sm:px-8 sm:py-9" glow="cool">
          <div className="relative mx-auto max-w-lg">
            <p className="font-card text-[clamp(1.25rem,4.5vw,1.75rem)] font-semibold leading-[1.25] tracking-[0.02em]">
              You weren’t made to be like everyone else. Why should your toys be?
            </p>
            <p className="mt-6 font-card text-xs tracking-[0.2em] text-muted sm:text-sm">
              {SITE.instagramHandle.toUpperCase()}
            </p>
            <p className="mt-1 font-card text-sm italic text-muted">“We make toys for the new generation”</p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
