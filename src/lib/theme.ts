export const SETTINGS_STORAGE_KEY = "yokomart.settings.v2";
export const SETTINGS_SAVED_EVENT = "yokomart:settings-saved";

export type UiDensity = "comfortable" | "compact";
export type UiRadius = "soft" | "rounded" | "sharp";
export type UiTheme = "light" | "warm" | "system";

export interface UiSettings {
  accent: string;
  density: UiDensity;
  radius: UiRadius;
  theme: UiTheme;
  sidebar: "expanded" | "compact";
  showAnnouncement: boolean;
  reduceMotion: boolean;
}

export const DEFAULT_UI: UiSettings = {
  accent: "emerald",
  density: "comfortable",
  radius: "rounded",
  theme: "warm",
  sidebar: "expanded",
  showAnnouncement: true,
  reduceMotion: false,
};

interface AccentTheme {
  label: string;
  brand: string;
  deep: string;
  soft: string;
  grad1: string;
  grad2: string;
  grad3: string;
  promo1: string;
  promo2: string;
  promo3: string;
  tint: string;
}

export const ACCENT_THEMES: Record<string, AccentTheme> = {
  purple: {
    label: "Yoka Purple",
    brand: "#522E91",
    deep: "#3B1F70",
    soft: "#9B80D9",
    grad1: "#522E91",
    grad2: "#5B42D6",
    grad3: "#3F79F2",
    promo1: "#4A31C6",
    promo2: "#5C3FE0",
    promo3: "#7346E8",
    tint: "#EFE8FB",
  },
  blue: {
    label: "Royal Blue",
    brand: "#2F55D4",
    deep: "#1F3EA8",
    soft: "#8FB0F5",
    grad1: "#2F55D4",
    grad2: "#3768E6",
    grad3: "#3F8DF2",
    promo1: "#2A48C8",
    promo2: "#355FE0",
    promo3: "#3E7CE8",
    tint: "#E8EEFF",
  },
  emerald: {
    label: "Emerald",
    brand: "#0E7A5F",
    deep: "#0A5845",
    soft: "#86CDB8",
    grad1: "#0E7A5F",
    grad2: "#119373",
    grad3: "#1CA58E",
    promo1: "#0B6650",
    promo2: "#0F8068",
    promo3: "#16967E",
    tint: "#E3F5EF",
  },
  amber: {
    label: "Amber",
    brand: "#B45309",
    deep: "#8A3F06",
    soft: "#F1B56B",
    grad1: "#B45309",
    grad2: "#C96A1B",
    grad3: "#E08A2B",
    promo1: "#9A4708",
    promo2: "#B65A10",
    promo3: "#D07A1E",
    tint: "#FFF0DA",
  },
  rose: {
    label: "Rose",
    brand: "#BE185D",
    deep: "#8F1146",
    soft: "#EC94B8",
    grad1: "#BE185D",
    grad2: "#D33373",
    grad3: "#E1528E",
    promo1: "#A3144F",
    promo2: "#BD2265",
    promo3: "#D0427C",
    tint: "#FFE8F1",
  },
  teal: {
    label: "Ocean Teal",
    brand: "#0F766E",
    deep: "#115E59",
    soft: "#5EEAD4",
    grad1: "#0F766E",
    grad2: "#118A82",
    grad3: "#19A99F",
    promo1: "#0C655E",
    promo2: "#0F7C74",
    promo3: "#16968C",
    tint: "#E6FFFA",
  },
  sky: {
    label: "Sky Blue",
    brand: "#0369A1",
    deep: "#075985",
    soft: "#7DD3FC",
    grad1: "#0369A1",
    grad2: "#0582C4",
    grad3: "#1DA0E0",
    promo1: "#025A8A",
    promo2: "#0473AE",
    promo3: "#0F91CE",
    tint: "#E0F2FE",
  },
  orchid: {
    label: "Orchid",
    brand: "#A21CAF",
    deep: "#86198F",
    soft: "#F0ABFC",
    grad1: "#A21CAF",
    grad2: "#BC2BC9",
    grad3: "#D147DD",
    promo1: "#8C1798",
    promo2: "#A622B4",
    promo3: "#BC3AC8",
    tint: "#FAE8FF",
  },
  crimson: {
    label: "Crimson",
    brand: "#BE123C",
    deep: "#8F0F2E",
    soft: "#F8A3B5",
    grad1: "#BE123C",
    grad2: "#D42B52",
    grad3: "#E54870",
    promo1: "#A60F34",
    promo2: "#C51D45",
    promo3: "#D9365C",
    tint: "#FFE8EE",
  },
  orange: {
    label: "Sunset Orange",
    brand: "#C2410C",
    deep: "#9A3412",
    soft: "#FDBA74",
    grad1: "#C2410C",
    grad2: "#DB5518",
    grad3: "#EA6E2A",
    promo1: "#AA3709",
    promo2: "#C44A13",
    promo3: "#D9621F",
    tint: "#FFEDD5",
  },
  olive: {
    label: "Olive Grove",
    brand: "#4D7C0F",
    deep: "#3F6212",
    soft: "#BEF264",
    grad1: "#4D7C0F",
    grad2: "#5F9416",
    grad3: "#76AB1F",
    promo1: "#426C0B",
    promo2: "#557F10",
    promo3: "#6C9A19",
    tint: "#F3FDE0",
  },
  graphite: {
    label: "Graphite",
    brand: "#334155",
    deep: "#1E293B",
    soft: "#94A3B8",
    grad1: "#334155",
    grad2: "#42566E",
    grad3: "#566E88",
    promo1: "#2B3748",
    promo2: "#3B4C61",
    promo3: "#4D627A",
    tint: "#EEF2F7",
  },
};

/** Display order for colour pickers; Emerald is the default site theme. */
export const ACCENT_IDS = [
  "emerald",
  "teal",
  "sky",
  "blue",
  "purple",
  "orchid",
  "rose",
  "crimson",
  "orange",
  "amber",
  "olive",
  "graphite",
] as const;

export const DEFAULT_ACCENT_ID = "emerald";

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const value = Number.parseInt(full, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mixHex(colorA: string, colorB: string, weightA: number): string {
  const [r1, g1, b1] = parseHex(colorA);
  const [r2, g2, b2] = parseHex(colorB);
  const mix = (x: number, y: number) => Math.round(x * weightA + y * (1 - weightA));
  return `#${[mix(r1, r2), mix(g1, g2), mix(b1, b2)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function hexRgb(hex: string): string {
  return parseHex(hex).join(", ");
}

export function applyTheme(ui: Partial<UiSettings>): void {
  if (typeof document === "undefined") return;
  const settings = { ...DEFAULT_UI, ...ui };
  const accent = ACCENT_THEMES[settings.accent] ?? ACCENT_THEMES.emerald;
  const root = document.documentElement;

  root.style.setProperty("--ui-brand", accent.brand);
  root.style.setProperty("--ui-brand-deep", accent.deep);
  root.style.setProperty("--ui-brand-soft", accent.soft);
  root.style.setProperty("--ui-lilac", accent.tint);
  root.style.setProperty("--brand-grad-1", accent.grad1);
  root.style.setProperty("--brand-grad-2", accent.grad2);
  root.style.setProperty("--brand-grad-3", accent.grad3);
  root.style.setProperty("--promo-1", accent.promo1);
  root.style.setProperty("--promo-2", accent.promo2);
  root.style.setProperty("--promo-3", accent.promo3);

  // Accent-derived dark surfaces and highlight tones for the marquee, footer and chips.
  const night = mixHex(accent.deep, "#07050e", 0.62);
  const nightSoft = mixHex(accent.brand, "#0d0918", 0.55);
  const nightBright = mixHex(accent.brand, "#0d0918", 0.72);
  const nightDeep = mixHex(accent.deep, "#05040a", 0.42);
  const accentLight = mixHex(accent.soft, "#ffffff", 0.62);
  const accentGlow = mixHex(accent.soft, accent.brand, 0.5);
  root.style.setProperty("--ui-night", night);
  root.style.setProperty("--ui-night-soft", nightSoft);
  root.style.setProperty("--ui-night-bright", nightBright);
  root.style.setProperty("--ui-night-deep", nightDeep);
  root.style.setProperty("--ui-accent-light", accentLight);
  root.style.setProperty("--ui-accent-glow", accentGlow);
  root.style.setProperty("--ui-brand-rgb", hexRgb(accent.brand));
  root.style.setProperty("--ui-brand-deep-rgb", hexRgb(accent.deep));
  root.style.setProperty("--ui-night-rgb", hexRgb(night));
  root.style.setProperty("--ui-night-deep-rgb", hexRgb(nightDeep));
  root.style.setProperty("--ui-accent-light-rgb", hexRgb(accentLight));
  root.style.setProperty("--ui-accent-glow-rgb", hexRgb(accentGlow));

  const prefersDark = typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const basePaper =
    settings.theme === "light" ? "#ffffff" : settings.theme === "system" ? (prefersDark ? "#f5f5fa" : "#ffffff") : "#fbfaf8";
  // Non-default accents tint the page canvas so the whole surface matches the chosen colour.
  const paper = settings.accent === "emerald" ? basePaper : mixHex(basePaper, accent.tint, 0.52);
  root.style.setProperty("--ui-paper", paper);

  root.dataset.uiDensity = settings.density;
  root.dataset.uiRadius = settings.radius;
  root.dataset.uiTheme = settings.theme;
  root.dataset.uiAccent = settings.accent;
  root.classList.toggle("reduce-motion", settings.reduceMotion);
  root.classList.toggle("announcement-off", !settings.showAnnouncement);
}

const ACCENT_BOOTSTRAP = JSON.stringify(
  Object.fromEntries(
    Object.entries(ACCENT_THEMES).map(([key, value]) => [
      key,
      {
        brand: value.brand,
        deep: value.deep,
        soft: value.soft,
        grad1: value.grad1,
        grad2: value.grad2,
        grad3: value.grad3,
        promo1: value.promo1,
        promo2: value.promo2,
        promo3: value.promo3,
        tint: value.tint,
      },
    ]),
  ),
);

// Runs in <head> before first paint so the saved accent and surface apply without any flash.
export const THEME_BOOTSTRAP_SCRIPT = `(function(){try{var d=document.documentElement;var p=JSON.parse(localStorage.getItem("${SETTINGS_STORAGE_KEY}")||"{}");var ui=p.ui||{};var A=${ACCENT_BOOTSTRAP};var a=A[ui.accent]||A.emerald;var h=function(x){x=String(x).replace("#","");if(x.length===3)x=x.split("").map(function(c){return c+c;}).join("");return [parseInt(x.slice(0,2),16),parseInt(x.slice(2,4),16),parseInt(x.slice(4,6),16)];};var m=function(x,y,w){var X=h(x),Y=h(y);var f=function(i){return Math.round(X[i]*w+Y[i]*(1-w));};return "#"+[0,1,2].map(function(i){return f(i).toString(16).padStart(2,"0");}).join("");};var rgb=function(x){return h(x).join(", ");};var s=d.style;var set=function(k,v){s.setProperty(k,v);};set("--ui-brand",a.brand);set("--ui-brand-deep",a.deep);set("--ui-brand-soft",a.soft);set("--ui-lilac",a.tint);set("--brand-grad-1",a.grad1);set("--brand-grad-2",a.grad2);set("--brand-grad-3",a.grad3);set("--promo-1",a.promo1);set("--promo-2",a.promo2);set("--promo-3",a.promo3);var night=m(a.deep,"#07050e",0.62);var nightSoft=m(a.brand,"#0d0918",0.55);var nightBright=m(a.brand,"#0d0918",0.72);var nightDeep=m(a.deep,"#05040a",0.42);var light=m(a.soft,"#ffffff",0.62);var glow=m(a.soft,a.brand,0.5);set("--ui-night",night);set("--ui-night-soft",nightSoft);set("--ui-night-bright",nightBright);set("--ui-night-deep",nightDeep);set("--ui-accent-light",light);set("--ui-accent-glow",glow);set("--ui-brand-rgb",rgb(a.brand));set("--ui-brand-deep-rgb",rgb(a.deep));set("--ui-night-rgb",rgb(night));set("--ui-night-deep-rgb",rgb(nightDeep));set("--ui-accent-light-rgb",rgb(light));set("--ui-accent-glow-rgb",rgb(glow));var theme=ui.theme||"warm";var dark=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;var base=theme==="light"?"#ffffff":theme==="system"?(dark?"#f5f5fa":"#ffffff"):"#fbfaf8";set("--ui-paper",(ui.accent&&ui.accent!=="emerald")?m(base,a.tint,0.52):base);d.dataset.uiDensity=ui.density||"comfortable";d.dataset.uiRadius=ui.radius||"rounded";d.dataset.uiTheme=theme;d.dataset.uiAccent=(ui.accent&&A[ui.accent])?ui.accent:"emerald";if(ui.reduceMotion)d.classList.add("reduce-motion");if(ui.showAnnouncement===false)d.classList.add("announcement-off");}catch(e){}})();`;

export function readSavedUi(): UiSettings {
  if (typeof window === "undefined") return DEFAULT_UI;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_UI;
    const parsed = JSON.parse(raw) as { ui?: Partial<UiSettings> };
    return { ...DEFAULT_UI, ...(parsed.ui ?? {}) };
  } catch {
    return DEFAULT_UI;
  }
}
