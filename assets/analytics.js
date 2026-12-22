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

  /* 동의 전 미수집(2026-12-23 결정): 이용자가 통계 수집에 동의해
     localStorage 'omg-analytics-consent'가 'granted'일 때만 GA4를 불러온다.
     동의하지 않았거나 거부하면 gtag 스크립트·쿠키·이벤트가 전혀 나가지 않는다.
     동의 UI가 이 값을 'granted'/'denied'로 저장한다. */
  var consent = null
  try { consent = localStorage.getItem('omg-analytics-consent') } catch (e) {}
  if (consent !== 'granted') return

  var s = document.createElement('script')
  s.async = true
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id)
  document.head.appendChild(s)

  window.dataLayer = window.dataLayer || []
  window.gtag = function () { window.dataLayer.push(arguments) }
  /* 표시 언어 판정: analytics(defer)가 i18n.js보다 먼저 실행돼 하위 페이지의
     html lang(ko 고정)을 그대로 읽으면 ?lang=en 방문도 ko로 집계된다.
     i18n.js detect()와 같은 순서(정적 경로 > ?lang= > 저장된 선택)로 판정한다. */
  function pageLang() {
    var langs = ['ko', 'en', 'ja', 'zh-tw', 'es', 'pt', 'ar']
    function norm(v) {
      v = String(v || '').toLowerCase()
      if (v.indexOf('zh') === 0) return 'zh-TW'
      v = v.split('-')[0]
      return langs.indexOf(v) >= 0 ? v : null
    }
    var pm = /^\/(en|ja|zh-tw|es|pt|ar)(?:\/|$)/i.exec(location.pathname)
    if (pm) return norm(pm[1])
    var q = null
    try { q = norm(new URLSearchParams(location.search).get('lang')) } catch (e) {}
    if (q) return q
    var saved = null
    try { saved = norm(localStorage.getItem('omg-lang')) } catch (e) {}
    if (saved) return saved
    return norm(document.documentElement.lang) || 'ko'
  }
  var PAGE_LANG = pageLang()
  window.__omgPageLang = PAGE_LANG

  gtag('js', new Date())
  // 언어별 정적 경로(/en/ …, 루트는 ko)를 그대로 페이지 보고서에 남기고, 언어도 함께 보낸다.
  gtag('config', id, { page_language: PAGE_LANG })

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
    gtag('event', 'store_click', { store: store, game: game, page_path: location.pathname, page_language: PAGE_LANG, utm_source: utm.utm_source || '', utm_medium: utm.utm_medium || '', utm_campaign: utm.utm_campaign || '', transport_type: 'beacon' })
  }
  document.addEventListener('click', onStoreClick, true)
  document.addEventListener('auxclick', onStoreClick, true)

  /* ---- 측정 보강: CWV·JS 오류·404 (개인정보 없이, 값은 구간/파일명 수준만) ---- */
  function scrubText(v, max) {
    return String(v == null ? '' : v)
      .replace(/https?:\/\/[^\s'")]+/g, function (u) {
        try { var x = new URL(u); return x.origin + x.pathname } catch (e) { return '(url)' }
      })
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '(email)')
      .replace(/\d{7,}/g, '(number)')
      .slice(0, max || 120)
  }

  // 404: GitHub Pages는 없는 주소에 404.html을 그대로 내주므로 data-page로 식별한다.
  if (document.body && document.body.getAttribute('data-page') === '404') {
    var ref = ''
    try {
      if (document.referrer) {
        var ru = new URL(document.referrer)
        ref = ru.origin === location.origin ? ru.pathname : ru.hostname
      }
    } catch (e) {}
    gtag('event', 'page_not_found', { page_path: location.pathname, page_language: PAGE_LANG, referrer: ref, transport_type: 'beacon' })
  }

  // JS 오류: 메시지(정제)·파일 basename·줄 번호만, 페이지당 최대 5건·중복 제거.
  var errSeen = {}, errCount = 0
  function reportError(type, message, source, line) {
    if (errCount >= 5) return
    var msg = scrubText(message, 120)
    var file = ''
    try { file = source ? new URL(source, location.href).pathname.split('/').pop() : '' } catch (e) {}
    var key = type + '|' + msg + '|' + file + '|' + (line || '')
    if (errSeen[key]) return
    errSeen[key] = 1; errCount++
    gtag('event', 'js_error', { error_type: type, error_message: msg, error_file: file, error_line: line || 0, page_path: location.pathname, page_language: PAGE_LANG, transport_type: 'beacon' })
  }
  window.addEventListener('error', function (e) {
    if (e && e.message) reportError('error', e.message, e.filename, e.lineno)
  })
  window.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason
    reportError('unhandledrejection', (r && r.message) || r, '', 0)
  })

  /* Core Web Vitals 실측: LCP·CLS·INP·FCP·TTFB를 페이지가 숨겨질 때 최종값으로
     한 번씩 보낸다(web_vitals 이벤트, metric_name/value/rating). CLS는 1000배
     정수, 나머지는 ms 정수. 프리렌더 문서는 활성화 전에는 재지 않는다. */
  ;(function vitals() {
    if (!window.PerformanceObserver) return
    var vals = {}, sent = {}
    var navType = ''
    try {
      var nav = performance.getEntriesByType('navigation')[0]
      if (nav) { navType = nav.type || ''; vals.TTFB = nav.responseStart }
    } catch (e) {}
    function rating(name, v) {
      var t = { LCP: [2500, 4000], INP: [200, 500], CLS: [0.1, 0.25], FCP: [1800, 3000], TTFB: [800, 1800] }[name]
      if (!t) return ''
      return v <= t[0] ? 'good' : v <= t[1] ? 'needs-improvement' : 'poor'
    }
    function observe(type, cb) {
      try { new PerformanceObserver(function (l) { l.getEntries().forEach(cb) }).observe({ type: type, buffered: true }) } catch (e) {}
    }
    observe('largest-contentful-paint', function (e) { vals.LCP = e.startTime })
    observe('paint', function (e) { if (e.name === 'first-contentful-paint') vals.FCP = e.startTime })
    var cls = 0
    observe('layout-shift', function (e) { if (!e.hadRecentInput) { cls += e.value; vals.CLS = cls } })
    var inp = 0
    observe('event', function (e) {
      if (e.interactionId && e.duration > inp) { inp = e.duration; vals.INP = inp }
    })
    function flush() {
      if (document.prerendering) return
      Object.keys(vals).forEach(function (name) {
        var v = vals[name]
        if (v == null || sent[name] === v) return
        sent[name] = v
        gtag('event', 'web_vitals', {
          metric_name: name,
          value: name === 'CLS' ? Math.round(v * 1000) : Math.round(v),
          metric_rating: rating(name, v),
          navigation_type: navType,
          page_path: location.pathname,
          page_language: PAGE_LANG,
          transport_type: 'beacon'
        })
      })
    }
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') flush()
    })
    window.addEventListener('pagehide', flush)
  })()
})()
