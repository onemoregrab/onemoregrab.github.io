// 전 페이지 공용 상단바 동작 — 홈과 같은 모양(로고 · 언어 드롭다운 · 메뉴 버튼).
// 언어 전환 자체는 하위 페이지 i18n.js(choose) / 스튜디오 자체 사전(?lang= 이동)이 맡고,
// 여기서는 드롭다운·패널 메뉴 열고 닫기와 현재 언어 표시 동기화만 한다.
;(function () {
  'use strict'
  var LANGS = ['ko', 'en', 'ja', 'zh-tw', 'es', 'pt', 'ar']
  var CODES = { ko: 'KO', en: 'EN', ja: 'JA', 'zh-tw': '繁', es: 'ES', pt: 'PT', ar: 'AR' }
  var PATH = { ko: '/', en: '/en/', ja: '/ja/', 'zh-tw': '/zh-tw/', es: '/es/', pt: '/pt/', ar: '/ar/' }

  function norm(v) {
    v = String(v || '').toLowerCase()
    return LANGS.indexOf(v) >= 0 ? v : null
  }
  function curLang() {
    var q = null
    try { q = norm(new URLSearchParams(location.search).get('lang')) } catch (e) {}
    if (q) return q
    var h = norm((document.documentElement.getAttribute('lang') || '').replace('zh-Hant', 'zh-tw'))
    // 하위 페이지는 초기 lang=ko 라서 저장된 선택이 우선한다(i18n.js와 같은 순서)
    var s = null
    try { s = norm(localStorage.getItem('omg-lang')) } catch (e) {}
    return s || h || 'ko'
  }

  var wrap = document.getElementById('langSwitch')
  var langBtn = document.getElementById('langBtn')
  var menuBtn = document.getElementById('menuBtn')
  var panel = document.getElementById('panelMenu')
  var closeBtn = document.getElementById('menuClose')

  function syncLang(lang) {
    lang = norm(lang) || curLang()
    var code = document.getElementById('lang-code')
    if (code) code.textContent = CODES[lang] || 'KO'
    document.querySelectorAll('.lang-menu a[data-lang], .panel-menu .row a[data-lang]').forEach(function (a) {
      if (norm(a.getAttribute('data-lang')) === lang) a.setAttribute('aria-current', 'page')
      else a.removeAttribute('aria-current')
    })
    var logo = document.querySelector('.topbar > a')
    if (logo) logo.setAttribute('href', PATH[lang] || '/')
    var studio = document.querySelector('.panel-menu a[data-studio-link]')
    if (studio) studio.setAttribute('href', '/studio/?lang=' + lang)
  }
  syncLang()
  document.addEventListener('omg:langchange', function (e) {
    syncLang(e.detail && String(e.detail.lang).toLowerCase())
  })

  // 언어 선택 저장(메뉴 안 링크 포함). i18n.js가 있는 페이지는 그쪽 choose()도 저장한다.
  document.addEventListener('click', function (a) {
    var el = a.target && a.target.closest ? a.target.closest('a[data-lang]') : null
    if (!el) return
    try { localStorage.setItem('omg-lang', norm(el.getAttribute('data-lang')) || 'ko') } catch (e) {}
  })

  // 언어 드롭다운: 열기/닫기, 바깥 클릭·Esc·방향키 (홈 home.js와 동일)
  if (wrap && langBtn) {
    var items = [].slice.call(wrap.querySelectorAll('.lang-menu a'))
    var setOpen = function (open, focus) {
      wrap.classList.toggle('is-open', open)
      langBtn.setAttribute('aria-expanded', String(open))
      if (open && focus) {
        var cur = wrap.querySelector('[aria-current="page"]') || items[0]
        if (cur) cur.focus()
      }
    }
    langBtn.addEventListener('click', function (e) {
      e.stopPropagation()
      setOpen(!wrap.classList.contains('is-open'), false)
    })
    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) setOpen(false)
    })
    wrap.addEventListener('focusout', function (e) {
      if (!wrap.contains(e.relatedTarget)) setOpen(false)
    })
    wrap.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.lang-menu a')) setOpen(false)
    })
    wrap.addEventListener('keydown', function (e) {
      var i = items.indexOf(document.activeElement)
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        if (!wrap.classList.contains('is-open')) setOpen(true, true)
        else if (items[i + 1]) items[i + 1].focus()
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        if (i > 0) items[i - 1].focus()
        else langBtn.focus()
      } else if (e.key === 'Home' && i >= 0) { e.preventDefault(); items[0].focus() }
      else if (e.key === 'End' && i >= 0) { e.preventDefault(); items[items.length - 1].focus() }
      else if (e.key === 'Escape' && wrap.classList.contains('is-open')) { setOpen(false); langBtn.focus() }
    })
    if (menuBtn) menuBtn.addEventListener('click', function () { setOpen(false) })
  }

  // 패널 메뉴: 모달 다이얼로그(배경 inert, 포커스 트랩, Esc, 스크롤 잠금)
  if (menuBtn && panel) {
    var prevOverflow = ''
    var setMenu = function (open) {
      Array.prototype.forEach.call(document.body.children, function (el) {
        if (el !== panel && el.tagName !== 'SCRIPT' && 'inert' in el) el.inert = open
      })
      panel.hidden = !open
      if (open) {
        prevOverflow = document.documentElement.style.overflow
        document.documentElement.style.overflow = 'hidden'
        panel.scrollTop = 0
      } else {
        document.documentElement.style.overflow = prevOverflow
      }
      requestAnimationFrame(function () {
        panel.classList.toggle('open', open)
        if (open && closeBtn) closeBtn.focus()
      })
      menuBtn.setAttribute('aria-expanded', String(open))
      if (!open) menuBtn.focus()
    }
    menuBtn.addEventListener('click', function () { setMenu(panel.hidden) })
    if (closeBtn) closeBtn.addEventListener('click', function () { setMenu(false) })
    document.addEventListener('keydown', function (e) {
      if (panel.hidden) return
      if (e.key === 'Escape') { setMenu(false); return }
      if (e.key !== 'Tab') return
      var els = panel.querySelectorAll("a[href],button:not([disabled]),summary,[tabindex]:not([tabindex='-1'])")
      var vis = [].filter.call(els, function (el) { return el.getClientRects().length > 0 })
      if (!vis.length) return
      var first = vis[0], last = vis[vis.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    })
    // 메뉴 안 언어 링크를 고르면 메뉴를 닫는다(같은 페이지에서 언어만 바뀌는 하위 페이지)
    panel.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[data-lang]') : null
      if (a && window.OMG_I18N) setMenu(false)
    })
  }
})()
