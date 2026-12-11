const CACHE_NAME = "operator-shell-v43";
const SHELL_ASSETS = ["/laser", "/laser.html", "/assets/laser.css", "/assets/laser-page.js", "/assets/laser-form.js", "/assets/fabrication/laser-box.js", "/assets/fabrication/laser-kerf-coupon.js", "/assets/fabrication/laser-rotary.js", "/assets/fabrication/laser-qr-tag.js", "/inspect", "/inspect.html", "/assets/inspect-page.js", "/assets/inspect-form.js", "/assets/fabrication/svg-intake.js", "/machines", "/machines.html", "/assets/machines.css", "/assets/machines-page.js", "/assets/machines-data.js", "/calibration", "/calibration.html", "/assets/calibration.css", "/assets/calibration-page.js", "/assets/calibration-form.js", "/assets/fabrication/calibration.js", "/assets/fabrication/geometry.js", "/assets/fabrication/contract.js", "/assets/fabrication/xcs.js", "/assets/billing.js", "/assets/catalogue.js", "/assets/communication-detail.js", "/assets/model-detail.js", "/", "/index.html", "/partners.html", "/partners", "/assets/partner-owner.css", "/assets/partner-owner.js", "/assets/partner-owner-client.js", "/assets/partner-owner-materials.js", "/assets/partner-owner-access.js",
  "/assets/partner-owner-leads.js",
  "/assets/partner-owner-referrals.js", "/assets/partner-owner-finance.js", "/assets/partner-owner-forecasts.js", "/assets/partner-owner-statements.js", "/assets/partner-owner-legal.js", "/assets/partner-owner-review.js", "/assets/partner-owner-agreements.js", "/assets/partner-review-encryption.js", "/assets/review-envelope.js", "/review-reader.html", "/manifest.webmanifest", "/assets/operator.css", "/assets/operator.js", "/assets/api-client.js", "/assets/auth-client.js", "/assets/push-client.js", "/assets/work-state.js", "/assets/print-detail.js", "/assets/customization-detail.js", "/assets/invoice-detail.js", "/assets/filament-ui.js", "/assets/spoolman-status.js", "/assets/filament-inventory.js", "/assets/filament-detail.js", "/assets/icon.svg"];
self.addEventListener("install", event => event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())));
self.addEventListener("activate", event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("operator-shell-") && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/") || event.request.method !== "GET") { event.respondWith(fetch(event.request)); return; }
  event.respondWith(caches.match(event.request).then(async cached => {
    const response = cached || await fetch(event.request);
    // Clean-URL hosting redirects .html paths. A redirected cached response
    // cannot satisfy a navigation's manual redirect mode, even while offline.
    if (event.request.mode === "navigate" && response.redirected) {
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    return response;
  }));
});
self.addEventListener("push", event => {
  let data = {}; try { data = event.data?.json() ?? {}; } catch { data = {}; }
  const route = /^\/work\/[A-Za-z0-9_-]{8,128}$/.test(data?.data?.route) ? data.data.route : "/";
  event.waitUntil(self.registration.showNotification("New 3dprint4.me work request", { body: "Open the work inbox to review it.", tag: data.tag ?? "new-work", data: { route } }));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const route = /^\/work\/[A-Za-z0-9_-]{8,128}$/.test(event.notification.data?.route) ? event.notification.data.route : "/";
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async clients => { const existing = clients[0]; if (existing) { await existing.navigate(route); await existing.focus(); } else await self.clients.openWindow(route); }));
});
