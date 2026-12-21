// 공식 홈페이지 공용 스크립트: 출시 전환, 복사 버튼, 공지 불러오기. 외부 서버와 통신하지 않고, 쿠키·분석 도구를 쓰지 않는다.
(function () {
  'use strict'

  // 출시 버튼: config.js 의 launched 가 true 면 스토어 링크 버튼으로 바꾼다
  var cfg = window.OMG || {}
  var ctas = document.querySelectorAll('[data-cta]')
  if (cfg.launched) {
    var appleSvg = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" style="margin-right:10px;flex-shrink:0" aria-hidden="true"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 1.01-2.87-.92.04-2.02.61-2.67 1.36-.58.65-1.09 1.71-1.03 2.74 1.03.08 2.07-.48 2.69-1.23z"/></svg>'
    var googlePlaySvg = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" style="margin-right:10px;flex-shrink:0" aria-hidden="true"><path d="M3.609 1.814L13.792 12 3.61 22.186c-.183-.243-.292-.55-.292-.888V2.702c0-.338.109-.645.292-.888zM15.207 13.415l2.256 2.256-11.83 6.726 9.574-8.982zm0-2.83L5.633 1.603l11.83 6.726-2.256 2.256zm1.414 1.415l3.208 1.825c.78.444.78 1.168 0 1.612l-3.208 1.825-1.921-1.921 1.921-1.841z"/></svg>'

    Array.prototype.forEach.call(ctas, function (cta) {
      var frag = document.createDocumentFragment()
      if (cfg.appStoreUrl && /^https:\/\/apps\.apple\.com\//.test(cfg.appStoreUrl)) {
        var aIos = document.createElement('a')
        aIos.className = 'btn'
        aIos.href = cfg.appStoreUrl
        aIos.rel = 'noopener'
        aIos.target = '_blank'
        aIos.innerHTML = appleSvg + '<span>App Store에서 받기</span>'
        frag.appendChild(aIos)
      }
      if (cfg.playUrl && /^https:\/\/play\.google\.com\//.test(cfg.playUrl)) {
        var aAos = document.createElement('a')
        aAos.className = 'btn'
        aAos.href = cfg.playUrl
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
        aIos.href = cfg.appStoreUrl
        aIos.rel = 'noopener'
        aIos.target = '_blank'
        aIos.innerHTML = appleSvgSm + '<span>App Store</span>'
        frag.appendChild(aIos)
      }
      if (cfg.playUrl && /^https:\/\/play\.google\.com\//.test(cfg.playUrl)) {
        var aAos = document.createElement('a')
        aAos.className = 'btn-sticky aos'
        aAos.href = cfg.playUrl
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
    var el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)))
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
    'boomhill-android': 'boomhill', 'boomhill-launch': 'boomhill',
    'nvidia-inception': 'studio', 'reddit-gotd': 'studio', 'grok-builders': 'studio',
    'sail-startups': 'studio', 'cloud9-jetbrains': 'studio', 'verse8-tripothon': 'studio'
  }
  function noticeCat(n) { return NOTICE_CAT[n.id] || 'game' }
  function catLabel(cat) {
    if (cat === 'boomhill') return tr('nav.boomhill', '붐힐마을 인형뽑기')
    if (cat === 'studio') return 'NJ Studio'
    if (cat === 'all') return tr('nav.allNotices', '전체 공지')
    return tr('nav.game', '한 판 더! 인형뽑기')
  }
  // 앱 공지 파일(notice.json)의 낡은 영문 발췌 교정. 한국어 원문은 페이지 정적 목록이 우선한다.
  var NOTICE_FIX_EN = {
    'jan5-event': { title: 'Play by Jan 10 for limited items!', body: 'Play by January 10 to receive Christmas-season limited items. Check in every day so you do not miss them.' },
    'reddit-gotd': { body: 'We ported One More Grab to a Reddit Devvit version and entered it in the Game of the Day Hackathon. The results announcement has been moved to January 13, 2027 (Korea time).' },
    'verse8-tripothon': { title: 'Entered in Tripothon S1.5', body: 'We applied to the Tripothon S1.5 game jam. Submissions open on January 1.' },
    'boomhill-launch': { body: 'Boomhill Village claw game launched on iPhone on December 8. Play 10 Boomhill stages with 12 dolls including Dao and Bazzi in a real-physics claw machine. It is now on Android too.' }
  }
  var NOTICE_UI = {
    ko: { search: '공지 검색', ph: '제목·내용으로 검색', count: '{n}건', empty: '조건에 맞는 공지가 없어요. 검색어를 바꾸거나 전체 공지를 보세요.', clear: '검색 지우기', group: '공지 분류', unread: '안 읽은 공지', markAll: '모두 읽음', read: '읽음', allRead: '새 공지를 다 읽었어요.' },
    en: { search: 'Search notices', ph: 'Search by title or text', count: '{n} notices', empty: 'No notices match. Try another search, or view all notices.', clear: 'Clear search', group: 'Notice categories', unread: 'Unread', markAll: 'Mark all read', read: 'Read', allRead: 'You are all caught up.' },
    ja: { search: 'お知らせを検索', ph: 'タイトル・本文で検索', count: '{n}件', empty: '条件に合うお知らせがありません。検索語を変えるか、すべて表示してください。', clear: '検索をクリア', group: 'お知らせの分類', unread: '未読', markAll: 'すべて既読', read: '既読', allRead: '新しいお知らせはすべて読みました。' },
    'zh-Hant': { search: '搜尋公告', ph: '以標題或內容搜尋', count: '{n} 則', empty: '沒有符合條件的公告。請換個關鍵字，或查看全部公告。', clear: '清除搜尋', group: '公告分類', unread: '未讀', markAll: '全部標為已讀', read: '已讀', allRead: '新公告都看完了。' },
    es: { search: 'Buscar avisos', ph: 'Buscar por título o texto', count: '{n} avisos', empty: 'Ningún aviso coincide. Prueba otra búsqueda o mira todos los avisos.', clear: 'Borrar búsqueda', group: 'Categorías de avisos', unread: 'Sin leer', markAll: 'Marcar todo leído', read: 'Leído', allRead: 'Ya estás al día.' },
    pt: { search: 'Buscar avisos', ph: 'Buscar por título ou texto', count: '{n} avisos', empty: 'Nenhum aviso corresponde. Tente outra busca ou veja todos os avisos.', clear: 'Limpar busca', group: 'Categorias de avisos', unread: 'Não lidos', markAll: 'Marcar tudo como lido', read: 'Lido', allRead: 'Você está em dia.' },
    ar: { search: 'بحث في الإشعارات', ph: 'ابحث بالعنوان أو النص', count: '{n} إشعار', empty: 'لا توجد إشعارات مطابقة. جرّب بحثًا آخر أو اعرض كل الإشعارات.', clear: 'مسح البحث', group: 'فئات الإشعارات', unread: 'غير مقروء', markAll: 'تحديد الكل كمقروء', read: 'تمت قراءته', allRead: 'اطّلعت على كل الجديد.' }
  }
  NOTICE_UI['zh-TW'] = NOTICE_UI['zh-Hant']
  function noticeUi() { return NOTICE_UI[curLang()] || NOTICE_UI.en }

  // 33턴 읽음 상태: 최근 7일 공지 중 안 연 것만 새 공지(배지 모듈과 같은 규칙·키)
  var READ_KEY = 'omg-notice-read-v1'
  function readSet() {
    try { var a = JSON.parse(localStorage.getItem(READ_KEY) || '[]'), o = {}
      if (Array.isArray(a)) a.forEach(function (x) { if (typeof x === 'string') o[x] = 1 })
      return o } catch (e) { return {} }
  }
  function isUnreadNotice(n, set) {
    if (!n || !n.id || !n.from || (set || readSet())[n.id]) return false
    var t = Date.parse(n.from + 'T00:00:00+09:00'), now = Date.now()
    return isFinite(t) && now >= t && now - t < 7 * 86400000
  }
  function unreadCount() { var set = readSet(); return noticeItems.filter(function (n) { return isUnreadNotice(n, set) }).length }
  var filterUnread = false, justMarkedAll = false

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
      if (h) out.push({ id: li.id, from: t ? t.getAttribute('datetime') : '', title: { ko: h.textContent.trim() }, body: { ko: body } })
    })
    return out
  }
  function mergeNotices(fetched, statics) {
    var byId = {}, out = []
    fetched.forEach(function (n) { if (n.id) byId[n.id] = n; out.push(n) })
    statics.forEach(function (st) {
      var hit = byId[st.id]
      if (!hit) { out.push(st); return }
      // 정적 목록의 한국어 제목·발췌가 더 최신이므로 우선하고, 영문은 파일 것을 살린다.
      hit.title = Object.assign({}, hit.title, { ko: st.title.ko })
      if (st.body.ko) hit.body = Object.assign({}, hit.body, { ko: st.body.ko })
      if (!hit.from && st.from) hit.from = st.from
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

  // 분류·검색 도구 (공지 목록 페이지에만 있다)
  var tools = document.getElementById('notice-tools')
  var filterCat = 'all', filterQ = ''
  if (tools) {
    try {
      var qp = new URLSearchParams(location.search)
      if (['game', 'boomhill', 'studio'].indexOf(qp.get('cat')) >= 0) filterCat = qp.get('cat')
      filterQ = qp.get('q') || ''
      // 특정 공지로 바로 걸어 왔으면 그 공지가 가려지지 않게 필터를 푼다.
      var hashId = decodeURIComponent((location.hash || '').slice(1))
      if (hashId && allStatics.some(function (n) { return n.id === hashId })) { filterCat = 'all'; filterQ = '' }
    } catch (e) {}
  }
  function syncUrl() {
    if (!tools) return
    try {
      var u = new URL(location.href)
      if (filterCat === 'all') u.searchParams.delete('cat'); else u.searchParams.set('cat', filterCat)
      if (filterQ) u.searchParams.set('q', filterQ); else u.searchParams.delete('q')
      history.replaceState(null, '', u.pathname + (u.search || '') + u.hash)
    } catch (e) {}
  }
  function applyFilter(ul) {
    if (!tools || ul.id !== 'notice-list') return
    var q = filterQ.trim().toLowerCase(), shown = 0
    Array.prototype.forEach.call(ul.querySelectorAll('li[data-cat]'), function (li) {
      var ok = (filterCat === 'all' || li.getAttribute('data-cat') === filterCat) &&
        (!filterUnread || li.getAttribute('data-unread') === '1') &&
        (!q || (li.getAttribute('data-search') || '').indexOf(q) >= 0)
      li.hidden = !ok
      if (ok) shown++
    })
    var empty = ul.querySelector('li.notice-empty')
    if (empty) empty.hidden = shown > 0
    var clearBtn = document.getElementById('notice-clear')
    if (clearBtn) clearBtn.hidden = !filterQ
    var count = document.getElementById('notice-count')
    if (count) count.textContent = justMarkedAll ? noticeUi().allRead : noticeUi().count.replace('{n}', shown)
    Array.prototype.forEach.call(tools.querySelectorAll('[data-cat-btn]'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-cat-btn') === filterCat ? 'true' : 'false')
    })
    var ub = tools.querySelector('[data-unread-btn]')
    if (ub) ub.setAttribute('aria-pressed', filterUnread ? 'true' : 'false')
  }
  function buildTools() {
    if (!tools) return
    var ui = noticeUi()
    tools.hidden = false
    var group = tools.querySelector('[data-cat-group]')
    if (group) {
      group.setAttribute('aria-label', ui.group)
      group.textContent = ''
      ;['all', 'game', 'boomhill', 'studio'].forEach(function (cat) {
        var n = cat === 'all' ? noticeItems.length : noticeItems.filter(function (x) { return noticeCat(x) === cat }).length
        var b = document.createElement('button')
        b.type = 'button'; b.className = 'notice-chip'; b.setAttribute('data-cat-btn', cat)
        b.setAttribute('aria-pressed', cat === filterCat ? 'true' : 'false')
        b.textContent = catLabel(cat) + ' '
        var s = document.createElement('span'); s.className = 'notice-chip-n'; s.textContent = n; b.appendChild(s)
        b.addEventListener('click', function () { filterCat = cat; justMarkedAll = false; syncUrl(); lists.forEach(applyFilter) })
        group.appendChild(b)
      })
      var uc = unreadCount()
      var ub2 = document.createElement('button')
      ub2.type = 'button'; ub2.className = 'notice-chip'; ub2.setAttribute('data-unread-btn', '1')
      ub2.setAttribute('aria-pressed', filterUnread ? 'true' : 'false')
      ub2.textContent = ui.unread + ' '
      var us = document.createElement('span'); us.className = 'notice-chip-n'; us.textContent = uc; ub2.appendChild(us)
      ub2.addEventListener('click', function () { filterUnread = !filterUnread; justMarkedAll = false; lists.forEach(applyFilter) })
      group.appendChild(ub2)
      if (uc > 0) {
        var mb = document.createElement('button')
        mb.type = 'button'; mb.className = 'notice-chip'; mb.setAttribute('data-markall-btn', '1')
        mb.textContent = ui.markAll
        mb.addEventListener('click', function () {
          if (window.OMG_NOTICE_READ) window.OMG_NOTICE_READ.markAll()
          else { var set = readSet(); noticeItems.forEach(function (n) { if (n.id) set[n.id] = 1 })
            try { localStorage.setItem(READ_KEY, JSON.stringify(Object.keys(set))) } catch (e) {} }
          filterUnread = false; justMarkedAll = true
          buildTools(); lists.forEach(function (ul) { render(ul, noticeItems) })
        })
        group.appendChild(mb)
      }
      if (!group.dataset.bound) { group.dataset.bound = '1'
      group.addEventListener('keydown', function (e) {
        var btns = Array.prototype.slice.call(group.querySelectorAll('[data-cat-btn]'))
        var i = btns.indexOf(document.activeElement)
        if (i < 0) return
        var rtl = document.documentElement.dir === 'rtl', next = -1
        if (e.key === 'ArrowRight') next = i + (rtl ? -1 : 1)
        else if (e.key === 'ArrowLeft') next = i + (rtl ? 1 : -1)
        else if (e.key === 'Home') next = 0
        else if (e.key === 'End') next = btns.length - 1
        else return
        e.preventDefault()
        btns[(next + btns.length) % btns.length].focus()
      })
      }
    }
    var input = tools.querySelector('#notice-search')
    if (input) {
      input.setAttribute('aria-label', ui.search)
      input.setAttribute('placeholder', ui.ph)
      if (document.activeElement !== input) input.value = filterQ
      if (!input.dataset.bound) {
        input.dataset.bound = '1'
        var timer = null
        input.addEventListener('input', function () {
          clearTimeout(timer)
          timer = setTimeout(function () { filterQ = input.value; justMarkedAll = false; syncUrl(); lists.forEach(applyFilter) }, 160)
        })
        input.addEventListener('keydown', function (e) {
          if (e.key === 'Escape' && input.value) { input.value = ''; filterQ = ''; syncUrl(); lists.forEach(applyFilter) }
        })
      }
    }
    var clear = tools.querySelector('#notice-clear')
    if (clear) {
      clear.textContent = ui.clear
      clear.hidden = !filterQ
      if (!clear.dataset.bound) {
        clear.dataset.bound = '1'
        clear.addEventListener('click', function () {
          filterQ = ''
          var inp = tools.querySelector('#notice-search'); if (inp) { inp.value = ''; inp.focus() }
          syncUrl(); lists.forEach(applyFilter)
        })
      }
    }
  }

  if (lists.length) {
    var today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10)
    // 정적 목록만으로 먼저 그려 분류·검색이 바로 동작하게 하고, 파일이 오면 합쳐 다시 그린다.
    buildTools()
    lists.forEach(function (ul) { render(ul, noticeItems) })
    fetch('/omg-policy/notice.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json() })
      .then(function (data) {
        var fetched = (data && Array.isArray(data.notices) ? data.notices : []).filter(function (n) {
          return n && n.title && (n.title.ko || n.title.en) && (!n.from || n.from <= today) && (!n.until || n.until >= today)
        })
        noticeItems = mergeNotices(fetched, allStatics)
        buildTools()
        lists.forEach(function (ul) { render(ul, noticeItems) })
      })
      .catch(function () {
        // 파일을 못 읽어도 정적 목록으로 그린 공지는 그대로 둔다(빈 화면 방지)
      })
    // 언어를 바꾸면 불러온 공지를 그 언어로 다시 그린다
    window.addEventListener('hashchange', function () {
      var hid = ''
      try { hid = decodeURIComponent((location.hash || '').slice(1)) } catch (e) {}
      if (tools && hid && noticeItems.some(function (n) { return n.id === hid }) && (filterCat !== 'all' || filterQ)) {
        filterCat = 'all'; filterQ = ''
        var inp = tools.querySelector('#notice-search'); if (inp) inp.value = ''
        syncUrl(); lists.forEach(applyFilter)
      }
    })
    document.addEventListener('omg:langchange', function () {
      buildTools()
      lists.forEach(function (ul) { render(ul, noticeItems) })
    })
    lists.forEach(function (ul) {
      ul.addEventListener('click', function (e) {
        var a = e.target.closest ? e.target.closest('a[href^="/notice/"]') : null
        if (!a) return
        var mm = a.getAttribute('href').match(/^\/notice\/([a-z0-9-]+)\//)
        if (mm && window.OMG_NOTICE_READ) window.OMG_NOTICE_READ.mark(mm[1])
      })
    })
    document.addEventListener('omg:noticeread', function () {
      buildTools()
      lists.forEach(function (ul) { render(ul, noticeItems) })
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
    ul.textContent = ''
    shown.forEach(function (n) {
      var li = document.createElement('li')
      if (n.id) li.id = n.id
      li.setAttribute('data-cat', noticeCat(n))
      if (isUnreadNotice(n, rset)) li.setAttribute('data-unread', '1')
      var title = locNotice(n, 'title'), body = locNotice(n, 'body')
      li.setAttribute('data-search', (title + ' ' + body + ' ' + (n.from || '') + ' ' + (n.id || '')).toLowerCase())
      var meta = document.createElement('p'); meta.className = 'notice-meta'
      var badge = document.createElement('span'); badge.className = 'n-badge n-cat-' + noticeCat(n); badge.textContent = catLabel(noticeCat(n)); meta.appendChild(badge)
      if (isUnreadNotice(n, rset)) {
        var nb = document.createElement('span'); nb.className = 'n-badge n-new'; nb.textContent = 'NEW'; meta.appendChild(nb)
      } else if (n.id && rset[n.id] && n.from && Date.now() - Date.parse(n.from + 'T00:00:00+09:00') < 7 * 86400000 && Date.now() >= Date.parse(n.from + 'T00:00:00+09:00')) {
        var rb = document.createElement('span'); rb.className = 'n-badge n-read'; rb.textContent = noticeUi().read; meta.appendChild(rb)
      }
      if (n.from) { var t = document.createElement('time'); t.setAttribute('datetime', n.from); t.textContent = n.from; meta.appendChild(t) }
      li.appendChild(meta)
      var h = document.createElement('h3')
      if (n.id) { var ha = document.createElement('a'); ha.href = '/notice/' + n.id + '/'; ha.textContent = title; h.appendChild(ha) } else { h.textContent = title }
      li.appendChild(h)
      if (body) { var p = document.createElement('p'); p.textContent = body; li.appendChild(p) }
      if (n.id) { var mp = document.createElement('p'); mp.className = 'notice-more'; var ma = document.createElement('a'); ma.href = '/notice/' + n.id + '/'; ma.textContent = noticeMoreText(); mp.appendChild(ma); li.appendChild(mp) }
      ul.appendChild(li)
    })
    if (tools && ul.id === 'notice-list') {
      var empty = document.createElement('li')
      empty.className = 'muted notice-empty'; empty.hidden = true; empty.textContent = noticeUi().empty
      ul.appendChild(empty)
    }
    applyFilter(ul)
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
