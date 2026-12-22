import type { Metadata } from "next";
import Link from "next/link";
import {
  FileText,
  Lock,
  Mail,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Truck,
  Users,
} from "lucide-react";
import {
  LegalBlock,
  LegalBullet,
  LegalList,
  LegalNote,
  LegalPageShell,
  LegalSection,
  LegalText,
  legalLinkClass,
} from "@/components/store/LegalPage";

export const metadata: Metadata = {
  title: "Terms & conditions",
  description:
    "The Terms & Conditions that govern shopping on YokaMart, selling products through the marketplace, and opening and managing your own Yoka Store.",
};

const TOC = [
  { id: "about", label: "About these terms", hint: "Who we are and what these terms cover." },
  { id: "using", label: "Using YokaMart", hint: "Fair use of the store and platform." },
  { id: "accounts", label: "Accounts & security", hint: "Keeping your account safe." },
  { id: "orders", label: "Products, orders & payment", hint: "Pricing, checkout and paying." },
  { id: "delivery", label: "Delivery, returns & cancellations", hint: "How delivery and refunds work." },
  { id: "vendors", label: "Vendors & Yoka Stores", hint: "Two ways to sell with YokaMart." },
  { id: "content", label: "Reviews & intellectual property", hint: "Content, reviews and our brand." },
  { id: "liability", label: "Liability & governing law", hint: "The legal ground rules." },
  { id: "contact", label: "Contact & changes", hint: "How to reach us and updates." },
];

export default function TermsPage() {
  return (
    <LegalPageShell
      current="Terms & conditions"
      eyebrow="Terms & conditions"
      title="The ground rules, written"
      accent="in plain English."
      intro="These Terms & Conditions govern your use of YokaMart — whether you are shopping for something good, selling products through our marketplace without a store of your own, or running your own Yoka Store."
      updated="19 December 2026"
      toc={TOC}
    >
      <LegalNote>
        <strong className="font-extrabold text-ink">Before you check out:</strong> by creating an account, using YokaMart or placing an order you agree
        to these Terms and to our{" "}
        <Link href="/privacy" className={legalLinkClass}>
          Privacy &amp; Legal page
        </Link>{" "}
        (including our Return Policy and Shipping Policy). At checkout you will be asked to tick a box confirming your acceptance.
      </LegalNote>

      {/* 1. About */}
      <LegalSection
        id="about"
        icon={FileText}
        eyebrow="Section 01"
        title="About these terms"
        summary="Who we are, what these terms cover and the order in which documents apply."
      >
        <LegalBlock title="1.1 Who we are">
          <LegalText>
            YokaMart is a modern marketplace that makes shopping easier for everyday shoppers and gives vendors a simpler way to sell online. Our
            platform lets shoppers discover and buy considered products in one place, lets vendors without a store upload their products and sell
            through YokaMart, and lets vendors who want more control open and manage their own Yoka Store.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="1.2 What these terms cover">
          <LegalText>
            These Terms apply to everyone who visits YokaMart, creates an account, buys a product, sells through the marketplace, opens a Yoka Store
            or otherwise uses our services. They sit alongside our Privacy &amp; Legal page, which includes our Privacy Policy, Return Policy and
            Shipping Policy. If there is a conflict, these Terms apply to the use of the platform, and the Return Policy or Shipping Policy applies
            to the specific order in question.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="1.3 Who can use YokaMart">
          <LegalText>
            You must be at least 18 years old, or have permission from a parent or guardian, to buy on YokaMart. To sell as a vendor or open a Yoka
            Store, you must be at least 18, provide accurate business and payout information, and have the legal right to sell the products you
            list.
          </LegalText>
        </LegalBlock>
      </LegalSection>

      {/* 2. Using */}
      <LegalSection
        id="using"
        icon={ShieldCheck}
        eyebrow="Section 02"
        title="Using YokaMart"
        summary="We want the marketplace to be easy, safe and fair for shoppers and vendors alike."
      >
        <LegalBlock title="2.1 Your responsibilities">
          <LegalText>When you use YokaMart, you agree to:</LegalText>
          <LegalList>
            <LegalBullet>Provide accurate, current information when creating an account, placing an order or listing products.</LegalBullet>
            <LegalBullet>Use the platform only for lawful, personal shopping or genuine commercial selling.</LegalBullet>
            <LegalBullet>Not interfere with the security, availability or proper working of the website, checkout or admin workspace.</LegalBullet>
            <LegalBullet>Not misuse product listings, reviews, promotions or support channels.</LegalBullet>
            <LegalBullet>Comply with all applicable Nigerian laws and regulations, including consumer protection and tax rules.</LegalBullet>
          </LegalList>
        </LegalBlock>
        <LegalBlock title="2.2 Product information and availability">
          <LegalText>
            We work hard to describe products accurately, including colours, specifications, stock levels and prices. A few things are unavoidable:
            colours may look slightly different on your screen, and occasional errors or stock changes can happen. If we spot a clear pricing or
            description error before your order is dispatched, we will contact you and give you the choice to confirm the correct details or cancel
            for a full refund. If an item is unavailable after you order, we will let you know and refund you promptly.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="2.3 Platform availability">
          <LegalText>
            We aim to keep YokaMart available at all times, but we do not guarantee uninterrupted access. We may pause parts of the service for
            maintenance, updates or security reasons, and we will try to keep any disruption short.
          </LegalText>
        </LegalBlock>
      </LegalSection>

      {/* 3. Accounts */}
      <LegalSection
        id="accounts"
        icon={Users}
        eyebrow="Section 03"
        title="Accounts & security"
        summary="You are responsible for your account, and we are responsible for protecting it carefully."
      >
        <LegalBlock title="3.1 Your account">
          <LegalText>
            You can browse YokaMart without an account, but you need one to check out, track orders, save favourites and manage a Yoka Store. Keep your
            login details private and let us know straight away if you think someone else has accessed your account.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="3.2 Accuracy of details">
          <LegalText>
            You are responsible for the accuracy of the delivery address, phone number, email and payment details you provide. If an order is delayed
            or returned because those details were wrong or incomplete, the delivery policy on our Privacy &amp; Legal page will apply.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="3.3 Closing your account">
          <LegalText>
            You can ask us to close your account at any time by contacting support. We may keep certain records where required by law, for example for
            tax, accounting or fraud prevention. We may suspend or close an account if these Terms are seriously or repeatedly broken.
          </LegalText>
        </LegalBlock>
      </LegalSection>

      {/* 4. Orders */}
      <LegalSection
        id="orders"
        icon={ShoppingBag}
        eyebrow="Section 04"
        title="Products, orders & payment"
        summary="How an order becomes binding, how prices work, and how payment is handled."
      >
        <LegalBlock title="4.1 Placing an order">
          <LegalText>
            When you click “Pay securely” at checkout, you are making an offer to buy the items in your bag. An order is confirmed only when we send
            your confirmation (and the payment has been authorised). Until then, we may decline or cancel an order where there is a pricing error,
            stock issue, suspected fraud or a breach of these Terms.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="4.2 Prices, currency and taxes">
          <LegalText>
            Prices are shown in the currency you select in the store. Base prices, delivery fees and conversions are maintained in US dollars and
            converted for display. The total shown on the Review &amp; confirm step at checkout — including applicable tax and delivery — is the amount
            you agree to pay. If a currency conversion or display error is obvious and material, we may contact you before processing the order.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="4.3 Payment methods">
          <LegalText>
            We accept the payment methods shown at checkout, such as card, PayPal, Buy Now, Pay Later and Cash on Delivery where available. By paying by
            card you confirm you are authorised to use that card. Payments are processed by our payment partners; YokaMart does not store full card
            numbers or security codes. Cash on Delivery orders must be paid in full to the courier on arrival.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="4.4 Promo codes">
          <LegalText>
            Promo codes such as WELCOME15 or YOKA10 are subject to their own terms, can only be used once per customer unless stated otherwise, cannot
            be exchanged for cash and cannot be combined with other offers. We may withdraw a promotion at any time before an order is placed.
          </LegalText>
        </LegalBlock>
      </LegalSection>

      {/* 5. Delivery */}
      <LegalSection
        id="delivery"
        icon={Truck}
        eyebrow="Section 05"
        title="Delivery, returns & cancellations"
        summary="A quick summary — the full details live on our Privacy & Legal page."
      >
        <LegalBlock title="5.1 Delivery">
          <LegalText>
            We deliver to all 36 states and the Federal Capital Territory using zone-based pricing. Standard delivery uses your zone&apos;s standard
            fee, express delivery uses the zone&apos;s express fee, and pickup from our Lagos hub is free. Estimated delivery times are shown at
            checkout and in our Shipping Policy, and count business days. Risk in the goods passes to you on delivery.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="5.2 Returns and refunds">
          <LegalText>
            Most items can be returned within 30 days of delivery in their original condition. Approved refunds are issued to the original payment
            method. Some items — such as opened personal care products, gift cards, customised items and final-sale products — cannot be returned
            for a change of mind. Full details, including how to start a return and faulty-item rights, are in our Return Policy.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="5.3 Cancellations">
          <LegalText>
            You can ask to cancel an order before it is dispatched by contacting support. Once an order has been dispatched, you can use the 30-day
            return process instead. Nothing in these Terms limits your statutory cancellation or consumer rights.
          </LegalText>
        </LegalBlock>
      </LegalSection>

      {/* 6. Vendors */}
      <LegalSection
        id="vendors"
        icon={Store}
        eyebrow="Section 06"
        title="Vendors &amp; Yoka Stores"
        summary="We make selling easier in two ways: sell through YokaMart, or open and run your own store."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[22px] border border-line bg-paper p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lilac text-brand-deep">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <p className="mt-3 text-[12.5px] font-extrabold text-ink">Option 1 — Sell through YokaMart</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              No store of your own yet? Upload your products to our platform and we sell them for you to YokaMart shoppers. You provide accurate
              listings, stock and fulfilment details, and we handle the marketplace experience.
            </p>
          </div>
          <div className="rounded-[22px] border border-line bg-paper p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-emerald-700">
              <Store className="h-4 w-4" />
            </span>
            <p className="mt-3 text-[12.5px] font-extrabold text-ink">Option 2 — Run your own Yoka Store</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              Want more control? Open your own store in Merchant Studio, upload your products, set prices and manage orders and customers yourself.
            </p>
          </div>
        </div>
        <LegalBlock title="6.1 Vendor obligations">
          <LegalText>If you sell through either option, you agree to:</LegalText>
          <LegalList>
            <LegalBullet>List only genuine products you have the right to sell, with accurate descriptions, images, prices and stock levels.</LegalBullet>
            <LegalBullet>Package and dispatch orders within the timeframe you display, and keep tracking information up to date.</LegalBullet>
            <LegalBullet>Comply with product safety, labelling, tax and consumer protection laws, including import rules for any products you source.</LegalBullet>
            <LegalBullet>Handle returns and refunds fairly under this policy and our Return Policy, and never ask a shopper to pay outside the platform.</LegalBullet>
            <LegalBullet>Never list prohibited, counterfeit, stolen, unsafe or misleading products.</LegalBullet>
          </LegalList>
        </LegalBlock>
        <LegalBlock title="6.2 YokaMart&apos;s role">
          <LegalText>
            For products sold through the YokaMart marketplace, YokaMart is the seller of record unless clearly stated otherwise on the product page.
            For products listed in a vendor&apos;s own Yoka Store, the vendor is the seller, and YokaMart provides the storefront, checkout and admin
            tools. Where a vendor fulfils an order, we may share the order details needed to deliver it, and our support team remains your first point
            of contact for problems.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="6.3 Store management and fees">
          <LegalText>
            Vendors are responsible for activity in their Yoka Store and Merchant Studio account, including products, prices, orders and customer
            replies. Any commission, payout schedule or service fee that applies to a selling option will be shown to you before you list or withdraw
            funds. We may remove a listing or suspend a store that breaks these Terms or harms shoppers.
          </LegalText>
        </LegalBlock>
      </LegalSection>

      {/* 7. Content */}
      <LegalSection
        id="content"
        icon={Star}
        eyebrow="Section 07"
        title="Reviews &amp; intellectual property"
        summary="Honest reviews help everyone, and our brand and platform belong to YokaMart."
      >
        <LegalBlock title="7.1 Reviews and user content">
          <LegalText>
            When you leave a review or submit photos, you confirm it reflects your genuine experience and that you have the right to share it. You
            give YokaMart a non-exclusive, royalty-free licence to display and use that content on the platform and in related marketing. We may
            remove content that is unlawful, abusive, misleading or spammy.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="7.2 Our intellectual property">
          <LegalText>
            The YokaMart name, logo, wordmark, storefront design, illustrations, copy and software are owned by YokaMart or its licensors. You may
            not copy, reproduce, modify or use them commercially without our written permission. Third-party brand names and logos — including Nike,
            Canon and Toyota — belong to their respective owners and are used only to identify genuine products.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="7.3 Vendor content">
          <LegalText>
            Vendors keep ownership of the product photos, descriptions and brand assets they upload, and give YokaMart permission to host and display
            that content on the platform for as long as the listing is live.
          </LegalText>
        </LegalBlock>
      </LegalSection>

      {/* 8. Liability */}
      <LegalSection
        id="liability"
        icon={Scale}
        eyebrow="Section 08"
        title="Liability &amp; governing law"
        summary="The reasonable limits that let a marketplace operate fairly."
      >
        <LegalBlock title="8.1 Our responsibility">
          <LegalText>
            We provide the YokaMart platform with reasonable care and skill. To the extent permitted by law, we are not responsible for indirect or
            consequential losses, such as lost profits or lost business opportunities, arising from your use of the platform. Our total liability for
            any order is limited to the amount you paid for that order, except where the law does not allow such a limit — for example, liability for
            death or personal injury caused by negligence, or for fraud.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="8.2 Your responsibility">
          <LegalText>
            You are responsible for any loss we suffer because you break these Terms, misuse the platform, or provide inaccurate information. If you
            are a vendor, you are also responsible for the products you list, the orders you fulfil and any taxes or duties you are required to
            collect or pay.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="8.3 Governing law and disputes">
          <LegalText>
            These Terms are governed by the laws of the Federal Republic of Nigeria. If a dispute arises, please contact us first so we can try to
            resolve it quickly and in good faith. If we cannot resolve it together, the courts of Nigeria will have jurisdiction, without affecting
            any mandatory consumer rights you have where you live.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="8.4 Severability">
          <LegalText>
            If any part of these Terms is found to be unenforceable, the rest will continue to apply. A delay in enforcing a term is not a waiver of our
            right to enforce it later.
          </LegalText>
        </LegalBlock>
      </LegalSection>

      {/* 9. Contact & changes */}
      <LegalSection
        id="contact"
        icon={Mail}
        eyebrow="Section 09"
        title="Contact &amp; changes"
        summary="How to reach us and how we let you know when these terms change."
      >
        <LegalBlock title="9.1 Changes to these terms">
          <LegalText>
            We may update these Terms as YokaMart grows — for example, when we launch new vendor tools or delivery options. We will post the updated
            version here with a new “Last updated” date. If a change is significant, we will let you know by email or in your account before it takes
            effect. Continuing to use YokaMart after an update means you accept the revised Terms.
          </LegalText>
        </LegalBlock>
        <LegalBlock title="9.2 Contact us">
          <LegalText>
            Questions about these Terms, an order, a return or selling on YokaMart? Our team replies in under 2 hours, 7 days a week.
          </LegalText>
          <LegalList>
            <LegalBullet>
              Email:{" "}
              <a href="mailto:legal@yokomart.com" className={legalLinkClass}>
                legal@yokomart.com
              </a>{" "}
              or{" "}
              <a href="mailto:support@yokomart.com" className={legalLinkClass}>
                support@yokomart.com
              </a>
            </LegalBullet>
            <LegalBullet>
              Through our{" "}
              <Link href="/contact" className={legalLinkClass}>
                contact page
              </Link>
            </LegalBullet>
            <LegalBullet>By post: YokaMart, 214 Maple Street, Brooklyn, NY 11201, United States</LegalBullet>
          </LegalList>
        </LegalBlock>
        <LegalNote>
          <strong className="font-extrabold text-ink">Remember:</strong> ticking the Terms &amp; Conditions box at checkout confirms you have read and
          agreed to these Terms and our{" "}
          <Link href="/privacy" className={legalLinkClass}>
            Privacy &amp; Legal page
          </Link>
          .
        </LegalNote>
      </LegalSection>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-line bg-white px-5 py-4">
        <div className="flex items-center gap-2.5">
          <Lock className="h-4 w-4 text-brand" />
          <p className="text-[12px] font-bold text-ink-soft">Want to know how we handle your data, returns and delivery?</p>
        </div>
        <Link
          href="/privacy"
          className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[11px] font-extrabold text-white transition hover:bg-brand"
        >
          Privacy &amp; Legal
        </Link>
      </div>
    </LegalPageShell>
  );
}
