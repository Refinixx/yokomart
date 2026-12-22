"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CircleHelp,
  CreditCard,
  Gift,
  LoaderCircle,
  Lock,
  MapPin,
  Minus,
  Pencil,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  User,
  X,
  Zap,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { useStoreTracking } from "@/components/providers/StoreTrackingProvider";
import ProgressSteps from "@/components/store/ProgressSteps";
import { cn, money } from "@/lib/format";
import { currentTimeLabel, triggerEmail } from "@/lib/email-trigger";
import { getStateByCode } from "@/lib/nigeria";
import DeliveryLocationSelect from "@/components/store/DeliveryLocationSelect";

import { useCurrency } from "@/lib/use-currency";
import { imageForColor } from "@/lib/products";
type DeliveryOption = "standard" | "express" | "pickup";
type PaymentMethod = "paypal" | "card" | "bnpl" | "cod";

interface PlacedItem {
  productId?: string;
  name: string;
  image: string;
  meta: string;
  qty: number;
  price: number;
}

interface PlacedOrder {
  id: string;
  total: number;
  delivery: DeliveryOption;
  itemCount: number;
  items: PlacedItem[];
  customerName: string;
  email: string;
  addressLine: string;
  deliveryLabel: string;
  etaLabel: string;
  stateName: string;
  zoneName: string;
}

interface CustomerForm {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  apartment: string;
  city: string;
  region: string;
  postal: string;
  country: string;
}

const EMPTY_CUSTOMER: CustomerForm = {
  email: "",
  firstName: "",
  lastName: "",
  phone: "",
  address: "",
  apartment: "",
  city: "",
  region: "",
  postal: "",
  country: "Nigeria",
};

const STEPS = ["Shipping", "Payment", "Summary", "Confirmation"] as const;
const STEP_ITEMS = STEPS.map((label) => ({ label }));

export default function CheckoutFlow() {
  useCurrency();
  const tracking = useStoreTracking();
  const {
    settings,
    deliverySettings,
    detailedCart,
    cartCount,
    subtotal,
    compareTotal,
    discount,
    tax,
    deliveryStandard,
    deliveryExpress,
    deliveryState,
    deliveryStateName,
    deliveryZone,
    setDeliveryState,
    promo,
    promoRate,
    applyPromo,
    removePromo,
    updateQty,
    removeLine,
    clearCart,
    pushToast,
  } = useStore();

  const enabledPaymentMethods = (["card", "paypal", "bnpl", "cod"] as PaymentMethod[]).filter((method) => {
    if (method === "card") return settings.payments.cards;
    if (method === "paypal") return settings.payments.wallets;
    if (method === "bnpl") return settings.payments.bnpl;
    return settings.payments.cod;
  });
  const [step, setStep] = useState(0);
  const [delivery, setDelivery] = useState<DeliveryOption>("standard");
  const [payment, setPayment] = useState<PaymentMethod>(() => enabledPaymentMethods[0] ?? "card");
  const activePayment: PaymentMethod = enabledPaymentMethods.includes(payment)
    ? payment
    : (enabledPaymentMethods[0] ?? "card");
  const [card, setCard] = useState({ number: "", expiry: "", cvc: "", name: "" });
  const [customer, setCustomer] = useState<CustomerForm>(EMPTY_CUSTOMER);
  const [saveInfo, setSaveInfo] = useState(true);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [promoInput, setPromoInput] = useState("");
  const [promoError, setPromoError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const shippingCost =
    delivery === "pickup" ? 0 : delivery === "express" ? deliveryExpress : deliveryStandard;
  const orderTotal = Math.max(0, subtotal - discount + tax + shippingCost);
  const savings = Math.max(0, compareTotal - subtotal);
  const shippingLabel =
    delivery === "pickup"
      ? "Pickup point"
      : `${delivery === "express" ? "Express delivery" : "Standard delivery"} · ${getStateByCode(deliveryState).name}`;
  const deliveryLabel =
    delivery === "pickup"
      ? "Pickup point (Lagos)"
      : `${delivery === "express" ? "Express delivery" : "Standard delivery"} · ${deliveryZone.name} zone`;
  const orderPrefix = settings.store.orderPrefix?.trim() || "YM-";
  const pickupEnabled = deliverySettings.pickupEnabled !== false;
  const pickupReady = deliverySettings.pickupReady || "Ready in about 2 hours";
  const pickupAddress = deliverySettings.pickupAddress || "YokaMart Pickup Hub, Victoria Island, Lagos";
  const deliveryOptions: { id: DeliveryOption; icon: typeof Truck; title: string; desc: string; price: string }[] = [
    { id: "standard", icon: Truck, title: "Standard delivery", desc: `${deliveryZone.name} zone · ${deliveryZone.eta} · tracked`, price: deliveryStandard === 0 ? "Free" : money(deliveryStandard) },
    { id: "express", icon: Zap, title: "Express delivery", desc: `${deliveryZone.name} zone · ${deliveryZone.expressEta} · priority handling`, price: deliveryExpress === 0 ? "Free" : money(deliveryExpress) },
    ...(pickupEnabled ? [{ id: "pickup" as const, icon: Store, title: "Pickup point", desc: `${pickupReady} · ${pickupAddress}`, price: "Free" }] : []),
  ];
  const etaLabel =
    delivery === "pickup"
      ? pickupReady
      : delivery === "express"
        ? `Arrives in ${deliveryZone.expressEta}`
        : `Arrives in ${deliveryZone.eta}`;

  const handlePromo = (event: React.FormEvent) => {
    event.preventDefault();
    const result = applyPromo(promoInput);
    if (result.ok) {
      setPromoInput("");
      setPromoError("");
    } else {
      setPromoError(result.message);
    }
  };

  const updateCustomer = (key: keyof CustomerForm, value: string) => {
    setCustomer((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => { const next = { ...current }; delete next[key]; return next; });
  };

  const fillDemoCustomer = () => {
    setDeliveryState("LA");
    setCustomer({
      email: "alex.morgan@example.com",
      firstName: "Alex",
      lastName: "Morgan",
      phone: "+234 801 555 0142",
      address: "14 Adeola Odeku Street",
      apartment: "Suite 3B",
      city: "Lagos",
      region: "Lagos",
      postal: "101233",
      country: "Nigeria",
    });
    setErrors({});
  };

  const validateShipping = () => {
    const next: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())) next.email = "Enter a valid email address.";
    if (!customer.firstName.trim()) next.firstName = "First name is required.";
    if (!customer.lastName.trim()) next.lastName = "Last name is required.";
    if (!customer.address.trim()) next.address = "Street address is required.";
    if (!customer.city.trim()) next.city = "City is required.";
    if (!customer.region.trim()) next.region = "State / region is required.";
    if (!customer.postal.trim()) next.postal = "Postal code is required.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validatePayment = () => {
    const next: Record<string, string> = {};
    if (activePayment === "card") {
      if (card.number.replace(/\D/g, "").length < 15) next.cardNumber = "Enter a valid card number.";
      if (!/^\d{2}\s?\/\s?\d{2,4}$/.test(card.expiry.trim())) next.cardExpiry = "Use MM / YY or MM / YYYY.";
      if (!/^\d{3,4}$/.test(card.cvc)) next.cardCvc = "Enter the 3 or 4 digit code.";
      if (!card.name.trim()) next.cardName = "Enter the name on your card.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const continueToPayment = () => {
    if (!validateShipping()) return;
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const continueToSummary = () => {
    if (!validatePayment()) return;
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const pay = () => {
    if (!termsAccepted) {
      setTermsError(true);
      pushToast(
        "Accept the terms to continue",
        "Please tick the box agreeing to the Terms & Conditions and Privacy & Legal page.",
        "error",
      );
      return;
    }
    const addressLine =
      delivery === "pickup"
        ? pickupAddress
        : `${customer.address}${customer.apartment ? `, ${customer.apartment}` : ""}, ${customer.city}, ${customer.region} ${customer.postal}, ${customer.country}`;
    const snapshot: PlacedOrder = {
      id: `${orderPrefix}${48310 + Math.floor(Math.random() * 580)}`,
      total: orderTotal,
      delivery,
      itemCount: cartCount,
      customerName: `${customer.firstName} ${customer.lastName}`.trim(),
      email: customer.email,
      addressLine,
      deliveryLabel,
      etaLabel,
      stateName: deliveryStateName,
      zoneName: deliveryZone.name,
      items: detailedCart.map((line) => ({
        productId: line.product.id,
        name: line.product.name,
        image: imageForColor(line.product, line.color),
        meta: [line.color, line.size].filter(Boolean).join(" · ") || line.product.category,
        qty: line.quantity,
        price: line.product.price,
      })),
    };

    setProcessing(true);
    timerRef.current = window.setTimeout(() => {
      setPlaced(snapshot);
      setProcessing(false);
      clearCart();
      // Live order + sale alert pipeline (API → repository → push/email alert feed).
      void tracking?.trackOrderPaid({
        orderId: snapshot.id,
        totalAmount: snapshot.total,
        customerEmail: snapshot.email,
        customerName: snapshot.customerName,
        items: snapshot.items.map((item) => ({
          productId: item.productId,
          name: item.name,
          quantity: item.qty,
          unitPrice: item.price,
        })),
      });
      const origin = window.location.origin;
      const emailItems = snapshot.items.map((item) => ({
        productId: item.productId,
        name: item.name,
        meta: item.meta,
        quantity: item.qty,
        unitPrice: item.price,
      }));
      const paymentLabel =
        activePayment === "card"
          ? `Card ending ${card.number.replace(/\D/g, "").slice(-4) || "0000"}`
          : activePayment === "paypal"
            ? "PayPal"
            : activePayment === "bnpl"
              ? "Buy Now, Pay Later"
              : "Cash on Delivery";
      const orderVars = {
        appUrl: origin,
        firstName: snapshot.customerName.split(/\s+/)[0] || "there",
        customerName: snapshot.customerName,
        email: snapshot.email,
        orderNumber: snapshot.id,
        orderDate: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        time: currentTimeLabel(),
        orderTotal: snapshot.total,
        subtotal,
        discount,
        tax,
        shipping: shippingCost,
        shippingLabel: delivery === "pickup" ? "Pickup" : delivery === "express" ? "Express delivery" : "Delivery",
        total: snapshot.total,
        items: emailItems,
        paymentMethod: paymentLabel,
        deliveryMethod: snapshot.deliveryLabel,
        deliveryAddress: snapshot.addressLine,
        orderUrl: `${origin}/orders`,
        trackUrl: `${origin}/orders?tracking=${encodeURIComponent(snapshot.id)}`,
      };
      triggerEmail("order_confirmation", snapshot.email, {
        toName: snapshot.customerName,
        storeId: tracking?.storeId || "store_main",
        vars: orderVars,
        source: "checkout-paid",
      });
      if (activePayment === "cod") {
        triggerEmail("payment_pending", snapshot.email, {
          toName: snapshot.customerName,
          storeId: tracking?.storeId || "store_main",
          vars: { ...orderVars, paymentReference: `COD-${snapshot.id}`, paymentMethod: "Cash on Delivery" },
          source: "checkout-cod",
        });
      } else {
        triggerEmail("payment_receipt", snapshot.email, {
          toName: snapshot.customerName,
          storeId: tracking?.storeId || "store_main",
          vars: { ...orderVars, transactionId: `TXN-${snapshot.id}`, paymentMethod: paymentLabel },
          source: "checkout-paid",
        });
      }
      pushToast("Payment successful", `Order #${snapshot.id} is confirmed and being prepared.`, "success");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 1500);
  };

  /* ---------- Confirmation ---------- */
  if (placed) {
    return (
      <div className="px-4 pt-5 pb-12 md:px-6 md:pt-7 xl:px-8">
        <div className="mx-auto max-w-[1180px] rounded-[32px] bg-[#f1f3fa] px-4 py-7 md:px-8 md:py-9">
          <div className="w-full rounded-[22px] border border-white/90 bg-white/85 px-4 py-4 backdrop-blur sm:px-8">
            <ProgressSteps steps={STEP_ITEMS} current={3} />
          </div>
          <div className="animate-rise-in mx-auto mt-7 max-w-2xl rounded-[26px] bg-white p-6 text-center shadow-[0_22px_50px_-38px_rgba(35,45,110,0.45)] md:p-9">
            <span className="relative mx-auto flex h-18 w-18 items-center justify-center">
              <span className="animate-success-ring absolute inset-0 rounded-full bg-brand-soft/35" />
              <span className="animate-success-ring absolute inset-0 rounded-full bg-brand-soft/25 [animation-delay:700ms]" />
              <span className="animate-success-pop relative flex h-18 w-18 items-center justify-center rounded-full gradient-brand text-white shadow-[0_22px_40px_-16px_rgba(82,46,145,0.55)] ring-4 ring-white">
                <Check className="animate-check-draw h-8 w-8" strokeWidth={3.2} />
              </span>
            </span>
            <span className="eyebrow-pill mx-auto mt-5">Confirmation</span>
            <h1 className="mt-2 text-[28px] leading-[1.05] font-extrabold tracking-[-0.04em] text-ink md:text-[34px]">
              Payment successful.{" "}
              <span className="font-serif font-normal text-brand italic">Your order is confirmed.</span>
            </h1>
            <p className="mx-auto mt-3 max-w-md text-[13px] leading-relaxed text-muted">
              Order <span className="font-extrabold text-ink">#{placed.id}</span> is being packed with care in
              Brooklyn. {settings.woo.accountCreation ? "Your receipt has been saved to your account." : "Your receipt has been sent to your email."}
            </p>

            <div className="mt-6 grid gap-2.5 sm:grid-cols-3">
              {[
                { label: "Order number", value: `#${placed.id}` },
                { label: "Total paid", value: money(placed.total) },
                { label: "Delivery", value: placed.etaLabel },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl bg-[#f5f6fb] px-3 py-3.5">
                  <p className="text-[9.5px] font-extrabold tracking-[0.12em] text-muted uppercase">{item.label}</p>
                  <p className="mt-1 text-[12.5px] font-extrabold text-ink">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-[20px] border border-line p-4 text-left">
              <p className="inline-flex items-center gap-2 text-xs font-extrabold text-ink">
                <Package className="h-4 w-4 text-brand" />
                {placed.itemCount} {placed.itemCount === 1 ? "item" : "items"} in this order
              </p>
              <div className="mt-3.5 space-y-3">
                {placed.items.map((item) => (
                  <div key={`${item.name}-${item.meta}`} className="flex items-center gap-3">
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-mist">
                      <Image src={item.image} alt={item.name} fill sizes="48px" className="object-cover" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-extrabold text-ink">{item.name}</p>
                      <p className="mt-0.5 truncate text-[10.5px] font-semibold text-muted">
                        {item.meta} · Qty {item.qty}
                      </p>
                    </div>
                    <span className="text-xs font-extrabold text-ink">{money(item.price * item.qty)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 grid gap-3 text-left sm:grid-cols-2">
              <div className="rounded-[18px] bg-[#f5f6fb] p-4">
                <p className="text-[9.5px] font-extrabold tracking-[0.12em] text-muted uppercase">Customer</p>
                <p className="mt-1 text-[12.5px] font-extrabold text-ink">{placed.customerName}</p>
                <p className="mt-0.5 text-[11px] font-semibold text-muted">{placed.email}</p>
              </div>
              <div className="rounded-[18px] bg-[#f5f6fb] p-4">
                <p className="text-[9.5px] font-extrabold tracking-[0.12em] text-muted uppercase">Shipping to</p>
                <p className="mt-1 text-[11.5px] leading-relaxed font-semibold text-ink-soft">{placed.addressLine}</p>
                <p className="mt-1 text-[10.5px] font-semibold text-brand-deep">{placed.deliveryLabel} · {placed.stateName}</p>
              </div>
            </div>

            <div className="mt-6 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
              <Link
                href="/orders"
                className="btn-solid inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold text-white shadow-[0_16px_30px_-14px_rgba(70,60,230,0.85)] transition hover:brightness-105 sm:w-auto"
              >
                <Truck className="h-4 w-4" />
                Track your order
              </Link>
              <Link
                href="/shop"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-ink/10 bg-white px-6 py-3.5 text-sm font-bold text-ink transition hover:border-brand/30 hover:text-brand sm:w-auto"
              >
                Continue shopping
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (detailedCart.length === 0) {
    return (
      <div className="flex flex-col items-center px-4 pt-10 pb-16 text-center md:pt-16">
        <span className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-lilac text-brand">
          <ShoppingBag className="h-8 w-8" />
        </span>
        <h1 className="mt-5 text-[28px] font-extrabold tracking-[-0.03em] text-ink">Your bag is empty</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
          Add a few good things to your bag and checkout will be waiting right here.
        </p>
        <Link
          href="/shop"
          className="btn-solid mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold text-white shadow-[0_16px_30px_-14px_rgba(70,60,230,0.85)]"
        >
          Browse the store
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="px-4 pt-5 pb-12 md:px-6 md:pt-7 xl:px-8">
      <div className="mx-auto max-w-[1220px]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2 text-xs font-extrabold tracking-[-0.01em] text-ink">
            <span className="gradient-brand flex h-7 w-7 items-center justify-center rounded-lg text-white">
              <Lock className="h-3.5 w-3.5" />
            </span>
            Secure checkout
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-brand" />
            Encrypted payment · Free returns for 30 days
          </span>
        </div>

        <div className="rounded-[32px] bg-[#f1f3fa] px-4 py-6 md:px-8 md:py-9">
          <div className="w-full rounded-[22px] border border-white/90 bg-white/85 px-4 py-4 backdrop-blur sm:px-8">
            <ProgressSteps steps={STEP_ITEMS} current={step} onStepClick={(index) => { if (index < step) setStep(index); }} />
          </div>

          <div className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px] xl:gap-6">
            {/* Left column */}
            <div>
              {step === 0 ? (
                <div className="animate-fade-in rounded-[24px] bg-white p-5 shadow-[0_22px_50px_-40px_rgba(35,45,110,0.4)] md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                    <div className="flex items-center gap-2.5">
                      <User className="h-5 w-5 text-brand" />
                      <h2 className="text-[17px] font-bold tracking-[-0.01em] text-ink">Customer & shipping information</h2>
                    </div>
                    <button type="button" onClick={fillDemoCustomer} className="inline-flex items-center gap-1.5 rounded-full bg-lilac px-3.5 py-2 text-[10.5px] font-extrabold text-brand-deep transition-colors duration-200 hover:bg-[#e5ddfc]">
                      <Sparkles className="h-3.5 w-3.5" />
                      Use demo details
                    </button>
                  </div>

                  {!settings.woo.guestCheckout ? (
                    <p className="mt-4 rounded-xl bg-lilac/50 px-3.5 py-2.5 text-[11.5px] font-semibold text-brand-deep">
                      Account checkout is required for this store — you&apos;ll be asked to sign in before placing your order.
                    </p>
                  ) : null}

                  <div className="mt-5">
                    <p className="text-[10.5px] font-extrabold tracking-[0.14em] text-muted uppercase">Customer information</p>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <CheckoutField label="Email address" className="sm:col-span-2" value={customer.email} onChange={(value) => updateCustomer("email", value)} placeholder="you@example.com" error={errors.email} inputMode="email" autoComplete="email" />
                      <CheckoutField label="First name" value={customer.firstName} onChange={(value) => updateCustomer("firstName", value)} placeholder="Alex" error={errors.firstName} autoComplete="given-name" />
                      <CheckoutField label="Last name" value={customer.lastName} onChange={(value) => updateCustomer("lastName", value)} placeholder="Morgan" error={errors.lastName} autoComplete="family-name" />
                      <CheckoutField label="Phone (optional)" className="sm:col-span-2" value={customer.phone} onChange={(value) => updateCustomer("phone", value)} placeholder="(718) 555-0142" inputMode="tel" autoComplete="tel" />
                    </div>
                  </div>

                  <div className="mt-5 border-t border-line pt-5">
                    <p className="text-[10.5px] font-extrabold tracking-[0.14em] text-muted uppercase">Shipping address</p>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <CheckoutField label="Street address" className="sm:col-span-2" value={customer.address} onChange={(value) => updateCustomer("address", value)} placeholder="14 Adeola Odeku Street" error={errors.address} autoComplete="street-address" />
                      <CheckoutField label="Apartment, suite, etc. (optional)" className="sm:col-span-2" value={customer.apartment} onChange={(value) => updateCustomer("apartment", value)} placeholder="Suite 3B" autoComplete="address-line2" />
                      <CheckoutField label="City" value={customer.city} onChange={(value) => updateCustomer("city", value)} placeholder="Lagos" error={errors.city} autoComplete="address-level2" />
                      <div className="grid grid-cols-2 gap-3">
                        <CheckoutField label="State / region" value={customer.region} onChange={(value) => updateCustomer("region", value)} placeholder="Lagos" error={errors.region} autoComplete="address-level1" />
                        <CheckoutField label="ZIP / postal code" value={customer.postal} onChange={(value) => updateCustomer("postal", value)} placeholder="101233" error={errors.postal} autoComplete="postal-code" />
                      </div>
                      <div className="sm:col-span-2">
                        <DeliveryLocationSelect
                          id="checkout-delivery-state"
                          label="Delivery location — Nigeria (INEC zone pricing)"
                          value={deliveryState}
                          onChange={(code) => {
                            setDeliveryState(code);
                            updateCustomer("region", getStateByCode(code).name);
                            if (!customer.country || customer.country === "United States") updateCustomer("country", "Nigeria");
                          }}
                        />
                        <span className="mt-1.5 block text-[10.5px] leading-relaxed font-medium text-muted">
                          {deliveryStateName} · {deliveryZone.name} zone — standard {deliveryStandard === 0 ? "free" : money(deliveryStandard)} · express {deliveryExpress === 0 ? "free" : money(deliveryExpress)}
                        </span>
                      </div>
                      <label className="sm:col-span-2">
                        <span className="field-label">Country</span>
                        <select value={customer.country} onChange={(event) => updateCustomer("country", event.target.value)} className="field !rounded-xl !py-3 !text-[13px]">
                          {["Nigeria", "Ghana", "Kenya", "South Africa", "United States", "United Kingdom", "Canada", "France", "Germany", "Japan", "Australia"].map((country) => <option key={country}>{country}</option>)}
                        </select>
                      </label>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-line pt-5">
                    <p className="text-[10.5px] font-extrabold tracking-[0.14em] text-muted uppercase">Delivery method</p>
                    <div className="mt-3 space-y-2.5">
                      {deliveryOptions.map((option) => {
                        const active = delivery === option.id;
                        const Icon = option.icon;
                        return (
                          <button key={option.id} type="button" onClick={() => setDelivery(option.id)} aria-pressed={active} className={cn("flex w-full items-center gap-3.5 rounded-2xl border p-4 text-left transition-colors duration-200", active ? "border-brand bg-lilac/45" : "border-line bg-white hover:border-brand/30 hover:bg-[#faf8ff]")}>
                            <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors duration-200", active ? "bg-brand text-white" : "bg-paper text-ink-soft")}><Icon className="h-[18px] w-[18px]" /></span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[13.5px] font-extrabold text-ink">{option.title}</span>
                              <span className="mt-0.5 block text-[11.5px] font-medium text-muted">{option.desc}</span>
                            </span>
                            <span className="flex items-center gap-3">
                              <span className="text-sm font-extrabold text-ink">{option.price}</span>
                              <span className={cn("flex h-[18px] w-[18px] items-center justify-center rounded-full border-2", active ? "border-brand bg-brand" : "border-ink/15 bg-white")}>{active ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button type="button" onClick={continueToPayment} className="btn-solid mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold text-white shadow-[0_10px_24px_-16px_rgba(35,25,80,0.45)]">
                    Continue to payment
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[10.5px] font-medium text-muted">
                    <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                    Your details are encrypted and only used to fulfil this order.
                  </p>
                </div>
              ) : null}

              {step === 1 ? (
                <div className="animate-fade-in rounded-[24px] bg-white p-5 shadow-[0_22px_50px_-40px_rgba(35,45,110,0.4)] md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                    <div className="flex items-center gap-2.5">
                      <CreditCard className="h-5 w-5 text-brand" />
                      <h2 className="text-[17px] font-bold tracking-[-0.01em] text-ink">Select Payment Option</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(0)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted transition hover:text-brand"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back to shipping
                    </button>
                  </div>

                  <div className="mt-4 space-y-3">
                    {settings.payments.wallets ? (
                    <>
                    {/* PayPal */}
                    <PaymentRow
                      active={activePayment === "paypal"}
                      onClick={() => {
                        setPayment("paypal");
                        setErrors({});
                      }}
                      label="PayPal"
                      right={
                        <span className="text-[15px] leading-none font-extrabold tracking-[-0.04em] italic">
                          <span className="text-[#003087]">Pay</span>
                          <span className="text-[#009cde]">Pal</span>
                        </span>
                      }
                    >
                      <p className="mt-3 rounded-xl bg-[#f5f7fc] px-3.5 py-2.5 text-[11.5px] leading-relaxed font-medium text-muted">
                        You&apos;ll approve this payment in PayPal. In this demo, approval is simulated and no real
                        charge is made.
                      </p>
                    </PaymentRow>
                    </>
                    ) : null}

                    {settings.payments.cards ? (
                    <>
                    {/* Credit card */}
                    <div
                      className={cn(
                        "rounded-2xl border p-4 transition",
                        activePayment === "card"
                          ? "border-brand bg-white"
                          : "border-line bg-white hover:border-brand/30",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setPayment("card")}
                        className="flex w-full items-center justify-between gap-3 text-left"
                        aria-pressed={activePayment === "card"}
                      >
                        <span className="flex items-center gap-2.5">
                          <span
                            className={cn(
                              "flex h-[18px] w-[18px] items-center justify-center rounded-full border-2",
                              activePayment === "card" ? "border-brand bg-brand" : "border-ink/20 bg-white",
                            )}
                          >
                            {activePayment === "card" ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                          </span>
                          <span className="text-[13.5px] font-bold text-ink">Credit Card</span>
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="rounded-md border border-line bg-white px-2 py-1 text-[10px] leading-none font-black tracking-tight text-[#1a1f71] italic">
                            VISA
                          </span>
                          <span className="flex h-6 w-9 items-center justify-center rounded-md border border-line bg-white">
                            <span className="relative flex items-center">
                              <span className="h-3.5 w-3.5 rounded-full bg-[#eb001b]" />
                              <span className="-ml-1.5 h-3.5 w-3.5 rounded-full bg-[#f79e1b] mix-blend-multiply" />
                            </span>
                          </span>
                          <span className="rounded-md bg-[#1f72cd] px-1.5 py-1 text-[8px] leading-none font-black tracking-tight text-white">
                            AMEX
                          </span>
                          <span className="rounded-md border border-line bg-[#f5f7fc] px-1.5 py-1 text-[10px] font-bold text-muted">
                            +4
                          </span>
                        </span>
                      </button>

                      {activePayment === "card" ? (
                        <div className="mt-4 border-t border-line pt-4">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <CheckoutField
                              label="Card Number"
                              className="sm:col-span-2"
                              value={card.number}
                              onChange={(value) => {
                                const digits = value.replace(/\D/g, "").slice(0, 16);
                                setCard((current) => ({
                                  ...current,
                                  number: digits.replace(/(\d{4})(?=\d)/g, "$1 "),
                                }));
                                if (errors.cardNumber) setErrors((current) => ({ ...current, cardNumber: "" }));
                              }}
                              placeholder="0000 0000 0000 0000"
                              error={errors.cardNumber}
                              icon={
                                <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true">
                                  <rect x="2" y="4.5" width="16" height="11" rx="2.2" stroke="currentColor" strokeWidth="1.5" />
                                  <path d="M2 8h16" stroke="currentColor" strokeWidth="1.5" />
                                </svg>
                              }
                              inputMode="numeric"
                              autoComplete="cc-number"
                            />
                            <CheckoutField
                              label="Expiry Date"
                              value={card.expiry}
                              onChange={(value) => {
                                const digits = value.replace(/\D/g, "").slice(0, 6);
                                let formatted = digits;
                                if (digits.length > 2) {
                                  formatted = `${digits.slice(0, 2)} / ${digits.slice(2)}`;
                                }
                                setCard((current) => ({ ...current, expiry: formatted }));
                                if (errors.cardExpiry) setErrors((current) => ({ ...current, cardExpiry: "" }));
                              }}
                              placeholder="MM / YYYY"
                              error={errors.cardExpiry}
                              inputMode="numeric"
                              autoComplete="cc-exp"
                            />
                            <CheckoutField
                              label="CVV/CVC"
                              value={card.cvc}
                              onChange={(value) => {
                                setCard((current) => ({ ...current, cvc: value.replace(/\D/g, "").slice(0, 4) }));
                                if (errors.cardCvc) setErrors((current) => ({ ...current, cardCvc: "" }));
                              }}
                              placeholder="•••"
                              error={errors.cardCvc}
                              inputMode="numeric"
                              autoComplete="cc-csc"
                              icon={
                                <span title="3-digit security code on the back of your card" className="cursor-help">
                                  <CircleHelp className="h-4 w-4" />
                                </span>
                              }
                            />
                            <CheckoutField
                              label="Cardholder Name"
                              className="sm:col-span-2"
                              value={card.name}
                              onChange={(value) => {
                                setCard((current) => ({ ...current, name: value }));
                                if (errors.cardName) setErrors((current) => ({ ...current, cardName: "" }));
                              }}
                              placeholder="Name as it appears on your card"
                              error={errors.cardName}
                              autoComplete="cc-name"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setCard({ number: "4242 4242 4242 4242", expiry: "12 / 29", cvc: "123", name: "Alex Morgan" });
                              setErrors({});
                              pushToast("Demo card filled", "Ready to pay — no real charge will be made.", "info");
                            }}
                            className="mt-3 inline-flex items-center gap-1.5 text-[10.5px] font-extrabold text-brand transition hover:text-brand-deep"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            Fill demo card details
                          </button>
                        </div>
                      ) : null}
                    </div>
                    </>
                    ) : null}

                    {settings.payments.bnpl ? (
                    <>
                    {/* BNPL */}
                    <PaymentRow
                      active={activePayment === "bnpl"}
                      onClick={() => {
                        setPayment("bnpl");
                        setErrors({});
                      }}
                      label="Buy Now, Pay Later"
                      right={
                        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-white">
                          <span className="grid grid-cols-2 gap-[2px]">
                            <span className="h-2 w-2 rounded-full bg-[#38bdf8]" />
                            <span className="h-2 w-2 rounded-full bg-[#22c55e]" />
                            <span className="h-2 w-2 rounded-full bg-[#f59e0b]" />
                            <span className="h-2 w-2 rounded-full bg-[#ec4899]" />
                          </span>
                        </span>
                      }
                    >
                      <p className="mt-3 rounded-xl bg-[#f5f7fc] px-3.5 py-2.5 text-[11.5px] leading-relaxed font-medium text-muted">
                        4 interest-free payments of{" "}
                        <span className="font-extrabold text-ink">{money(orderTotal / 4)}</span>, no impact on
                        your credit score. Simulated in this demo.
                      </p>
                    </PaymentRow>
                    </>
                    ) : null}

                    {settings.payments.cod ? (
                    <>
                    {/* COD */}
                    <PaymentRow
                      active={activePayment === "cod"}
                      onClick={() => {
                        setPayment("cod");
                        setErrors({});
                      }}
                      label="Cash on Delivery"
                      right={
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-lilac text-brand-deep">
                          <Banknote className="h-4 w-4" />
                        </span>
                      }
                    >
                      <p className="mt-3 rounded-xl bg-[#f5f7fc] px-3.5 py-2.5 text-[11.5px] leading-relaxed font-medium text-muted">
                        Pay in cash when your order arrives. Please have{" "}
                        <span className="font-extrabold text-ink">{money(orderTotal)}</span> ready for the courier.
                      </p>
                    </PaymentRow>
                    </>
                    ) : null}
                    {enabledPaymentMethods.length === 0 ? (
                      <p className="rounded-2xl bg-paper px-4 py-3.5 text-[11.5px] font-semibold text-muted">No payment methods are currently enabled. Turn on at least one option in Merchant Studio → Settings → Payments.</p>
                    ) : null}
                  </div>

                  {settings.woo.accountCreation ? (
                  <label className="mt-4 flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={saveInfo}
                      onChange={(event) => setSaveInfo(event.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-brand"
                    />
                    <span className="text-[11.5px] leading-relaxed font-medium text-ink-soft">
                      Save my information for a faster checkout next time
                      <span className="block text-[10.5px] font-medium text-muted">
                        Payment details are encrypted and never stored on our servers.
                      </span>
                    </span>
                  </label>
                  ) : null}

                  <button
                    type="button"
                    onClick={continueToSummary}
                    className="btn-solid mt-4 flex h-[54px] w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold text-white shadow-[0_12px_28px_-16px_rgba(35,25,80,0.48)]"
                  >
                    Continue to summary
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[10.5px] font-medium text-muted">
                    <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                    UI demo — no real payment is taken. 30-day money-back guarantee.
                  </p>
                </div>
              ) : null}
              {step === 2 ? (
                <div className="animate-fade-in rounded-[24px] bg-white p-5 shadow-[0_22px_50px_-40px_rgba(35,45,110,0.4)] md:p-6">
                  <div className="flex items-center gap-2.5 border-b border-line pb-4">
                    <Package className="h-5 w-5 text-brand" />
                    <h2 className="text-[17px] font-bold tracking-[-0.01em] text-ink">Review & confirm</h2>
                  </div>
                  <p className="mt-4 text-xs leading-relaxed text-muted">Everything looks good? Review your details below, then place your order securely.</p>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <ReviewCard icon={User} title="Customer" onEdit={() => setStep(0)} lines={[`${customer.firstName} ${customer.lastName}`.trim(), customer.email, customer.phone].filter(Boolean)} />
                    <ReviewCard icon={MapPin} title="Shipping address" onEdit={() => setStep(0)} lines={[`${customer.address}${customer.apartment ? `, ${customer.apartment}` : ""}`, `${customer.city}, ${customer.region} ${customer.postal}`, customer.country]} />
                    <ReviewCard icon={Truck} title="Delivery method" onEdit={() => setStep(0)} lines={[deliveryLabel, `${deliveryStateName} · ${deliveryZone.name} zone`, etaLabel, shippingCost === 0 ? "Free" : money(shippingCost)]} />
                    <ReviewCard icon={CreditCard} title="Payment method" onEdit={() => setStep(1)} lines={[activePayment === "card" ? `Card ending ${card.number.replace(/\D/g, "").slice(-4) || "0000"}` : activePayment === "paypal" ? "PayPal" : activePayment === "bnpl" ? "Buy Now, Pay Later" : "Cash on Delivery", activePayment === "card" ? card.name : "Ready to process"]} />
                  </div>

                  <div className="mt-5 space-y-2 rounded-[20px] bg-paper p-4 text-xs">
                    <div className="flex justify-between text-ink-soft"><span>Items ({cartCount})</span><span className="font-bold text-ink">{money(subtotal)}</span></div>
                    {discount > 0 ? <div className="flex justify-between text-brand-deep"><span>Promo ({promo})</span><span className="font-bold">-{money(discount)}</span></div> : null}
                    <div className="flex justify-between text-ink-soft"><span>Tax (8%)</span><span className="font-bold text-ink">{money(tax)}</span></div>
                    <div className="flex justify-between text-ink-soft"><span>Delivery</span><span className="font-bold text-ink">{shippingCost === 0 ? "Free" : money(shippingCost)}</span></div>
                    <div className="flex justify-between border-t border-dashed border-line pt-3 text-sm font-extrabold text-ink"><span>Total due</span><span>{money(orderTotal)}</span></div>
                  </div>

                  <label
                    className={cn(
                      "mt-4 flex cursor-pointer items-start gap-2.5 rounded-[18px] border p-3.5 transition-colors duration-200",
                      termsError && !termsAccepted
                        ? "border-rose-300 bg-rose-50/60"
                        : termsAccepted
                          ? "border-brand/25 bg-lilac/35"
                          : "border-line bg-paper/60 hover:border-brand/25",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={termsAccepted}
                      onChange={(event) => {
                        setTermsAccepted(event.target.checked);
                        if (event.target.checked) setTermsError(false);
                      }}
                      aria-invalid={termsError && !termsAccepted}
                      aria-describedby={termsError && !termsAccepted ? "checkout-terms-error" : undefined}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
                    />
                    <span className="text-[11.5px] leading-relaxed font-medium text-ink-soft">
                      I have read and agree to the{" "}
                      <Link
                        href="/terms"
                        target="_blank"
                        rel="noreferrer"
                        onClick={(event) => event.stopPropagation()}
                        className="font-extrabold text-brand underline decoration-brand/30 underline-offset-2 transition hover:decoration-brand"
                      >
                        Terms &amp; Conditions
                      </Link>{" "}
                      and acknowledge the{" "}
                      <Link
                        href="/privacy"
                        target="_blank"
                        rel="noreferrer"
                        onClick={(event) => event.stopPropagation()}
                        className="font-extrabold text-brand underline decoration-brand/30 underline-offset-2 transition hover:decoration-brand"
                      >
                        Privacy &amp; Legal page
                      </Link>
                      , including the Return Policy and Shipping Policy.
                    </span>
                  </label>
                  {termsError && !termsAccepted ? (
                    <p id="checkout-terms-error" role="alert" className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-rose-600">
                      Please tick the box to accept the Terms &amp; Conditions before placing your order.
                    </p>
                  ) : null}

                  <button type="button" onClick={pay} disabled={processing} className="btn-solid mt-4 flex h-[54px] w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold text-white shadow-[0_12px_28px_-16px_rgba(35,25,80,0.48)] disabled:cursor-wait disabled:opacity-80">
                    {processing ? <><LoaderCircle className="h-4 w-4 animate-spin" />Processing payment?</> : <><Lock className="h-4 w-4" />Pay {money(orderTotal)} securely</>}
                  </button>
                  <div className="mt-3 flex flex-col-reverse items-center justify-between gap-2 sm:flex-row">
                    <button type="button" onClick={() => setStep(1)} disabled={processing} className="inline-flex items-center gap-1.5 rounded-xl px-2 py-2 text-[11.5px] font-bold text-muted transition-colors duration-200 hover:text-brand disabled:opacity-50">
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back to payment
                    </button>
                    <p className="flex items-center gap-1.5 text-[10.5px] font-medium text-muted"><ShieldCheck className="h-3.5 w-3.5 text-brand" />256-bit encrypted ? No real charge in this demo</p>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Right column */}
            <div className="space-y-4">
              {/* Cart */}
              <section className="rounded-[24px] bg-white p-5 shadow-[0_22px_50px_-40px_rgba(35,45,110,0.4)]">
                <div className="flex items-center justify-between gap-2 border-b border-line pb-3.5">
                  <h2 className="flex items-center gap-2.5 text-[16px] font-bold tracking-[-0.01em] text-ink">
                    <ShoppingBag className="h-[18px] w-[18px] text-ink" />
                    Your Cart ({cartCount})
                  </h2>
                  <Link href="/cart" className="text-[10.5px] font-extrabold text-brand transition hover:text-brand-deep">
                    Edit bag
                  </Link>
                </div>

                <div className="mt-3 divide-y divide-line/80">
                  {detailedCart.map((line) => (
                    <div key={line.id} className="flex items-start gap-3 py-3.5 first:pt-2 last:pb-1">
                      <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[14px] border border-line bg-mist">
                        <Image src={imageForColor(line.product, line.color)} alt={line.product.name} fill sizes="56px" className="object-cover" />
                        <button
                          type="button"
                          onClick={() => removeLine(line.id)}
                          className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-white/95 text-muted shadow-sm transition hover:text-rose-500"
                          aria-label={`Remove ${line.product.name}`}
                        >
                          <X className="h-2.5 w-2.5" strokeWidth={3} />
                        </button>
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-[12px] leading-snug font-bold text-ink">{line.product.name}</p>
                        <p className="mt-0.5 truncate text-[10px] font-medium text-muted">
                          {[line.color, line.size].filter(Boolean).join(" · ") || line.product.category}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                          <div className="flex h-8 shrink-0 items-center rounded-lg border border-line bg-white">
                            <button
                              type="button"
                              onClick={() => updateQty(line.id, line.quantity - 1)}
                              className="flex h-8 w-7 items-center justify-center text-ink-soft transition hover:text-brand"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-5 text-center text-[11.5px] font-bold text-ink">{line.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQty(line.id, line.quantity + 1)}
                              disabled={line.quantity >= Math.max(1, line.product.stock)}
                              className="flex h-8 w-7 items-center justify-center text-ink-soft transition hover:text-brand disabled:opacity-35"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="ml-auto max-w-full truncate text-right text-[12.5px] font-extrabold tabular-nums text-ink">
                            {money(line.product.price * line.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {settings.woo.coupons ? (
              <>
              {/* Promo */}
              <section className="rounded-[24px] bg-white p-5 shadow-[0_22px_50px_-40px_rgba(35,45,110,0.4)]">
                <h2 className="flex items-center gap-2.5 text-[15px] font-bold tracking-[-0.01em] text-ink">
                  <Gift className="h-[18px] w-[18px]" />
                  Promo Code or Gift Card
                </h2>
                {promo ? (
                  <div className="mt-3.5 flex items-center justify-between rounded-xl border border-brand/15 bg-lilac/60 px-3.5 py-2.5">
                    <span className="text-xs font-extrabold text-brand-deep">
                      {promo} applied · {Math.round((promoRate || 0.1) * 100)}% off
                    </span>
                    <button
                      type="button"
                      onClick={removePromo}
                      className="rounded-full p-1 text-brand-deep/70 transition hover:bg-white"
                      aria-label="Remove promo code"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handlePromo} className="mt-3.5">
                    <div className="flex gap-2">
                      <input
                        value={promoInput}
                        onChange={(event) => {
                          setPromoInput(event.target.value);
                          if (promoError) setPromoError("");
                        }}
                        placeholder="Enter number"
                        aria-label="Promo code"
                        className="field !rounded-xl !py-2.5 text-xs font-semibold uppercase placeholder:normal-case"
                      />
                      <button
                        type="submit"
                        className="shrink-0 rounded-xl bg-brand px-4 text-xs font-extrabold text-white transition-colors duration-200 hover:bg-brand-deep"
                      >
                        Apply
                      </button>
                    </div>
                    {promoError ? (
                      <p className="mt-1.5 text-[11px] font-semibold text-rose-500">{promoError}</p>
                    ) : (
                      <p className="mt-1.5 text-[10.5px] font-medium text-muted">
                        New here? Try <span className="font-bold text-ink-soft">WELCOME15</span> for 15% off.
                      </p>
                    )}
                  </form>
                )}
              </section>
              </>
              ) : null}

              {/* Summary */}
              <section className="rounded-[24px] bg-white p-5 shadow-[0_22px_50px_-40px_rgba(35,45,110,0.4)]">
                <h2 className="flex items-center gap-2.5 text-[15px] font-bold tracking-[-0.01em] text-ink">
                  <span className="flex h-[18px] w-[18px] items-center justify-center rounded-md border-[1.5px] border-ink">
                    <span className="text-[9px] leading-none font-black">$</span>
                  </span>
                  Summary
                </h2>
                <div className="mt-3.5 space-y-2.5 text-[12.5px]">
                  <div className="flex items-center justify-between text-ink-soft">
                    <span>Subtotal</span>
                    <span className="font-bold text-ink">{money(subtotal)}</span>
                  </div>
                  {savings > 0 ? (
                    <div className="flex items-center justify-between text-brand-deep">
                      <span>You save</span>
                      <span className="font-bold">−{money(savings)}</span>
                    </div>
                  ) : null}
                  {discount > 0 ? (
                    <div className="flex items-center justify-between text-brand-deep">
                      <span>Promo ({promo})</span>
                      <span className="font-bold">−{money(discount)}</span>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between text-ink-soft">
                    <span>Tax (8%)</span>
                    <span className="font-bold text-ink">{money(tax)}</span>
                  </div>
                  <div className="flex items-center justify-between text-ink-soft">
                    <span>{shippingLabel}</span>
                    <span className="font-bold text-ink">{shippingCost === 0 ? "Free" : money(shippingCost)}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line pt-3">
                    <span className="text-sm font-extrabold text-ink">Total</span>
                    <span className="min-w-0 truncate text-right text-[20px] leading-none font-extrabold tracking-[-0.02em] tabular-nums text-ink">
                      {money(orderTotal)}
                    </span>
                  </div>
                </div>
                <div className="group relative mt-4 overflow-hidden rounded-[20px] border border-brand/10 bg-gradient-to-br from-[#f5f1ff] via-white to-[#eff6ff] p-3.5 transition-colors duration-300 hover:border-brand/20">
                  <div className="pointer-events-none absolute -top-8 -right-6 h-20 w-20 rounded-full bg-white/70 blur-xl" />
                  <div className="relative flex items-start gap-3">
                    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand shadow-[0_8px_18px_-12px_rgba(50,40,130,0.55)]">
                      <ShieldCheck className="h-[18px] w-[18px]" />
                      <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-white ring-2 ring-white">
                        <Check className="h-2.5 w-2.5" strokeWidth={4} />
                      </span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11.5px] leading-snug font-extrabold text-ink">Free returns for 30 days</p>
                      <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
                        Changed your mind? Send it back on us — no questions asked.
                      </p>
                    </div>
                  </div>
                  <div className="relative mt-3 grid grid-cols-3 gap-1.5">
                    {["Free label", "Fast refund", "Real humans"].map((perk) => (
                      <span key={perk} className="flex items-center justify-center gap-1 rounded-lg border border-white bg-white/80 px-1.5 py-1.5 text-[9.5px] font-extrabold text-ink-soft shadow-sm">
                        <Check className="h-2.5 w-2.5 shrink-0 text-brand" strokeWidth={3.5} />
                        {perk}
                      </span>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Small pieces ---------- */

function PaymentRow({
  active,
  onClick,
  label,
  right,
  children,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  right: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-4 transition",
        active
          ? "border-brand bg-white"
          : "border-line bg-white hover:border-brand/30",
      )}
    >
      <button type="button" onClick={onClick} className="flex w-full items-center justify-between gap-3 text-left" aria-pressed={active}>
        <span className="flex items-center gap-2.5">
          <span
            className={cn(
              "flex h-[18px] w-[18px] items-center justify-center rounded-full border-2",
              active ? "border-brand bg-brand" : "border-ink/20 bg-white",
            )}
          >
            {active ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
          </span>
          <span className="text-[13.5px] font-bold text-ink">{label}</span>
        </span>
        {right}
      </button>
      {active && children ? <div className="animate-fade-in">{children}</div> : null}
    </div>
  );
}

function ReviewCard({ icon: Icon, title, lines, onEdit }: { icon: typeof User; title: string; lines: string[]; onEdit: () => void }) {
  return (
    <div className="rounded-[18px] border border-line bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-[0.1em] text-muted uppercase">
          <Icon className="h-3.5 w-3.5 text-brand" />
          {title}
        </p>
        <button type="button" onClick={onEdit} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[9.5px] font-extrabold text-brand transition-colors hover:bg-lilac">
          <Pencil className="h-3 w-3" />
          Edit
        </button>
      </div>
      <div className="mt-2 space-y-0.5">
        {lines.map((line, index) => (
          <p key={`${line}-${index}`} className={index === 0 ? "truncate text-xs font-extrabold text-ink" : "truncate text-[11px] font-medium text-muted"}>{line}</p>
        ))}
      </div>
    </div>
  );
}

function CheckoutField({
  label,
  value,
  onChange,
  placeholder,
  error,
  className,
  inputMode,
  autoComplete,
  icon,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  className?: string;
  inputMode?: "text" | "numeric" | "email" | "tel";
  autoComplete?: string;
  icon?: React.ReactNode;
}) {
  return (
    <label className={className}>
      <span className="field-label">{label}</span>
      <span className="relative block">
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          inputMode={inputMode}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          className={cn(
            "field !rounded-xl !py-3 !text-[13px]",
            Boolean(icon) && "!pr-10",
            error && "!border-rose-300 !bg-rose-50/40",
          )}
        />
        {icon ? (
          <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted">{icon}</span>
        ) : null}
      </span>
      {error ? <span className="mt-1 block text-[11px] font-semibold text-rose-500">{error}</span> : null}
    </label>
  );
}
