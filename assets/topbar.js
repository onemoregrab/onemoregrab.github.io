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
    if (v.indexOf('zh') === 0) return 'zh-tw'
    v = v.split('-')[0]
    return LANGS.indexOf(v) >= 0 ? v : null
  }
  function curLang() {
    var pm = /^\/(en|ja|zh-tw|es|pt|ar)(?:\/|$)/i.exec(location.pathname)
    if (pm) return norm(pm[1])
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
    var langMenu = document.getElementById('langMenu')
    var curLink = langMenu && langMenu.querySelector('a[data-lang="' + lang + '"], a[data-lang="' + (lang === 'zh-tw' ? 'zh-TW' : lang) + '"]')
    if (langBtn && langMenu && curLink) {
      var base = langMenu.getAttribute('aria-label') || ''
      var nameEl = curLink.querySelector('span')
      var langName = nameEl ? nameEl.textContent.trim() : ''
      if (base && langName) langBtn.setAttribute('aria-label', base + ': ' + langName)
    }
    var logo = document.querySelector('.topbar > a')
    if (logo) logo.setAttribute('href', PATH[lang] || '/')
    var studio = document.querySelector('.panel-menu a[data-studio-link]')
    if (studio) studio.setAttribute('href', '/studio/?lang=' + (lang === 'zh-tw' ? 'zh-TW' : lang))
  }
  syncLang()
  // portal.js가 살아 있으면 그쪽 관찰이 먼저 동작하도록 로드 뒤에 늦게 건다
  // (기존 리빌 타이밍·스태거를 바꾸지 않기 위함). 실패했을 때만 실질 동작.
  var armRevealWatchdog = function () {
    try {
      var reveals = document.querySelectorAll('.reveal:not(.is-visible)')
      if (!reveals.length) return
      if ('IntersectionObserver' in window) {
        var rio = new IntersectionObserver(function (es) {
          es.forEach(function (en) {
            if (en.isIntersecting) { en.target.classList.add('is-visible'); rio.unobserve(en.target) }
          })
        }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' })
        reveals.forEach(function (el) { rio.observe(el) })
      } else {
        reveals.forEach(function (el) { el.classList.add('is-visible') })
      }
    } catch (e) {}
  }
  if (document.readyState === 'complete') setTimeout(armRevealWatchdog, 1000)
  else window.addEventListener('load', function () { setTimeout(armRevealWatchdog, 1000) })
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
    var setOpen = function (open, focus, rescue) {
      wrap.classList.toggle('is-open', open)
      langBtn.setAttribute('aria-expanded', String(open))
      if (!open && rescue && wrap.contains(document.activeElement) && document.activeElement !== langBtn) {
        langBtn.focus({ preventScroll: true })
      }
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
      if (!wrap.contains(e.target)) setOpen(false, false, true)
    })
    wrap.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !wrap.contains(e.relatedTarget)) setOpen(false)
    })
    wrap.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.lang-menu a')) setOpen(false, false, true)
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
      else if (e.key === 'Escape' && wrap.classList.contains('is-open')) { e.stopPropagation(); setOpen(false); langBtn.focus() }
    })
    if (menuBtn) menuBtn.addEventListener('click', function () { setOpen(false, false, true) })
  }

  // 패널 메뉴: 모달 다이얼로그(배경 inert, 포커스 트랩, Esc, 스크롤 잠금).
  // 닫힘도 홈과 같은 공간 이동: 즉시 숨기지 않고 버튼 쪽으로 접히며(.26s) 뒤 페이지가
  // 돌아온다. 포커스·inert·스크롤 잠금은 즉시 풀고, hidden은 페이드 뒤에 건다.
  if (menuBtn && panel) {
    var prevOverflow = ''
    var menuGen = 0
    var menuTimer = null
    var reduced = function () {
      return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches
    }
    var setMenu = function (open) {
      var gen = ++menuGen
      clearTimeout(menuTimer)
      Array.prototype.forEach.call(document.body.children, function (el) {
        if (el !== panel && el.tagName !== 'SCRIPT' && 'inert' in el) el.inert = open
      })
      if (open) {
        prevOverflow = document.documentElement.style.overflow
        document.documentElement.style.overflow = 'hidden'
        panel.hidden = false
        panel.classList.remove('closing')
        panel.scrollTop = 0
        void panel.offsetWidth // 닫힘 도중 재열기에도 진입 전이 재시작
        panel.classList.add('open')
        // 클릭한 메뉴 버튼이 inert가 되며 브라우저가 포커스를 body로 되돌리므로,
        // 그 정리가 끝난 뒤에 닫기 버튼으로 포커스를 옮긴다(즉시/rAF면 떨어짐 실측)
        if (closeBtn) setTimeout(function () {
          if (gen === menuGen && panel.classList.contains('open')) closeBtn.focus()
        }, 60)
      } else {
        document.documentElement.style.overflow = prevOverflow
        panel.classList.remove('open')
        panel.classList.add('closing')
        menuTimer = setTimeout(function () {
          if (gen === menuGen) { panel.hidden = true; panel.classList.remove('closing') }
        }, reduced() ? 0 : 300)
        menuBtn.focus()
      }
      menuBtn.setAttribute('aria-expanded', String(open))
    }
    // 토글 기준은 hidden이 아니라 open 클래스(닫힘 페이드 중 눌러도 다시 열린다)
    menuBtn.addEventListener('click', function () { setMenu(!panel.classList.contains('open')) })
    if (closeBtn) closeBtn.addEventListener('click', function () { setMenu(false) })
    // bfcache 복귀: 닫힘 페이드 중 떠났으면 반투명 패널이 남지 않게 즉시 정리
    window.addEventListener('pageshow', function (e) {
      if (!e.persisted) return
      if (panel.classList.contains('closing')) {
        menuGen++
        clearTimeout(menuTimer)
        panel.hidden = true
        panel.classList.remove('closing')
        document.documentElement.style.overflow = prevOverflow
      }
      menuBtn.setAttribute('aria-expanded', String(panel.classList.contains('open')))
    })
    document.addEventListener('keydown', function (e) {
      if (!panel.classList.contains('open')) return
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

  // 스티키 다운로드 바: 긴 상세 페이지(게임·붐힐)에서 히어로 배지가 사라지면
  // 화면 아래에 작은 배지 바가 따라오고, 하단 다운로드 섹션·푸터가 보이면 물러난다.
  // 배지는 히어로 배지를 복제하므로 언어별 배지 교체(페이지 인라인 스크립트)와 alt 번역이 그대로 적용된다.
  try {
    var badgeGroups = document.querySelectorAll('.game-badges')
    if (badgeGroups.length && 'IntersectionObserver' in window) {
      var bar = document.createElement('div')
      bar.className = 'sticky-dl'
      Array.prototype.forEach.call(badgeGroups[0].querySelectorAll('a'), function (a) {
        var c = a.cloneNode(true)
        // 유입 구분: 스티키 바에서 눌린 클릭을 따로 셀 수 있게 표시만 바꾼다
        c.href = c.href.replace(/utm_content%3D(hero|game|download)/, 'utm_content%3Dsticky')
                       .replace(/(ct=omgweb_[a-z]+)_(ko|en|ja|zh-tw|es|pt|ar)/, '$1_sticky_$2')
        c.tabIndex = -1
        var img = c.querySelector('img')
        if (img) img.removeAttribute('loading')
        bar.appendChild(c)
      })
      document.body.appendChild(bar)
      // 최상단 중복 방지: 히어로 배지가 화면 안에 있거나 아직 지나치지 않았으면
      // 하단 바를 절대 띄우지 않는다. IO 콜백만 믿으면 Safari 툴바·복원 스크롤에서
      // 히어로 배지와 하단 바가 같이 보이는 경우가 있어, 실제 위치(rect)로 판정한다.
      var syncBar = function () {
        var vh = window.innerHeight || document.documentElement.clientHeight || 0
        var heroRect = badgeGroups[0].getBoundingClientRect()
        var heroPassed = heroRect.bottom <= 80
        var anyBadgeVisible = Array.prototype.some.call(badgeGroups, function (g) {
          var r = g.getBoundingClientRect()
          return r.bottom > 0 && r.top < vh
        })
        var foot = document.querySelector('footer.foot')
        var footRect = foot ? foot.getBoundingClientRect() : null
        var endVisible = !!(footRect && footRect.top < vh && footRect.bottom > 0)
        var show = heroPassed && !anyBadgeVisible && !endVisible &&
          !(panel && panel.classList.contains('open'))
        if (!show && bar.contains(document.activeElement)) {
          // 숨는 스티키 배지에 초점이 있으면 보이는 같은 배지, 없으면 메뉴 버튼으로 옮긴다
          var idx = Array.prototype.indexOf.call(bar.querySelectorAll('a'), document.activeElement)
          var target = null
          Array.prototype.forEach.call(badgeGroups, function (g) {
            if (target) return
            var r = g.getBoundingClientRect()
            if (r.bottom > 0 && r.top < vh) target = g.querySelectorAll('a')[idx] || g.querySelector('a')
          })
          target = target || menuBtn
          if (target) target.focus({ preventScroll: true })
        }
        bar.classList.toggle('is-on', show)
        Array.prototype.forEach.call(bar.querySelectorAll('a'), function (a) {
          a.tabIndex = show ? 0 : -1
        })
        window.__stickyDl = show
      }
      var ticking = false
      var requestSync = function () {
        if (ticking) return
        ticking = true
        requestAnimationFrame(function () { ticking = false; syncBar() })
      }
      window.addEventListener('scroll', requestSync, { passive: true })
      window.addEventListener('resize', requestSync)
      window.addEventListener('orientationchange', requestSync)
      window.addEventListener('pageshow', requestSync)
      window.addEventListener('load', requestSync)
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(requestSync)
        Array.prototype.forEach.call(badgeGroups, function (g) { io.observe(g) })
        var footEl = document.querySelector('footer.foot')
        if (footEl) io.observe(footEl)
      }
      setTimeout(requestSync, 120)
      setTimeout(requestSync, 600)
      if (panel && 'MutationObserver' in window) {
        new MutationObserver(syncBar).observe(panel, { attributes: true, attributeFilter: ['class'] })
      }
      syncBar()
    }
  } catch (e) {
    if (window.console && window.console.warn) window.console.warn('[sticky-dl]', e)
  }
})()

/* ===== 7시간 개선 12턴: 다음 페이지 프리렌더/프리페치 (home.js와 동일 규칙) =====
   호버/터치다운 신호(moderate)가 있을 때만 다음 페이지를 미리 렌더해 클릭 즉시
   전환+뷰 트랜지션이 이어지게 한다. 홈은 WebGL·인트로 때문에 프리페치만,
   /install/(스토어 리다이렉트)·/pv-site/·/agent/ 제외, /legal/은 프리페치만,
   외부·mailto·해시·download·새 탭 제외. Save-Data/2G·프리렌더 중 문서에서는
   주입하지 않는다. GA4 gtag는 프리렌더 중 page_view를 자체 지연한다. */
;(function () {
  'use strict'
  try {
    if (document.prerendering) return
    if (!(window.HTMLScriptElement && HTMLScriptElement.supports &&
      HTMLScriptElement.supports('speculationrules'))) return
    var c = navigator.connection
    if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return
    var sel = 'a[href^="/"]:not([download]):not([target="_blank"]),' +
      'a[href^="?"]:not([target="_blank"]),' +
      'a[href^="https://onemoregrab.com/"]:not([target="_blank"])'
    var home = ['/', '/en/', '/ja/', '/zh-tw/', '/es/', '/pt/', '/ar/']
    var rules = {
      prerender: [{ where: { and: [{ href_matches: '/*' },
        { not: { href_matches: ['/install/*', '/pv-site/*', '/agent/*', '/legal/*', '/pv-main-ui/*', '/omg-policy/*'].concat(home) } },
        { selector_matches: sel }] }, eagerness: 'moderate' }],
      prefetch: [{ where: { and: [{ href_matches: home.concat(['/legal/*']) },
        { selector_matches: sel }] }, eagerness: 'moderate' }]
    }
    var s = document.createElement('script')
    s.type = 'speculationrules'
    s.textContent = JSON.stringify(rules)
    document.head.appendChild(s)
  } catch (e) {}
})()

/* 전역 퀵 서치 지연 로드: 초기 로딩과 경합하지 않게 유휴 시점에 불러오고,
   그 전에 Ctrl/Cmd+K가 오면 즉시 불러와 연다. 버튼은 search.js가 만들므로
   유휴 로드 뒤에 나타난다(최대 약 2.5초). */
;(function(){var tried=false,loading=false;
function load(openAfter){if(window.__njSearch){if(openAfter&&window.__njSearchOpenFn)window.__njSearchOpenFn();return;}
 if(loading)return;loading=true;
 var s=document.createElement('script');s.src='/assets/search.js?v=9c953d87'+(tried?'&r=1':'');s.defer=true;
 s.onload=function(){loading=false;if(openAfter&&window.__njSearchOpenFn)window.__njSearchOpenFn();};
 s.onerror=function(){loading=false;if(!tried){tried=true;load(openAfter);}};
 document.head.appendChild(s);}
document.addEventListener('keydown',function(e){
 if(window.__njSearch)return;
 var t=e.target;
 if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName||'')))return;
 if((e.ctrlKey||e.metaKey)&&!e.altKey&&(e.key==='k'||e.key==='K')){e.preventDefault();load(true);}
},true);
function idle(){if('requestIdleCallback' in window)requestIdleCallback(function(){load(false)},{timeout:2500});else setTimeout(function(){load(false)},1200);}
if(document.readyState==='complete')idle();else window.addEventListener('load',idle);
})()


/* 34턴: 오프라인/PWA 서비스 워커 등록(로드 후 유휴 시점, 프리렌더 문서 제외) */
;(function(){try{if(!('serviceWorker' in navigator)||document.prerendering)return;var go=function(){navigator.serviceWorker.register('/sw.js').then(function(r){if(r&&r.update)r.update();}).catch(function(){})};if(document.readyState==='complete')setTimeout(go,1200);else window.addEventListener('load',function(){setTimeout(go,1200)})}catch(e){}})()

/* 맨 위로 버튼(2026-12-22): 아래로 스크롤하는 전 페이지 공통.
   홈 런웨이(페이징)·리다이렉트 페이지는 topbar.js를 안 써서 자연히 제외된다. */
;(function () {
  'use strict'
  var LABEL = {
    ko: '맨 위로 이동', en: 'Back to top', ja: 'トップへ戻る',
    'zh-tw': '回到頂部', es: 'Volver arriba', pt: 'Voltar ao topo', ar: 'العودة إلى الأعلى'
  }
  function lang() {
    var v = null
    try { v = new URLSearchParams(location.search).get('lang') } catch (e) {}
    if (!v) { try { v = localStorage.getItem('omg-lang') } catch (e) {} }
    if (!v) v = document.documentElement.getAttribute('lang') || 'ko'
    v = String(v).toLowerCase()
    if (v.indexOf('zh') === 0) v = 'zh-tw'
    else v = v.split('-')[0]
    return LABEL[v] ? v : 'ko'
  }
  var btn = document.createElement('button')
  btn.type = 'button'
  btn.className = 'to-top'
  btn.setAttribute('aria-label', LABEL[lang()])
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>'
  document.body.appendChild(btn)
  document.addEventListener('omg:langchange', function (e) {
    var v = e.detail && String(e.detail.lang).toLowerCase()
    if (LABEL[v]) btn.setAttribute('aria-label', LABEL[v])
  })
  var ticking = false
  function update() {
    ticking = false
    var y = window.scrollY || document.documentElement.scrollTop || 0
    if (y <= 600 && document.activeElement === btn) {
      var logo = document.querySelector('.topbar > a')
      if (logo) logo.focus({ preventScroll: true })
    }
    btn.classList.toggle('is-show', y > 600)
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(update) }
  }, { passive: true })
  update()
  btn.addEventListener('click', function () {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  })
})()
