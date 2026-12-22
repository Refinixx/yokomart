export type StoreOrderStatus = "Processing" | "In transit" | "Delivered" | "Returned" | "Cancelled";

export interface StoreOrderStep {
  label: string;
  date: string;
  done: boolean;
}

export interface StoreOrder {
  id: string;
  placed: string;
  status: StoreOrderStatus;
  total: number;
  subtotal: number;
  delivery: number;
  discount: number;
  items: { productId: string; qty: number; color?: string; size?: string }[];
  carrier: string;
  tracking: string;
  eta: string;
  address: string;
  payment: string;
  paymentStatus?: "Paid" | "Pending" | "Refunded";
  steps: StoreOrderStep[];
}

export const STORE_ORDERS: StoreOrder[] = [
  {
    id: "YM-48213",
    placed: "Dec 18, 2026",
    status: "Processing",
    total: 317,
    subtotal: 293,
    delivery: 24,
    discount: 0,
    items: [
      { productId: "p-01", qty: 1, color: "Midnight" },
      { productId: "p-12", qty: 2, color: "Amber Glass" },
    ],
    carrier: "Yoka Express",
    tracking: "YX-8842-1903",
    eta: "Dec 20 – Dec 21",
    address: "Ava Thompson · 214 Maple St, Brooklyn, NY 11201",
    payment: "Visa ending 4242",
    paymentStatus: "Paid",
    steps: [
      { label: "Order placed", date: "Dec 18, 9:12 AM", done: true },
      { label: "Packed", date: "Dec 18, 2:40 PM", done: true },
      { label: "Shipped", date: "Expected Dec 19", done: false },
      { label: "Delivered", date: "Est. Dec 20 – 21", done: false },
    ],
  },
  {
    id: "YM-47982",
    placed: "Dec 12, 2026",
    status: "In transit",
    total: 88,
    subtotal: 88,
    delivery: 0,
    discount: 0,
    items: [{ productId: "p-14", qty: 1, color: "Heather Grey", size: "M" }],
    carrier: "Yoka Express",
    tracking: "YX-7710-5524",
    eta: "Tomorrow, Dec 19 by 8pm",
    address: "Ava Thompson · 214 Maple St, Brooklyn, NY 11201",
    payment: "Visa ending 4242",
    paymentStatus: "Paid",
    steps: [
      { label: "Order placed", date: "Dec 12, 6:04 PM", done: true },
      { label: "Packed", date: "Dec 13, 10:18 AM", done: true },
      { label: "Shipped", date: "Dec 17, 4:32 PM", done: true },
      { label: "Out for delivery", date: "Dec 18, 8:05 AM", done: true },
      { label: "Delivered", date: "Est. Dec 19", done: false },
    ],
  },
  {
    id: "YM-47551",
    placed: "Nov 28, 2026",
    status: "Delivered",
    total: 275,
    subtotal: 263,
    delivery: 12,
    discount: 0,
    items: [
      { productId: "p-02", qty: 1, color: "Graphite", size: "44 mm" },
      { productId: "p-11", qty: 1, color: "Ink" },
    ],
    carrier: "Yoka Express",
    tracking: "YX-6624-0819",
    eta: "Delivered Dec 1, 2026",
    address: "Ava Thompson · 214 Maple St, Brooklyn, NY 11201",
    payment: "Mastercard ending 8810",
    paymentStatus: "Paid",
    steps: [
      { label: "Order placed", date: "Nov 28, 11:42 AM", done: true },
      { label: "Packed", date: "Nov 28, 3:15 PM", done: true },
      { label: "Shipped", date: "Nov 29, 9:20 AM", done: true },
      { label: "Out for delivery", date: "Dec 1, 7:48 AM", done: true },
      { label: "Delivered", date: "Dec 1, 1:26 PM", done: true },
    ],
  },
];
