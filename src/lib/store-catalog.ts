"use client";

import { useMemo, useSyncExternalStore } from "react";
import { PRODUCTS, PRODUCT_MAP } from "@/lib/products";
import { ADMIN_PRODUCTS_EVENT, ADMIN_PRODUCTS_KEY } from "@/lib/catalog";
import type { Category, Product } from "@/lib/types";

interface AdminRow {
  id: string;
  name?: string;
  brand?: string;
  category?: Category;
  price?: number;
  compareAtPrice?: number;
  stock?: number;
  sold?: number;
  rating?: number;
  reviewCount?: number;
  image?: string;
  images?: string[];
  featuredImage?: string;
  videos?: string[];
  description?: string;
  shortDescription?: string;
  longDescription?: string;
  tags?: string[];
  colors?: string[];
  colorHexes?: Record<string, string>;
  colorImages?: Record<string, string>;
  sizes?: string[];
  attributes?: { name: string; value: string }[];
  sku?: string;
  status?: string;
}

const FALLBACK_HEX: Record<string, string> = {
  Midnight: "#1D1D24", Sand: "#D8C7AD", Lilac: "#9A86F7", Sage: "#9EAF9C", Cloud: "#F2F2F4",
  Butter: "#F6D960", Tobacco: "#A45A35", Cobalt: "#3F63F4", Rose: "#E66A96", Graphite: "#2B2B31",
  Silver: "#D7D9DE", Onyx: "#24242A", Bone: "#E8E2D6", Red: "#D63B3B", Blue: "#2563EB", Yellow: "#F1CF4F", Green: "#16A34A", Pink: "#EF7FA5",
};

const POPULAR_BRANDS = ["Nike", "Canon", "Toyota", "Yoka Custom Merchandise"];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function mapAdminRow(row: AdminRow, usedSlugs: Set<string>): Product | null {
  if (!row || typeof row.id !== "string" || !row.name) return null;
  const base = PRODUCT_MAP[row.id];
  const name = String(row.name);
  const description = row.longDescription?.trim() || row.description?.trim() || row.shortDescription?.trim() || base?.description || "";
  const tagline = row.shortDescription?.trim() || base?.tagline || description.split(/[.!?]/)[0]?.trim() || name;
  const images = Array.isArray(row.images) ? row.images.filter(Boolean) : [];
  const image = row.featuredImage || images[0] || row.image || base?.image || "/products/pulse-headphones.jpg";
  const tags = Array.isArray(row.tags) ? row.tags.map((tag) => String(tag).toLowerCase()) : [];
  const attributes = Array.isArray(row.attributes) ? row.attributes.filter((item) => item?.name && item?.value) : [];
  const colorNames = Array.isArray(row.colors) && row.colors.length > 0 ? row.colors : (base?.colors.map((color) => color.name) ?? []);
  const colors = colorNames.map((colorName) => {
    const baseColor = base?.colors.find((color) => color.name === colorName);
    const overriddenImage =
      row.colorImages && Object.prototype.hasOwnProperty.call(row.colorImages, colorName)
        ? row.colorImages[colorName]
        : undefined;
    const imageValue = overriddenImage !== undefined ? overriddenImage : baseColor?.image;
    return {
      name: colorName,
      hex: row.colorHexes?.[colorName] || baseColor?.hex || FALLBACK_HEX[colorName] || "#8d87a2",
      ...(imageValue ? { image: imageValue } : {}),
    };
  });

  let slug = base?.slug || slugify(name) || `product-${row.id}`;
  if (usedSlugs.has(slug)) slug = `${slug}-${slugify(row.id)}`;
  usedSlugs.add(slug);

  const badges = tags.includes("new") ? "New" : row.compareAtPrice ? "Deal" : tags.includes("bestseller") ? "Best seller" : undefined;
  const video = Array.isArray(row.videos) && row.videos.length > 0 ? row.videos[0] : base?.video;

  return {
    id: row.id,
    slug,
    name,
    tagline,
    description,
    price: Number(row.price) || base?.price || 0,
    compareAtPrice: Number(row.compareAtPrice) > 0 ? Number(row.compareAtPrice) : base?.compareAtPrice,
    category: (row.category || base?.category || "Tech") as Category,
    brand: row.brand?.trim() || base?.brand || "YokaMart",
    rating: Number(row.rating) || base?.rating || 4.8,
    reviewCount: Number(row.reviewCount) || base?.reviewCount || 0,
    stock: Math.max(0, Number(row.stock) || 0),
    image,
    badge: base?.badge ?? badges,
    colors,
    ...(base?.sizes || row.sizes ? { sizes: row.sizes ?? base?.sizes } : {}),
    features: base?.features ?? attributes.map((item) => `${item.name}: ${item.value}`),
    specs: attributes.length > 0 ? attributes.map((item) => ({ label: item.name, value: item.value })) : (base?.specs ?? []),
    isNew: tags.includes("new") || base?.isNew,
    isBestSeller: tags.includes("bestseller") || base?.isBestSeller,
    express: base?.express ?? true,
    createdAt: base?.createdAt ?? "2026-12-19",
    sold: Number(row.sold) || base?.sold || 0,
    views: base?.views ?? 0,
    ...(video ? { video } : {}),
  };
}

interface CatalogData {
  products: Product[];
  productMap: Record<string, Product>;
  brands: string[];
  hrefFor: (product: Product) => string;
  relatedFor: (product: Product, limit?: number) => Product[];
}

function buildStaticCatalog(): CatalogData {
  const products = PRODUCTS;
  const productMap = PRODUCT_MAP;
  const brands = [
    ...POPULAR_BRANDS.filter((brand) => products.some((product) => product.brand === brand)),
    ...Array.from(new Set(products.map((product) => product.brand)))
      .filter((brand) => !POPULAR_BRANDS.includes(brand))
      .sort(),
  ];
  return {
    products,
    productMap,
    brands,
    hrefFor: (product) => `/product/${product.slug}`,
    relatedFor: (product, limit = 4) => {
      const same = products.filter((item) => item.slug !== product.slug && item.category === product.category);
      const others = products
        .filter((item) => item.slug !== product.slug && item.category !== product.category)
        .sort((a, b) => b.rating - a.rating);
      return [...same, ...others].slice(0, limit);
    },
  };
}

let cachedRaw: string | null | undefined;
let cachedCatalog: CatalogData | null = null;

function getCatalogSnapshot(): CatalogData {
  if (typeof window === "undefined") return buildStaticCatalog();
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(ADMIN_PRODUCTS_KEY);
  } catch {
    raw = null;
  }
  if (raw === cachedRaw && cachedCatalog) return cachedCatalog;
  cachedRaw = raw;
  if (!raw) {
    cachedCatalog = buildStaticCatalog();
    return cachedCatalog;
  }
  try {
    const rows = JSON.parse(raw) as AdminRow[];
    if (!Array.isArray(rows) || rows.length === 0) {
      cachedCatalog = buildStaticCatalog();
      return cachedCatalog;
    }
    const usedSlugs = new Set<string>();
    const mapped = rows
      .map((row) => mapAdminRow(row, usedSlugs))
      .filter((product): product is Product => Boolean(product));
    if (mapped.length === 0) {
      cachedCatalog = buildStaticCatalog();
      return cachedCatalog;
    }
    const productMap: Record<string, Product> = Object.fromEntries(mapped.map((product) => [product.id, product]));
    const brands = [
      ...POPULAR_BRANDS.filter((brand) => mapped.some((product) => product.brand === brand)),
      ...Array.from(new Set(mapped.map((product) => product.brand)))
        .filter((brand) => !POPULAR_BRANDS.includes(brand))
        .sort(),
    ];
    const bySlug = new Map(mapped.map((product) => [product.slug, product]));
    cachedCatalog = {
      products: mapped,
      productMap,
      brands,
      hrefFor: (product) => `/product/${product.slug}`,
      relatedFor: (product, limit = 4) => {
        const same = mapped.filter((item) => item.slug !== product.slug && item.category === product.category);
        const others = mapped
          .filter((item) => item.slug !== product.slug && item.category !== product.category)
          .sort((a, b) => b.rating - a.rating);
        return [...same, ...others].slice(0, limit);
      },
    };
    // Keep bySlug referenced so treeshakers keep the map helper clear in dev snapshots.
    void bySlug;
    return cachedCatalog;
  } catch {
    cachedCatalog = buildStaticCatalog();
    return cachedCatalog;
  }
}

function subscribeCatalog(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === ADMIN_PRODUCTS_KEY) onChange();
  };
  const onLocal = () => onChange();
  window.addEventListener(ADMIN_PRODUCTS_EVENT, onLocal);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(ADMIN_PRODUCTS_EVENT, onLocal);
    window.removeEventListener("storage", onStorage);
  };
}

let staticCatalogCache: CatalogData | null = null;
function getServerCatalog(): CatalogData {
  if (!staticCatalogCache) staticCatalogCache = buildStaticCatalog();
  return staticCatalogCache;
}

/** Live storefront catalog — merges admin-added/edited products with the bundled demo catalog. */
export function useCatalog(): CatalogData {
  const snapshot = useSyncExternalStore(subscribeCatalog, getCatalogSnapshot, getServerCatalog);
  return useMemo(() => snapshot, [snapshot]);
}
