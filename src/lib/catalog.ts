import type { Category } from "@/lib/types";

export type ProductOwnership = "brand" | "store" | "vendor";

export const PRODUCT_OWNERSHIP_META: Record<ProductOwnership, { label: string; short: string; copy: string }> = {
  brand: {
    label: "Brand-owned product",
    short: "Brand-owned",
    copy: "100% YokaMart brand-owned — every sale counts as store profit.",
  },
  store: {
    label: "Store-owned product",
    short: "Store-owned",
    copy: "Bought and stocked directly by YokaMart — full margin stays with the store.",
  },
  vendor: {
    label: "Vendor product",
    short: "Vendor",
    copy: "Fulfilled by an independent vendor — vendor price is deducted and store profit is recorded.",
  },
};

export interface CatalogRecord {
  id: string;
  name: string;
  brand: string;
  category: Category;
  price: number;
  sold: number;
  stock: number;
  ownership: ProductOwnership;
  vendorName: string;
  vendorPrice: number;
  sku: string;
}

export const ADMIN_PRODUCTS_KEY = "yokomart.admin-products.v1";
export const ADMIN_PRODUCTS_EVENT = "yokomart:products-updated";

export function ownershipForBrand(brand: string): ProductOwnership {
  return brand === "Yoka Audio" || brand === "Yoka Custom Merchandise" ? "brand" : "vendor";
}

export function defaultVendorPrice(price: number, ownership: ProductOwnership): number {
  if (ownership !== "vendor") return 0;
  return Math.round(price * 0.58 * 100) / 100;
}

export function storeProfitFor(price: number, ownership: ProductOwnership, vendorPrice: number): number {
  if (ownership !== "vendor") return price;
  return Math.max(0, price - (Number.isFinite(vendorPrice) ? vendorPrice : 0));
}

/**
 * Analytics reads the product catalog that the admin Products page last saved,
 * so vendor pricing and brand-owned products flow straight into reports.
 * Falls back to a derived view of the bundled demo catalog.
 */
export function loadCatalogRecords(): CatalogRecord[] {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(ADMIN_PRODUCTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CatalogRecord>[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed
            .filter((row) => row && typeof row.id === "string" && typeof row.name === "string")
            .map((row) => {
              const ownership: ProductOwnership =
                row.ownership === "brand" || row.ownership === "store" || row.ownership === "vendor"
                  ? row.ownership
                  : "vendor";
              const price = Number(row.price) || 0;
              return {
                id: row.id ?? "",
                name: row.name ?? "",
                brand: row.brand ?? "",
                category: (row.category ?? "Tech") as Category,
                price,
                sold: Number(row.sold) || 0,
                stock: Number(row.stock) || 0,
                ownership,
                vendorName: row.vendorName ?? "",
                vendorPrice: Number(row.vendorPrice) || defaultVendorPrice(price, ownership),
                sku: row.sku ?? "",
              };
            });
        }
      }
    } catch {
      // Storage can be unavailable; fall back to the bundled catalog.
    }
  }
  return [];
}
