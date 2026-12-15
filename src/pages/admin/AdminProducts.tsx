import { useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api";
import type { Product } from "../../lib/types";
import { formatINR } from "../../lib/format";
import { ProductImage } from "../../components/ProductImage";
import { Spinner } from "../../components/ui";
import { CATALOG_CATEGORIES } from "../../lib/categories";
import { fieldsFromText, fieldsToText, specsFromText, specsToText } from "../../lib/product-details";
import {
  AdminButton,
  AdminInput,
  AdminSelect,
  AdminTextarea,
  DetailDrawer,
  EmptyState,
  PageHeader,
  Panel,
  StatusPill,
} from "./ui";

type FormState = {
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  price: string;
  compareAtPrice: string;
  category: string;
  collectionName: string;
  images: string;
  stock: string;
  active: boolean;
  featured: boolean;
  tagline: string;
  specs: string;
  customizations: string;
};

const emptyForm = (): FormState => ({
  name: "",
  slug: "",
  description: "",
  shortDescription: "",
  price: "",
  compareAtPrice: "",
  category: CATALOG_CATEGORIES[0]?.id || "",
  collectionName: CATALOG_CATEGORIES[0]?.collection || "",
  images: "",
  stock: "10",
  active: true,
  featured: false,
  tagline: "",
  specs: "",
  customizations: "",
});

function productToForm(p: Product): FormState {
  return {
    name: p.name || "",
    slug: p.slug || "",
    description: p.description || "",
    shortDescription: p.shortDescription || "",
    price: String(p.price ?? ""),
    compareAtPrice: p.compareAtPrice != null ? String(p.compareAtPrice) : "",
    category: p.category || p.collectionName || "",
    collectionName: p.collectionName || p.category || "",
    images: (p.images || []).join("\n"),
    stock: String(p.stock ?? 0),
    active: p.active !== false,
    featured: !!p.featured,
    tagline: p.tagline || "",
    specs: specsToText(p.specs),
    customizations: fieldsToText(p.customizations),
  };
}

function formToBody(form: FormState, prev?: Product | null): Partial<Product> {
  const images = form.images
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const price = Number(form.price);
  const compareAt = form.compareAtPrice.trim() ? Number(form.compareAtPrice) : null;
  const stock = Number(form.stock);
  return {
    name: form.name.trim(),
    slug: form.slug.trim() || undefined,
    description: form.description.trim(),
    shortDescription: form.shortDescription.trim(),
    tagline: form.tagline.trim(),
    price,
    compareAtPrice: compareAt != null && Number.isFinite(compareAt) ? compareAt : null,
    category: form.category,
    collectionName: form.collectionName || form.category,
    categories: form.category ? [form.category] : [],
    images,
    // Keep the small card thumbnail unless the lead photo changed.
    thumbnail: prev?.thumbnail && prev.images?.[0] === images[0] ? prev.thumbnail : images[0] || "",
    specs: specsFromText(form.specs),
    customizations: fieldsFromText(form.customizations, prev?.customizations),
    stock: Number.isFinite(stock) ? stock : 0,
    inStock: (Number.isFinite(stock) ? stock : 0) > 0,
    active: form.active,
    featured: form.featured,
  };
}

export default function AdminProducts() {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [saving, setSaving] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [fixMsg, setFixMsg] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  const reload = () => {
    setLoading(true);
    api.products
      .adminList({ limit: 100 })
      .then((res) => setItems(res.items))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load products"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    reload();
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return items;
    return items.filter(
      (p) =>
        p.name.toLowerCase().includes(needle) ||
        p.slug.toLowerCase().includes(needle) ||
        (p.category || "").toLowerCase().includes(needle)
    );
  }, [items, q]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setDrawerOpen(true);
    setError("");
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm(productToForm(p));
    setDrawerOpen(true);
    setError("");
  };

  const save = async () => {
    const body = formToBody(form, editing);
    if (!body.name) {
      setError("Name is required");
      return;
    }
    if (!Number.isFinite(body.price) || (body.price as number) < 0) {
      setError("Valid price is required");
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (editing?._id || editing?.slug) {
        const id = editing._id || editing.slug;
        const { product } = await api.products.adminUpdate(id, body);
        setItems((prev) => prev.map((p) => (p._id === product._id || p.slug === product.slug ? product : p)));
      } else {
        const { product } = await api.products.adminCreate(body);
        setItems((prev) => [product, ...prev]);
      }
      setDrawerOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: Product) => {
    if (!p._id && !p.slug) return;
    if (!window.confirm(`Delete “${p.name}”? This cannot be undone.`)) return;
    try {
      await api.products.adminDelete(p._id || p.slug);
      setItems((prev) => prev.filter((x) => x._id !== p._id));
      if (editing?._id === p._id) setDrawerOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed");
    }
  };

  const onFixCatalog = async () => {
    setFixing(true);
    setFixMsg("");
    try {
      const res = await api.products.adminFixCatalog();
      setFixMsg(`Fixed catalog — deactivated ${res.deactivated} mocks, updated ${res.updated} of ${res.total}.`);
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not fix catalog");
    } finally {
      setFixing(false);
    }
  };

  const shopifyImages = items.filter((p) =>
    [p.thumbnail, ...(p.images || [])].some((u) => /shopify\.com/i.test(u || ""))
  ).length;

  const onMirrorImages = async () => {
    setFixing(true);
    setFixMsg("");
    setError("");
    let moved = 0;
    const failed: string[] = [];
    try {
      for (;;) {
        const res = await api.products.adminMirrorImages();
        moved += res.migrated;
        failed.push(...res.failed);
        setFixMsg(`Moving images to Supabase… ${moved} products done, ${res.remaining} left.`);
        if (!res.remaining || !res.migrated) break;
      }
      setFixMsg(`Moved images for ${moved} products to Supabase Storage.`);
      if (failed.length) setError(`Could not move: ${failed.join("; ")}`);
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not move images");
    } finally {
      setFixing(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Products"
        description="Add, edit, or remove catalog listings."
        actions={
          <>
            <AdminButton variant="secondary" onClick={onFixCatalog} disabled={fixing}>
              {fixing ? "Fixing…" : "Fix categories"}
            </AdminButton>
            {shopifyImages > 0 ? (
              <AdminButton variant="secondary" onClick={onMirrorImages} disabled={fixing}>
                Move {shopifyImages} products' images off Shopify
              </AdminButton>
            ) : null}
            <AdminButton onClick={openCreate}>Add product</AdminButton>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, slug, category"
          className="w-full max-w-sm rounded-lg border border-line bg-elevated px-3 py-2 text-sm outline-none focus:border-ink/40"
        />
      </div>

      {fixMsg ? <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{fixMsg}</p> : null}
      {error && !drawerOpen ? <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner className="h-6 w-6" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No products" description="Add your first listing to start selling." />
      ) : (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line bg-cream-100/80 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((p) => (
                  <tr key={p._id || p.slug} className="hover:bg-cream-100/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 overflow-hidden rounded-lg bg-cream-200">
                          <ProductImage product={p} className="h-full w-full object-cover" rounded="rounded-lg" width={80} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">{p.name}</p>
                          <p className="truncate text-xs text-muted">{p.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted">{p.category || p.collectionName || "—"}</td>
                    <td className="px-4 py-3 font-medium">{formatINR(p.price)}</td>
                    <td className="px-4 py-3">{p.stock ?? 0}</td>
                    <td className="px-4 py-3">
                      <StatusPill tone={p.active === false ? "neutral" : "ok"}>
                        {p.active === false ? "Hidden" : "Active"}
                      </StatusPill>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <AdminButton variant="ghost" className="!px-2" onClick={() => openEdit(p)}>
                        Edit
                      </AdminButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <DetailDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? "Edit product" : "Add product"}
        widthClass="max-w-xl"
      >
        <div className="space-y-3">
          <AdminInput
            label="Name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
          />
          <AdminInput
            label="Slug"
            value={form.slug}
            onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
            placeholder="auto from name if empty"
          />
          <AdminInput
            label="Tagline"
            value={form.tagline}
            onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
          />
          <AdminTextarea
            label="Short description"
            rows={2}
            value={form.shortDescription}
            onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))}
          />
          <AdminTextarea
            label="Description"
            rows={4}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
          <AdminTextarea
            label="Specifications — one per line, “Label: value” (e.g. Dimensions: 8 × 5 cm)"
            rows={4}
            value={form.specs}
            onChange={(e) => setForm((f) => ({ ...f, specs: e.target.value }))}
            placeholder={"Includes: 1 figure\nDimensions: 8 × 5 cm\nFinish: Matte"}
          />
          <AdminTextarea
            label="Customer customization — one field per line: Label | text, long, link or choice | required/optional | choices"
            rows={4}
            value={form.customizations}
            onChange={(e) => setForm((f) => ({ ...f, customizations: e.target.value }))}
            placeholder={"Name to print | text | required\nFinish | choice | required | Gold, White, Black"}
          />
          <p className="-mt-2 text-xs text-muted">
            Leave empty for the default (colour preference). A “Notes for the maker” box is always added.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <AdminInput
              label="Price (₹)"
              type="number"
              min={0}
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
            />
            <AdminInput
              label="Compare at"
              type="number"
              min={0}
              value={form.compareAtPrice}
              onChange={(e) => setForm((f) => ({ ...f, compareAtPrice: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <AdminSelect
              label="Category"
              value={form.category}
              onChange={(e) => {
                const cat = CATALOG_CATEGORIES.find((c) => c.id === e.target.value);
                setForm((f) => ({
                  ...f,
                  category: e.target.value,
                  collectionName: cat?.collection || e.target.value,
                }));
              }}
            >
              {CATALOG_CATEGORIES.filter((c) => c.collection).map((c) => (
                <option key={c.id} value={c.collection || c.id}>
                  {c.label}
                </option>
              ))}
            </AdminSelect>
            <AdminInput
              label="Stock"
              type="number"
              min={0}
              value={form.stock}
              onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
            />
          </div>
          <AdminTextarea
            label="Image URLs (one per line)"
            rows={3}
            value={form.images}
            onChange={(e) => setForm((f) => ({ ...f, images: e.target.value }))}
            placeholder="https://…"
          />
          <div className="flex flex-wrap gap-4 pt-1 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
              />
              Active on storefront
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
              />
              Featured
            </label>
          </div>
          {error && drawerOpen ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
          <div className="flex flex-wrap gap-2 pt-2">
            <AdminButton onClick={save} disabled={saving}>
              {saving ? "Saving…" : editing ? "Save changes" : "Create product"}
            </AdminButton>
            {editing ? (
              <AdminButton variant="danger" onClick={() => remove(editing)}>
                Delete
              </AdminButton>
            ) : null}
          </div>
        </div>
      </DetailDrawer>
    </div>
  );
}
