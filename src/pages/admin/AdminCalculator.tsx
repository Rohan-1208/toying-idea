import { useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api";
import type { Product } from "../../lib/types";
import { suggestPrice } from "../../lib/quote";
import { formatINR } from "../../lib/format";
import { AdminButton, AdminInput, AdminSelect, PageHeader, Panel } from "./ui";

export default function AdminCalculator() {
  const [products, setProducts] = useState<Product[]>([]);
  const [slug, setSlug] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [materialCost, setMaterialCost] = useState("");
  const [printHours, setPrintHours] = useState("");
  const [laborRate, setLaborRate] = useState("50");
  const [failureRate, setFailureRate] = useState("10");
  const [platformFee, setPlatformFee] = useState("");
  const [shipping, setShipping] = useState("");
  const [discount, setDiscount] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Promise.all([api.products.list(), api.workshop.settings.get()])
      .then(([catalog, settings]) => {
        setProducts(catalog.items);
        setLaborRate(String(settings.settings.laborRate ?? 50));
        setFailureRate(String(settings.settings.failureRate ?? 10));
      })
      .catch(() => undefined);
  }, []);

  const quote = useMemo(() => {
    if (!ready) return null;
    return suggestPrice({
      quantity: Number(quantity) || 1,
      materialCost: Number(materialCost) || 0,
      printHours: Number(printHours) || 0,
      laborRate: Number(laborRate) || 0,
      failureRate: Number(failureRate) || 0,
      platformFee: Number(platformFee) || 0,
      shipping: Number(shipping) || 0,
      discount: Number(discount) || 0,
    });
  }, [ready, quantity, materialCost, printHours, laborRate, failureRate, platformFee, shipping, discount]);

  const product = products.find((item) => item.slug === slug);

  return (
    <div>
      <PageHeader title="Price calculator" description="Suggested price from material, machine time, failure allowance, and fees." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="p-4">
          <h2 className="text-sm font-semibold text-ink">Quote inputs</h2>
          <form
            className="mt-4 grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              setReady(true);
            }}
          >
            <AdminSelect label="Product" value={slug} onChange={(e) => setSlug(e.target.value)} className="sm:col-span-2">
              <option value="">Custom / no catalog</option>
              {products.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </AdminSelect>
            <AdminInput label="Quantity" inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
            <AdminInput label="Material cost (INR)" inputMode="decimal" value={materialCost} onChange={(e) => setMaterialCost(e.target.value)} />
            <AdminInput label="Print time (hrs)" inputMode="decimal" value={printHours} onChange={(e) => setPrintHours(e.target.value)} />
            <AdminInput label="Labor rate (INR/hr)" inputMode="decimal" value={laborRate} onChange={(e) => setLaborRate(e.target.value)} />
            <AdminInput label="Failure rate (%)" inputMode="decimal" value={failureRate} onChange={(e) => setFailureRate(e.target.value)} />
            <AdminInput label="Platform fee (INR)" inputMode="decimal" value={platformFee} onChange={(e) => setPlatformFee(e.target.value)} />
            <AdminInput label="Shipping charged (INR)" inputMode="decimal" value={shipping} onChange={(e) => setShipping(e.target.value)} />
            <AdminInput label="Discount (INR)" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} />
            <div className="sm:col-span-2">
              <AdminButton type="submit">Calculate price</AdminButton>
            </div>
          </form>
        </Panel>
        <Panel className="p-4">
          <h2 className="text-sm font-semibold text-ink">Suggested price</h2>
          {quote ? (
            <div className="mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted">Unit price</p>
                  <p className="mt-1 text-3xl font-semibold text-emerald-700">{formatINR(quote.unit)}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted">Total quote</p>
                  <p className="mt-1 text-3xl font-semibold text-emerald-700">{formatINR(quote.total)}</p>
                </div>
              </div>
              <dl className="mt-5 space-y-1.5 text-sm text-muted">
                <div className="flex justify-between">
                  <dt>Material + labor</dt>
                  <dd>{formatINR(quote.base)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Failure allowance</dt>
                  <dd>{formatINR(quote.failure)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Quantity</dt>
                  <dd>{quote.quantity}</dd>
                </div>
                {product ? (
                  <div className="flex justify-between">
                    <dt>Catalog price · {product.name}</dt>
                    <dd>{formatINR(product.price)}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          ) : (
            <p className="mt-6 rounded-lg bg-amber-50 px-3 py-3 text-sm text-amber-900">Enter quote inputs to calculate a suggested price.</p>
          )}
        </Panel>
      </div>
    </div>
  );
}
