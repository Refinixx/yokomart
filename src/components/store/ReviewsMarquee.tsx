import { BadgeCheck, ShoppingBag, Star, Store } from "lucide-react";
import { cn } from "@/lib/format";

const STORE_REVIEWS = [
  {
    id: "sr-1",
    storeName: "YokaMart",
    category: "Flagship store",
    location: "Lagos",
    initials: "YM",
    tone: "gradient-brand text-white",
    rating: 5,
    title: "My go-to for thoughtful finds",
    quote: "Every order feels considered — from the packaging to the product quality. Delivery updates were clear and my parcel arrived a day early.",
    reviewer: "Chiamaka O.",
    date: "Dec 18, 2026",
  },
  {
    id: "sr-2",
    storeName: "Thread & Sole Lagos",
    category: "Fashion & merch",
    location: "Lagos",
    initials: "TS",
    tone: "bg-peach text-orange-700",
    rating: 5,
    title: "The leather sneakers are unmatched",
    quote: "You can tell these were finished by hand. True to size, comfortable from the first wear, and the seller answered every question fast.",
    reviewer: "Tunde A.",
    date: "Dec 15, 2026",
  },
  {
    id: "sr-3",
    storeName: "Pulse & Page Studio",
    category: "Tech & gadgets",
    location: "Abuja",
    initials: "PP",
    tone: "bg-sky text-blue-700",
    rating: 5,
    title: "My whole desk setup came from here",
    quote: "Quiet keyboard, clean monitor light and prompt dispatch. The store page made it easy to compare options and check stock before ordering.",
    reviewer: "Zainab B.",
    date: "Dec 12, 2026",
  },
  {
    id: "sr-4",
    storeName: "GlowLane Naturals",
    category: "Beauty & care",
    location: "Enugu",
    initials: "GL",
    tone: "bg-mint text-emerald-700",
    rating: 5,
    title: "Gentle skincare that actually works",
    quote: "Small-batch, beautifully packaged and kind to sensitive skin. Reordering is effortless and the store always includes clear usage notes.",
    reviewer: "Amaka E.",
    date: "Dec 10, 2026",
  },
  {
    id: "sr-5",
    storeName: "Naija Kicks Hub",
    category: "Sneakers & runners",
    location: "Port Harcourt",
    initials: "NK",
    tone: "bg-lilac text-brand-deep",
    rating: 4,
    title: "Fast delivery, authentic kicks",
    quote: "Shoes arrived exactly as pictured with the original box. Great communication from the seller and a smooth checkout from start to finish.",
    reviewer: "Ibrahim M.",
    date: "Dec 8, 2026",
  },
  {
    id: "sr-6",
    storeName: "YokaMart",
    category: "Flagship store",
    location: "Ibadan",
    initials: "YM",
    tone: "gradient-brand text-white",
    rating: 5,
    title: "Packaging felt like a gift",
    quote: "Lovely attention to detail and easy returns promise. I had a sizing question and support sorted it out in minutes — already back for more.",
    reviewer: "Femi O.",
    date: "Dec 5, 2026",
  },
];

const CUSTOMER_REVIEWS = [
  {
    id: "cr-1",
    name: "Jamie K.",
    initials: "JK",
    tone: "bg-lilac text-brand-deep",
    rating: 5,
    product: "Pulse Studio Headphones",
    title: "Even better than I expected",
    quote: "Exactly as described and the quality feels far above the price. Arrived in two days, beautifully packaged. Would absolutely buy again.",
    date: "Dec 12, 2026",
  },
  {
    id: "cr-2",
    name: "Priya S.",
    initials: "PS",
    tone: "bg-peach text-orange-700",
    rating: 5,
    product: "Halo Smartwatch S2",
    title: "Part of my daily routine now",
    quote: "I waited a few weeks before reviewing and it's held up perfectly. Thoughtful details everywhere, and support answered my question in minutes.",
    date: "Dec 4, 2026",
  },
  {
    id: "cr-3",
    name: "David M.",
    initials: "DM",
    tone: "bg-sky text-blue-700",
    rating: 5,
    product: "Yoka Custom Club Hoodie",
    title: "Heavyweight and perfectly oversized",
    quote: "The fleece is thick without feeling stiff and the fit is spot on. Washed it three times already and it still looks brand new.",
    date: "Dec 9, 2026",
  },
  {
    id: "cr-4",
    name: "Sarah L.",
    initials: "SL",
    tone: "bg-mint text-emerald-700",
    rating: 5,
    product: "Tactile Mechanical Keyboard",
    title: "Typing on it feels incredible",
    quote: "The build quality is superb and the keys sound so satisfying. Switched at work and my whole desk setup feels calmer already.",
    date: "Nov 29, 2026",
  },
  {
    id: "cr-5",
    name: "Emeka N.",
    initials: "EN",
    tone: "bg-butter text-[#6f5300]",
    rating: 5,
    product: "Drift Runner 02",
    title: "Comfortable straight out of the box",
    quote: "Light, springy and breathable on long walks. True to size and the colour looks even better in person than it does on screen.",
    date: "Dec 2, 2026",
  },
  {
    id: "cr-6",
    name: "Grace A.",
    initials: "GA",
    tone: "bg-rose text-rose-700",
    rating: 5,
    product: "Form Lounge Chair",
    title: "The statement piece my living room needed",
    quote: "Sturdy, generously sized and delivered carefully wrapped. It anchors the whole room and is genuinely comfortable for long evenings.",
    date: "Nov 24, 2026",
  },
  {
    id: "cr-7",
    name: "Leo T.",
    initials: "LT",
    tone: "bg-lilac text-brand-deep",
    rating: 4,
    product: "Canon Orbit Compact Camera",
    title: "Tiny camera, huge personality",
    quote: "Perfect for weekends and travel — sharp photos, intuitive controls and the battery lasts a full day of shooting.",
    date: "Nov 21, 2026",
  },
  {
    id: "cr-8",
    name: "Hana R.",
    initials: "HR",
    tone: "bg-peach text-orange-700",
    rating: 5,
    product: "Nova Ceramic Table Lamp",
    title: "Warm glow, beautiful finish",
    quote: "Looks far more expensive than it is. The glaze is lovely and the light is soft enough for evening reading.",
    date: "Nov 17, 2026",
  },
];

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex shrink-0 items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(
            "h-3.5 w-3.5",
            star <= rating ? "fill-[#f5b82e] text-[#f5b82e]" : "fill-[#e9e5f2] text-[#e9e5f2]",
          )}
        />
      ))}
    </span>
  );
}

function StoreReviewCard({ review }: { review: (typeof STORE_REVIEWS)[number] }) {
  return (
    <article className="flex min-h-[188px] w-[326px] shrink-0 flex-col rounded-[24px] border border-line bg-white p-4 transition-colors duration-300 hover:border-brand/25 sm:w-[372px] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[10.5px] font-extrabold", review.tone)}>
            {review.initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold text-ink">{review.storeName}</p>
            <p className="mt-0.5 truncate text-[9.5px] font-semibold text-muted">
              {review.category} &middot; {review.location}
            </p>
          </div>
        </div>
        <Stars rating={review.rating} />
      </div>
      <h3 className="mt-3 text-[13.5px] leading-snug font-extrabold tracking-[-0.01em] text-ink">{review.title}</h3>
      <p className="mt-1.5 line-clamp-3 flex-1 text-[11.5px] leading-relaxed text-ink-soft/80">&ldquo;{review.quote}&rdquo;</p>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/80 pt-2.5">
        <span className="inline-flex shrink-0 items-center gap-1.5 text-[9.5px] font-extrabold text-emerald-700">
          <BadgeCheck className="h-3.5 w-3.5" /> Verified store review
        </span>
        <span className="min-w-0 truncate text-[9.5px] font-semibold text-muted">
          {review.reviewer} &middot; {review.date}
        </span>
      </div>
    </article>
  );
}

function CustomerReviewCard({ review }: { review: (typeof CUSTOMER_REVIEWS)[number] }) {
  return (
    <article className="flex min-h-[188px] w-[340px] shrink-0 flex-col rounded-[24px] border border-line bg-white p-4 transition-colors duration-300 hover:border-brand/25 sm:w-[384px] sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <Stars rating={review.rating} />
        <span className="text-[9.5px] font-semibold text-muted">{review.date}</span>
      </div>
      <h3 className="mt-2.5 text-[13.5px] leading-snug font-extrabold tracking-[-0.01em] text-ink">{review.title}</h3>
      <p className="mt-1.5 line-clamp-3 flex-1 text-[11.5px] leading-relaxed text-ink-soft/80">&ldquo;{review.quote}&rdquo;</p>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/80 pt-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[9.5px] font-extrabold", review.tone)}>
            {review.initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[10.5px] leading-tight font-extrabold text-ink">{review.name}</p>
            <p className="mt-0.5 text-[9px] leading-tight font-bold text-emerald-700">Verified buyer</p>
          </div>
        </div>
        <span className="inline-flex max-w-[48%] shrink-0 items-center gap-1 rounded-full bg-paper px-2.5 py-1 text-[9px] font-extrabold text-ink-soft">
          <ShoppingBag className="h-3 w-3 shrink-0 text-brand" />
          <span className="truncate">{review.product}</span>
        </span>
      </div>
    </article>
  );
}

export default function ReviewsMarquee() {
  return (
    <section
      className="reviews-marquee relative overflow-hidden pt-4 pb-7 md:pt-5 md:pb-9"
      aria-label="Store reviews and customer reviews"
    >
      <div className="px-4 md:px-6 xl:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow-pill">Store &amp; customer reviews</span>
            <h2 className="mt-2 max-w-xl text-[26px] leading-[1.05] font-extrabold tracking-[-0.035em] text-ink md:text-[32px]">
              Loved by shoppers. <span className="font-serif font-normal text-brand italic">Trusted by stores.</span>
            </h2>
          </div>
          <div className="flex items-center gap-3 rounded-full border border-line bg-white px-4 py-2.5">
            <Stars rating={5} />
            <span className="text-xs font-extrabold text-ink">4.9 / 5</span>
            <span className="h-3 w-px bg-line" aria-hidden="true" />
            <span className="text-[10.5px] font-semibold text-muted">12,400+ verified reviews</span>
          </div>
        </div>
      </div>

      <div className="relative mt-5 space-y-4">
        {/* Store reviews row */}
        <div>
          <div className="mb-2 flex items-center gap-2 px-4 md:px-6 xl:px-8">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-lilac/70 px-2.5 py-1 text-[9px] font-extrabold tracking-[0.12em] whitespace-nowrap text-brand-deep uppercase">
              <Store className="h-3 w-3" /> Store reviews
            </span>
            <span className="text-[10px] font-medium text-muted">What shoppers say about stores on YokaMart</span>
          </div>
          <div className="relative overflow-hidden">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[var(--ui-paper)] to-transparent md:w-28" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[var(--ui-paper)] to-transparent md:w-28" />
            <div
              className="flex w-max animate-marquee select-none will-change-transform"
              style={{ animationDuration: "58s" }}
            >
              <div className="flex shrink-0 items-stretch gap-3.5 pr-3.5">
                {STORE_REVIEWS.map((review) => (
                  <StoreReviewCard key={review.id} review={review} />
                ))}
              </div>
              <div className="flex shrink-0 items-stretch gap-3.5 pr-3.5" aria-hidden="true">
                {STORE_REVIEWS.map((review) => (
                  <StoreReviewCard key={`${review.id}-dup`} review={review} />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Customer reviews row (opposite direction) */}
        <div>
          <div className="mb-2 flex items-center gap-2 px-4 md:px-6 xl:px-8">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-mint px-2.5 py-1 text-[9px] font-extrabold tracking-[0.12em] whitespace-nowrap text-emerald-800 uppercase">
              <ShoppingBag className="h-3 w-3" /> Customer reviews
            </span>
            <span className="text-[10px] font-medium text-muted">Real words from verified YokaMart shoppers</span>
          </div>
          <div className="relative overflow-hidden">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[var(--ui-paper)] to-transparent md:w-28" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[var(--ui-paper)] to-transparent md:w-28" />
            <div
              className="flex w-max animate-marquee select-none will-change-transform"
              style={{ animationDuration: "50s", animationDirection: "reverse" }}
            >
              <div className="flex shrink-0 items-stretch gap-3.5 pr-3.5">
                {CUSTOMER_REVIEWS.map((review) => (
                  <CustomerReviewCard key={review.id} review={review} />
                ))}
              </div>
              <div className="flex shrink-0 items-stretch gap-3.5 pr-3.5" aria-hidden="true">
                {CUSTOMER_REVIEWS.map((review) => (
                  <CustomerReviewCard key={`${review.id}-dup`} review={review} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
