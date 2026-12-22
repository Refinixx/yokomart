import { NG_STATES, NG_ZONES } from "@/lib/nigeria";
import { SETTINGS_SAVED_EVENT } from "@/lib/theme";

export type DeliveryRateType = "free" | "flat" | "express" | "pickup";

export interface DeliveryRate {
  id: string;
  name: string;
  type: DeliveryRateType;
  price: number;
  minOrder: number;
  eta: string;
  enabled: boolean;
}

export interface DeliveryZone {
  id: string;
  name: string;
  regions: string;
  rates: DeliveryRate[];
}

export interface DeliverySettings {
  handlingTime: string;
  trackingEmails: boolean;
  dutiesPrepaid: boolean;
  pickupEnabled: boolean;
  pickupAddress: string;
  pickupReady: string;
  freeEnabled: boolean;
  freeThreshold: number;
  flatEnabled: boolean;
  flatRate: number;
  flatEta: string;
  expressEnabled: boolean;
  expressRate: number;
  expressEta: string;
  zones: DeliveryZone[];
}

export const DELIVERY_STORAGE_KEY = "yokomart.delivery.v1";

const NIGERIA_DELIVERY_ZONES: DeliveryZone[] = NG_ZONES.map((zone) => {
  const rates: DeliveryRate[] = [
    { id: `${zone.id}-flat`, name: `Standard delivery (${zone.name})`, type: "flat", price: zone.standardFee, minOrder: 0, eta: zone.eta, enabled: true },
    { id: `${zone.id}-express`, name: `Express delivery (${zone.name})`, type: "express", price: zone.expressFee, minOrder: 0, eta: zone.expressEta, enabled: true },
  ];
  if (zone.id === "sw") {
    rates.push({ id: "sw-pickup", name: "Lagos pickup hub", type: "pickup", price: 0, minOrder: 0, eta: "Ready in about 2 hours", enabled: true });
  }
  return {
    id: `zone-${zone.id}`,
    name: `${zone.name} (${zone.short})`,
    regions: NG_STATES.filter((state) => state.zoneId === zone.id).map((state) => state.name).join(", "),
    rates,
  };
});

export const DEFAULT_DELIVERY: DeliverySettings = {
  handlingTime: "Same day — order before 2pm WAT",
  trackingEmails: true,
  dutiesPrepaid: false,
  pickupEnabled: true,
  pickupAddress: "YokaMart Pickup Hub, 14 Adeola Odeku Street, Victoria Island, Lagos",
  pickupReady: "Ready in about 2 hours",
  freeEnabled: true,
  freeThreshold: 150,
  flatEnabled: true,
  flatRate: NG_ZONES[0].standardFee,
  flatEta: NG_ZONES[0].eta,
  expressEnabled: true,
  expressRate: NG_ZONES[0].expressFee,
  expressEta: NG_ZONES[0].expressEta,
  zones: NIGERIA_DELIVERY_ZONES,
};

export function parseDelivery(parsed: Partial<DeliverySettings> | null | undefined): DeliverySettings {
  return {
    ...DEFAULT_DELIVERY,
    ...(parsed ?? {}),
    zones: Array.isArray(parsed?.zones) && parsed.zones.length > 0 ? parsed.zones : DEFAULT_DELIVERY.zones,
  };
}

export function loadDelivery(): DeliverySettings {
  if (typeof window === "undefined") return DEFAULT_DELIVERY;
  try {
    const raw = window.localStorage.getItem(DELIVERY_STORAGE_KEY);
    if (!raw) return DEFAULT_DELIVERY;
    return parseDelivery(JSON.parse(raw) as Partial<DeliverySettings>);
  } catch {
    return DEFAULT_DELIVERY;
  }
}

export function saveDelivery(value: DeliverySettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DELIVERY_STORAGE_KEY, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(SETTINGS_SAVED_EVENT));
  } catch {
    // Storage can be unavailable in private browsing; settings remain in memory.
  }
}

export interface ZonePricing {
  standardFee: number;
  expressFee: number;
  standardEta: string;
  expressEta: string;
}

/** Resolves a zone's storefront fees and ETAs from the saved admin delivery settings. */
export function getZonePricing(settings: DeliverySettings, zoneId: string): ZonePricing {
  const base = NG_ZONES.find((zone) => zone.id === zoneId) ?? NG_ZONES[0];
  const zone =
    settings.zones.find((item) => item.id === `zone-${zoneId}`) ??
    settings.zones.find((item) => item.id === zoneId);
  const rates = zone?.rates ?? [];
  const standard = rates.find((rate) => rate.id === `${zoneId}-flat`) ?? rates.find((rate) => rate.type === "flat");
  const express = rates.find((rate) => rate.id === `${zoneId}-express`) ?? rates.find((rate) => rate.type === "express");
  const standardFee = Number(standard?.price);
  const expressFee = Number(express?.price);
  return {
    standardFee: Number.isFinite(standardFee) && standardFee >= 0 ? standardFee : base.standardFee,
    expressFee: Number.isFinite(expressFee) && expressFee >= 0 ? expressFee : base.expressFee,
    standardEta: standard?.eta?.trim() || base.eta,
    expressEta: express?.eta?.trim() || base.expressEta,
  };
}
