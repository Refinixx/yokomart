/* YokaMart PWA service worker — installable app shell, offline pages and fast static assets */
const CACHE_VERSION = "yokamart-ntsfmqfu3j";
const SHELL_CACHE = `${CACHE_VERSION}-shell`;
const PAGES_CACHE = `${CACHE_VERSION}-pages`;
const RSC_CACHE = `${CACHE_VERSION}-rsc`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;

const PRECACHE_STATIC = [
  "/offline.html",
  "/manifest.webmanifest",
  "/logo/favicon.svg",
  "/logo/yokomart-wordmark.svg",
  "/logo/yokomart-wordmark-white.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];

// Warm these routes (plus the JS/CSS/images they reference) during install so the
// installed app and its main pages open even after localhost is stopped.
const PRECACHE_ROUTES = ["/", "/download", "/shop", "/cart", "/login", "/signup", "/emails", "/email-preferences"];

async function fetchAndCache(cache, url) {
  try {
    const response = await fetch(url, { cache: "reload" });
    if (!response || !response.ok || response.status !== 200) return null;
    await cache.put(url, response.clone());
    return response;
  } catch {
    return null;
  }
}

async function precacheRoutes() {
  const pages = await caches.open(PAGES_CACHE);
  const assets = await caches.open(ASSET_CACHE);
  for (const route of PRECACHE_ROUTES) {
    const response = await fetchAndCache(pages, route);
    if (!response) continue;
    const html = (await response.text().catch(() => "")).replace(/&amp;/g, "&");
    const urls = new Set();
    for (const match of html.matchAll(/["'](\/_next\/static\/[^"']+)["']/g)) urls.add(match[1]);
    for (const match of html.matchAll(/["'](\/(?:products|logo|icons|images|brands|avatars)\/[^"'?\s]+)["']/g)) urls.add(match[1]);
    // Cache the original source files behind Next.js optimised images so any
    // /_next/image?url=... request can still be answered offline.
    for (const match of html.matchAll(/\/_next\/image\?[^"'\s)]+/g)) {
      const candidate = match[0].replace(/&amp;/g, "&");
      try {
        const parsed = new URL(candidate, self.location.origin);
        const raw = parsed.searchParams.get("url");
        if (!raw) continue;
        const source = /^https?:/.test(raw) ? new URL(raw) : new URL(raw, self.location.origin);
        if (source.origin === self.location.origin) urls.add(source.pathname);
      } catch {
        // ignore malformed image URLs
      }
    }
    await Promise.allSettled(
      [...urls].slice(0, 90).map(async (url) => {
        const assetResponse = await fetchAndCache(assets, url);
        if (!assetResponse || !/\.css(?:$|\?)/.test(url)) return;
        const css = await assetResponse.text().catch(() => "");
        const cssAssets = new Set();
        for (const match of css.matchAll(/url\((?:"|')?(\/_next\/static\/[^)"']+)(?:"|')?\)/g)) cssAssets.add(match[1]);
        await Promise.allSettled([...cssAssets].slice(0, 20).map((assetUrl) => fetchAndCache(assets, assetUrl)));
      }),
    );
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL_CACHE);
      await Promise.allSettled(PRECACHE_STATIC.map((url) => fetchAndCache(shell, url)));
      await precacheRoutes();
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      // Only clean up this app's own older caches — never touch another app on a shared origin.
      await Promise.all(
        keys
          .filter((key) => key.startsWith("yokamart-") && !key.startsWith(CACHE_VERSION))
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data) return;
  if (data.type === "SKIP_WAITING") self.skipWaiting();
  if (data.type === "SHOW_SALE_ALERT") {
    const payload = data.payload || {};
    event.waitUntil(
      self.registration.showNotification(payload.title || "New sale on YokaMart", {
        body: payload.message || "You have a new paid order.",
        icon: "/icons/icon-192.png",
        badge: "/icons/icon-192.png",
        tag: payload.id || payload.orderNumber || "yokamart-sale",
        renotify: true,
        data: { url: payload.url || "/admin/analytics?tab=live" },
      }),
    );
  }
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: "New sale on YokaMart", message: event.data ? event.data.text() : "You have a new paid order." };
  }
  const title = payload.title || "New sale on YokaMart";
  const options = {
    body: payload.message || payload.body || "You have a new paid order.",
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: payload.tag || payload.id || "yokamart-sale",
    renotify: true,
    data: { url: payload.url || "/admin/analytics?tab=live" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/admin/analytics?tab=live";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          if ("navigate" in client && client.url.includes(self.location.origin)) client.navigate(targetUrl).catch(() => undefined);
          return client.focus();
        }
      }
      return self.clients.openWindow ? self.clients.openWindow(targetUrl) : undefined;
    }),
  );
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/_next/image") ||
    url.pathname.startsWith("/products/") ||
    url.pathname.startsWith("/logo/") ||
    url.pathname.startsWith("/brands/") ||
    url.pathname.startsWith("/images/") ||
    url.pathname.startsWith("/avatars/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/videos/") ||
    url.pathname.startsWith("/founders/") ||
    /\.(?:css|js|mjs|woff2?|ttf|otf|png|jpe?g|webp|avif|svg|gif|ico|mp4|webm)$/.test(url.pathname)
  );
}

async function findCachedAsset(request) {
  const assetCache = await caches.open(ASSET_CACHE);
  const direct = await assetCache.match(request);
  if (direct) return direct;
  // Built-in wordmarks, icons and the offline page live in the shell cache.
  const shellCache = await caches.open(SHELL_CACHE);
  const shell = await shellCache.match(request);
  if (shell) return shell;
  // Next.js optimised images can fall back to the cached source file offline.
  const url = new URL(request.url);
  if (url.pathname.startsWith("/_next/image")) {
    const raw = url.searchParams.get("url");
    if (raw) {
      try {
        const source = /^https?:/.test(raw) ? new URL(raw) : new URL(raw, self.location.origin);
        if (source.origin === self.location.origin) {
          const sourceCached = await assetCache.match(source.pathname);
          if (sourceCached) return sourceCached;
          const sourceShell = await shellCache.match(source.pathname);
          if (sourceShell) return sourceShell;
        }
      } catch {
        // ignore malformed URLs
      }
    }
  }
  return undefined;
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await findCachedAsset(request);
  if (cached) {
    // Refresh quietly in the background so the installed app picks up updates.
    fetch(request)
      .then((response) => {
        if (response && response.ok && response.status === 200) cache.put(request, response.clone()).catch(() => undefined);
      })
      .catch(() => undefined);
    return cached;
  }
  try {
    const response = await fetch(request);
    if (response && response.ok && response.status === 200 && response.type === "basic") {
      cache.put(request, response.clone()).catch(() => undefined);
    }
    return response;
  } catch {
    return new Response("", { status: 504, statusText: "Offline" });
  }
}

async function networkFirst(request, cacheName, fallbackToOffline = false) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.ok && response.status === 200) {
      cache.put(request, response.clone()).catch(() => undefined);
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallbackToOffline) {
      const url = new URL(request.url);
      const byPath = await caches.match(url.pathname);
      if (byPath) return byPath;
      const shell = await caches.match("/offline.html");
      if (shell) return shell;
    }
    return new Response("You are offline — reopen YokaMart when you're back online.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Next.js app-router payloads: network first, cached payloads keep client navigation alive offline.
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc") || url.pathname.startsWith("/_next/data/")) {
    event.respondWith(networkFirst(request, RSC_CACHE));
    return;
  }

  // Page navigations: network first, then the cached page, then the offline screen.
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, PAGES_CACHE, true));
    return;
  }

  // Static assets and images: cache first with a quiet background refresh.
  if (isStaticAsset(url) && !request.headers.has("range")) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Everything else same-origin: try network, fall back to cache when offline.
  event.respondWith(
    fetch(request).catch(async () => {
      const cached = await caches.match(request);
      return cached || new Response("", { status: 504, statusText: "Offline" });
    }),
  );
});
