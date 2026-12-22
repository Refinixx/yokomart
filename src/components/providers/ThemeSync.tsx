"use client";

import { useEffect } from "react";
import { applyTheme, SETTINGS_SAVED_EVENT } from "@/lib/theme";
import { loadCurrencyFromSettings, setActiveCurrency } from "@/lib/currency";
import { loadSettings } from "@/lib/settings";

/**
 * Applies saved workspace settings to the whole site — storefront and admin:
 * - UI accent, surface theme, announcements and motion (CSS variables + data attributes)
 * - Storefront currency (exchange rate, symbol, rounding and formatting)
 * - Astra storefront controls (button shape, container, typography)
 * Reacts live to saves from Settings and to changes made in other tabs.
 */
export default function ThemeSync() {
  useEffect(() => {
    const sync = () => {
      const settings = loadSettings();
      applyTheme(settings.ui);
      setActiveCurrency(loadCurrencyFromSettings());
      const root = document.documentElement;
      root.dataset.astraButton = settings.astra.buttonShape;
      root.dataset.astraContainer = settings.astra.container;
      root.dataset.astraHeader = settings.astra.header;
      root.dataset.astraTypography = settings.astra.typography;
      root.dataset.astraPreset = settings.astra.preset;
      root.dataset.astraSaleBadge = settings.astra.saleBadge;
    };
    sync();
    window.addEventListener(SETTINGS_SAVED_EVENT, sync);
    window.addEventListener("storage", sync);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener?.("change", sync);
    return () => {
      window.removeEventListener(SETTINGS_SAVED_EVENT, sync);
      window.removeEventListener("storage", sync);
      media.removeEventListener?.("change", sync);
    };
  }, []);

  return null;
}
