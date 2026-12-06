import { promises as fs } from "node:fs";
import path from "node:path";
import type { Order } from "./app-types.js";
import { getWorkshopSettings } from "./workshop.js";
import { formatLineOptions } from "../../src/lib/product-details.js";

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const RESEND_API_KEY = process.env.RESEND_API_KEY || "";
const FROM_EMAIL = process.env.FROM_EMAIL || process.env.EMAIL_FROM || "Toying Idea <onboarding@resend.dev>";
const ADMIN_NOTIFY =
  process.env.ORDER_NOTIFY_EMAIL ||
  process.env.ADMIN_NOTIFY_EMAIL ||
  "admin.toyingidea@gmail.com";
const SITE_URL = (
  process.env.PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://toying-idea.vercel.app")
).replace(/\/$/, "");

function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function trackUrl(order: Order): string {
  const email = encodeURIComponent(order.customer?.email || "");
  return `${SITE_URL}/track?order=${encodeURIComponent(order.orderNumber)}&email=${email}`;
}

function getEmailLayout(title: string, bodyContent: string): string {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>${title}</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: #F8F5EF;
            color: #202124;
            margin: 0;
            padding: 0;
            -webkit-font-smoothing: antialiased;
          }
          .wrapper { width: 100%; table-layout: fixed; background-color: #F8F5EF; padding: 40px 12px; }
          .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: #ffffff;
            border: 1px solid #E6E1D9;
            border-radius: 24px;
            overflow: hidden;
          }
          .header { background-color: #202124; padding: 28px 24px; text-align: center; }
          .header h1 { color: #F8F5EF; margin: 0; font-size: 22px; font-weight: 700; letter-spacing: 0.04em; }
          .content { padding: 32px 24px; }
          .footer {
            background-color: #F8F5EF;
            border-top: 1px solid #E6E1D9;
            padding: 20px;
            text-align: center;
            font-size: 12px;
            color: #202124;
            opacity: 0.55;
          }
          .btn {
            display: inline-block;
            background-color: #FF6B21;
            color: #ffffff !important;
            text-decoration: none;
            padding: 14px 28px;
            border-radius: 99px;
            font-weight: 600;
            font-size: 14px;
            margin: 16px 0;
          }
          table.order-table { width: 100%; border-collapse: collapse; margin: 16px 0; }
          table.order-table th {
            text-align: left; border-bottom: 1px solid #E6E1D9; padding: 10px 0;
            font-size: 12px; color: #202124; opacity: 0.55;
          }
          table.order-table td { padding: 12px 0; border-bottom: 1px solid #F3EFE6; font-size: 14px; }
          .totals-row td { border: none !important; padding: 6px 0; }
          .totals-row.grand-total td {
            border-top: 1px solid #E6E1D9 !important; padding-top: 12px; font-size: 16px; font-weight: 700;
          }
          .badge {
            display: inline-block; padding: 4px 10px; background-color: #FFD52E; color: #202124;
            border-radius: 99px; font-size: 11px; font-weight: 700; text-transform: uppercase;
          }
          .card { background-color: #F8F5EF; border-radius: 16px; padding: 18px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="wrapper">
          <div class="container">
            <div class="header"><h1>TOYING IDEA</h1></div>
            <div class="content">${bodyContent}</div>
            <div class="footer">&copy; ${new Date().getFullYear()} Toying Idea · Made in India · Cash on delivery</div>
          </div>
        </div>
      </body>
    </html>
  `;
}

function itemsRows(order: Order): string {
  return order.items
    .map(
      (item) => `
      <tr>
        <td>
          <strong style="color:#202124;">${escapeHtml(item.name)}</strong>
          ${(() => {
            const extra = formatLineOptions({ ...item.options, variantLabel: "" });
            return extra ? `<br><span style="font-size:11px;opacity:0.6;">${escapeHtml(extra)}</span>` : "";
          })()}
        </td>
        <td style="text-align:center;">${item.qty}</td>
        <td style="text-align:right;">${formatINR(item.price * item.qty)}</td>
      </tr>`
    )
    .join("");
}

function orderSummaryBlock(order: Order): string {
  return `
    <div class="card">
      <h3 style="margin:0 0 10px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;">Order summary</h3>
      <table style="width:100%;font-size:13px;">
        <tr>
          <td style="padding:4px 0;opacity:0.6;">Order number</td>
          <td style="padding:4px 0;font-weight:700;text-align:right;">#${order.orderNumber}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;opacity:0.6;">Payment</td>
          <td style="padding:4px 0;font-weight:600;text-align:right;text-transform:uppercase;">Cash on delivery</td>
        </tr>
        <tr>
          <td style="padding:4px 0;opacity:0.6;">Total due on delivery</td>
          <td style="padding:4px 0;font-weight:700;text-align:right;color:#FF6B21;">${formatINR(order.total)}</td>
        </tr>
      </table>
    </div>
    <h3 style="font-size:15px;margin:0 0 8px;">Items</h3>
    <table class="order-table">
      <thead>
        <tr>
          <th style="width:60%;">Item</th>
          <th style="width:15%;text-align:center;">Qty</th>
          <th style="width:25%;text-align:right;">Price</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRows(order)}
        <tr class="totals-row">
          <td colspan="2" style="opacity:0.6;padding-top:14px;">Subtotal</td>
          <td style="text-align:right;padding-top:14px;">${formatINR(order.subtotal)}</td>
        </tr>
        <tr class="totals-row">
          <td colspan="2" style="opacity:0.6;">Shipping</td>
          <td style="text-align:right;">${order.shipping === 0 ? "Free" : formatINR(order.shipping)}</td>
        </tr>
        <tr class="totals-row grand-total">
          <td colspan="2">Total (COD)</td>
          <td style="text-align:right;color:#FF6B21;">${formatINR(order.total)}</td>
        </tr>
      </tbody>
    </table>
  `;
}

function addressBlock(order: Order): string {
  const c = order.customer;
  const a = order.shippingAddress;
  return `
    <div style="margin:22px 0;">
      <h3 style="font-size:15px;margin:0 0 6px;">Ship to</h3>
      <p style="font-size:14px;margin:0;opacity:0.8;line-height:1.45;">
        ${escapeHtml(c?.name || "")}<br>
        ${escapeHtml(a?.line1 || "")}<br>
        ${a?.line2 ? `${escapeHtml(a.line2)}<br>` : ""}
        ${escapeHtml(`${a?.city || ""}, ${a?.state || ""} ${a?.pincode || ""}`)}<br>
        ${escapeHtml(a?.country || "India")}<br>
        ${c?.phone ? `Phone: ${escapeHtml(c.phone)}` : ""}
      </p>
    </div>
  `;
}

export async function sendEmail(
  to: string,
  subject: string,
  html: string,
  orderNumber: string,
  templateType: string,
  extras?: { replyTo?: string }
) {
  if (RESEND_API_KEY) {
    try {
      const payload: Record<string, unknown> = {
        from: FROM_EMAIL,
        to: [to],
        subject,
        html,
      };
      if (extras?.replyTo) payload.reply_to = extras.replyTo;
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${RESEND_API_KEY}`,
        },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Resend API Error: ${response.status} - ${errorText}`);
      }
      console.log(`✓ Email sent via Resend to ${to} (${subject})`);
      return;
    } catch (err) {
      console.error(`✗ Failed to send email via Resend:`, err);
    }
  }

  const localDir = path.join("/tmp", "ti-emails");
  const fileName = `${orderNumber}-${templateType}-${Date.now()}.html`;
  const filePath = path.join(localDir, fileName);
  try {
    await fs.mkdir(localDir, { recursive: true });
    await fs.writeFile(filePath, html, "utf8");
    console.log(`\n=================== [MOCK EMAIL] ===================`);
    console.log(`To:      ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Saved:   file://${filePath}`);
    console.log(`====================================================\n`);
  } catch (err) {
    console.error("✗ Failed to write mock email:", err);
  }
}

/** Customer confirmation after placing a COD order. */
export async function sendOrderConfirmationEmail(order: Order) {
  const customer = order.customer;
  if (!customer?.email) throw new Error("Order customer details are missing");

  const subject = `We got your order #${order.orderNumber}`;
  const bodyContent = `
    <h2 style="margin:0 0 12px;font-size:22px;font-weight:700;">Thanks, ${escapeHtml(customer.name)}.</h2>
    <p style="font-size:15px;line-height:1.55;opacity:0.85;margin:0 0 8px;">
      Your cash-on-delivery order is in. We’ll print it to order and ship across India.
    </p>
    <p style="font-size:14px;line-height:1.5;opacity:0.75;margin:0 0 4px;">
      To track status you’ll need your <strong>order number</strong> and either this email or the phone you used at checkout.
    </p>
    ${orderSummaryBlock(order)}
    ${addressBlock(order)}
    <center>
      <a href="${trackUrl(order)}" class="btn">Track your order</a>
    </center>
    <p style="font-size:13px;opacity:0.6;line-height:1.45;margin:18px 0 0;">
      Questions? Reply to this email or write to admin.toyingidea@gmail.com.
    </p>
  `;

  await sendEmail(customer.email, subject, getEmailLayout(subject, bodyContent), order.orderNumber, "confirmation", {
    replyTo: ADMIN_NOTIFY,
  });
}

/** Internal alert whenever a new store order is placed. */
export async function sendAdminNewOrderEmail(order: Order) {
  const customer = order.customer;
  const subject = `New COD order #${order.orderNumber} · ${formatINR(order.total)}`;
  const bodyContent = `
    <h2 style="margin:0 0 12px;font-size:20px;font-weight:700;">New order landed</h2>
    <p style="font-size:14px;line-height:1.5;opacity:0.8;margin:0;">
      ${customer?.name || "Customer"} just placed a cash-on-delivery order.
    </p>
    <div class="card">
      <table style="width:100%;font-size:13px;">
        <tr>
          <td style="padding:4px 0;opacity:0.6;">Order</td>
          <td style="padding:4px 0;font-weight:700;text-align:right;">#${order.orderNumber}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;opacity:0.6;">Customer</td>
          <td style="padding:4px 0;text-align:right;">${customer?.name || "—"}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;opacity:0.6;">Email</td>
          <td style="padding:4px 0;text-align:right;"><a href="mailto:${customer?.email || ""}">${customer?.email || "—"}</a></td>
        </tr>
        <tr>
          <td style="padding:4px 0;opacity:0.6;">Phone</td>
          <td style="padding:4px 0;text-align:right;">${customer?.phone || "—"}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;opacity:0.6;">Total COD</td>
          <td style="padding:4px 0;font-weight:700;text-align:right;color:#FF6B21;">${formatINR(order.total)}</td>
        </tr>
      </table>
    </div>
    ${orderSummaryBlock(order)}
    ${addressBlock(order)}
    ${
      order.notes
        ? `<p style="font-size:13px;"><strong>Customer notes:</strong> ${escapeHtml(order.notes)}</p>`
        : ""
    }
    <center>
      <a href="${SITE_URL}/admin/orders" class="btn">Open admin orders</a>
    </center>
  `;

  const recipients = new Set<string>([ADMIN_NOTIFY]);
  try {
    const settings = await getWorkshopSettings();
    if (settings.notifyEmail) recipients.add(settings.notifyEmail.toLowerCase());
  } catch (err) {
    console.error("Workshop notify email unavailable:", err);
  }
  for (const to of recipients) {
    await sendEmail(
      to,
      subject,
      getEmailLayout(subject, bodyContent),
      order.orderNumber,
      "admin-new-order",
      customer?.email ? { replyTo: customer.email } : undefined
    );
  }
}

export async function sendOrderStatusUpdateEmail(order: Order, note?: string) {
  const customer = order.customer;
  if (!customer?.email) throw new Error("Order customer details are missing");

  const subject = `Order update #${order.orderNumber} — ${order.status}`;
  const statusDescriptions: Record<string, string> = {
    pending: "Your order is pending review.",
    confirmed: "Your order is confirmed and queued for printing.",
    printing: "We’re printing your piece now.",
    "post-process": "Your piece is printed and being finished.",
    shipped: "Your order is with the courier.",
    delivered: "Your package was delivered.",
    cancelled: "Your order was cancelled.",
  };

  const statusNoteHtml = note
    ? `<div style="border-left:4px solid #FF6B21;padding-left:14px;margin:18px 0;font-size:14px;opacity:0.85;">${note}</div>`
    : "";

  const trackingInfoHtml =
    order.status === "shipped" && order.tracking?.number
      ? `
      <div class="card" style="font-size:13px;">
        <h4 style="margin:0 0 8px;font-size:12px;font-weight:700;color:#0F766E;text-transform:uppercase;">Shipment</h4>
        <p style="margin:0;opacity:0.8;">
          Carrier: <strong>${order.tracking.carrier || "Standard Delivery"}</strong><br>
          Tracking: <strong>${order.tracking.number}</strong>
        </p>
        ${
          order.tracking.url
            ? `<p style="margin:8px 0 0;"><a href="${order.tracking.url}" style="color:#FF6B21;font-weight:600;" target="_blank">Carrier tracking →</a></p>`
            : ""
        }
      </div>`
      : "";

  const bodyContent = `
    <h2 style="margin:0 0 12px;font-size:20px;font-weight:700;">Hi ${escapeHtml(customer.name)},</h2>
    <p style="font-size:15px;line-height:1.5;margin:0;">
      Order <strong>#${order.orderNumber}</strong> is now:
    </p>
    <div style="text-align:center;margin:28px 0;">
      <span class="badge" style="font-size:14px;padding:6px 16px;background-color:${
        order.status === "cancelled" ? "#FFECEC" : "#E2F5F6"
      };color:${order.status === "cancelled" ? "#C53030" : "#0F766E"};">
        ${order.status.toUpperCase()}
      </span>
      <p style="font-size:14px;opacity:0.65;margin:10px 0 0;">
        ${statusDescriptions[order.status] || "Status updated."}
      </p>
    </div>
    ${statusNoteHtml}
    ${trackingInfoHtml}
    <p style="font-size:13px;opacity:0.7;line-height:1.5;">
      Track with your order number plus the email or phone from checkout.
    </p>
    <center>
      <a href="${trackUrl(order)}" class="btn">Track order</a>
    </center>
  `;

  await sendEmail(
    customer.email,
    subject,
    getEmailLayout(subject, bodyContent),
    order.orderNumber,
    `status-${order.status}`,
    { replyTo: ADMIN_NOTIFY }
  );
}
