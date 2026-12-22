/**
 * Email outbox repository — in-memory with a fresh demo seed today, Prisma-ready tomorrow.
 * Replace the TODO [DB CONNECT] blocks with an EmailLog / EmailOutbox table.
 */

import { renderEmailTemplate, EMAIL_TEMPLATE_MAP } from "@/lib/email/templates";
import type { EmailCategory, EmailTemplateId, EmailVars } from "@/lib/email/types";

export type EmailDeliveryStatus = "sent" | "queued" | "demo" | "failed";
export type EmailProvider = "resend" | "demo-outbox";

export interface EmailMessageRecord {
  id: string;
  templateId: EmailTemplateId;
  templateName: string;
  category: EmailCategory;
  subject: string;
  previewText: string;
  to: string;
  toName?: string;
  storeId?: string;
  status: EmailDeliveryStatus;
  provider: EmailProvider;
  html: string;
  text: string;
  createdAt: number;
  error?: string;
  metadata?: Record<string, unknown>;
}

export type EmailOutboxSummary = Omit<EmailMessageRecord, "html" | "text">;

const outbox: EmailMessageRecord[] = [];

function makeRecord(input: Omit<EmailMessageRecord, "id" | "createdAt" | "templateName" | "category"> & { createdAt?: number }): EmailMessageRecord {
  const template = EMAIL_TEMPLATE_MAP[input.templateId];
  return {
    ...input,
    id: `mail_${Date.now()}_${Math.floor(Math.random() * 100000)}`,
    templateName: template?.name ?? input.templateId,
    category: template?.category ?? "Account & security",
    createdAt: input.createdAt ?? Date.now(),
  };
}

function seedOutbox(): void {
  if (outbox.length > 0) return;
  const seeds: { templateId: EmailTemplateId; to: string; toName: string; minutesAgo: number; storeId?: string; vars?: EmailVars }[] = [
    {
      templateId: "customer_welcome",
      to: "alex.morgan@example.com",
      toName: "Alex Morgan",
      minutesAgo: 46,
      vars: { firstName: "Alex", customerName: "Alex Morgan", email: "alex.morgan@example.com" },
    },
    {
      templateId: "order_confirmation",
      to: "ava.thompson@example.com",
      toName: "Ava Thompson",
      minutesAgo: 22,
      storeId: "store_main",
      vars: {
        firstName: "Ava",
        customerName: "Ava Thompson",
        email: "ava.thompson@example.com",
        orderNumber: "YM-48580",
        orderDate: "Dec 22, 2026",
        orderTotal: 264.88,
        subtotal: 288,
        discount: 43.2,
        tax: 19.58,
        shipping: 3.5,
        paymentMethod: "Visa ending 4242",
        deliveryMethod: "Express delivery · 1–2 business days",
        deliveryAddress: "14 Adeola Odeku Street, Victoria Island, Lagos 101233, Nigeria",
      },
    },
    {
      templateId: "new_sale_alert",
      to: "williams@yokamart.com",
      toName: "Williams Progress",
      minutesAgo: 21,
      storeId: "store_main",
      vars: {
        firstName: "Williams",
        customerName: "Ava Thompson",
        email: "ava.thompson@example.com",
        storeName: "YokaMart",
        orderNumber: "YM-48580",
        orderTotal: 264.88,
        subtotal: 288,
        discount: 43.2,
        tax: 19.58,
        shipping: 3.5,
        paymentMethod: "Visa ending 4242",
      },
    },
    {
      templateId: "store_registration_approved",
      to: "adaeze@threadandsole.ng",
      toName: "Adaeze Okafor",
      minutesAgo: 168,
      storeId: "store-thread-and-sole",
      vars: {
        firstName: "Adaeze",
        customerName: "Adaeze Okafor",
        email: "adaeze@threadandsole.ng",
        storeName: "Thread & Sole Lagos",
        storeHandle: "thread-and-sole",
        workspaceUrl: "https://yokamart.com/admin?store=store-thread-and-sole",
        planName: "Starter",
      },
    },
  ];
  const now = Date.now();
  for (const seed of seeds) {
    const template = EMAIL_TEMPLATE_MAP[seed.templateId];
    if (!template) continue;
    const content = template.build({
      ...(seed.vars ?? {}),
      email: seed.to,
      recipientEmail: seed.to,
      appUrl: process.env.NEXT_PUBLIC_APP_URL || "https://yokamart.com",
    });
    outbox.push(
      makeRecord({
        templateId: seed.templateId,
        subject: content.subject,
        previewText: content.previewText,
        to: seed.to,
        toName: seed.toName,
        storeId: seed.storeId,
        status: "demo",
        provider: "demo-outbox",
        html: content.html,
        text: content.text,
        createdAt: now - seed.minutesAgo * 60 * 1000,
      }),
    );
  }
}

seedOutbox();

export const EmailRepository = {
  async record(
    input: Omit<EmailMessageRecord, "id" | "createdAt" | "templateName" | "category"> & { createdAt?: number },
  ): Promise<EmailMessageRecord> {
    // TODO [DB CONNECT]: `await db.emailLog.create({ data: input })`
    const record = makeRecord(input);
    outbox.unshift(record);
    if (outbox.length > 400) outbox.length = 400;
    return record;
  },

  async list(limit = 60): Promise<EmailOutboxSummary[]> {
    seedOutbox();
    return [...outbox]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, Math.max(1, limit))
      .map(({ html: _html, text: _text, ...summary }) => summary);
  },

  async get(id: string): Promise<EmailMessageRecord | undefined> {
    seedOutbox();
    return outbox.find((item) => item.id === id);
  },

  async count(): Promise<number> {
    seedOutbox();
    return outbox.length;
  },

  async clear(): Promise<void> {
    outbox.length = 0;
  },
};
