"use client";

/* eslint-disable react-hooks/set-state-in-effect -- saved storefront config hydrates after mount */

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Eye,
  Home,
  LayoutGrid,
  Monitor,
  Palette,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { Toggle } from "@/components/admin/ui";
import Logo, { isThemeWordmark } from "@/components/brand/Logo";
import { useStore } from "@/components/providers/StoreProvider";
import {
  DEFAULT_STOREFRONT_CONFIG,
  saveStorefrontConfig,
  useStorefrontConfig,
  type StorefrontConfig,
} from "@/lib/storefront";
import { cn } from "@/lib/format";

function cloneConfig(config: StorefrontConfig): StorefrontConfig {
  return {
    brand: { ...config.brand },
    header: { ...config.header },
    footer: { ...config.footer },
    sections: { ...config.sections },
  };
}

function SwitchTile({
  label,
  copy,
  checked,
  onChange,
}: {
  label: string;
  copy?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white px-3.5 py-3">
      <div className="min-w-0">
        <p className="text-[12px] font-extrabold text-ink">{label}</p>
        {copy ? <p className="mt-0.5 text-[10.5px] leading-snug font-medium text-muted">{copy}</p> : null}
      </div>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

function CustomizerSection({
  icon: Icon,
  title,
  subtitle,
  children,
  action,
}: {
  icon: typeof Palette;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="rounded-[26px] border border-line bg-white p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-lilac text-brand-deep">
            <Icon className="h-[18px] w-[18px]" />
          </span>
          <div>
            <h3 className="text-[15px] font-extrabold tracking-[-0.01em] text-ink">{title}</h3>
            <p className="mt-0.5 text-[11px] leading-relaxed font-medium text-muted">{subtitle}</p>
          </div>
        </div>
        {action}
      </div>
      <div className="pt-5">{children}</div>
    </section>
  );
}

interface StorefrontCustomizerProps {
  /** Compact layout when embedded inside the Store builder wizard. */
  embedded?: boolean;
  /** Save each change immediately (used by the builder wizard). */
  autoSave?: boolean;
}

export default function StorefrontCustomizer({ embedded = false, autoSave = false }: StorefrontCustomizerProps) {
  const { pushToast } = useStore();
  const saved = useStorefrontConfig();
  const [draft, setDraft] = useState<StorefrontConfig>(() => cloneConfig(saved));
  const [dirty, setDirty] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!dirty) setDraft(cloneConfig(saved));
  }, [saved, dirty]);

  const patch = <K extends keyof StorefrontConfig>(section: K, value: Partial<StorefrontConfig[K]>) => {
    setDraft((current) => {
      const next = { ...current, [section]: { ...current[section], ...value } } as StorefrontConfig;
      if (autoSave) saveStorefrontConfig(next);
      return next;
    });
    setDirty(true);
  };

  const apply = () => {
    saveStorefrontConfig(draft);
    setDirty(false);
    pushToast("Storefront updated", "Header, footer, logo and home sections now match your changes.", "success");
  };

  const reset = () => {
    const next = cloneConfig(DEFAULT_STOREFRONT_CONFIG);
    setDraft(next);
    if (autoSave) {
      saveStorefrontConfig(next);
      setDirty(false);
      pushToast("Storefront defaults restored", "Every header, footer and home section is back on.", "info");
    } else {
      setDirty(true);
    }
  };

  const onLogoFile = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      pushToast("Unsupported file", "Upload a PNG, JPG, WEBP or SVG logo.", "error");
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      pushToast("Logo is too large", "Use an image under 1.5 MB so the storefront stays fast.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => patch("brand", { logoUrl: String(reader.result || "") });
    reader.onerror = () => pushToast("Upload failed", "Please try a different logo file.", "error");
    reader.readAsDataURL(file);
  };

  const header = draft.header;
  const footer = draft.footer;
  const sections = draft.sections;
  const brand = draft.brand;

  return (
    <div className="space-y-5">
      {!embedded ? (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow-pill">Storefront customizer</span>
            <h2 className="mt-2 text-[26px] leading-[1.05] font-extrabold tracking-[-0.04em] text-ink md:text-[32px]">
              Your header, footer, logo —{" "}
              <span className="font-serif font-normal text-brand italic">exactly how you want it.</span>
            </h2>
            <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed font-medium text-muted">
              Switch elements on or off, upload your own logo and trim home sections. Saved changes apply instantly on
              desktop and mobile.
            </p>
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10.5px] font-extrabold",
              dirty && !autoSave ? "bg-peach text-orange-700" : "bg-mint text-emerald-700",
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", dirty && !autoSave ? "bg-orange-500" : "bg-emerald-500")} />
            {dirty && !autoSave ? "Unsaved changes" : "Live on storefront"}
          </span>
        </div>
      ) : null}

      <div className={cn("grid gap-5", !embedded && "xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start")}>
        <div className="min-w-0 space-y-5">
          {/* Logo */}
          <CustomizerSection
            icon={Upload}
            title="Brand logo"
            subtitle="Upload your own logo or clear it to use the official YokaMart wordmark."
            action={
              brand.logoUrl ? (
                <button
                  type="button"
                  onClick={() => {
                    patch("brand", { logoUrl: "" });
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[10.5px] font-extrabold text-ink-soft transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Use default logo
                </button>
              ) : (
                <span className="rounded-full bg-paper px-3 py-1.5 text-[10px] font-extrabold tracking-[0.08em] text-muted uppercase">
                  Default wordmark
                </span>
              )
            }
          >
            <div className="grid gap-4 sm:grid-cols-[1.05fr_0.95fr]">
              <div>
                <div className="flex items-center gap-3 rounded-[22px] border border-dashed border-brand/25 bg-paper/60 p-3.5">
                  <span className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-line bg-white p-2">
                    {brand.logoUrl && !isThemeWordmark(brand.logoUrl) ? (
                      <img src={brand.logoUrl} alt="Custom logo preview" className="max-h-full max-w-full object-contain" />
                    ) : (
                      <Logo href={null} className="h-5 max-w-full" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-extrabold text-ink">Your logo on every header</p>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed font-medium text-muted">
                      PNG, JPG, WEBP or SVG · transparent PNG recommended · up to 1.5 MB.
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[10.5px] font-extrabold text-white transition hover:bg-brand"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Upload logo
                      </button>
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="hidden"
                        onChange={(event) => onLogoFile(event.target.files?.[0] ?? null)}
                      />
                    </div>
                  </div>
                </div>
                <label className="mt-3 block">
                  <span className="field-label">Or paste a logo URL</span>
                  <input
                    value={brand.logoUrl.startsWith("data:") ? "" : brand.logoUrl}
                    onChange={(event) => patch("brand", { logoUrl: event.target.value.trim() })}
                    placeholder={brand.logoUrl.startsWith("data:") ? "Uploaded image is active" : "https://your-store.com/logo.png"}
                    className="field !h-10 !rounded-xl !py-2 text-[11.5px]"
                  />
                </label>
              </div>
              <div>
                <p className="field-label">Logo size</p>
                <div className="flex flex-wrap gap-2">
                  {[28, 34, 42, 48].map((height) => (
                    <button
                      key={height}
                      type="button"
                      onClick={() => patch("brand", { logoHeight: height })}
                      aria-pressed={brand.logoHeight === height}
                      className={cn(
                        "rounded-xl border px-3.5 py-2 text-[11px] font-extrabold transition-colors duration-200",
                        brand.logoHeight === height
                          ? "border-ink bg-ink text-white"
                          : "border-line bg-white text-ink-soft hover:border-brand/30",
                      )}
                    >
                      {height}px
                    </button>
                  ))}
                </div>
                <div className="mt-3 rounded-2xl bg-[var(--ui-night)] p-3">
                  <p className="text-[9px] font-extrabold tracking-[0.14em] text-white/40 uppercase">On dark footer</p>
                  <div className="mt-2 flex h-10 items-center">
                    {brand.logoUrl && !isThemeWordmark(brand.logoUrl) ? (
                      <span className="inline-flex h-9 max-w-full items-center justify-center rounded-lg bg-white px-2">
                        <img src={brand.logoUrl} alt="" style={{ height: `${Math.min(28, Math.max(16, brand.logoHeight * 0.55))}px`, width: "auto" }} className="max-w-[130px] object-contain" />
                      </span>
                    ) : (
                      <Logo variant="light" href={null} className="h-4 max-w-[130px]" />
                    )}
                  </div>
                </div>
                <p className="mt-2 text-[10px] leading-relaxed font-medium text-muted">
                  The mobile header scales your logo automatically to stay balanced.
                </p>
              </div>
            </div>
          </CustomizerSection>

          {/* Header */}
          <CustomizerSection
            icon={LayoutGrid}
            title="Header & mobile header"
            subtitle="Choose what shoppers see at the top of every page — desktop and mobile separately."
          >
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              <SwitchTile label="Announcement bar" copy="Promo strip above the header" checked={header.showAnnouncement} onChange={(v) => patch("header", { showAnnouncement: v })} />
              <SwitchTile label="Product search" copy="Desktop + mobile search" checked={header.showSearch} onChange={(v) => patch("header", { showSearch: v, mobileSearch: v ? header.mobileSearch : false })} />
              <SwitchTile label="Category menus" copy="Shop all, New in, Tech, Deals" checked={header.showNav} onChange={(v) => patch("header", { showNav: v })} />
              <SwitchTile label="Cart button" copy="Bag icon and count" checked={header.showCart} onChange={(v) => patch("header", { showCart: v })} />
              <SwitchTile label="Account avatar" copy="Profile menu + store builder link" checked={header.showAccount} onChange={(v) => patch("header", { showAccount: v })} />
              <SwitchTile label="Mobile search bar" copy="Second row on phones" checked={header.mobileSearch} onChange={(v) => patch("header", { mobileSearch: v })} />
              <SwitchTile label="Mobile filter shortcut" copy="Jump straight to shop filters" checked={header.mobileFilterButton} onChange={(v) => patch("header", { mobileFilterButton: v })} />
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <label>
                <span className="field-label">Announcement — primary</span>
                <input value={header.announcementPrimary} onChange={(event) => patch("header", { announcementPrimary: event.target.value })} className="field !h-10 !rounded-xl !py-2 text-[11.5px]" placeholder="Express delivery…" />
              </label>
              <label>
                <span className="field-label">Announcement — secondary</span>
                <input value={header.announcementSecondary} onChange={(event) => patch("header", { announcementSecondary: event.target.value })} className="field !h-10 !rounded-xl !py-2 text-[11.5px]" placeholder="30-day easy returns" />
              </label>
              <label>
                <span className="field-label">Announcement — promo</span>
                <input value={header.announcementPromo} onChange={(event) => patch("header", { announcementPromo: event.target.value })} className="field !h-10 !rounded-xl !py-2 text-[11.5px]" placeholder="New here? Use WELCOME15…" />
              </label>
            </div>
          </CustomizerSection>

          {/* Footer */}
          <CustomizerSection
            icon={Palette}
            title="Footer sections"
            subtitle="Keep the footer rich or trim it down to the essentials — each block toggles independently."
          >
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              <SwitchTile label="Newsletter hero" copy="Big Newsletter signup block" checked={footer.showNewsletter} onChange={(v) => patch("footer", { showNewsletter: v })} />
              <SwitchTile label="Link columns" copy="Shop, Help, Account & Yoka Store" checked={footer.showColumns} onChange={(v) => patch("footer", { showColumns: v })} />
              <SwitchTile label="Yoka Club signup" copy="Join the club form + blurb" checked={footer.showClub} onChange={(v) => patch("footer", { showClub: v })} />
              <SwitchTile label="Social icons" copy="Instagram, YouTube, Journal" checked={footer.showSocials} onChange={(v) => patch("footer", { showSocials: v })} />
              <SwitchTile label="Giant brand mark" copy="Large wordmark or your logo" checked={footer.showGiantLogo} onChange={(v) => patch("footer", { showGiantLogo: v })} />
              <SwitchTile label="Decorative coins" copy="Gold coin accents" checked={footer.showCoins} onChange={(v) => patch("footer", { showCoins: v })} />
              <SwitchTile label="Legal row" copy="Copyright + policy links" checked={footer.showLegal} onChange={(v) => patch("footer", { showLegal: v })} />
              <SwitchTile label="Back to top" copy="Smooth scroll-up button" checked={footer.showBackToTop} onChange={(v) => patch("footer", { showBackToTop: v })} />
            </div>
            <label className="mt-4 block">
              <span className="field-label">Custom copyright note</span>
              <input
                value={footer.copyright}
                onChange={(event) => patch("footer", { copyright: event.target.value })}
                placeholder="Leave blank to auto-generate from your store profile"
                className="field !h-10 !rounded-xl !py-2 text-[11.5px]"
              />
            </label>
          </CustomizerSection>

          {/* Home sections */}
          <CustomizerSection
            icon={Home}
            title="Home page sections"
            subtitle="Turn any storefront section off during a launch, sale or seasonal refresh."
          >
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              <SwitchTile label="Hero showcase" copy="Rotating product carousel" checked={sections.homeHero} onChange={(v) => patch("sections", { homeHero: v })} />
              <SwitchTile label="Promo banner" copy="Yoka Club highlight strip" checked={sections.homePromoBanner} onChange={(v) => patch("sections", { homePromoBanner: v })} />
              <SwitchTile label="Scrolling marquee" copy="Announcement ticker" checked={sections.homeMarquee} onChange={(v) => patch("sections", { homeMarquee: v })} />
              <SwitchTile label="Featured catalog" copy="Product grid + filters" checked={sections.homeCatalog} onChange={(v) => patch("sections", { homeCatalog: v })} />
              <SwitchTile label="Collections" copy="Shop by mood cards" checked={sections.homeCollections} onChange={(v) => patch("sections", { homeCollections: v })} />
              <SwitchTile label="Reviews marquee" copy="Store & customer reviews" checked={sections.homeReviews} onChange={(v) => patch("sections", { homeReviews: v })} />
              <SwitchTile label="Store builder CTA" copy="Create my store band" checked={sections.homeSellerCta} onChange={(v) => patch("sections", { homeSellerCta: v })} />
              <SwitchTile label="Trust strip" copy="Delivery, returns & support" checked={sections.homeTrustStrip} onChange={(v) => patch("sections", { homeTrustStrip: v })} />
            </div>
          </CustomizerSection>
        </div>

        {/* Live preview + actions */}
        {!embedded ? (
        <aside className={cn("min-w-0 space-y-4", !embedded && "xl:sticky xl:top-[94px]")}>
          <section className="overflow-hidden rounded-[26px] border border-line bg-white">
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3.5">
              <p className="flex items-center gap-2 text-[11px] font-extrabold tracking-[0.1em] text-ink uppercase">
                <Eye className="h-3.5 w-3.5 text-brand" />
                Live preview
              </p>
              <span className="rounded-full bg-mint px-2.5 py-1 text-[9px] font-extrabold tracking-[0.08em] text-emerald-700 uppercase">
                Desktop + mobile
              </span>
            </div>
            <div className="space-y-4 bg-paper/60 p-4">
              {/* Desktop preview */}
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-[9.5px] font-extrabold tracking-[0.12em] text-muted uppercase">
                  <Monitor className="h-3 w-3" /> Desktop
                </p>
                <div className="overflow-hidden rounded-[16px] border border-line bg-white shadow-[0_18px_36px_-28px_rgba(30,20,90,0.5)]">
                  {header.showAnnouncement ? (
                    <div className="gradient-brand truncate px-2.5 py-1.5 text-[7.5px] font-bold text-white">
                      {header.announcementPrimary || "Announcement"}
                    </div>
                  ) : null}
                  <div className="flex items-center gap-2 px-2.5 py-2">
                    {brand.logoUrl && !isThemeWordmark(brand.logoUrl) ? (
                      <img src={brand.logoUrl} alt="" style={{ height: `${Math.min(24, Math.max(14, brand.logoHeight * 0.5))}px` }} className="w-auto max-w-[84px] object-contain" />
                    ) : (
                      <Logo href={null} className="h-[13px] max-w-[84px]" />
                    )}
                    {header.showSearch ? (
                      <span className="ml-1 flex h-5 flex-1 items-center gap-1 rounded-full bg-mist px-2 text-[7px] font-semibold text-muted">
                        <Search className="h-2.5 w-2.5" /> Search products…
                      </span>
                    ) : <span className="flex-1" />}
                    {header.showNav ? (
                      <span className="hidden items-center gap-1.5 text-[6.5px] font-bold text-ink-soft sm:flex">
                        <span>Shop</span><span>New</span><span>Deals</span>
                      </span>
                    ) : null}
                    {header.showCart ? (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-paper text-ink">
                        <ShoppingBag className="h-2.5 w-2.5" />
                      </span>
                    ) : null}
                    {header.showAccount ? <span className="h-5 w-5 rounded-full bg-lilac ring-1 ring-white" /> : null}
                  </div>
                </div>
              </div>

              {/* Mobile preview */}
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-[9.5px] font-extrabold tracking-[0.12em] text-muted uppercase">
                  <Smartphone className="h-3 w-3" /> Mobile
                </p>
                <div className="mx-auto w-[188px] overflow-hidden rounded-[26px] border-[5px] border-[#17151f] bg-white">
                  <div className="flex items-center gap-2 bg-paper/95 px-2.5 pt-2.5 pb-2">
                    {brand.logoUrl && !isThemeWordmark(brand.logoUrl) ? (
                      <img src={brand.logoUrl} alt="" style={{ height: `${Math.min(22, Math.max(14, brand.logoHeight * 0.48))}px` }} className="w-auto max-w-[86px] object-contain" />
                    ) : (
                      <Logo href={null} className="h-[14px] max-w-[86px]" />
                    )}
                    <span className="ml-auto flex items-center gap-1">
                      {header.showAccount ? <span className="h-5 w-5 rounded-full bg-lilac" /> : null}
                      {header.showCart ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full border border-line bg-white">
                          <ShoppingBag className="h-2.5 w-2.5 text-ink" />
                        </span>
                      ) : null}
                    </span>
                  </div>
                  {header.mobileSearch || header.mobileFilterButton ? (
                    <div className="flex items-center gap-1.5 px-2.5 pb-2">
                      {header.mobileSearch ? (
                        <span className="flex h-6 flex-1 items-center gap-1 rounded-xl border border-line bg-white px-2 text-[7px] font-semibold text-muted">
                          <Search className="h-2.5 w-2.5" /> Search products…
                        </span>
                      ) : null}
                      {header.mobileFilterButton ? <span className="flex h-6 w-6 items-center justify-center rounded-xl border border-line bg-white text-[8px] text-ink">≡</span> : null}
                    </div>
                  ) : null}
                  <div className="space-y-2 px-2.5 pt-1 pb-2">
                    {sections.homeHero ? (
                      <div className="rounded-xl bg-gradient-to-br from-lilac via-white to-sky/60 p-2.5">
                        <p className="text-[8.5px] leading-tight font-extrabold text-ink">Good design.<br />Good prices.</p>
                        <span className="mt-1.5 inline-flex rounded-full bg-brand px-2 py-0.5 text-[6px] font-extrabold text-white">Shop the edit</span>
                      </div>
                    ) : null}
                    {sections.homeCatalog ? (
                      <div className="grid grid-cols-2 gap-1.5">
                        <span className="aspect-square rounded-lg bg-mist" />
                        <span className="aspect-square rounded-lg bg-peach" />
                      </div>
                    ) : null}
                  </div>
                  <div className="bg-[var(--ui-night)] px-2.5 py-3 text-white">
                    {footer.showNewsletter ? (
                      <p className="text-center font-display text-[16px] leading-none uppercase">Newsletter</p>
                    ) : null}
                    {footer.showColumns ? (
                      <div className="mt-2.5 grid grid-cols-3 gap-1">
                        <span className="h-1 rounded bg-white/25" /><span className="h-1 rounded bg-white/25" /><span className="h-1 rounded bg-white/25" />
                        <span className="h-1 w-2/3 rounded bg-white/15" /><span className="h-1 w-2/3 rounded bg-white/15" /><span className="h-1 w-2/3 rounded bg-white/15" />
                      </div>
                    ) : null}
                    {footer.showClub ? (
                      <div className="mt-2 rounded-md border border-white/15 bg-white/[0.06] px-1.5 py-1 text-[5.5px] font-bold text-white/65">
                        Join the Yoka Club
                      </div>
                    ) : null}
                    {footer.showGiantLogo ? (
                      <p className="mt-2.5 truncate text-center font-display text-[20px] leading-none text-white lowercase">yokamart.</p>
                    ) : null}
                    {footer.showLegal ? (
                      <p className="mt-2 text-center text-[5px] font-medium text-white/35">© 2026 · Privacy · Terms</p>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {!autoSave ? (
            <div className="rounded-[24px] border border-line bg-white p-4">
              <div className="flex items-center gap-2 text-[11px] font-extrabold text-ink">
                <Sparkles className="h-3.5 w-3.5 text-brand" />
                {embedded ? "Changes apply live across the storefront" : "Ready to publish?"}
              </div>
              <p className="mt-1 text-[10.5px] leading-relaxed font-medium text-muted">
                Header, footer, logo and home section changes are saved to this browser and apply instantly on desktop
                and mobile.
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={apply}
                  className="btn-solid inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-[11.5px] font-extrabold text-white"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save &amp; apply
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
              {dirty ? (
                <p className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-bold text-orange-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-orange-500" /> You have unsaved customizer changes
                </p>
              ) : (
                <p className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-700">
                  <Check className="h-3 w-3" strokeWidth={3} /> Storefront matches these settings
                </p>
              )}
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-[22px] border border-line bg-mint/50 p-3.5 text-[10.5px] leading-relaxed font-semibold text-emerald-800">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              Your header, footer, logo and home sections are saved as you click — changes go live on the storefront
              immediately.
            </div>
          )}
        </aside>
        ) : null}
      </div>
    </div>
  );
}
