import type { Product, Order, Inquiry, InventoryMovement, Review } from "./types";

const BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, "") || "/api";

const TOKEN_KEY = "ti_admin_token";

export const EXPENSE_CATEGORIES = [
  "Materials/Filament",
  "Equipment",
  "Stall/Event Fees",
  "Marketing",
  "Maintenance",
  "Other",
] as const;

export type WorkshopSettings = {
  laborRate: number;
  failureRate: number;
  gstPercent: number;
  whatsappEnabled: boolean;
  whatsappPhone: string;
  notifyEmail: string;
  budgets: Record<string, number>;
  lockedMonths: string[];
};

export type WorkshopMaterial = {
  id: string;
  name: string;
  type: string;
  color: string;
  supplier: string;
  qty: number;
  unitCost: number;
  reorderAt: number;
  value: number;
  low: boolean;
  updatedAt: string;
};

export type WorkshopPrinter = {
  id: string;
  name: string;
  model: string;
  status: "idle" | "printing" | "maintenance";
  notes: string;
  updatedAt: string;
};

export type WorkshopExpense = {
  id: string;
  spentOn: string;
  category: (typeof EXPENSE_CATEGORIES)[number];
  description: string;
  vendor: string;
  amount: number;
  gst: number;
  updatedAt: string;
};

export type WorkshopOps = {
  pipeline: { quote: number; approved: number; printing: number; postProcess: number; shipped: number };
  unpaid: { count: number; amount: number };
  month: { revenue: number; expenses: number; profit: number; orders: number; margin: number };
  allTime: { orders: number; revenue: number };
  trend: Array<{ month: string; label: string; revenue: number }>;
  recent: Array<{ id?: string; orderNumber: string; name: string; summary: string; total: number; at?: string }>;
  lowStock: WorkshopMaterial[];
};

export type WorkshopFinance = {
  from: string;
  to: string;
  compare: "period" | "year";
  current: { sales: number; costs: number; profit: number; owed: number };
  previous: { sales: number; costs: number; profit: number };
  byCategory: Array<{ category: string; amount: number; share: number }>;
  cashflow: Array<{ month: string; label: string; inflow: number; outflow: number; net: number }>;
  owed: Array<{ id?: string; orderNumber: string; name: string; total: number; at?: string; status: string }>;
  tax: { collected: number; paid: number; payable: number; rate: number };
  budgets: Array<{ category: string; budget: number; spent: number }>;
  lockedMonths: string[];
};

export type WorkshopForecast = {
  confirmed: { amount: number; count: number };
  pipeline: { amount: number; count: number };
  production: { amount: number; count: number };
  nextMonth: number;
  followUps: Array<{ id?: string; orderNumber: string; name: string; total: number; days: number; status: string }>;
  trend: Array<{ month: string; label: string; revenue: number }>;
};

function workshopCrud<T>(resource: string) {
  return {
    list: () => request<{ items: T[] }>("/inventory", { query: { resource }, admin: true }),
    create: (body: unknown) =>
      request<{ item: T }>("/inventory", { method: "POST", query: { resource }, body, admin: true }),
    update: (id: string, body: unknown) =>
      request<{ item: T }>("/inventory", { method: "PATCH", query: { resource, id }, body, admin: true }),
    remove: (id: string) =>
      request<{ ok: boolean }>("/inventory", { method: "DELETE", query: { resource, id }, admin: true }),
  };
}

export const auth = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  setToken: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
  isAuthed: () => !!localStorage.getItem(TOKEN_KEY),
};

export type AdminCustomer = {
  key: string;
  name: string;
  email: string;
  phone: string;
  orderCount: number;
  spend: number;
  lastOrderAt: string | null;
  openInquiries: number;
  inquiryCount: number;
};

async function request<T>(
  path: string,
  opts: {
    method?: string;
    body?: unknown;
    admin?: boolean;
    query?: Record<string, string | number | boolean | undefined>;
    timeoutMs?: number;
  } = {}
): Promise<T> {
  const { method = "GET", body, admin, query, timeoutMs = 20_000 } = opts;
  const url = new URL(`${BASE}${path}`, window.location.origin);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
    }
  }
  const headers: Record<string, string> = {};
  if (body) headers["Content-Type"] = "application/json";
  if (admin) {
    const t = auth.getToken();
    if (t) headers["Authorization"] = `Bearer ${t}`;
  }
  const res = await fetch(url.toString().replace(window.location.origin, ""), {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    data = { error: text || `Request failed (${res.status})` };
  }
  if (!res.ok) {
    if (res.status === 401) auth.clear();
    throw new Error((data.error as string) || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  products: {
    list: (query?: Record<string, string | undefined>) =>
      request<{ items: Product[]; total: number }>("/products", { query }),
    get: (slug: string) => request<{ product: Product }>(`/products/${encodeURIComponent(slug)}`),
    adminList: (query?: Record<string, string | number | undefined>) =>
      request<{ items: Product[]; total: number; page?: number; limit?: number }>("/products", {
        query: { all: 1, limit: 100, ...query },
        admin: true,
      }),
    adminCreate: (body: Partial<Product>) =>
      request<{ product: Product }>("/products", {
        method: "POST",
        body,
        admin: true,
      }),
    adminUpdate: (id: string, body: Partial<Product>) =>
      request<{ product: Product }>(`/products/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body,
        admin: true,
      }),
    adminDelete: (id: string) =>
      request<{ ok: boolean }>(`/products/${encodeURIComponent(id)}`, {
        method: "DELETE",
        admin: true,
      }),
    adminFixCatalog: () =>
      request<{ ok: boolean; deactivated: number; updated: number; total: number }>("/products", {
        method: "POST",
        body: { action: "fix-catalog" },
        admin: true,
        timeoutMs: 60_000,
      }),
    adminMirrorImages: () =>
      request<{ ok: boolean; migrated: number; failed: string[]; remaining: number }>("/products", {
        method: "POST",
        body: { action: "mirror-images" },
        admin: true,
        timeoutMs: 60_000,
      }),
  },

  orders: {
    create: (body: {
      customer: { name: string; email: string; phone: string };
      shippingAddress: {
        line1: string;
        line2?: string;
        city: string;
        state: string;
        pincode: string;
        country?: string;
      };
      items: Array<{ productId?: string; slug: string; qty: number; options?: Record<string, string> }>;
      paymentMethod?: string;
      notes?: string;
    }) => request<{ order: Order }>("/orders", { method: "POST", body, timeoutMs: 30_000 }),
    track: (idOrNumber: string, email: string) =>
      request<{ order: Order }>(`/orders/${encodeURIComponent(idOrNumber)}`, { query: { email } }),
    trackPublic: (orderNumber: string, contact: string) =>
      request<{ order: import("./types").TrackedOrder }>("/track", {
        method: "POST",
        body: { orderNumber, contact },
      }),
    adminList: (query?: Record<string, string | undefined>) =>
      request<{ items: Order[]; total: number }>("/orders", { query, admin: true }),
    adminGet: (id: string) => request<{ order: Order }>(`/orders/${id}`, { admin: true }),
    adminUpdate: (
      id: string,
      body: {
        status?: string;
        paymentStatus?: string;
        notes?: string;
        statusNote?: string;
        tracking?: { carrier?: string; number?: string; url?: string; estimatedDelivery?: string };
      }
    ) => request<{ order: Order }>(`/orders/${id}`, { method: "PATCH", body, admin: true }),
  },

  inquiries: {
    create: (body: Partial<Inquiry>) => request<{ inquiry: Inquiry }>("/inquiries", { method: "POST", body }),
    adminList: (query?: Record<string, string | undefined>) =>
      request<{ items: Inquiry[] }>("/inquiries", { query, admin: true }),
    adminUpdate: (id: string, status: string, quote?: { amount?: number; note?: string }) =>
      request<{ inquiry: Inquiry }>(`/inquiries/${id}`, {
        method: "PATCH",
        body: quote ? { status, quote: { ...quote, currency: "INR" } } : { status },
        admin: true,
      }),
  },

  customers: {
    list: (query?: Record<string, string | undefined>) =>
      request<{ items: AdminCustomer[]; total: number }>("/admin/customers", { query, admin: true }),
    get: (key: string) =>
      request<{ customer: AdminCustomer; orders: Order[]; inquiries: Inquiry[] }>("/admin/customers", {
        query: { key },
        admin: true,
      }),
  },

  email: {
    send: (body: { to: string; subject: string; body: string; inquiryId?: string }) =>
      request<{ ok: boolean }>("/admin/email", { method: "POST", body, admin: true, timeoutMs: 30_000 }),
  },

  authApi: {
    login: (email: string, password: string) =>
      request<{ token: string; admin: { email: string; role: string } }>("/auth/login", {
        method: "POST",
        body: { email, password },
      }),
    me: () => request<{ admin: { email: string; role: string } }>("/auth/me", { admin: true }),
  },

  stats: () =>
    request<{
      totalOrders: number;
      totalProducts: number;
      openInquiries: number;
      openOrders: number;
      lowStock: number;
      revenue: number;
      byStatus: Record<string, number>;
      recentOrders: Order[];
      attentionOrders: Order[];
      attentionInquiries: Inquiry[];
    }>("/admin/stats", { admin: true }),

  inventory: {
    summary: () =>
      request<{
        summary: { totalSkus: number; totalUnits: number; outOfStock: number };
        lowStock: Product[];
        recentMovements: InventoryMovement[];
      }>("/inventory", { admin: true }),
    adjust: (body: { productId?: string; slug?: string; delta?: number; stock?: number; note?: string }) =>
      request<{ product: Product }>("/inventory", { method: "POST", body, admin: true }),
  },

  workshop: {
    ops: () => request<WorkshopOps>("/inventory", { query: { resource: "ops" }, admin: true }),
    finance: (query?: { from?: string; to?: string; compare?: "period" | "year" }) =>
      request<WorkshopFinance>("/inventory", { query: { resource: "finance", ...query }, admin: true }),
    forecast: () => request<WorkshopForecast>("/inventory", { query: { resource: "forecast" }, admin: true }),
    settings: {
      get: () => request<{ settings: WorkshopSettings }>("/inventory", { query: { resource: "settings" }, admin: true }),
      save: (body: WorkshopSettings) =>
        request<{ settings: WorkshopSettings }>("/inventory", {
          method: "PUT",
          query: { resource: "settings" },
          body,
          admin: true,
        }),
    },
    materials: workshopCrud<WorkshopMaterial>("materials"),
    printers: workshopCrud<WorkshopPrinter>("printers"),
    expenses: workshopCrud<WorkshopExpense>("expenses"),
  },

  health: () => request<{ ok: boolean; db: string; provider?: string; dbError?: string }>("/health"),

  collections: () => request<{ collections: string[]; categories: string[] }>("/collections"),

  reviews: {
    list: (slug: string) =>
      request<{ items: Review[]; summary: { average: number; count: number } }>("/reviews", {
        query: { slug },
      }),
    recent: () => request<{ items: Review[] }>("/reviews", { query: { recent: 1 } }),
    create: (body: {
      slug: string;
      authorName: string;
      rating: number;
      title?: string;
      body: string;
      images?: string[];
    }) =>
      request<{ review: Review; summary: { average: number; count: number } }>("/reviews", {
        method: "POST",
        body,
        timeoutMs: 60_000,
      }),
  },
};
