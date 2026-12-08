/* Classic root-scoped worker for Scramjet 1.1.0 / BareMux 2.x. */
importScripts('/vendor/scramjet/scramjet.all.js');
const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => event.respondWith((async () => {
  const request = event.request;
  const requestUrl = new URL(request.url);

  // A same-origin page must never be fetched through Scramjet. Older launchers
  // or stale tabs can still produce /service/<encoded-own-origin>/browser.
  // Unwrap that navigation and serve the first-party document directly.
  if (request.mode === 'navigate' && requestUrl.pathname.startsWith('/service/')) {
    try {
      const encodedTarget = requestUrl.pathname.slice('/service/'.length);
      const target = new URL(decodeURIComponent(encodedTarget));
      if (target.origin === self.location.origin &&
          (target.protocol === 'https:' || target.protocol === 'http:')) {
        return fetch(target.href, {
          method: 'GET',
          headers: request.headers,
          credentials: 'same-origin',
          redirect: 'follow'
        });
      }
    } catch {
      // Invalid proxy URLs continue through Scramjet's normal validation.
    }
  }

  await scramjet.loadConfig();
  return scramjet.route(event) ? scramjet.fetch(event) : fetch(request);
})()));
