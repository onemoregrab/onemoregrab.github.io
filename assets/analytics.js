// GA4(구글 애널리틱스 4) 연결 — 측정 ID가 없으면 아무 것도 하지 않는다(요청·쿠키 0).
// 켜는 방법: assets/config.js 의 ga4Id 에 GA4 속성의 측정 ID(G-XXXXXXXXXX)를 넣는다. 이 파일은 고치지 않는다.
//   GA4 속성은 analytics.google.com > 관리 > 속성 만들기 > 데이터 스트림(웹, https://onemoregrab.com)에서 만든다.
(function () {
  'use strict'
  var cfg = window.OMG || {}

  /* 유입 캠페인(utm_*) 보존: 광고·공유 링크로 들어온 utm 값을 세션 동안 기억해
     내부 이동·언어 전환·스토어 이동까지 이어 준다. 스토어 링크의 고정
     referrer/ct가 유입 캠페인을 덮어쓰던 문제 보정. 값은 길이·문자만 다듬고
     세션 저장소에만 둔다(브라우저를 닫으면 사라짐). */
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']
  var utm = {}
  try {
    var q = new URLSearchParams(location.search)
    var fresh = {}
    UTM_KEYS.forEach(function (k) {
      var v = q.get(k)
      if (v) fresh[k] = String(v).slice(0, 100)
    })
    if (Object.keys(fresh).length) {
      utm = fresh
      try { sessionStorage.setItem('omg-utm', JSON.stringify(utm)) } catch (e) {}
    } else {
      try { utm = JSON.parse(sessionStorage.getItem('omg-utm') || '{}') || {} } catch (e) { utm = {} }
      UTM_KEYS.forEach(function (k) { if (utm[k]) utm[k] = String(utm[k]).slice(0, 100); else delete utm[k] })
    }
  } catch (e) { utm = {} }
  window.__omgUtm = utm
  function hasUtm() { return Object.keys(utm).length > 0 }
  function ctToken() {
    var raw = [utm.utm_source, utm.utm_campaign].filter(Boolean).join('_')
    return raw.replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24)
  }
  /* 클릭 시점에 링크를 다듬는다: 동적으로 만든 CTA·스티키 복제·설치 페이지
     렌더처럼 로드 뒤에 생긴 링크도 빠지지 않는다. */
  function rewriteHref(a) {
    if (!hasUtm() || !a) return
    var href = a.getAttribute('href') || ''
    if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(href)) return
    var url
    try { url = new URL(href, location.href) } catch (e) { return }
    if (url.hostname === 'play.google.com') {
      var ref = new URLSearchParams(url.searchParams.get('referrer') || '')
      UTM_KEYS.forEach(function (k) { if (utm[k]) ref.set(k, utm[k]) })
      url.searchParams.set('referrer', ref.toString())
      a.href = url.toString()
    } else if (url.hostname === 'apps.apple.com') {
      var tok = ctToken()
      if (tok) {
        var ct = url.searchParams.get('ct') || 'omgweb'
        if (ct.indexOf(tok) < 0) url.searchParams.set('ct', (ct + '_' + tok).slice(0, 40))
        a.href = url.toString()
      }
    } else if (url.origin === location.origin && !/\.(?:png|jpe?g|webp|svg|css|js|mjs|woff2?|ico|xml|txt|json|webmanifest)$/i.test(url.pathname)) {
      var changed = false
      UTM_KEYS.forEach(function (k) {
        if (utm[k] && !url.searchParams.has(k)) { url.searchParams.set(k, utm[k]); changed = true }
      })
      if (changed) a.href = url.toString()
    }
  }
  function onAnyClick(e) {
    if (e.button !== 0 && e.button !== 1) return
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null
    if (a) rewriteHref(a)
  }
  document.addEventListener('click', onAnyClick, true)
  document.addEventListener('auxclick', onAnyClick, true)

  var id = String(cfg.ga4Id || '').trim()
  if (!/^G-[A-Z0-9]{4,}$/i.test(id)) return

  var s = document.createElement('script')
  s.async = true
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id)
  document.head.appendChild(s)

  window.dataLayer = window.dataLayer || []
  window.gtag = function () { window.dataLayer.push(arguments) }
  gtag('js', new Date())
  // 언어별 정적 경로(/en/ …, 루트는 ko)를 그대로 페이지 보고서에 남기고, 언어도 함께 보낸다.
  gtag('config', id, { page_language: document.documentElement.lang || '' })

  // 스토어 이동 클릭 측정: 어느 스토어/게임으로 나갔는지 (화면 동작은 그대로)
  // 가운데 클릭(새 탭)은 click이 아니라 auxclick으로 오므로 함께 듣는다. 오른쪽 클릭(button 2)은 제외.
  function onStoreClick(e) {
    if (e.button !== 0 && e.button !== 1) return
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null
    if (!a) return
    var href = a.getAttribute('href') || ''
    var store = href.indexOf('apps.apple.com') >= 0 ? 'app_store'
      : href.indexOf('play.google.com') >= 0 ? 'google_play'
      : href.indexOf('onestore') >= 0 ? 'one_store' : null
    if (!store) return
    var game = href.indexOf('boomhill') >= 0 || href.indexOf('6843220475') >= 0 ? 'boomhill'
      : href.indexOf('minigames') >= 0 || href.indexOf('6848177000') >= 0 ? 'one_more_mini_game'
      : href.indexOf('clawgame') >= 0 || href.indexOf('6832755431') >= 0 || href.indexOf('0001015142') >= 0 ? 'one_more_grab'
      : 'unknown'
    gtag('event', 'store_click', { store: store, game: game, page_path: location.pathname, page_language: document.documentElement.lang || '', utm_source: utm.utm_source || '', utm_medium: utm.utm_medium || '', utm_campaign: utm.utm_campaign || '', transport_type: 'beacon' })
  }
  document.addEventListener('click', onStoreClick, true)
  document.addEventListener('auxclick', onStoreClick, true)
})()
