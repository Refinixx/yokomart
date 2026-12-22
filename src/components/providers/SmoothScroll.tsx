"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { SETTINGS_SAVED_EVENT } from "@/lib/theme";

const ANCHOR_OFFSET = -92;
const SCROLL_TO_TOP_EVENT = "yokomart:scroll-to-top";
/** Gentle acceleration, then a soft ease-in landing at the destination. */
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Site-wide Lenis smooth scrolling (storefront + Merchant Studio).
 * - Pauses while any modal/drawer locks body scrolling and resumes afterwards.
 * - Respects the "Reduce motion" setting saved in Merchant Studio.
 * - Smoothly handles in-page anchor links.
 */
export default function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);
  const firstRoute = useRef(true);

  useEffect(() => {
    let observer: MutationObserver | null = null;

    const syncLock = () => {
      const lenis = lenisRef.current;
      if (!lenis) return;
      if (document.body.style.overflow === "hidden") lenis.stop();
      else lenis.start();
    };

    const onAnchorClick = (event: MouseEvent) => {
      const lenis = lenisRef.current;
      if (!lenis) return;
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const element = event.target as Element | null;
      const anchor = element?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const hash = anchor.getAttribute("href");
      if (!hash || hash === "#") return;
      const destination = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (!destination) return;
      event.preventDefault();
      lenis.scrollTo(destination, { offset: ANCHOR_OFFSET, duration: 0.95, easing: easeOutCubic });
      window.history.replaceState(null, "", hash);
    };

    const onScrollToTop = () => {
      const lenis = lenisRef.current;
      if (lenis) {
        lenis.scrollTo(0, { duration: 1.05, easing: easeInOutCubic, force: true });
        return;
      }
      const reduced =
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        document.documentElement.classList.contains("reduce-motion");
      window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
    };

    const destroy = () => {
      document.removeEventListener("click", onAnchorClick);
      observer?.disconnect();
      observer = null;
      lenisRef.current?.destroy();
      lenisRef.current = null;
    };

    const init = () => {
      if (lenisRef.current) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (document.documentElement.classList.contains("reduce-motion")) return;

      const lenis = new Lenis({
        autoRaf: true,
        lerp: 0.12,
        smoothWheel: true,
        wheelMultiplier: 1.05,
        touchMultiplier: 1.2,
        overscroll: false,
        anchors: false,
        autoToggle: false,
      });
      lenisRef.current = lenis;

      observer = new MutationObserver(syncLock);
      observer.observe(document.body, { attributes: true, attributeFilter: ["style"] });
      syncLock();
      document.addEventListener("click", onAnchorClick);
    };

    const onSettingsSaved = () => {
      // Let ThemeSync apply the reduce-motion class before deciding whether Lenis should run.
      window.requestAnimationFrame(() => {
        if (document.documentElement.classList.contains("reduce-motion")) destroy();
        else init();
      });
    };

    init();
    window.addEventListener(SETTINGS_SAVED_EVENT, onSettingsSaved);
    window.addEventListener(SCROLL_TO_TOP_EVENT, onScrollToTop);

    return () => {
      window.removeEventListener(SETTINGS_SAVED_EVENT, onSettingsSaved);
      window.removeEventListener(SCROLL_TO_TOP_EVENT, onScrollToTop);
      destroy();
    };
  }, []);

  // On route change, start at the top (or jump to the hash target) without a long animated scroll.
  useEffect(() => {
    if (firstRoute.current) {
      firstRoute.current = false;
      return;
    }
    const lenis = lenisRef.current;
    if (!lenis) return;
    const hash = window.location.hash;
    const target = hash ? document.querySelector<HTMLElement>(hash) : null;
    lenis.scrollTo(target ?? 0, {
      offset: target ? ANCHOR_OFFSET : 0,
      immediate: true,
      force: true,
    });
  }, [pathname]);

  return null;
}
