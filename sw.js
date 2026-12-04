// ICAO Flight Academy — service worker (offline app + offline ATC audio)
const CACHE = 'icao-academy-v5.7-1';
const AUDIO = 'icao-audio-v1';
const SHELL = [
  './',
  './index.html',
  './extras.css',
  './extras.js',
  './theme.css',
  './icons/logo-mark.svg',
  './fonts/barlow-latin-400-normal.woff2',
  './fonts/barlow-latin-ext-400-normal.woff2',
  './fonts/barlow-latin-500-normal.woff2',
  './fonts/barlow-latin-ext-500-normal.woff2',
  './fonts/barlow-latin-600-normal.woff2',
  './fonts/barlow-latin-ext-600-normal.woff2',
  './fonts/barlow-latin-700-normal.woff2',
  './fonts/barlow-latin-ext-700-normal.woff2',
  './fonts/barlow-semi-condensed-latin-600-normal.woff2',
  './fonts/barlow-semi-condensed-latin-ext-600-normal.woff2',
  './fonts/barlow-semi-condensed-latin-700-normal.woff2',
  './fonts/barlow-semi-condensed-latin-ext-700-normal.woff2',
  './fonts/b612-mono-latin-400-normal.woff2',
  './fonts/b612-mono-latin-700-normal.woff2',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== AUDIO && k !== 'icao-meta').map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Serve a cached audio file, honouring Range requests (needed for seeking in <audio>).
async function audioFromCache(req) {
  const cache = await caches.open(AUDIO);
  const hit = await cache.match(req.url, { ignoreSearch: true });
  if (!hit) return null;
  const range = req.headers.get('range');
  const type = hit.headers.get('content-type') || 'audio/mpeg';
  if (!range) return hit;
  const blob = await hit.blob();
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const size = blob.size;
  let start = m && m[1] ? parseInt(m[1], 10) : 0;
  let end = m && m[2] ? parseInt(m[2], 10) : size - 1;
  if (m && !m[1] && m[2]) { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
  end = Math.min(end, size - 1);
  if (start >= size || start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  return new Response(blob.slice(start, end + 1, type), {
    status: 206,
    headers: { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' }
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Downloaded ATC recordings (Wikimedia) – play from the offline cache when available.
  if (url.hostname === 'upload.wikimedia.org') {
    e.respondWith(audioFromCache(req).then(r => r || fetch(req)).catch(() => fetch(req)));
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Page: network first (so updates arrive), cached copy when offline.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // App files: stale-while-revalidate, so fixes arrive on the next start.
  e.respondWith(
    caches.open(CACHE).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }))
  );
});

// Daily study reminder (Android/Chrome installed app: periodic background sync)
function isoToday(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
self.addEventListener('periodicsync', e => {
  if (e.tag !== 'icao-daily') return;
  e.waitUntil((async () => {
    try {
      const c = await caches.open('icao-meta'); const r = await c.match('./__reminder'); if (!r) return;
      const cfg = await r.json(); if (!cfg.on) return;
      const [h, m] = (cfg.time || '19:00').split(':').map(Number), now = new Date();
      if (now.getHours() * 60 + now.getMinutes() < h * 60 + m) return;
      if (cfg.last === isoToday() || cfg.shown === isoToday()) return;
      await self.registration.showNotification('ICAO Flight Academy ✈️', { body: 'Czas na dzisiejszą naukę: powtórki, readbacki i symulator.' + (cfg.due ? ' Fiszki do powtórki: ' + cfg.due + '.' : ''), icon: './icons/icon-192.png', badge: './icons/icon-192.png', tag: 'icao-daily' });
      cfg.shown = isoToday(); await c.put('./__reminder', new Response(JSON.stringify(cfg)));
    } catch (err) {}
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(list => { for (const w of list) { if ('focus' in w) return w.focus(); } return self.clients.openWindow('./'); }));
});
