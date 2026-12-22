import { NextResponse } from "next/server";
import { getEmailPreviews } from "@/lib/email/templates";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const previews = getEmailPreviews();
    return NextResponse.json({ ok: true, count: previews.length, templates: previews });
  } catch {
    return NextResponse.json({ error: "Unable to load email templates" }, { status: 500 });
  }
}
