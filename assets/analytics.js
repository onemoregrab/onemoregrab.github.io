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

  var consent = null
  try { consent = localStorage.getItem('omg-analytics-consent') } catch (e) {}

  /* 동의 배너(하단 슬림 바, 2026-12-23 A안 결정): 선택이 없을 때만 처음 한 번
     뜬다. 동의/동의 안 함 같은 크기, 거부해도 이용 차이 없음. 인트로가 있으면
     끝난 뒤에 뜨고, 메뉴·검색(z 200+)보다는 아래(z 150)에 깔린다.
     개인정보처리방침의 #consent-settings 링크로 들어오면 다시 선택할 수 있다. */
  var CONSENT_TEXT = {
    'ko': { t: '방문 통계를 수집해도 될까요?', d: '동의하시면 Google Analytics로 방문과 다운로드 클릭만 측정합니다.', link: '개인정보처리방침', yes: '동의', no: '동의 안 함', label: '방문 통계 수집 동의' },
    'en': { t: 'May we collect visit statistics?', d: 'With your consent, we only measure visits and download clicks with Google Analytics.', link: 'Privacy Policy', yes: 'Allow', no: 'No thanks', label: 'Visit statistics consent' },
    'ja': { t: '訪問統計を収集してもよいですか？', d: '同意いただくと、Google Analyticsで訪問とダウンロードのクリックのみを測定します。', link: 'プライバシーポリシー', yes: '同意する', no: '同意しない', label: '訪問統計の収集への同意' },
    'zh-TW': { t: '可以收集造訪統計嗎？', d: '若您同意，我們只會用 Google Analytics 測量造訪與下載點擊。', link: '隱私權政策', yes: '同意', no: '不同意', label: '造訪統計收集同意' },
    'es': { t: '¿Podemos recopilar estadísticas de visitas?', d: 'Con tu consentimiento, solo medimos visitas y clics de descarga con Google Analytics.', link: 'Política de privacidad', yes: 'Aceptar', no: 'No, gracias', label: 'Consentimiento de estadísticas de visitas' },
    'pt': { t: 'Podemos coletar estatísticas de visitas?', d: 'Com o seu consentimento, medimos apenas visitas e cliques de download com o Google Analytics.', link: 'Política de privacidade', yes: 'Aceitar', no: 'Não, obrigado', label: 'Consentimento de estatísticas de visitas' },
    'ar': { t: 'هل يمكننا جمع إحصائيات الزيارات؟', d: 'بموافقتك، نقيس فقط الزيارات ونقرات التنزيل باستخدام Google Analytics.', link: 'سياسة الخصوصية', yes: 'موافقة', no: 'لا، شكرًا', label: 'الموافقة على إحصائيات الزيارات' }
  }
  function showConsentBanner() {
    if (document.getElementById('omg-consent')) return
    var tx = CONSENT_TEXT[PAGE_LANG] || CONSENT_TEXT.ko
    var bar = document.createElement('div')
    bar.id = 'omg-consent'
    bar.setAttribute('role', 'region')
    bar.setAttribute('aria-label', tx.label)
    if (PAGE_LANG === 'ar') bar.setAttribute('dir', 'rtl')
    bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:150;background:rgba(13,15,19,.94);' +
      '-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-top:1px solid #2b3038;color:#F2F1EC;' +
      'padding:14px 20px calc(14px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:22px;' +
      'justify-content:space-between;font-family:inherit;transform:translateY(100%);transition:transform .35s ease'
    var msg = document.createElement('div')
    msg.style.cssText = 'max-width:640px;font-size:14px;line-height:1.6'
    var b = document.createElement('b'); b.textContent = tx.t; b.style.fontWeight = '700'
    var small = document.createElement('small')
    small.style.cssText = 'display:block;color:#B9BCC4;font-size:12.5px;margin-top:3px'
    small.appendChild(document.createTextNode(tx.d + ' '))
    var a = document.createElement('a')
    a.href = '/legal/privacy/' + (PAGE_LANG === 'ko' ? '' : '?lang=' + PAGE_LANG.toLowerCase())
    a.textContent = tx.link
    a.style.cssText = 'color:#9db9e8;text-underline-offset:3px'
    small.appendChild(a)
    msg.appendChild(b); msg.appendChild(small)
    var btns = document.createElement('div')
    btns.style.cssText = 'display:flex;gap:8px;flex:none'
    function mkBtn(text, yes) {
      var btn = document.createElement('button')
      btn.type = 'button'; btn.textContent = text
      btn.style.cssText = 'appearance:none;border-radius:10px;padding:12px 20px;font-size:14px;font-weight:650;' +
        'cursor:pointer;min-height:44px;font-family:inherit;' +
        (yes ? 'background:#3B82F6;border:1px solid #3B82F6;color:#fff'
             : 'background:transparent;border:1px solid #454c58;color:#F2F1EC')
      btn.addEventListener('click', function () { choose(yes) })
      return btn
    }
    btns.appendChild(mkBtn(tx.no, false))
    btns.appendChild(mkBtn(tx.yes, true))
    bar.appendChild(msg); bar.appendChild(btns)
    if (window.matchMedia && window.matchMedia('(max-width:640px)').matches) {
      bar.style.flexDirection = 'column'; bar.style.alignItems = 'stretch'; bar.style.gap = '12px'
      btns.style.width = '100%'
      btns.childNodes.forEach(function (n) { n.style.flex = '1' })
    }
    document.body.appendChild(bar)
    requestAnimationFrame(function () { bar.style.transform = 'translateY(0)' })
    function choose(yes) {
      try { localStorage.setItem('omg-analytics-consent', yes ? 'granted' : 'denied') } catch (e) {}
      if (location.hash === '#consent-settings') {
        try { history.replaceState(null, '', location.pathname + location.search) } catch (e) {}
      }
      bar.style.transform = 'translateY(100%)'
      setTimeout(function () { if (bar.parentNode) bar.parentNode.removeChild(bar) }, 400)
      if (yes) startGA()
      else {
        // 거부로 바꾸면 이미 심긴 GA 쿠키를 지운다(다음 로드부터 수집 없음).
        document.cookie.split(';').forEach(function (c) {
          var name = c.split('=')[0].trim()
          if (/^_ga/.test(name)) {
            document.cookie = name + '=; Max-Age=0; path=/'
            document.cookie = name + '=; Max-Age=0; path=/; domain=.' + location.hostname
          }
        })
      }
    }
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape' && bar.parentNode) {
        bar.parentNode.removeChild(bar)
        document.removeEventListener('keydown', esc)
        if (location.hash === '#consent-settings') {
          try { history.replaceState(null, '', location.pathname + location.search) } catch (err) {}
        }
      }
    })
  }
  function queueConsentBanner() {
    var intro = document.getElementById('intro')
    var waited = 0
    ;(function wait() {
      var introOn = intro && intro.parentNode && getComputedStyle(intro).display !== 'none' &&
        getComputedStyle(intro).visibility !== 'hidden' && Number(getComputedStyle(intro).opacity) > 0.05
      if (introOn && waited < 4500) { waited += 250; setTimeout(wait, 250); return }
      showConsentBanner()
    })()
  }
  // 방침 페이지 안에서 재선택 링크를 누르면 새로고침 없이 배너를 다시 연다.
  window.addEventListener('hashchange', function () {
    if (location.hash === '#consent-settings') queueConsentBanner()
  })
  var forceConsent = location.hash === '#consent-settings'
  if (consent !== 'granted') {
    if (consent !== 'denied' || forceConsent) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', queueConsentBanner)
      else queueConsentBanner()
    }
    if (!forceConsent) return
    if (consent !== 'granted') return
  } else if (forceConsent) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', queueConsentBanner)
    else queueConsentBanner()
  }
  startGA()
  var gaStarted = false
  function startGA() {
  if (gaStarted) return
  gaStarted = true

  var s = document.createElement('script')
  s.async = true
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id)
  document.head.appendChild(s)

  window.dataLayer = window.dataLayer || []
  window.gtag = function () { window.dataLayer.push(arguments) }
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
      : href.indexOf('onestore') >= 0 ? 'one_store'
      : href.indexOf('verse8.io') >= 0 ? 'verse8' : null
    if (!store) return
    var game = href.indexOf('boomhill') >= 0 || href.indexOf('6843220475') >= 0 ? 'boomhill'
      : href.indexOf('s5C2j4a') >= 0 ? 'one_more_banana_run'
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
  }
})()
