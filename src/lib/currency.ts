export type CurrencyRounding = "none" | "nearest" | "ninetyNine";

export interface CurrencyRow {
  code: string;
  symbol: string;
  name: string;
  rate: string;
  enabled: boolean;
}

/** Reference currency that all exchange rates are quoted against (1 USD = rate × currency). */
export const REFERENCE_CURRENCY = "USD";
export const CURRENCY_SETTINGS_KEY = "yokomart.settings.v2";

export const DEFAULT_CURRENCY_ROWS: CurrencyRow[] = [
  { code: "USD", symbol: "$", name: "US Dollar", rate: "1.00", enabled: true },
  { code: "EUR", symbol: "€", name: "Euro", rate: "0.92", enabled: true },
  { code: "GBP", symbol: "£", name: "British Pound", rate: "0.79", enabled: true },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar", rate: "1.36", enabled: true },
  { code: "NGN", symbol: "₦", name: "Nigerian Naira", rate: "1580", enabled: true },
  { code: "JPY", symbol: "¥", name: "Japanese Yen", rate: "156", enabled: false },
  { code: "AUD", symbol: "A$", name: "Australian Dollar", rate: "1.52", enabled: false },
];

export interface ActiveCurrency {
  code: string;
  symbol: string;
  name: string;
  /** Units of this currency per 1 USD. */
  rate: number;
  rounding: CurrencyRounding;
  position: "before" | "after";
  decimals: 0 | 2;
}

export const DEFAULT_CURRENCY: ActiveCurrency = {
  code: "USD",
  symbol: "$",
  name: "US Dollar",
  rate: 1,
  rounding: "none",
  position: "before",
  decimals: 2,
};

let activeCurrency: ActiveCurrency = DEFAULT_CURRENCY;
let version = 0;
const listeners = new Set<() => void>();

export function getActiveCurrency(): ActiveCurrency {
  return activeCurrency;
}

function currenciesEqual(a: ActiveCurrency, b: ActiveCurrency): boolean {
  return (
    a.code === b.code &&
    a.symbol === b.symbol &&
    a.rate === b.rate &&
    a.rounding === b.rounding &&
    a.position === b.position &&
    a.decimals === b.decimals
  );
}

export function setActiveCurrency(next: ActiveCurrency): void {
  if (currenciesEqual(activeCurrency, next)) return;
  activeCurrency = next;
  version += 1;
  listeners.forEach((listener) => listener());
}

/** Reads the saved storefront currency from the admin Settings payload. */
export function loadCurrencyFromSettings(): ActiveCurrency {
  if (typeof window === "undefined") return DEFAULT_CURRENCY;
  try {
    const raw = window.localStorage.getItem(CURRENCY_SETTINGS_KEY);
    if (!raw) return DEFAULT_CURRENCY;
    const parsed = JSON.parse(raw) as {
      store?: { currency?: string };
      currencies?: Partial<{
        rows: CurrencyRow[];
        rounding: CurrencyRounding;
        position: "before" | "after";
        decimals: "2" | "0";
      }>;
    };
    const rows = Array.isArray(parsed.currencies?.rows) && parsed.currencies!.rows!.length > 0
      ? parsed.currencies!.rows!
      : DEFAULT_CURRENCY_ROWS;
    const code = parsed.store?.currency || REFERENCE_CURRENCY;
    const row =
      rows.find((item) => item.code === code) ??
      DEFAULT_CURRENCY_ROWS.find((item) => item.code === code) ??
      DEFAULT_CURRENCY_ROWS[0];
    const numericRate = Number(row.rate);
    return {
      code: row.code,
      symbol: row.symbol || row.code,
      name: row.name || row.code,
      rate: Number.isFinite(numericRate) && numericRate > 0 ? numericRate : 1,
      rounding: parsed.currencies?.rounding ?? "none",
      position: parsed.currencies?.position === "after" ? "after" : "before",
      decimals: parsed.currencies?.decimals === "0" ? 0 : 2,
    };
  } catch {
    return DEFAULT_CURRENCY;
  }
}

/** Subscribes to storefront currency changes (used by the client-side useCurrency hook). */
export function subscribeCurrency(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getCurrencyVersion(): number {
  return version;
}

/** Converts a base-currency amount into the active display currency. */
export function convertAmount(value: number): number {
  return value * getActiveCurrency().rate;
}

/** Formats a base-currency amount using the active currency, rounding, symbol position and decimals. */
export function formatMoney(value: number, options?: { compactInteger?: boolean }): string {
  const currency = getActiveCurrency();
  let amount = value * currency.rate;
  if (currency.rounding === "nearest") amount = Math.round(amount);
  else if (currency.rounding === "ninetyNine") amount = Math.floor(amount) + 0.99;
  else amount = Math.round(amount * 100) / 100;

  let fractionDigits = currency.decimals;
  if (options?.compactInteger) {
    if (currency.decimals === 0) fractionDigits = 0;
    else fractionDigits = Number.isInteger(Math.round(amount * 100) / 100) ? 0 : 2;
  }

  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount);

  return currency.position === "after" ? `${formatted} ${currency.symbol}` : `${currency.symbol}${formatted}`;
}
