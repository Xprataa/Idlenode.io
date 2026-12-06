const CACHE_NAME = "idlenode-prototype-v18";
const APP_FILES = ["./", "./index.html", "./desktop.html", "./mobile.html", "./styles.css", "./extras.css", "./phone-catalog.js", "./profile-store.js", "./profile-page.js", "./developer-projects.js", "./update-board.js", "./notifications.js", "./app.js", "./device-detection.js", "./auth-flow.js", "./app-icon.svg", "./manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
    if (response.ok && new URL(event.request.url).origin === self.location.origin) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
    }
    return response;
  }).catch(() => caches.match("./index.html"))));
});









