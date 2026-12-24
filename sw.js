const VERSION = 'f62cb7e5f898fbe3dac3'
const FILES = ["assets/index-CDoWfA_t.js","assets/index-fZf3K-O9.css","icon-192.png","icon-512.png","index.html","manifest.webmanifest"]
const root = new URL(self.registration.scope)
const prefix = 'holon-inventory-shell:' + root.href + ':'
const cacheName = prefix + VERSION
const shell = new URL('index.html', root).href
const assetUrls = new Set(FILES.map(path => new URL(path, root).href))

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    try {
      await cache.addAll([...assetUrls].map(url => new Request(url, { cache: 'reload' })))
    } catch (error) {
      await caches.delete(cacheName)
      throw error
    }
  })())
})

// Do not skip waiting. An update remains pending while the previous release has open clients.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  const navigation = request.mode === 'navigate' && url.origin === root.origin &&
    (url.pathname === root.pathname || url.pathname === new URL('index.html', root).pathname)
  if (!navigation && !assetUrls.has(url.href)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    // These are fixed static files. Hosting may emit Vary: Origin for module requests.
    return await cache.match(navigation ? shell : url.href, { ignoreVary: true }) ?? await fetch(request)
  })())
})

