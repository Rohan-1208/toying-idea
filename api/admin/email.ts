import type { VercelRequest, VercelResponse } from "@vercel/node";
import { withApi, methodNotAllowed, readBody } from "../_lib/http.js";
import { getSupabase } from "../_lib/supabase.js";
import { throwIf } from "../_lib/map.js";
import { verifyAdmin } from "../_lib/auth.js";
import { sendEmail } from "../_lib/mail.js";

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function textToHtml(text: string) {
  return `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:15px;line-height:1.6;color:#202124;">
    ${escapeHtml(text).replace(/\n/g, "<br/>")}
    <hr style="border:none;border-top:1px solid #e6e1d9;margin:24px 0"/>
    <p style="font-size:12px;color:#6b6b68;">Toying Idea · <a href="https://toying-idea.vercel.app">toying-idea.vercel.app</a></p>
  </div>`;
}

export default withApi(async (req: VercelRequest, res: VercelResponse) => {
  if (req.method !== "POST") return methodNotAllowed(res, ["POST"]);
  verifyAdmin(req);

  const body = readBody<{
    to?: string;
    subject?: string;
    body?: string;
    html?: string;
    inquiryId?: string;
  }>(req);

  const to = String(body.to || "")
    .trim()
    .toLowerCase();
  const subject = String(body.subject || "").trim();
  const text = String(body.body || "").trim();
  const html = body.html ? String(body.html) : text ? textToHtml(text) : "";

  if (!to || !to.includes("@")) throw new Error("Valid recipient email is required");
  if (!subject) throw new Error("Subject is required");
  if (!html) throw new Error("Message body is required");

  await sendEmail(to, subject, html, body.inquiryId || "compose", "admin-compose", {
    replyTo: process.env.ORDER_NOTIFY_EMAIL || process.env.ADMIN_NOTIFY_EMAIL || undefined,
  });

  let inquiry = null;
  if (body.inquiryId) {
    const sb = getSupabase();
    const { data, error } = await sb
      .from("inquiries")
      .update({ status: "closed", updated_at: new Date().toISOString() })
      .eq("id", body.inquiryId)
      .select("*")
      .maybeSingle();
    throwIf(error);
    inquiry = data;
  }

  res.status(200).json({ ok: true, inquiry: inquiry || undefined });
});
