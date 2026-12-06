import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getSupabase } from "./supabase.js";
import { mapOrder, throwIf } from "./map.js";
import { readBody } from "./http.js";
import type { Order } from "./app-types.js";

export const EXPENSE_CATEGORIES = [
  "Materials/Filament",
  "Equipment",
  "Stall/Event Fees",
  "Marketing",
  "Maintenance",
  "Other",
] as const;

const AGENTS = {
  material: "workshop-material",
  printer: "workshop-printer",
  expense: "workshop-expense",
  settings: "workshop-settings",
} as const;

type AgentName = (typeof AGENTS)[keyof typeof AGENTS];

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

export type Material = {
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

export type Printer = {
  id: string;
  name: string;
  model: string;
  status: "idle" | "printing" | "maintenance";
  notes: string;
  updatedAt: string;
};

export type Expense = {
  id: string;
  spentOn: string;
  category: (typeof EXPENSE_CATEGORIES)[number];
  description: string;
  vendor: string;
  amount: number;
  gst: number;
  updatedAt: string;
};

const DEFAULT_SETTINGS: WorkshopSettings = {
  laborRate: 50,
  failureRate: 10,
  gstPercent: 0,
  whatsappEnabled: false,
  whatsappPhone: "",
  notifyEmail: "",
  budgets: {},
  lockedMonths: [],
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function text(value: unknown, field: string, max = 160): string {
  if (typeof value !== "string") throw new Error(`${field} is required`);
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`${field} is required`);
  return trimmed.slice(0, max);
}

function optionalText(value: unknown, max = 240): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function num(value: unknown, field: string, { min = 0, max = 10_000_000 } = {}): number {
  const n = typeof value === "number" ? value : Number(String(value ?? "").replace(/,/g, ""));
  if (!Number.isFinite(n) || n < min || n > max) throw new Error(`${field} is invalid`);
  return Math.round(n * 100) / 100;
}

function monthKey(value: string | Date): string {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleString("en-IN", { month: "short", year: "numeric" });
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function endOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
}

function inRange(iso: string, from: Date, to: Date): boolean {
  const t = new Date(iso).getTime();
  return Number.isFinite(t) && t >= from.getTime() && t <= to.getTime();
}

function lastMonths(count: number): string[] {
  const now = new Date();
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    keys.push(monthKey(new Date(now.getFullYear(), now.getMonth() - i, 1)));
  }
  return keys;
}

type DraftRow = {
  id: string;
  agent: string;
  title: string;
  payload: Record<string, unknown>;
  updated_at: string;
  created_at: string;
};

async function listDrafts(agent: AgentName): Promise<DraftRow[]> {
  const sb = getSupabase();
  const { data, error } = await sb
    .from("drafts")
    .select("id, agent, title, payload, updated_at, created_at")
    .eq("agent", agent)
    .order("updated_at", { ascending: false })
    .limit(500);
  throwIf(error);
  return (data || []) as DraftRow[];
}

async function insertDraft(agent: AgentName, title: string, payload: Record<string, unknown>): Promise<DraftRow> {
  const sb = getSupabase();
  const now = new Date().toISOString();
  const { data, error } = await sb
    .from("drafts")
    .insert({ agent, status: "active", title, payload, updated_at: now })
    .select("id, agent, title, payload, updated_at, created_at")
    .single();
  throwIf(error);
  return data as DraftRow;
}

async function updateDraft(agent: AgentName, id: string, title: string, payload: Record<string, unknown>): Promise<DraftRow> {
  if (!UUID_RE.test(id)) throw new Error("Invalid id");
  const sb = getSupabase();
  const now = new Date().toISOString();
  const { data, error } = await sb
    .from("drafts")
    .update({ title, payload, updated_at: now })
    .eq("id", id)
    .eq("agent", agent)
    .select("id, agent, title, payload, updated_at, created_at")
    .maybeSingle();
  throwIf(error);
  if (!data) throw new Error("Not found");
  return data as DraftRow;
}

async function deleteDraft(agent: AgentName, id: string): Promise<void> {
  if (!UUID_RE.test(id)) throw new Error("Invalid id");
  const sb = getSupabase();
  const { data, error } = await sb.from("drafts").delete().eq("id", id).eq("agent", agent).select("id");
  throwIf(error);
  if (!data?.length) throw new Error("Not found");
}

function mapMaterial(row: DraftRow): Material {
  const p = row.payload || {};
  const qty = Number(p.qty) || 0;
  const unitCost = Number(p.unitCost) || 0;
  const reorderAt = Number(p.reorderAt) || 0;
  return {
    id: row.id,
    name: String(p.name || row.title || ""),
    type: String(p.type || ""),
    color: String(p.color || ""),
    supplier: String(p.supplier || ""),
    qty,
    unitCost,
    reorderAt,
    value: Math.round(qty * unitCost),
    low: qty <= reorderAt,
    updatedAt: row.updated_at,
  };
}

function mapPrinter(row: DraftRow): Printer {
  const p = row.payload || {};
  const status = p.status === "printing" || p.status === "maintenance" ? p.status : "idle";
  return {
    id: row.id,
    name: String(p.name || row.title || ""),
    model: String(p.model || ""),
    status,
    notes: String(p.notes || ""),
    updatedAt: row.updated_at,
  };
}

function mapExpense(row: DraftRow): Expense {
  const p = row.payload || {};
  const category = EXPENSE_CATEGORIES.includes(p.category as (typeof EXPENSE_CATEGORIES)[number])
    ? (p.category as Expense["category"])
    : "Other";
  return {
    id: row.id,
    spentOn: String(p.spentOn || row.created_at.slice(0, 10)),
    category,
    description: String(p.description || row.title || ""),
    vendor: String(p.vendor || ""),
    amount: Number(p.amount) || 0,
    gst: Number(p.gst) || 0,
    updatedAt: row.updated_at,
  };
}

function mapSettings(payload: Record<string, unknown> | undefined): WorkshopSettings {
  const p = payload || {};
  const budgets: Record<string, number> = {};
  if (p.budgets && typeof p.budgets === "object") {
    for (const [k, v] of Object.entries(p.budgets as Record<string, unknown>)) {
      const n = Number(v);
      if (EXPENSE_CATEGORIES.includes(k as (typeof EXPENSE_CATEGORIES)[number]) && Number.isFinite(n) && n >= 0) {
        budgets[k] = n;
      }
    }
  }
  const locked = Array.isArray(p.lockedMonths) ? p.lockedMonths.filter((m) => typeof m === "string" && /^\d{4}-\d{2}$/.test(m)) : [];
  return {
    laborRate: Number.isFinite(Number(p.laborRate)) ? Number(p.laborRate) : DEFAULT_SETTINGS.laborRate,
    failureRate: Number.isFinite(Number(p.failureRate)) ? Number(p.failureRate) : DEFAULT_SETTINGS.failureRate,
    gstPercent: Number.isFinite(Number(p.gstPercent)) ? Number(p.gstPercent) : 0,
    whatsappEnabled: Boolean(p.whatsappEnabled),
    whatsappPhone: String(p.whatsappPhone || "").replace(/[^\d+]/g, "").slice(0, 16),
    notifyEmail: String(p.notifyEmail || "").trim().slice(0, 160),
    budgets,
    lockedMonths: locked as string[],
  };
}

export async function getWorkshopSettings(): Promise<WorkshopSettings> {
  const rows = await listDrafts(AGENTS.settings);
  return mapSettings(rows[0]?.payload);
}

function materialPayload(body: Record<string, unknown>) {
  const name = text(body.name, "Name");
  return {
    title: name,
    payload: {
      name,
      type: optionalText(body.type, 80),
      color: optionalText(body.color, 80),
      supplier: optionalText(body.supplier, 120),
      qty: num(body.qty, "Quantity", { max: 1_000_000 }),
      unitCost: num(body.unitCost, "Unit cost"),
      reorderAt: num(body.reorderAt ?? 0, "Reorder level", { max: 1_000_000 }),
    },
  };
}

function printerPayload(body: Record<string, unknown>) {
  const name = text(body.name, "Name");
  const status = body.status === "printing" || body.status === "maintenance" ? body.status : "idle";
  return {
    title: name,
    payload: {
      name,
      model: optionalText(body.model, 120),
      status,
      notes: optionalText(body.notes, 400),
    },
  };
}

async function assertMonthOpen(spentOn: string) {
  const settings = await getWorkshopSettings();
  const key = monthKey(spentOn);
  if (key && settings.lockedMonths.includes(key)) {
    throw new Error(`Month ${key} is locked`);
  }
}

function expensePayload(body: Record<string, unknown>) {
  const description = text(body.description, "Description");
  const category = text(body.category, "Category");
  if (!EXPENSE_CATEGORIES.includes(category as (typeof EXPENSE_CATEGORIES)[number])) {
    throw new Error("Invalid category");
  }
  const spentOn = text(body.spentOn, "Date", 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(spentOn) || Number.isNaN(new Date(spentOn).getTime())) {
    throw new Error("Date is invalid");
  }
  const amount = num(body.amount, "Amount", { min: 0.01 });
  const gst = num(body.gst ?? 0, "GST");
  if (gst > amount) throw new Error("GST cannot exceed the amount");
  return {
    title: description,
    payload: {
      description,
      category,
      spentOn,
      vendor: optionalText(body.vendor, 120),
      amount,
      gst,
    },
  };
}

async function loadOrders(): Promise<Order[]> {
  const sb = getSupabase();
  const { data, error } = await sb.from("orders").select("*").order("created_at", { ascending: false }).limit(1000);
  throwIf(error);
  return (data || []).map((row) => mapOrder(row as Record<string, unknown>));
}

function saleOrders(orders: Order[]): Order[] {
  return orders.filter((o) => o.status !== "cancelled");
}

function sumSales(orders: Order[], from: Date, to: Date): number {
  return saleOrders(orders)
    .filter((o) => o.createdAt && inRange(o.createdAt, from, to))
    .reduce((s, o) => s + (o.total || 0), 0);
}

function sumExpenses(expenses: Expense[], from: Date, to: Date): number {
  return expenses.filter((e) => inRange(e.spentOn, from, to)).reduce((s, e) => s + e.amount, 0);
}

export async function buildOps() {
  const [orders, expenseRows, materialRows] = await Promise.all([
    loadOrders(),
    listDrafts(AGENTS.expense),
    listDrafts(AGENTS.material),
  ]);
  const expenses = expenseRows.map(mapExpense);
  const materials = materialRows.map(mapMaterial);
  const sales = saleOrders(orders);
  const now = new Date();
  const from = startOfMonth(now);
  const to = endOfMonth(now);
  const monthSales = sales.filter((o) => o.createdAt && inRange(o.createdAt, from, to));
  const revenue = monthSales.reduce((s, o) => s + (o.total || 0), 0);
  const expenseTotal = sumExpenses(expenses, from, to);
  const profit = revenue - expenseTotal;
  const unpaid = sales.filter((o) => (o.paymentStatus || "unpaid") !== "paid");
  const keys = lastMonths(6);
  const trend = keys.map((key) => {
    const [y, m] = key.split("-").map(Number);
    const start = new Date(y, m - 1, 1);
    const end = endOfMonth(start);
    return {
      month: key,
      label: start.toLocaleString("en-IN", { month: "short" }),
      revenue: Math.round(sumSales(orders, start, end)),
    };
  });
  const count = (status: string) => sales.filter((o) => o.status === status).length;
  return {
    pipeline: {
      quote: count("pending"),
      approved: count("confirmed"),
      printing: count("printing"),
      postProcess: count("post-process"),
      shipped: sales.filter((o) => o.status === "shipped" || o.status === "delivered").length,
    },
    unpaid: {
      count: unpaid.length,
      amount: Math.round(unpaid.reduce((s, o) => s + (o.total || 0), 0)),
    },
    month: {
      revenue: Math.round(revenue),
      expenses: Math.round(expenseTotal),
      profit: Math.round(profit),
      orders: monthSales.length,
      margin: revenue > 0 ? Math.round((profit / revenue) * 100) : 0,
    },
    allTime: {
      orders: sales.length,
      revenue: Math.round(sales.reduce((s, o) => s + (o.total || 0), 0)),
    },
    trend,
    recent: monthSales.slice(0, 8).map((o) => ({
      id: o._id,
      orderNumber: o.orderNumber,
      name: o.customer?.name || "Customer",
      summary: (o.items || []).map((i) => `${i.name} ×${i.qty}`).join(", ") || "Order",
      total: o.total,
      at: o.createdAt,
    })),
    lowStock: materials.filter((m) => m.low).slice(0, 8),
  };
}

export async function buildFinance(from: Date, to: Date, compare: "period" | "year") {
  const [orders, expenseRows, settings] = await Promise.all([loadOrders(), listDrafts(AGENTS.expense), getWorkshopSettings()]);
  const expenses = expenseRows.map(mapExpense);
  const sales = sumSales(orders, from, to);
  const costs = sumExpenses(expenses, from, to);
  const len = Math.max(0, to.getTime() - from.getTime());
  let prevFrom: Date;
  let prevTo: Date;
  if (compare === "year") {
    prevFrom = new Date(from);
    prevFrom.setFullYear(prevFrom.getFullYear() - 1);
    prevTo = new Date(to);
    prevTo.setFullYear(prevTo.getFullYear() - 1);
  } else {
    prevTo = new Date(from.getTime() - 1);
    prevFrom = new Date(prevTo.getTime() - len);
  }
  const prevSales = sumSales(orders, prevFrom, prevTo);
  const prevCosts = sumExpenses(expenses, prevFrom, prevTo);
  const inPeriod = expenses.filter((e) => inRange(e.spentOn, from, to));
  const byCategory = EXPENSE_CATEGORIES.map((category) => {
    const amount = inPeriod.filter((e) => e.category === category).reduce((s, e) => s + e.amount, 0);
    return { category, amount: Math.round(amount), share: costs > 0 ? Math.round((amount / costs) * 100) : 0 };
  }).filter((row) => row.amount > 0);
  const owedOrders = saleOrders(orders).filter((o) => (o.paymentStatus || "unpaid") !== "paid");
  const gstCollected = settings.gstPercent > 0 ? Math.round((sales * settings.gstPercent) / (100 + settings.gstPercent)) : 0;
  const gstPaid = Math.round(inPeriod.reduce((s, e) => s + e.gst, 0));
  const cashflow = lastMonths(6).map((key) => {
    const [y, m] = key.split("-").map(Number);
    const start = new Date(y, m - 1, 1);
    const end = endOfMonth(start);
    const inflow = Math.round(sumSales(orders, start, end));
    const outflow = Math.round(sumExpenses(expenses, start, end));
    return { month: key, label: monthLabel(key), inflow, outflow, net: inflow - outflow };
  });
  const budgets = EXPENSE_CATEGORIES.map((category) => {
    const spent = inPeriod.filter((e) => e.category === category).reduce((s, e) => s + e.amount, 0);
    const budget = settings.budgets[category] || 0;
    return { category, budget, spent: Math.round(spent) };
  }).filter((row) => row.budget > 0 || row.spent > 0);
  return {
    from: from.toISOString(),
    to: to.toISOString(),
    compare,
    current: {
      sales: Math.round(sales),
      costs: Math.round(costs),
      profit: Math.round(sales - costs),
      owed: Math.round(owedOrders.reduce((s, o) => s + (o.total || 0), 0)),
    },
    previous: {
      sales: Math.round(prevSales),
      costs: Math.round(prevCosts),
      profit: Math.round(prevSales - prevCosts),
    },
    byCategory,
    cashflow,
    owed: owedOrders.slice(0, 40).map((o) => ({
      id: o._id,
      orderNumber: o.orderNumber,
      name: o.customer?.name || "Customer",
      total: o.total,
      at: o.createdAt,
      status: o.status,
    })),
    tax: { collected: gstCollected, paid: gstPaid, payable: gstCollected - gstPaid, rate: settings.gstPercent },
    budgets,
    lockedMonths: settings.lockedMonths,
  };
}

export async function buildForecast() {
  const [orders, ops] = await Promise.all([loadOrders(), buildOps()]);
  const sales = saleOrders(orders);
  const now = new Date();
  const from = startOfMonth(now);
  const to = endOfMonth(now);
  const completed = sales.filter(
    (o) => o.createdAt && inRange(o.createdAt, from, to) && (o.status === "shipped" || o.status === "delivered")
  );
  const pipeline = sales.filter((o) => o.status === "pending" || o.status === "confirmed");
  const production = sales.filter((o) => o.status === "printing" || o.status === "post-process");
  const keys = lastMonths(3);
  const recent = keys.map((key) => {
    const [y, m] = key.split("-").map(Number);
    const start = new Date(y, m - 1, 1);
    return sumSales(orders, start, endOfMonth(start));
  });
  const nextMonth = recent.length ? Math.round(recent.reduce((s, n) => s + n, 0) / recent.length) : 0;
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const followUps = sales
    .filter((o) => (o.status === "pending" || o.status === "confirmed") && o.createdAt && new Date(o.createdAt).getTime() < weekAgo)
    .map((o) => ({
      id: o._id,
      orderNumber: o.orderNumber,
      name: o.customer?.name || "Customer",
      total: o.total,
      days: Math.floor((Date.now() - new Date(o.createdAt || 0).getTime()) / 86400000),
      status: o.status,
    }));
  return {
    confirmed: { amount: Math.round(completed.reduce((s, o) => s + o.total, 0)), count: completed.length },
    pipeline: { amount: Math.round(pipeline.reduce((s, o) => s + o.total, 0)), count: pipeline.length },
    production: { amount: Math.round(production.reduce((s, o) => s + o.total, 0)), count: production.length },
    nextMonth,
    followUps,
    trend: ops.trend,
  };
}

function parseRange(req: VercelRequest): { from: Date; to: Date; compare: "period" | "year" } {
  const q = req.query as Record<string, string | undefined>;
  let from: Date;
  let to: Date;
  if (q.from && q.to) {
    from = new Date(q.from);
    to = new Date(q.to);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) throw new Error("Invalid date range");
    to.setHours(23, 59, 59, 999);
  } else {
    const now = new Date();
    from = startOfMonth(now);
    to = endOfMonth(now);
  }
  if (from > to) throw new Error("Invalid date range");
  const compare = q.compare === "year" ? "year" : "period";
  return { from, to, compare };
}

export async function handleWorkshop(req: VercelRequest, res: VercelResponse, resource: string) {
  const id = typeof req.query.id === "string" ? req.query.id : "";

  if (resource === "ops" && req.method === "GET") {
    res.status(200).json(await buildOps());
    return;
  }
  if (resource === "finance" && req.method === "GET") {
    const range = parseRange(req);
    res.status(200).json(await buildFinance(range.from, range.to, range.compare));
    return;
  }
  if (resource === "forecast" && req.method === "GET") {
    res.status(200).json(await buildForecast());
    return;
  }
  if (resource === "settings") {
    if (req.method === "GET") {
      res.status(200).json({ settings: await getWorkshopSettings() });
      return;
    }
    if (req.method === "PUT" || req.method === "POST") {
      const body = readBody<Record<string, unknown>>(req);
      const settings = mapSettings({
        ...(await getWorkshopSettings()),
        ...body,
        budgets: body.budgets ?? (await getWorkshopSettings()).budgets,
      });
      if (settings.notifyEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.notifyEmail)) {
        throw new Error("Notification email is invalid");
      }
      if (settings.gstPercent < 0 || settings.gstPercent > 40) throw new Error("GST rate is invalid");
      if (settings.laborRate < 0 || settings.failureRate < 0 || settings.failureRate > 100) {
        throw new Error("Calculator defaults are invalid");
      }
      const rows = await listDrafts(AGENTS.settings);
      const saved = rows[0]
        ? await updateDraft(AGENTS.settings, rows[0].id, "settings", settings as unknown as Record<string, unknown>)
        : await insertDraft(AGENTS.settings, "settings", settings as unknown as Record<string, unknown>);
      res.status(200).json({ settings: mapSettings(saved.payload) });
      return;
    }
  }

  const agent = resource === "materials" ? AGENTS.material : resource === "printers" ? AGENTS.printer : resource === "expenses" ? AGENTS.expense : "";
  if (!agent) {
    res.status(404).json({ error: "Not Found" });
    return;
  }

  if (req.method === "GET") {
    const rows = await listDrafts(agent);
    const items =
      agent === AGENTS.material ? rows.map(mapMaterial) : agent === AGENTS.printer ? rows.map(mapPrinter) : rows.map(mapExpense);
    res.status(200).json({ items });
    return;
  }

  if (req.method === "POST") {
    const body = readBody<Record<string, unknown>>(req);
    if (agent === AGENTS.expense) await assertMonthOpen(String(body.spentOn || ""));
    const shaped =
      agent === AGENTS.material ? materialPayload(body) : agent === AGENTS.printer ? printerPayload(body) : expensePayload(body);
    const row = await insertDraft(agent, shaped.title, shaped.payload);
    const item = agent === AGENTS.material ? mapMaterial(row) : agent === AGENTS.printer ? mapPrinter(row) : mapExpense(row);
    res.status(201).json({ item });
    return;
  }

  if (req.method === "PATCH") {
    const body = readBody<Record<string, unknown>>(req);
    if (agent === AGENTS.expense) {
      const existing = (await listDrafts(agent)).find((row) => row.id === id);
      if (!existing) throw new Error("Not found");
      const current = mapExpense(existing);
      await assertMonthOpen(current.spentOn);
      await assertMonthOpen(String(body.spentOn || current.spentOn));
    }
    const shaped =
      agent === AGENTS.material ? materialPayload(body) : agent === AGENTS.printer ? printerPayload(body) : expensePayload(body);
    const row = await updateDraft(agent, id, shaped.title, shaped.payload);
    const item = agent === AGENTS.material ? mapMaterial(row) : agent === AGENTS.printer ? mapPrinter(row) : mapExpense(row);
    res.status(200).json({ item });
    return;
  }

  if (req.method === "DELETE") {
    if (agent === AGENTS.expense) {
      const existing = (await listDrafts(agent)).find((row) => row.id === id);
      if (!existing) throw new Error("Not found");
      await assertMonthOpen(mapExpense(existing).spentOn);
    }
    await deleteDraft(agent, id);
    res.status(200).json({ ok: true });
    return;
  }

  res.setHeader("Allow", "GET, POST, PATCH, DELETE");
  res.status(405).json({ error: "Method not allowed" });
}
