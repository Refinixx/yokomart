"use client";

import { useSyncExternalStore } from "react";

export const STOREFRONT_STORAGE_KEY = "yokomart.storefront.v1";
export const STOREFRONT_UPDATED_EVENT = "yokomart:storefront-updated";

export interface StorefrontConfig {
  brand: {
    logoUrl: string;
    logoHeight: number;
  };
  header: {
    showAnnouncement: boolean;
    showSearch: boolean;
    showNav: boolean;
    showCart: boolean;
    showAccount: boolean;
    mobileSearch: boolean;
    mobileFilterButton: boolean;
    announcementPrimary: string;
    announcementSecondary: string;
    announcementPromo: string;
  };
  footer: {
    showNewsletter: boolean;
    showColumns: boolean;
    showClub: boolean;
    showSocials: boolean;
    showGiantLogo: boolean;
    showCoins: boolean;
    showLegal: boolean;
    showBackToTop: boolean;
    copyright: string;
  };
  sections: {
    homeHero: boolean;
    homePromoBanner: boolean;
    homeMarquee: boolean;
    homeCatalog: boolean;
    homeCollections: boolean;
    homeReviews: boolean;
    homeSellerCta: boolean;
    homeTrustStrip: boolean;
  };
}

export const DEFAULT_STOREFRONT_CONFIG: StorefrontConfig = {
  brand: {
    logoUrl: "",
    logoHeight: 34,
  },
  header: {
    showAnnouncement: true,
    showSearch: true,
    showNav: true,
    showCart: true,
    showAccount: true,
    mobileSearch: true,
    mobileFilterButton: true,
    announcementPrimary: "Express delivery across all 36 states + FCT",
    announcementSecondary: "30-day easy returns",
    announcementPromo: "New here? Use WELCOME15 for 15% off",
  },
  footer: {
    showNewsletter: true,
    showColumns: true,
    showClub: true,
    showSocials: true,
    showGiantLogo: true,
    showCoins: true,
    showLegal: true,
    showBackToTop: true,
    copyright: "",
  },
  sections: {
    homeHero: true,
    homePromoBanner: true,
    homeMarquee: true,
    homeCatalog: true,
    homeCollections: true,
    homeReviews: true,
    homeSellerCta: true,
    homeTrustStrip: true,
  },
};

export function parseStorefrontConfig(raw: string | null | undefined): StorefrontConfig {
  if (!raw) return DEFAULT_STOREFRONT_CONFIG;
  try {
    const parsed = JSON.parse(raw) as Partial<StorefrontConfig>;
    return {
      brand: { ...DEFAULT_STOREFRONT_CONFIG.brand, ...(parsed.brand ?? {}) },
      header: { ...DEFAULT_STOREFRONT_CONFIG.header, ...(parsed.header ?? {}) },
      footer: { ...DEFAULT_STOREFRONT_CONFIG.footer, ...(parsed.footer ?? {}) },
      sections: { ...DEFAULT_STOREFRONT_CONFIG.sections, ...(parsed.sections ?? {}) },
    };
  } catch {
    return DEFAULT_STOREFRONT_CONFIG;
  }
}

export function loadStorefrontConfig(): StorefrontConfig {
  if (typeof window === "undefined") return DEFAULT_STOREFRONT_CONFIG;
  try {
    return parseStorefrontConfig(window.localStorage.getItem(STOREFRONT_STORAGE_KEY));
  } catch {
    return DEFAULT_STOREFRONT_CONFIG;
  }
}

export function saveStorefrontConfig(config: StorefrontConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STOREFRONT_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Storage unavailable — still notify subscribers so the live session updates.
  }
  window.dispatchEvent(new CustomEvent(STOREFRONT_UPDATED_EVENT));
}

let cachedRaw: string | null | undefined;
let cachedConfig: StorefrontConfig = DEFAULT_STOREFRONT_CONFIG;

function getSnapshot(): StorefrontConfig {
  if (typeof window === "undefined") return DEFAULT_STOREFRONT_CONFIG;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STOREFRONT_STORAGE_KEY);
  } catch {
    raw = null;
  }
  if (cachedRaw === raw && cachedRaw !== undefined) return cachedConfig;
  cachedRaw = raw;
  cachedConfig = parseStorefrontConfig(raw);
  return cachedConfig;
}

function subscribe(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === STOREFRONT_STORAGE_KEY) onChange();
  };
  window.addEventListener(STOREFRONT_UPDATED_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(STOREFRONT_UPDATED_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

const getServerSnapshot = () => DEFAULT_STOREFRONT_CONFIG;

/** Live storefront appearance config (header, footer, logo and home sections). */
export function useStorefrontConfig(): StorefrontConfig {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
