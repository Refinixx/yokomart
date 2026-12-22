import type { Metadata } from "next";
import Link from "next/link";
import {
  CreditCard,
  FileText,
  Package,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Truck,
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
import { NG_STATES, NG_ZONES } from "@/lib/nigeria";

export const metadata: Metadata = {
  title: "Privacy & legal",
  description:
    "YokaMart Privacy & Legal centre — our privacy policy, 30-day return policy and Nigeria zone-based shipping policy in one clear place.",
};

const TOC = [
  { id: "privacy", label: "Privacy Policy", hint: "What we collect, why, and your choices." },
  { id: "returns", label: "Return Policy", hint: "30-day returns, refunds and exchanges." },
  { id: "shipping", label: "Shipping Policy", hint: "Zones, fees, ETAs and tracking." },
];

const zoneRows = NG_ZONES.map((zone) => ({
  ...zone,
  states: NG_STATES.filter((state) => state.zoneId === zone.id).map((state) => state.name),
}));

export default function PrivacyLegalPage() {
  return (
    <LegalPageShell
      current="Privacy & legal"
      eyebrow="Privacy & legal"
      title="Your privacy, returns and delivery —"
      accent="all in one place."
      intro="Everything you need to know about how YokaMart handles your information, what happens if something is not quite right, and how delivery works across Nigeria. No fine-print maze."
      updated="19 December 2026"
      toc={TOC}
    >
      {/* Quick summaries */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: ShieldCheck, title: "Your data stays yours", copy: "We never sell your personal information." },
          { icon: RotateCcw, title: "30-day returns", copy: "Changed your mind? Send it back on us." },
          { icon: Truck, title: "36 states + FCT", copy: "Zone-based standard and express delivery." },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-[22px] border border-line bg-white p-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lilac text-brand-deep">
                <Icon className="h-4 w-4" />
              </span>
              <p className="mt-3 text-[12.5px] font-extrabold text-ink">{item.title}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">{item.copy}</p>
            </div>
          );
        })}
      </div>

      {/* ============ PRIVACY POLICY ============ */}
      <LegalSection
        id="privacy"
        icon={ShieldCheck}
        eyebrow="Section 01"
        title="Privacy Policy"
        summary="This policy explains what information YokaMart collects, how we use it, who we share it with, and the choices you have."
      >
        <LegalBlock title="1. Information we collect">
          <LegalText>We collect information you give us directly and a small amount of information automatically when you use YokaMart:</LegalText>
          <LegalList>
            <LegalBullet>
              <strong className="font-bold text-ink">Account details</strong> — name, email address, phone number, password and saved delivery addresses.
            </LegalBullet>
            <LegalBullet>
              <strong className="font-bold text-ink">Order details</strong> — products purchased, delivery location, order value and order history.
            </LegalBullet>
            <LegalBullet>
              <strong className="font-bold text-ink">Payment details</strong> — card type, last four digits and transaction status. Full card numbers and CVV codes are processed by our payment partners and are never stored by YokaMart.
            </LegalBullet>
            <LegalBullet>
              <strong className="font-bold text-ink">Vendor and store details</strong> — if you sell through YokaMart or open a Yoka Store, we collect your store name, contact details, product listings and payout information.
            </LegalBullet>
            <LegalBullet>
              <strong className="font-bold text-ink">Device and usage data</strong> — browser type, device type, pages viewed and approximate location, used to keep the store secure and improve the experience.
            </LegalBullet>
          </LegalList>
        </LegalBlock>

        <LegalBlock title="2. How we use your information">
          <LegalList>
            <LegalBullet>To create and manage your YokaMart account and process your orders.</LegalBullet>
            <LegalBullet>To calculate the right delivery fee for your state and zone and to deliver your order.</LegalBullet>
            <LegalBullet>To process payments and issue refunds.</LegalBullet>
            <LegalBullet>To provide customer support and respond to your questions.</LegalBullet>
            <LegalBullet>To help vendors fulfil orders and manage their stores.</LegalBullet>
            <LegalBullet>To send order updates, and — only if you opt in — newsletter and Yoka Club messages.</LegalBullet>
            <LegalBullet>To detect fraud, secure our platform and meet our legal obligations.</LegalBullet>
          </LegalList>
        </LegalBlock>

        <LegalBlock title="3. How we share information">
          <LegalText>We do not sell your personal information. We share it only where needed to run YokaMart:</LegalText>
          <LegalList>
            <LegalBullet>
              <strong className="font-bold text-ink">Delivery partners</strong> — your name, delivery address and phone number, so your order can reach you.
            </LegalBullet>
            <LegalBullet>
              <strong className="font-bold text-ink">Payment providers</strong> — to securely authorise and settle payments and refunds.
            </LegalBullet>
            <LegalBullet>
              <strong className="font-bold text-ink">Vendors</strong> — where an item is fulfilled by a vendor, they receive only the order details needed to pack and ship it correctly.
            </LegalBullet>
            <LegalBullet>
              <strong className="font-bold text-ink">Professional advisers and authorities</strong> — where required by law, or to protect the rights and safety of YokaMart, our shoppers and our vendors.
            </LegalBullet>
          </LegalList>
        </LegalBlock>

        <LegalBlock title="4. Cookies and local storage">
          <LegalText>
            YokaMart uses a small amount of browser storage to keep your bag, favourites, chosen delivery location, currency and theme preferences
            on your device. These make the store work smoothly and stay out of the way. You can clear them at any time in your browser settings, but
            your bag and preferences will reset.
          </LegalText>
        </LegalBlock>

        <LegalBlock title="5. Data retention and security">
          <LegalText>
            We keep order and account records only for as long as needed to provide the service, resolve disputes and meet tax or accounting
            requirements. We use encryption in transit, access controls and careful vendor onboarding to protect your information. No online
            service can guarantee absolute security, so please use a strong, unique password for your YokaMart account.
          </LegalText>
        </LegalBlock>

        <LegalBlock title="6. Your rights and choices">
          <LegalList>
            <LegalBullet>Ask for a copy of the personal information we hold about you.</LegalBullet>
            <LegalBullet>Ask us to correct information that is inaccurate or incomplete.</LegalBullet>
            <LegalBullet>Ask us to delete your account and personal information, where we are not required to keep it by law.</LegalBullet>
            <LegalBullet>Unsubscribe from marketing emails at any time using the link in the email or your account settings.</LegalBullet>
            <LegalBullet>Object to or restrict certain uses of your information.</LegalBullet>
          </LegalList>
          <LegalText>
            To make a request, email{" "}
            <a href="mailto:privacy@yokomart.com" className={legalLinkClass}>
              privacy@yokomart.com
            </a>{" "}
            or reach us through our{" "}
            <Link href="/contact" className={legalLinkClass}>
              contact page
            </Link>
            . We aim to respond within 30 days.
          </LegalText>
        </LegalBlock>

        <LegalBlock title="7. Children's privacy">
          <LegalText>
            YokaMart is not directed at children under 13, and we do not knowingly collect personal information from them. If you believe a child
            has shared information with us, contact us and we will remove it.
          </LegalText>
        </LegalBlock>

        <LegalBlock title="8. Changes to this policy">
          <LegalText>
            We may update this policy as YokaMart grows. When we make important changes, we will update the date at the top of this page and — where
            appropriate — let you know by email or in your account.
          </LegalText>
        </LegalBlock>

        <LegalNote>
          <strong className="font-extrabold text-ink">In short:</strong> we collect what we need to sell, deliver and support your orders, we protect
          it carefully, and we never sell it. Questions?{" "}
          <Link href="/contact" className={legalLinkClass}>
            Talk to our team
          </Link>
          .
        </LegalNote>
      </LegalSection>

      {/* ============ RETURN POLICY ============ */}
      <LegalSection
        id="returns"
        icon={RotateCcw}
        eyebrow="Section 02"
        title="Return Policy"
        summary="Changed your mind? You have 30 days from delivery to return eligible items — and returns are free."
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: RefreshCw, label: "30 days", copy: "From the day your order arrives." },
            { icon: Package, label: "Free returns", copy: "Prepaid label for eligible items." },
            { icon: CreditCard, label: "5–10 days", copy: "Typical refund time after inspection." },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="rounded-[20px] bg-paper px-4 py-3.5">
                <span className="flex items-center gap-2 text-[11.5px] font-extrabold text-ink">
                  <Icon className="h-4 w-4 text-brand" />
                  {item.label}
                </span>
                <p className="mt-1 text-[10.5px] leading-relaxed font-medium text-muted">{item.copy}</p>
              </div>
            );
          })}
        </div>

        <LegalBlock title="1. The 30-day return window">
          <LegalText>
            You can return most items within <strong className="font-bold text-ink">30 calendar days</strong> of delivery. To be eligible, the item must
            be unused, unwashed and in the same condition you received it — with its original packaging, tags, manuals and included accessories.
          </LegalText>
        </LegalBlock>

        <LegalBlock title="2. Items that cannot be returned">
          <LegalText>For hygiene, safety and customisation reasons, a few things are not eligible for a change-of-mind return:</LegalText>
          <LegalList>
            <LegalBullet>Opened or used personal care, wellness and hygiene products.</LegalBullet>
            <LegalBullet>Gift cards, digital downloads and e-vouchers.</LegalBullet>
            <LegalBullet>Personalised, made-to-order or customised items.</LegalBullet>
            <LegalBullet>Items marked “final sale” at checkout.</LegalBullet>
            <LegalBullet>Items damaged through misuse, accident or normal wear and tear.</LegalBullet>
          </LegalList>
          <LegalText>This does not affect your rights if an item arrives faulty, damaged or not as described.</LegalText>
        </LegalBlock>

        <LegalBlock title="3. How to start a return">
          <LegalList>
            <LegalBullet>
              Sign in and open{" "}
              <Link href="/account?tab=orders" className={legalLinkClass}>
                Your orders
              </Link>{" "}
              in your account, or contact support with your order number.
            </LegalBullet>
            <LegalBullet>Tell us which item you are returning and why — it takes less than a minute.</LegalBullet>
            <LegalBullet>We will send a free return label and drop-off instructions to your email.</LegalBullet>
            <LegalBullet>Pack the item securely, attach the label and hand it to our courier partner within 7 days of receiving the label.</LegalBullet>
          </LegalList>
        </LegalBlock>

        <LegalBlock title="4. Refunds">
          <LegalText>
            Once your return arrives at our hub, we inspect it within 2 business days. Approved refunds are sent to your original payment method
            within <strong className="font-bold text-ink">5–10 business days</strong>; your bank may take a little longer to show the credit. Delivery
            fees are refunded in full if the item was faulty, damaged or incorrect. For change-of-mind returns, the original delivery fee is not
            refunded.
          </LegalText>
        </LegalBlock>

        <LegalBlock title="5. Exchanges and faulty items">
          <LegalText>
            If you received the wrong item, a damaged item or something that is not as described, contact us within 48 hours of delivery with a photo.
            We will arrange a free replacement, exchange or full refund — including delivery — as quickly as possible. For a different size or
            colour, start a return and place a new order so your preferred option is reserved right away.
          </LegalText>
        </LegalBlock>

        <LegalBlock title="6. Vendor-fulfilled items">
          <LegalText>
            Some items are uploaded and fulfilled by independent vendors selling through YokaMart, and others come from a vendor&apos;s own Yoka
            Store. The same 30-day return window applies. Where a vendor fulfils the order, they may contact you with return instructions; if
            anything goes wrong, YokaMart support will step in and make it right.
          </LegalText>
        </LegalBlock>

        <LegalNote>
          Nothing in this policy affects your statutory rights under Nigerian consumer protection law, including your right to a remedy for faulty or
          misdescribed goods.
        </LegalNote>
      </LegalSection>

      {/* ============ SHIPPING POLICY ============ */}
      <LegalSection
        id="shipping"
        icon={Truck}
        eyebrow="Section 03"
        title="Shipping Policy"
        summary="YokaMart delivers to all 36 states and the Federal Capital Territory, with clear zone-based pricing for standard and express delivery."
      >
        <LegalBlock title="1. Where we deliver">
          <LegalText>
            We deliver to every state in Nigeria, including the Federal Capital Territory (Abuja). Delivery fees are set by geopolitical zone — in
            line with Nigeria&apos;s INEC delimitation — and are shown at checkout as soon as you choose your delivery location. Fees are held in USD
            and converted to the currency selected in the store.
          </LegalText>
        </LegalBlock>

        <LegalBlock title="2. Delivery zones, fees and ETAs">
          <LegalText>
            Standard delivery uses your zone&apos;s standard fee. Express delivery is our fastest option and uses the zone&apos;s express fee. Pickup
            from the YokaMart Pickup Hub in Victoria Island, Lagos is always free.
          </LegalText>
          <div className="overflow-x-auto rounded-[20px] border border-line">
            <table className="w-full min-w-[680px] text-left text-[11.5px]">
              <thead className="bg-paper text-[9px] tracking-[0.12em] text-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-extrabold">Zone &amp; states</th>
                  <th className="px-3 py-3 font-extrabold">Standard</th>
                  <th className="px-3 py-3 font-extrabold">Express</th>
                  <th className="px-3 py-3 font-extrabold">Standard ETA</th>
                  <th className="px-3 py-3 font-extrabold">Express ETA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {zoneRows.map((zone) => (
                  <tr key={zone.id} className="align-top">
                    <td className="px-4 py-3">
                      <span className="block font-extrabold text-ink">{zone.name}</span>
                      <span className="mt-0.5 block text-[10px] leading-relaxed font-medium text-muted">
                        {zone.states.join(", ")}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-extrabold whitespace-nowrap text-ink tabular-nums">
                      ${zone.standardFee.toFixed(2)}
                    </td>
                    <td className="px-3 py-3 font-extrabold whitespace-nowrap text-ink tabular-nums">
                      ${zone.expressFee.toFixed(2)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap font-semibold text-ink-soft">{zone.eta}</td>
                    <td className="px-3 py-3 whitespace-nowrap font-semibold text-ink-soft">{zone.expressEta}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[10.5px] leading-relaxed font-medium text-muted">
            Base fees shown in USD; the exact amount in your selected currency is confirmed at checkout. ETAs are estimates and count business days
            (Monday–Friday, excluding public holidays).
          </p>
        </LegalBlock>

        <LegalBlock title="3. Order processing">
          <LegalText>
            Orders placed before <strong className="font-bold text-ink">2:00pm WAT</strong> on a business day are processed the same day. Orders
            placed after 2:00pm WAT, on weekends or on public holidays are processed the next business day. You will receive a confirmation email as
            soon as your order is placed, and a dispatch email with tracking details once it leaves our hub.
          </LegalText>
        </LegalBlock>

        <LegalBlock title="4. Tracking your order">
          <LegalText>
            Once your order is dispatched, you can follow it from{" "}
            <Link href="/account?tab=orders" className={legalLinkClass}>
              Your orders
            </Link>{" "}
            or the{" "}
            <Link href="/orders" className={legalLinkClass}>
              Track your order
            </Link>{" "}
            page. Tracking updates can take up to 24 hours to appear after dispatch.
          </LegalText>
        </LegalBlock>

        <LegalBlock title="5. Pickup point">
          <LegalText>
            Choose <strong className="font-bold text-ink">Pickup point</strong> at checkout to collect from the YokaMart Pickup Hub, Victoria Island,
            Lagos. Pickup is free, and orders are usually ready in about 2 hours during business hours. Bring your order number and a valid ID.
          </LegalText>
        </LegalBlock>

        <LegalBlock title="6. Vendor-fulfilled and split orders">
          <LegalText>
            If your bag includes items sold by independent vendors through YokaMart — or from a vendor&apos;s own Yoka Store — those items may ship
            separately and arrive in more than one parcel. You will only be charged one delivery fee per zone for standard or express delivery, as
            shown at checkout. Vendor-fulfilled items follow the same delivery windows unless a different estimate is shown on the product page.
          </LegalText>
        </LegalBlock>

        <LegalBlock title="7. Failed deliveries and address changes">
          <LegalText>
            Please make sure your delivery address and phone number are correct at checkout. If a courier cannot reach you, they will try again or
            contact you to reschedule. Repeated failed delivery attempts or an incorrect address may result in the order being returned to us; in that
            case a re-delivery fee may apply. To change an address, contact us as soon as possible — we can usually update it before dispatch.
          </LegalText>
        </LegalBlock>

        <LegalBlock title="8. International orders">
          <LegalText>
            Our checkout currently supports delivery within Nigeria. If you are outside Nigeria and would like to order, contact our support team and
            we will let you know what is possible for your location.
          </LegalText>
        </LegalBlock>

        <LegalNote>
          <strong className="font-extrabold text-ink">Need help with an order?</strong> Our team is here 7 days a week, 8am–10pm WAT.{" "}
          <Link href="/contact" className={legalLinkClass}>
            Contact support
          </Link>{" "}
          and we will sort it out.
        </LegalNote>
      </LegalSection>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-line bg-white px-5 py-4">
        <div className="flex items-center gap-2.5">
          <FileText className="h-4 w-4 text-brand" />
          <p className="text-[12px] font-bold text-ink-soft">Looking for the rules for using YokaMart?</p>
        </div>
        <Link
          href="/terms"
          className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[11px] font-extrabold text-white transition hover:bg-brand"
        >
          Read Terms &amp; Conditions
        </Link>
      </div>
    </LegalPageShell>
  );
}
