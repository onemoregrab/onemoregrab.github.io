/* 7시간 개선 33턴: 새 공지 배지 + 읽음 상태.
   최근 7일 안에 올라온 공지 중 아직 열지 않은 것만 "새 공지"로 센다(처음 온
   방문자에게 옛 공지 17건을 전부 안 읽음으로 보여 주지 않기 위해서다).
   읽음은 이 기기에만 저장하고(omg-notice-read-v1), 공지 상세 페이지를 열거나
   목록에서 눌러 들어가면 그 공지만 읽음이 된다. 목록을 여는 것만으로는
   전부 읽음 처리하지 않는다.
   주의: 새 공지를 올릴 때 아래 NOTICES에 슬러그·날짜를 한 줄 추가할 것.
   (공지 목록 페이지는 DOM에서 읽으므로 이 표는 배지 개수 전용이다.) */
;(function () {
  'use strict'
  var NOTICES = [
    ['boomhill-android', '2026-12-21'], ['nvidia-inception', '2026-12-15'],
    ['v1011', '2026-12-14'], ['jan5-event', '2026-12-11'],
    ['reddit-gotd', '2026-12-11'], ['grok-builders', '2026-12-11'],
    ['sail-startups', '2026-12-11'], ['cloud9-jetbrains', '2026-12-11'],
    ['verse8-tripothon', '2026-12-11'], ['boomhill-launch', '2026-12-08'],
    ['v1010', '2026-12-08'], ['v109-christmas', '2026-12-02'],
    ['v105', '2026-11-18'], ['terms', '2026-11-18'],
    ['worldtour', '2026-11-15'], ['trophy', '2026-11-14'],
    ['launch', '2026-11-13']
  ]
  var KEY = 'omg-notice-read-v1'
  var WINDOW_MS = 7 * 86400000
  var LABEL = {
    ko: '새 공지 {n}개', en: '{n} new notice(s)', ja: '新しいお知らせ {n}件',
    'zh-tw': '{n} 則新公告', es: '{n} aviso(s) nuevo(s)',
    pt: '{n} aviso(s) novo(s)', ar: '{n} إشعار جديد'
  }
  var MENU = {
    ko: '메뉴', en: 'Menu', ja: 'メニュー', 'zh-tw': '選單',
    es: 'Menú', pt: 'Menu', ar: 'القائمة'
  }

  function readSet() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY) || '[]')
      var s = {}
      if (Array.isArray(a)) a.forEach(function (x) { if (typeof x === 'string') s[x] = 1 })
      return s
    } catch (e) { return {} }
  }
  function save(set) {
    try { localStorage.setItem(KEY, JSON.stringify(Object.keys(set))) } catch (e) {}
  }
  function isFresh(dateStr) {
    var t = Date.parse(dateStr + 'T00:00:00+09:00')
    var now = Date.now()
    return isFinite(t) && now >= t && now - t < WINDOW_MS
  }
  function unread() {
    var set = readSet()
    return NOTICES.filter(function (n) { return isFresh(n[1]) && !set[n[0]] })
      .map(function (n) { return n[0] })
  }
  function lang() {
    var l = String(document.documentElement.lang || 'ko').toLowerCase()
    if (l === 'zh-hant' || l.indexOf('zh') === 0) return 'zh-tw'
    return LABEL[l] ? l : 'ko'
  }
  function mark(slug) {
    if (!slug) return
    var set = readSet()
    if (set[slug]) return
    set[slug] = 1
    save(set)
    render()
    try { document.dispatchEvent(new CustomEvent('omg:noticeread', { detail: { slug: slug } })) } catch (e) {}
  }
  function markAll() {
    var set = readSet()
    NOTICES.forEach(function (n) { set[n[0]] = 1 })
    save(set)
    render()
    try { document.dispatchEvent(new CustomEvent('omg:noticeread', { detail: { slug: null } })) } catch (e) {}
  }

  function pill(cls, n, label) {
    var s = document.createElement('span')
    s.className = cls
    s.textContent = n > 9 ? '9+' : String(n)
    s.setAttribute('aria-hidden', 'true')
    s.title = label
    return s
  }
  function render() {
    var list = unread()
    var n = list.length
    var lg = lang()
    var label = (LABEL[lg] || LABEL.ko).replace('{n}', n)
    var btn = document.getElementById('menuBtn')
    if (btn) {
      var old = btn.querySelector('.notice-dot')
      if (old) old.remove()
      if (n > 0) {
        btn.appendChild(pill('notice-dot', n, label))
        btn.setAttribute('aria-label', (MENU[lg] || MENU.ko) + ' · ' + label)
      } else if (btn.getAttribute('data-notice-labelled')) {
        btn.setAttribute('aria-label', MENU[lg] || MENU.ko)
      }
      if (n > 0) btn.setAttribute('data-notice-labelled', '1')
      else btn.removeAttribute('data-notice-labelled')
    }
    // 패널 메뉴의 공지 항목(미니게임 항목도 /notice/를 가리키므로 nav.news만)
    var link = document.querySelector('#panelMenu a[data-i18n="nav.news"]')
    if (link) {
      var oldP = link.querySelector('.notice-pill')
      if (oldP) oldP.remove()
      if (n > 0) link.appendChild(pill('notice-pill', n, label))
    }
    return n
  }

  // 공지 상세 페이지를 열면 그 공지는 읽음
  var m = location.pathname.match(/^\/notice\/([a-z0-9-]+)\/?$/)
  if (m && NOTICES.some(function (x) { return x[0] === m[1] })) mark(m[1])
  else render()

  document.addEventListener('omg:langchange', render)
  window.addEventListener('storage', function (e) { if (e.key === KEY) render() })
  window.addEventListener('pageshow', render)
  window.OMG_NOTICE_READ = {
    unread: unread, isRead: function (slug) { return !!readSet()[slug] },
    mark: mark, markAll: markAll, refresh: render, fresh: isFresh
  }
})()
