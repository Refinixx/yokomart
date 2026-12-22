import { NextResponse } from "next/server";
import { EmailRepository } from "@/lib/repositories/emails";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = Math.min(120, Math.max(1, Number(searchParams.get("limit")) || 60));
    const [messages, total] = await Promise.all([EmailRepository.list(limit), EmailRepository.count()]);
    return NextResponse.json({ ok: true, total, messages }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ error: "Unable to load email outbox" }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    await EmailRepository.clear();
    return NextResponse.json({ ok: true, total: 0 });
  } catch {
    return NextResponse.json({ error: "Unable to clear outbox" }, { status: 500 });
  }
}
