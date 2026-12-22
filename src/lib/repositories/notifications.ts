/**
 * Push subscription repository — in-memory today, Prisma-ready tomorrow.
 * TODO [DB CONNECT]: replace with `db.pushSubscription.upsert(...)` / `findMany(...)`.
 */

export interface PushSubscriptionRecord {
  id: string;
  storeId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  mode: "webpush" | "local";
  createdAt: number;
}

const subscriptions: PushSubscriptionRecord[] = [];

export const NotificationsRepository = {
  async subscribe(input: {
    storeId: string;
    endpoint: string;
    p256dh?: string;
    auth?: string;
    mode?: "webpush" | "local";
  }): Promise<PushSubscriptionRecord> {
    const storeId = input.storeId.trim() || "store_main";
    const endpoint = input.endpoint.trim();
    const existing = subscriptions.find((item) => item.endpoint === endpoint);
    if (existing) {
      existing.storeId = storeId;
      existing.p256dh = input.p256dh || existing.p256dh;
      existing.auth = input.auth || existing.auth;
      return existing;
    }
    const record: PushSubscriptionRecord = {
      id: `push_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      storeId,
      endpoint,
      p256dh: input.p256dh || "",
      auth: input.auth || "",
      mode: input.mode === "webpush" ? "webpush" : "local",
      createdAt: Date.now(),
    };
    subscriptions.push(record);
    if (subscriptions.length > 500) subscriptions.shift();
    return record;
  },

  async listByStore(storeId: string): Promise<PushSubscriptionRecord[]> {
    return subscriptions.filter((item) => item.storeId === storeId);
  },

  async count(): Promise<number> {
    return subscriptions.length;
  },
};
