# YokaMart

YokaMart is a premium, full-bleed e-commerce storefront (desktop + mobile), a verified multi-store Merchant Studio admin, an installable Progressive Web App and a complete **42-template email system** with preview gallery, Email Studio and outbox. It includes customer/store-owner authentication, seller onboarding, a store builder, platform admin, real product colour photos, 12 theme colours with **Emerald** as the default, persistent browser-demo data and an offline-ready installed app.

Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 and lucide-react. Data is stored locally in the browser for the demo.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000 (development)
```

Production build (required for the PWA service worker and offline mode):

```bash
npm run build
npm start        # http://localhost:3000 (production)
```

Open `http://localhost:3000` while the server is running. For the installed/offline app, open `http://localhost:3000/download` or click **Get app** in the header.

## PWA — install & view offline

- **Manifest:** `/manifest.webmanifest` — standalone display, green theme `#0e7a5f`, 192/512/maskable icons, shortcuts and `/download` shortcut.
- **Service worker:** `/public/sw.js` — precaches the app shell, core pages, JS/CSS chunks and image sources, caches Next.js RSC payloads and serves cached pages/offline fallback when the network or localhost is unavailable.
- **Install UI:** install icon in the mobile header, **Download app** in the profile dropdown/footer, and the full `/download` page with install state, cache status and platform instructions.
- **Offline:** After the first production visit, stop the server (`Ctrl+C`) or go offline and reopen the installed app or cached URLs. The green offline page (`/offline.html`) appears for uncached routes.
- Service workers require `localhost` or HTTPS, so the PWA is active with `npm run build && npm start` (not `next dev`). Check your browser's install icon in the address bar or use **Get app** → browser menu instructions.

### Test live vs. offline locally

1. Run `npm run build && npm start`, open `http://localhost:3000` and browse a few pages.
2. Click **Get app** / open `/download` and install the app (or use the browser's install option).
3. Stop the server with `Ctrl+C` (or turn off network). Reopen the installed app or `http://localhost:3000/` — cached pages, logo, images and demo data still load.
4. Restart `npm start` to go live again; the service worker refreshes cached pages in the background.

## Authentication & roles

| Route | What it does |
| --- | --- |
| `/login` | Reference-style split-card sign in for **Customer** or **Store owner** (eye toggle, forgot password, social demo buttons, demo fill). |
| `/signup` | Customer sign-up (creates a local account) or store-owner sign-up (continues to verified seller registration with prefilled owner details). |
| `/account` | Customer account dashboard — requires sign-in; shows orders, favourites, details and sign out. |
| `/admin/register-store` | Public 3-step seller onboarding: owner account → store & contact verification (6-digit OTP demo) → guidelines. Creates a unique `/admin?store=<id>` workspace. |
| `/admin` | Merchant Studio — owner-only. Sellers only see their own store; main administrator (`Williams Progress`) also sees `/admin/platform`. |
| `/admin/platform` | Main-owner platform console for reviewing every registered store and opening seller dashboards in preview mode. |

Demo credentials: customers `alex.morgan@example.com` / `Yokamart#2026`; owners `williams@yokamart.com` or seeded seller emails / `Yokamart#2026`.

## Live analytics & instant sale alerts

Every store (flagship + merchant stores) reports live analytics through the shared storefront tracker and a database-ready repository/API layer.

- **Dashboard:** `/admin/analytics` with **Live View**, **Sales & Products**, **Cart & Checkout Funnel** and (main owner only) **Platform Overview (All Stores)**. Sidebar Analytics shows the same sub-tabs; every view polls `/api/analytics` every 5 seconds and supports `?tab=live|sales|funnel|platform` deep links plus CSV export.
- **Store metrics:** active users online (heartbeat every 30s, active within 60s) with current pages/products/referrers, live carts + cart value, shoppers in checkout, abandoned checkouts (BEGIN_CHECKOUT without ORDER_PAID within 30 minutes, excluding shoppers still in checkout), gross sales + net revenue for Today/7D/30D, orders, AOV, conversion rate (paid orders ÷ unique sessions), top selling + most viewed products, traffic sources (Direct, Instagram / Social, Google Search, Referral) and recent orders.
- **Platform analytics (main administrator):** flagship store snapshot (`store_main` = a total view of `store-yokamart`), total registered users vs store owners and conversion rate, active vs dormant stores (no sale or traffic in 30 days), platform-wide GMV, commission + subscription revenue, platform-wide live shoppers and the all-stores leaderboard with live traffic.
- **Instant sale alerts:** **Enable sale alerts** on `/admin/analytics` requests browser notification permission, registers `/sw.js`, stores a push subscription via `/api/notifications/subscribe`, and shows a toast + lock-screen/desktop notification through the service worker when the 5-second poll receives a new paid order. `public/sw.js` also has a `push` handler and notification click routing.
- **Storefront tracker:** `src/hooks/useStoreTracker.ts` + `src/components/providers/StoreTrackingProvider.tsx` automatically send `PAGE_VIEW`, `PRODUCT_VIEW`, `ADD_TO_CART` (with live cart value), `BEGIN_CHECKOUT`, `HEARTBEAT` and paid-order events for the active store. The flagship account (`store-yokamart`) is normalised to canonical analytics store id **`store_main`**.

### API routes

| Route | Purpose |
| --- | --- |
| `POST /api/analytics/track` | Event ingestion (`HEARTBEAT`, `PAGE_VIEW`, `PRODUCT_VIEW`, `ADD_TO_CART`, `BEGIN_CHECKOUT`). |
| `GET /api/analytics?storeId=store_main&role=SUPER_ADMIN` | Store analytics response + platform analytics for the main owner. |
| `POST /api/analytics/order` | Records a paid order (called by demo checkout) and triggers sale alerts. |
| `POST /api/notifications/subscribe` | Stores a browser push/local alert subscription per store. |
| `POST /api/webhooks/payment` | Sample Stripe/Paystack/Flutterwave webhook hand-off (signature verification TODO). |

### Database handover (Prisma-ready)

- Reference schema: `prisma/schema.prisma` (`Role`, `EventType`, `User`, `Store` with `isPlatformMain`, `AnalyticsEvent`, `Order`, `OrderItem`, `PushSubscription`).
- Repository layer: `src/lib/repositories/analytics.ts` (seeded in-memory events/orders for immediate testing; every method has a `TODO [DB CONNECT]` block for Prisma/SQL) and `src/lib/repositories/notifications.ts`.
- Sale alert service: `src/lib/services/sale-alerts.ts` — wire `RESEND_API_KEY` for email and VAPID keys + web-push for device push; `public/sw.js` already includes push + notification click handling.
- Environment variables: see `.env.example`.
- Flagship seeding: `store_main` is `isPlatformMain: true`; legacy `store-yokamart` / `yokamart` ids alias to it automatically.

Test the API while the production server is running:

```bash
curl -X POST http://localhost:3000/api/analytics/track \
  -H "Content-Type: application/json" \
  -d '{"storeId":"store_main","sessionId":"demo-live-1","eventType":"PAGE_VIEW","path":"/shop","referrer":"google.com"}'

curl "http://localhost:3000/api/analytics?storeId=store_main&role=SUPER_ADMIN"
```

## Email system — every website process

YokaMart includes **42 premium, table-based emails** with a shared modern header (the original YokaMart wordmark, refined layout, category badge) and footer (white wordmark, navigation, legal text, email-preferences and one-click unsubscribe links). The email logo PNGs live in `public/logo/` (`yokomart-wordmark.png` and `yokomart-wordmark-white.png`, rendered from the original SVG artwork). Every template is typed and rendered from `src/lib/email/templates.ts`, recorded in the demo outbox and delivered through Resend when `RESEND_API_KEY` is configured.

- **Preview all emails:** `/emails` (public gallery with search, category filters, desktop/mobile iframe preview, copy HTML, full-screen preview and **Send test**).
- **Email Studio (admin):** `/admin/emails` (same gallery inside Merchant Studio plus the live email outbox with statuses, refresh and clear).
- **Preferences & unsubscribe:** `/email-preferences` (public page linked from every email footer and from Account → Details; toggle topics, save, unsubscribe from marketing, resubscribe). Transactional order/security emails stay on.
- **Outbox & provider:** `src/lib/repositories/emails.ts` stores recent messages in memory (Prisma-ready `TODO [DB CONNECT]` block); `src/lib/services/email.ts` renders the template, logs the record and sends via Resend if `RESEND_API_KEY` is set, otherwise runs in demo mode. Configure `EMAIL_FROM`, `EMAIL_REPLY_TO`, `EMAIL_DEMO_MODE` and `NEXT_PUBLIC_APP_URL` in `.env.example`.

### Template catalog (42)

| Category | Templates |
| --- | --- |
| **Account & security (9)** | Customer welcome, Verify email code, New sign-in alert, Password reset, Password changed, Email address updated, Email preferences updated, Unsubscribe confirmation, Account closed |
| **Store & seller (11)** | Seller owner welcome, Seller verification code, Store application received, Store registration approved, Store launched, Store review approved, Store review flagged, New sale alert (merchant), Low stock alert, Payout sent, Plan updated / billing receipt |
| **Orders & payments (17)** | Order confirmation, Payment receipt, Payment pending, Payment failed, Order processing, Order shipped, Out for delivery, Order delivered + review request, Order cancelled, Order refunded, Return request received, Return approved, Return request declined, Return received, Abandoned checkout reminder, Back in stock alert, Back-in-stock watch confirmed |
| **Marketing & support (5)** | Newsletter welcome, Yoka Club welcome, Contact form confirmation, Support request alert (team), Support reply |

### Automatic triggers

- **Auth (`AuthScreen`):** customer signup → `verify_email` + `customer_welcome`; owner signup → `seller_welcome`; login and social sign-in → `login_alert`; forgot password → `password_reset`.
- **Account (`AccountView`):** email change → `email_changed` (to the new and previous address); email preference toggle → `email_preferences`; password change → `password_changed`; support message → `contact_confirmation` + `support_request_alert`; start return → `return_requested`; close account → `account_closed`.
- **Seller onboarding (`StoreRegistration`, `CreateStoreWizard`, `PlatformAdminView`):** send OTP → `seller_verify_email`; complete registration → `store_registration_approved`; launch store → `store_launched`; plan/cycle change → `plan_updated`; approve/flag/re-review store → `store_review_approved` / `store_review_flagged` / `store_application_received`.
- **Orders, payments & returns (`CheckoutFlow`, `OrdersManager`, webhook):** card/wallet/BNPL order → `order_confirmation` + `payment_receipt`; COD → `order_confirmation` + `payment_pending`; webhook paid/failed/pending → `payment_receipt` + `order_confirmation` / `payment_failed` / `payment_pending`; status updates → `order_processing`, `order_shipped`, `order_delivered`, `order_refunded`, `order_cancelled`; one-click drawer actions → `order_out_for_delivery`, `return_approved`, `return_received`, `return_declined`; paid order also sends the merchant `new_sale_alert`; leaving checkout with items → `abandoned_checkout`; stock threshold edits → `low_stock_alert` and `back_in_stock`.
- **Storefront & admin (`StoreFooter`, `ContactView`, `ProductDetail`, `SettingsForm`):** newsletter → `newsletter_welcome`; Yoka Club → `yoka_club_welcome`; contact form → `contact_confirmation` + `support_request_alert`; back-in-stock watch → `stock_watch_confirmation`; “Send payout now” → `payout_sent`; “Email customer” → `support_reply`.

### Email API routes

| Route | Purpose |
| --- | --- |
| `POST /api/emails/trigger` | Render, deliver/demo-log and return a summary for any `templateId` + recipient (`vars`, `toName`, `storeId`, `source`). |
| `GET /api/emails/outbox?limit=60` | Recent outbox messages (no HTML/text bodies); `DELETE` clears the demo outbox. |
| `GET /api/emails/templates` | All rendered template previews used by `/emails` and `/admin/emails`. |

## Storefront

| Route | What it does |
| --- | --- |
| `/` | Full-bleed home: editorial hero, store-colour marquee, categories, product grid, Yoka Club promo, Shop-by-mood collections, dual store/customer reviews marquee and seller CTA |
| `/shop`, `/product/[slug]` | Filtered catalog and editorial product page with real per-colour photos and colour image switching |
| `/favorites`, `/cart`, `/checkout` | Wishlist, bag, delivery/payment demo checkout; persistent cart/favourites/promo codes |
| `/orders`, `/account` | Order tracking and signed-in customer account |
| `/about`, `/contact`, `/privacy`, `/terms` | Brand story, support, legal pages |
| `/download` | PWA install page with live install/cache status and offline instructions |

## Merchant Studio & store creation

- **Store builder** (`/admin/create-store`): 6-step wizard for identity, brand/logo/12 accent colours, products, storefront customiser, delivery/payments, plans (Starter **$4/mo**, Merchant Pro **$15/mo**, yearly 20% off) and launch.
- **Settings → Appearance**: 12 theme colours (Emerald default, Ocean Teal, Sky Blue, Royal Blue, Yoka Purple, Orchid, Rose, Crimson, Sunset Orange, Amber, Olive Grove, Graphite), Reset to Emerald, workspace theme/density/radius and live preview.
- **Logo:** built-in YokaMart wordmarks are always theme-masked, so the header logo follows the active website accent colour. Custom uploaded logos are shown as-is.
- **Seller/Platform admin:** unique dashboards per store, compliance guideline/best-practice checks, Approve/Flag/re-review and main-admin preview mode.

## Design system

- **Theme:** Emerald default (`#0E7A5F`), warm off-white canvas, flip surfaces, gradient accent panels and rounded controls.
- **Typography:** Plus Jakarta Sans extrabold for headings/UI, Instrument Serif italic for accent lines, Anton for the footer newsletter display heading.
- **Footer:** giant white YokaMart wordmark directly on the dark footer.
- **Brand assets:** theme-masked vector wordmark in `public/logo/` via `src/components/brand/Logo.tsx`; green favicon and PWA icons.

## UI previews

- `previews/index.html` — open directly in a browser (no server required) to toggle Desktop and Mobile previews, including authentication, seller onboarding, PWA/download, the email system (gallery, Email Studio, preferences and featured email templates) and all storefront/admin screens. **77 desktop + 45 mobile captures.**
- `previews/emails/index.html` — offline gallery of **all 42 emails** with search, category filters, subject/trigger metadata and a PNG + standalone HTML file per template (e.g. `order_confirmation.png`, `return_requested.html`). Regenerate everything with the app running: `npm run previews:emails`.
- `previews/desktop/` and `previews/mobile/` — desktop and mobile captures (39 mobile top screens + 6 full-page scroll-throughs).

## Notes

- `src/lib/products.ts`, `src/lib/admin-data.ts`, `src/lib/store-orders.ts` hold mock data.
- Auth, store registry, onboarding, settings, cart, favourites, orders, products and vendor store are persisted in `localStorage` for the demo.
- Checkout, payment and payouts are demo flows; no real payments or API calls are made.
