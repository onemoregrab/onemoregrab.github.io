// 공식 포털 다국어(ko · en · ja · zh-TW · es · pt · ar) 전환.
// - 정적 경로(/en/ /ja/ /zh-tw/ /es/ /pt/ /ar/, 루트는 한국어)를 먼저 본다. 그 경로의 페이지는
//   이미 그 언어로 그려져 있고(tools/build_i18n_pages.py), 여기서는 언어 단추와 기억만 맞춘다.
// - 정적 경로가 없는 페이지(/notice/ · /support/ · /legal/*)는 예전처럼 ?lang=xx 로 그 자리에서 바꾼다.
// - HTML 의 한국어 원문은 그대로 두고, data-i18n 계열 표시가 붙은 요소만 바꾼다.
//   그래서 한국어로 볼 때 화면은 손대기 전과 완전히 같다(원문을 그대로 되돌려 놓는다).
// - 사전 원본은 assets/i18n-dict-a/b.js, 런타임에는 언어별 분리본(i18n-dict-<lang>.js)을
//   현재 언어 것만 지연 로드한다(한국어는 사전이 없어 0KB). 분리: tools/split-i18n-dicts.mjs
(function () {
  'use strict'

  var LANGS = ['ko', 'en', 'ja', 'zh-TW', 'es', 'pt', 'ar']
  var CODES = { ko: 'KO', en: 'EN', ja: 'JA', 'zh-TW': '繁', es: 'ES', pt: 'PT', ar: 'AR' }
  var NAMES = { ko: '한국어', en: 'English', ja: '日本語', 'zh-TW': '繁體中文', es: 'Español', pt: 'Português', ar: 'العربية' }
  var PATH = { ko: '/', en: '/en/', ja: '/ja/', 'zh-TW': '/zh-tw/', es: '/es/', pt: '/pt/', ar: '/ar/' }
  var STORE_KEY = 'omg-lang'
  window.OMG_I18N_DICT = window.OMG_I18N_DICT || {}
  var D = window.OMG_I18N_DICT
  var DICT_SLUG = { en: 'en', ja: 'ja', 'zh-TW': 'zh-tw', es: 'es', pt: 'pt', ar: 'ar' }
  // 사전 파일 내용 해시(sha256 앞 8자리). 사전 재생성 시 반드시 동반 갱신 —
  // 안 바꾸면 SW 해시 자산 캐시 우선이라 옛 번역이 계속 나간다.
  var DICT_HASH = { en: '824422c3', ja: '8f270fa4', 'zh-TW': '6b6e5c16', es: '9d001e83', pt: '8b63e5c6', ar: 'ef83de57' }
  var dictLoading = {}
  // 사전 하나를 불러온다. 해시 주소가 실패하면(구버전 탭·캐시 어긋남) 해시 없는
  // 주소로 한 번 더 시도하고, 그래도 안 되면 실패를 알린다.
  function loadOne(lang, done) {
    if (lang === 'ko' || D[lang]) { if (done) done(true); return }
    if (dictLoading[lang]) { dictLoading[lang].push(done); return }
    dictLoading[lang] = done ? [done] : []
    var retried = false
    function finish() {
      var cbs = dictLoading[lang] || []
      delete dictLoading[lang]
      cbs.forEach(function (cb) { if (cb) cb(!!D[lang]) })
    }
    function attempt(src) {
      var sc = document.createElement('script')
      sc.src = src
      sc.onload = sc.onerror = function () {
        if (!D[lang] && !retried) {
          retried = true
          attempt('/assets/i18n-dict-' + DICT_SLUG[lang] + '.js')
          return
        }
        finish()
      }
      document.head.appendChild(sc)
    }
    attempt('/assets/i18n-dict-' + DICT_SLUG[lang] + '.js?v=' + DICT_HASH[lang])
  }
  // 현재 언어 사전과 함께 영어 사전도 불러온다: 키가 빠진 문장은 한국어가 아니라
  // 영어로 폴백한다(lookup이 D.en을 보는데 정작 영어 사전을 안 불러오던 문제).
  function loadDict(lang, done) {
    var need = lang === 'ko' || lang === 'en' ? [lang] : [lang, 'en']
    var left = need.length
    var ok = {}
    need.forEach(function (l) {
      loadOne(l, function (success) {
        ok[l] = success
        if (--left === 0 && done) done(ok)
      })
    })
  }
  // 사전이 끝내 안 오면 lang/dir만 바뀐 한국어 화면을 남기지 않고 한국어로 되돌린다.
  function dictFailed(lang, ok) {
    return lang !== 'ko' && ok && !ok[lang] && !D.en
  }
  function utmQuery() {
    try {
      var utm = window.__omgUtm || JSON.parse(sessionStorage.getItem('omg-utm') || '{}') || {}
      var q = new URLSearchParams()
      ;['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) {
        if (utm[k]) q.set(k, utm[k])
      })
      var str = q.toString()
      return str ? '?' + str : ''
    } catch (e) { return '' }
  }
  var marks = []
  var current = 'ko'
  var titleKo = document.title
  var descEl = document.querySelector('meta[name="description"]')
  var descKo = descEl ? descEl.getAttribute('content') : ''

  var GLOBE = '<svg class="globe" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M3.2 9h17.6M3.2 15h17.6M12 3c2.6 2.6 3.9 5.7 3.9 9S14.6 18.4 12 21c-2.6-2.6-3.9-5.7-3.9-9S9.4 5.6 12 3z"></path></svg>'

  function lookup(key) {
    if (current === 'ko') return null
    var d = D[current]
    if (d && d[key] != null) return d[key]
    var e = D.en
    if (e && e[key] != null) return e[key]
    return null
  }

  function t(key, fallback) {
    var v = lookup(key)
    if (v != null) return v
    return fallback == null ? key : fallback
  }

  // 1. 표시가 붙은 요소의 한국어 원문을 기억해 둔다(언어를 되돌릴 때 그대로 복원).
  var ATTRS = ['alt', 'aria-label', 'title', 'content', 'data-name', 'data-desc', 'data-stages', 'data-doll', 'data-boss', 'placeholder']

  function collect() {
    marks = []
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n],[data-i18n-html]'), function (el) {
      var k = el.getAttribute('data-i18n')
      if (k) marks.push({ el: el, key: k, type: 'text', ko: el.textContent })
      k = el.getAttribute('data-i18n-html')
      if (k) marks.push({ el: el, key: k, type: 'html', ko: el.innerHTML })
    })
    ATTRS.forEach(function (attr) {
      Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-' + attr + ']'), function (el) {
        marks.push({ el: el, key: el.getAttribute('data-i18n-' + attr), type: 'attr', attr: attr, ko: el.getAttribute(attr) || '' })
      })
    })
  }

  // 2. 지금 언어로 화면을 채운다.
  function apply() {
    marks.forEach(function (m) {
      var v = lookup(m.key)
      var text = v == null ? m.ko : v
      if (m.type === 'text') {
        if (m.el.textContent !== text) m.el.textContent = text
      } else if (m.type === 'html') {
        if (m.el.innerHTML !== text) m.el.innerHTML = text
      } else if (m.el.getAttribute(m.attr) !== text) {
        m.el.setAttribute(m.attr, text)
      }
    })

    /* 언어별 self-canonical: ?lang= 주소가 각자 자기 주소를 canonical로 선언하게
       맞춘다(정적 HTML의 canonical은 한국어 주소 고정이라 hreflang alternate와
       어긋났다). 지금 언어의 alternate가 없으면(공지 상세는 ko/en만 선언)
       본문이 실제로 보이는 영어 alternate를 canonical로 삼는다. */
    try {
      var canon = document.querySelector('link[rel="canonical"]')
      if (canon && !staticPage()) {
        var alt = document.querySelector('link[rel="alternate"][hreflang="' + current + '"]') ||
          document.querySelector('link[rel="alternate"][hreflang="en"]')
        if (alt) canon.setAttribute('href', alt.getAttribute('href'))
      }
    } catch (e) {}

    // 문서 언어·방향(아랍어는 오른쪽에서 왼쪽으로 읽는다)
    document.documentElement.setAttribute('lang', current === 'zh-TW' ? 'zh-Hant' : current)
    document.documentElement.setAttribute('dir', current === 'ar' ? 'rtl' : 'ltr')

    // 페이지 제목과 설명
    var page = (document.body && document.body.getAttribute('data-page')) || 'home'
    var title = t('meta.' + page + '.title', '')
    document.title = title || titleKo
    if (descEl) {
      var desc = t('meta.' + page + '.desc', '')
      descEl.setAttribute('content', desc || descKo)
    }

    // 도감 탭을 눌렀을 때 위 배너에 보이는 값도 지금 언어로 맞춘다
    var active = document.querySelector('.tab-btn.is-active')
    if (active) {
      var fields = { 'cb-name': 'data-name', 'cb-desc': 'data-desc', 'cb-stages': 'data-stages', 'cb-doll': 'data-doll', 'cb-boss': 'data-boss' }
      Object.keys(fields).forEach(function (id) {
        var el = document.getElementById(id)
        if (el) el.textContent = active.getAttribute(fields[id]) || ''
      })
    }

    updateSwitcher()
  }

  // 2-1. 정적 언어 경로 도우미. 주소가 /en/ 처럼 시작하면 그 언어가 이 페이지의 언어다.
  function pathLang() {
    var m = /^\/(en|ja|zh-tw|es|pt|ar)(?:\/|$)/i.exec(location.pathname)
    if (!m) return null
    var s = m[1].toLowerCase()
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].toLowerCase() === s) return LANGS[i]
    return null
  }

  function staticPage() {
    return document.documentElement.hasAttribute('data-lang-set')
  }

  // 3. 언어 전환 단추(상단 바)와 모바일 메뉴 안의 언어 목록
  function closeMenu() {
    var wrap = document.getElementById('langSwitch') || document.getElementById('lang-switch')
    if (!wrap) return
    wrap.classList.remove('is-open')
    var btn = document.getElementById('langBtn') || document.getElementById('lang-btn')
    if (btn) btn.setAttribute('aria-expanded', 'false')
    // 닫히는 언어 메뉴 안에 초점이 남아 사라지지 않게 버튼으로 되돌린다
    var menu = wrap.querySelector('.lang-menu')
    if (btn && menu && menu.contains(document.activeElement)) btn.focus({ preventScroll: true })
  }

  function updateSwitcher() {
    var code = document.getElementById('lang-code')
    if (code) code.textContent = CODES[current] || 'KO'
    var btn = document.getElementById('langBtn') || document.getElementById('lang-btn')
    // 버튼 이름에 현재 언어 이름(기존 언어명)을 함께 알린다
    if (btn) btn.setAttribute('aria-label', t('lang.label', '언어') + ': ' + (NAMES[current] || current))
    Array.prototype.forEach.call(document.querySelectorAll('.lang-menu a, .mob-lang-links button, .panel-menu .row a[data-lang]'), function (a) {
      var on = String(a.getAttribute('data-lang') || '').toLowerCase() === current.toLowerCase()
      a.removeAttribute('aria-selected')
      if (on) a.setAttribute('aria-current', 'page')
      else a.removeAttribute('aria-current')
      a.classList.toggle('is-active', on)
    })
  }

  function choose(lang) {
    lang = norm(lang)
    if (!lang) return
    try { localStorage.setItem(STORE_KEY, lang) } catch (e) {}

    // 정적 경로가 있는 페이지(홈과 /en/ 등)에서는 그 언어 주소로 이동한다.
    // 주소와 화면 언어가 어긋나지 않게 하고, 검색엔진이 한 주소만 색인하게 한다.
    if (staticPage()) {
      var target = PATH[lang] + utmQuery() + (location.hash || '')
      closeMenu()
      if (PATH[lang] !== location.pathname) location.assign(target)
      return
    }

    current = lang
    // 사전이 도착해 화면이 바뀐 뒤에 알려야 듣는 쪽이 새 언어로 읽는다
    loadDict(lang, function (ok) {
      if (lang !== current) return // 연속 전환 시 늦게 도착한 옛 사전이 새 언어를 덮지 않게
      if (dictFailed(lang, ok)) {
        current = 'ko'
        apply()
        try {
          document.dispatchEvent(new CustomEvent('omg:langchange', { detail: { lang: 'ko' } }))
        } catch (e) {}
        return
      }
      apply()
      try {
        document.dispatchEvent(new CustomEvent('omg:langchange', { detail: { lang: lang } }))
      } catch (e) {}
    })
    try {
      var url = new URL(location.href)
      if (lang === 'ko') url.searchParams.delete('lang')
      else url.searchParams.set('lang', lang)
      history.replaceState(null, '', url.pathname + (url.search || '') + url.hash)
    } catch (e) {}
    closeMenu()
    var drawer = document.getElementById('mob-drawer')
    if (drawer && drawer.classList.contains('is-open')) {
      drawer.classList.remove('is-open')
      var mob = document.getElementById('mob-btn')
      if (mob) mob.setAttribute('aria-expanded', 'false')
    }
  }

  function mount() {
    // 전 페이지 공용 상단바(assets/topbar.js)가 이미 있으면 그 언어 링크에 전환만 연결한다.
    var existing = document.getElementById('langSwitch')
    if (existing) {
      Array.prototype.forEach.call(document.querySelectorAll('#langSwitch .lang-menu a[data-lang], .panel-menu .row a[data-lang]'), function (a) {
        a.addEventListener('click', function (e) { e.preventDefault(); choose(a.getAttribute('data-lang')) })
      })
      return
    }
    var bar = document.querySelector('.riot-bar-inner .bar-right')
    if (bar && !document.getElementById('lang-switch')) {
      var wrap = document.createElement('div')
      wrap.className = 'lang-switch'
      wrap.id = 'lang-switch'

      var btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'lang-btn'
      btn.id = 'lang-btn'
      btn.setAttribute('aria-haspopup', 'true')
      btn.setAttribute('aria-expanded', 'false')
      btn.innerHTML = GLOBE + '<span id="lang-code">' + (CODES[current] || 'KO') + '</span><span class="caret" aria-hidden="true">▾</span>'

      var menu = document.createElement('div')
      menu.className = 'lang-menu'
      menu.id = 'lang-menu'
      menu.setAttribute('role', 'menu')
      LANGS.forEach(function (l) {
        var a = document.createElement('a')
        a.href = staticPage() ? PATH[l] : '?lang=' + l
        a.setAttribute('role', 'menuitem')
        a.setAttribute('data-lang', l)
        a.innerHTML = '<span>' + NAMES[l] + '</span><span class="code">' + CODES[l] + '</span>'
        a.addEventListener('click', function (e) { e.preventDefault(); choose(l) })
        menu.appendChild(a)
      })

      wrap.appendChild(btn)
      wrap.appendChild(menu)
      // 다운로드 버튼 바로 앞에 둔다(오른쪽 끝은 다운로드 버튼이 맡는다)
      bar.insertBefore(wrap, bar.querySelector('.bar-btn-cta') || bar.querySelector('.mob-toggle'))

      btn.addEventListener('click', function (e) {
        e.stopPropagation()
        var open = !wrap.classList.contains('is-open')
        wrap.classList.toggle('is-open', open)
        btn.setAttribute('aria-expanded', open ? 'true' : 'false')
      })
      document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) closeMenu() })
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu() })
    }

    var drawer = document.getElementById('mob-drawer')
    if (drawer && !document.getElementById('mob-lang')) {
      var box = document.createElement('div')
      box.className = 'mob-lang'
      box.id = 'mob-lang'
      var head = document.createElement('span')
      head.className = 'mob-sns-title'
      head.setAttribute('data-i18n', 'lang.label')
      head.textContent = '언어'
      var row = document.createElement('div')
      row.className = 'mob-lang-links'
      LANGS.forEach(function (l) {
        var b = document.createElement('button')
        b.type = 'button'
        b.setAttribute('data-lang', l)
        b.textContent = NAMES[l]
        b.addEventListener('click', function () { choose(l) })
        row.appendChild(b)
      })
      box.appendChild(head)
      box.appendChild(row)
      drawer.appendChild(box)
    }
  }

  // 4. 언어 고르기: 정적 경로 > 주소의 lang > 저장된 선택 > 브라우저 언어
  function norm(tag) {
    if (!tag) return null
    var v = String(tag).toLowerCase()
    if (v.indexOf('ko') === 0) return 'ko'
    if (v.indexOf('ja') === 0) return 'ja'
    if (v.indexOf('zh') === 0) return 'zh-TW'
    if (v.indexOf('es') === 0) return 'es'
    if (v.indexOf('pt') === 0) return 'pt'
    if (v.indexOf('ar') === 0) return 'ar'
    if (v.indexOf('en') === 0) return 'en'
    return null
  }

  function detect() {
    var p = pathLang()
    if (p) return p // 정적 경로(/en/ 등)가 가장 분명한 신호다
    var q = null
    try { q = new URLSearchParams(location.search).get('lang') } catch (e) {}
    if (q) {
      var hit = norm(q)
      if (hit) return hit
      for (var i = 0; i < LANGS.length; i++) if (LANGS[i].toLowerCase() === String(q).toLowerCase()) return LANGS[i]
    }
    try {
      var saved = norm(localStorage.getItem(STORE_KEY))
      if (saved) return saved
    } catch (e) {}
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || navigator.userLanguage || '']
    for (var j = 0; j < list.length; j++) {
      var n = norm(list[j])
      if (n) return n
    }
    return 'en'
  }

  // 5. 다른 스크립트가 쓰는 도구
  window.OMG_I18N = {
    langs: LANGS,
    lang: function () { return current },
    t: t,
    // {ko, en} 형태의 값에서 지금 언어에 맞는 것을 고른다(없으면 영어, 그다음 한국어)
    pick: function (obj) {
      if (!obj) return ''
      if (current === 'ko') return obj.ko || obj.en || ''
      return obj[current] || obj.en || obj.ko || ''
    },
    // 앱과 함께 쓰는 공지(/omg-policy/notice.json): 우리 사전에 그 언어 문장이 있으면 그것을 쓴다
    noticeText: function (id, field, obj) {
      var d = D[current]
      if (d && d['notice.' + id + '.' + field] != null) return d['notice.' + id + '.' + field]
      if (!obj) return null
      if (current === 'ko') return obj.ko || obj.en || null
      return obj.en || obj.ko || null
    },
    set: choose,
    refresh: apply
  }

  // 6. 예전 ?lang= 주소는 홈에서만 정적 경로로 보낸다(같은 화면이 두 주소로 색인되지 않게).
  function migrateQuery() {
    if (pathLang() || !staticPage()) return false
    var q = null
    try { q = new URLSearchParams(location.search).get('lang') } catch (e) {}
    if (!q) return false
    var n = null
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].toLowerCase() === String(q).toLowerCase()) n = LANGS[i]
    if (!n) n = norm(q)
    if (!n) return false
    if (n === 'ko') {
      try {
        var url = new URL(location.href)
        url.searchParams.delete('lang')
        history.replaceState(null, '', url.pathname + (url.search || '') + url.hash)
      } catch (e) {}
      return false
    }
    // lang만 빼고 나머지 쿼리(utm 등)는 정적 경로로 함께 넘긴다
    var rest = ''
    try {
      var u2 = new URL(location.href)
      u2.searchParams.delete('lang')
      rest = u2.search || ''
    } catch (e) {}
    location.replace(PATH[n] + rest + (location.hash || ''))
    return true
  }

  if (migrateQuery()) return

  current = detect()
  // 정적 경로로 들어왔으면 그 언어를 기억해 둔다(공지·고객센터로 걸어가도 같은 언어로 보인다)
  if (pathLang()) {
    try { localStorage.setItem(STORE_KEY, current) } catch (e) {}
  }
  document.documentElement.setAttribute('lang', current === 'zh-TW' ? 'zh-Hant' : current)
  if (current === 'ar') document.documentElement.setAttribute('dir', 'rtl')
  mount()
  collect()
  apply()
  var initialLang = current
  loadDict(initialLang, function (ok) {
    if (initialLang !== current) return
    if (dictFailed(initialLang, ok)) {
      current = 'ko'
      apply()
      try {
        document.dispatchEvent(new CustomEvent('omg:langchange', { detail: { lang: 'ko' } }))
      } catch (e) {}
      return
    }
    apply()
    try {
      document.dispatchEvent(new CustomEvent('omg:langchange', { detail: { lang: initialLang } }))
    } catch (e) {}
  })
})()
