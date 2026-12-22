/* NJ Studio service worker — 7시간 개선 34턴: 오프라인/PWA
   원칙: HTML은 네트워크 우선(항상 최신, 실패 시에만 캐시→오프라인 페이지),
   해시(?v=) 자산은 캐시 우선, 이미지·폰트는 stale-while-revalidate.
   /pv-site/·/agent/·/pv-main-ui/·/omg-policy/·/install/·/legal/ 은 가로채지 않거나 캐시하지 않는다
   (무변경 구역·스토어 리다이렉트·법적 문구 최신성 보장). */
'use strict'

var VERSION = 'v9-20261223'
var PAGE_CACHE = 'omg-pages-' + VERSION
var ASSET_CACHE = 'omg-assets-' + VERSION
var PRECACHE = ['/offline.html', '/manifest.webmanifest',
  '/manifest-en.webmanifest', '/manifest-ja.webmanifest', '/manifest-zh-tw.webmanifest',
  '/manifest-es.webmanifest', '/manifest-pt.webmanifest', '/manifest-ar.webmanifest',
  '/assets/runway/logo-symbol.svg']
var ASSET_LIMIT = 160
var PAGE_LIMIT = 80

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(PAGE_CACHE)
      .then(function (c) {
        return Promise.all(PRECACHE.map(function (u) {
          return c.add(new Request(u, { cache: 'reload' })).catch(function () {})
        }))
      })
      .then(function () { return self.skipWaiting() })
  )
})

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      var oldAssets = keys.filter(function (k) {
        return k.indexOf('omg-assets-') === 0 && k !== ASSET_CACHE
      })
      var keepAsset = oldAssets.length ? oldAssets[oldAssets.length - 1] : null
      return Promise.all(keys.map(function (k) {
        if (k.indexOf('omg-') !== 0 || k === PAGE_CACHE || k === ASSET_CACHE || k === keepAsset) return null
        return caches.delete(k)
      }))
    }).then(function () {
      if (self.registration.navigationPreload) return self.registration.navigationPreload.enable()
    }).then(function () { return self.clients.claim() })
  )
})

function trim(cacheName, limit, keepPaths) {
  return caches.open(cacheName).then(function (c) {
    return c.keys().then(function (keys) {
      if (keys.length <= limit) return
      var removable = keys.filter(function (k) {
        if (!keepPaths) return true
        try { return keepPaths.indexOf(new URL(k.url).pathname) === -1 } catch (err) { return true }
      })
      var excess = keys.length - limit
      return Promise.all(removable.slice(0, excess).map(function (k) { return c.delete(k) }))
    })
  }).catch(function () {})
}

self.addEventListener('fetch', function (e) {
  var req = e.request
  if (req.method !== 'GET' || req.headers.has('range')) return
  var url
  try { url = new URL(req.url) } catch (err) { return }
  if (url.origin !== self.location.origin) return
  var p = url.pathname
  /* pv-main-ui(noindex 프리뷰)와 omg-policy(앱이 읽는 정책·공지 원본)는
     캐시 오염·낡은 정책 제공을 막기 위해 가로채지 않는다. */
  if (p.indexOf('/pv-site/') === 0 || p.indexOf('/agent/') === 0 ||
      p.indexOf('/pv-main-ui/') === 0 || p.indexOf('/omg-policy/') === 0 ||
      p.indexOf('/install/') === 0 || p === '/sw.js') return

  if (req.mode === 'navigate') {
    e.respondWith(
      (e.preloadResponse ? e.preloadResponse : Promise.resolve(null)).then(function (pre) {
        return pre || fetch(req)
      }).then(function (res) {
        if (res && res.ok && p.indexOf('/legal/') !== 0) {
          var copy = res.clone()
          e.waitUntil(caches.open(PAGE_CACHE).then(function (c) { return c.put(req, copy) }).then(function () { return trim(PAGE_CACHE, PAGE_LIMIT, PRECACHE) }).catch(function () {}))
        }
        return res
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match(req, { ignoreSearch: true })
        }).then(function (hit) {
          return hit || caches.match('/offline.html')
        })
      })
    )
    return
  }

  var dest = req.destination
  var isAsset = dest === 'style' || dest === 'script' || dest === 'image' ||
    dest === 'font' || dest === 'manifest' || /\.(?:css|js|mjs|png|jpe?g|webp|svg|woff2?|webmanifest)$/.test(p)
  if (!isAsset) return

  if (url.searchParams.has('v')) {
    /* 해시 자산: 내용이 바뀌면 URL이 바뀌므로 캐시 우선이 안전하다.
       히트 시 지우고 다시 넣어 삽입 순서를 갱신한다(LRU 근사 — trim이
       자주 쓰는 자산을 오래됐다는 이유로 먼저 지우지 않게). */
    e.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) {
          var copy = hit.clone()
          e.waitUntil(caches.open(ASSET_CACHE).then(function (c) {
            return c.delete(req).then(function () { return c.put(req, copy) })
          }).then(function () { return trim(ASSET_CACHE, ASSET_LIMIT) }).catch(function () {}))
          return hit
        }
        return fetch(req).then(function (res) {
          if (res && res.ok) {
            var copy2 = res.clone()
            e.waitUntil(caches.open(ASSET_CACHE).then(function (c) { return c.put(req, copy2) })
              .then(function () { return trim(ASSET_CACHE, ASSET_LIMIT) }).catch(function () {}))
          }
          return res
        }).catch(function (err) {
          /* 오프라인·네트워크 실패: 이미지·폰트는 구 해시 사본이라도 내준다
             (깨진 이미지보다 낫다). CSS/JS는 새 HTML과 어긋날 수 있어 제외. */
          if (dest === 'image' || dest === 'font') {
            return caches.match(req, { ignoreSearch: true }).then(function (stale) {
              if (stale) return stale
              throw err
            })
          }
          throw err
        })
      })
    )
    return
  }

  /* 해시 없는 이미지·폰트: 캐시를 먼저 주고 뒤에서 갱신 */
  e.respondWith(
    caches.open(ASSET_CACHE).then(function (c) { return c.match(req) }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone()
          caches.open(ASSET_CACHE).then(function (c) { return c.put(req, copy) })
            .then(function () { return trim(ASSET_CACHE, ASSET_LIMIT) }).catch(function () {})
        }
        return res
      }).catch(function () { return hit || Response.error() })
      e.waitUntil(net.catch(function () {}))
      return hit || net
    })
  )
})
