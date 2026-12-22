"use client";

/* eslint-disable react-hooks/set-state-in-effect -- saved product catalog hydrates from localStorage after mount */

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Check,
  Film,
  Image as ImageIcon,
  Package,
  Pencil,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import AdminSelect from "@/components/admin/AdminSelect";
import { AdminCard } from "@/components/admin/ui";
import { useStore } from "@/components/providers/StoreProvider";
import { triggerEmail } from "@/lib/email-trigger";
import { getActiveStoreAccount } from "@/lib/stores";
import { clearStockWatchers, listStockWatchers } from "@/lib/stock-watch";
import { PRODUCTS } from "@/lib/products";
import type { Category } from "@/lib/types";
import { cn, money, whole } from "@/lib/format";
import {
  ADMIN_PRODUCTS_EVENT,
  ADMIN_PRODUCTS_KEY,
  PRODUCT_OWNERSHIP_META,
  defaultVendorPrice,
  ownershipForBrand,
  storeProfitFor,
  type ProductOwnership,
} from "@/lib/catalog";

import { useCurrency } from "@/lib/use-currency";
type ProductStatus = "Active" | "Draft";
type ProductType = "simple" | "variable";
type LengthUnit = "cm" | "in";

interface ProductAttribute {
  name: string;
  value: string;
}

interface VariantValue {
  color: string;
  size: string;
  price: string;
  stock: string;
  sku?: string;
}

interface ProductRow {
  id: string;
  name: string;
  brand: string;
  category: Category;
  price: number;
  compareAtPrice?: number;
  stock: number;
  sold: number;
  rating: number;
  reviewCount: number;
  image: string;
  images: string[];
  featuredImage: string;
  videos: string[];
  status: ProductStatus;
  description: string;
  type: ProductType;
  tags: string[];
  collections: string[];
  attributes: ProductAttribute[];
  sizes: string[];
  colors: string[];
  colorImages: Record<string, string>;
  colorSingle: string;
  length: string;
  lengthUnit: LengthUnit;
  variants: VariantValue[];
  sku: string;
  shortDescription: string;
  longDescription: string;
  ownership: ProductOwnership;
  vendorName: string;
  vendorPrice: number;
  shipWeight: number;
  shipLength: number;
  shipWidth: number;
  shipHeight: number;
  shippingClass: string;
  dispatchTime: string;
  mediaMigrated?: boolean;
}

interface ProductForm {
  type: ProductType;
  name: string;
  brand: string;
  category: Category;
  price: string;
  compareAtPrice: string;
  stock: string;
  status: ProductStatus;
  description: string;
  images: string[];
  featuredImage: string;
  videos: string[];
  tags: string[];
  collections: string[];
  attributes: ProductAttribute[];
  sizes: string[];
  colors: string[];
  colorImages: Record<string, string>;
  colorSingle: string;
  length: string;
  lengthUnit: LengthUnit;
  variants: VariantValue[];
  sku: string;
  shortDescription: string;
  longDescription: string;
  ownership: ProductOwnership;
  vendorName: string;
  vendorPrice: string;
  shipWeight: string;
  shipLength: string;
  shipWidth: string;
  shipHeight: string;
  shippingClass: string;
  dispatchTime: string;
}

type StatusTab = "All" | ProductStatus;
type TypeFilter = "all" | ProductType;
type StockFilter = "all" | "in" | "low" | "out";
type SortKey = "featured" | "price-desc" | "price-asc" | "stock-asc" | "sold-desc" | "name-asc";

const CATEGORIES: Category[] = ["Audio", "Tech", "Fashion", "Footwear", "Accessories", "Home", "Wellness"];
const STATUS_TABS: StatusTab[] = ["All", "Active", "Draft"];
const LOW_STOCK_THRESHOLD = 10;

const COLLECTION_PRESETS = ["New arrivals", "Best sellers", "The Desk Edit", "Easy Layers", "Home & Ritual", "Gifts under $100"];
const SIZE_PRESETS = ["XS", "S", "M", "L", "XL", "XXL", "UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11", "One Size"];
const COLOR_PRESETS = [
  { name: "Midnight", hex: "#1D1D24" },
  { name: "Sand", hex: "#D8C7AD" },
  { name: "Lilac", hex: "#9A86F7" },
  { name: "Sage", hex: "#9EAF9C" },
  { name: "Cloud", hex: "#F2F2F4" },
  { name: "Butter", hex: "#F6D960" },
  { name: "Tobacco", hex: "#A45A35" },
  { name: "Cobalt", hex: "#3F63F4" },
  { name: "Rose", hex: "#E66A96" },
  { name: "Pink", hex: "#EF7FA5" },
  { name: "Red", hex: "#D63B3B" },
  { name: "Blue", hex: "#2563EB" },
  { name: "Yellow", hex: "#F1CF4F" },
  { name: "Green", hex: "#16A34A" },
];

// Actual swatch hex values from the product catalogue (covers custom colour names like Pink / Red / Yellow).
const PRODUCT_COLORS: Record<string, string> = {};
for (const product of PRODUCTS) {
  for (const color of product.colors) {
    if (!PRODUCT_COLORS[color.name]) PRODUCT_COLORS[color.name] = color.hex;
  }
}

const STEPS = [
  { label: "Basics & media" },
  { label: "Pricing & stock" },
  { label: "Variants & attributes" },
  { label: "Shipping & ownership" },
] as const;

const TYPE_META: Record<ProductType, { label: string; copy: string }> = {
  simple: {
    label: "Simple product",
    copy: "One price, one SKU and one stock count.",
  },
  variable: {
    label: "Variable product",
    copy: "Sizes & colours with per-variant SKU & stock.",
  },
};

// Product media library available to pick from in the Add/Edit product wizard.
const MEDIA_LIBRARY = Array.from(new Set(PRODUCTS.map((product) => product.image)));

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "stock-asc", label: "Stock: low to high" },
  { value: "sold-desc", label: "Best selling" },
  { value: "name-asc", label: "Name: A to Z" },
];

const EMPTY_FORM: ProductForm = {
  type: "simple",
  name: "",
  brand: "Yoka Audio",
  category: "Audio",
  price: "",
  compareAtPrice: "",
  stock: "12",
  status: "Active",
  description: "",
  tags: [],
  collections: [],
  attributes: [],
  sizes: ["S", "M", "L"],
  colors: ["Midnight", "Sand"],
  colorImages: {},
  colorSingle: "Midnight",
  length: "",
  lengthUnit: "cm",
  variants: [],
  sku: "",
  shortDescription: "",
  longDescription: "",
  images: [],
  featuredImage: "",
  videos: [],
  ownership: "brand",
  vendorName: "",
  vendorPrice: "",
  shipWeight: "0.6",
  shipLength: "24",
  shipWidth: "18",
  shipHeight: "8",
  shippingClass: "Standard parcel",
  dispatchTime: "Ships in 1–2 business days",
};

function buildVariants(
  colors: string[],
  sizes: string[],
  existing: VariantValue[] = [],
  defaultPrice = "",
  defaultStock = "0",
): VariantValue[] {
  return colors.flatMap((color) =>
    sizes.map((size) => {
      const found = existing.find((variant) => variant.color === color && variant.size === size);
      return { color, size, price: found?.price ?? defaultPrice, stock: found?.stock ?? defaultStock, sku: found?.sku ?? "" };
    }),
  );
}

function compactToken(value: string, fallback: string): string {
  const token = value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return token.slice(0, 4) || fallback;
}

function autoVariantSku(baseSku: string, color: string, size: string): string {
  const base = (baseSku || "YM").replace(/\s+/g, "").toUpperCase();
  return `${base}-${compactToken(color, "CLR")}-${compactToken(size, "SZ")}`;
}

function variantSkuLabel(baseSku: string, variant: VariantValue): string {
  return variant.sku?.trim() ? variant.sku.trim().toUpperCase() : autoVariantSku(baseSku, variant.color, variant.size);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

/** Resize and compress uploaded images so galleries stay crisp and fit comfortably in localStorage. */
async function compressImageFile(file: File): Promise<string> {
  const raw = await readFileAsDataUrl(file);
  if (file.type === "image/svg+xml" || file.size < 160 * 1024) return raw;
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new window.Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Could not decode image"));
      element.src = raw;
    });
    const maxSide = 1200;
    const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return raw;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return raw;
  }
}

function isDirectVideoUrl(url: string): boolean {
  return url.startsWith("data:video") || url.startsWith("blob:") || /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(url);
}

function videoLabel(url: string): string {
  if (url.startsWith("data:video")) return "Uploaded video · saved with product";
  if (url.startsWith("blob:")) return "Local video · available this session";
  return url;
}

function fromProduct(product: (typeof PRODUCTS)[number]): ProductRow {
  const type: ProductType = product.sizes && product.sizes.length > 0 ? "variable" : "simple";
  const sizes = product.sizes ?? [];
  const colors = product.colors.map((c) => c.name);
  const colorImages: Record<string, string> = {};
  for (const color of product.colors) if (color.image) colorImages[color.name] = color.image;
  const ownership = ownershipForBrand(product.brand);
  const sku = `YM-${product.id.replace(/[^0-9a-z]/gi, "").toUpperCase()}`;
  const variants =
    type === "variable"
      ? buildVariants(colors, sizes, [], String(product.price), String(Math.max(1, Math.round(product.stock / Math.max(1, colors.length * sizes.length))))).map(
          (variant) => ({ ...variant, sku: variant.sku || autoVariantSku(sku, variant.color, variant.size) }),
        )
      : [];
  return {
    id: product.id,
    name: product.name,
    brand: product.brand,
    category: product.category,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    stock: product.stock,
    sold: product.sold,
    rating: product.rating,
    reviewCount: product.reviewCount,
    image: product.image,
    images: [product.image],
    featuredImage: product.image,
    videos: product.video ? [product.video] : [],
    status: product.id === "p-16" ? "Draft" : "Active",
    description: product.description,
    type,
    tags: product.isNew ? ["new"] : product.compareAtPrice ? ["sale"] : product.isBestSeller ? ["bestseller"] : [],
    collections: product.badge === "Top pick" ? ["Best sellers"] : [],
    attributes: product.specs.slice(0, 2).map((spec) => ({ name: spec.label, value: spec.value })),
    sizes,
    colors,
    colorImages,
    colorSingle: colors[0] ?? "",
    length: "24",
    lengthUnit: "cm",
    variants,
    sku,
    shortDescription: product.tagline,
    longDescription: product.description,
    ownership,
    vendorName: ownership === "vendor" ? product.brand : "",
    vendorPrice: defaultVendorPrice(product.price, ownership),
    shipWeight: 0.6,
    shipLength: 24,
    shipWidth: 18,
    shipHeight: 8,
    shippingClass: "Standard parcel",
    mediaMigrated: true,
    dispatchTime: "Ships in 1–2 business days",
  };
}

function ToggleChip({ active, onClick, children, swatch }: { active: boolean; onClick: () => void; children: React.ReactNode; swatch?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[11.5px] font-bold transition-colors duration-200",
        active ? "border-brand bg-lilac text-brand-deep" : "border-line bg-white text-ink-soft hover:border-brand/30 hover:text-brand",
      )}
    >
      {swatch ? <span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ backgroundColor: swatch }} /> : null}
      {active ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
      {children}
    </button>
  );
}

export default function ProductsManager({ initialOpen = false }: { initialOpen?: boolean }) {
  useCurrency();
  const { pushToast } = useStore();
  const [rows, setRows] = useState<ProductRow[]>(() => PRODUCTS.map(fromProduct));
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"All" | Category>("All");
  const [statusTab, setStatusTab] = useState<StatusTab>("All");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [sort, setSort] = useState<SortKey>("featured");
  const [modalOpen, setModalOpen] = useState(initialOpen);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [tagInput, setTagInput] = useState("");
  const [customSize, setCustomSize] = useState("");
  const [customColor, setCustomColor] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [hydrated, setHydrated] = useState(false);
  const [step, setStep] = useState(0);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [videoUrlInput, setVideoUrlInput] = useState("");
  const [uploading, setUploading] = useState<"image" | "video" | null>(null);
  const colorHexFor = (name: string) =>
    COLOR_PRESETS.find((color) => color.name === name)?.hex ?? PRODUCT_COLORS[name] ?? "#8a63f6";
  const imageFileRef = useRef<HTMLInputElement>(null);
  const videoFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(ADMIN_PRODUCTS_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as ProductRow[];
        if (Array.isArray(saved) && saved.length > 0) {
          setRows(
            saved.map((row) => {
              const images = Array.isArray(row.images) && row.images.length > 0 ? row.images : row.image ? [row.image] : [];
              const featuredImage = row.featuredImage || row.image || images[0] || "";
              const base = PRODUCTS.find((product) => product.id === row.id);
              const legacy = !row.mediaMigrated;
              const baseColorImages: Record<string, string> = {};
              if (base) for (const color of base.colors) if (color.image) baseColorImages[color.name] = color.image;
              const savedVideos = Array.isArray(row.videos) ? row.videos : [];
              const videos = savedVideos.length > 0 ? savedVideos : legacy && base?.video ? [base.video] : savedVideos;
              return {
                ...row,
                images,
                featuredImage,
                image: featuredImage || images[0] || row.image || "",
                colorImages: row.colorImages && typeof row.colorImages === "object" ? row.colorImages : legacy ? baseColorImages : {},
                videos,
                variants: Array.isArray(row.variants) ? row.variants : [],
                mediaMigrated: true,
              };
            }),
          );
        }
      }
    } catch {
      // Ignore malformed or unavailable storage and use the bundled catalog.
    }
    if (new URLSearchParams(window.location.search).get("new") === "1") {
      setEditingId(null);
      setForm({ ...EMPTY_FORM, variants: [] });
      setModalOpen(true);
    }
    setHydrated(true);
  }, []);

  // Lock page scroll while the product modal is open so the page never jumps or scrolls behind it.
  useEffect(() => {
    if (!modalOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [modalOpen]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(ADMIN_PRODUCTS_KEY, JSON.stringify(rows));
    } catch {
      // Storage can be unavailable in private browsing; edits stay in memory.
    }
    window.dispatchEvent(new CustomEvent(ADMIN_PRODUCTS_EVENT));
  }, [rows, hydrated]);

  const stats = useMemo(() => {
    const active = rows.filter((row) => row.status === "Active");
    const lowStock = active.filter((row) => row.stock > 0 && row.stock <= LOW_STOCK_THRESHOLD);
    const drafts = rows.filter((row) => row.status === "Draft");
    const variable = rows.filter((row) => row.type === "variable");
    const inventoryValue = rows.reduce((sum, row) => sum + row.price * row.stock, 0);
    return [
      { label: "Total products", value: String(rows.length), note: `${variable.length} variable · ${rows.length - variable.length} simple`, icon: Package, tone: "bg-lilac text-brand-deep" },
      { label: "Active listings", value: String(active.length), note: "Visible on the storefront", icon: Check, tone: "bg-mint text-green-700" },
      { label: "Low stock", value: String(lowStock.length), note: `At or below ${LOW_STOCK_THRESHOLD} units`, icon: Boxes, tone: "bg-peach text-orange-600" },
      { label: "Inventory value", value: `$${Math.round(inventoryValue / 1000)}k`, note: `${drafts.length} draft · ${money(inventoryValue)} retail`, icon: ArrowUpRight, tone: "bg-sky text-blue-700" },
    ];
  }, [rows]);

  const counts = useMemo(
    () => ({ All: rows.length, Active: rows.filter((r) => r.status === "Active").length, Draft: rows.filter((r) => r.status === "Draft").length }),
    [rows],
  );

  const advancedFilterCount = (category !== "All" ? 1 : 0) + (typeFilter !== "all" ? 1 : 0) + (stockFilter !== "all" ? 1 : 0) + (sort !== "featured" ? 1 : 0) + (query.trim() ? 1 : 0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result = rows.filter((row) => {
      if (statusTab !== "All" && row.status !== statusTab) return false;
      if (category !== "All" && row.category !== category) return false;
      if (typeFilter !== "all" && row.type !== typeFilter) return false;
      if (stockFilter === "in" && row.stock <= 0) return false;
      if (stockFilter === "low" && !(row.stock > 0 && row.stock <= LOW_STOCK_THRESHOLD)) return false;
      if (stockFilter === "out" && row.stock > 0) return false;
      if (q && !`${row.name} ${row.brand} ${row.category} ${row.tags.join(" ")}`.toLowerCase().includes(q)) return false;
      return true;
    });
    switch (sort) {
      case "price-desc": return [...result].sort((a, b) => b.price - a.price);
      case "price-asc": return [...result].sort((a, b) => a.price - b.price);
      case "stock-asc": return [...result].sort((a, b) => a.stock - b.stock);
      case "sold-desc": return [...result].sort((a, b) => b.sold - a.sold);
      case "name-asc": return [...result].sort((a, b) => a.name.localeCompare(b.name));
      default: return result;
    }
  }, [rows, query, category, statusTab, typeFilter, stockFilter, sort]);

  const clearFilters = () => {
    setQuery(""); setCategory("All"); setStatusTab("All"); setTypeFilter("all"); setStockFilter("all"); setSort("featured");
  };

  /* ---------- modal helpers ---------- */
  const addImage = (url: string) => {
    const clean = url.trim();
    if (!clean) return;
    setForm((cur) => {
      if (cur.images.includes(clean)) return cur;
      const images = [...cur.images, clean].slice(0, 8);
      return { ...cur, images, featuredImage: cur.featuredImage || clean };
    });
    setImageUrlInput("");
  };

  const removeImage = (url: string) => {
    setForm((cur) => {
      const images = cur.images.filter((item) => item !== url);
      return { ...cur, images, featuredImage: cur.featuredImage === url ? images[0] ?? "" : cur.featuredImage };
    });
  };

  const setFeaturedImage = (url: string) => setForm((cur) => ({ ...cur, featuredImage: url }));

  const addVideo = () => {
    const clean = videoUrlInput.trim();
    if (!clean) return;
    setForm((cur) => (cur.videos.includes(clean) ? cur : { ...cur, videos: [...cur.videos, clean] }));
    setVideoUrlInput("");
  };

  const removeVideo = (url: string) => setForm((cur) => ({ ...cur, videos: cur.videos.filter((item) => item !== url) }));

  const setColorImage = (colorName: string, url: string) => {
    setForm((cur) => {
      const next = { ...cur.colorImages };
      if (url) next[colorName] = url;
      else delete next[colorName];
      return { ...cur, colorImages: next };
    });
  };

  const handleColorImageFile = async (colorName: string, file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    setUploading("image");
    try {
      const url = await compressImageFile(file);
      setColorImage(colorName, url);
      pushToast("Colour photo added", `${colorName} now shows its own photo on the storefront.`, "success");
    } catch {
      pushToast("Upload failed", "Could not read that image. Try a different file.", "error");
    }
    setUploading(null);
  };

  const handleImageFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((file) => file.type.startsWith("image/"));
    if (list.length === 0) return;
    setUploading("image");
    try {
      const urls: string[] = [];
      for (const file of list.slice(0, 8)) {
        urls.push(await compressImageFile(file));
      }
      let added = 0;
      setForm((cur) => {
        const merged = [...cur.images];
        for (const url of urls) {
          if (!merged.includes(url) && merged.length < 8) {
            merged.push(url);
            added += 1;
          }
        }
        return { ...cur, images: merged, featuredImage: cur.featuredImage || merged[0] || "" };
      });
      pushToast("Images uploaded", `${added} image${added === 1 ? "" : "s"} added to the product gallery.`, "success");
    } catch {
      pushToast("Upload failed", "Could not read that image. Try a different file.", "error");
    }
    setUploading(null);
  };

  const handleVideoFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((file) => file.type.startsWith("video/"));
    if (list.length === 0) return;
    setUploading("video");
    try {
      for (const file of list.slice(0, 3)) {
        if (file.size > 2 * 1024 * 1024) {
          const objectUrl = URL.createObjectURL(file);
          setForm((cur) => (cur.videos.includes(objectUrl) ? cur : { ...cur, videos: [...cur.videos, objectUrl] }));
          pushToast("Large video attached", "Videos under 2 MB save with the product; larger clips preview for this session.", "info");
        } else {
          const dataUrl = await readFileAsDataUrl(file);
          setForm((cur) => (cur.videos.includes(dataUrl) ? cur : { ...cur, videos: [...cur.videos, dataUrl] }));
        }
      }
      pushToast("Video uploaded", "The video is attached to this product.", "success");
    } catch {
      pushToast("Upload failed", "Could not read that video. Try a different file.", "error");
    }
    setUploading(null);
  };

  const handleMediaDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const files = Array.from(event.dataTransfer.files);
    const images = files.filter((file) => file.type.startsWith("image/"));
    const videos = files.filter((file) => file.type.startsWith("video/"));
    if (images.length > 0) void handleImageFiles(images);
    if (videos.length > 0) void handleVideoFiles(videos);
  };

  const renderColorPhotos = (names: string[], className = "mt-4") => {
    const mainImage = form.featuredImage || form.images[0] || "";
    return (
      <div className={className}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="field-label">Colour photos</span>
          <span className="text-[10px] font-semibold text-muted">Each colour shows its own photo on the storefront</span>
        </div>
        <div className={cn("mt-2 grid gap-2", names.length > 1 && "sm:grid-cols-2")}>
          {names.map((name) => {
            const hex = colorHexFor(name);
            const image = form.colorImages[name] || "";
            return (
              <div key={name} className={cn("flex items-center gap-2.5 rounded-2xl border border-line bg-white p-2", names.length === 1 && "max-w-[420px]")}>
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-line bg-mist">
                  {image ? (
                    <Image src={image} alt={`${name} preview`} fill sizes="48px" className="object-cover" />
                  ) : mainImage ? (
                    <Image src={mainImage} alt={`${name} uses main photo`} fill sizes="48px" className="object-cover opacity-45" />
                  ) : null}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[11.5px] font-extrabold text-ink">
                    <span className="h-3 w-3 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: hex }} />
                    <span className="truncate">{name}</span>
                  </p>
                  <p className="mt-0.5 text-[9.5px] font-semibold text-muted">{image ? "Custom colour photo" : "Using main product photo"}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-brand/25 bg-lilac px-2.5 py-1 text-[10px] font-extrabold text-brand-deep transition-colors hover:border-brand/45">
                      <Upload className="h-2.5 w-2.5" />
                      {image ? "Replace" : "Upload"}
                      <input type="file" accept="image/*" className="hidden" aria-label={`Upload ${name} photo`} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; void handleColorImageFile(name, f); }} />
                    </label>
                    {mainImage ? (
                      <button type="button" onClick={() => setColorImage(name, mainImage)} className="rounded-full border border-line bg-paper px-2.5 py-1 text-[10px] font-bold text-ink-soft transition-colors hover:border-brand/30 hover:text-brand">
                        Use main
                      </button>
                    ) : null}
                    {image ? (
                      <button type="button" onClick={() => setColorImage(name, "")} className="rounded-full px-2 py-1 text-[10px] font-bold text-muted transition-colors hover:text-rose-500">
                        Clear
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, variants: [] });
    setTagInput(""); setCustomSize(""); setCustomColor(""); setErrors({});
    setImageUrlInput(""); setVideoUrlInput("");
    if (imageFileRef.current) imageFileRef.current.value = "";
    if (videoFileRef.current) videoFileRef.current.value = "";
    setStep(0);
    setModalOpen(true);
  };

  const openEdit = (row: ProductRow) => {
    setEditingId(row.id);
    setForm({
      type: row.type, name: row.name, brand: row.brand, category: row.category, price: String(row.price),
      compareAtPrice: row.compareAtPrice ? String(row.compareAtPrice) : "", stock: String(row.stock), status: row.status,
      description: row.description, tags: row.tags, collections: row.collections, attributes: row.attributes,
      sizes: row.sizes, colors: row.colors, colorImages: row.colorImages ?? {}, colorSingle: row.colorSingle, length: row.length, lengthUnit: row.lengthUnit,
      variants: row.type === "variable" ? row.variants.length ? row.variants : buildVariants(row.colors, row.sizes, [], String(row.price), String(row.stock)) : [],
      sku: row.sku ?? "", shortDescription: row.shortDescription ?? "", longDescription: row.longDescription ?? row.description ?? "",
      ownership: row.ownership ?? "brand", vendorName: row.vendorName ?? "", vendorPrice: row.vendorPrice ? String(row.vendorPrice) : "",
      shipWeight: String(row.shipWeight ?? 0.6), shipLength: String(row.shipLength ?? 24), shipWidth: String(row.shipWidth ?? 18), shipHeight: String(row.shipHeight ?? 8),
      shippingClass: row.shippingClass ?? "Standard parcel", dispatchTime: row.dispatchTime ?? "Ships in 1–2 business days",
      images: Array.isArray(row.images) && row.images.length > 0 ? row.images : row.image ? [row.image] : [],
      featuredImage: row.featuredImage || row.image || "",
      videos: Array.isArray(row.videos) ? row.videos : [],
    });
    setTagInput(""); setCustomSize(""); setCustomColor(""); setErrors({});
    setImageUrlInput(""); setVideoUrlInput("");
    if (imageFileRef.current) imageFileRef.current.value = "";
    if (videoFileRef.current) videoFileRef.current.value = "";
    setStep(0);
    setModalOpen(true);
  };

  const validateStep = (index: number): boolean => {
    const next: Record<string, string> = {};
    const price = Number(form.price);
    const isVariable = form.type === "variable";
    if (index === 0) {
      if (!form.name.trim()) next.name = "Give your product a name.";
      if (!form.brand.trim()) next.brand = "Brand is required.";
      if (!form.sku.trim()) next.sku = "SKU is required.";
    }
    if (index === 1) {
      if (!Number.isFinite(price) || price <= 0) next.price = "Enter a price above $0.";
      const compareAt = form.compareAtPrice.trim() === "" ? undefined : Number(form.compareAtPrice);
      if (compareAt !== undefined && (!Number.isFinite(compareAt) || compareAt <= price)) next.compareAtPrice = "Compare-at price should be higher than the price.";
      if (!isVariable) {
        const stock = Number(form.stock);
        if (!Number.isFinite(stock) || stock < 0) next.stock = "Stock can't be negative.";
      }
    }
    if (index === 2 && isVariable) {
      if (form.sizes.length === 0) next.sizes = "Pick at least one size.";
      if (form.colors.length === 0) next.colors = "Pick at least one colour.";
    }
    if (index === 3 && form.ownership === "vendor") {
      const vendorPrice = Number(form.vendorPrice);
      if (!form.vendorName.trim()) next.vendorName = "Vendor name is required.";
      if (form.vendorPrice.trim() === "" || !Number.isFinite(vendorPrice) || vendorPrice < 0) next.vendorPrice = "Enter the vendor price.";
      else if (Number.isFinite(price) && vendorPrice > price) next.vendorPrice = "Vendor price can't exceed the selling price.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    setStep((current) => Math.min(STEPS.length - 1, current + 1));
  };

  const goBack = () => setStep((current) => Math.max(0, current - 1));

  const updateForm = <K extends keyof ProductForm>(key: K, value: ProductForm[K]) => {
    setForm((cur) => ({ ...cur, [key]: value }));
    if (errors[key as string]) setErrors((cur) => { const next = { ...cur }; delete next[key as string]; return next; });
  };

  const chooseType = (type: ProductType) => {
    setForm((cur) => {
      const colors = cur.colors.length ? cur.colors : COLOR_PRESETS.slice(0, 2).map((c) => c.name);
      const sizes = cur.sizes.length ? cur.sizes : SIZE_PRESETS.slice(1, 4);
      return { ...cur, type, colors, sizes, variants: type === "variable" ? buildVariants(colors, sizes, cur.variants, cur.price, cur.stock || "0") : [] };
    });
  };

  const toggleSize = (size: string) => {
    setForm((cur) => {
      const nextSizes = cur.sizes.includes(size) ? cur.sizes.filter((s) => s !== size) : [...cur.sizes, size];
      return { ...cur, sizes: nextSizes, variants: cur.type === "variable" ? buildVariants(cur.colors, nextSizes, cur.variants, cur.price, cur.stock || "0") : cur.variants };
    });
    if (errors.sizes) setErrors((cur) => ({ ...cur, sizes: "" }));
  };

  const toggleColor = (color: string) => {
    setForm((cur) => {
      const nextColors = cur.colors.includes(color) ? cur.colors.filter((c) => c !== color) : [...cur.colors, color];
      return { ...cur, colors: nextColors, variants: cur.type === "variable" ? buildVariants(nextColors, cur.sizes, cur.variants, cur.price, cur.stock || "0") : cur.variants };
    });
    if (errors.colors) setErrors((cur) => ({ ...cur, colors: "" }));
  };

  const addCustomSize = () => {
    const value = customSize.trim();
    if (!value) return;
    if (!form.sizes.includes(value)) toggleSize(value);
    setCustomSize("");
  };

  const addCustomColor = () => {
    const value = customColor.trim();
    if (!value) return;
    if (!form.colors.includes(value)) toggleColor(value);
    setCustomColor("");
  };

  const addTag = () => {
    const value = tagInput.trim().toLowerCase().replace(/,$/, "");
    if (!value) return;
    if (!form.tags.includes(value)) updateForm("tags", [...form.tags, value]);
    setTagInput("");
  };

  const setVariant = (color: string, size: string, patch: Partial<VariantValue>) => {
    setForm((cur) => ({ ...cur, variants: buildVariants(cur.colors, cur.sizes, cur.variants, cur.price, cur.stock || "0").map((v) => (v.color === color && v.size === size ? { ...v, ...patch } : v)) }));
  };

  const toggleStatus = (row: ProductRow) => {
    const nextStatus: ProductStatus = row.status === "Active" ? "Draft" : "Active";
    setRows((current) => current.map((item) => (item.id === row.id ? { ...item, status: nextStatus } : item)));
    pushToast(nextStatus === "Active" ? "Product published" : "Product moved to drafts", `${row.name} is now ${nextStatus.toLowerCase()}.`, "success");
  };

  const saveProduct = (event: React.FormEvent | undefined, mode: "close" | "another" = "close") => {
    event?.preventDefault();
    const next: Record<string, string> = {};
    const price = Number(form.price);
    const compareAt = form.compareAtPrice.trim() === "" ? undefined : Number(form.compareAtPrice);
    const isVariable = form.type === "variable";

    if (!form.name.trim()) next.name = "Give your product a name.";
    if (!form.brand.trim()) next.brand = "Brand is required.";
    if (!Number.isFinite(price) || price <= 0) next.price = "Enter a price above $0.";
    if (compareAt !== undefined && (!Number.isFinite(compareAt) || compareAt <= price)) next.compareAtPrice = "Compare-at price should be higher than the price.";
    if (!form.sku.trim()) next.sku = "SKU is required.";
    const vendorPrice = Number(form.vendorPrice);
    if (form.ownership === "vendor") {
      if (!form.vendorName.trim()) next.vendorName = "Vendor name is required.";
      if (form.vendorPrice.trim() === "" || !Number.isFinite(vendorPrice) || vendorPrice < 0) next.vendorPrice = "Enter the vendor price.";
      else if (Number.isFinite(price) && vendorPrice > price) next.vendorPrice = "Vendor price can't exceed the selling price.";
    }
    if (form.shipWeight.trim() !== "" && Number(form.shipWeight) < 0) next.shipWeight = "Weight can't be negative.";
    if (isVariable) {
      if (form.sizes.length === 0) next.sizes = "Pick at least one size.";
      if (form.colors.length === 0) next.colors = "Pick at least one colour.";
    } else {
      const stock = Number(form.stock);
      if (!Number.isFinite(stock) || stock < 0) next.stock = "Stock can't be negative.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const cleanAttributes = form.attributes.filter((attribute) => attribute.name.trim() && attribute.value.trim()).map((a) => ({ name: a.name.trim(), value: a.value.trim() }));
    const baseSku = form.sku.trim().toUpperCase() || "YM";
    const cleanVariants: VariantValue[] = isVariable
      ? buildVariants(form.colors, form.sizes, form.variants, String(price), "0").map((v) => ({
          ...v,
          price: String(Number(v.price) > 0 ? Number(v.price) : price),
          stock: String(Math.max(0, Number(v.stock) || 0)),
          sku: variantSkuLabel(baseSku, v),
        }))
      : [];
    const stock = isVariable ? cleanVariants.reduce((sum, v) => sum + Number(v.stock), 0) : Number(form.stock);
    const shared = {
      name: form.name.trim(), brand: form.brand.trim(), category: form.category, price,
      compareAtPrice: compareAt, stock, status: form.status, description: form.longDescription.trim() || form.shortDescription.trim(),
      type: form.type, tags: form.tags, collections: form.collections, attributes: cleanAttributes,
      sizes: isVariable ? form.sizes : [], colors: isVariable ? form.colors : form.colorSingle ? [form.colorSingle] : [], colorImages: form.colorImages,
      colorSingle: form.colorSingle, length: form.length, lengthUnit: form.lengthUnit, variants: cleanVariants,
      sku: form.sku.trim().toUpperCase(), shortDescription: form.shortDescription.trim(), longDescription: form.longDescription.trim(),
      ownership: form.ownership,
      vendorName: form.ownership === "vendor" ? form.vendorName.trim() : "",
      vendorPrice: form.ownership === "vendor" ? Math.round(vendorPrice * 100) / 100 : 0,
      shipWeight: Math.max(0, Number(form.shipWeight) || 0), shipLength: Math.max(0, Number(form.shipLength) || 0),
      shipWidth: Math.max(0, Number(form.shipWidth) || 0), shipHeight: Math.max(0, Number(form.shipHeight) || 0),
      shippingClass: form.shippingClass, dispatchTime: form.dispatchTime,
      images: form.images,
      featuredImage: form.featuredImage || form.images[0] || "",
      image: form.featuredImage || form.images[0] || "",
      videos: form.videos,
    };

    if (editingId) {
      const previous = rows.find((row) => row.id === editingId);
      setRows((current) => current.map((row) => (row.id === editingId ? { ...row, ...shared, description: shared.description || row.description } : row)));
      const account = getActiveStoreAccount();
      const ownerEmail = account?.owner.email || "williams@yokamart.com";
      const ownerName = account?.owner.fullName || "Store owner";
      const storeName = account?.store.name || "YokaMart";
      const origin = typeof window !== "undefined" ? window.location.origin : "https://yokamart.com";
      if (previous && stock <= LOW_STOCK_THRESHOLD && (previous.stock > LOW_STOCK_THRESHOLD || previous.stock === 0)) {
        triggerEmail("low_stock_alert", ownerEmail, {
          toName: ownerName,
          storeId: account?.id || "store_main",
          vars: {
            appUrl: origin,
            firstName: ownerName.split(/\s+/)[0],
            customerName: ownerName,
            email: ownerEmail,
            storeName,
            lowStockProduct: shared.name,
            unitsLeft: stock,
            restockPoint: LOW_STOCK_THRESHOLD,
          },
          source: "products-stock-alert",
        });
      }
      if (previous && previous.stock === 0 && stock > 0) {
        const watchers = listStockWatchers().filter((watcher) => watcher.productId === previous.id);
        const targets = watchers.length > 0 ? watchers : [{ email: "alex.morgan@example.com", name: "Alex Morgan" }];
        targets.forEach((watcher) => {
          const watcherName = watcher.name || "there";
          triggerEmail("back_in_stock", watcher.email, {
            toName: watcherName,
            storeId: account?.id || "store_main",
            vars: {
              appUrl: origin,
              firstName: watcherName.split(/\s+/)[0],
              customerName: watcherName,
              email: watcher.email,
              productName: shared.name,
              productPrice: shared.price,
              productUrl: `${origin}/shop`,
            },
            source: "products-back-in-stock",
          });
        });
        if (watchers.length > 0) clearStockWatchers(previous.id);
      }
      pushToast("Product updated", `${shared.name} has been saved.`, "success");
    } else {
      const newRow: ProductRow = { id: `new-${Date.now()}`, sold: 0, rating: 0, reviewCount: 0, ...shared, description: shared.description || "New YokaMart product." };
      setRows((current) => [newRow, ...current]);
      pushToast("Product created", `${newRow.name} was added as a ${newRow.type} ${newRow.status.toLowerCase()} product.`, "success");
    }
    if (mode === "another" && !editingId) {
      setEditingId(null);
      setForm({ ...EMPTY_FORM, variants: [] });
      setTagInput(""); setCustomSize(""); setCustomColor(""); setErrors({});
      setImageUrlInput(""); setVideoUrlInput("");
      setStep(0);
      setModalOpen(true);
    } else {
      setModalOpen(false);
      setEditingId(null);
      setStep(0);
    }
  };

  const variantCount = form.type === "variable" ? form.variants.length : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow-pill">Catalog</span>
          <h1 className="mt-2 text-[28px] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink md:text-[34px]">Products</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] font-medium text-muted">Simple products have one price, SKU and stock count. Variable products split into size/colour variants, each with its own SKU, price and stock.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/admin" className="inline-flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-2.5 text-xs font-extrabold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand">
            <ArrowLeft className="h-4 w-4" />Dashboard
          </Link>
          <button type="button" onClick={openCreate} className="btn-solid inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold text-white transition hover:brightness-105">
            <Plus className="h-4 w-4" />Add product
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="flex items-center gap-3.5 rounded-[24px] border border-[#efede6] bg-white p-4 shadow-[0_20px_46px_-38px_rgba(35,30,20,0.4)]">
              <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl", stat.tone)}><Icon className="h-[18px] w-[18px]" /></span>
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold text-muted">{stat.label}</p>
                <p className="text-xl leading-tight font-extrabold tracking-[-0.03em] text-ink">{stat.value}</p>
                <p className="truncate text-[10px] font-semibold text-muted/80">{stat.note}</p>
              </div>
            </div>
          );
        })}
      </div>

      <AdminCard className="p-0 md:p-0">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-line p-4 md:p-5">
          <div className="flex shrink-0 gap-1.5">
            {STATUS_TABS.map((tab) => {
              const active = statusTab === tab;
              return (
                <button key={tab} type="button" onClick={() => setStatusTab(tab)} aria-pressed={active} className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[11.5px] font-extrabold whitespace-nowrap transition-colors duration-200", active ? "gradient-brand text-white" : "border border-line bg-white text-ink-soft hover:border-brand/30 hover:text-brand")}>
                  {tab}<span className={cn("rounded-full px-1.5 py-0.5 text-[10px]", active ? "bg-white/20 text-white" : "bg-mist text-muted")}>{counts[tab]}</span>
                </button>
              );
            })}
          </div>

          <div className="relative shrink-0">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products, brands or tags…" aria-label="Search products" className="field !w-[200px] !rounded-full !py-2 !pl-9 text-[11.5px]" />
          </div>

          <span className="mx-0.5 h-5 w-px shrink-0 bg-line" aria-hidden="true" />
          <AdminSelect
            ariaLabel="Category filter"
            variant="pill"
            value={category}
            onChange={(value) => setCategory(value as "All" | Category)}
            options={[{ value: "All", label: "All categories" }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]}
          />
          <AdminSelect
            ariaLabel="Product type filter"
            variant="pill"
            value={typeFilter}
            onChange={(value) => setTypeFilter(value as TypeFilter)}
            options={[
              { value: "all", label: "All types" },
              { value: "simple", label: "Simple products" },
              { value: "variable", label: "Variable products" },
            ]}
          />
          <AdminSelect
            ariaLabel="Stock filter"
            variant="pill"
            value={stockFilter}
            onChange={(value) => setStockFilter(value as StockFilter)}
            options={[
              { value: "all", label: "Any stock" },
              { value: "in", label: "In stock" },
              { value: "low", label: `Low stock (≤ ${LOW_STOCK_THRESHOLD})` },
              { value: "out", label: "Out of stock" },
            ]}
          />
          <AdminSelect
            ariaLabel="Sort products"
            variant="pill"
            value={sort}
            onChange={(value) => setSort(value as SortKey)}
            options={SORT_OPTIONS.map((o) => ({ value: o.value, label: `Sort: ${o.label}` }))}
          />
          {advancedFilterCount > 0 ? (
            <button type="button" onClick={clearFilters} className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-paper px-3 py-2 text-[10.5px] font-extrabold whitespace-nowrap text-brand-deep transition-colors hover:bg-lilac">
              Clear {advancedFilterCount} <X className="h-3 w-3" />
            </button>
          ) : null}
        </div>

        {typeFilter !== "all" ? (
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-paper/50 px-5 py-2.5 text-[10.5px] font-medium text-muted md:px-6">
            <span className={cn("rounded-full px-2 py-0.5 text-[8.5px] font-extrabold tracking-[0.04em] uppercase", typeFilter === "variable" ? "bg-brand text-white" : "bg-mist text-ink-soft")}>
              {typeFilter === "variable" ? "Variable products" : "Simple products"}
            </span>
            {typeFilter === "variable"
              ? "Options like size & colour — each variant has its own SKU, price and stock."
              : "One price, one SKU and one stock count — no options or variants."}
          </div>
        ) : null}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left">
            <thead>
              <tr className="border-b border-line bg-paper/70 text-[10px] font-extrabold tracking-[0.1em] text-muted uppercase">
                <th className="px-5 py-3.5 font-extrabold md:pl-6">Product</th><th className="px-4 py-3.5 font-extrabold">Status</th><th className="px-4 py-3.5 font-extrabold">Price</th><th className="px-4 py-3.5 font-extrabold">Stock</th><th className="px-4 py-3.5 font-extrabold">Sales</th><th className="px-4 py-3.5 font-extrabold">Rating</th><th className="px-5 py-3.5 text-right font-extrabold md:pr-6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-6 py-14 text-center">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-lilac text-brand"><Search className="h-6 w-6" /></span>
                  <p className="mt-3 text-sm font-extrabold text-ink">No products match these filters</p>
                  <p className="mt-1 text-xs text-muted">Try a different search, type, stock level or category.</p>
                  <button type="button" onClick={clearFilters} className="mt-4 rounded-full bg-ink px-4 py-2 text-[11px] font-bold text-white transition-colors hover:bg-brand">Clear all filters</button>
                </td></tr>
              ) : filtered.map((row) => {
                const lowStock = row.stock > 0 && row.stock <= LOW_STOCK_THRESHOLD;
                return (
                  <tr key={row.id} className="group transition-colors duration-200 hover:bg-paper/60">
                    <td className="px-5 py-4 md:pl-6">
                      <div className="flex items-center gap-3">
                        {row.image ? (
                          <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl bg-mist">
                            {row.image.startsWith("data:") || row.image.startsWith("blob:") ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={row.image} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <Image src={row.image} alt="" fill sizes="48px" className="object-cover" />
                            )}
                          </span>
                        ) : (
                          <span className="gradient-brand-soft flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-brand"><Package className="h-5 w-5" /></span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] font-extrabold text-ink">{row.name}</p>
                          <p className="mt-0.5 flex items-center gap-1.5 truncate text-[10.5px] font-semibold text-muted">
                            <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[8.5px] font-extrabold tracking-[0.04em] uppercase", row.type === "variable" ? "bg-brand text-white" : "bg-mist text-ink-soft")}>
                              {row.type === "variable" ? <Boxes className="h-2.5 w-2.5" /> : <Package className="h-2.5 w-2.5" />}
                              {row.type === "variable" ? `Variable · ${row.variants.length || row.sizes.length * Math.max(1, row.colors.length)} variants` : "Simple"}
                            </span>
                            {row.brand} · {row.category}
                          </p>
                          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-muted">
                            <span className="font-mono text-[9.5px] text-ink-soft/70">{row.sku || "No SKU"}</span>
                            <span className={cn("rounded-full px-2 py-0.5 text-[8.5px] font-extrabold tracking-[0.04em] uppercase", row.ownership === "brand" ? "bg-mint text-emerald-700" : row.ownership === "vendor" ? "bg-sky text-blue-700" : "bg-peach text-orange-700")}>
                              {PRODUCT_OWNERSHIP_META[row.ownership].short}
                            </span>
                            {row.ownership === "vendor" ? (
                              <span>Vendor {money(row.vendorPrice)} · profit {money(storeProfitFor(row.price, row.ownership, row.vendorPrice))}</span>
                            ) : (
                              <span>100% store profit</span>
                            )}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <button type="button" onClick={() => toggleStatus(row)} className={cn("pill !px-3 !py-1.5 transition-colors duration-200", row.status === "Active" ? "bg-mint text-green-700 hover:bg-green-100" : "bg-mist text-muted hover:bg-[#e6e2ef]")} title="Click to toggle status">
                        <span className={cn("h-1.5 w-1.5 rounded-full", row.status === "Active" ? "bg-green-500" : "bg-muted")} />{row.status}
                      </button>
                    </td>
                    <td className="px-4 py-4">
                      {row.type === "variable" ? (() => {
                        const prices = row.variants.map((variant) => (Number(variant.price) > 0 ? Number(variant.price) : row.price));
                        const minPrice = prices.length > 0 ? Math.min(...prices) : row.price;
                        const maxPrice = prices.length > 0 ? Math.max(...prices) : row.price;
                        return (
                          <>
                            <span className="block text-xs font-extrabold text-ink">From {money(minPrice)}</span>
                            <span className="mt-0.5 block text-[10px] font-semibold text-muted">
                              {minPrice === maxPrice ? `${row.variants.length} variant${row.variants.length === 1 ? "" : "s"} at one price` : `${money(minPrice)} – ${money(maxPrice)}`}
                            </span>
                          </>
                        );
                      })() : (
                        <>
                          <span className="block text-xs font-extrabold text-ink">{money(row.price)}</span>
                          {row.compareAtPrice ? <span className="mt-0.5 block text-[10.5px] font-medium text-muted line-through">{money(row.compareAtPrice)}</span> : <span className="mt-0.5 block text-[10px] font-semibold text-muted">Single price</span>}
                        </>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="w-24">
                        <div className="flex items-center justify-between"><span className={cn("text-xs font-extrabold", row.stock === 0 ? "text-rose-500" : lowStock ? "text-orange-600" : "text-ink")}>{row.stock}</span><span className="text-[10px] font-semibold text-muted">{row.stock === 0 ? "Sold out" : lowStock ? "Low" : "Healthy"}</span></div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-mist"><div className={cn("h-full rounded-full", row.stock === 0 ? "bg-rose-400" : lowStock ? "bg-gradient-to-r from-[#ffb26b] to-[#ff7a59]" : "gradient-brand")} style={{ width: `${Math.min(100, Math.max(4, (row.stock / 40) * 100))}%` }} /></div>
                        <p className="mt-1.5 text-[9.5px] font-semibold text-muted">{row.type === "variable" ? `${row.variants.length} variant${row.variants.length === 1 ? "" : "s"} tracked` : "Single SKU stock"}</p>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-xs font-extrabold text-ink">{row.sold}</td>
                    <td className="px-4 py-4">{row.rating > 0 ? <span className="inline-flex items-center gap-1 text-xs font-extrabold text-ink"><Star className="h-3.5 w-3.5 fill-[#f5b82e] text-[#f5b82e]" />{row.rating}<span className="font-medium text-muted">({row.reviewCount})</span></span> : <span className="text-[11px] font-semibold text-muted">No reviews yet</span>}</td>
                    <td className="px-5 py-4 text-right md:pr-6"><button type="button" onClick={() => openEdit(row)} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:bg-lilac hover:text-brand" aria-label={`Edit ${row.name}`}><Pencil className="h-3.5 w-3.5" /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3.5 text-[11px] font-semibold text-muted md:px-6">
          <span>Showing <span className="font-extrabold text-ink">{filtered.length}</span> of <span className="font-extrabold text-ink">{rows.length}</span> products</span>
          <span>Click a status pill to publish or unpublish</span>
        </div>
      </AdminCard>

      <p className="pb-2 text-center text-[10.5px] font-medium text-muted">Demo workspace · Product edits save in this browser and feed Analytics — vendor price, store profit and brand ownership are recorded automatically.</p>

      {/* Add / edit product modal */}
      {modalOpen && typeof document !== "undefined" ? createPortal(
        <div className="fixed inset-0 z-[300] flex items-end justify-center p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={editingId ? "Edit product" : "Add product"}>
          <button type="button" className="animate-fade-in absolute inset-0 cursor-default bg-paper/25 backdrop-blur-[3px]" onClick={() => setModalOpen(false)} aria-label="Close product form" />
          <div className="animate-modal-pop relative z-10 flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[28px] border border-white/80 bg-white shadow-[0_36px_80px_-30px_rgba(20,12,70,0.28)] sm:my-4 sm:rounded-[28px]">
            <div className="shrink-0 border-b border-line px-5 py-4 md:px-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-extrabold tracking-[0.14em] text-brand uppercase">{editingId ? "Edit listing" : "New listing"}</p>
                  <h2 className="mt-0.5 text-lg font-extrabold tracking-[-0.02em] text-ink">{editingId ? "Edit product" : "Add a new product"}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <Link href="/admin" onClick={() => setModalOpen(false)} className="hidden items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[10.5px] font-extrabold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand sm:inline-flex">
                    <ArrowLeft className="h-3.5 w-3.5" />Dashboard
                  </Link>
                  <button type="button" onClick={() => setModalOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-full bg-paper text-ink transition-colors duration-200 hover:bg-mist" aria-label="Close product form"><X className="h-[18px] w-[18px]" /></button>
                </div>
              </div>
              <div className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto pb-1" aria-label="Product form steps">
                {STEPS.map((item, index) => {
                  const active = step === index;
                  const done = index < step;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => { if (index < step) setStep(index); }}
                      disabled={index > step}
                      aria-current={active ? "step" : undefined}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-[10.5px] font-extrabold transition-colors duration-200",
                        active ? "gradient-brand border-transparent text-white" : done ? "border-brand/20 bg-lilac text-brand-deep hover:bg-lilac/70" : "border-line bg-white text-muted",
                      )}
                    >
                      <span className={cn("flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-extrabold", active ? "bg-white/20 text-white" : done ? "bg-white text-brand-deep" : "bg-paper text-muted")}>
                        {done ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : index + 1}
                      </span>
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={(event) => saveProduct(event, "close")} className="flex min-h-0 flex-1 flex-col">
              <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto px-5 py-5 md:px-6">
              <div className={step === 0 ? "contents" : "hidden"}>
              {/* Type switch */}
              <div>
                <p className="field-label">Product type</p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {(["simple", "variable"] as const).map((type) => {
                    const active = form.type === type;
                    const meta = TYPE_META[type];
                    const Icon = type === "simple" ? Package : Boxes;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => chooseType(type)}
                        aria-pressed={active}
                        className={cn(
                          "group relative flex items-center gap-3.5 rounded-2xl border p-4 text-left",
                          active ? "border-brand/50 bg-lilac/50" : "border-line bg-white hover:border-brand/25 hover:bg-paper/40",
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
                            active ? "gradient-brand text-white" : "bg-paper text-ink-soft group-hover:bg-lilac group-hover:text-brand-deep",
                          )}
                        >
                          <Icon className="h-5 w-5" strokeWidth={2.2} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13px] font-extrabold text-ink">{meta.label}</span>
                          <span className="mt-0.5 block text-[10.5px] leading-relaxed font-medium text-muted">{meta.copy}</span>
                        </span>
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                            active ? "border-brand bg-brand text-white" : "border-line bg-white text-transparent",
                          )}
                        >
                          <Check className="h-3 w-3" strokeWidth={3.2} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Basics */}
              <div className="mt-5 rounded-[22px] border border-line p-4">
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-muted uppercase">Basics</p>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <label className="sm:col-span-2">
                    <span className="field-label">Product name</span>
                    <input value={form.name} onChange={(e) => { updateForm("name", e.target.value); setErrors((c) => ({ ...c, name: "" })); }} placeholder="e.g. Aura Travel Speaker" autoFocus className={cn("field !rounded-xl !py-2.5 text-[12.5px]", errors.name && "!border-rose-300 !bg-rose-50/40")} />
                    {errors.name ? <span className="mt-1 block text-[11px] font-semibold text-rose-500">{errors.name}</span> : null}
                  </label>
                  <label>
                    <span className="field-label">Brand</span>
                    <input value={form.brand} onChange={(e) => updateForm("brand", e.target.value)} placeholder="Yoka Audio" className={cn("field !rounded-xl !py-2.5 text-[12.5px]", errors.brand && "!border-rose-300 !bg-rose-50/40")} />
                    {errors.brand ? <span className="mt-1 block text-[11px] font-semibold text-rose-500">{errors.brand}</span> : null}
                  </label>
                  <label>
                    <span className="field-label">SKU</span>
                    <input value={form.sku} onChange={(e) => { updateForm("sku", e.target.value.toUpperCase()); setErrors((c) => ({ ...c, sku: "" })); }} placeholder="e.g. YM-AUD-001" className={cn("field !rounded-xl !py-2.5 font-mono text-[12px]", errors.sku && "!border-rose-300 !bg-rose-50/40")} />
                    {errors.sku ? <span className="mt-1 block text-[11px] font-semibold text-rose-500">{errors.sku}</span> : null}
                  </label>
                  <div>
                    <span className="field-label">Primary category</span>
                    <AdminSelect
                      ariaLabel="Primary category"
                      size="sm"
                      value={form.category}
                      onChange={(value) => updateForm("category", value as Category)}
                      options={CATEGORIES.map((c) => ({ value: c, label: c }))}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <span className="field-label">Collections &amp; extra categories</span>
                    <div className="flex flex-wrap gap-2">
                      {COLLECTION_PRESETS.map((collection) => <ToggleChip key={collection} active={form.collections.includes(collection)} onClick={() => updateForm("collections", form.collections.includes(collection) ? form.collections.filter((c) => c !== collection) : [...form.collections, collection])}>{collection}</ToggleChip>)}
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="field-label">Tags</span>
                    <div className="flex flex-wrap gap-2">
                      {form.tags.map((tag) => (
                        <span key={tag} className="inline-flex items-center gap-1.5 rounded-full bg-lilac px-3 py-1.5 text-[11px] font-extrabold text-brand-deep">
                          <Tag className="h-3 w-3" />{tag}
                          <button type="button" onClick={() => updateForm("tags", form.tags.filter((t) => t !== tag))} aria-label={`Remove tag ${tag}`} className="rounded-full p-0.5 transition-colors hover:bg-white/70"><X className="h-3 w-3" /></button>
                        </span>
                      ))}
                      <div className="flex min-w-[190px] flex-1 gap-2">
                        <input value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(); } }} placeholder="Type a tag and press Enter" className="field !flex-1 !rounded-xl !py-2 text-[11.5px]" />
                        <button type="button" onClick={addTag} className="shrink-0 rounded-xl border border-line bg-paper px-3 text-[11px] font-extrabold text-ink-soft transition-colors hover:border-brand/30 hover:text-brand">Add</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Media: featured image, gallery & videos */}
              <div
                className="mt-4 rounded-[22px] border border-dashed border-line p-4 transition-colors duration-200 focus-within:border-brand/30"
                onDragOver={(event) => event.preventDefault()}
                onDrop={handleMediaDrop}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-extrabold tracking-[0.14em] text-muted uppercase">Product media</p>
                    <p className="mt-0.5 text-[10.5px] font-medium text-muted">Upload images or videos from your device, pick from the gallery below, or drag &amp; drop files here.</p>
                  </div>
                  <span className="rounded-full bg-paper px-2.5 py-1 text-[9.5px] font-extrabold text-muted">
                    {form.images.length} image{form.images.length === 1 ? "" : "s"} · {form.videos.length} video{form.videos.length === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-[150px_minmax(0,1fr)]">
                  <div>
                    <span className="field-label">Featured image</span>
                    <div className="relative mt-1 aspect-square overflow-hidden rounded-2xl border border-dashed border-line bg-paper/60">
                      {form.featuredImage ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={form.featuredImage} alt="Featured product preview" className="h-full w-full object-cover" />
                          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-ink/80 px-2 py-0.5 text-[9px] font-extrabold text-white backdrop-blur">
                            <Star className="h-2.5 w-2.5 fill-butter text-butter" />Featured
                          </span>
                        </>
                      ) : (
                        <span className="flex h-full flex-col items-center justify-center gap-1.5 px-3 text-center text-muted">
                          <ImageIcon className="h-5 w-5" />
                          <span className="text-[10px] leading-relaxed font-semibold">Pick a gallery image or add an image URL</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <span className="field-label">Gallery images</span>
                    {form.images.length === 0 ? (
                      <div className="mt-1 flex h-[92px] items-center justify-center rounded-2xl border border-dashed border-line bg-paper/40 px-4 text-center text-[10.5px] font-medium text-muted">
                        No images yet — paste an image URL or choose from the library below.
                      </div>
                    ) : (
                      <div className="mt-1 grid grid-cols-3 gap-2 sm:grid-cols-4">
                        {form.images.map((url, index) => {
                          const featured = form.featuredImage === url;
                          return (
                            <div key={`${url}-${index}`} className={cn("group relative aspect-square overflow-hidden rounded-xl border bg-mist", featured ? "border-brand ring-2 ring-brand/20" : "border-line")}>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={url} alt={`Product image ${index + 1}`} className="h-full w-full object-cover" />
                              <button type="button" onClick={() => setFeaturedImage(url)} aria-label={featured ? "Featured image" : "Set as featured image"} title={featured ? "Featured image" : "Set as featured"} className={cn("absolute top-1.5 left-1.5 flex h-6 w-6 items-center justify-center rounded-full backdrop-blur transition-colors duration-200", featured ? "bg-butter text-ink" : "bg-white/85 text-muted opacity-0 group-hover:opacity-100 hover:text-brand")}>
                                <Star className={cn("h-3 w-3", featured && "fill-ink")} />
                              </button>
                              <button type="button" onClick={() => removeImage(url)} aria-label="Remove image" className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/85 text-muted opacity-0 backdrop-blur transition-colors duration-200 group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-500">
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <div className="relative min-w-[180px] flex-1">
                        <ImageIcon className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                        <input value={imageUrlInput} onChange={(e) => setImageUrlInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addImage(imageUrlInput); } }} placeholder="Paste image URL, e.g. /products/nimbus-hoodie.jpg" aria-label="Image URL" className="field !w-full !rounded-xl !py-2 !pl-8 text-[11.5px]" />
                      </div>
                      <button type="button" onClick={() => addImage(imageUrlInput)} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-line bg-paper px-3 py-2 text-[11px] font-extrabold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand"><Plus className="h-3 w-3" />Add URL</button>
                      <button type="button" onClick={() => imageFileRef.current?.click()} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-brand/25 bg-lilac/60 px-3 py-2 text-[11px] font-extrabold text-brand-deep transition-colors duration-200 hover:bg-lilac">
                        <Upload className="h-3 w-3" />{uploading === "image" ? "Uploading…" : "Upload from device"}
                      </button>
                      <input ref={imageFileRef} type="file" accept="image/*" multiple className="hidden" aria-label="Upload product images from device" onChange={(e) => { if (e.target.files) void handleImageFiles(e.target.files); e.target.value = ""; }} />
                    </div>
                  </div>
                </div>

                <div className="mt-3">
                  <span className="field-label">Choose from media library</span>
                  <div className="no-scrollbar mt-1 flex gap-2 overflow-x-auto pb-1">
                    {MEDIA_LIBRARY.map((url) => {
                      const used = form.images.includes(url);
                      return (
                        <button key={url} type="button" onClick={() => addImage(url)} aria-label={used ? "Image already added" : "Add image from library"} className={cn("relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border bg-mist transition-all duration-200", used ? "border-brand opacity-45" : "border-line hover:border-brand/40 hover:opacity-90")}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url} alt="" className="h-full w-full object-cover" />
                          {used ? (
                            <span className="absolute inset-0 flex items-center justify-center bg-white/50"><Check className="h-4 w-4 text-brand" strokeWidth={3} /></span>
                          ) : (
                            <span className="absolute right-1 bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm"><Plus className="h-2.5 w-2.5" /></span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-3 border-t border-line pt-3">
                  <span className="field-label">Product videos</span>
                  {form.videos.length > 0 ? (
                    <div className="mt-1 space-y-1.5">
                      {form.videos.map((url) => (
                        <div key={url} className="flex items-center gap-2.5 rounded-xl border border-line bg-paper/60 px-3 py-2">
                          {isDirectVideoUrl(url) ? (
                            <video src={url} muted playsInline controls className="h-11 w-16 shrink-0 rounded-lg bg-black object-cover" />
                          ) : (
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ink text-white"><Play className="h-3 w-3 fill-white" /></span>
                          )}
                          <span className="min-w-0 flex-1 truncate text-[11px] font-bold text-ink-soft">{videoLabel(url)}</span>
                          <button type="button" onClick={() => removeVideo(url)} aria-label="Remove video" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted transition-colors duration-200 hover:bg-rose-50 hover:text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1 text-[10.5px] font-medium text-muted">No videos attached yet. Upload a clip from your device or paste a YouTube, Vimeo or .mp4 link.</p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-2">
                    <div className="relative min-w-[180px] flex-1">
                      <Film className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                      <input value={videoUrlInput} onChange={(e) => setVideoUrlInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addVideo(); } }} placeholder="Paste video URL (YouTube, Vimeo or .mp4)" aria-label="Video URL" className="field !w-full !rounded-xl !py-2 !pl-8 text-[11.5px]" />
                    </div>
                    <button type="button" onClick={addVideo} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-line bg-paper px-3 py-2 text-[11px] font-extrabold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand"><Plus className="h-3 w-3" />Add URL</button>
                    <button type="button" onClick={() => videoFileRef.current?.click()} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-brand/25 bg-lilac/60 px-3 py-2 text-[11px] font-extrabold text-brand-deep transition-colors duration-200 hover:bg-lilac">
                      <Upload className="h-3 w-3" />{uploading === "video" ? "Uploading…" : "Upload video"}
                    </button>
                    <input ref={videoFileRef} type="file" accept="video/*" className="hidden" aria-label="Upload product video from device" onChange={(e) => { if (e.target.files) void handleVideoFiles(e.target.files); e.target.value = ""; }} />
                  </div>
                </div>
              </div>

              {/* Descriptions */}
              <div className="mt-4 rounded-[22px] border border-line p-4">
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-muted uppercase">Descriptions</p>
                <div className="mt-3 grid gap-4">
                  <label>
                    <span className="field-label">Short description</span>
                    <textarea rows={2} value={form.shortDescription} onChange={(e) => updateForm("shortDescription", e.target.value)} placeholder="One-liner shown on product cards and previews." className="field resize-none !rounded-xl text-[12.5px]" />
                  </label>
                  <label>
                    <span className="field-label">Long description</span>
                    <textarea rows={4} value={form.longDescription} onChange={(e) => updateForm("longDescription", e.target.value)} placeholder="Full story, materials and details shown on the product page." className="field resize-none !rounded-xl text-[12.5px]" />
                  </label>
                </div>
              </div>
              </div>

              <div className={step === 3 ? "contents" : "hidden"}>
              {/* Ownership & vendor */}
              <div className="mt-4 rounded-[22px] border border-line p-4">
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-muted uppercase">Product ownership</p>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                  {(["brand", "store", "vendor"] as const).map((option) => {
                    const active = form.ownership === option;
                    return (
                      <button key={option} type="button" onClick={() => { updateForm("ownership", option); if (option === "vendor" && !form.vendorName) updateForm("vendorName", form.brand); }} aria-pressed={active} className={cn("rounded-2xl border p-3 text-left transition-colors duration-200", active ? "border-brand/45 bg-lilac/50" : "border-line bg-white hover:border-brand/25")}>
                        <span className="flex items-center justify-between gap-2 text-[11.5px] font-extrabold text-ink">{PRODUCT_OWNERSHIP_META[option].label}{active ? <Check className="h-3.5 w-3.5 shrink-0 text-brand" strokeWidth={3} /> : null}</span>
                        <span className="mt-1 block text-[10px] leading-relaxed font-medium text-muted">{PRODUCT_OWNERSHIP_META[option].copy}</span>
                      </button>
                    );
                  })}
                </div>
                {form.ownership === "vendor" ? (
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <label>
                      <span className="field-label">Vendor name</span>
                      <input value={form.vendorName} onChange={(e) => { updateForm("vendorName", e.target.value); setErrors((c) => ({ ...c, vendorName: "" })); }} placeholder="e.g. Lumen Labs" className={cn("field !rounded-xl !py-2.5 text-[12.5px]", errors.vendorName && "!border-rose-300 !bg-rose-50/40")} />
                      {errors.vendorName ? <span className="mt-1 block text-[11px] font-semibold text-rose-500">{errors.vendorName}</span> : null}
                    </label>
                    <label>
                      <span className="field-label">Vendor price (cost per unit)</span>
                      <div className="relative"><span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs font-bold text-muted">$</span><input type="number" min="0" step="0.01" value={form.vendorPrice} onChange={(e) => { updateForm("vendorPrice", e.target.value); setErrors((c) => ({ ...c, vendorPrice: "" })); }} placeholder="64" className={cn("field !rounded-xl !py-2.5 !pl-7 text-[12.5px]", errors.vendorPrice && "!border-rose-300 !bg-rose-50/40")} /></div>
                      {errors.vendorPrice ? <span className="mt-1 block text-[11px] font-semibold text-rose-500">{errors.vendorPrice}</span> : null}
                    </label>
                    <div className="grid gap-2 rounded-2xl bg-paper px-3.5 py-3 text-[10.5px] font-semibold text-muted sm:col-span-2 sm:grid-cols-3">
                      <span>Vendor price <span className="mt-0.5 block text-[13px] font-extrabold text-ink">{money(Number(form.vendorPrice) || 0)}</span></span>
                      <span>Store profit / unit <span className="mt-0.5 block text-[13px] font-extrabold text-emerald-700">{money(storeProfitFor(Number(form.price) || 0, "vendor", Number(form.vendorPrice) || 0))}</span></span>
                      <span>Store margin <span className="mt-0.5 block text-[13px] font-extrabold text-ink">{Number(form.price) > 0 ? Math.round((storeProfitFor(Number(form.price), "vendor", Number(form.vendorPrice) || 0) / Number(form.price)) * 100) : 0}%</span></span>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 rounded-2xl bg-mint px-3.5 py-2.5 text-[11px] font-bold text-emerald-800">
                    {form.ownership === "brand" ? "100% brand-owned — analytics records the full sale as store profit." : "Store-owned — full margin is recorded as store profit in analytics."}
                  </p>
                )}
              </div>

              {/* Shipping details */}
              <div className="mt-4 rounded-[22px] border border-line p-4">
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-muted uppercase">Shipping details</p>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <label>
                    <span className="field-label">Weight (kg)</span>
                    <input type="number" min="0" step="0.01" value={form.shipWeight} onChange={(e) => { updateForm("shipWeight", e.target.value); setErrors((c) => ({ ...c, shipWeight: "" })); }} className={cn("field !rounded-xl !py-2.5 text-[12.5px]", errors.shipWeight && "!border-rose-300 !bg-rose-50/40")} />
                    {errors.shipWeight ? <span className="mt-1 block text-[11px] font-semibold text-rose-500">{errors.shipWeight}</span> : null}
                  </label>
                  <div>
                    <span className="field-label">Shipping class</span>
                    <AdminSelect
                      ariaLabel="Shipping class"
                      size="sm"
                      value={form.shippingClass}
                      onChange={(value) => updateForm("shippingClass", value)}
                      options={["Standard parcel", "Small packet", "Bulky item", "Fragile", "Free shipping"].map((option) => ({ value: option, label: option }))}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3 sm:col-span-2">
                    <label><span className="field-label">Length (cm)</span><input type="number" min="0" value={form.shipLength} onChange={(e) => updateForm("shipLength", e.target.value)} className="field !rounded-xl !py-2.5 text-[12.5px]" /></label>
                    <label><span className="field-label">Width (cm)</span><input type="number" min="0" value={form.shipWidth} onChange={(e) => updateForm("shipWidth", e.target.value)} className="field !rounded-xl !py-2.5 text-[12.5px]" /></label>
                    <label><span className="field-label">Height (cm)</span><input type="number" min="0" value={form.shipHeight} onChange={(e) => updateForm("shipHeight", e.target.value)} className="field !rounded-xl !py-2.5 text-[12.5px]" /></label>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="field-label">Dispatch &amp; handling time</span>
                    <AdminSelect
                      ariaLabel="Dispatch and handling time"
                      size="sm"
                      value={form.dispatchTime}
                      onChange={(value) => updateForm("dispatchTime", value)}
                      options={["Ships in 1–2 business days", "Ships same day", "Ships in 3–5 business days", "Made to order — ships in 7 days", "Pre-order"].map((option) => ({ value: option, label: option }))}
                    />
                  </div>
                </div>
              </div>
              </div>

              <div className={step === 1 ? "contents" : "hidden"}>
              {/* Pricing & stock */}
              <div className="mt-4 rounded-[22px] border border-line p-4">
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-muted uppercase">{form.type === "variable" ? "Pricing & inventory" : "Pricing & stock"}</p>
                <div className="mt-3 grid gap-4 sm:grid-cols-3">
                  <label>
                    <span className="field-label">Base price (USD)</span>
                    <div className="relative"><span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs font-bold text-muted">$</span><input type="number" min="0" step="1" value={form.price} onChange={(e) => { updateForm("price", e.target.value); if (form.type === "variable") setForm((cur) => ({ ...cur, price: e.target.value, variants: buildVariants(cur.colors, cur.sizes, cur.variants, e.target.value, cur.stock || "0") })); }} placeholder="129" className={cn("field !rounded-xl !py-2.5 !pl-7 text-[12.5px]", errors.price && "!border-rose-300 !bg-rose-50/40")} /></div>
                    {errors.price ? <span className="mt-1 block text-[11px] font-semibold text-rose-500">{errors.price}</span> : null}
                  </label>
                  <label>
                    <span className="field-label">Compare-at price</span>
                    <div className="relative"><span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs font-bold text-muted">$</span><input type="number" min="0" step="1" value={form.compareAtPrice} onChange={(e) => { updateForm("compareAtPrice", e.target.value); setErrors((c) => ({ ...c, compareAtPrice: "" })); }} placeholder="159" className={cn("field !rounded-xl !py-2.5 !pl-7 text-[12.5px]", errors.compareAtPrice && "!border-rose-300 !bg-rose-50/40")} /></div>
                    {errors.compareAtPrice ? <span className="mt-1 block text-[11px] font-semibold text-rose-500">{errors.compareAtPrice}</span> : <span className="mt-1 block text-[10.5px] font-medium text-muted">Optional — shows a sale badge.</span>}
                  </label>
                  {form.type === "variable" ? (
                    <div>
                      <span className="field-label">Total stock from variants</span>
                      <div className="flex h-[42px] items-center justify-between rounded-xl border border-line bg-paper px-3.5 text-[12.5px] font-extrabold text-ink">
                        {form.variants.reduce((sum, v) => sum + Math.max(0, Number(v.stock) || 0), 0)} units
                        <span className="rounded-full bg-white px-2 py-0.5 text-[9.5px] text-brand-deep">{variantCount} variants</span>
                      </div>
                    </div>
                  ) : (
                    <label>
                      <span className="field-label">Stock on hand</span>
                      <input type="number" min="0" step="1" value={form.stock} onChange={(e) => { updateForm("stock", e.target.value); setErrors((c) => ({ ...c, stock: "" })); }} className={cn("field !rounded-xl !py-2.5 text-[12.5px]", errors.stock && "!border-rose-300 !bg-rose-50/40")} />
                      {errors.stock ? <span className="mt-1 block text-[11px] font-semibold text-rose-500">{errors.stock}</span> : null}
                    </label>
                  )}
                  <div>
                    <span className="field-label">Visibility</span>
                    <AdminSelect
                      ariaLabel="Product visibility"
                      size="sm"
                      value={form.status}
                      onChange={(value) => updateForm("status", value as ProductStatus)}
                      options={[
                        { value: "Active", label: "Active — visible on storefront" },
                        { value: "Draft", label: "Draft — hidden for now" },
                      ]}
                    />
                  </div>
                  <label>
                    <span className="field-label">Product length</span>
                    <div className="flex gap-2">
                      <input type="number" min="0" value={form.length} onChange={(e) => updateForm("length", e.target.value)} placeholder="24" className="field !flex-1 !rounded-xl !py-2.5 text-[12.5px]" />
                      <div className="w-[84px] shrink-0">
                        <AdminSelect
                          ariaLabel="Length unit"
                          size="sm"
                          value={form.lengthUnit}
                          onChange={(value) => updateForm("lengthUnit", value as LengthUnit)}
                          options={[
                            { value: "cm", label: "cm" },
                            { value: "in", label: "in" },
                          ]}
                        />
                      </div>
                    </div>
                    <span className="mt-1 block text-[10.5px] font-medium text-muted">Used for packaging, shipping and size guides.</span>
                  </label>
                  {form.type === "simple" ? (
                    <div className="sm:col-span-3">
                      <span className="field-label">Colour</span>
                      <div className="flex flex-wrap gap-2">
                        {COLOR_PRESETS.map((color) => <button key={color.name} type="button" onClick={() => updateForm("colorSingle", form.colorSingle === color.name ? "" : color.name)} aria-label={color.name} title={color.name} className={cn("flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors duration-200", form.colorSingle === color.name ? "border-ink" : "border-transparent hover:border-ink/20")}><span className="h-6 w-6 rounded-full border border-black/5" style={{ backgroundColor: color.hex }} /></button>)}
                        <span className="ml-1 self-center text-[10.5px] font-semibold text-muted">{form.colorSingle || "Optional"}</span>
                      </div>
                      {form.colorSingle ? renderColorPhotos([form.colorSingle], "mt-3") : null}
                    </div>
                  ) : null}
                </div>
              </div>
              </div>

              <div className={step === 2 ? "contents" : "hidden"}>
              {form.type === "simple" ? (
                <div className="rounded-[22px] border border-line bg-paper/50 p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-ink-soft"><Package className="h-4 w-4" /></span>
                    <div>
                      <p className="text-[12px] font-extrabold text-ink">Simple product — no variants</p>
                      <p className="mt-1 text-[11px] leading-relaxed font-medium text-muted">
                        This product uses the single SKU, price and stock count from the previous steps. If it comes in multiple sizes, colours or styles, go back to Basics and choose{" "}
                        <button type="button" onClick={() => setStep(0)} className="font-extrabold text-brand underline decoration-brand/30 underline-offset-2 transition-colors hover:text-brand-deep">Variable product</button>.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mb-4 flex items-start gap-3 rounded-[22px] border border-brand/15 bg-lilac/40 p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand"><Boxes className="h-4 w-4" /></span>
                  <div>
                    <p className="text-[12px] font-extrabold text-ink">Variable product · {variantCount} variant{variantCount === 1 ? "" : "s"}</p>
                    <p className="mt-1 text-[11px] leading-relaxed font-medium text-muted">
                      Every size × colour combination is a separate variant with its own SKU, price and stock. Leave a variant price blank to use the base price.
                    </p>
                  </div>
                </div>
              )}

              {/* Variable options */}
              {form.type === "variable" ? (
                <div className="mt-4 rounded-[22px] border border-line p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10px] font-extrabold tracking-[0.14em] text-muted uppercase">Sizes &amp; colours</p>
                    <span className="text-[10.5px] font-semibold text-muted">{form.sizes.length} sizes · {form.colors.length} colours · {variantCount} variants</span>
                  </div>
                  <div className="mt-3">
                    <span className="field-label">Sizes</span>
                    <div className="flex flex-wrap gap-2">
                      {Array.from(new Set([...SIZE_PRESETS, ...form.sizes])).map((size) => <ToggleChip key={size} active={form.sizes.includes(size)} onClick={() => toggleSize(size)}>{size}</ToggleChip>)}
                      <div className="flex gap-1.5">
                        <input value={customSize} onChange={(e) => setCustomSize(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustomSize(); } }} placeholder="Custom size (e.g. 42)" className="w-[138px] rounded-full border border-dashed border-line bg-white px-3.5 py-2 text-[11px] font-semibold text-ink focus:border-brand/40 focus:outline-none" />
                        <button type="button" onClick={addCustomSize} className="rounded-full border border-line bg-paper px-3 text-[11px] font-extrabold text-ink-soft transition-colors hover:border-brand/30 hover:text-brand">Add</button>
                      </div>
                    </div>
                    {errors.sizes ? <span className="mt-1 block text-[11px] font-semibold text-rose-500">{errors.sizes}</span> : null}
                  </div>
                  <div className="mt-4">
                    <span className="field-label">Colours</span>
                    <div className="flex flex-wrap gap-2">
                      {COLOR_PRESETS.map((color) => <ToggleChip key={color.name} active={form.colors.includes(color.name)} onClick={() => toggleColor(color.name)} swatch={color.hex}>{color.name}</ToggleChip>)}
                      {form.colors.filter((c) => !COLOR_PRESETS.some((p) => p.name === c)).map((name) => <ToggleChip key={name} active onClick={() => toggleColor(name)}>{name}</ToggleChip>)}
                      <div className="flex gap-1.5">
                        <input value={customColor} onChange={(e) => setCustomColor(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustomColor(); } }} placeholder="Custom colour" className="w-[120px] rounded-full border border-dashed border-line bg-white px-3.5 py-2 text-[11px] font-semibold text-ink focus:border-brand/40 focus:outline-none" />
                        <button type="button" onClick={addCustomColor} className="rounded-full border border-line bg-paper px-3 text-[11px] font-extrabold text-ink-soft transition-colors hover:border-brand/30 hover:text-brand">Add</button>
                      </div>
                    </div>
                    {errors.colors ? <span className="mt-1 block text-[11px] font-semibold text-rose-500">{errors.colors}</span> : null}
                  </div>

                  {form.colors.length > 0 ? renderColorPhotos(form.colors) : null}

                  <div className="mt-4 overflow-hidden rounded-2xl border border-line">
                    <div className="flex items-center justify-between border-b border-line bg-paper/70 px-3.5 py-2.5">
                      <p className="text-[10px] font-extrabold tracking-[0.12em] text-muted uppercase">Variant matrix</p>
                      <span className="text-[10px] font-semibold text-muted">Each variant has its own SKU, price and stock</span>
                    </div>
                    {form.variants.length === 0 ? (
                      <p className="px-4 py-6 text-center text-[11.5px] font-medium text-muted">Select at least one size and one colour to generate variants.</p>
                    ) : (
                      <div className="max-h-[230px] overflow-auto">
                        <div className="min-w-[560px] divide-y divide-line">
                          <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1.35fr)_96px_74px] items-center gap-2.5 bg-paper/50 px-3.5 py-2 text-[9px] font-extrabold tracking-[0.1em] text-muted uppercase">
                            <span>Variant</span>
                            <span>Variant SKU</span>
                            <span className="text-right">Price</span>
                            <span className="text-right">Stock</span>
                          </div>
                          {form.variants.map((variant) => {
                            const swatch = COLOR_PRESETS.find((c) => c.name === variant.color)?.hex ?? PRODUCT_COLORS[variant.color] ?? "#d9d4e6";
                            return (
                              <div key={`${variant.color}-${variant.size}`} className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1.35fr)_96px_74px] items-center gap-2.5 px-3.5 py-2">
                                <div className="flex min-w-0 items-center gap-2">
                                  <span className="h-4 w-4 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: swatch }} />
                                  <span className="truncate text-[11.5px] font-extrabold text-ink">{variant.color}</span>
                                  <span className="shrink-0 rounded-full bg-paper px-2 py-0.5 text-[10px] font-bold text-ink-soft">{variant.size}</span>
                                </div>
                                <input
                                  value={variant.sku ?? autoVariantSku(form.sku, variant.color, variant.size)}
                                  onChange={(e) => setVariant(variant.color, variant.size, { sku: e.target.value.toUpperCase() })}
                                  aria-label={`${variant.color} ${variant.size} SKU`}
                                  placeholder="Auto SKU"
                                  className="w-full rounded-lg border border-line bg-white px-2 py-1.5 font-mono text-[10px] font-bold text-ink-soft focus:border-brand/40 focus:outline-none"
                                />
                                <label className="flex items-center gap-1 rounded-lg border border-line bg-white px-2 py-1.5 text-[10px] font-bold text-muted">$<input type="number" min="0" value={variant.price} onChange={(e) => setVariant(variant.color, variant.size, { price: e.target.value })} aria-label={`${variant.color} ${variant.size} price`} placeholder={form.price || "0"} className="w-full min-w-0 bg-transparent text-right text-[11px] font-extrabold text-ink focus:outline-none" /></label>
                                <label className="flex items-center gap-1 rounded-lg border border-line bg-white px-2 py-1.5 text-[10px] font-bold text-muted">Qty<input type="number" min="0" value={variant.stock} onChange={(e) => setVariant(variant.color, variant.size, { stock: e.target.value })} aria-label={`${variant.color} ${variant.size} stock`} className="w-full min-w-0 bg-transparent text-right text-[11px] font-extrabold text-ink focus:outline-none" /></label>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}

              {/* Attributes */}
              <div className="mt-4 rounded-[22px] border border-line p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-extrabold tracking-[0.14em] text-muted uppercase">Attributes</p>
                  <button type="button" onClick={() => updateForm("attributes", [...form.attributes, { name: "", value: "" }])} className="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1.5 text-[10.5px] font-extrabold text-ink-soft transition-colors hover:bg-lilac hover:text-brand-deep"><Plus className="h-3 w-3" />Add attribute</button>
                </div>
                {form.attributes.length === 0 ? (
                  <p className="mt-2.5 text-[11px] font-medium text-muted">Add specs like Material, Warranty or Fit — they appear on the product page.</p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {form.attributes.map((attribute, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input value={attribute.name} onChange={(e) => updateForm("attributes", form.attributes.map((a, i) => (i === index ? { ...a, name: e.target.value } : a)))} placeholder="Attribute (e.g. Material)" aria-label="Attribute name" className="field !w-[38%] !rounded-xl !py-2 text-[11.5px] font-bold" />
                        <input value={attribute.value} onChange={(e) => updateForm("attributes", form.attributes.map((a, i) => (i === index ? { ...a, value: e.target.value } : a)))} placeholder="Value (e.g. Organic cotton)" aria-label="Attribute value" className="field !flex-1 !rounded-xl !py-2 text-[11.5px]" />
                        <button type="button" onClick={() => updateForm("attributes", form.attributes.filter((_, i) => i !== index))} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-rose-50 hover:text-rose-500" aria-label="Remove attribute"><X className="h-3.5 w-3.5" /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              </div>
              </div>

              <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-line bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-6">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href="/admin" onClick={() => setModalOpen(false)} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[10.5px] font-extrabold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand">
                    <ArrowLeft className="h-3.5 w-3.5" />Back to dashboard
                  </Link>
                  <span className="hidden text-[10.5px] font-semibold text-muted sm:inline">Step {step + 1} of {STEPS.length}</span>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2.5">
                  {step > 0 ? (
                    <button type="button" onClick={goBack} className="inline-flex items-center gap-1.5 rounded-2xl border border-line px-4 py-2.5 text-xs font-bold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand">
                      <ArrowLeft className="h-3.5 w-3.5" />Back
                    </button>
                  ) : (
                    <button type="button" onClick={() => setModalOpen(false)} className="rounded-2xl border border-line px-4 py-2.5 text-xs font-bold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand">Cancel</button>
                  )}
                  {step < STEPS.length - 1 ? (
                    <button type="button" onClick={goNext} className="btn-solid inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-extrabold text-white transition hover:brightness-105">
                      Next: {STEPS[step + 1].label}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <>
                      {!editingId ? (
                        <button type="button" onClick={() => saveProduct(undefined, "another")} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-brand/30 bg-lilac px-4 py-2.5 text-xs font-extrabold text-brand-deep transition-colors duration-200 hover:bg-lilac/70">
                          <Plus className="h-3.5 w-3.5" />Save &amp; add another
                        </button>
                      ) : null}
                      <button type="submit" className="btn-solid inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-extrabold text-white transition hover:brightness-105">
                        <Check className="h-4 w-4" />
                        {editingId ? "Save changes" : form.status === "Draft" ? "Save as draft" : form.type === "variable" ? "Publish variable product" : "Publish product"}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body,
      ) : null}
    </div>
  );
}
