import { useEffect, useMemo, useRef, useState } from "react";
import {
  AdminButton,
  AdminInput,
  EmptyState,
  PageHeader,
  Panel,
} from "./ui";
import {
  CATALOGUE_LOGO,
  CATALOGUE_SEED_ITEMS,
  DEFAULT_CATALOGUE_STATE,
  type CatalogueItem,
  type CatalogueState,
} from "./catalogueDefaults";

const STORAGE_KEY = "ti-stall-catalogue-v2";
const PER_PAGE = 9;

function loadState(): CatalogueState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CATALOGUE_STATE, items: [...CATALOGUE_SEED_ITEMS] };
    const parsed = JSON.parse(raw) as Partial<CatalogueState>;
    const items = Array.isArray(parsed.items) && parsed.items.length > 0 ? parsed.items : [...CATALOGUE_SEED_ITEMS];
    return {
      title: parsed.title || DEFAULT_CATALOGUE_STATE.title,
      subtitle: parsed.subtitle || DEFAULT_CATALOGUE_STATE.subtitle,
      footLeft: parsed.footLeft || DEFAULT_CATALOGUE_STATE.footLeft,
      footRight: parsed.footRight || DEFAULT_CATALOGUE_STATE.footRight,
      items,
    };
  } catch {
    return { ...DEFAULT_CATALOGUE_STATE, items: [...CATALOGUE_SEED_ITEMS] };
  }
}

function uid() {
  return `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function readImageAsDataUrl(file: File, maxEdge = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      img.onerror = () => reject(new Error("Invalid image"));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function chunk<T>(arr: T[], size: number): T[][] {
  if (arr.length === 0) return [[]];
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export default function AdminCatalogue() {
  const [state, setState] = useState<CatalogueState>(() => loadState());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftPrice, setDraftPrice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const replaceFor = useRef<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* quota */
    }
  }, [state]);

  const pages = useMemo(() => chunk(state.items, PER_PAGE), [state.items]);
  const editing = state.items.find((i) => i.id === editingId) || null;

  useEffect(() => {
    if (editing) {
      setDraftName(editing.name);
      setDraftPrice(editing.price);
    }
  }, [editing]);

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const next: CatalogueItem[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) continue;
      try {
        const image = await readImageAsDataUrl(file);
        const base = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
        next.push({ id: uid(), name: base || "New piece", price: "", image });
      } catch {
        /* skip */
      }
    }
    if (!next.length) return;
    setState((s) => ({ ...s, items: [...s.items, ...next] }));
    setEditingId(next[0].id);
  };

  const replaceImage = async (files: FileList | null) => {
    const id = replaceFor.current;
    replaceFor.current = null;
    if (!id || !files?.[0]) return;
    try {
      const image = await readImageAsDataUrl(files[0]);
      setState((s) => ({
        ...s,
        items: s.items.map((i) => (i.id === id ? { ...i, image } : i)),
      }));
    } catch {
      /* ignore */
    }
  };

  const saveEdit = () => {
    if (!editingId) return;
    setState((s) => ({
      ...s,
      items: s.items.map((i) =>
        i.id === editingId
          ? { ...i, name: draftName.trim() || i.name, price: draftPrice.trim() }
          : i
      ),
    }));
  };

  const removeItem = (id: string) => {
    setState((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) }));
    if (editingId === id) setEditingId(null);
  };

  const moveItem = (id: string, dir: -1 | 1) => {
    setState((s) => {
      const idx = s.items.findIndex((i) => i.id === id);
      if (idx < 0) return s;
      const j = idx + dir;
      if (j < 0 || j >= s.items.length) return s;
      const items = [...s.items];
      const [row] = items.splice(idx, 1);
      items.splice(j, 0, row);
      return { ...s, items };
    });
  };

  const restoreSeed = () => {
    if (!window.confirm("Restore the default 17 keyrings with names and prices?")) return;
    setState({ ...DEFAULT_CATALOGUE_STATE, items: [...CATALOGUE_SEED_ITEMS] });
    setEditingId(null);
  };

  const resetAll = () => {
    if (!window.confirm("Clear every product on this device?")) return;
    setState({ ...DEFAULT_CATALOGUE_STATE, items: [] });
    setEditingId(null);
  };

  const printCatalogue = (paper: "a4" | "a3") => {
    const style = document.createElement("style");
    style.id = "ti-catalogue-page-size";
    style.textContent = `@page{size:${paper.toUpperCase()};margin:0}`;
    document.getElementById("ti-catalogue-page-size")?.remove();
    document.head.appendChild(style);
    document.documentElement.setAttribute("data-catalogue-print", paper);
    window.setTimeout(() => window.print(), 80);
    const cleanup = () => {
      document.documentElement.removeAttribute("data-catalogue-print");
      style.remove();
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
  };

  return (
    <div className="catalogue-admin">
      <div className="print:hidden">
        <PageHeader
          title="Catalogue"
          description="Stall print sheet — matches order confirmation branding. Edits stay on this device."
          actions={
            <>
              <AdminButton variant="secondary" onClick={restoreSeed}>
                Restore defaults
              </AdminButton>
              <AdminButton variant="secondary" onClick={resetAll}>
                Clear
              </AdminButton>
              <AdminButton variant="secondary" onClick={() => printCatalogue("a3")}>
                Print A3
              </AdminButton>
              <AdminButton onClick={() => printCatalogue("a4")}>Print A4</AdminButton>
            </>
          }
        />

        <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,20rem)_1fr]">
          <Panel className="space-y-4 p-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted">Branding</p>
              <div className="mt-2 space-y-2">
                <AdminInput
                  label="Title"
                  value={state.title}
                  onChange={(e) => setState((s) => ({ ...s, title: e.target.value }))}
                />
                <AdminInput
                  label="Subtitle"
                  value={state.subtitle}
                  onChange={(e) => setState((s) => ({ ...s, subtitle: e.target.value }))}
                />
                <AdminInput
                  label="Footer left"
                  value={state.footLeft}
                  onChange={(e) => setState((s) => ({ ...s, footLeft: e.target.value }))}
                />
                <AdminInput
                  label="Footer right"
                  value={state.footRight}
                  onChange={(e) => setState((s) => ({ ...s, footRight: e.target.value }))}
                />
              </div>
            </div>

            <div className="border-t border-line pt-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">Products</p>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  void addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <input
                ref={replaceRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void replaceImage(e.target.files);
                  e.target.value = "";
                }}
              />
              <AdminButton className="mt-2 w-full" onClick={() => fileRef.current?.click()}>
                Upload pictures
              </AdminButton>
              <p className="mt-2 text-xs text-muted">
                {state.items.length} pieces · {pages.length} page(s)
              </p>
            </div>

            {editing ? (
              <div className="space-y-2 border-t border-line pt-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">Edit selected</p>
                <AdminInput label="Name" value={draftName} onChange={(e) => setDraftName(e.target.value)} onBlur={saveEdit} />
                <AdminInput
                  label="Price (₹)"
                  value={draftPrice}
                  onChange={(e) => setDraftPrice(e.target.value.replace(/[^\d.]/g, ""))}
                  onBlur={saveEdit}
                  placeholder="e.g. 150"
                />
                <div className="flex flex-wrap gap-2">
                  <AdminButton
                    variant="secondary"
                    onClick={() => {
                      replaceFor.current = editing.id;
                      replaceRef.current?.click();
                    }}
                  >
                    Replace photo
                  </AdminButton>
                  <AdminButton variant="danger" onClick={() => removeItem(editing.id)}>
                    Remove
                  </AdminButton>
                </div>
              </div>
            ) : null}
          </Panel>

          <div className="min-w-0 space-y-3">
            {state.items.length === 0 ? (
              <EmptyState
                title="No products yet"
                description="Upload photos or restore the default keyring set."
              />
            ) : (
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {state.items.map((item, index) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setEditingId(item.id)}
                      className={`w-full overflow-hidden rounded-xl border text-left transition ${
                        editingId === item.id ? "border-clay ring-2 ring-clay/30" : "border-line hover:border-ink/30"
                      } bg-elevated`}
                    >
                      <div className="catalogue-photo">
                        <img src={item.image} alt="" />
                      </div>
                      <div className="border-t border-line px-2.5 py-2">
                        <p className="truncate text-xs font-semibold uppercase tracking-wide text-ink">{item.name}</p>
                        <p className="mt-0.5 text-sm font-semibold text-clay">
                          {item.price ? `₹${item.price}` : "Add price"}
                        </p>
                      </div>
                    </button>
                    <div className="mt-1 flex justify-center gap-1">
                      <button
                        type="button"
                        className="rounded px-2 py-0.5 text-[11px] text-muted hover:bg-cream-200"
                        onClick={() => moveItem(item.id, -1)}
                        disabled={index === 0}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="rounded px-2 py-0.5 text-[11px] text-muted hover:bg-cream-200"
                        onClick={() => moveItem(item.id, 1)}
                        disabled={index === state.items.length - 1}
                      >
                        ↓
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">Print preview</p>
      </div>

      {/* Print sheets — cream / beige catalogue */}
      <div className="catalogue-print-root mx-auto max-w-5xl space-y-6 print:max-w-none print:space-y-0">
        {pages.map((pageItems, pageIndex) => (
          <section
            key={pageIndex}
            className="catalogue-sheet overflow-hidden rounded-2xl border border-[#E6E1D9] bg-[#F8F5EF] text-ink shadow-sm print:rounded-none print:border-0 print:shadow-none"
          >
            {pageIndex === 0 ? (
              <header className="mx-4 mt-4 flex items-center gap-4 border-b-2 border-ink px-1 pb-4 sm:mx-6 sm:mt-6 sm:gap-5 sm:pb-5">
                <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#E6E1D9] bg-white sm:h-[4.5rem] sm:w-[4.5rem]">
                  <img src={CATALOGUE_LOGO} alt="Toying Idea" className="h-full w-full object-contain p-1" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-card text-[clamp(1.75rem,5vw,2.75rem)] font-semibold tracking-[0.04em] text-ink">
                    {state.title}
                  </p>
                  <p className="mt-1 flex items-center gap-2 font-card text-[10px] uppercase tracking-[0.28em] text-ink sm:text-xs">
                    <span className="inline-block h-1.5 w-7 rounded-full bg-clay" aria-hidden />
                    {state.subtitle}
                  </p>
                </div>
                <p className="hidden shrink-0 text-right font-card text-xs tracking-[0.2em] text-muted sm:block">
                  Stall
                  <br />
                  price list
                </p>
              </header>
            ) : (
              <header className="mx-4 mt-4 flex items-center justify-between border-b border-[#E6E1D9] px-1 pb-3 sm:mx-6 sm:mt-6">
                <div className="flex items-center gap-3">
                  <img src={CATALOGUE_LOGO} alt="" className="h-9 w-9 object-contain" />
                  <p className="font-card text-lg font-semibold tracking-wide text-ink">{state.title}</p>
                </div>
                <p className="font-card text-xs tracking-[0.2em] text-clay">Page {pageIndex + 1}</p>
              </header>
            )}

            <ul className="catalogue-grid p-4 sm:p-6">
              {pageItems.length === 0 ? (
                <li className="col-span-full py-16 text-center text-sm text-muted print:hidden">
                  Upload products to fill this sheet.
                </li>
              ) : (
                pageItems.map((item) => (
                  <li key={item.id} className="catalogue-card">
                    <div className="catalogue-photo">
                      <img src={item.image} alt={item.name} />
                    </div>
                    <div className="catalogue-card-body">
                      <h2 className="line-clamp-2 min-h-[2.6em] font-card text-[0.95rem] font-semibold leading-snug tracking-wide text-ink sm:text-lg">
                        {item.name}
                      </h2>
                      <p className="mt-auto flex items-baseline justify-between gap-2 border-t border-[#E6E1D9] pt-2">
                        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-clay">Price</span>
                        <span className="font-card text-xl font-semibold tracking-wide text-clay sm:text-2xl">
                          {item.price ? `₹${item.price}` : "—"}
                        </span>
                      </p>
                    </div>
                  </li>
                ))
              )}
            </ul>

            {pageIndex === pages.length - 1 ? (
              <footer className="mx-4 mb-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E1D9] px-1 py-3 text-sm text-muted sm:mx-6 sm:mb-6">
                <p className="font-card tracking-wide">{state.footLeft}</p>
                <p className="font-card tracking-wide text-clay">{state.footRight}</p>
              </footer>
            ) : (
              <div className="h-4 sm:h-6" />
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
