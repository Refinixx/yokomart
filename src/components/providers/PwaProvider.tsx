"use client";

/* eslint-disable react-hooks/set-state-in-effect -- PWA install prompt, service worker and online state hydrate after mount */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, Download, LoaderCircle, Monitor, MoreHorizontal, Share, Smartphone, WifiOff, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

declare global {
  interface Window {
    __yokomartInstallPrompt?: BeforeInstallPromptEvent;
  }
}

export type InstallOutcome = "accepted" | "dismissed" | "unavailable";

interface PwaContextValue {
  canInstall: boolean;
  isInstalled: boolean;
  isOnline: boolean;
  swReady: boolean;
  promptInstall: () => Promise<InstallOutcome>;
  openHelp: () => void;
  closeHelp: () => void;
}

const PwaContext = createContext<PwaContextValue | null>(null);

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const standaloneMedia = window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return standaloneMedia || iosStandalone;
}

export function usePwa(): PwaContextValue {
  const context = useContext(PwaContext);
  if (!context) {
    throw new Error("usePwa must be used inside <PwaProvider>");
  }
  return context;
}

/**
 * Owns the browser-local PWA experience: service worker registration, the install prompt,
 * installed/offline status and the install-help modal used when the native prompt is unavailable.
 */
export default function PwaProvider({ children }: { children: ReactNode }) {
  const { pushToast } = useStore();
  const [canInstall, setCanInstall] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [swReady, setSwReady] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const deferredRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const standalone = isStandaloneMode();
    setIsInstalled(standalone);
    setIsOnline(window.navigator.onLine);
    if (standalone) {
      setCanInstall(false);
      return;
    }
    const captured = window.__yokomartInstallPrompt;
    if (captured) {
      deferredRef.current = captured;
      setCanInstall(true);
    }
  }, []);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      const promptEvent = event as BeforeInstallPromptEvent;
      event.preventDefault();
      deferredRef.current = promptEvent;
      window.__yokomartInstallPrompt = promptEvent;
      setCanInstall(true);
    };
    const onCustomAvailable = () => {
      if (deferredRef.current) return;
      const captured = window.__yokomartInstallPrompt;
      if (captured) {
        deferredRef.current = captured;
        setCanInstall(true);
      }
    };
    const onInstalled = () => {
      deferredRef.current = null;
      window.__yokomartInstallPrompt = undefined;
      setCanInstall(false);
      setIsInstalled(true);
      setHelpOpen(false);
      pushToast("YokaMart installed", "Open the app from your home screen or app list — it works offline too.", "success");
    };
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("yokomart:install-available", onCustomAvailable);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("yokomart:install-available", onCustomAvailable);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [pushToast]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    let cancelled = false;
    let interval: number | undefined;
    let reloaded = false;
    const hadController = Boolean(navigator.serviceWorker.controller);
    const onControllerChange = () => {
      // A new build's service worker took control — refresh the open app once so it
      // immediately shows the updated version instead of stale cached HTML.
      if (!hadController || reloaded) return;
      reloaded = true;
      window.location.reload();
    };
    const checkForUpdate = (registration?: ServiceWorkerRegistration) => {
      if (registration) void registration.update().catch(() => undefined);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void navigator.serviceWorker.getRegistration("/").then(checkForUpdate);
    };
    const onOnline = () => void navigator.serviceWorker.getRegistration("/").then(checkForUpdate);

    navigator.serviceWorker.ready
      .then(() => {
        if (!cancelled) setSwReady(true);
      })
      .catch(() => undefined);
    if (process.env.NODE_ENV !== "production") {
      return () => {
        cancelled = true;
      };
    }
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((registration) => {
        if (cancelled) return registration;
        setSwReady(true);
        checkForUpdate(registration);
        interval = window.setInterval(() => checkForUpdate(registration), 60 * 60 * 1000);
        return registration;
      })
      .catch(() => {
        // Registration can be blocked in private browsing; the site still works online.
      });
    return () => {
      cancelled = true;
      if (interval) window.clearInterval(interval);
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  const openHelp = useCallback(() => setHelpOpen(true), []);
  const closeHelp = useCallback(() => setHelpOpen(false), []);

  const promptInstall = useCallback(async (): Promise<InstallOutcome> => {
    if (isStandaloneMode()) {
      setIsInstalled(true);
      return "unavailable";
    }
    const promptEvent = deferredRef.current ?? window.__yokomartInstallPrompt ?? null;
    if (!promptEvent) {
      setHelpOpen(true);
      return "unavailable";
    }
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      deferredRef.current = null;
      window.__yokomartInstallPrompt = undefined;
      setCanInstall(false);
      if (choice.outcome === "accepted") {
        setIsInstalled(true);
        pushToast("YokaMart installed", "Open the app from your home screen or app list — it works offline too.", "success");
        return "accepted";
      }
      return "dismissed";
    } catch {
      deferredRef.current = null;
      setCanInstall(false);
      setHelpOpen(true);
      return "unavailable";
    }
  }, [pushToast]);

  const value = useMemo<PwaContextValue>(
    () => ({ canInstall, isInstalled, isOnline, swReady, promptInstall, openHelp, closeHelp }),
    [canInstall, isInstalled, isOnline, swReady, promptInstall, openHelp, closeHelp],
  );

  return (
    <PwaContext.Provider value={value}>
      {children}
      <PwaInstallModal open={helpOpen} isInstalled={isInstalled} onClose={closeHelp} />
      {!isOnline ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[88px] left-1/2 z-[260] inline-flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-ink px-4 py-2 text-[11px] font-bold text-white md:bottom-5"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-light)]" />
          <span className="truncate">You&apos;re offline — showing cached YokaMart pages</span>
        </div>
      ) : null}
    </PwaContext.Provider>
  );
}

function PwaInstallModal({ open, isInstalled, onClose }: { open: boolean; isInstalled: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[320] flex items-end justify-center bg-ink/45 p-4 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="animate-step-in relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-[28px] border border-line bg-white p-5 text-ink sm:p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close install instructions"
          className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full border border-line bg-paper text-ink-soft transition hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[18px] border border-line bg-paper p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="YokaMart app icon" className="h-full w-full rounded-[12px] object-contain" />
          </span>
          <div className="min-w-0 pr-8">
            <p className="text-[9.5px] font-extrabold tracking-[0.14em] text-brand uppercase">Install app</p>
            <h2 id="pwa-install-title" className="mt-0.5 text-[22px] leading-tight font-extrabold tracking-[-0.035em]">
              {isInstalled ? "YokaMart is installed" : "Add YokaMart to your device"}
            </h2>
          </div>
        </div>

        {isInstalled ? (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-brand/15 bg-lilac/50 px-4 py-3.5 text-[11.5px] leading-relaxed font-medium text-brand-deep">
            <Check className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={3} />
            The app is already installed. Open it from your home screen, desktop or app list — it keeps working offline when
            localhost is stopped.
          </div>
        ) : (
          <>
            <p className="mt-3 text-[11.5px] leading-relaxed font-medium text-muted">
              Your browser did not show its automatic install prompt. Use the built-in install option below &mdash; it only takes a
              moment, and the installed app opens in its own window and works offline.
            </p>
            <div className="mt-4 space-y-2.5">
              <InstallStep
                icon={<Monitor className="h-4 w-4" />}
                title="Chrome / Edge on desktop"
                copy="Open the address-bar install icon, or go to Menu → Cast, save and share → Install page as app."
              />
              <InstallStep
                icon={<Smartphone className="h-4 w-4" />}
                title="Android (Chrome)"
                copy="Tap the three-dot menu, then choose Install app or Add to Home screen."
              />
              <InstallStep
                icon={<Share className="h-4 w-4" />}
                title="iPhone / iPad (Safari)"
                copy="Tap Share, then scroll down and choose Add to Home Screen."
              />
            </div>
            <p className="mt-4 flex items-center gap-2 rounded-2xl bg-paper px-3.5 py-2.5 text-[10.5px] leading-relaxed font-medium text-muted">
              <MoreHorizontal className="h-4 w-4 shrink-0 text-brand" />
              Already installed? Launch YokaMart from your app list &mdash; it will use the saved offline cache.
            </p>
          </>
        )}

        <button
          type="button"
          onClick={onClose}
          className="btn-solid mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl px-5 text-xs font-extrabold text-white transition hover:brightness-105"
        >
          {isInstalled ? <Check className="h-4 w-4" /> : <Download className="h-4 w-4" />}
          {isInstalled ? "Got it" : "Got it — take me back"}
        </button>
      </div>
    </div>
  );
}

function InstallStep({ icon, title, copy }: { icon: ReactNode; title: string; copy: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-line bg-paper/50 px-3.5 py-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-brand-deep">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11.5px] font-extrabold text-ink">{title}</p>
        <p className="mt-0.5 text-[10.5px] leading-relaxed font-medium text-muted">{copy}</p>
      </div>
    </div>
  );
}

export function InstallSpinner() {
  return <LoaderCircle className="h-4 w-4 animate-spin" />;
}
