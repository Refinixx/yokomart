import type { EmailContent, EmailOrderItem } from "@/lib/email/types";

/** Shared premium email layout + reusable content blocks. All styles are inline for email clients. */

export const DEFAULT_APP_URL = "https://yokamart.com";
const FONT = "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const SERIF = "'Instrument Serif', Georgia, 'Times New Roman', serif";

/* Brand palette — anchored on the original YokaMart purple wordmark (#522E91). */
const BRAND = "#522E91";
const BRAND_MID = "#6D45B8";
const INK = "#191725";
const BODY_TEXT = "#5D5973";
const MUTED = "#8A86A0";
const HAIRLINE = "#ECE8F5";
const SURFACE = "#F7F5FC";
const CANVAS = "#F4F2F9";
const GOLD = "#F3D45F";

/** Absolute HTTPS URL for the original YokaMart wordmark PNG (email clients do not render SVG reliably). */
export function emailLogoUrl(appUrl: string, variant: "color" | "white" = "color"): string {
  const base = (appUrl || DEFAULT_APP_URL).replace(/\/+$/, "");
  const file = variant === "white" ? "yokomart-wordmark-white.png" : "yokomart-wordmark.png";
  return `${base}/logo/${file}`;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const map: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return map[character] ?? character;
  });
}

export function formatMoney(value: unknown): string {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "$0.00";
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatNumber(value: unknown): string {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "0";
  return amount.toLocaleString("en-US");
}

export function appUrlFrom(vars: Record<string, unknown>): string {
  const configured = typeof vars.appUrl === "string" && vars.appUrl.trim() ? vars.appUrl.trim() : "";
  const fallback =
    typeof process !== "undefined" && process.env.NEXT_PUBLIC_APP_URL ? process.env.NEXT_PUBLIC_APP_URL : DEFAULT_APP_URL;
  return (configured || fallback).replace(/\/+$/, "");
}

export function emailPrefsUrl(appUrl: string, email: string, unsubscribe = false): string {
  const params = new URLSearchParams();
  if (email) params.set("email", email);
  if (unsubscribe) params.set("unsubscribe", "1");
  return `${appUrl}/email-preferences${params.toString() ? `?${params.toString()}` : ""}`;
}

export function accentTitle(title: string, accentWord?: string): string {
  const safeTitle = escapeHtml(title);
  if (!accentWord) return safeTitle;
  return `${safeTitle} <span style="font-family:${SERIF};font-weight:400;font-style:italic;color:${BRAND};letter-spacing:-0.02em;">${escapeHtml(accentWord)}</span>`;
}

export function paragraph(text: string): string {
  return `<p style="margin:0 0 14px;font-family:${FONT};font-size:14px;line-height:1.72;color:${BODY_TEXT};">${text}</p>`;
}

export function smallHeading(text: string): string {
  return `<p style="margin:26px 0 10px;font-family:${FONT};font-size:10px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:${BRAND};">${escapeHtml(text)}</p>`;
}

export function detailTable(rows: { label: string; value: string; strong?: boolean }[]): string {
  const body = rows
    .map(
      (row) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid ${HAIRLINE};font-family:${FONT};font-size:12px;line-height:1.5;color:${MUTED};vertical-align:top;width:42%;">${escapeHtml(row.label)}</td>
        <td style="padding:10px 0;border-bottom:1px solid ${HAIRLINE};font-family:${FONT};font-size:12px;line-height:1.5;font-weight:${row.strong ? 800 : 700};color:${row.strong ? BRAND : INK};text-align:right;vertical-align:top;">${row.value}</td>
      </tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0 4px;border-collapse:collapse;">${body}</table>`;
}

export function infoBox(options: { title?: string; body: string; tone?: "info" | "success" | "warning" | "danger" }): string {
  const palette = {
    info: { bg: "#F6F3FC", border: "#E5DCF6", title: "#4A2B85", text: "#5D5875" },
    success: { bg: "#EEF9F4", border: "#C4EAD8", title: "#0A6B4E", text: "#3D6A59" },
    warning: { bg: "#FFF8E8", border: "#F2DFAD", title: "#7A5607", text: "#78643A" },
    danger: { bg: "#FFF1F2", border: "#F5CBD1", title: "#9F1D2C", text: "#7C4A50" },
  }[options.tone ?? "info"];
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0 4px;border-collapse:separate;">
    <tr><td style="background:${palette.bg};border:1px solid ${palette.border};border-radius:18px;padding:16px 18px;font-family:${FONT};">
      ${options.title ? `<p style="margin:0 0 5px;font-size:12px;font-weight:800;color:${palette.title};">${escapeHtml(options.title)}</p>` : ""}
      <div style="margin:0;font-size:12px;line-height:1.68;color:${palette.text};">${options.body}</div>
    </td></tr>
  </table>`;
}

export function codeBox(code: string, label = "Verification code", note = "This code expires in 15 minutes."): string {
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:20px 0 14px;border-collapse:separate;">
    <tr><td align="center" style="background:${SURFACE};border:1px dashed #CDBCEC;border-radius:22px;padding:24px 18px;font-family:${FONT};">
      <p style="margin:0 0 8px;font-size:9px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:${MUTED};">${escapeHtml(label)}</p>
      <p style="margin:0;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:34px;font-weight:800;letter-spacing:9px;color:#3A1F6E;">${escapeHtml(code)}</p>
      <p style="margin:8px 0 0;font-size:11px;color:${MUTED};">${escapeHtml(note)}</p>
    </td></tr>
  </table>`;
}

export function bulletList(items: string[]): string {
  const rows = items
    .map(
      (item) => `<tr>
        <td width="18" valign="top" style="padding:5px 0;font-family:${FONT};font-size:13px;line-height:1.5;color:${BRAND_MID};">&#8226;</td>
        <td style="padding:5px 0;font-family:${FONT};font-size:13px;line-height:1.62;color:#4A4760;">${item}</td>
      </tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:12px 0 4px;border-collapse:collapse;">${rows}</table>`;
}

export function stepsList(steps: { title: string; copy?: string; done?: boolean }[]): string {
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0 4px;border-collapse:separate;">
    ${steps
      .map(
        (step, index) => `<tr><td style="padding:0 0 10px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:separate;">
            <tr>
              <td width="30" valign="top" style="padding-top:1px;">
                <span style="display:inline-block;width:22px;height:22px;line-height:22px;text-align:center;border-radius:999px;background:${step.done ? BRAND : "#F1ECFA"};color:${step.done ? "#ffffff" : BRAND};font-family:${FONT};font-size:10px;font-weight:800;">${step.done ? "&#10003;" : index + 1}</span>
              </td>
              <td style="font-family:${FONT};">
                <p style="margin:0;font-size:12.5px;font-weight:800;color:${INK};">${escapeHtml(step.title)}</p>
                ${step.copy ? `<p style="margin:3px 0 0;font-size:11.5px;line-height:1.6;color:${MUTED};">${step.copy}</p>` : ""}
              </td>
            </tr>
          </table>
        </td></tr>`,
      )
      .join("")}
  </table>`;
}

export function orderItemsTable(
  items: EmailOrderItem[],
  totals?: { subtotal?: number; discount?: number; tax?: number; shipping?: number; total?: number; shippingLabel?: string },
): string {
  const rows = items
    .map(
      (item) => `<tr>
        <td style="padding:11px 0;border-bottom:1px solid ${HAIRLINE};font-family:${FONT};">
          <p style="margin:0;font-size:12.5px;font-weight:800;color:${INK};">${escapeHtml(item.name)}</p>
          ${item.meta ? `<p style="margin:2px 0 0;font-size:10.5px;color:${MUTED};">${escapeHtml(item.meta)}</p>` : ""}
        </td>
        <td style="padding:11px 0;border-bottom:1px solid ${HAIRLINE};font-family:${FONT};font-size:12px;font-weight:700;color:#7B7890;text-align:center;white-space:nowrap;">&times; ${escapeHtml(item.quantity)}</td>
        <td style="padding:11px 0;border-bottom:1px solid ${HAIRLINE};font-family:${FONT};font-size:12.5px;font-weight:800;color:${INK};text-align:right;white-space:nowrap;">${formatMoney(item.unitPrice * item.quantity)}</td>
      </tr>`,
    )
    .join("");

  const totalRows: string[] = [];
  if (totals) {
    if (typeof totals.subtotal === "number") totalRows.push(`<tr><td style="padding:5px 0;font-size:12px;color:#7B7890;">Subtotal</td><td style="padding:5px 0;text-align:right;font-size:12px;font-weight:700;color:${INK};">${formatMoney(totals.subtotal)}</td></tr>`);
    if (typeof totals.discount === "number" && totals.discount > 0) totalRows.push(`<tr><td style="padding:5px 0;font-size:12px;color:#0A6B4E;">Discount</td><td style="padding:5px 0;text-align:right;font-size:12px;font-weight:700;color:#0A6B4E;">-${formatMoney(totals.discount)}</td></tr>`);
    if (typeof totals.tax === "number") totalRows.push(`<tr><td style="padding:5px 0;font-size:12px;color:#7B7890;">Tax</td><td style="padding:5px 0;text-align:right;font-size:12px;font-weight:700;color:${INK};">${formatMoney(totals.tax)}</td></tr>`);
    if (typeof totals.shipping === "number") totalRows.push(`<tr><td style="padding:5px 0;font-size:12px;color:#7B7890;">${escapeHtml(totals.shippingLabel || "Delivery")}</td><td style="padding:5px 0;text-align:right;font-size:12px;font-weight:700;color:${INK};">${totals.shipping === 0 ? "Free" : formatMoney(totals.shipping)}</td></tr>`);
    if (typeof totals.total === "number") totalRows.push(`<tr><td style="padding:11px 0 0;border-top:1px solid #DCD4EC;font-size:13px;font-weight:800;color:${BRAND};">Total</td><td style="padding:11px 0 0;border-top:1px solid #DCD4EC;text-align:right;font-size:15px;font-weight:800;color:${BRAND};">${formatMoney(totals.total)}</td></tr>`);
  }

  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0 4px;border-collapse:collapse;">
    <tr>
      <td style="padding:0 0 8px;border-bottom:1px solid #E7E2F2;font-family:${FONT};font-size:9px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:${MUTED};">Item</td>
      <td style="padding:0 0 8px;border-bottom:1px solid #E7E2F2;font-family:${FONT};font-size:9px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:${MUTED};text-align:center;">Qty</td>
      <td style="padding:0 0 8px;border-bottom:1px solid #E7E2F2;font-family:${FONT};font-size:9px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:${MUTED};text-align:right;">Price</td>
    </tr>
    ${rows}
    ${totalRows.length ? `<tr><td colspan="3" style="padding-top:10px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-family:${FONT};margin-left:auto;max-width:260px;">${totalRows.join("")}</table></td></tr>` : ""}
  </table>`;
}

export function statTiles(stats: { label: string; value: string }[]): string {
  const cells = stats
    .map(
      (stat) => `<td width="${Math.floor(100 / stats.length)}%" valign="top" style="padding:4px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:${SURFACE};border:1px solid #E9E2F5;border-radius:16px;border-collapse:separate;">
          <tr><td style="padding:13px;font-family:${FONT};">
            <p style="margin:0 0 4px;font-size:8.5px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${MUTED};">${escapeHtml(stat.label)}</p>
            <p style="margin:0;font-size:15px;font-weight:800;color:${INK};">${escapeHtml(stat.value)}</p>
          </td></tr>
        </table>
      </td>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:14px -4px 4px;border-collapse:separate;"><tr>${cells}</tr></table>`;
}

export function badgePill(text: string, tone: "green" | "gold" | "red" | "slate" = "green"): string {
  const palettes = {
    green: { bg: "#E9F7F0", color: "#0A6B4E" },
    gold: { bg: "#FFF4D6", color: "#7A5607" },
    red: { bg: "#FFE9EA", color: "#9F1D2C" },
    slate: { bg: "#F0EEF6", color: "#5C5870" },
  }[tone];
  return `<span style="display:inline-block;border-radius:999px;background:${palettes.bg};color:${palettes.color};padding:5px 11px;font-family:${FONT};font-size:9px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;">${escapeHtml(text)}</span>`;
}

export interface EmailLayoutOptions {
  subject: string;
  previewText: string;
  eyebrow: string;
  title: string;
  accentWord?: string;
  headerTag?: string;
  intro?: string;
  bodyHtml: string;
  cta?: { label: string; href: string; secondaryLabel?: string; secondaryHref?: string };
  footerNote?: string;
  recipientEmail?: string;
  appUrl?: string;
  footerBadge?: string;
}

export function renderEmailLayout(options: EmailLayoutOptions): EmailContent {
  const appUrl = (options.appUrl || DEFAULT_APP_URL).replace(/\/+$/, "");
  const to = options.recipientEmail || "";
  const preferencesUrl = emailPrefsUrl(appUrl, to);
  const unsubscribeUrl = emailPrefsUrl(appUrl, to, true);
  const titleHtml = accentTitle(options.title, options.accentWord);
  const preview = escapeHtml(options.previewText);
  const logoColor = emailLogoUrl(appUrl, "color");
  const logoWhite = emailLogoUrl(appUrl, "white");

  const ctaHtml = options.cta
    ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:28px 0 8px;border-collapse:separate;">
        <tr>
          <td bgcolor="${BRAND}" style="border-radius:14px;background:${BRAND};">
            <a href="${escapeHtml(options.cta.href)}" style="display:inline-block;padding:15px 27px;font-family:${FONT};font-size:13px;font-weight:800;letter-spacing:0.01em;color:#ffffff;text-decoration:none;border-radius:14px;">${escapeHtml(options.cta.label)} &rarr;</a>
          </td>
          ${
            options.cta.secondaryLabel && options.cta.secondaryHref
              ? `<td style="padding-left:18px;font-family:${FONT};font-size:12px;font-weight:800;"><a href="${escapeHtml(options.cta.secondaryHref)}" style="color:${BRAND};text-decoration:underline;">${escapeHtml(options.cta.secondaryLabel)}</a></td>`
              : ""
          }
        </tr>
      </table>`
    : "";

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>${escapeHtml(options.subject)}</title>
  <base target="_blank" />
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
    @media (max-width: 640px) {
      .email-shell { padding: 18px 10px 16px !important; }
      .email-header { padding: 20px 22px 18px !important; }
      .email-body { padding: 26px 22px 24px !important; }
      .email-h1 { font-size: 26px !important; line-height: 1.12 !important; }
      .email-footer { padding: 26px 22px 22px !important; }
      .email-tag { display: none !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:${CANVAS};-webkit-text-size-adjust:100%;">
  <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${preview}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${CANVAS}" style="background:${CANVAS};border-collapse:collapse;">
    <tr>
      <td align="center" class="email-shell" style="padding:32px 12px 24px;">
        <table role="presentation" width="640" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:640px;border-collapse:separate;">
          <tr>
            <td style="border-radius:28px;background:#ffffff;overflow:hidden;border:1px solid #E7E2F2;">
              <!-- Brand accent bar -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
                <tr>
                  <td width="82%" height="5" bgcolor="${BRAND}" style="height:5px;width:82%;background:${BRAND};font-size:1px;line-height:1px;">&nbsp;</td>
                  <td width="18%" height="5" bgcolor="${GOLD}" style="height:5px;width:18%;background:${GOLD};font-size:1px;line-height:1px;">&nbsp;</td>
                </tr>
              </table>

              <!-- Modern header with the original YokaMart wordmark -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#ffffff;border-collapse:collapse;">
                <tr>
                  <td class="email-header" style="padding:24px 32px 22px;border-bottom:1px solid #F0EDF7;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
                      <tr>
                        <td valign="middle" style="font-family:${FONT};">
                          <a href="${escapeHtml(appUrl)}" style="display:inline-block;text-decoration:none;">
                            <img src="${escapeHtml(logoColor)}" width="140" height="31" alt="YokaMart" style="display:block;width:140px;height:31px;border:0;outline:none;text-decoration:none;" />
                          </a>
                        </td>
                        <td class="email-tag" align="right" valign="middle">
                          <span style="display:inline-block;border:1px solid #E4DBF5;background:#F5F2FC;border-radius:999px;padding:7px 13px;font-family:${FONT};font-size:9px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:${BRAND};">${escapeHtml(options.headerTag || "YokaMart")}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Body -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
                <tr>
                  <td class="email-body" style="padding:34px 32px 32px;font-family:${FONT};">
                    <p style="margin:0 0 12px;font-family:${FONT};font-size:9.5px;font-weight:800;letter-spacing:0.17em;text-transform:uppercase;color:${BRAND_MID};">${escapeHtml(options.eyebrow)}</p>
                    <h1 class="email-h1" style="margin:0 0 16px;font-family:${FONT};font-size:31px;line-height:1.1;font-weight:800;letter-spacing:-0.9px;color:${INK};">${titleHtml}</h1>
                    ${options.intro ? `<p style="margin:0 0 16px;font-family:${FONT};font-size:14px;line-height:1.72;color:${BODY_TEXT};">${options.intro}</p>` : ""}
                    ${options.bodyHtml}
                    ${ctaHtml}
                  </td>
                </tr>
              </table>

              <!-- Modern dark footer with the original white YokaMart wordmark -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${INK}" style="background:${INK};border-collapse:collapse;">
                <tr>
                  <td class="email-footer" style="padding:30px 32px 26px;font-family:${FONT};color:#ffffff;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
                      <tr>
                        <td valign="middle">
                          <a href="${escapeHtml(appUrl)}" style="display:inline-block;text-decoration:none;">
                            <img src="${escapeHtml(logoWhite)}" width="145" height="32" alt="YokaMart" style="display:block;width:145px;height:32px;border:0;outline:none;text-decoration:none;" />
                          </a>
                          <p style="margin:10px 0 0;font-size:10.5px;font-weight:600;letter-spacing:0.02em;color:rgba(255,255,255,0.52);">Considered finds, delivered across Nigeria.</p>
                        </td>
                        <td align="right" valign="middle">
                          <span style="display:inline-block;border:1px solid rgba(243,212,95,0.35);background:rgba(243,212,95,0.1);border-radius:999px;padding:6px 11px;font-size:8px;font-weight:800;letter-spacing:1.3px;text-transform:uppercase;color:${GOLD};">${escapeHtml(options.footerBadge || "YokaMart Care")}</span>
                        </td>
                      </tr>
                    </table>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0 0;border-collapse:collapse;">
                      <tr>
                        <td style="padding:14px 0 0;border-top:1px solid rgba(255,255,255,0.14);font-family:${FONT};font-size:10.5px;line-height:1.9;">
                          <a href="${escapeHtml(appUrl)}/shop" style="color:rgba(255,255,255,0.75);text-decoration:none;margin-right:14px;">Shop</a>
                          <a href="${escapeHtml(appUrl)}/account" style="color:rgba(255,255,255,0.75);text-decoration:none;margin-right:14px;">My account</a>
                          <a href="${escapeHtml(appUrl)}/orders" style="color:rgba(255,255,255,0.75);text-decoration:none;margin-right:14px;">Track order</a>
                          <a href="${escapeHtml(appUrl)}/contact" style="color:rgba(255,255,255,0.75);text-decoration:none;margin-right:14px;">Help centre</a>
                          <a href="${escapeHtml(preferencesUrl)}" style="color:${GOLD};text-decoration:none;margin-right:14px;">Email preferences</a>
                          <a href="${escapeHtml(unsubscribeUrl)}" style="color:rgba(255,255,255,0.55);text-decoration:underline;">Unsubscribe</a>
                        </td>
                      </tr>
                    </table>
                    ${options.footerNote ? `<p style="margin:14px 0 0;font-size:10px;line-height:1.65;color:rgba(255,255,255,0.46);">${options.footerNote}</p>` : ""}
                    <p style="margin:12px 0 0;font-size:9.5px;line-height:1.6;color:rgba(255,255,255,0.35);">YokaMart &middot; Victoria Island, Lagos, Nigeria &middot; &copy; 2026 YokaMart. All rights reserved.</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:18px 12px 0;font-family:${FONT};font-size:9px;line-height:1.6;color:${MUTED};">
              You are receiving this email because you have an account or placed an order with YokaMart.<br />
              Need help? Reply to this email or contact hello@yokamart.com.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return {
    subject: options.subject,
    previewText: options.previewText,
    html,
    text: htmlToPlainText(html),
  };
}

export function htmlToPlainText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<head[\s\S]*?<\/head>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|h1|h2|h3|li|table)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&middot;/g, "·")
    .replace(/&rarr;/g, "→")
    .replace(/&times;/g, "×")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}
