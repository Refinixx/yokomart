export type OrderStatus = "Processing" | "Shipped" | "Delivered" | "Refunded" | "Cancelled";
export type PaymentStatus = "Paid" | "Pending" | "Refunded";
export type OrderChannel = "YokaMart" | "Pop-up";
export type ShippingMethod = "Express" | "Standard" | "Pickup";
export type CustomerSegment = "VIP" | "Loyal" | "New" | "At risk";

export interface AdminOrder {
  id: string;
  customer: string;
  email: string;
  avatar?: string;
  date: string;
  time: string;
  items: { productId: string; qty: number }[];
  total: number;
  status: OrderStatus;
  payment: PaymentStatus;
  shipping: ShippingMethod;
  channel: OrderChannel;
  city: string;
  country: string;
}

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  avatar: string;
  location: string;
  orders: number;
  spent: number;
  segment: CustomerSegment;
  lastOrder: string;
  joined: string;
}

export const ADMIN_ORDERS: AdminOrder[] = [
  {
    id: "YM-48213",
    customer: "Ava Thompson",
    email: "ava.thompson@example.com",
    avatar: "/avatars/1.jpg",
    date: "Dec 18, 2026",
    time: "10:24 AM",
    items: [
      { productId: "p-01", qty: 1 },
      { productId: "p-12", qty: 2 },
    ],
    total: 317,
    status: "Processing",
    payment: "Paid",
    shipping: "Express",
    channel: "YokaMart",
    city: "Brooklyn, NY",
    country: "United States",
  },
  {
    id: "YM-48212",
    customer: "Marcus Reid",
    email: "marcus.reid@example.com",
    avatar: "/avatars/2.jpg",
    date: "Dec 18, 2026",
    time: "9:02 AM",
    items: [{ productId: "p-14", qty: 2 }],
    total: 176,
    status: "Processing",
    payment: "Paid",
    shipping: "Standard",
    channel: "YokaMart",
    city: "Austin, TX",
    country: "United States",
  },
  {
    id: "YM-48211",
    customer: "Sofia Chen",
    email: "sofia.chen@example.com",
    avatar: "/avatars/3.jpg",
    date: "Dec 17, 2026",
    time: "7:41 PM",
    items: [
      { productId: "p-02", qty: 1 },
      { productId: "p-09", qty: 1 },
    ],
    total: 340,
    status: "Shipped",
    payment: "Paid",
    shipping: "Express",
    channel: "YokaMart",
    city: "San Francisco, CA",
    country: "United States",
  },
  {
    id: "YM-48210",
    customer: "Daniel Okafor",
    email: "daniel.okafor@example.com",
    avatar: "/avatars/4.jpg",
    date: "Dec 17, 2026",
    time: "3:18 PM",
    items: [{ productId: "p-06", qty: 1 }],
    total: 341,
    status: "Shipped",
    payment: "Paid",
    shipping: "Express",
    channel: "YokaMart",
    city: "London",
    country: "United Kingdom",
  },
  {
    id: "YM-48209",
    customer: "Maya Patel",
    email: "maya.patel@example.com",
    avatar: "/avatars/5.jpg",
    date: "Dec 17, 2026",
    time: "11:52 AM",
    items: [
      { productId: "p-03", qty: 1 },
      { productId: "p-15", qty: 1 },
    ],
    total: 328,
    status: "Delivered",
    payment: "Paid",
    shipping: "Standard",
    channel: "YokaMart",
    city: "Toronto, ON",
    country: "Canada",
  },
  {
    id: "YM-48208",
    customer: "Elias Berg",
    email: "elias.berg@example.com",
    avatar: "/avatars/6.jpg",
    date: "Dec 16, 2026",
    time: "6:07 PM",
    items: [{ productId: "p-10", qty: 1 }],
    total: 432,
    status: "Delivered",
    payment: "Paid",
    shipping: "Standard",
    channel: "Pop-up",
    city: "Copenhagen",
    country: "Denmark",
  },
  {
    id: "YM-48207",
    customer: "Zoe Laurent",
    email: "zoe.laurent@example.com",
    avatar: "/avatars/7.jpg",
    date: "Dec 16, 2026",
    time: "1:33 PM",
    items: [
      { productId: "p-04", qty: 1 },
      { productId: "p-19", qty: 1 },
    ],
    total: 310,
    status: "Shipped",
    payment: "Paid",
    shipping: "Express",
    channel: "YokaMart",
    city: "Paris",
    country: "France",
  },
  {
    id: "YM-48206",
    customer: "Nina Alvarez",
    email: "nina.alvarez@example.com",
    avatar: "/avatars/8.jpg",
    date: "Dec 16, 2026",
    time: "10:15 AM",
    items: [{ productId: "p-13", qty: 1 }],
    total: 1111,
    status: "Delivered",
    payment: "Paid",
    shipping: "Express",
    channel: "YokaMart",
    city: "Miami, FL",
    country: "United States",
  },
  {
    id: "YM-48205",
    customer: "Ava Thompson",
    email: "ava.thompson@example.com",
    avatar: "/avatars/1.jpg",
    date: "Dec 15, 2026",
    time: "8:44 PM",
    items: [{ productId: "p-20", qty: 1 }],
    total: 385,
    status: "Refunded",
    payment: "Refunded",
    shipping: "Standard",
    channel: "YokaMart",
    city: "Brooklyn, NY",
    country: "United States",
  },
  {
    id: "YM-48204",
    customer: "Liam Walsh",
    email: "liam.walsh@example.com",
    date: "Dec 15, 2026",
    time: "4:20 PM",
    items: [
      { productId: "p-05", qty: 1 },
      { productId: "p-08", qty: 1 },
    ],
    total: 228,
    status: "Processing",
    payment: "Paid",
    shipping: "Standard",
    channel: "YokaMart",
    city: "Dublin",
    country: "Ireland",
  },
  {
    id: "YM-48203",
    customer: "Hana Sato",
    email: "hana.sato@example.com",
    date: "Dec 15, 2026",
    time: "11:09 AM",
    items: [
      { productId: "p-07", qty: 1 },
      { productId: "p-11", qty: 1 },
    ],
    total: 205,
    status: "Shipped",
    payment: "Paid",
    shipping: "Standard",
    channel: "YokaMart",
    city: "Tokyo",
    country: "Japan",
  },
  {
    id: "YM-48202",
    customer: "Noah Williams",
    email: "noah.williams@example.com",
    date: "Dec 14, 2026",
    time: "2:37 PM",
    items: [
      { productId: "p-18", qty: 1 },
      { productId: "p-17", qty: 1 },
    ],
    total: 204,
    status: "Delivered",
    payment: "Paid",
    shipping: "Pickup",
    channel: "Pop-up",
    city: "Brooklyn, NY",
    country: "United States",
  },
  {
    id: "YM-47982",
    customer: "Ava Thompson",
    email: "ava.thompson@example.com",
    avatar: "/avatars/1.jpg",
    date: "Dec 12, 2026",
    time: "6:04 PM",
    items: [{ productId: "p-14", qty: 1 }],
    total: 88,
    status: "Shipped",
    payment: "Paid",
    shipping: "Standard",
    channel: "YokaMart",
    city: "Brooklyn, NY",
    country: "United States",
  },
  {
    id: "YM-47551",
    customer: "Ava Thompson",
    email: "ava.thompson@example.com",
    avatar: "/avatars/1.jpg",
    date: "Nov 28, 2026",
    time: "11:42 AM",
    items: [
      { productId: "p-02", qty: 1 },
      { productId: "p-11", qty: 1 },
    ],
    total: 275,
    status: "Delivered",
    payment: "Paid",
    shipping: "Standard",
    channel: "YokaMart",
    city: "Brooklyn, NY",
    country: "United States",
  },
];

export const ADMIN_CUSTOMERS: AdminCustomer[] = [
  {
    id: "c-01",
    name: "Ava Thompson",
    email: "ava.thompson@example.com",
    avatar: "/avatars/1.jpg",
    location: "Brooklyn, NY",
    orders: 14,
    spent: 2840,
    segment: "VIP",
    lastOrder: "Dec 18, 2026",
    joined: "Mar 2025",
  },
  {
    id: "c-02",
    name: "Nina Alvarez",
    email: "nina.alvarez@example.com",
    avatar: "/avatars/8.jpg",
    location: "Miami, FL",
    orders: 9,
    spent: 3125,
    segment: "VIP",
    lastOrder: "Dec 16, 2026",
    joined: "Jun 2025",
  },
  {
    id: "c-03",
    name: "Sofia Chen",
    email: "sofia.chen@example.com",
    avatar: "/avatars/3.jpg",
    location: "San Francisco, CA",
    orders: 7,
    spent: 1460,
    segment: "Loyal",
    lastOrder: "Dec 17, 2026",
    joined: "Jan 2026",
  },
  {
    id: "c-04",
    name: "Marcus Reid",
    email: "marcus.reid@example.com",
    avatar: "/avatars/2.jpg",
    location: "Austin, TX",
    orders: 6,
    spent: 892,
    segment: "Loyal",
    lastOrder: "Dec 18, 2026",
    joined: "Feb 2026",
  },
  {
    id: "c-05",
    name: "Maya Patel",
    email: "maya.patel@example.com",
    avatar: "/avatars/5.jpg",
    location: "Toronto, ON",
    orders: 5,
    spent: 764,
    segment: "Loyal",
    lastOrder: "Dec 17, 2026",
    joined: "Apr 2026",
  },
  {
    id: "c-06",
    name: "Daniel Okafor",
    email: "daniel.okafor@example.com",
    avatar: "/avatars/4.jpg",
    location: "London, UK",
    orders: 3,
    spent: 521,
    segment: "New",
    lastOrder: "Dec 17, 2026",
    joined: "Nov 2026",
  },
  {
    id: "c-07",
    name: "Zoe Laurent",
    email: "zoe.laurent@example.com",
    avatar: "/avatars/7.jpg",
    location: "Paris, France",
    orders: 4,
    spent: 688,
    segment: "New",
    lastOrder: "Dec 16, 2026",
    joined: "Oct 2026",
  },
  {
    id: "c-08",
    name: "Elias Berg",
    email: "elias.berg@example.com",
    avatar: "/avatars/6.jpg",
    location: "Copenhagen, DK",
    orders: 8,
    spent: 1730,
    segment: "VIP",
    lastOrder: "Dec 16, 2026",
    joined: "Sep 2025",
  },
  {
    id: "c-09",
    name: "Liam Walsh",
    email: "liam.walsh@example.com",
    avatar: "/avatars/2.jpg",
    location: "Dublin, Ireland",
    orders: 2,
    spent: 228,
    segment: "New",
    lastOrder: "Dec 15, 2026",
    joined: "Dec 2026",
  },
  {
    id: "c-10",
    name: "Hana Sato",
    email: "hana.sato@example.com",
    avatar: "/avatars/5.jpg",
    location: "Tokyo, Japan",
    orders: 11,
    spent: 1980,
    segment: "VIP",
    lastOrder: "Dec 15, 2026",
    joined: "May 2025",
  },
  {
    id: "c-11",
    name: "Noah Williams",
    email: "noah.williams@example.com",
    avatar: "/avatars/4.jpg",
    location: "Brooklyn, NY",
    orders: 4,
    spent: 476,
    segment: "At risk",
    lastOrder: "Dec 14, 2026",
    joined: "Feb 2026",
  },
  {
    id: "c-12",
    name: "Ines Moreau",
    email: "ines.moreau@example.com",
    avatar: "/avatars/3.jpg",
    location: "Lyon, France",
    orders: 6,
    spent: 940,
    segment: "At risk",
    lastOrder: "Aug 22, 2026",
    joined: "Jan 2026",
  },
];

export type RangeKey = "7D" | "30D" | "90D";

export interface RevenuePoint {
  label: string;
  value: number;
}

export const REVENUE_SERIES: Record<RangeKey, RevenuePoint[]> = {
  "7D": [
    { label: "Fri", value: 2680 },
    { label: "Sat", value: 2370 },
    { label: "Sun", value: 2440 },
    { label: "Mon", value: 2790 },
    { label: "Tue", value: 2830 },
    { label: "Wed", value: 2610 },
    { label: "Thu", value: 3220 },
  ],
  "30D": [
    1120, 1290, 1180, 1460, 1390, 1720, 1880, 1540, 1620, 1490, 1760, 2010, 1890, 1740, 2150, 1980,
    1820, 2240, 2390, 2110, 2050, 2420, 2280, 2160, 2510, 2680, 2370, 2440, 2790, 2830,
  ].map((value, index) => ({
    label: index < 12 ? `Nov ${19 + index}` : `Dec ${index - 11}`,
    value,
  })),
  "90D": [
    { label: "Sep 21", value: 9800 },
    { label: "Sep 28", value: 10400 },
    { label: "Oct 5", value: 11250 },
    { label: "Oct 12", value: 11900 },
    { label: "Oct 19", value: 10800 },
    { label: "Oct 26", value: 12300 },
    { label: "Nov 2", value: 12900 },
    { label: "Nov 9", value: 12600 },
    { label: "Nov 16", value: 13400 },
    { label: "Nov 23", value: 12100 },
    { label: "Nov 30", value: 13800 },
    { label: "Dec 7", value: 14500 },
    { label: "Dec 14", value: 15430 },
  ],
};

export const OVERVIEW_STATS = [
  {
    label: "Total revenue",
    value: "$59,310",
    delta: "+12.8%",
    note: "vs. last 30 days",
    tone: "peach",
    icon: "revenue",
    spark: [18, 22, 20, 26, 24, 30, 28, 34, 31, 38],
  },
  {
    label: "Orders",
    value: "1,284",
    delta: "+8.2%",
    note: "vs. last 30 days",
    tone: "sky",
    icon: "orders",
    spark: [20, 24, 22, 28, 26, 25, 30, 32, 30, 36],
  },
  {
    label: "New customers",
    value: "412",
    delta: "+5.4%",
    note: "vs. last 30 days",
    tone: "mint",
    icon: "customers",
    spark: [14, 18, 16, 20, 22, 21, 25, 23, 27, 29],
  },
  {
    label: "Conversion rate",
    value: "3.84%",
    delta: "+0.6%",
    note: "vs. last 30 days",
    tone: "lilac",
    icon: "conversion",
    spark: [22, 20, 24, 23, 26, 25, 28, 27, 31, 32],
  },
] as const;

export const CUSTOMER_STATS = [
  { label: "Total customers", value: "8,942", delta: "+6.1%", tone: "sky" },
  { label: "New this month", value: "412", delta: "+5.4%", tone: "mint" },
  { label: "Average lifetime value", value: "$214", delta: "+3.2%", tone: "peach" },
  { label: "Repeat purchase rate", value: "38.2%", delta: "+1.8%", tone: "lilac" },
];

export const ACTIVITIES = [
  {
    id: 1,
    title: "New order #YM-48213",
    detail: "Ava Thompson · $317.00",
    time: "2 min ago",
    tone: "violet",
    avatar: "/avatars/1.jpg",
  },
  {
    id: 2,
    title: "Low stock alert",
    detail: "Moto Leather Jacket · 4 left",
    time: "18 min ago",
    tone: "amber",
    avatar: "/products/moto-jacket.jpg",
  },
  {
    id: 3,
    title: "New 5-star review",
    detail: "Pulse Studio Headphones · “Superb sound.”",
    time: "42 min ago",
    tone: "mint",
    avatar: "/products/pulse-headphones.jpg",
  },
  {
    id: 4,
    title: "Order #YM-48207 shipped",
    detail: "Zoe Laurent · Paris, France",
    time: "1 hr ago",
    tone: "sky",
    avatar: "/avatars/7.jpg",
  },
  {
    id: 5,
    title: "Yoka Club milestone",
    detail: "1,200 members unlocked early drops",
    time: "3 hrs ago",
    tone: "violet",
    avatar: "",
  },
];

export const TRAFFIC_SOURCES = [
  { name: "Organic search", visits: 48600, share: 38, color: "#5b5bf6" },
  { name: "Direct", visits: 30720, share: 24, color: "#7c6cf8" },
  { name: "Social", visits: 23040, share: 18, color: "#3b9df7" },
  { name: "Email", visits: 15360, share: 12, color: "#f0a35e" },
  { name: "Paid campaigns", visits: 10240, share: 8, color: "#6cd3a1" },
];

export const FUNNEL_STAGES = [
  { label: "Sessions", value: 128400, display: "128.4k", width: 100, color: "#5b5bf6" },
  { label: "Product views", value: 86200, display: "86.2k", width: 74, color: "#6f6bf7" },
  { label: "Added to cart", value: 21480, display: "21.5k", width: 52, color: "#7f8bf9" },
  { label: "Reached checkout", value: 9260, display: "9.3k", width: 34, color: "#4aa6f8" },
  { label: "Purchased", value: 4930, display: "4.9k", width: 20, color: "#6cd3a1" },
];

export const CATEGORY_REVENUE = [
  { name: "Tech", share: 34, color: "#5b5bf6" },
  { name: "Fashion", share: 24, color: "#8b6df8" },
  { name: "Audio", share: 19, color: "#3b9df7" },
  { name: "Home", share: 11, color: "#f6b26b" },
  { name: "Accessories", share: 7, color: "#6cd3a1" },
  { name: "Other", share: 5, color: "#f08aa5" },
];

export const ANALYTICS_BY_RANGE = {
  "7D": {
    revenue: "$19,940",
    orders: "412",
    conversion: "4.12%",
    aov: "$92.40",
    returning: "36.8%",
    delta: "+9.4%",
  },
  "30D": {
    revenue: "$59,310",
    orders: "1,284",
    conversion: "3.84%",
    aov: "$88.10",
    returning: "38.2%",
    delta: "+12.8%",
  },
  "90D": {
    revenue: "$161,180",
    orders: "3,690",
    conversion: "3.61%",
    aov: "$86.70",
    returning: "37.4%",
    delta: "+18.1%",
  },
} as const;

export const RETENTION = [
  { label: "Week 0", value: 100 },
  { label: "Week 1", value: 42 },
  { label: "Week 2", value: 28 },
  { label: "Week 3", value: 21 },
  { label: "Week 4", value: 17 },
];

export const ORDER_STATUSES: OrderStatus[] = [
  "Processing",
  "Shipped",
  "Delivered",
  "Refunded",
  "Cancelled",
];

export const DISPLAY_DATE = "December 18, 2026";
