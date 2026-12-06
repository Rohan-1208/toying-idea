/** Public storefront facts and contact channels. Keep claims aligned with checkout. */

export const SITE = {
  name: "Toying Idea",
  email: "admin.toyingidea@gmail.com",
  instagramUrl: "https://www.instagram.com/toying_idea/",
  instagramHandle: "@toying_idea",
  linkedinUrl: "https://www.linkedin.com/company/toying-idea",
  /** Digits only, with country code. Set VITE_WHATSAPP_NUMBER in .env / Vercel. */
  whatsappNumber: String(import.meta.env.VITE_WHATSAPP_NUMBER || "").replace(/\D/g, ""),
  shippingFee: 99,
  freeShippingAt: 1500,
  payment: "Cash on delivery",
  madeIn: "India",
} as const;

export const TRUST = [
  { title: "Made to order", body: "Printed after you buy — not pulled from a warehouse shelf." },
  { title: "Cash on delivery", body: "Pay when the piece arrives." },
  { title: `Free over ₹${SITE.freeShippingAt.toLocaleString("en-IN")}`, body: `Otherwise shipping is ₹${SITE.shippingFee} across India.` },
  { title: "Approve custom work", body: "Nothing custom is printed until you say yes to the look and price." },
] as const;

export function whatsappHref(message?: string): string | null {
  if (!SITE.whatsappNumber) return null;
  const text =
    message ||
    "Hi Toying Idea — I have a question about a product / custom order.";
  return `https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

export function mailtoHref(subject?: string): string {
  const q = subject ? `?subject=${encodeURIComponent(subject)}` : "";
  return `mailto:${SITE.email}${q}`;
}
