import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/format";

interface LogoProps {
  variant?: "dark" | "light" | "black";
  className?: string;
  href?: string | null;
  compact?: boolean;
  priority?: boolean;
  /** Override the theme accent for previews (defaults to the live site accent). */
  color?: string;
}

const SOURCES: Record<NonNullable<LogoProps["variant"]>, string> = {
  dark: "/logo/yokomart-wordmark.svg",
  light: "/logo/yokomart-wordmark-white.svg",
  black: "/logo/yokomart-wordmark-black.svg",
};

const WORDMARK_MASK = "url(/logo/yokomart-wordmark.svg)";
const BUILT_IN_WORDMARKS = [SOURCES.dark, SOURCES.light, SOURCES.black];

/** True when a logo URL points at an official YokaMart wordmark (or is empty), so it should be theme-coloured. */
export function isThemeWordmark(url?: string | null): boolean {
  const value = (url ?? "").trim();
  return !value || BUILT_IN_WORDMARKS.includes(value);
}

/**
 * Official YokaMart wordmark. The vector files live in /public/logo and are
 * traced from the supplied brand artwork (Yokamart.ai / .pdf).
 *
 * The default ("dark") variant is painted with the storefront accent colour via
 * a CSS mask so the header logo follows the colour chosen in Settings → Appearance.
 */
export default function Logo({
  variant = "dark",
  className,
  href = "/",
  compact = false,
  priority = true,
  color,
}: LogoProps) {
  const image =
    variant === "dark" ? (
      <span
        role="img"
        aria-label="YokaMart"
        className={cn(
          "inline-block w-auto shrink-0 select-none bg-brand transition-colors duration-300",
          compact ? "h-7" : "h-8 xl:h-[34px]",
          className,
        )}
        style={{
          aspectRatio: "934 / 206",
          ...(color ? { backgroundColor: color } : {}),
          WebkitMaskImage: WORDMARK_MASK,
          maskImage: WORDMARK_MASK,
          WebkitMaskRepeat: "no-repeat",
          maskRepeat: "no-repeat",
          WebkitMaskSize: "contain",
          maskSize: "contain",
          WebkitMaskPosition: "left center",
          maskPosition: "left center",
        }}
      />
    ) : (
      <Image
        src={SOURCES[variant]}
        alt="YokaMart"
        width={934}
        height={206}
        priority={priority}
        className={cn("w-auto select-none", compact ? "h-7" : "h-8 xl:h-[34px]", className)}
      />
    );

  if (!href) return image;

  return (
    <Link href={href} aria-label="YokaMart home" className="inline-flex shrink-0 items-center">
      {image}
    </Link>
  );
}
