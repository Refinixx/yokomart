"use client";

import { useSyncExternalStore } from "react";
import { getCurrencyVersion, subscribeCurrency } from "@/lib/currency";

/**
 * Subscribes a client component to storefront currency changes so formatted
 * prices re-render instantly when the currency is changed in Settings.
 * Kept in a "use client" module so server components can safely import
 * currency helpers (formatMoney, convertAmount) from "@/lib/currency".
 */
export function useCurrency(): number {
  return useSyncExternalStore(subscribeCurrency, getCurrencyVersion, () => 0);
}
