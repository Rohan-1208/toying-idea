import type { VercelRequest, VercelResponse } from "@vercel/node";
import { withApi, methodNotAllowed } from "../_lib/http.js";
import { getSupabase } from "../_lib/supabase.js";
import { mapOrder, mapInquiry, throwIf } from "../_lib/map.js";
import { verifyAdmin } from "../_lib/auth.js";

type CustomerAgg = {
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

function normalizeEmail(email?: string | null) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

function normalizePhone(phone?: string | null) {
  return String(phone || "").replace(/\D/g, "");
}

function customerKey(email?: string | null, phone?: string | null) {
  const e = normalizeEmail(email);
  if (e) return `e:${e}`;
  const p = normalizePhone(phone);
  if (p) return `p:${p}`;
  return "";
}

export default withApi(async (req: VercelRequest, res: VercelResponse) => {
  if (req.method !== "GET") return methodNotAllowed(res, ["GET"]);
  verifyAdmin(req);
  const sb = getSupabase();
  const keyParam = String(req.query.key || "").trim();

  const [ordersRes, inquiriesRes] = await Promise.all([
    sb.from("orders").select("*").order("created_at", { ascending: false }),
    sb.from("inquiries").select("*").order("created_at", { ascending: false }),
  ]);
  throwIf(ordersRes.error);
  throwIf(inquiriesRes.error);

  const orders = (ordersRes.data || []).map(mapOrder);
  const inquiries = (inquiriesRes.data || []).map(mapInquiry);
  const openStatuses = new Set(["new", "in-review", "quoted", "approved", "printing"]);

  const map = new Map<string, CustomerAgg>();

  const ensure = (key: string, seed: { name?: string; email?: string; phone?: string }) => {
    let row = map.get(key);
    if (!row) {
      row = {
        key,
        name: seed.name || "",
        email: normalizeEmail(seed.email),
        phone: seed.phone || "",
        orderCount: 0,
        spend: 0,
        lastOrderAt: null,
        openInquiries: 0,
        inquiryCount: 0,
      };
      map.set(key, row);
    } else {
      if (!row.name && seed.name) row.name = seed.name;
      if (!row.email && seed.email) row.email = normalizeEmail(seed.email);
      if (!row.phone && seed.phone) row.phone = seed.phone;
    }
    return row;
  };

  for (const o of orders) {
    const key = customerKey(o.customer?.email, o.customer?.phone);
    if (!key) continue;
    const row = ensure(key, o.customer);
    row.orderCount += 1;
    if (o.status !== "cancelled") row.spend += Number(o.total) || 0;
    if (!row.lastOrderAt || (o.createdAt && o.createdAt > row.lastOrderAt)) {
      row.lastOrderAt = o.createdAt || row.lastOrderAt;
    }
  }

  for (const i of inquiries) {
    const key = customerKey(i.email, i.phone);
    if (!key) continue;
    const row = ensure(key, { name: i.name, email: i.email, phone: i.phone });
    row.inquiryCount += 1;
    if (openStatuses.has(String(i.status || "new"))) row.openInquiries += 1;
  }

  const items = Array.from(map.values()).sort((a, b) => {
    const ta = a.lastOrderAt || "";
    const tb = b.lastOrderAt || "";
    return tb.localeCompare(ta);
  });

  if (keyParam) {
    const customer = map.get(keyParam);
    if (!customer) throw new Error("Customer not found");
    const email = customer.email;
    const phoneDigits = normalizePhone(customer.phone);
    const customerOrders = orders.filter((o) => {
      const k = customerKey(o.customer?.email, o.customer?.phone);
      return k === keyParam;
    });
    const customerInquiries = inquiries.filter((i) => customerKey(i.email, i.phone) === keyParam);
    res.status(200).json({
      customer,
      orders: customerOrders,
      inquiries: customerInquiries,
      email,
      phone: phoneDigits,
    });
    return;
  }

  const q = String(req.query.q || "")
    .trim()
    .toLowerCase();
  const filtered = q
    ? items.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.email.includes(q) ||
          c.phone.replace(/\D/g, "").includes(q.replace(/\D/g, ""))
      )
    : items;

  res.status(200).json({ items: filtered, total: filtered.length });
});
