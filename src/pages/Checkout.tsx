import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { api } from "../lib/api";
import { formatINR } from "../lib/format";
import { formatLineOptions } from "../lib/product-details";
import { INDIAN_STATES, validateCheckoutForm, type CheckoutFormData } from "../lib/checkout-form";
import { saveLastOrder } from "../lib/last-order";
import { AddressAutocomplete } from "../components/AddressAutocomplete";
import { Button, Input, Select, Spinner, Textarea } from "../components/ui";
import { PageHeader } from "../components/Layout";
import type { ParsedIndianAddress } from "../lib/google-maps";
import type { Order } from "../lib/types";

const EMPTY: CheckoutFormData = {
  name: "",
  email: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  pincode: "",
  paymentMethod: "cod",
  notes: "",
};

export default function Checkout() {
  const { lines, subtotal, clear } = useCart();
  const navigate = useNavigate();
  const [form, setForm] = useState<CheckoutFormData>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const shipping = subtotal >= 1500 || subtotal === 0 ? 0 : 99;
  const total = subtotal + shipping;

  const set = (key: keyof CheckoutFormData) => (e: { target: { value: string } }) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const applyAddress = (address: ParsedIndianAddress) => {
    setForm((prev) => ({
      ...prev,
      line1: address.line1 || prev.line1,
      line2: address.line2 || prev.line2,
      city: address.city || prev.city,
      state: address.state || prev.state,
      pincode: address.pincode || prev.pincode,
    }));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const invalid = validateCheckoutForm(form);
    if (invalid) {
      setError(invalid);
      return;
    }
    setSubmitting(true);
    try {
      const { order } = await api.orders.create({
        customer: { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() },
        shippingAddress: {
          line1: form.line1.trim(),
          line2: form.line2.trim(),
          city: form.city.trim(),
          state: form.state,
          pincode: form.pincode.trim(),
          country: "India",
        },
        items: lines.map((l) => ({
          productId: l.productId,
          slug: l.slug,
          qty: l.qty,
          options: l.options,
        })),
        paymentMethod: "cod",
        notes: form.notes.trim(),
      });

      const receipt: Order = {
        ...order,
        customer: order.customer ?? {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
        },
        shippingAddress: order.shippingAddress ?? {
          line1: form.line1.trim(),
          line2: form.line2.trim(),
          city: form.city.trim(),
          state: form.state,
          pincode: form.pincode.trim(),
          country: "India",
        },
        items:
          order.items?.length > 0
            ? order.items
            : lines.map((l) => ({
                productId: l.productId,
                slug: l.slug,
                name: l.name,
                price: l.price,
                qty: l.qty,
                image: l.image,
                options: l.options,
              })),
        subtotal: order.subtotal ?? subtotal,
        shipping: order.shipping ?? shipping,
        total: order.total ?? subtotal + shipping,
      };
      saveLastOrder(receipt);

      clear();
      navigate(
        `/order-confirmed?order=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(form.email.trim())}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place order. Please try again.");
      setSubmitting(false);
    }
  };

  if (!lines.length && !submitting) {
    return (
      <div className="mx-auto max-w-lg px-5 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-ink">Your cart is empty</h1>
        <p className="mt-3 text-muted">Add something from the shop to continue.</p>
        <Button to="/shop" className="mt-8">
          Browse shop
        </Button>
      </div>
    );
  }

  return (
    <div className="pb-28 md:pb-16">
      <PageHeader
        eyebrow="Checkout"
        title="Cash on delivery"
        subtitle="Pay when your print arrives. Shipping ₹99 · free over ₹1,500. You’ll get an email with your order number."
      />

      <form onSubmit={onSubmit} className="mx-auto grid max-w-5xl gap-6 px-4 sm:px-5 md:grid-cols-[1.2fr_0.8fr] md:gap-8 md:px-8">
        <div className="space-y-4">
          <section className="space-y-4 rounded-3xl border border-line bg-elevated p-5 sm:p-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-clay-deep">Step 1</p>
              <h2 className="mt-1 font-display text-lg font-bold text-ink">Who should we contact?</h2>
              <p className="mt-1 text-sm text-muted">You’ll need the order number plus this email or phone to track later.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Full name" value={form.name} onChange={set("name")} autoComplete="name" required />
              <Input
                label="Email"
                type="email"
                value={form.email}
                onChange={set("email")}
                autoComplete="email"
                required
              />
            </div>
            <Input
              label="Mobile"
              type="tel"
              value={form.phone}
              onChange={set("phone")}
              autoComplete="tel"
              placeholder="10-digit Indian number"
              required
            />
          </section>

          <section className="space-y-4 rounded-3xl border border-line bg-elevated p-5 sm:p-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-clay-deep">Step 2</p>
              <h2 className="mt-1 font-display text-lg font-bold text-ink">Where should it go?</h2>
              <p className="mt-1 text-sm text-muted">Search with Google Maps, then tweak any field if needed.</p>
            </div>
            <AddressAutocomplete onSelect={applyAddress} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="PIN code"
                value={form.pincode}
                onChange={set("pincode")}
                autoComplete="postal-code"
                required
              />
              <Input label="City" value={form.city} onChange={set("city")} autoComplete="address-level2" required />
            </div>
            <Input label="Address line 1" value={form.line1} onChange={set("line1")} autoComplete="address-line1" required />
            <Input label="Address line 2 (optional)" value={form.line2} onChange={set("line2")} autoComplete="address-line2" />
            <Select label="State" value={form.state} onChange={set("state")} required>
              <option value="">Select state</option>
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <Textarea label="Notes for us (optional)" rows={3} value={form.notes} onChange={set("notes")} />
          </section>

          <p className="rounded-2xl border border-line bg-ink/5 px-4 py-3 text-sm text-muted">
            <strong className="text-ink">Payment:</strong> cash on delivery. Pay the courier when the print arrives. No online card charge.
          </p>
        </div>

        <aside className="h-fit rounded-3xl border border-clay/30 bg-elevated p-5 sm:p-6 md:sticky md:top-24">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-clay-deep">Step 3</p>
          <h2 className="mt-1 font-display text-lg font-bold text-ink">Confirm & place</h2>
          <ul className="mt-4 divide-y divide-line">
            {lines.map((l) => (
              <li key={l.key} className="flex gap-4 py-3">
                {l.image ? (
                  <img src={l.image} alt="" width={56} height={56} loading="lazy" decoding="async" className="h-14 w-14 rounded-xl object-cover" />
                ) : (
                  <div className="h-14 w-14 rounded-xl bg-ink/5" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink">{l.name}</p>
                  {formatLineOptions(l.options) ? <p className="text-xs text-muted">{formatLineOptions(l.options)}</p> : null}
                  <p className="text-sm text-muted">Qty {l.qty}</p>
                </div>
                <p className="font-medium text-ink">{formatINR(l.price * l.qty)}</p>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Shipping</span>
              <span>{shipping === 0 ? "Free" : formatINR(shipping)}</span>
            </div>
            <div className="flex justify-between border-t border-line pt-3 font-display text-lg font-bold text-ink">
              <span>Total (COD)</span>
              <span>{formatINR(total)}</span>
            </div>
          </div>

          {error && <p className="mt-4 rounded-xl bg-clay/10 px-4 py-3 text-sm text-clay-deep">{error}</p>}

          <Button className="mt-6 w-full" disabled={submitting || !lines.length} type="submit">
            {submitting ? (
              <span className="inline-flex items-center gap-2">
                <Spinner className="h-4 w-4" /> Placing order…
              </span>
            ) : (
              `Place COD order · ${formatINR(total)}`
            )}
          </Button>

          <ul className="mt-4 space-y-1.5 text-xs leading-relaxed text-muted">
            <li>Confirmation email goes to the address above.</li>
            <li>Track later with order number + email or phone.</li>
            <li>
              <Link to="/cart" className="underline hover:text-ink">
                Edit cart
              </Link>
            </li>
          </ul>
        </aside>
      </form>
    </div>
  );
}
