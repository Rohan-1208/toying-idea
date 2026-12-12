import type { VercelRequest, VercelResponse } from "@vercel/node";
import { withApi, methodNotAllowed, readBody } from "./_lib/http.js";
import { getSupabase } from "./_lib/supabase.js";
import { mapOrder, throwIf } from "./_lib/map.js";

const STEP: Record<string, "placed" | "confirmed" | "printing" | "shipped" | "delivered" | "cancelled"> = {
  pending: "placed",
  confirmed: "confirmed",
  printing: "printing",
  "post-process": "printing",
  shipped: "shipped",
  delivered: "delivered",
  cancelled: "cancelled",
};

function phoneKey(value: unknown): string {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.slice(-10);
}

function looksLikeEmail(value: string): boolean {
  return value.includes("@");
}

export default withApi(async (req: VercelRequest, res: VercelResponse) => {
  if (req.method !== "GET" && req.method !== "POST") {
    return methodNotAllowed(res, ["GET", "POST"]);
  }

  const body =
    req.method === "POST"
      ? readBody<{ order?: string; orderNumber?: string; email?: string; phone?: string; contact?: string }>(req)
      : {};

  const orderNumber = String(
    req.query.order || req.query.orderNumber || body.order || body.orderNumber || ""
  )
    .toUpperCase()
    .replace(/\s+/g, "");

  const contactRaw = String(
    req.query.contact || body.contact || req.query.email || body.email || req.query.phone || body.phone || ""
  ).trim();

  if (!orderNumber || !contactRaw) {
    throw new Error("Order number and contact (email or phone) are required");
  }

  const sb = getSupabase();
  const { data, error } = await sb.from("orders").select("*").eq("order_number", orderNumber).maybeSingle();
  throwIf(error);

  const notFound = () => {
    throw new Error("Order not found. Check the order number and the email or phone from checkout.");
  };

  if (!data) notFound();
  const order = mapOrder(data!);

  let matched = false;
  if (looksLikeEmail(contactRaw)) {
    matched = (order.customer.email || "").toLowerCase() === contactRaw.toLowerCase();
  } else {
    const phone = phoneKey(contactRaw);
    if (phone.length !== 10) {
      throw new Error("Enter the email or 10-digit phone used at checkout");
    }
    matched = phoneKey(order.customer.phone) === phone;
  }

  if (!matched) notFound();

  res.status(200).json({
    order: {
      orderNumber: order.orderNumber,
      email: order.customer.email,
      financialStatus: order.paymentStatus === "paid" ? "paid" : "pending",
      fulfillmentStatus: order.status,
      processedAt: order.createdAt,
      items: order.items.map((i) => ({ title: i.name, quantity: i.qty })),
      fulfillments: order.tracking?.number
        ? [
            {
              status: order.status,
              carrier: order.tracking.carrier,
              number: order.tracking.number,
              url: order.tracking.url,
              createdAt: order.updatedAt,
            },
          ]
        : [],
      step: STEP[order.status] || "placed",
      paymentMethod: order.paymentMethod || "cod",
      // Only the step and time of each change; admin notes stay private.
      history: (order.statusHistory || [])
        .filter((h) => h?.status && h.at)
        .map((h) => ({ step: STEP[h.status] || "placed", at: h.at })),
      estimatedDelivery: order.tracking?.estimatedDelivery || "",
      destination: [order.shippingAddress?.city, order.shippingAddress?.pincode].filter(Boolean).join(" "),
      customerName: (order.customer.name || "").split(" ")[0],
    },
  });
});
