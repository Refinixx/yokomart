"use client";

import AdMarquee from "@/components/store/AdMarquee";
import Catalog from "@/components/store/Catalog";
import Collections from "@/components/store/Collections";
import Hero from "@/components/store/Hero";
import PromoBanner from "@/components/store/PromoBanner";
import ReviewsMarquee from "@/components/store/ReviewsMarquee";
import SellerCta from "@/components/store/SellerCta";
import TrustStrip from "@/components/store/TrustStrip";
import { useStorefrontConfig } from "@/lib/storefront";

/** Home page composition — sections can be switched on/off from the Storefront customizer. */
export default function HomeView() {
  const config = useStorefrontConfig();
  const { sections } = config;

  return (
    <>
      {sections.homeHero ? <Hero /> : null}
      {sections.homePromoBanner ? <PromoBanner /> : null}
      {sections.homeMarquee ? <AdMarquee /> : null}
      {sections.homeCatalog ? (
        <Catalog
          heading="Featured picks"
          eyebrow="Curated for you"
          description="The pieces our community keeps coming back to — tested, loved and ready to ship."
          showPromo
        />
      ) : null}
      {sections.homeCollections ? <Collections /> : null}
      {sections.homeReviews ? <ReviewsMarquee /> : null}
      {sections.homeSellerCta ? <SellerCta /> : null}
      {sections.homeTrustStrip ? <TrustStrip /> : null}
    </>
  );
}
