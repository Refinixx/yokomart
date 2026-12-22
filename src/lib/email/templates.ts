import {
  appUrlFrom,
  bulletList,
  codeBox,
  detailTable,
  emailPrefsUrl,
  escapeHtml,
  formatMoney,
  formatNumber,
  infoBox,
  orderItemsTable,
  paragraph,
  renderEmailLayout,
  smallHeading,
  statTiles,
  stepsList,
} from "@/lib/email/core";
import type { EmailCategory, EmailContent, EmailOrderItem, EmailTemplateId, EmailVars } from "@/lib/email/types";

const SAMPLE_ITEMS: EmailOrderItem[] = [
  { productId: "p-01", name: "Pulse Studio Headphones", meta: "Midnight · Qty 1", quantity: 1, unitPrice: 229 },
  { productId: "p-12", name: "Nova Ceramic Table Lamp", meta: "Warm white · Qty 1", quantity: 1, unitPrice: 59 },
];

const SAMPLE_TOTALS = { subtotal: 288, discount: 43.2, tax: 19.58, shipping: 3.5, total: 264.88 };

const SAMPLE: Record<string, unknown> = {
  appUrl: "https://yokamart.com",
  customerName: "Alex Morgan",
  firstName: "Alex",
  email: "alex.morgan@example.com",
  newEmail: "alex.morgan@example.com",
  previousEmail: "alex.m@example.com",
  phone: "+234 801 555 0142",
  code: "482913",
  resetUrl: "https://yokamart.com/login?reset=1&email=alex.morgan%40example.com",
  verifyUrl: "https://yokamart.com/login?verify=1",
  device: "Chrome on macOS",
  location: "Lagos, Nigeria",
  time: "Dec 22, 2026 · 09:42 WAT",
  ipAddress: "102.89.32.14",
  storeName: "YokaMart",
  storeHandle: "yokamart",
  storeCategory: "Everything",
  ownerName: "Williams Progress",
  ownerEmail: "williams@yokamart.com",
  ownerPhone: "+234 801 234 5678",
  workspaceUrl: "https://yokamart.com/admin?store=store-yokamart",
  storefrontUrl: "https://yokamart.com/store/yokamart",
  productCount: 8,
  planName: "Merchant Pro",
  planPrice: "$15.00/month",
  billingCycle: "Monthly",
  renewalDate: "Jan 22, 2027",
  reviewNote: "Your store passed the platform guidelines and best-practices review.",
  flagNote: "Add a clearer return policy and at least two more product photos to meet the marketplace guidelines.",
  orderNumber: "YM-48580",
  orderDate: "Dec 22, 2026",
  orderTotal: 264.88,
  orderUrl: "https://yokamart.com/orders",
  trackUrl: "https://yokamart.com/orders?tracking=YM-48580",
  paymentMethod: "Visa ending 4242",
  transactionId: "TXN-YM-9F2K81",
  paymentReference: "YOKA-48580-REF",
  paymentReason: "Your bank declined the card authorization. No charge was made.",
  deliveryMethod: "Express delivery · 1–2 business days",
  deliveryAddress: "14 Adeola Odeku Street, Victoria Island, Lagos 101233, Nigeria",
  trackingNumber: "YMX-8827-4410",
  carrier: "Yoka Express",
  courier: "Tunde from Yoka Express",
  deliveryWindow: "Today, 4:00 – 6:00 PM WAT",
  signedBy: "Alex Morgan",
  cancelReason: "The store could not fulfil one of the items in your order.",
  refundAmount: 264.88,
  refundMethod: "Original payment method (Visa ending 4242)",
  refundReference: "RF-YM-48580",
  returnRma: "RMA-48580-NG",
  returnBy: "Jan 20, 2027",
  returnReason: "The size didn't fit as expected.",
  returnDeclineReason: "The item arrived outside the 30-day return window. If you believe this is a mistake, reply to this email and we'll take another look.",
  supportEmail: "hello@yokamart.com",
  abandonedUrl: "https://yokamart.com/checkout",
  productName: "Halo Smartwatch S2",
  productPrice: 189,
  productUrl: "https://yokamart.com/product/halo-smartwatch-s2",
  restockPoint: 12,
  unitsLeft: 4,
  payoutAmount: 3420,
  payoutReference: "PO-YM-88412",
  payoutPeriod: "Dec 15 – Dec 21, 2026",
  payoutBank: "YokaPay Demo Bank · •••• 6789",
  payoutArrival: "1–2 business days",
  lowStockProduct: "Pulse Studio Headphones",
  subscriberEmail: "alex.morgan@example.com",
  points: 640,
  customerEmail: "alex.morgan@example.com",
  ticketId: "YM-HELP-4862",
  ticketSubject: "Order help",
  ticketTopic: "Order help",
  ticketMessage: "Hi team, could you confirm when order YM-48580 will be dispatched? Thank you!",
  agentReply: "Thanks for reaching out, Alex. Your order YM-48580 is packed and will be handed to Yoka Express today. You will receive tracking details as soon as it leaves our Lagos studio.",
  reference: "Order YM-48580",
  message: "We'd love to hear how your order arrived. Leave a quick review and help the next shopper choose with confidence.",
  preferences: null,
};

type EmailContext = Record<string, unknown> & { appUrl: string; email: string; recipientEmail: string };

function ctxFrom(raw: EmailVars = {}): EmailContext {
  const appUrl = appUrlFrom(raw);
  const email = typeof raw.email === "string" && raw.email ? raw.email : String(SAMPLE.email);
  return {
    ...SAMPLE,
    ...raw,
    appUrl,
    email,
    recipientEmail: typeof raw.recipientEmail === "string" && raw.recipientEmail ? raw.recipientEmail : email,
  } as EmailContext;
}

function str(ctx: Record<string, unknown>, key: string): string {
  return String(ctx[key] ?? "");
}

function esc(ctx: Record<string, unknown>, key: string): string {
  return escapeHtml(str(ctx, key));
}

function itemsFrom(raw: EmailVars): EmailOrderItem[] {
  if (Array.isArray(raw.items) && raw.items.length > 0) {
    return (raw.items as Partial<EmailOrderItem>[]).map((item) => ({
      productId: item.productId,
      name: item.name || "YokaMart item",
      meta: item.meta,
      quantity: Math.max(1, Number(item.quantity) || 1),
      unitPrice: Number(item.unitPrice) || 0,
    }));
  }
  return SAMPLE_ITEMS;
}

function totalsFrom(raw: EmailVars) {
  const items = itemsFrom(raw);
  const subtotal = typeof raw.subtotal === "number" ? raw.subtotal : Number(raw.orderTotal ?? SAMPLE_TOTALS.total) > 0 && raw.subtotal === undefined && raw.items ? items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0) : SAMPLE_TOTALS.subtotal;
  const total = typeof raw.orderTotal === "number" ? raw.orderTotal : typeof raw.total === "number" ? raw.total : SAMPLE_TOTALS.total;
  const discount = typeof raw.discount === "number" ? raw.discount : SAMPLE_TOTALS.discount;
  const tax = typeof raw.tax === "number" ? raw.tax : SAMPLE_TOTALS.tax;
  const shipping = typeof raw.shipping === "number" ? raw.shipping : SAMPLE_TOTALS.shipping;
  return { subtotal, discount, tax, shipping, total, shippingLabel: typeof raw.shippingLabel === "string" ? raw.shippingLabel : "Delivery" };
}

function layout(
  ctx: ReturnType<typeof ctxFrom>,
  options: Parameters<typeof renderEmailLayout>[0],
): EmailContent {
  return renderEmailLayout({
    ...options,
    recipientEmail: str(ctx, "recipientEmail"),
    appUrl: str(ctx, "appUrl"),
  });
}

function sampleGreeting(ctx: ReturnType<typeof ctxFrom>): string {
  return `Hi ${escapeHtml(str(ctx, "firstName") || "there")},`;
}

function defaultPreferences(vars: Record<string, unknown>) {
  const prefs = (vars.preferences && typeof vars.preferences === "object" ? vars.preferences : {}) as Record<string, unknown>;
  return [
    { label: "Order updates & receipts", value: prefs.orderUpdates === false ? "Off" : "On" },
    { label: "New drops & member prices", value: prefs.drops === false ? "Off" : "On" },
    { label: "Yoka Club & early access", value: prefs.club === false ? "Off" : "On" },
    { label: "Weekly edit newsletter", value: prefs.weekly === false ? "Off" : "On" },
    { label: "Delivery SMS", value: prefs.sms === true ? "On" : "Off" },
  ];
}

export interface EmailTemplateDefinition {
  id: EmailTemplateId;
  name: string;
  category: EmailCategory;
  description: string;
  when: string;
  trigger: string;
  transactional: boolean;
  build: (vars?: EmailVars) => EmailContent;
}

export const EMAIL_TEMPLATES: EmailTemplateDefinition[] = [
  /* ---------------------------- Account & security ---------------------------- */
  {
    id: "customer_welcome",
    name: "Customer welcome",
    category: "Account & security",
    description: "Welcomes a new shopper with what their account unlocks, 15% welcome code and a shop CTA.",
    when: "Immediately after a customer creates an account",
    trigger: "Sign up → Customer",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `Welcome to YokaMart, ${str(c, "firstName")}`,
        previewText: "Your account is ready — here's 15% off your first order with WELCOME15.",
        eyebrow: "Welcome to YokaMart",
        title: "Good design. Good prices.",
        accentWord: "Welcome in.",
        headerTag: "YokaMart",
        intro: `${sampleGreeting(c)} your YokaMart account is ready. Track orders, save favourites, check out faster and collect Yoka Club rewards — all in one place.`,
        bodyHtml:
          bulletList([
            "<strong>Faster checkout</strong> with saved details and order updates by email.",
            "<strong>Favourites & recent orders</strong> synced across your account.",
            "<strong>Yoka Club rewards</strong> — early access to drops and member-only prices.",
          ]) +
          infoBox({ title: "Your welcome gift", body: "Use code <strong>WELCOME15</strong> at checkout for 15% off your first order.", tone: "success" }),
        cta: { label: "Shop the edit", href: `${str(c, "appUrl")}/shop`, secondaryLabel: "Open my account", secondaryHref: `${str(c, "appUrl")}/account` },
        footerNote: "You received this email because you created a YokaMart account. Manage your preferences or unsubscribe any time below.",
      });
    },
  },
  {
    id: "verify_email",
    name: "Verify email code",
    category: "Account & security",
    description: "6-digit verification code for new shopper accounts and email confirmation reminders.",
    when: "When a customer signs up or requests a new verification code",
    trigger: "Sign up → Customer / Resend verification",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `Your YokaMart verification code: ${str(c, "code")}`,
        previewText: `Use code ${str(c, "code")} to confirm your email address.`,
        eyebrow: "Email verification",
        title: "Confirm your email",
        accentWord: "address.",
        headerTag: "Security",
        intro: `${sampleGreeting(c)} enter the 6-digit code below to confirm your email address on YokaMart.`,
        bodyHtml: codeBox(str(c, "code"), "Verification code", "This code expires in 15 minutes. Do not share it with anyone."),
        cta: { label: "Verify email", href: str(c, "verifyUrl") },
        footerNote: "If you didn't create a YokaMart account, you can safely ignore this email.",
      });
    },
  },
  {
    id: "login_alert",
    name: "New sign-in alert",
    category: "Account & security",
    description: "Security notice with device, location and one-tap password reset if the sign-in wasn't recognised.",
    when: "After a successful customer or store-owner sign-in",
    trigger: "Login / social login",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: "New sign-in to your YokaMart account",
        previewText: `New sign-in from ${str(c, "device")} in ${str(c, "location")}.`,
        eyebrow: "Security alert",
        title: "New sign-in detected",
        accentWord: "was this you?",
        headerTag: "Account security",
        intro: `${sampleGreeting(c)} we noticed a new sign-in to your YokaMart ${str(c, "role") || "account"}. If this was you, no action is needed.`,
        bodyHtml:
          detailTable([
            { label: "Device", value: esc(c, "device") },
            { label: "Location", value: esc(c, "location") },
            { label: "Time", value: esc(c, "time") },
            { label: "IP address", value: esc(c, "ipAddress") },
            { label: "Account", value: esc(c, "email") },
          ]) +
          infoBox({
            title: "Wasn't you?",
            body: "Reset your password straight away and review your recent orders. Our support team is here if you need help.",
            tone: "warning",
          }),
        cta: { label: "Reset password", href: `${str(c, "appUrl")}/login?reset=1`, secondaryLabel: "Review account activity", secondaryHref: `${str(c, "appUrl")}/account` },
        footerNote: "For your security, we send a notification every time a new sign-in happens.",
      });
    },
  },
  {
    id: "password_reset",
    name: "Password reset",
    category: "Account & security",
    description: "Secure reset link with expiry, request details and instructions if the request wasn't made by the user.",
    when: "When a shopper or store owner clicks Forgot Password",
    trigger: "Forgot Password",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: "Reset your YokaMart password",
        previewText: "Use the secure link to choose a new password. The link expires in 30 minutes.",
        eyebrow: "Password reset",
        title: "Reset your password",
        accentWord: "securely.",
        headerTag: "Account security",
        intro: `${sampleGreeting(c)} we received a request to reset the password for ${escapeHtml(str(c, "email"))}. Click the button below to choose a new one.`,
        bodyHtml:
          codeBox(str(c, "code"), "One-time reset code", "Paste this code on the reset screen if the button doesn't open.") +
          detailTable([
            { label: "Requested", value: esc(c, "time") },
            { label: "Device", value: esc(c, "device") },
            { label: "Link expires", value: "In 30 minutes" },
          ]) +
          infoBox({ title: "Didn't request this?", body: "You can safely ignore this email — your password won't change until the link or code is used.", tone: "info" }),
        cta: { label: "Reset password", href: str(c, "resetUrl") },
        footerNote: "For security, this link can only be used once.",
      });
    },
  },
  {
    id: "password_changed",
    name: "Password changed",
    category: "Account & security",
    description: "Confirmation that the password changed, with device/time details and emergency reset CTA.",
    when: "After a customer updates their password",
    trigger: "Account → Password & security",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: "Your YokaMart password was changed",
        previewText: "Your password was updated successfully. Here are the details.",
        eyebrow: "Password updated",
        title: "Your password was changed",
        accentWord: "successfully.",
        headerTag: "Account security",
        intro: `${sampleGreeting(c)} this is a confirmation that your YokaMart password was updated.`,
        bodyHtml:
          detailTable([
            { label: "Changed", value: esc(c, "time") },
            { label: "Device", value: esc(c, "device") },
            { label: "Location", value: esc(c, "location") },
            { label: "Account", value: esc(c, "email") },
          ]) +
          infoBox({ title: "Didn't make this change?", body: "Reset your password immediately and contact our team at hello@yokamart.com so we can secure your account.", tone: "warning" }),
        cta: { label: "Secure my account", href: `${str(c, "appUrl")}/login?reset=1`, secondaryLabel: "Contact support", secondaryHref: `${str(c, "appUrl")}/contact` },
        footerNote: "All other active sessions remain safe. We recommend signing out of shared devices.",
      });
    },
  },
  {
    id: "email_changed",
    name: "Email address updated",
    category: "Account & security",
    description: "Notifies both the previous and the new address when the account email changes.",
    when: "After saving a new email in Account → Details",
    trigger: "Account → Edit details",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: "Your YokaMart email address was updated",
        previewText: "Your account email was changed. Review the details inside.",
        eyebrow: "Account updated",
        title: "Email address updated",
        accentWord: "on your account.",
        headerTag: "Account security",
        intro: `${sampleGreeting(c)} the email address linked to your YokaMart account has been changed.`,
        bodyHtml:
          detailTable([
            { label: "Previous email", value: escapeHtml(str(c, "previousEmail")) },
            { label: "New email", value: escapeHtml(str(c, "newEmail")) },
            { label: "Updated", value: esc(c, "time") },
            { label: "Device", value: esc(c, "device") },
          ]) +
          infoBox({ title: "Was this not you?", body: "Contact support right away so we can restore your email address and review account access.", tone: "warning" }),
        cta: { label: "Review account details", href: `${str(c, "appUrl")}/account?tab=details` },
        footerNote: "Order receipts and tracking updates will now be sent to your new email address.",
      });
    },
  },
  {
    id: "email_preferences",
    name: "Email preferences updated",
    category: "Account & security",
    description: "Summary of opted-in and opted-out email topics after preferences are saved.",
    when: "When preferences are saved in Account or the Email Preferences page",
    trigger: "Account → Preferences / Email preferences page",
    transactional: false,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: "Your email preferences were updated",
        previewText: "Here's a summary of the emails you've chosen to receive.",
        eyebrow: "Email preferences",
        title: "Preferences saved",
        accentWord: "you're in control.",
        headerTag: "Email settings",
        intro: `${sampleGreeting(c)} we've updated how YokaMart stays in touch with you. These settings are active immediately.`,
        bodyHtml:
          detailTable(defaultPreferences(raw).map((row) => ({ label: row.label, value: row.value }))) +
          infoBox({ title: "Good to know", body: "Transactional emails such as order receipts and security alerts are always sent. Marketing messages follow the choices above.", tone: "info" }),
        cta: { label: "Manage preferences", href: emailPrefsUrl(str(c, "appUrl"), str(c, "email")), secondaryLabel: "Back to account", secondaryHref: `${str(c, "appUrl")}/account` },
        footerNote: "Changed your mind? You can update these preferences at any time.",
      });
    },
  },
  {
    id: "unsubscribe",
    name: "Unsubscribe confirmation",
    category: "Account & security",
    description: "Confirms removal from marketing lists while making clear that receipts and security emails still arrive.",
    when: "When the shopper unsubscribes from marketing emails",
    trigger: "Email preferences → Unsubscribe",
    transactional: false,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: "You've been unsubscribed from YokaMart emails",
        previewText: "You've been removed from our marketing list — order updates will still reach you.",
        eyebrow: "Unsubscribe",
        title: "You're unsubscribed",
        accentWord: "from marketing.",
        headerTag: "Email settings",
        intro: `${sampleGreeting(c)} we've removed ${escapeHtml(str(c, "email"))} from our marketing list. You won't receive newsletters, Yoka Club updates or new-drop emails anymore.`,
        bodyHtml:
          infoBox({ title: "What you'll still receive", body: "Order confirmations, shipping updates, payment receipts and security notices are transactional and will continue automatically.", tone: "info" }) +
          paragraph("Changed your mind later? You can rejoin the list any time — your WELCOME15 code is ready when you are."),
        cta: { label: "Resubscribe", href: emailPrefsUrl(str(c, "appUrl"), str(c, "email")), secondaryLabel: "Open email preferences", secondaryHref: emailPrefsUrl(str(c, "appUrl"), str(c, "email")) },
        footerNote: "This change takes effect immediately across all YokaMart stores.",
      });
    },
  },
  {
    id: "account_closed",
    name: "Account closed",
    category: "Account & security",
    description: "Final confirmation for a closed account with data retention grace period and support link.",
    when: "When a shopper permanently closes their account",
    trigger: "Account closure request",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: "Your YokaMart account has been closed",
        previewText: "We're sorry to see you go. Details about your account closure are inside.",
        eyebrow: "Account closed",
        title: "Sorry to see you go",
        accentWord: "your account is closed.",
        headerTag: "Account notice",
        intro: `${sampleGreeting(c)} your YokaMart account (${escapeHtml(str(c, "email"))}) has been closed and signed out on all devices.`,
        bodyHtml:
          detailTable([
            { label: "Closed on", value: esc(c, "time") },
            { label: "Data retention", value: "30-day recovery window" },
            { label: "Support", value: "hello@yokamart.com" },
          ]) +
          infoBox({ title: "Changed your mind?", body: "Sign in within 30 days and contact support to restore your account, favourites and order history.", tone: "info" }),
        cta: { label: "Contact support", href: `${str(c, "appUrl")}/contact`, secondaryLabel: "Visit YokaMart", secondaryHref: str(c, "appUrl") },
        footerNote: "This is the final operational email for this account unless you contact us.",
      });
    },
  },

  /* ------------------------------ Store & seller ----------------------------- */
  {
    id: "seller_welcome",
    name: "Seller owner welcome",
    category: "Store & seller",
    description: "Welcomes a new store owner and points them to the next verification step in Merchant Studio.",
    when: "When a store owner creates their sign-in details",
    trigger: "Sign up → Store owner",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `Welcome to Merchant Studio, ${str(c, "firstName")}`,
        previewText: "Your owner account is ready — verify your store details to open your admin workspace.",
        eyebrow: "Merchant Studio",
        title: "Welcome to Merchant Studio",
        accentWord: "let's build your store.",
        headerTag: "Seller onboarding",
        intro: `${sampleGreeting(c)} your store owner account is ready. Next, claim your storefront, verify your contact details and accept the seller guidelines.`,
        bodyHtml: stepsList([
          { title: "Create your seller account", copy: "Owner name, email and secure password — done!", done: true },
          { title: "Store & contact verification", copy: "Choose your store name, handle and verify your email + phone." },
          { title: "Guidelines & launch", copy: "Accept the community guidelines, best practices and terms." },
          { title: "Open your store dashboard", copy: "A unique admin workspace and the Store builder are created for you." },
        ]),
        cta: { label: "Continue store setup", href: `${str(c, "appUrl")}/admin/register-store` },
        footerNote: "Registration is free for demo; your chosen plan starts when you launch your storefront.",
      });
    },
  },
  {
    id: "seller_verify_email",
    name: "Seller verification code",
    category: "Store & seller",
    description: "6-digit code sent when a seller verifies their email and phone during registration.",
    when: "When a seller clicks Send verification code",
    trigger: "Store registration → Step 2 verification",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `Your Yoka Store verification code: ${str(c, "code")}`,
        previewText: `Use code ${str(c, "code")} to verify your seller contact details.`,
        eyebrow: "Seller verification",
        title: "Verify your store contact details",
        accentWord: "one code.",
        headerTag: "Seller onboarding",
        intro: `${sampleGreeting(c)} enter this code to verify the email and phone number linked to your Yoka Store owner account.`,
        bodyHtml:
          codeBox(str(c, "code"), "Seller verification code", "This code expires in 10 minutes. Never share it with anyone.") +
          detailTable([
            { label: "Owner", value: esc(c, "customerName") },
            { label: "Email", value: esc(c, "email") },
            { label: "Phone", value: esc(c, "phone") },
          ]),
        cta: { label: "Open seller onboarding", href: `${str(c, "appUrl")}/admin/register-store` },
        footerNote: "If you didn't start a Yoka Store registration, please ignore this email.",
      });
    },
  },
  {
    id: "store_application_received",
    name: "Store application received",
    category: "Store & seller",
    description: "Acknowledges a seller's store application with studio details and the review timeline.",
    when: "When a store application is submitted for review",
    trigger: "Store registration submitted",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `We received your Yoka Store application — ${str(c, "storeName")}`,
        previewText: "Your store application is in. Here's what happens next.",
        eyebrow: "Application received",
        title: "Application received",
        accentWord: "we're on it.",
        headerTag: "Yoka Store",
        intro: `${sampleGreeting(c)} thanks for applying to open ${escapeHtml(str(c, "storeName"))} on YokaMart. Our platform team is reviewing your store details, identity checks and guidelines acceptance.`,
        bodyHtml:
          detailTable([
            { label: "Store", value: esc(c, "storeName") },
            { label: "Storefront handle", value: `yokamart.com/store/${esc(c, "storeHandle")}` },
            { label: "Category", value: esc(c, "storeCategory") },
            { label: "Submitted", value: esc(c, "time") },
            { label: "Reference", value: `APP-${esc(c, "storeHandle").toUpperCase()}` },
          ]) +
          stepsList([
            { title: "Application received", copy: "Store details, verification and guidelines saved.", done: true },
            { title: "Platform review", copy: "Guidelines and best practices checked, usually within 1–2 business days.", done: true },
            { title: "Store workspace ready", copy: "Your unique admin workspace is opened for setup." },
            { title: "Launch your storefront", copy: "Pick products, delivery and branding, then go live." },
          ]),
        cta: { label: "Open seller dashboard", href: str(c, "workspaceUrl") },
        footerNote: "We'll email you as soon as your review status changes.",
      });
    },
  },
  {
    id: "store_registration_approved",
    name: "Store registration approved",
    category: "Store & seller",
    description: "Verified seller confirmation with the unique admin workspace URL, plan and launch checklist.",
    when: "When seller verification passes and the store workspace is created",
    trigger: "Store registration complete",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `Your store is verified — ${str(c, "storeName")} is ready`,
        previewText: "Registration approved. Your unique store admin workspace is ready to open.",
        eyebrow: "Registration approved",
        title: `${str(c, "storeName")} is verified.`,
        accentWord: "Workspace ready.",
        headerTag: "Seller verified",
        intro: `${sampleGreeting(c)} welcome aboard! ${escapeHtml(str(c, "storeName"))} passed identity, contact and guidelines verification, and your own Merchant Studio workspace has been created.`,
        bodyHtml:
          detailTable([
            { label: "Store", value: esc(c, "storeName") },
            { label: "Storefront", value: `yokamart.com/store/${esc(c, "storeHandle")}` },
            { label: "Unique admin page", value: esc(c, "workspaceUrl") },
            { label: "Plan", value: esc(c, "planName") },
            { label: "Status", value: "Verified · Ready to customise" },
          ]) +
          infoBox({ title: "Private seller workspace", body: "Only this store owner account can open this admin dashboard. The platform console remains separate for the main administrator.", tone: "success" }),
        cta: { label: "Open my store dashboard", href: str(c, "workspaceUrl"), secondaryLabel: "Open store builder", secondaryHref: `${str(c, "appUrl")}/admin/create-store` },
        footerNote: "Your workspace and all demo data are saved in this browser for the demo.",
      });
    },
  },
  {
    id: "store_launched",
    name: "Store launched",
    category: "Store & seller",
    description: "Celebrates a store going live with storefront link, product count, plan and sharing tips.",
    when: "When Launch store is completed in the Store builder",
    trigger: "Store builder → Create my store",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `Your Yoka Store is live — ${str(c, "storeName")}`,
        previewText: "Your storefront is live. Here are three ways to get your first orders.",
        eyebrow: "Store live",
        title: "Your store is live.",
        accentWord: "Time to share it.",
        headerTag: "Yoka Store",
        intro: `${sampleGreeting(c)} ${escapeHtml(str(c, "storeName"))} is officially open at yokamart.com/store/${escapeHtml(str(c, "storeHandle"))}. Your branding, products and delivery settings are live.`,
        bodyHtml:
          detailTable([
            { label: "Storefront", value: `yokamart.com/store/${esc(c, "storeHandle")}` },
            { label: "Products live", value: formatNumber(c.productCount) },
            { label: "Plan", value: `${escapeHtml(str(c, "planName"))} · ${escapeHtml(str(c, "billingCycle"))}` },
            { label: "Launched", value: esc(c, "time") },
          ]) +
          bulletList([
            "Share your store link on Instagram, WhatsApp and your bio.",
            "Enable free shipping over a threshold to lift average order value.",
            "Turn on sale alerts on your dashboard so you never miss a new order.",
          ]),
        cta: { label: "View my storefront", href: str(c, "storefrontUrl"), secondaryLabel: "Open dashboard", secondaryHref: str(c, "workspaceUrl") },
        footerNote: "Update branding, products or delivery any time from Merchant Studio.",
      });
    },
  },
  {
    id: "store_review_approved",
    name: "Store review approved",
    category: "Store & seller",
    description: "Platform-owner review approval notice with guidelines confirmation.",
    when: "When the main administrator marks a store as Approved",
    trigger: "Platform admin → Approve",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `Platform review approved for ${str(c, "storeName")}`,
        previewText: "Your store passed the YokaMart guidelines and best-practices review.",
        eyebrow: "Platform review",
        title: "Review approved",
        accentWord: "you're all set.",
        headerTag: "YokaMart Platform",
        intro: `${sampleGreeting(c)} good news — ${escapeHtml(str(c, "storeName"))} has been reviewed by the YokaMart platform team and approved.`,
        bodyHtml:
          detailTable([
            { label: "Store", value: esc(c, "storeName") },
            { label: "Review status", value: "Approved" },
            { label: "Reviewed", value: esc(c, "time") },
            { label: "Reviewer", value: "Williams Progress · Main administrator" },
          ]) +
          infoBox({ title: "Reviewer note", body: escapeHtml(str(c, "reviewNote")), tone: "success" }),
        cta: { label: "Open Merchant Studio", href: str(c, "workspaceUrl"), secondaryLabel: "View storefront", secondaryHref: str(c, "storefrontUrl") },
        footerNote: "Keep your product listings, delivery promises and support details up to date to stay in good standing.",
      });
    },
  },
  {
    id: "store_review_flagged",
    name: "Store review flagged",
    category: "Store & seller",
    description: "Action-required notice when the platform flags a store for guideline follow-up.",
    when: "When the main administrator flags a store",
    trigger: "Platform admin → Flag",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `Action needed: review update for ${str(c, "storeName")}`,
        previewText: "A couple of store details need your attention to stay approved.",
        eyebrow: "Platform review",
        title: "A quick update is needed",
        accentWord: "let's fix it.",
        headerTag: "YokaMart Platform",
        intro: `${sampleGreeting(c)} our platform review flagged a few items on ${escapeHtml(str(c, "storeName"))}. Don't worry — most stores resolve this in a few minutes.`,
        bodyHtml:
          detailTable([
            { label: "Store", value: esc(c, "storeName") },
            { label: "Review status", value: "Flagged · follow-up required" },
            { label: "Flagged", value: esc(c, "time") },
          ]) +
          infoBox({ title: "What to update", body: escapeHtml(str(c, "flagNote")), tone: "warning" }),
        cta: { label: "Fix in Merchant Studio", href: `${str(c, "appUrl")}/admin/settings`, secondaryLabel: "Contact platform team", secondaryHref: `${str(c, "appUrl")}/contact` },
        footerNote: "Your store remains visible while you make these updates. Reply to this email if you need a hand.",
      });
    },
  },
  {
    id: "new_sale_alert",
    name: "New sale alert (merchant)",
    category: "Store & seller",
    description: "Instant merchant email for every paid order with customer, item, total and a quick view-order CTA.",
    when: "When an order is paid",
    trigger: "Checkout paid / payment webhook",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      const totals = totalsFrom(raw);
      return layout(c, {
        subject: `New sale · ${formatMoney(totals.total)} — order #${str(c, "orderNumber")}`,
        previewText: `${str(c, "customerName")} just paid ${formatMoney(totals.total)} for order #${str(c, "orderNumber")}.`,
        eyebrow: "New order paid",
        title: "You made a sale!",
        accentWord: `${formatMoney(totals.total)} collected.`,
        headerTag: "Sale alert",
        intro: `${sampleGreeting(c)} ${escapeHtml(str(c, "customerName"))} just completed checkout on ${escapeHtml(str(c, "storeName"))}.`,
        bodyHtml:
          statTiles([
            { label: "Order total", value: formatMoney(totals.total) },
            { label: "Items", value: String(itemsFrom(raw).reduce((sum, item) => sum + item.quantity, 0)) },
            { label: "Payment", value: str(c, "paymentMethod") },
          ]) +
          detailTable([
            { label: "Order", value: `#${esc(c, "orderNumber")}` },
            { label: "Customer", value: `${esc(c, "customerName")} · ${esc(c, "email")}` },
            { label: "Placed", value: esc(c, "time") },
            { label: "Payment", value: esc(c, "paymentMethod") },
            { label: "Delivery", value: esc(c, "deliveryMethod") },
          ]),
        cta: { label: "View order", href: `${str(c, "appUrl")}/admin/orders`, secondaryLabel: "Open analytics", secondaryHref: `${str(c, "appUrl")}/admin/analytics` },
        footerNote: "You're receiving this instant sale alert because new-order notifications are enabled in Merchant Studio.",
      });
    },
  },
  {
    id: "low_stock_alert",
    name: "Low stock alert",
    category: "Store & seller",
    description: "Merchant warning when a popular product drops to or below its restock threshold.",
    when: "When product inventory falls to 10 units or fewer",
    trigger: "Product update / stock threshold",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `Low stock alert: ${str(c, "lowStockProduct")}`,
        previewText: `${str(c, "lowStockProduct")} has only ${str(c, "unitsLeft")} units left.`,
        eyebrow: "Inventory alert",
        title: "Running low on stock",
        accentWord: `${str(c, "lowStockProduct")}.`,
        headerTag: "Merchant alert",
        intro: `${sampleGreeting(c)} ${escapeHtml(str(c, "lowStockProduct"))} is down to its last few units. Restock soon to keep it live and avoid missing orders.`,
        bodyHtml:
          statTiles([
            { label: "Units left", value: str(c, "unitsLeft") },
            { label: "Restock at", value: str(c, "restockPoint") },
            { label: "Store", value: str(c, "storeName") },
          ]) +
          infoBox({ title: "Suggested action", body: "Order a new batch today or pause paid promotion until the next delivery lands.", tone: "warning" }),
        cta: { label: "Restock product", href: `${str(c, "appUrl")}/admin/products`, secondaryLabel: "View analytics", secondaryHref: `${str(c, "appUrl")}/admin/analytics` },
        footerNote: "Low stock alerts are sent when inventory drops to 10 units or fewer.",
      });
    },
  },
  {
    id: "payout_sent",
    name: "Payout sent",
    category: "Store & seller",
    description: "Merchant payout confirmation with amount, bank destination, period and arrival estimate.",
    when: "When a store payout is sent to the bank",
    trigger: "Payout run / payout confirmation",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `Payout sent · ${formatMoney(c.payoutAmount)}`,
        previewText: `${formatMoney(c.payoutAmount)} is on its way to your bank account.`,
        eyebrow: "Payout confirmation",
        title: "Your payout is on its way",
        accentWord: `${formatMoney(c.payoutAmount)} sent.`,
        headerTag: "Payments",
        intro: `${sampleGreeting(c)} good news — we've sent your latest ${escapeHtml(str(c, "storeName"))} payout to your bank account.`,
        bodyHtml:
          statTiles([
            { label: "Payout amount", value: formatMoney(c.payoutAmount) },
            { label: "Period", value: str(c, "payoutPeriod") },
            { label: "Arrival", value: str(c, "payoutArrival") },
          ]) +
          detailTable([
            { label: "Bank account", value: esc(c, "payoutBank") },
            { label: "Reference", value: esc(c, "payoutReference") },
            { label: "Sent", value: esc(c, "time") },
          ]) +
          stepsList([
            { title: "Payout initiated", copy: "Funds left your YokaMart balance.", done: true },
            { title: "On the way to your bank", copy: "Bank processing usually completes in 1–2 business days.", done: true },
            { title: "Available in your account", copy: "Check with your bank if it hasn't arrived after 2 business days." },
          ]),
        cta: { label: "View payouts", href: `${str(c, "appUrl")}/admin/analytics`, secondaryLabel: "Store settings", secondaryHref: `${str(c, "appUrl")}/admin/settings` },
        footerNote: "Payout fees and commissions are already reflected in the amount sent.",
      });
    },
  },
  {
    id: "plan_updated",
    name: "Plan updated / billing receipt",
    category: "Store & seller",
    description: "Plan change confirmation with billing cycle, price, renewal date and included benefits.",
    when: "When a store changes plan or switches monthly/yearly billing",
    trigger: "Store builder launch / plan change",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `Your YokaMart plan is now ${str(c, "planName")}`,
        previewText: `${str(c, "planName")} · ${str(c, "planPrice")} · renews ${str(c, "renewalDate")}.`,
        eyebrow: "Billing & plan",
        title: "Plan updated",
        accentWord: `${str(c, "planName")}.`,
        headerTag: "Billing receipt",
        intro: `${sampleGreeting(c)} your YokaMart subscription for ${escapeHtml(str(c, "storeName"))} has been updated. Here's your billing summary.`,
        bodyHtml:
          detailTable([
            { label: "Plan", value: esc(c, "planName") },
            { label: "Billing cycle", value: esc(c, "billingCycle") },
            { label: "Price", value: escapeHtml(str(c, "planPrice")) },
            { label: "Next renewal", value: esc(c, "renewalDate") },
            { label: "Store", value: esc(c, "storeName") },
          ]) +
          bulletList([
            str(c, "planName").toLowerCase().includes("pro")
              ? "<strong>0% selling fees</strong> on every native YokaMart order."
              : "<strong>Low 4% fee</strong> per sale on native YokaMart orders.",
            "Store builder, custom domain preview, analytics and sale alerts included.",
            "Yearly billing saves 20% compared with paying monthly.",
          ]),
        cta: { label: "Manage my plan", href: `${str(c, "appUrl")}/admin/integrations`, secondaryLabel: "Open dashboard", secondaryHref: str(c, "workspaceUrl") },
        footerNote: "This is a demo billing receipt — no real charge has been made.",
      });
    },
  },

  /* ----------------------------- Orders & payments ---------------------------- */
  {
    id: "order_confirmation",
    name: "Order confirmation",
    category: "Orders & payments",
    description: "Full order confirmation with itemised summary, totals, delivery address and tracking CTA.",
    when: "Immediately after checkout payment succeeds",
    trigger: "Checkout → Payment successful",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      const items = itemsFrom(raw);
      const totals = totalsFrom(raw);
      return layout(c, {
        subject: `Order ${str(c, "orderNumber")} confirmed`,
        previewText: `Thanks ${str(c, "firstName")} — your order #${str(c, "orderNumber")} is confirmed and being prepared.`,
        eyebrow: "Order confirmed",
        title: "Order confirmed.",
        accentWord: `Thank you, ${str(c, "firstName")}.`,
        headerTag: "Order update",
        intro: `${sampleGreeting(c)} we've received your order and our team is already getting it ready. Here's everything you ordered.`,
        bodyHtml:
          orderItemsTable(items, totals) +
          detailTable([
            { label: "Order number", value: `#${esc(c, "orderNumber")}`, strong: true },
            { label: "Payment", value: esc(c, "paymentMethod") },
            { label: "Delivery", value: esc(c, "deliveryMethod") },
            { label: "Shipping to", value: esc(c, "deliveryAddress") },
            { label: "Estimated delivery", value: "1–2 business days" },
          ]),
        cta: { label: "Track my order", href: str(c, "trackUrl"), secondaryLabel: "View order details", secondaryHref: str(c, "orderUrl") },
        footerNote: "Need to change something? Contact us within 30 minutes of ordering and we'll do our best to help.",
      });
    },
  },
  {
    id: "payment_receipt",
    name: "Payment receipt",
    category: "Orders & payments",
    description: "Official payment receipt with amount paid, method, transaction ID and invoice summary.",
    when: "When a payment is successfully captured",
    trigger: "Checkout paid / payment webhook",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      const totals = totalsFrom(raw);
      return layout(c, {
        subject: `Payment receipt for order ${str(c, "orderNumber")}`,
        previewText: `Payment of ${formatMoney(totals.total)} received for order #${str(c, "orderNumber")}.`,
        eyebrow: "Payment receipt",
        title: "Payment received.",
        accentWord: `${formatMoney(totals.total)} paid.`,
        headerTag: "Receipt",
        intro: `${sampleGreeting(c)} this confirms your payment for order #${escapeHtml(str(c, "orderNumber"))} was successful.`,
        bodyHtml:
          statTiles([
            { label: "Amount paid", value: formatMoney(totals.total) },
            { label: "Method", value: str(c, "paymentMethod") },
            { label: "Status", value: "Paid" },
          ]) +
          detailTable([
            { label: "Order number", value: `#${esc(c, "orderNumber")}` },
            { label: "Transaction ID", value: esc(c, "transactionId") },
            { label: "Paid on", value: esc(c, "time") },
            { label: "Billed to", value: esc(c, "email") },
            { label: "Receipt reference", value: `RCPT-${esc(c, "orderNumber")}` },
          ]),
        cta: { label: "View order", href: str(c, "orderUrl"), secondaryLabel: "Browse store", secondaryHref: `${str(c, "appUrl")}/shop` },
        footerNote: "Keep this receipt for your records. Virtual card statements show YOKAMART.",
      });
    },
  },
  {
    id: "payment_pending",
    name: "Payment pending",
    category: "Orders & payments",
    description: "Instructions when payment is awaiting bank transfer or cash on delivery confirmation.",
    when: "When an order payment is pending / awaiting collection",
    trigger: "Bank transfer checkout / Cash on Delivery",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      const totals = totalsFrom(raw);
      return layout(c, {
        subject: `Payment pending for order ${str(c, "orderNumber")}`,
        previewText: `Complete your payment of ${formatMoney(totals.total)} to lock in order #${str(c, "orderNumber")}.`,
        eyebrow: "Payment pending",
        title: "Almost there — payment pending",
        accentWord: "your order is held.",
        headerTag: "Order update",
        intro: `${sampleGreeting(c)} your order #${escapeHtml(str(c, "orderNumber"))} is saved, but we're still waiting for payment of ${formatMoney(totals.total)}.`,
        bodyHtml:
          infoBox({
            title: "How to complete payment",
            body: `Use reference <strong>${escapeHtml(str(c, "paymentReference"))}</strong> and pay ${formatMoney(totals.total)} via bank transfer or your selected method. Your order is reserved for 24 hours.`,
            tone: "warning",
          }) +
          detailTable([
            { label: "Order number", value: `#${esc(c, "orderNumber")}` },
            { label: "Amount due", value: formatMoney(totals.total), strong: true },
            { label: "Payment method", value: esc(c, "paymentMethod") },
            { label: "Payment reference", value: esc(c, "paymentReference") },
            { label: "Reserved until", value: "24 hours after order" },
          ]),
        cta: { label: "Complete payment", href: str(c, "orderUrl"), secondaryLabel: "Contact support", secondaryHref: `${str(c, "appUrl")}/contact` },
        footerNote: "Once payment clears, you'll receive an order confirmation and payment receipt.",
      });
    },
  },
  {
    id: "payment_failed",
    name: "Payment failed",
    category: "Orders & payments",
    description: "Clear failure reason with retry CTA and reassurance that the bag is saved.",
    when: "When a payment attempt fails or is declined",
    trigger: "Failed payment / payment webhook",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      const totals = totalsFrom(raw);
      return layout(c, {
        subject: `Payment failed for order ${str(c, "orderNumber")}`,
        previewText: "Your payment didn't go through — no charge was made. Retry in one click.",
        eyebrow: "Payment failed",
        title: "Payment didn't go through",
        accentWord: "no charge was made.",
        headerTag: "Action needed",
        intro: `${sampleGreeting(c)} we couldn't complete the ${formatMoney(totals.total)} payment for order #${escapeHtml(str(c, "orderNumber"))}. Don't worry — your bag is saved.`,
        bodyHtml:
          infoBox({ title: "Why it failed", body: escapeHtml(str(c, "paymentReason")), tone: "danger" }) +
          detailTable([
            { label: "Order number", value: `#${esc(c, "orderNumber")}` },
            { label: "Amount", value: formatMoney(totals.total) },
            { label: "Payment method", value: esc(c, "paymentMethod") },
            { label: "Attempted", value: esc(c, "time") },
          ]),
        cta: { label: "Retry payment", href: str(c, "checkoutUrl") || `${str(c, "appUrl")}/checkout`, secondaryLabel: "Contact support", secondaryHref: `${str(c, "appUrl")}/contact` },
        footerNote: "If your bank shows a pending authorization, it will drop off automatically within 3–5 business days.",
      });
    },
  },
  {
    id: "order_processing",
    name: "Order processing",
    category: "Orders & payments",
    description: "Fulfilment update letting the customer know the order is being packed and what happens next.",
    when: "When the store moves an order to Processing",
    trigger: "Orders → Status: Processing",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      const items = itemsFrom(raw);
      return layout(c, {
        subject: `We're preparing order ${str(c, "orderNumber")}`,
        previewText: "Your order is being packed by the store and will ship soon.",
        eyebrow: "Order processing",
        title: "We're getting it ready.",
        accentWord: "packed with care.",
        headerTag: "Order update",
        intro: `${sampleGreeting(c)} order #${escapeHtml(str(c, "orderNumber"))} is now being prepared at the store. We'll email your tracking details the moment it ships.`,
        bodyHtml:
          stepsList([
            { title: "Order confirmed", copy: "Payment received and order logged.", done: true },
            { title: "Being prepared", copy: "Items picked, quality checked and packed.", done: true },
            { title: "Handed to courier", copy: "Tracking number arrives by email." },
            { title: "Delivered", copy: "Estimated 1–2 business days after dispatch." },
          ]) +
          orderItemsTable(items) +
          detailTable([
            { label: "Order number", value: `#${esc(c, "orderNumber")}` },
            { label: "Delivery", value: esc(c, "deliveryMethod") },
            { label: "Shipping to", value: esc(c, "deliveryAddress") },
          ]),
        cta: { label: "Track my order", href: str(c, "trackUrl") },
        footerNote: "Delivery estimates start when your parcel leaves the store hub.",
      });
    },
  },
  {
    id: "order_shipped",
    name: "Order shipped / dispatched",
    category: "Orders & payments",
    description: "Dispatch notice with carrier, tracking number, ETA and a progress timeline.",
    when: "When the store marks an order as Shipped",
    trigger: "Orders → Status: Shipped",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `Order ${str(c, "orderNumber")} has shipped`,
        previewText: `Your parcel is on its way · tracking ${str(c, "trackingNumber")}.`,
        eyebrow: "Order shipped",
        title: "It's on the way.",
        accentWord: "Track every step.",
        headerTag: "Shipping update",
        intro: `${sampleGreeting(c)} great news — order #${escapeHtml(str(c, "orderNumber"))} has left ${escapeHtml(str(c, "storeName"))} and is heading to you.`,
        bodyHtml:
          statTiles([
            { label: "Carrier", value: str(c, "carrier") },
            { label: "Tracking", value: str(c, "trackingNumber") },
            { label: "ETA", value: "1–2 business days" },
          ]) +
          stepsList([
            { title: "Order confirmed", copy: "Payment received.", done: true },
            { title: "Packed & dispatched", copy: `Handed to ${escapeHtml(str(c, "carrier"))}.`, done: true },
            { title: "Out for delivery", copy: "We'll email you when the courier is close." },
            { title: "Delivered", copy: "Signed for at your delivery address." },
          ]) +
          detailTable([
            { label: "Tracking number", value: esc(c, "trackingNumber"), strong: true },
            { label: "Delivery address", value: esc(c, "deliveryAddress") },
            { label: "Dispatched", value: esc(c, "time") },
          ]),
        cta: { label: "Track parcel", href: str(c, "trackUrl") },
        footerNote: "Tracking can take a few hours to show its first scan after dispatch.",
      });
    },
  },
  {
    id: "order_out_for_delivery",
    name: "Out for delivery",
    category: "Orders & payments",
    description: "Delivery-day notice with courier name, time window and address.",
    when: "When the parcel is with the courier for delivery today",
    trigger: "Shipping → Out for delivery",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `Out for delivery: order ${str(c, "orderNumber")}`,
        previewText: `Your order arrives today between ${str(c, "deliveryWindow")}.`,
        eyebrow: "Out for delivery",
        title: "Arriving today.",
        accentWord: "keep your phone close.",
        headerTag: "Delivery day",
        intro: `${sampleGreeting(c)} your YokaMart order #${escapeHtml(str(c, "orderNumber"))} is with the courier and on its way to your address today.`,
        bodyHtml:
          statTiles([
            { label: "Delivery window", value: str(c, "deliveryWindow") },
            { label: "Courier", value: str(c, "courier") },
            { label: "Tracking", value: str(c, "trackingNumber") },
          ]) +
          detailTable([
            { label: "Delivering to", value: esc(c, "deliveryAddress") },
            { label: "Order number", value: `#${esc(c, "orderNumber")}` },
          ]) +
          infoBox({ title: "Delivery tip", body: "Our courier will call or message when they arrive. Please have someone available to receive your parcel.", tone: "info" }),
        cta: { label: "Track live", href: str(c, "trackUrl") },
        footerNote: "If you need to change the delivery instructions, reply to this email as soon as possible.",
      });
    },
  },
  {
    id: "order_delivered",
    name: "Order delivered + review request",
    category: "Orders & payments",
    description: "Delivery confirmation with signed-by details and a review CTA.",
    when: "When the store marks an order as Delivered",
    trigger: "Orders → Status: Delivered",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      const items = itemsFrom(raw);
      return layout(c, {
        subject: `Delivered: order ${str(c, "orderNumber")} — enjoy!`,
        previewText: "Your YokaMart order has been delivered. Tell us how it went.",
        eyebrow: "Order delivered",
        title: "Delivered with care.",
        accentWord: "Enjoy your order.",
        headerTag: "Delivered",
        intro: `${sampleGreeting(c)} your order #${escapeHtml(str(c, "orderNumber"))} has been delivered. We hope it was worth the wait.`,
        bodyHtml:
          statTiles([
            { label: "Delivered", value: esc(c, "time") },
            { label: "Signed for by", value: esc(c, "signedBy") },
            { label: "Order", value: `#${esc(c, "orderNumber")}` },
          ]) +
          orderItemsTable(items) +
          infoBox({ title: "How did we do?", body: "Leave a quick review — it takes under a minute and helps the next shopper choose with confidence.", tone: "success" }),
        cta: { label: "Leave a review", href: `${str(c, "appUrl")}/account?tab=orders`, secondaryLabel: "View order", secondaryHref: str(c, "orderUrl") },
        footerNote: "Not right? You have 30 days from delivery to start a return from your account.",
      });
    },
  },
  {
    id: "order_cancelled",
    name: "Order cancelled",
    category: "Orders & payments",
    description: "Cancellation notice with reason, item list and refund status/next steps.",
    when: "When an order is cancelled by the customer or store",
    trigger: "Orders → Status: Cancelled",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      const items = itemsFrom(raw);
      const totals = totalsFrom(raw);
      return layout(c, {
        subject: `Order ${str(c, "orderNumber")} cancelled`,
        previewText: `Order #${str(c, "orderNumber")} was cancelled. See refund details inside.`,
        eyebrow: "Order cancelled",
        title: "Your order was cancelled",
        accentWord: "here's what happens next.",
        headerTag: "Order update",
        intro: `${sampleGreeting(c)} order #${escapeHtml(str(c, "orderNumber"))} has been cancelled. We're sorry for any inconvenience this causes.`,
        bodyHtml:
          infoBox({ title: "Reason for cancellation", body: escapeHtml(str(c, "cancelReason")), tone: "danger" }) +
          detailTable([
            { label: "Order number", value: `#${esc(c, "orderNumber")}` },
            { label: "Cancelled on", value: esc(c, "time") },
            { label: "Amount paid", value: formatMoney(totals.total) },
            { label: "Refund status", value: "Refund initiated to original method", strong: true },
            { label: "Refund reference", value: esc(c, "refundReference") },
          ]) +
          orderItemsTable(items),
        cta: { label: "Browse the shop", href: `${str(c, "appUrl")}/shop`, secondaryLabel: "Contact support", secondaryHref: `${str(c, "appUrl")}/contact` },
        footerNote: "Refunds usually appear within 5–10 business days depending on your bank.",
      });
    },
  },
  {
    id: "order_refunded",
    name: "Refund processed",
    category: "Orders & payments",
    description: "Refund confirmation with amount, destination, reference and expected arrival window.",
    when: "When an order is refunded",
    trigger: "Orders → Status: Refunded",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      const refundAmount = Number(c.refundAmount) || totalsFrom(raw).total;
      return layout(c, {
        subject: `Refund processed for order ${str(c, "orderNumber")}`,
        previewText: `Your refund of ${formatMoney(refundAmount)} has been processed.`,
        eyebrow: "Refund processed",
        title: "Your refund is on its way",
        accentWord: `${formatMoney(refundAmount)} processed.`,
        headerTag: "Payment update",
        intro: `${sampleGreeting(c)} we've processed your refund for order #${escapeHtml(str(c, "orderNumber"))}. It's heading back to your original payment method.`,
        bodyHtml:
          statTiles([
            { label: "Refund amount", value: formatMoney(refundAmount) },
            { label: "Method", value: "Original payment" },
            { label: "Arrival", value: "5–10 business days" },
          ]) +
          detailTable([
            { label: "Order number", value: `#${esc(c, "orderNumber")}` },
            { label: "Refund method", value: esc(c, "refundMethod") },
            { label: "Refund reference", value: esc(c, "refundReference") },
            { label: "Processed on", value: esc(c, "time") },
          ]),
        cta: { label: "View order", href: str(c, "orderUrl"), secondaryLabel: "Contact support", secondaryHref: `${str(c, "appUrl")}/contact` },
        footerNote: "Bank processing times vary. If the refund isn't showing after 10 business days, reply to this email.",
      });
    },
  },
  {
    id: "return_requested",
    name: "Return request received",
    category: "Orders & payments",
    description: "Acknowledges a return request with RMA number, return window, items and the drop-off steps ahead.",
    when: "When a shopper starts a return from their account",
    trigger: "Account → Start a return",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      const items = itemsFrom(raw);
      return layout(c, {
        subject: `Return request received for order ${str(c, "orderNumber")}`,
        previewText: `Your return request is in — RMA ${str(c, "returnRma")}. We'll review it right away.`,
        eyebrow: "Return requested",
        title: "We've got your return request.",
        accentWord: "Here's what happens next.",
        headerTag: "Returns",
        intro: `${sampleGreeting(c)} we've received your return request for order #${escapeHtml(str(c, "orderNumber"))}. Our team reviews every request within one business day — here are your reference details.`,
        bodyHtml:
          detailTable([
            { label: "Return number", value: esc(c, "returnRma"), strong: true },
            { label: "Order number", value: `#${esc(c, "orderNumber")}` },
            { label: "Reason", value: esc(c, "returnReason") },
            { label: "Return window", value: esc(c, "returnBy") },
            { label: "Refund method", value: esc(c, "refundMethod") },
            { label: "Requested", value: esc(c, "time") },
          ]) +
          orderItemsTable(items) +
          stepsList([
            { title: "Request received", copy: "We've logged your return and notified the store.", done: true },
            { title: "We review and approve", copy: "Usually within one business day. You'll get your prepaid label by email." },
            { title: "Drop off your parcel", copy: "Any Yoka Express pickup point — keep the receipt until your refund arrives." },
            { title: "Refund processed", copy: "2–3 business days after we receive the parcel." },
          ]),
        cta: { label: "View my orders", href: `${str(c, "appUrl")}/account?tab=orders`, secondaryLabel: "Contact support", secondaryHref: `${str(c, "appUrl")}/contact` },
        footerNote: "Returns are free within 30 days of delivery. Items should be unused and in their original condition.",
      });
    },
  },
  {
    id: "return_approved",
    name: "Return approved",
    category: "Orders & payments",
    description: "Return authorisation with RMA number, items, free label and drop-off instructions.",
    when: "When a return request is approved",
    trigger: "Returns → Approved",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      const items = itemsFrom(raw);
      return layout(c, {
        subject: `Return approved for order ${str(c, "orderNumber")}`,
        previewText: `Your return is approved — RMA ${str(c, "returnRma")} and label are ready.`,
        eyebrow: "Return approved",
        title: "Return approved.",
        accentWord: "Your label is ready.",
        headerTag: "Returns",
        intro: `${sampleGreeting(c)} your return request for order #${escapeHtml(str(c, "orderNumber"))} has been approved. Pack the items securely and use your prepaid label.`,
        bodyHtml:
          detailTable([
            { label: "Return number", value: esc(c, "returnRma"), strong: true },
            { label: "Return by", value: esc(c, "returnBy") },
            { label: "Refund method", value: esc(c, "refundMethod") },
            { label: "Drop-off", value: "Any Yoka Express pickup point" },
          ]) +
          orderItemsTable(items) +
          stepsList([
            { title: "Pack your items", copy: "Include all accessories and original packaging where possible.", done: true },
            { title: "Attach the return label", copy: "We've included a prepaid label — no printing cost to you.", done: true },
            { title: "Drop off at a Yoka Express point", copy: "Keep the receipt until your refund lands." },
            { title: "Refund processed", copy: "Usually 2–3 business days after we receive the parcel." },
          ]),
        cta: { label: "Print return label", href: `${str(c, "appUrl")}/account?tab=orders`, secondaryLabel: "Contact support", secondaryHref: `${str(c, "appUrl")}/contact` },
        footerNote: "Items should be unused and in their original condition. Returns are free within 30 days.",
      });
    },
  },
  {
    id: "return_declined",
    name: "Return request declined",
    category: "Orders & payments",
    description: "Clear, kind explanation when a return request can't be approved, with the reason and support next step.",
    when: "When the store declines a return request",
    trigger: "Returns → Declined",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `Return request update for order ${str(c, "orderNumber")}`,
        previewText: `An update on your return request for order #${str(c, "orderNumber")}.`,
        eyebrow: "Return update",
        title: "About your return request",
        accentWord: "here's the update.",
        headerTag: "Returns",
        intro: `${sampleGreeting(c)} thanks for your patience while we reviewed your return request for order #${escapeHtml(str(c, "orderNumber"))}. Unfortunately, we can't approve this return as requested.`,
        bodyHtml:
          infoBox({ title: "Why this return wasn't approved", body: escapeHtml(str(c, "returnDeclineReason")), tone: "danger" }) +
          detailTable([
            { label: "Order number", value: `#${esc(c, "orderNumber")}` },
            { label: "Return number", value: esc(c, "returnRma") },
            { label: "Reviewed", value: esc(c, "time") },
            { label: "Support", value: esc(c, "supportEmail") },
          ]),
        cta: { label: "Contact support", href: `${str(c, "appUrl")}/contact`, secondaryLabel: "View my orders", secondaryHref: `${str(c, "appUrl")}/account?tab=orders` },
        footerNote: "If you have more information or photos that can help us take another look, just reply to this email.",
      });
    },
  },
  {
    id: "return_received",
    name: "Return received",
    category: "Orders & payments",
    description: "Confirms the returned parcel is back with the store, with the quality-check and refund timeline.",
    when: "When the store receives the returned parcel",
    trigger: "Returns → Mark received",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      const items = itemsFrom(raw);
      return layout(c, {
        subject: `We've received your return — order ${str(c, "orderNumber")}`,
        previewText: "Your return has arrived. Your refund is being processed now.",
        eyebrow: "Return received",
        title: "Your return has arrived safely.",
        accentWord: "Refund on the way.",
        headerTag: "Returns",
        intro: `${sampleGreeting(c)} we've received your returned parcel for order #${escapeHtml(str(c, "orderNumber"))}. Our team is checking everything now and your refund will be issued to your original payment method.`,
        bodyHtml:
          statTiles([
            { label: "Return number", value: str(c, "returnRma") },
            { label: "Refund amount", value: formatMoney(Number(c.refundAmount) || totalsFrom(raw).total) },
            { label: "Timeline", value: "2–3 business days" },
          ]) +
          detailTable([
            { label: "Order number", value: `#${esc(c, "orderNumber")}` },
            { label: "Received", value: esc(c, "time") },
            { label: "Refund method", value: esc(c, "refundMethod") },
            { label: "Refund reference", value: esc(c, "refundReference") },
          ]) +
          orderItemsTable(items) +
          stepsList([
            { title: "Parcel received", copy: "Your return reached our studio.", done: true },
            { title: "Quality check", copy: "We're confirming the items are in their original condition.", done: true },
            { title: "Refund issued", copy: "We'll send a separate confirmation the moment your refund is processed." },
            { title: "Bank posts refund", copy: "Usually 5–10 business days after processing, depending on your bank." },
          ]),
        cta: { label: "View my orders", href: `${str(c, "appUrl")}/account?tab=orders`, secondaryLabel: "Contact support", secondaryHref: `${str(c, "appUrl")}/contact` },
        footerNote: "You'll receive another email with your refund reference as soon as the refund is processed.",
      });
    },
  },
  {
    id: "abandoned_checkout",
    name: "Abandoned checkout reminder",
    category: "Orders & payments",
    description: "Friendly nudge when an item is left in the bag or checkout is abandoned, with saved items and urgency.",
    when: "When a shopper leaves checkout with items still in their bag",
    trigger: "Checkout → Shopper leaves with cart items",
    transactional: false,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      const items = itemsFrom(raw);
      const totals = totalsFrom(raw);
      return layout(c, {
        subject: "You left something in your bag",
        previewText: "Your YokaMart picks are still waiting — complete your order before they sell out.",
        eyebrow: "Your bag is saved",
        title: "Still thinking it over?",
        accentWord: "Your bag is waiting.",
        headerTag: "Reminder",
        intro: `${sampleGreeting(c)} your YokaMart bag is still saved on this device. We've held your items for a little while — here's what's inside.`,
        bodyHtml:
          orderItemsTable(items, totals) +
          infoBox({ title: "Why shoppers check out now", body: "Fast 1–2 day delivery, 30-day easy returns and secure checkout with your preferred payment method.", tone: "info" }),
        cta: { label: "Complete checkout", href: str(c, "abandonedUrl"), secondaryLabel: "Back to shop", secondaryHref: `${str(c, "appUrl")}/shop` },
        footerNote: "You're receiving this reminder because an item was left in your bag. You can opt out of reminders in email preferences.",
      });
    },
  },
  {
    id: "back_in_stock",
    name: "Back in stock alert",
    category: "Orders & payments",
    description: "Drop alert when a watched product is restocked, with price and direct product CTA.",
    when: "When a product returns to stock for a subscribed shopper",
    trigger: "Inventory → Back in stock",
    transactional: false,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `Back in stock: ${str(c, "productName")}`,
        previewText: `${str(c, "productName")} is back — limited quantities available.`,
        eyebrow: "Back in stock",
        title: "It's back in stock.",
        accentWord: "Get it before it goes.",
        headerTag: "Drop alert",
        intro: `${sampleGreeting(c)} the product you've been waiting for — ${escapeHtml(str(c, "productName"))} — is back on the shelf.`,
        bodyHtml:
          statTiles([
            { label: "Product", value: str(c, "productName") },
            { label: "Price", value: formatMoney(c.productPrice) },
            { label: "Availability", value: "In stock now" },
          ]) +
          infoBox({ title: "Limited run", body: "Restocks on popular items often sell through within 24 hours. Your bag isn't reserved until checkout.", tone: "warning" }),
        cta: { label: "Shop now", href: str(c, "productUrl"), secondaryLabel: "Browse new in", secondaryHref: `${str(c, "appUrl")}/shop?category=new` },
        footerNote: "You're receiving this because you asked to be notified when this product returned.",
      });
    },
  },
  {
    id: "stock_watch_confirmation",
    name: "Back-in-stock watch confirmed",
    category: "Orders & payments",
    description: "Confirms a shopper is watching a sold-out product and will be emailed the moment it returns.",
    when: "When a shopper asks to be notified about a sold-out product",
    trigger: "Product page → Notify me when back",
    transactional: false,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `We'll tell you when ${str(c, "productName")} is back`,
        previewText: `You're on the list for ${str(c, "productName")}. We'll email you the moment it's back in stock.`,
        eyebrow: "Stock alert",
        title: "You're on the list.",
        accentWord: "We'll let you know.",
        headerTag: "Back in stock",
        intro: `${sampleGreeting(c)} thanks for your interest in ${escapeHtml(str(c, "productName"))}. It's sold out right now, so we've added you to the back-in-stock list.`,
        bodyHtml:
          detailTable([
            { label: "Product", value: esc(c, "productName") },
            { label: "Price", value: formatMoney(c.productPrice) },
            { label: "Status", value: "Watching stock" },
            { label: "Added", value: esc(c, "time") },
          ]) +
          infoBox({ title: "What happens next", body: "As soon as the store restocks this item, we'll send you a single email with a direct link to shop it. No need to keep refreshing the page.", tone: "info" }),
        cta: { label: "View product", href: str(c, "productUrl"), secondaryLabel: "Email preferences", secondaryHref: emailPrefsUrl(str(c, "appUrl"), str(c, "email")) },
        footerNote: "You're receiving this because you asked to be notified when this product is back in stock.",
      });
    },
  },

  /* ---------------------------- Marketing & support --------------------------- */
  {
    id: "newsletter_welcome",
    name: "Newsletter welcome",
    category: "Marketing & support",
    description: "Newsletter opt-in confirmation with 15% welcome code, what to expect and unsubscribe link.",
    when: "When someone subscribes from the footer newsletter form",
    trigger: "Footer → Newsletter subscribe",
    transactional: false,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: "Welcome to the list — here's 15% off",
        previewText: "You're in. Use WELCOME15 for 15% off your first order.",
        eyebrow: "Newsletter",
        title: "You're on the list.",
        accentWord: "Enjoy 15% off.",
        headerTag: "Newsletter",
        intro: `${sampleGreeting(c)} welcome to the YokaMart newsletter — new drops, member prices and genuinely useful finds, delivered weekly.`,
        bodyHtml:
          infoBox({ title: "Your welcome code", body: "Use <strong>WELCOME15</strong> at checkout for 15% off your first order.", tone: "success" }) +
          bulletList([
            "Thursday drops before they reach the main shop.",
            "Member-only prices and early access to sales.",
            "Buying guides, desk setups and home edits curated by our team.",
          ]),
        cta: { label: "Shop the edit", href: `${str(c, "appUrl")}/shop`, secondaryLabel: "Manage preferences", secondaryHref: emailPrefsUrl(str(c, "appUrl"), str(c, "email")) },
        footerNote: "You're receiving this because you signed up to the YokaMart newsletter. Unsubscribe any time — it won't affect your order updates.",
      });
    },
  },
  {
    id: "yoka_club_welcome",
    name: "Yoka Club welcome",
    category: "Marketing & support",
    description: "Yoka Club onboarding with member perks, points balance and member-only CTA.",
    when: "When someone joins Yoka Club from the footer or account",
    trigger: "Footer → Join the Yoka Club",
    transactional: false,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: "Welcome to Yoka Club",
        previewText: "Early access, member prices and rewards are now yours.",
        eyebrow: "Yoka Club",
        title: "Your Yoka Club perks are live.",
        accentWord: "Welcome in.",
        headerTag: "Yoka Club",
        intro: `${sampleGreeting(c)} you're officially a Yoka Club member. Expect first looks, better prices and rewards every time you shop.`,
        bodyHtml:
          statTiles([
            { label: "Points balance", value: formatNumber(c.points) },
            { label: "Member tier", value: "All-star" },
            { label: "Next reward", value: "160 pts to $25" },
          ]) +
          bulletList([
            "<strong>Early access</strong> to every Thursday drop.",
            "<strong>Member-only prices</strong> on selected tech, fashion and home picks.",
            "<strong>Birthday treat</strong> and bonus points on YokaMart weekends.",
          ]),
        cta: { label: "Explore member picks", href: `${str(c, "appUrl")}/shop?category=deals`, secondaryLabel: "View account", secondaryHref: `${str(c, "appUrl")}/account` },
        footerNote: "Yoka Club is free to join. Manage email preferences or unsubscribe any time.",
      });
    },
  },
  {
    id: "contact_confirmation",
    name: "Contact form confirmation",
    category: "Marketing & support",
    description: "Support ticket acknowledgement with reference, topic, message copy and response time.",
    when: "When a shopper submits the contact form or support message",
    trigger: "Contact page / Account → Support",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `We received your message (${str(c, "ticketId")})`,
        previewText: `Reference ${str(c, "ticketId")} — our team will reply shortly.`,
        eyebrow: "Support request",
        title: "Message received.",
        accentWord: "We're on it.",
        headerTag: "YokaMart Care",
        intro: `${sampleGreeting(c)} thanks for reaching out. Your message is with our support team and we'll reply as soon as possible.`,
        bodyHtml:
          detailTable([
            { label: "Reference", value: esc(c, "ticketId"), strong: true },
            { label: "Topic", value: esc(c, "ticketTopic") },
            { label: "Received", value: esc(c, "time") },
            { label: "Typical response", value: "Within 2 hours (8am–10pm WAT)" },
          ]) +
          infoBox({ title: "Your message", body: escapeHtml(str(c, "ticketMessage")), tone: "info" }),
        cta: { label: "Visit help centre", href: `${str(c, "appUrl")}/contact`, secondaryLabel: "Track an order", secondaryHref: `${str(c, "appUrl")}/orders` },
        footerNote: "You can reply directly to this email to add more detail to your request.",
      });
    },
  },
  {
    id: "support_request_alert",
    name: "New support request (merchant)",
    category: "Marketing & support",
    description: "Alerts the store owner or support inbox when a shopper sends a message or opens a support request.",
    when: "When a shopper submits the contact form or an account support message",
    trigger: "Contact form / Account → Support → New ticket",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      const fromEmail = str(c, "customerEmail") || str(c, "email");
      const name = str(c, "customerName");
      return layout(c, {
        subject: `New support request ${str(c, "ticketId")}: ${str(c, "ticketSubject")}`,
        previewText: `${name} sent a message — ${str(c, "ticketTopic")}.`,
        eyebrow: "Support inbox",
        title: "New support request",
        accentWord: "needs a reply.",
        headerTag: "Merchant alert",
        intro: `${escapeHtml(name || "A customer")} just sent a message through ${escapeHtml(str(c, "storeName"))}. Reply within two hours during opening times to keep shoppers happy.`,
        bodyHtml:
          detailTable([
            { label: "Customer", value: esc(c, "customerName") },
            { label: "Email", value: escapeHtml(fromEmail) },
            { label: "Topic", value: esc(c, "ticketTopic") },
            { label: "Reference", value: esc(c, "ticketId"), strong: true },
            { label: "Received", value: esc(c, "time") },
          ]) +
          infoBox({ title: "Message", body: escapeHtml(str(c, "ticketMessage")), tone: "info" }),
        cta: { label: "Reply to customer", href: `mailto:${fromEmail}?subject=${encodeURIComponent(`Re: ${str(c, "ticketSubject")} (${str(c, "ticketId")})`)}`, secondaryLabel: "Open Merchant Studio", secondaryHref: `${str(c, "appUrl")}/admin` },
        footerNote: "You're receiving this because customer support notifications are enabled for this store.",
      });
    },
  },
  {
    id: "support_reply",
    name: "Support reply",
    category: "Marketing & support",
    description: "Human support reply threaded to the customer's ticket with ticket reference and reply CTA.",
    when: "When a support agent replies to a ticket",
    trigger: "Support → Agent reply",
    transactional: true,
    build: (raw = {}) => {
      const c = ctxFrom(raw);
      return layout(c, {
        subject: `Re: ${str(c, "ticketSubject")} (${str(c, "ticketId")})`,
        previewText: `An update on your YokaMart support request ${str(c, "ticketId")}.`,
        eyebrow: "Support update",
        title: "Here's an update from our team",
        accentWord: "we've got you.",
        headerTag: "YokaMart Care",
        intro: `${sampleGreeting(c)} thanks for your patience while we looked into your ${escapeHtml(str(c, "ticketSubject")).toLowerCase()} request.`,
        bodyHtml:
          infoBox({ title: "Reply from YokaMart Care", body: escapeHtml(str(c, "agentReply")), tone: "success" }) +
          detailTable([
            { label: "Ticket", value: esc(c, "ticketId") },
            { label: "Subject", value: esc(c, "ticketSubject") },
            { label: "Related to", value: esc(c, "reference") },
          ]),
        cta: { label: "Reply to support", href: `${str(c, "appUrl")}/contact`, secondaryLabel: "Track my order", secondaryHref: str(c, "trackUrl") },
        footerNote: "If this resolved your question, no reply is needed — we're glad to help.",
      });
    },
  },
];

export const EMAIL_TEMPLATE_MAP = Object.fromEntries(
  EMAIL_TEMPLATES.map((template) => [template.id, template]),
) as Record<EmailTemplateId, EmailTemplateDefinition>;

export function renderEmailTemplate(id: EmailTemplateId, vars: EmailVars = {}): EmailContent {
  const template = EMAIL_TEMPLATE_MAP[id];
  if (!template) throw new Error(`Unknown email template: ${id}`);
  return template.build(vars);
}

export interface EmailPreview {
  id: EmailTemplateId;
  name: string;
  category: EmailCategory;
  description: string;
  when: string;
  trigger: string;
  transactional: boolean;
  subject: string;
  previewText: string;
  html: string;
  text: string;
}

export function getEmailPreviews(): EmailPreview[] {
  return EMAIL_TEMPLATES.map((template) => {
    const content = template.build();
    return {
      id: template.id,
      name: template.name,
      category: template.category,
      description: template.description,
      when: template.when,
      trigger: template.trigger,
      transactional: template.transactional,
      ...content,
    };
  });
}
