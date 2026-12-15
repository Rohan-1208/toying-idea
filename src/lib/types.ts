import type { CustomizationField, ProductSpec } from "./product-details";
export interface ProductVariant {
  id: string;
  label: string;
  material?: string;
  finish?: string;
  size?: string;
  inStock?: boolean;
  price: { currency: string; amount: number };
  /** Filament colours of this option, shown when it is picked. */
  colors?: string[];
  /** Photo of this option (one of the product's images), shown when it is picked. */
  image?: string;
}

/** bundle = single product price (variants list what's included); variant = pick option with its own price */
export type ProductPricingMode = "bundle" | "variant";

export interface Product {
  _id?: string;
  name: string;
  slug: string;
  sku?: string;
  tagline?: string;
  description?: string;
  shortDescription?: string;
  price: number;
  compareAtPrice?: number | null;
  currency?: string;
  category?: string;
  categories?: string[];
  collectionName?: string;
  tags?: string[];
  badges?: string[];
  images?: string[];
  thumbnail?: string;
  material?: string;
  finishes?: string[];
  colors?: string[];
  variants?: ProductVariant[];
  pricingMode?: ProductPricingMode;
  specs?: ProductSpec[];
  customizations?: CustomizationField[];
  stock?: number;
  lowStockThreshold?: number;
  inStock?: boolean;
  featured?: boolean;
  featuredRank?: number | null;
  rating?: number;
  reviewCount?: number;
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartLine {
  key: string;
  slug: string;
  productId?: string;
  name: string;
  price: number;
  qty: number;
  image?: string;
  options?: Record<string, string>;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "printing"
  | "post-process"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface OrderTracking {
  carrier?: string;
  number?: string;
  url?: string;
  estimatedDelivery?: string;
}

export interface OrderStatusEvent {
  status: string;
  note?: string;
  at?: string;
}

export interface OrderItem {
  productId?: string;
  slug?: string;
  sku?: string;
  name: string;
  price: number;
  qty: number;
  image?: string;
  options?: Record<string, string>;
}

export interface Order {
  _id?: string;
  orderNumber: string;
  customer: { name: string; email: string; phone?: string };
  shippingAddress?: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  currency?: string;
  status: OrderStatus;
  paymentStatus?: "unpaid" | "paid" | "refunded";
  paymentMethod?: string;
  tracking?: OrderTracking;
  statusHistory?: OrderStatusEvent[];
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** Public tracking payload from /api/track */
export interface TrackedOrder {
  orderNumber: string;
  email: string;
  financialStatus: string;
  fulfillmentStatus: string;
  processedAt?: string;
  statusPageUrl?: string;
  items: Array<{ title: string; quantity: number }>;
  fulfillments: Array<{
    status: string;
    carrier?: string;
    number?: string;
    url?: string;
    createdAt?: string;
  }>;
  step: TrackStep;
  history?: Array<{ step: TrackStep; at: string }>;
  estimatedDelivery?: string;
  destination?: string;
  customerName?: string;
}

export type TrackStep = "placed" | "confirmed" | "printing" | "shipped" | "delivered" | "cancelled";

export type InquiryType = "pyot" | "gifting" | "contact";

export type InquiryStatus =
  | "new"
  | "in-review"
  | "quoted"
  | "approved"
  | "printing"
  | "completed"
  | "closed";

export interface PyotDetails {
  fileLinks?: string;
  fileNames?: string;
  material?: string;
  finish?: string;
  color?: string;
  quantity?: string;
  scale?: string;
}

export interface GiftingDetails {
  occasion?: string;
  quantity?: string;
  budget?: string;
  brandingNotes?: string;
  deliveryDate?: string;
}

export interface InquiryQuote {
  amount?: number;
  currency?: string;
  note?: string;
  validUntil?: string;
}

export interface Inquiry {
  _id?: string;
  type: InquiryType;
  name: string;
  email: string;
  phone?: string;
  message?: string;
  pyot?: PyotDetails;
  gifting?: GiftingDetails;
  contact?: { subject?: string };
  details?: Record<string, unknown>;
  quote?: InquiryQuote;
  status?: InquiryStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface Review {
  _id?: string;
  slug: string;
  authorName: string;
  rating: number;
  title?: string;
  body: string;
  images?: string[];
  status?: "pending" | "approved" | "rejected";
  verifiedPurchase?: boolean;
  createdAt?: string;
}

export interface StudioDraft {
  _id: string;
  id?: string;
  agent: string;
  status: "pending" | "approved" | "rejected" | string;
  title: string;
  payload: Record<string, unknown>;
  created_at?: string;
  updated_at?: string;
}

export interface PrintJob {
  id: string;
  order_id?: string;
  order_number: string;
  sku?: string;
  qty: number;
  status: string;
  printer?: string;
  due_at?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export interface InventoryMovement {
  _id?: string;
  productId?: string;
  slug: string;
  sku?: string;
  delta: number;
  stockAfter: number;
  reason: string;
  orderNumber?: string;
  note?: string;
  actor?: string;
  createdAt?: string;
}
