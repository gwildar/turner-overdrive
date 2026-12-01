// Replaces the app's old service worker at gwildar.github.io/turner-overdrive.
// Home-screen apps installed from there kept serving their cached copy, since
// a 404 for sw.js leaves the old worker in place. This one clears the cache,
// removes itself and reloads open pages, which then get the redirect page.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) await caches.delete(key);
      await self.registration.unregister();
      for (const client of await self.clients.matchAll({ type: "window" }))
        client.navigate(client.url);
    })(),
  ),
);
