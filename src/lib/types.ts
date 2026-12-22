export type Category =
  | "Audio"
  | "Tech"
  | "Fashion"
  | "Footwear"
  | "Accessories"
  | "Home"
  | "Wellness";

export type ProductBadge = "Top pick" | "New" | "Best seller" | "Deal" | "Almost gone";

export interface Product {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  category: Category;
  brand: string;
  rating: number;
  reviewCount: number;
  stock: number;
  image: string;
  badge?: ProductBadge;
  colors: { name: string; hex: string; image?: string }[];
  video?: string;
  sizes?: string[];
  features: string[];
  specs: { label: string; value: string }[];
  isNew?: boolean;
  isBestSeller?: boolean;
  express: boolean;
  createdAt: string;
  sold: number;
  views: number;
}

export interface CartLine {
  id: string;
  productId: string;
  quantity: number;
  color?: string;
  size?: string;
}

export type ToastTone = "success" | "info" | "error";

export interface ToastMessage {
  id: number;
  title: string;
  message?: string;
  tone: ToastTone;
}

export interface CategoryFilter {
  id: string;
  label: string;
  description: string;
}

export interface CatalogFilters {
  category: string;
  brands: string[];
  price: [number, number];
  minRating: number;
  delivery: "standard" | "express";
  inStockOnly: boolean;
  sort: SortKey;
}

export type SortKey = "featured" | "newest" | "price-asc" | "price-desc" | "rating";
