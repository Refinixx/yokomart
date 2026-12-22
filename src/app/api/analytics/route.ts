import { NextResponse } from "next/server";
import { AnalyticsRepository, normalizeStoreId } from "@/lib/repositories/analytics";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const storeId = normalizeStoreId(searchParams.get("storeId") || "store_main");
    // Demo role handoff. TODO [DB CONNECT]: replace with server-side auth() + Role enum check.
    const role = searchParams.get("role");
    const storeName = searchParams.get("storeName")?.trim() || undefined;
    const ownerEmail = searchParams.get("ownerEmail")?.trim() || undefined;
    const ownerName = searchParams.get("ownerName")?.trim() || undefined;
    if (storeName || ownerEmail || ownerName) {
      await AnalyticsRepository.ensureStore(storeId, { name: storeName, ownerEmail, ownerName });
    }

    const storeData = await AnalyticsRepository.getStoreAnalytics(storeId);
    const platformData =
      role === "SUPER_ADMIN"
        ? await AnalyticsRepository.getPlatformOwnerAnalytics(storeId)
        : null;

    return NextResponse.json(
      { storeData, platformData },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch {
    return NextResponse.json({ error: "Unable to load analytics" }, { status: 500 });
  }
}
