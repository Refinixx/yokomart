// Nigeria INEC delimitation: 36 states + FCT grouped into the six geopolitical zones.
// Delivery fees are expressed in the store's base currency (USD) and converted for display.

export type NgZoneId = "nc" | "ne" | "nw" | "se" | "ss" | "sw";

export interface NgZone {
  id: NgZoneId;
  name: string;
  short: string;
  /** Standard door-delivery fee, in base currency units. */
  standardFee: number;
  /** Express delivery fee, in base currency units. */
  expressFee: number;
  eta: string;
  expressEta: string;
}

export interface NgState {
  code: string;
  name: string;
  zoneId: NgZoneId;
}

export const NG_ZONES: NgZone[] = [
  { id: "sw", name: "South West", short: "SW", standardFee: 3.5, expressFee: 6.5, eta: "1–2 business days", expressEta: "Next business day" },
  { id: "se", name: "South East", short: "SE", standardFee: 4.5, expressFee: 7.5, eta: "2–3 business days", expressEta: "1–2 business days" },
  { id: "ss", name: "South South", short: "SS", standardFee: 4.5, expressFee: 7.5, eta: "2–3 business days", expressEta: "1–2 business days" },
  { id: "nc", name: "North Central", short: "NC", standardFee: 5.5, expressFee: 8.5, eta: "2–4 business days", expressEta: "1–2 business days" },
  { id: "nw", name: "North West", short: "NW", standardFee: 6.5, expressFee: 9.5, eta: "3–4 business days", expressEta: "2 business days" },
  { id: "ne", name: "North East", short: "NE", standardFee: 8, expressFee: 11, eta: "3–5 business days", expressEta: "2–3 business days" },
];

export const NG_STATES: NgState[] = [
  // North Central
  { code: "BE", name: "Benue", zoneId: "nc" },
  { code: "KO", name: "Kogi", zoneId: "nc" },
  { code: "KW", name: "Kwara", zoneId: "nc" },
  { code: "NA", name: "Nasarawa", zoneId: "nc" },
  { code: "NI", name: "Niger", zoneId: "nc" },
  { code: "PL", name: "Plateau", zoneId: "nc" },
  { code: "FC", name: "FCT — Abuja", zoneId: "nc" },
  // North East
  { code: "AD", name: "Adamawa", zoneId: "ne" },
  { code: "BA", name: "Bauchi", zoneId: "ne" },
  { code: "BO", name: "Borno", zoneId: "ne" },
  { code: "GO", name: "Gombe", zoneId: "ne" },
  { code: "TA", name: "Taraba", zoneId: "ne" },
  { code: "YO", name: "Yobe", zoneId: "ne" },
  // North West
  { code: "JI", name: "Jigawa", zoneId: "nw" },
  { code: "KD", name: "Kaduna", zoneId: "nw" },
  { code: "KN", name: "Kano", zoneId: "nw" },
  { code: "KT", name: "Katsina", zoneId: "nw" },
  { code: "KE", name: "Kebbi", zoneId: "nw" },
  { code: "SO", name: "Sokoto", zoneId: "nw" },
  { code: "ZA", name: "Zamfara", zoneId: "nw" },
  // South East
  { code: "AB", name: "Abia", zoneId: "se" },
  { code: "AN", name: "Anambra", zoneId: "se" },
  { code: "EB", name: "Ebonyi", zoneId: "se" },
  { code: "EN", name: "Enugu", zoneId: "se" },
  { code: "IM", name: "Imo", zoneId: "se" },
  // South South
  { code: "AK", name: "Akwa Ibom", zoneId: "ss" },
  { code: "BY", name: "Bayelsa", zoneId: "ss" },
  { code: "CR", name: "Cross River", zoneId: "ss" },
  { code: "DE", name: "Delta", zoneId: "ss" },
  { code: "ED", name: "Edo", zoneId: "ss" },
  { code: "RI", name: "Rivers", zoneId: "ss" },
  // South West
  { code: "EK", name: "Ekiti", zoneId: "sw" },
  { code: "LA", name: "Lagos", zoneId: "sw" },
  { code: "OG", name: "Ogun", zoneId: "sw" },
  { code: "ON", name: "Ondo", zoneId: "sw" },
  { code: "OS", name: "Osun", zoneId: "sw" },
  { code: "OY", name: "Oyo", zoneId: "sw" },
];

export const DEFAULT_DELIVERY_STATE = "LA";
export const DELIVERY_STATE_STORAGE_KEY = "yokomart.delivery-state.v1";

export function getStateByCode(code: string): NgState {
  return (
    NG_STATES.find((state) => state.code === code) ??
    NG_STATES.find((state) => state.code === DEFAULT_DELIVERY_STATE) ??
    NG_STATES[0]
  );
}

export function getZoneById(id: NgZoneId): NgZone {
  return NG_ZONES.find((zone) => zone.id === id) ?? NG_ZONES[0];
}

export function zoneForState(code: string): NgZone {
  return getZoneById(getStateByCode(code).zoneId);
}

export interface ZoneStateGroup {
  zone: NgZone;
  states: NgState[];
}

/** States grouped by geopolitical zone, in INEC order. */
export function statesByZone(): ZoneStateGroup[] {
  return NG_ZONES.map((zone) => ({
    zone,
    states: NG_STATES.filter((state) => state.zoneId === zone.id),
  }));
}

export function isValidStateCode(code: string): boolean {
  return NG_STATES.some((state) => state.code === code);
}
