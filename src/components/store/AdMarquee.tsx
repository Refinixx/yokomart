"use client";

import { DEFAULT_MARQUEE, useSettings, type MarqueeItem, type MarqueeSpeed } from "@/lib/settings";
import { useCurrency } from "@/lib/use-currency";
import MarqueeIcon from "@/components/store/MarqueeIcon";

const SPEED_DURATION: Record<MarqueeSpeed, string> = {
  slow: "44s",
  normal: "32s",
  fast: "22s",
};

/** Custom four-point star or chosen icon used between marquee items. */
function MarqueeSeparator({ index, name }: { index: number; name: string }) {
  return (
    <span className="relative mx-6 flex h-6 w-6 shrink-0 items-center justify-center md:mx-10 md:h-7 md:w-7" aria-hidden="true">
      <span className="marquee-star-ring absolute inset-0 rounded-full border" />
      {name === "star" || !name ? (
        <svg
          viewBox="0 0 24 24"
          className="marquee-star-svg animate-orbit h-3.5 w-3.5 md:h-4 md:w-4"
          style={{ animationDelay: `${(index % 4) * -2.2}s` }}
          fill="currentColor"
        >
          <path d="M12 1.8c.72 5.86 4.34 9.48 10.2 10.2-5.86.72-9.48 4.34-10.2 10.2C11.28 16.34 7.66 12.72 1.8 12 7.66 11.28 11.28 7.66 12 1.8Z" />
        </svg>
      ) : (
        <MarqueeIcon name={name} className="marquee-star-svg animate-orbit h-3.5 w-3.5 md:h-4 md:w-4" />
      )}
    </span>
  );
}

function MarqueeGroup({
  items,
  separator,
  ariaHidden = false,
}: {
  items: MarqueeItem[];
  separator: string;
  ariaHidden?: boolean;
}) {
  return (
    <div className="flex shrink-0 items-center" aria-hidden={ariaHidden || undefined}>
      {items.map((item, index) => (
        <div key={`${item.id}-${index}`} className="flex shrink-0 items-center">
          {item.style === "accent" ? (
            <span className="marquee-accent-text inline-flex items-center gap-2.5 px-1.5 font-serif text-[23px] leading-none font-normal tracking-[-0.01em] italic md:text-[31px]">
              {item.icon ? <MarqueeIcon name={item.icon} className="h-5 w-5 md:h-6 md:w-6" /> : null}
              {item.text}
            </span>
          ) : item.style === "code" ? (
            <span className="marquee-pill inline-flex items-center gap-2.5 rounded-full border px-5 py-2.5 text-[11.5px] font-extrabold tracking-[0.14em] uppercase md:text-[12.5px]">
              {item.icon ? <MarqueeIcon name={item.icon} className="h-3.5 w-3.5 md:h-4 md:w-4" /> : null}
              {item.text}
              <span className="marquee-pill-dot h-1 w-1 rounded-full" />
            </span>
          ) : (
            <span className="inline-flex items-center gap-2.5 text-[11.5px] font-extrabold tracking-[0.18em] text-white/80 uppercase md:text-[13px]">
              {item.icon ? <MarqueeIcon name={item.icon} className="h-4 w-4 md:h-[18px] md:w-[18px]" /> : null}
              {item.text}
            </span>
          )}
          <MarqueeSeparator index={index} name={separator} />
        </div>
      ))}
    </div>
  );
}

export default function AdMarquee() {
  useCurrency();
  const settings = useSettings();
  const marquee = settings.marquee && settings.marquee.items?.length > 0 ? settings.marquee : DEFAULT_MARQUEE;
  if (!marquee.enabled) return null;
  const duration = SPEED_DURATION[marquee.speed] ?? SPEED_DURATION.normal;

  return (
    <section
      className="ad-marquee marquee-bleed relative mt-5 overflow-hidden border-y border-white/10 py-5 text-white md:mt-7 md:py-7"
      aria-label="YokaMart announcements"
      data-marquee-tone="custom"
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-[var(--ui-night)] to-transparent md:w-44" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-[var(--ui-night)] to-transparent md:w-44" />
      <div
        className="flex w-max animate-marquee select-none will-change-transform"
        style={{ animationDuration: duration }}
      >
        <MarqueeGroup items={marquee.items} separator={marquee.separator} />
        <MarqueeGroup items={marquee.items} separator={marquee.separator} ariaHidden />
      </div>
    </section>
  );
}
