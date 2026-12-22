import { cn } from "@/lib/format";

interface BrandStyle {
  bg: string;
  color: string;
  mark: React.ReactNode;
}

/** Hand-drawn mini brand marks used in the storefront brand filter. */
const BRAND_LOGOS: Record<string, BrandStyle> = {
  "Yoka Audio": {
    bg: "#EFE8FB",
    color: "#522E91",
    mark: (
      <g fill="currentColor">
        <rect x="3" y="8" width="2.2" height="8" rx="1.1" />
        <rect x="6.6" y="5" width="2.2" height="14" rx="1.1" />
        <rect x="10.2" y="2.5" width="2.2" height="19" rx="1.1" />
        <rect x="13.8" y="6" width="2.2" height="12" rx="1.1" />
      </g>
    ),
  },
  "Lumen Labs": {
    bg: "#FFF3D6",
    color: "#B7791F",
    mark: (
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
        <path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4" />
      </g>
    ),
  },
  Kanso: {
    bg: "#E4F3EA",
    color: "#1F7A5A",
    mark: (
      <g fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6.5 4v16M17.5 4 8.5 12l9 8" />
      </g>
    ),
  },
  "Noma Studio": {
    bg: "#F3ECE3",
    color: "#7A5C43",
    mark: (
      <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 19V11a7 7 0 0 1 14 0v8" />
        <path d="M9 19v-7a3 3 0 0 1 6 0v7" />
      </g>
    ),
  },
  Fieldwork: {
    bg: "#E6EEF9",
    color: "#2B5C9E",
    mark: (
      <g fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="m2.8 18.5 6-10 3.4 5.2 2.5-3.8 6.5 8.6Z" fill="currentColor" fillOpacity=".16" />
      </g>
    ),
  },
  Onda: {
    bg: "#E3F3F6",
    color: "#1C7C93",
    mark: (
      <g fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
        <path d="M3 8.5c2.2-2 4.4-2 6.6 0s4.4 2 6.6 0 3.4-1.8 4.8-1" />
        <path d="M3 12.5c2.2-2 4.4-2 6.6 0s4.4 2 6.6 0 3.4-1.8 4.8-1" />
        <path d="M3 16.5c2.2-2 4.4-2 6.6 0s4.4 2 6.6 0 3.4-1.8 4.8-1" />
      </g>
    ),
  },
  Morrow: {
    bg: "#FDECE1",
    color: "#C05621",
    mark: (
      <g fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
        <path d="M4 16.5a8 8 0 0 1 16 0" fill="currentColor" fillOpacity=".16" />
        <path d="M2.8 16.5h18.4M7.5 20h9M12 4.5v1.8M5.4 7.2l1.3 1.3M18.6 7.2l-1.3 1.3" />
      </g>
    ),
  },
};

const BRAND_IMAGES: Record<string, { bg: string; src: string; className?: string; tileClassName?: string; fit?: "cover" | "contain" }> = {
  Nike: { bg: "#F4F4F5", src: "/brands/nike.svg", className: "h-[19px] w-[19px]" },
  Canon: { bg: "#FFFFFF", src: "/brands/canon.svg", className: "h-auto w-[36px]", tileClassName: "w-11 border-line", fit: "contain" },
  Toyota: { bg: "#FDECEC", src: "/brands/toyota.svg", className: "h-[20px] w-[20px]" },
  "Yoka Custom Merchandise": { bg: "transparent", src: "/logo/favicon.svg", className: "h-8 w-8", tileClassName: "w-8 !border-transparent", fit: "cover" },
};

const FALLBACK_TONES = [
  { bg: "#EFE8FB", color: "#522E91" },
  { bg: "#FDECE1", color: "#C05621" },
  { bg: "#E6EEF9", color: "#2B5C9E" },
  { bg: "#E3F3F6", color: "#1C7C93" },
  { bg: "#F3ECE3", color: "#7A5C43" },
];

export default function BrandMark({ brand, className }: { brand: string; className?: string }) {
  const imageLogo = BRAND_IMAGES[brand];
  if (imageLogo) {
    return (
      <span
        aria-hidden="true"
        className={cn("flex h-8 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-black/[0.04]", imageLogo.tileClassName ?? "w-8", className)}
        style={imageLogo.bg === "transparent" ? undefined : { backgroundColor: imageLogo.bg }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageLogo.src} alt="" className={cn(imageLogo.fit === "cover" ? "object-cover" : "object-contain", imageLogo.className)} />
      </span>
    );
  }
  const logo = BRAND_LOGOS[brand];
  if (logo) {
    return (
      <span
        aria-hidden="true"
        className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-black/[0.04]", className)}
        style={{ backgroundColor: logo.bg, color: logo.color }}
      >
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]">{logo.mark}</svg>
      </span>
    );
  }
  const tone = FALLBACK_TONES[brand.length % FALLBACK_TONES.length];
  return (
    <span
      aria-hidden="true"
      className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-[11px] font-extrabold", className)}
      style={{ backgroundColor: tone.bg, color: tone.color }}
    >
      {brand.trim().charAt(0).toUpperCase()}
    </span>
  );
}
