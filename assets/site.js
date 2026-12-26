// 공식 홈페이지 공용 스크립트: 출시 전환, 복사 버튼, 공지 불러오기. 외부 서버와 통신하지 않고, 쿠키·분석 도구를 쓰지 않는다.
(function () {
  'use strict'

  // 출시 버튼: config.js 의 launched 가 true 면 스토어 링크 버튼으로 바꾼다
  var cfg = window.OMG || {}
  var ctas = document.querySelectorAll('[data-cta]')
  function taggedStoreUrl(url, store) {
    try {
      var u = new URL(url)
      var lang = (document.documentElement.lang || 'ko').replace('zh-Hant', 'zh-tw')
      if (store === 'ios') {
        if (!u.searchParams.has('mt')) u.searchParams.set('mt', '8')
        if (!u.searchParams.has('ct')) u.searchParams.set('ct', 'omgweb_cta_' + lang)
      } else if (!u.searchParams.has('referrer')) {
        u.searchParams.set('referrer', 'utm_source=onemoregrab_web&utm_medium=portal&utm_campaign=' + lang + '&utm_content=cta')
      }
      return u.toString()
    } catch (e) { return url }
  }
  if (cfg.launched) {
    var appleSvg = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" style="margin-right:10px;flex-shrink:0" aria-hidden="true"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 1.01-2.87-.92.04-2.02.61-2.67 1.36-.58.65-1.09 1.71-1.03 2.74 1.03.08 2.07-.48 2.69-1.23z"/></svg>'
    var googlePlaySvg = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" style="margin-right:10px;flex-shrink:0" aria-hidden="true"><path d="M3.609 1.814L13.792 12 3.61 22.186c-.183-.243-.292-.55-.292-.888V2.702c0-.338.109-.645.292-.888zM15.207 13.415l2.256 2.256-11.83 6.726 9.574-8.982zm0-2.83L5.633 1.603l11.83 6.726-2.256 2.256zm1.414 1.415l3.208 1.825c.78.444.78 1.168 0 1.612l-3.208 1.825-1.921-1.921 1.921-1.841z"/></svg>'

    Array.prototype.forEach.call(ctas, function (cta) {
      var frag = document.createDocumentFragment()
      if (cfg.appStoreUrl && /^https:\/\/apps\.apple\.com\//.test(cfg.appStoreUrl)) {
        var aIos = document.createElement('a')
        aIos.className = 'btn'
        aIos.href = taggedStoreUrl(cfg.appStoreUrl, 'ios')
        aIos.rel = 'noopener'
        aIos.target = '_blank'
        aIos.innerHTML = appleSvg + '<span>App Store에서 받기</span>'
        frag.appendChild(aIos)
      }
      if (cfg.playUrl && /^https:\/\/play\.google\.com\//.test(cfg.playUrl)) {
        var aAos = document.createElement('a')
        aAos.className = 'btn'
        aAos.href = taggedStoreUrl(cfg.playUrl, 'aos')
        aAos.rel = 'noopener'
        aAos.target = '_blank'
        aAos.innerHTML = googlePlaySvg + '<span>Google Play에서 받기</span>'
        frag.appendChild(aAos)
      }
      if (frag.childNodes.length > 0) {
        if (cta.tagName === 'SPAN') {
          cta.replaceWith(frag)
        } else {
          cta.innerHTML = ''
          cta.appendChild(frag)
        }
      }
    })

    // 상단 스티키 바 다운로드 버튼
    var stickyCtas = document.querySelectorAll('[data-cta-sticky]')
    var appleSvgSm = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="margin-right:6px;flex-shrink:0" aria-hidden="true"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 1.01-2.87-.92.04-2.02.61-2.67 1.36-.58.65-1.09 1.71-1.03 2.74 1.03.08 2.07-.48 2.69-1.23z"/></svg>'
    var googlePlaySvgSm = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="margin-right:6px;flex-shrink:0" aria-hidden="true"><path d="M3.609 1.814L13.792 12 3.61 22.186c-.183-.243-.292-.55-.292-.888V2.702c0-.338.109-.645.292-.888zM15.207 13.415l2.256 2.256-11.83 6.726 9.574-8.982zm0-2.83L5.633 1.603l11.83 6.726-2.256 2.256zm1.414 1.415l3.208 1.825c.78.444.78 1.168 0 1.612l-3.208 1.825-1.921-1.921 1.921-1.841z"/></svg>'

    Array.prototype.forEach.call(stickyCtas, function (box) {
      var frag = document.createDocumentFragment()
      if (cfg.appStoreUrl && /^https:\/\/apps\.apple\.com\//.test(cfg.appStoreUrl)) {
        var aIos = document.createElement('a')
        aIos.className = 'btn-sticky ios'
        aIos.href = taggedStoreUrl(cfg.appStoreUrl, 'ios')
        aIos.rel = 'noopener'
        aIos.target = '_blank'
        aIos.innerHTML = appleSvgSm + '<span>App Store</span>'
        frag.appendChild(aIos)
      }
      if (cfg.playUrl && /^https:\/\/play\.google\.com\//.test(cfg.playUrl)) {
        var aAos = document.createElement('a')
        aAos.className = 'btn-sticky aos'
        aAos.href = taggedStoreUrl(cfg.playUrl, 'aos')
        aAos.rel = 'noopener'
        aAos.target = '_blank'
        aAos.innerHTML = googlePlaySvgSm + '<span>Google Play</span>'
        frag.appendChild(aAos)
      }
      if (frag.childNodes.length > 0) {
        box.appendChild(frag)
      }
    })
  }

  // 스티키 헤더 스크롤 감지
  var topBar = document.getElementById('top-bar')
  if (topBar) {
    var checkScroll = function () {
      if (window.scrollY > 200) {
        topBar.classList.add('is-scrolled')
      } else {
        topBar.classList.remove('is-scrolled')
      }
    }
    window.addEventListener('scroll', checkScroll, { passive: true })
    checkScroll()
  }

  // 우측 상단 메뉴: 바깥을 누르거나 Esc 를 누르거나 항목을 고르면 닫는다
  var menu = document.getElementById('menu')
  if (menu) {
    document.addEventListener('click', function (e) {
      if (!menu.open) return
      if (!menu.contains(e.target) || (e.target.closest && e.target.closest('.menu-panel a'))) menu.open = false
    })
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.open) { menu.open = false; var sm = menu.querySelector('summary'); if (sm) sm.focus() } })
  }

  // 주소의 #앵커가 가리키는 토글(고객문의)은 열어서 보여 준다
  function openHash() {
    var id = ''
    try { id = decodeURIComponent(location.hash.slice(1)) } catch (e) { id = location.hash.slice(1) }
    var el = id && document.getElementById(id)
    if (el && el.tagName === 'DETAILS') { el.open = true; el.scrollIntoView() }
  }
  openHash(); window.addEventListener('hashchange', openHash)

  // 복사 버튼 (환불 신청 메일 양식)
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.cp') : null
    if (!b) return
    var el = document.getElementById(b.getAttribute('data-cp'))
    if (!el) return
    var text = el.innerText || el.textContent
    var old = b.textContent
    function done() { b.textContent = '복사됨 ✓'; setTimeout(function () { b.textContent = old }, 1500) }
    function fallback() {
      try {
        var r = document.createRange(); r.selectNodeContents(el)
        var s = window.getSelection(); s.removeAllRanges(); s.addRange(r)
        if (document.execCommand('copy')) done(); else b.textContent = '길게 눌러 직접 복사'
      } catch (x) { b.textContent = '길게 눌러 직접 복사' }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback()
  })

  // 공지: 앱이 읽는 것과 같은 파일(/omg-policy/notice.json)을 읽어 보여 준다. 기간(from~until, 한국 날짜) 안의 공지만.
  //    문구는 지금 고른 언어로 쓴다(i18n 사전에 그 언어 문장이 있으면 그것, 없으면 영어, 그다음 한국어).
  var i18n = window.OMG_I18N
  var noticeItems = []
  function tr(key, kr) { return i18n && i18n.t ? i18n.t(key, kr) : kr }
  function locNotice(n, field) {
    if (!n) return ''
    if (i18n && i18n.noticeText) {
      var s = i18n.noticeText(n.id, field, n[field])
      if (s) return s
    }
    return (n[field] && (n[field].ko || n[field].en)) || ''
  }
  function curLang() { return document.documentElement.lang || 'ko' }

  // 공지 분류: id 기준. 새 공지는 기본값 game, 붐힐/스튜디오 소식은 여기 추가한다.
  var NOTICE_CAT = {
    'boomhill-android': '/assets/img/notice-thumb/product-boomhill-16x9.webp?v=187c272e', 'boomhill-launch': '/assets/img/notice-thumb/product-boomhill-16x9.webp?v=187c272e',
    'nvidia-inception': '/assets/img/notice-thumb/event-nvidia-inception.webp?v=330f36e0', 'reddit-gotd': 'studio', 'grok-builders': '/assets/img/notice-thumb/event-grok-builders.webp?v=874ae296',
    'sail-startups': '/assets/img/notice-thumb/event-sail-startups.webp?v=5ae1cc6b', 'cloud9-jetbrains': 'studio', 'verse8-tripothon': '/assets/img/notice-thumb/event-tripothon-s15.webp?v=5034fd51', 'privacy-ga4': '/assets/img/notice-thumb/og-njstudio.webp?v=ab499ecc'
  }
  // 공지 썸네일: 상세 페이지 대표 이미지 재사용
  var NOTICE_THUMB = {
    'privacy-ranking': '/assets/img/notice-thumb/og-njstudio.webp?v=ab499ecc',
    'onestore-launch': '/assets/img/notice-thumb/product-onemoregrab-16x9.webp?v=fb68b6f1',
    'boomhill-android': '/assets/img/notice-thumb/product-boomhill-16x9.webp?v=187c272e',
    'nvidia-inception': '/assets/img/notice-thumb/event-nvidia-inception.webp?v=330f36e0',
    'v1011': '/assets/img/notice-thumb/collection-lineup.webp?v=433f06e7',
    'jan5-event': '/assets/img/notice-thumb/product-onemoregrab-16x9.webp?v=fb68b6f1',
    'reddit-gotd': '/pv-site/assets/img/event-reddit-gotd.webp',
    'grok-builders': '/assets/img/notice-thumb/event-grok-builders.webp?v=874ae296',
    'sail-startups': '/assets/img/notice-thumb/event-sail-startups.webp?v=5ae1cc6b',
    'cloud9-jetbrains': '/pv-site/assets/img/event-cloud9-jetbrains.webp',
    'verse8-tripothon': '/assets/img/notice-thumb/event-tripothon-s15.webp?v=5034fd51',
    'boomhill-launch': '/assets/img/notice-thumb/product-boomhill-16x9.webp?v=187c272e',
    'v1010': '/assets/img/notice-thumb/event-v1010-mexico.webp?v=3fc34c39',
    'v109-christmas': '/assets/img/notice-thumb/product-onemoregrab-16x9.webp?v=fb68b6f1',
    'v105': '/assets/img/notice-thumb/play-korea.webp?v=2447f448',
    'terms': '/assets/img/notice-thumb/og-njstudio.webp?v=ab499ecc',
    'privacy-ga4': '/assets/img/notice-thumb/og-njstudio.webp?v=ab499ecc',
    'worldtour': '/assets/img/notice-thumb/worldmap.webp?v=2905c613',
    'trophy': '/assets/img/notice-thumb/collection.webp?v=01a159c1',
    'launch': '/assets/img/notice-thumb/hero-video-poster.webp?v=6faa174b'
  }
  function noticeCat(n) { return NOTICE_CAT[n.id] || 'game' }
  function catLabel(cat) {
    if (cat === 'boomhill') return tr('nav.boomhill', '붐힐마을 인형뽑기')
    if (cat === 'studio') return 'NJ Studio'
    return tr('nav.game', '한 판 더! 인형뽑기')
  }
  // 앱 공지 파일(notice.json)의 낡은 영문 발췌 교정. 한국어 원문은 페이지 정적 목록이 우선한다.
  var NOTICE_FIX_EN = {
    'jan5-event': { title: 'Play by Jan 10 for limited items!', body: 'Play by January 10 to receive Christmas-season limited items. Check in every day so you do not miss them.' },
    'reddit-gotd': { body: 'We ported One More Grab to a Reddit Devvit version and entered it in the Game of the Day Hackathon. The results announcement has been moved to January 13, 2027 (Korea time).' },
    'verse8-tripothon': { title: 'Entered in Tripothon S1.5', body: 'We applied to the Tripothon S1.5 game jam. Submissions open on January 1.' },
    'boomhill-launch': { body: 'Boomhill Village claw game launched on iPhone on December 8. Play 10 Boomhill stages with 12 dolls including Dao and Bazzi in a real-physics claw machine. It is now on Android too.' }
  }
  var NOTICE_READ = { ko: '읽음', en: 'Read', ja: '既読', 'zh-Hant': '已讀', 'zh-TW': '已讀', es: 'Leído', pt: 'Lido', ar: 'تمت قراءته' }
  function noticeReadText() { return NOTICE_READ[curLang()] || NOTICE_READ.en }

  // 33턴 읽음 상태: 최근 7일 공지 중 안 연 것만 새 공지(배지 모듈과 같은 규칙·키)
  var READ_KEY = 'omg-notice-read-v1'
  function readSet() {
    try { var a = JSON.parse(localStorage.getItem(READ_KEY) || '[]'), o = {}
      if (Array.isArray(a)) a.forEach(function (x) { if (typeof x === 'string') o[x] = 1 })
      return o } catch (e) { return {} }
  }
  /* 공지 상세 페이지를 열면 읽음으로 기록한다. 기록하는 곳이 없어 NEW 배지가
     읽은 뒤에도 7일간 남고 '읽음' 배지는 영원히 안 뜨던 문제 보정.
     목록 클릭 핸들러가 기대하는 OMG_NOTICE_READ.mark도 여기서 제공한다. */
  function markRead(id) {
    if (!/^[a-z0-9-]+$/.test(id || '')) return
    try {
      var a = JSON.parse(localStorage.getItem(READ_KEY) || '[]')
      if (!Array.isArray(a)) a = []
      if (a.indexOf(id) < 0) {
        a.push(id)
        if (a.length > 50) a = a.slice(a.length - 50)
        localStorage.setItem(READ_KEY, JSON.stringify(a))
      }
    } catch (e) {}
  }
  window.OMG_NOTICE_READ = { mark: markRead }
  ;(function markNoticeRead() {
    var m = /^\/notice\/([a-z0-9-]+)\/?$/.exec(location.pathname)
    if (!m) return
    /* 프리렌더(호버 speculation)만으로 읽음 처리되지 않게 실제 활성화 뒤에 기록 */
    if (document.prerendering) {
      document.addEventListener('prerenderingchange', function () { markRead(m[1]) }, { once: true })
    } else markRead(m[1])
  })()
  function isUnreadNotice(n, set) {
    if (!n || !n.id || !n.from || (set || readSet())[n.id]) return false
    var t = Date.parse(n.from + 'T00:00:00+09:00'), now = Date.now()
    return isFinite(t) && now >= t && now - t < 7 * 86400000
  }

  // 페이지에 미리 넣어 둔 정적 목록을 데이터로 읽는다.
  // 앱 공지 파일이 정적 목록보다 낡아 최신 공지가 사라지던 문제를 막기 위해 둘을 합친다.
  function staticItems(ul) {
    var out = []
    Array.prototype.forEach.call(ul.querySelectorAll('li[id]'), function (li) {
      var h = li.querySelector('h3')
      var t = li.querySelector('time')
      var body = ''
      Array.prototype.forEach.call(li.querySelectorAll('p'), function (p) {
        if (!body && !p.classList.contains('notice-more')) body = p.textContent.trim()
      })
      if (h) out.push({ id: li.id, from: li.getAttribute('data-from') || (t ? t.getAttribute('datetime') : ''), until: li.getAttribute('data-until') || '', title: { ko: h.textContent.trim() }, body: { ko: body } })
    })
    return out
  }
  function kstToday() { return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10) }
  /* 공지 기간(from~until): notice.json과 정적 목록 li[data-until] 양쪽이 같은 규칙.
     값은 'YYYY-MM-DD'(한국 날짜, until 당일까지 노출)만 인정한다. 형식이 깨진 값은
     기간 제한 없음으로 취급해 오타 하나로 공지가 사라지거나 영원히 남지 않게 한다.
     정책(2026-12-23 결정): 기간 공지는 until을 넣고 만료 후 목록에서 빼되 상세는 기록으로 남긴다. */
  function validDate(v) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return ''
    var t = Date.parse(v + 'T00:00:00+09:00')
    return isFinite(t) && new Date(t + 9 * 3600 * 1000).toISOString().slice(0, 10) === v ? v : ''
  }
  function inPeriod(n, today) {
    var from = validDate(n.from), until = validDate(n.until)
    return (!from || from <= today) && (!until || until >= today)
  }
  function mergeNotices(fetched, statics, blocked) {
    var today = kstToday()
    var byId = {}, out = []
    fetched.forEach(function (n) { if (n.id) byId[n.id] = n; out.push(n) })
    statics.forEach(function (st) {
      // 미래 공지 선노출·만료 공지 잔존 방지: 정적 목록도 기간 필터를 거치고,
      // 파일에서 기간 밖으로 판정된 id는 정적본으로 되살리지 않는다.
      if (!inPeriod(st, today) || (blocked && blocked[st.id])) return
      var hit = byId[st.id]
      if (!hit) { out.push(st); return }
      // 정적 목록의 한국어 제목·발췌가 더 최신이므로 우선하고, 영문은 파일 것을 살린다.
      hit.title = Object.assign({}, hit.title, { ko: st.title.ko })
      if (st.body.ko) hit.body = Object.assign({}, hit.body, { ko: st.body.ko })
      if (!hit.from && st.from) hit.from = st.from
      if (!validDate(hit.until) && validDate(st.until)) hit.until = st.until
    })
    out.forEach(function (n) {
      var fix = NOTICE_FIX_EN[n.id]
      if (fix) {
        if (fix.title) n.title = Object.assign({}, n.title, { en: fix.title })
        if (fix.body) n.body = Object.assign({}, n.body, { en: fix.body })
      }
    })
    return out.sort(function (x, y) { return String(y.from || '').localeCompare(String(x.from || '')) })
  }

  var NOTICE_MORE = {ko:'자세히 보기 \u2192',en:'Read more \u2192',ja:'\u8a73\u3057\u304f\u898b\u308b \u2192','zh-Hant':'\u67e5\u770b\u8a73\u60c5 \u2192','zh-TW':'\u67e5\u770b\u8a73\u60c5 \u2192',es:'Leer m\u00e1s \u2192',pt:'Leia mais \u2192',ar:'\u0627\u0642\u0631\u0623 \u0627\u0644\u0645\u0632\u064a\u062f \u2190'}
  var lists = [document.getElementById('home-notices'), document.getElementById('notice-list')].filter(Boolean)
  var staticsByList = lists.map(staticItems)
  var allStatics = []
  staticsByList.forEach(function (arr) { arr.forEach(function (n) { if (!allStatics.some(function (m) { return m.id === n.id })) allStatics.push(n) }) })
  noticeItems = mergeNotices([], allStatics)

  if (lists.length) {
    var today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10)
    // 정적 목록만으로 먼저 그리고, 파일이 오면 합쳐 다시 그린다.
    lists.forEach(function (ul) { render(ul, noticeItems) })
    var noticeCtl = window.AbortController ? new AbortController() : null
    var noticeTimer = noticeCtl ? setTimeout(function () { noticeCtl.abort() }, 8000) : null
    fetch('/omg-policy/notice.json', { cache: 'no-cache', signal: noticeCtl ? noticeCtl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json() })
      .then(function (data) {
        var seenId = {}
        var blocked = {}
        var fetched = (data && Array.isArray(data.notices) ? data.notices : []).filter(function (n) {
          if (!n || !/^[a-z0-9][a-z0-9-]*$/.test(n.id || '') || seenId[n.id]) return false
          seenId[n.id] = 1
          if (!inPeriod(n, today)) { blocked[n.id] = 1; return false }
          return n.title && (n.title.ko || n.title.en)
        })
        noticeItems = mergeNotices(fetched, allStatics, blocked)
        lists.forEach(function (ul) { render(ul, noticeItems) })
      })
      .catch(function () {
        // 파일을 못 읽어도 정적 목록으로 그린 공지는 그대로 둔다(빈 화면 방지)
      })
      .then(function () { if (noticeTimer) clearTimeout(noticeTimer) })
    // 언어를 바꾸면 불러온 공지를 그 언어로 다시 그린다
    document.addEventListener('omg:langchange', function () {
      lists.forEach(function (ul) { render(ul, noticeItems) })
    })
    lists.forEach(function (ul) {
      ul.addEventListener('click', function (e) {
        /* 새 탭으로 여는 수정키 클릭은 아직 읽은 게 아니므로 기록하지 않는다(상세에서 기록) */
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        var a = e.target.closest ? e.target.closest('a[href^="/notice/"]') : null
        if (!a) return
        var mm = a.getAttribute('href').match(/^\/notice\/([a-z0-9-]+)\//)
        if (mm && window.OMG_NOTICE_READ) window.OMG_NOTICE_READ.mark(mm[1])
      })
    })
    document.addEventListener('omg:noticeread', function () {
      lists.forEach(function (ul) { render(ul, noticeItems) })
    })
    /* 상세에서 뒤로 돌아오면(bfcache) 읽음 배지를 다시 그린다 */
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) lists.forEach(function (ul) { render(ul, noticeItems) })
    })
  }
  function noticeMoreText() { var l = curLang(); return NOTICE_MORE[l] || NOTICE_MORE.ko }
  function render(ul, items) {
    var limit = parseInt(ul.getAttribute('data-limit') || '0', 10)
    var shown = limit > 0 ? items.slice(0, limit) : items
    if (!shown.length) {
      if (ul.querySelector('li[id]')) return // 페이지에 미리 넣어 둔 기본 공지는 그대로 둔다(문구는 i18n 표시로 바뀐다)
      ul.textContent = ''
      var e0 = document.createElement('li'); e0.className = 'muted'; e0.textContent = tr('notice.empty', '지금 새로 알려 드릴 공지는 없어요.'); ul.appendChild(e0)
      return
    }
    var todayMs = Date.now() + 9 * 3600 * 1000
    var rset = readSet()
    // 언어 전환·읽음 표시로 다시 그릴 때 목록 안 포커스가 body로 떨어지지 않게 기억
    var focusId = null
    var ae = document.activeElement
    if (ae && ul.contains(ae)) {
      var li0 = ae.closest ? ae.closest('li[id]') : null
      if (li0) focusId = li0.id
    }
    ul.textContent = ''
    shown.forEach(function (n, idx) {
      var li = document.createElement('li')
      if (n.id) li.id = n.id
      li.setAttribute('data-cat', noticeCat(n))
      if (isUnreadNotice(n, rset)) li.setAttribute('data-unread', '1')
      var title = locNotice(n, 'title')
      if (n.id && NOTICE_THUMB[n.id]) {
        var th = document.createElement('img'); th.className = 'n-thumb' + (/og-njstudio|event-nvidia/.test(NOTICE_THUMB[n.id]) ? ' n-thumb-contain' : ''); th.src = NOTICE_THUMB[n.id]
        th.alt = ''; th.width = 176; th.height = 110; th.loading = idx === 0 ? 'eager' : 'lazy'; th.decoding = 'async'
        th.onerror = function () { th.remove() } // 깨진 썸네일 아이콘이 남지 않게
        li.appendChild(th)
      }
      var tx = document.createElement('div'); tx.className = 'n-text'; li.appendChild(tx)
      var meta = document.createElement('p'); meta.className = 'notice-meta'
      if (isUnreadNotice(n, rset)) {
        var nb = document.createElement('span'); nb.className = 'n-badge n-new'; nb.textContent = 'NEW'; meta.appendChild(nb)
      } else if (n.id && rset[n.id] && n.from && Date.now() - Date.parse(n.from + 'T00:00:00+09:00') < 7 * 86400000 && Date.now() >= Date.parse(n.from + 'T00:00:00+09:00')) {
        var rb = document.createElement('span'); rb.className = 'n-badge n-read'; rb.textContent = noticeReadText(); meta.appendChild(rb)
      }
      if (n.from) { var t = document.createElement('time'); t.setAttribute('datetime', n.from); t.textContent = n.from; meta.appendChild(t) }
      tx.appendChild(meta)
      var h = document.createElement('h3')
      if (n.id) { var ha = document.createElement('a'); ha.href = '/notice/' + n.id + '/'; ha.textContent = title; h.appendChild(ha) } else { h.textContent = title }
      tx.appendChild(h)
      ul.appendChild(li)
    })
    if (focusId) {
      var back = ul.querySelector('li[id="' + focusId + '"] a')
      if (back) back.focus({ preventScroll: true })
    }
  }

  // QR 코드 모달 동작
  var qrModal = document.getElementById('qr-modal')
  var openQrBtn = document.getElementById('open-qr-btn')
  var closeQrBtn = document.getElementById('close-qr-btn')
  if (qrModal && openQrBtn) {
    openQrBtn.addEventListener('click', function () {
      qrModal.classList.add('is-open')
    })
  }
  if (qrModal && closeQrBtn) {
    closeQrBtn.addEventListener('click', function () {
      qrModal.classList.remove('is-open')
    })
  }
  if (qrModal) {
    qrModal.addEventListener('click', function (e) {
      if (e.target === qrModal) qrModal.classList.remove('is-open')
    })
  }

  // 도감 탭 필터링
  var dollTabs = document.querySelectorAll('.doll-tab')
  var dollItems = document.querySelectorAll('.doll-item')
  if (dollTabs.length > 0 && dollItems.length > 0) {
    Array.prototype.forEach.call(dollTabs, function (tab) {
      tab.addEventListener('click', function () {
        var country = this.getAttribute('data-tab')
        Array.prototype.forEach.call(dollTabs, function (t) { t.classList.remove('is-active') })
        this.classList.add('is-active')

        Array.prototype.forEach.call(dollItems, function (item) {
          if (country === 'all' || item.getAttribute('data-country') === country) {
            item.style.display = 'flex'
          } else {
            item.style.display = 'none'
          }
        })
      })
    })
  }

})()
