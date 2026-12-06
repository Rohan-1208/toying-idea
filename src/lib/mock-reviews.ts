import type { Review } from "./types";

/** Sample reviews shown when the live feed is empty. */
export const MOCK_REVIEWS: Review[] = [
  {
    _id: "mock-1",
    slug: "site",
    authorName: "Ananya R.",
    rating: 5,
    title: "Desk looks finished now",
    body: "Ordered a figurine for my brother’s birthday. Colour matched the photos and it arrived well packed. COD was easy.",
    images: ["/campaigns/pyot-combo.jpg"],
    status: "approved",
    createdAt: "2026-09-12T10:00:00.000Z",
  },
  {
    _id: "mock-2",
    slug: "site",
    authorName: "Karthik M.",
    rating: 5,
    title: "F1 piece is a hit",
    body: "Got the track map for my office. Friends keep asking where it’s from. Printing quality is clean — no rough edges.",
    images: ["/campaigns/f1-2026.jpg"],
    status: "approved",
    createdAt: "2026-09-28T10:00:00.000Z",
  },
  {
    _id: "mock-3",
    slug: "site",
    authorName: "Meera S.",
    rating: 4,
    title: "Sweet Valentine gift",
    body: "Custom colour request was quoted first, then printed after I said yes. Took a few days longer than listed stock, but worth it.",
    images: ["/campaigns/valentines.jpg"],
    status: "approved",
    createdAt: "2026-10-05T10:00:00.000Z",
  },
  {
    _id: "mock-4",
    slug: "site",
    authorName: "Rohan P.",
    rating: 5,
    title: "Will order again",
    body: "Keyring for my bag — light, sturdy, and the finish looks premium. Tracking with order number + phone worked fine.",
    status: "approved",
    createdAt: "2026-10-18T10:00:00.000Z",
  },
];
