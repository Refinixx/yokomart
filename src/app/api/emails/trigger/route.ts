import { NextResponse } from "next/server";
import { EMAIL_TEMPLATE_MAP } from "@/lib/email/templates";
import type { EmailTemplateId, EmailVars } from "@/lib/email/types";
import { sendEmail } from "@/lib/services/email";

export const dynamic = "force-dynamic";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      templateId?: EmailTemplateId;
      to?: string;
      toName?: string;
      storeId?: string;
      vars?: EmailVars;
      source?: string;
    };
    const templateId = body.templateId;
    if (!templateId || !EMAIL_TEMPLATE_MAP[templateId]) {
      return NextResponse.json({ error: "Unknown email template" }, { status: 400 });
    }
    const to = (body.to || "").trim();
    if (!EMAIL_PATTERN.test(to)) {
      return NextResponse.json({ error: "A valid recipient email is required" }, { status: 400 });
    }
    const result = await sendEmail({
      templateId,
      to,
      toName: typeof body.toName === "string" ? body.toName : undefined,
      storeId: typeof body.storeId === "string" ? body.storeId : undefined,
      vars: body.vars && typeof body.vars === "object" ? body.vars : {},
      metadata: { source: body.source || "app-trigger" },
    });
    const record = result.record;
    return NextResponse.json({
      ok: result.ok,
      error: result.error,
      message: record
        ? {
            id: record.id,
            templateId: record.templateId,
            templateName: record.templateName,
            category: record.category,
            subject: record.subject,
            previewText: record.previewText,
            to: record.to,
            toName: record.toName,
            storeId: record.storeId,
            status: record.status,
            provider: record.provider,
            createdAt: record.createdAt,
          }
        : null,
    });
  } catch {
    return NextResponse.json({ error: "Unable to send email" }, { status: 500 });
  }
}
