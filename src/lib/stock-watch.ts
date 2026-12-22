/**
 * Back-in-stock watchlist (browser demo persistence).
 * Shoppers join from a sold-out product page; the store sends a back-in-stock email
 * when the product is restocked in Merchant Studio.
 */

export interface StockWatcher {
  productId: string;
  productName: string;
  email: string;
  name?: string;
  createdAt: string;
}

const STOCK_WATCH_KEY = "yokomart.stock-watch.v1";
export const STOCK_WATCH_EVENT = "yokomart:stock-watch-updated";

function readAll(): StockWatcher[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STOCK_WATCH_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<StockWatcher>[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.productId === "string" && typeof item.email === "string")
      .map((item) => ({
        productId: String(item.productId),
        productName: typeof item.productName === "string" ? item.productName : "",
        email: String(item.email).trim().toLowerCase(),
        name: typeof item.name === "string" && item.name.trim() ? item.name.trim() : undefined,
        createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}

function writeAll(watchers: StockWatcher[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STOCK_WATCH_KEY, JSON.stringify(watchers));
  } catch {
    // Storage can be unavailable in private mode; the UI still confirms the watch in this tab.
  }
  window.dispatchEvent(new CustomEvent(STOCK_WATCH_EVENT));
}

export function listStockWatchers(): StockWatcher[] {
  return readAll();
}

export function getStockWatchers(productId: string): StockWatcher[] {
  return readAll().filter((item) => item.productId === productId);
}

export function isWatchingStock(productId: string, email: string): boolean {
  const clean = email.trim().toLowerCase();
  return readAll().some((item) => item.productId === productId && item.email === clean);
}

export function watchStock(input: { productId: string; productName: string; email: string; name?: string }): StockWatcher[] {
  const email = input.email.trim().toLowerCase();
  if (!email) return readAll();
  const watchers = readAll();
  const existing = watchers.findIndex((item) => item.productId === input.productId && item.email === email);
  const next: StockWatcher = {
    productId: input.productId,
    productName: input.productName,
    email,
    name: input.name?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };
  if (existing >= 0) watchers[existing] = next;
  else watchers.push(next);
  writeAll(watchers);
  return watchers;
}

export function clearStockWatchers(productId: string): void {
  writeAll(readAll().filter((item) => item.productId !== productId));
}
