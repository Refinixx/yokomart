import type { EmailTemplateId, EmailVars } from "@/lib/email/types";

/**
 * Client-side helper that asks /api/emails/trigger to render + queue a branded email.
 * All triggers are fire-and-forget so demo flows are never blocked by email delivery.
 */
export function triggerEmail(
  templateId: EmailTemplateId,
  to: string | undefined | null,
  options: { toName?: string; storeId?: string; vars?: EmailVars; source?: string } = {},
): void {
  const recipient = (to || "").trim();
  if (!recipient || typeof window === "undefined") return;
  try {
    const payload = JSON.stringify({
      templateId,
      to: recipient,
      toName: options.toName,
      storeId: options.storeId,
      vars: options.vars,
      source: options.source || "web-app",
    });
    try {
      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        if (navigator.sendBeacon("/api/emails/trigger", blob)) return;
      }
    } catch {
      // fall through to fetch keepalive
    }
    fetch("/api/emails/trigger", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Email triggers must never throw in UI handlers.
  }
}

export function clientDeviceLabel(): string {
  if (typeof navigator === "undefined") return "Web browser";
  const ua = navigator.userAgent || "";
  const browser = /Edg\//.test(ua) ? "Microsoft Edge" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) && !/Chrome/.test(ua) ? "Safari" : /Firefox\//.test(ua) ? "Firefox" : "Web browser";
  const platform = /Windows/.test(ua) ? "Windows" : /Mac OS X|Macintosh/.test(ua) ? "macOS" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : "web";
  return `${browser} on ${platform}`;
}

export function currentTimeLabel(): string {
  return new Date().toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}
