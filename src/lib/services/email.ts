/**
 * Email service — renders every YokaMart template, stores it in the outbox and delivers through
 * Resend when RESEND_API_KEY is configured. Without a key it runs in demo mode (outbox only).
 */

import { EMAIL_TEMPLATE_MAP } from "@/lib/email/templates";
import { DEFAULT_APP_URL } from "@/lib/email/core";
import type { EmailTemplateId, EmailVars } from "@/lib/email/types";
import { EmailRepository, type EmailMessageRecord } from "@/lib/repositories/emails";

export interface SendEmailInput {
  templateId: EmailTemplateId;
  to: string;
  toName?: string;
  storeId?: string;
  vars?: EmailVars;
  metadata?: Record<string, unknown>;
}

export interface SendEmailResult {
  ok: boolean;
  record: EmailMessageRecord | null;
  error?: string;
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const template = EMAIL_TEMPLATE_MAP[input.templateId];
  const to = (input.to || "").trim();
  if (!template || !to) return { ok: false, record: null, error: "Template or recipient missing" };

  const rawVars = input.vars ?? {};
  const firstName =
    typeof rawVars.firstName === "string" && rawVars.firstName
      ? rawVars.firstName
      : (input.toName || String(rawVars.customerName || rawVars.ownerName || "there")).split(/\s+/)[0];
  const vars: EmailVars = {
    appUrl: process.env.NEXT_PUBLIC_APP_URL || DEFAULT_APP_URL,
    ...rawVars,
    ...(rawVars.customerName === undefined && rawVars.ownerName === undefined && input.toName ? { customerName: input.toName } : {}),
    ...(rawVars.customerName === undefined && rawVars.ownerName === undefined && input.toName ? { ownerName: input.toName } : {}),
    ...(rawVars.firstName === undefined ? { firstName } : {}),
    email: typeof rawVars.email === "string" && rawVars.email ? rawVars.email : to,
    recipientEmail: to,
  };

  const content = template.build(vars);
  const from = process.env.EMAIL_FROM || "YokaMart <hello@yokamart.com>";
  const resendKey = process.env.RESEND_API_KEY;
  const demoMode = process.env.EMAIL_DEMO_MODE === "true" || !resendKey;

  let status: EmailMessageRecord["status"] = "demo";
  let provider: EmailMessageRecord["provider"] = "demo-outbox";
  let error: string | undefined;

  if (!demoMode) {
    provider = "resend";
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: [to],
          subject: content.subject,
          html: content.html,
          text: content.text,
          reply_to: process.env.EMAIL_REPLY_TO || "hello@yokamart.com",
        }),
      });
      if (response.ok) {
        status = "sent";
      } else {
        status = "failed";
        error = (await response.text().catch(() => "")) || `Resend returned ${response.status}`;
      }
    } catch (err) {
      status = "failed";
      error = err instanceof Error ? err.message : "Email delivery failed";
    }
  }

  const record = await EmailRepository.record({
    templateId: input.templateId,
    subject: content.subject,
    previewText: content.previewText,
    to,
    toName: input.toName,
    storeId: input.storeId,
    status,
    provider,
    html: content.html,
    text: content.text,
    error,
    metadata: input.metadata,
  });

  return { ok: status === "sent" || status === "demo", record, error };
}

/** Fire-and-forget helper for API route handlers / services. */
export async function sendEmailSilently(input: SendEmailInput): Promise<EmailMessageRecord | null> {
  try {
    const result = await sendEmail(input);
    return result.record;
  } catch {
    return null;
  }
}
