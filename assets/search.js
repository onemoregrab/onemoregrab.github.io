/* 전역 퀵 서치 (7시간 개선 20턴) — 상단바 버튼 + Ctrl/Cmd+K.
   페이지·공지·도감 나라·도움말을 한 번에 찾는다. topbar.js/home.js가 지연 로드한다.
   접근성: 네이티브 <dialog>(포커스 트랩·Esc·복귀) + combobox/listbox 패턴
   (포커스는 입력에 고정, aria-activedescendant로 활성 항목 안내, 결과 수 라이브 영역). */
;(function () {
  'use strict'
  if (window.__njSearch) return
  window.__njSearch = true
  var LANGS = ['ko', 'en', 'ja', 'zh-tw', 'es', 'pt', 'ar']
  var HOME = { ko: '/', en: '/en/', ja: '/ja/', 'zh-tw': '/zh-tw/', es: '/es/', pt: '/pt/', ar: '/ar/' }
  function norm(v) { v = String(v || '').toLowerCase().replace('zh-hant', 'zh-tw'); return LANGS.indexOf(v) >= 0 ? v : null }
  function curLang() {
    var q = null
    try { q = norm(new URLSearchParams(location.search).get('lang')) } catch (e) {}
    if (q) return q
    var p = location.pathname.split('/')[1]
    if (norm(p) && p !== 'ko') return norm(p)
    var s = null
    try { s = norm(localStorage.getItem('omg-lang')) } catch (e) {}
    return s || norm(document.documentElement.getAttribute('lang')) || 'ko'
  }
  var lang = curLang()

  var UI = {
    ko: { btn: '검색', ph: '게임, 공지, 인형 나라, 도움말 검색…', empty: '검색 결과가 없어요. 다른 단어로 찾아보세요.', recent: '최근 방문', hint: '↑↓ 이동 · Enter 열기 · Esc 닫기', count: function (n) { return '결과 ' + n + '개' }, cat: { page: '페이지', notice: '공지', dex: '인형 도감', help: '도움말', legal: '약관·정책' } },
    en: { btn: 'Search', ph: 'Search games, notices, doll countries, help…', empty: 'No results. Try another word.', recent: 'Recent', hint: '↑↓ move · Enter open · Esc close', count: function (n) { return n + (n === 1 ? ' result' : ' results') }, cat: { page: 'Pages', notice: 'Notices', dex: 'Doll dex', help: 'Help', legal: 'Terms & policies' } },
    ja: { btn: '検索', ph: 'ゲーム、お知らせ、人形の国、ヘルプを検索…', empty: '結果がありません。別の言葉でお試しください。', recent: '最近の訪問', hint: '↑↓ 移動 · Enter 開く · Esc 閉じる', count: function (n) { return '結果 ' + n + '件' }, cat: { page: 'ページ', notice: 'お知らせ', dex: '人形図鑑', help: 'ヘルプ', legal: '規約・ポリシー' } },
    'zh-tw': { btn: '搜尋', ph: '搜尋遊戲、公告、娃娃國家、說明…', empty: '沒有結果，請換個關鍵字。', recent: '最近造訪', hint: '↑↓ 移動 · Enter 開啟 · Esc 關閉', count: function (n) { return '共 ' + n + ' 個結果' }, cat: { page: '頁面', notice: '公告', dex: '娃娃圖鑑', help: '說明', legal: '條款與政策' } },
    es: { btn: 'Buscar', ph: 'Busca juegos, avisos, países, ayuda…', empty: 'Sin resultados. Prueba otra palabra.', recent: 'Recientes', hint: '↑↓ mover · Enter abrir · Esc cerrar', count: function (n) { return n + (n === 1 ? ' resultado' : ' resultados') }, cat: { page: 'Páginas', notice: 'Avisos', dex: 'Colección', help: 'Ayuda', legal: 'Términos y políticas' } },
    pt: { btn: 'Buscar', ph: 'Busque jogos, avisos, países, ajuda…', empty: 'Sem resultados. Tente outra palavra.', recent: 'Recentes', hint: '↑↓ mover · Enter abrir · Esc fechar', count: function (n) { return n + (n === 1 ? ' resultado' : ' resultados') }, cat: { page: 'Páginas', notice: 'Avisos', dex: 'Coleção', help: 'Ajuda', legal: 'Termos e políticas' } },
    ar: { btn: 'بحث', ph: 'ابحث عن الألعاب والإعلانات والدول والمساعدة…', empty: 'لا توجد نتائج. جرّب كلمة أخرى.', recent: 'الأخيرة', hint: '↑↓ تنقّل · Enter فتح · Esc إغلاق', count: function (n) { return n + ' نتيجة' }, cat: { page: 'الصفحات', notice: 'الإعلانات', dex: 'مجموعة الدمى', help: 'المساعدة', legal: 'الشروط والسياسات' } }
  }
  /* 제목 배열 순서: ko, en, ja, zh-tw, es, pt, ar (공지·나라는 ko/en만, 나머지는 en 폴백) */
  var E = [
    ['home', 'page', '@home', ['NJ Studio 홈', 'NJ Studio home', 'NJ Studio ホーム', 'NJ Studio 首頁', 'Inicio NJ Studio', 'Início NJ Studio', 'NJ Studio الرئيسية'], 'home main 메인 홈'],
    ['studio', 'page', '/studio/', ['NJ Studio 회사 소개', 'About NJ Studio', 'NJ Studio 会社紹介', 'NJ Studio 公司介紹', 'Sobre NJ Studio', 'Sobre a NJ Studio', 'حول NJ Studio'], 'studio company press 프레스 회사 소개'],
    ['game', 'page', '/game/', ['한 판 더! 인형뽑기', 'One More Grab', 'もう一回！クレーンゲーム', '再來一次！夾娃娃機', '¡Una más! Garra', 'Mais uma! Garra', 'مرة أخرى! لعبة المخلب'], 'claw game 인형뽑기 크레인'],
    ['download', 'page', '/game/#download', ['한 판 더! 다운로드', 'Download One More Grab', 'もう一回！ダウンロード', '再來一次！下載', 'Descargar ¡Una más!', 'Baixar Mais uma!', 'تنزيل مرة أخرى!'], 'download install app store google play 다운로드 설치 받기'],
    ['trailer', 'page', '/game/#trailer', ['트레일러 영상', 'Trailer video', 'トレーラー映像', '預告影片', 'Vídeo tráiler', 'Vídeo trailer', 'فيديو الإعلان'], 'trailer video youtube 영상 유튜브'],
    ['try', 'page', '/game/#try', ['웹에서 한 번 뽑아보기', 'Try one grab on the web', 'ウェブで一回つかんでみる', '在網頁上先抓一次', 'Prueba una garra en la web', 'Teste uma garra na web', 'جرّب قبضة واحدة على الويب'], 'claw try mini game 체험 뽑기 집게 claw machine'],
    ['dex', 'dex', '/game/#collection', ['인형 도감 66종', 'Doll dex — all 66', '人形図鑑 全66種', '娃娃圖鑑 全部66種', 'Colección — 66 muñecos', 'Coleção — 66 bonecos', 'مجموعة الدمى — 66'], 'doll collection dex 도감 인형 보스 boss'],
    ['record', 'page', '/studio/#record', ['내 NJ Studio 기록 · 트로피', 'My NJ Studio record — trophies', '私のNJ Studio記録', '我的 NJ Studio 紀錄', 'Mi registro de NJ Studio', 'Meu registro NJ Studio', 'سجلّي في NJ Studio'], 'record trophy achievement badge level 내 기록 트로피 업적 배지 레벨'],
    ['backup', 'page', '/studio/#record-backup', ['기록 백업 · 기기 옮기기', 'Back up & move your record', '記録のバックアップ・端末の引っ越し', '備份紀錄 · 換裝置', 'Copia y traslado de tu registro', 'Backup e mudança de aparelho', 'نسخ السجلّ ونقله'], 'backup export import transfer move device code 백업 가져오기 내보내기 기기 옮기기 코드'],
    ['find', 'page', '/studio/#find', ['내 게임 찾기 · 3문항 추천', 'Find your game — 3-question quiz', '自分に合うゲーム探し', '找到適合你的遊戲', 'Encuentra tu juego', 'Encontre seu jogo', 'اعثر على لعبتك'], 'quiz recommend find game 추천 퀴즈 어떤 게임'],
    ['daily', 'dex', '/game/#daily', ['오늘의 인형 · 매일 도장', "Today's doll — daily stamp", '今日の人形 · 毎日スタンプ', '今日娃娃 · 每日蓋章', 'Muñeco de hoy · sello diario', 'Boneco de hoje · carimbo diário', 'دمية اليوم · ختم يومي'], 'daily doll today streak stamp 오늘의 인형 매일 도장 연속'],
    ['worldcup', 'dex', '/game/#worldcup', ['인형 월드컵 · 우승 고르기', 'Doll World Cup — pick a champion', '人形ワールドカップ', '娃娃世界盃', 'Copa Mundial de Muñecos', 'Copa do Mundo de Bonecos', 'كأس العالم للدمى'], 'world cup tournament champion bracket versus pick favorite 월드컵 토너먼트 우승 이상형 대진'],
    ['passport', 'dex', '/game/#collection', ['월드투어 여권 · 나라별 도장', 'World tour passport — country stamps', 'ワールドツアー パスポート', '世界巡迴護照', 'Pasaporte de la gira mundial', 'Passaporte da turnê mundial', 'جواز الجولة العالمية'], 'passport stamp country collection 여권 도장 나라별 다음 목표'],
    ['boomhill', 'page', '/boomhill/', ['붐힐마을 인형뽑기', 'Boomhill Village', 'Boomhill Village', 'Boomhill Village', 'Boomhill Village', 'Boomhill Village', 'Boomhill Village'], 'boomhill nexon 붐힐 넥슨'],
    ['areas', 'page', '/boomhill/#areas', ['붐힐마을 여정 지도', 'Boomhill journey map', 'Boomhill 旅マップ', 'Boomhill 旅程地圖', 'Mapa de viaje de Boomhill', 'Mapa da jornada de Boomhill', 'خريطة رحلة Boomhill'], 'boomhill areas journey map stamp boss lodumani 지역 여정 지도 도장 보스 로두마니'],
    ['shots', 'page', '/boomhill/#shots', ['붐힐마을 게임 화면', 'Boomhill screenshots', 'Boomhill ゲーム画面', 'Boomhill 遊戲畫面', 'Capturas de Boomhill', 'Capturas de Boomhill', 'لقطات Boomhill'], 'screenshot 스크린샷 화면'],
    ['notice', 'notice', '/notice/', ['공지 전체', 'All notices', 'お知らせ一覧', '全部公告', 'Todos los avisos', 'Todos os avisos', 'كل الإعلانات'], 'notice news 공지 소식'],
    ['support', 'help', '/support/', ['고객센터 · 자주 묻는 질문', 'Support · FAQ', 'サポート · よくある質問', '客服 · 常見問題', 'Soporte · Preguntas frecuentes', 'Suporte · Perguntas frequentes', 'الدعم · الأسئلة الشائعة'], 'support faq help 고객센터 문의 도움말'],
    ['contact', 'help', '/support/#contact', ['문의 메일 보내기', 'Contact by email', 'メールで問い合わせ', '以電子郵件聯絡', 'Contacto por correo', 'Contato por e-mail', 'التواصل بالبريد'], 'contact email 문의 메일 연락'],
    ['refund', 'help', '/support/#refund', ['환불 안내', 'Refund guide', '返金案内', '退款說明', 'Guía de reembolso', 'Guia de reembolso', 'دليل الاسترداد'], 'refund 환불 결제 구매 복원'],
    ['install', 'page', '/install/', ['앱 설치 링크 · QR', 'Install link · QR', 'アプリインストール · QR', 'App 安裝連結 · QR', 'Enlace de instalación · QR', 'Link de instalação · QR', 'رابط التثبيت · QR'], 'install qr 설치 큐알'],
    ['privacy', 'legal', '/legal/privacy/', ['개인정보처리방침', 'Privacy policy', 'プライバシーポリシー', '隱私權政策', 'Política de privacidad', 'Política de privacidade', 'سياسة الخصوصية'], 'privacy 개인정보 방침'],
    ['terms', 'legal', '/legal/terms/', ['이용약관', 'Terms of service', '利用規約', '使用條款', 'Términos de servicio', 'Termos de serviço', 'شروط الخدمة'], 'terms 약관'],
    ['refund-policy', 'legal', '/legal/refund/', ['환불정책', 'Refund policy', '返金ポリシー', '退款政策', 'Política de reembolso', 'Política de reembolso', 'سياسة الاسترداد'], 'refund policy 환불정책'],
    ['delete', 'legal', '/legal/delete-request/', ['데이터 삭제 요청', 'Data deletion request', 'データ削除リクエスト', '資料刪除申請', 'Solicitud de eliminación de datos', 'Solicitação de exclusão de dados', 'طلب حذف البيانات'], 'delete data 삭제 데이터 계정']
  ]
  var NOTICES = [
    ['boomhill-android', '붐힐마을 인형뽑기, Google Play 출시', 'Boomhill Village now on Google Play'],
    ['nvidia-inception', 'NVIDIA Inception 승인', 'Approved for NVIDIA Inception'],
    ['v1011', '본편 v1.0.11 업데이트', 'One More Grab v1.0.11 update'],
    ['jan5-event', '1월 10일까지 접속하면 한정 아이템 증정!', 'Play by Jan 10 for a limited item'],
    ['reddit-gotd', 'Reddit Game of the Day 해커톤 출품', 'Reddit Game of the Day entry'],
    ['grok-builders', 'Grok for Builders 신청', 'Grok for Builders application'],
    ['sail-startups', 'Sail for Startups 신청', 'Sail for Startups application'],
    ['cloud9-jetbrains', 'Cloud9 x JetBrains 해커톤 참가', 'Cloud9 x JetBrains hackathon'],
    ['verse8-tripothon', 'Tripothon S1.5 참가 신청', 'Tripothon S1.5 application'],
    ['boomhill-launch', '붐힐마을 인형뽑기 iPhone 출시', 'Boomhill Village on iPhone'],
    ['v1010', '본편 v1.0.10 업데이트 — 멕시코·인도네시아·필리핀 추가', 'v1.0.10 — Mexico, Indonesia, Philippines added'],
    ['v109-christmas', '본편 v1.0.9 크리스마스 시즌 업데이트', 'v1.0.9 Christmas update'],
    ['v105', 'v1.0.5 업데이트 배포 완료', 'v1.0.5 update released'],
    ['terms-notice', '이용약관·환불정책·개인정보처리방침 개정 안내', 'Terms, refund and privacy policy revision'],
    ['worldtour', 'v1.0.1 업데이트와 글로벌 월드투어 안내', 'v1.0.1 update and world tour'],
    ['trophy', '트로피 진열장과 트로피 모으기 안내', 'Trophy shelf guide'],
    ['launch', '양대 마켓 146개국 정식 출시', 'Launched in 146 countries']
  ]
  NOTICES.forEach(function (n) {
    E.push(['notice-' + n[0], 'notice', '/notice/' + (n[0] === 'terms-notice' ? 'terms' : n[0]) + '/', [n[1], n[2]], 'notice 공지 ' + n[0]])
  })
  var COUNTRIES = [
    ['korea', '한국', 'Korea'], ['japan', '일본', 'Japan'], ['france', '프랑스', 'France'],
    ['usa', '미국', 'USA'], ['brazil', '브라질', 'Brazil'], ['australia', '호주', 'Australia'],
    ['newzealand', '뉴질랜드', 'New Zealand'], ['canada', '캐나다', 'Canada'],
    ['mexico', '멕시코', 'Mexico'], ['indonesia', '인도네시아', 'Indonesia'], ['philippines', '필리핀', 'Philippines']
  ]
  COUNTRIES.forEach(function (c) {
    E.push(['dex-' + c[0], 'dex', '/game/#dex-' + c[0], [c[1] + ' 인형 6종', c[2] + ' — 6 dolls'], 'doll dex country 도감 나라 ' + c[0] + ' ' + c[1] + ' ' + c[2]])
  })

  function titleOf(e) {
    var i = LANGS.indexOf(lang)
    return e[3][i] || e[3][1] || e[3][0]
  }
  function urlOf(e) {
    if (e[2] === '@home') return HOME[lang]
    var parts = e[2].split('#')
    return parts[0] + '?lang=' + lang + (parts[1] ? '#' + parts[1] : '')
  }
  function hay(e) {
    return (e[3].join(' ') + ' ' + e[4] + ' ' + UI[lang].cat[e[1]]).toLowerCase()
  }
  function squash(s) { return s.toLowerCase().replace(/[\s\-_·!！¡.,/()]/g, '') }
  function score(e, q) {
    if (!q) return 1
    var t = squash(titleOf(e)), h = squash(hay(e)), s = squash(q)
    if (t.indexOf(s) === 0) return 100
    if (t.indexOf(s) >= 0) return 80
    if (h.indexOf(s) >= 0) return 60
    var toks = q.toLowerCase().split(/\s+/).filter(Boolean)
    if (toks.length > 1 && toks.every(function (tk) { return h.indexOf(tk) >= 0 })) return 50
    /* 부분 수열(오타·띄어쓰기 없는 입력 허용) */
    var i = 0
    for (var j = 0; j < h.length && i < s.length; j++) if (h[j] === s[i]) i++
    return i === s.length && s.length >= 2 ? 30 : 0
  }

  var css = '' +
    '.nj-search-btn{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;border-radius:999px;background:rgba(0,0,10,.35);border:1px solid rgba(255,255,255,.24);color:#fff;cursor:pointer;font:inherit}' +
    '.nj-search-btn:hover{border-color:#3B82F6;background:rgba(0,0,10,.55)}' +
    '.nj-search-btn svg{width:17px;height:17px}' +
    '.nj-search-btn kbd{display:none;font:700 10px/1 inherit;letter-spacing:.06em;opacity:.65;margin-inline-start:7px;border:1px solid rgba(255,255,255,.3);border-radius:5px;padding:3px 5px}' +
    '@media(min-width:900px){.nj-search-btn kbd{display:inline-block}}' +
    '.nj-search{border:0;padding:0;background:transparent;width:min(620px,calc(100vw - 28px));margin:9dvh auto auto;max-height:82dvh;overflow:visible;color:#f4f6ff;font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}' +
    '.nj-search::backdrop{background:rgba(2,3,10,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}' +
    '.nj-search-box{background:rgba(12,15,26,.98);border:1px solid rgba(255,255,255,.16);border-radius:18px;box-shadow:0 32px 80px rgba(0,0,20,.7);overflow:hidden;animation:njSearchIn .18s ease-out}' +
    '@keyframes njSearchIn{from{opacity:0;transform:translateY(-8px) scale(.99)}to{opacity:1;transform:none}}' +
    '.nj-search-head{display:flex;align-items:center;gap:10px;padding:8px 8px 8px 18px;border-bottom:1px solid rgba(255,255,255,.12)}' +
    '[dir="rtl"] .nj-search-head{padding:8px 18px 8px 8px}' +
    '.nj-search-head svg{width:20px;height:20px;flex:none;color:#7db1ff}' +
    '.nj-search-input{flex:1;min-width:0;min-height:48px;background:transparent;border:0;outline:0;color:#fff;font:inherit;font-size:17px;font-weight:600}' +
    '.nj-search-input::placeholder{color:rgba(216,220,232,.5)}' +
    '.nj-search-close{min-width:44px;min-height:44px;border:0;border-radius:10px;background:rgba(255,255,255,.07);color:#d8dce8;font-size:17px;cursor:pointer;font-family:inherit}' +
    '.nj-search-list{max-height:min(56dvh,480px);overflow-y:auto;overscroll-behavior:contain;padding:8px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.28) transparent}'+
    '.nj-search-list::-webkit-scrollbar{width:8px}.nj-search-list::-webkit-scrollbar-thumb{background:rgba(255,255,255,.24);border-radius:99px}.nj-search-list::-webkit-scrollbar-track{background:transparent}' +
    '.nj-search-cat{font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:rgba(216,220,232,.55);padding:12px 12px 5px}' +
    '.nj-search-item{display:flex;align-items:center;gap:12px;min-height:48px;padding:8px 12px;border-radius:11px;cursor:pointer;color:#e8ecf6}' +
    '.nj-search-item .t{flex:1;min-width:0;font-size:15.5px;font-weight:650;line-height:1.35;overflow-wrap:anywhere}' +
    '.nj-search-item .c{flex:none;font-size:11px;font-weight:800;letter-spacing:.08em;color:#7db1ff;border:1px solid rgba(59,130,246,.5);border-radius:999px;padding:3px 8px}' +
    '.nj-search-item[aria-selected="true"]{background:#2563EB;color:#fff}' +
    '.nj-search-item[aria-selected="true"] .c{color:#fff;border-color:rgba(255,255,255,.55)}' +
    '.nj-search-empty{padding:34px 20px;text-align:center;color:rgba(216,220,232,.75);font-size:15px;line-height:1.6}' +
    '.nj-search-foot{display:flex;justify-content:space-between;gap:12px;padding:10px 18px;border-top:1px solid rgba(255,255,255,.1);font-size:12px;color:rgba(216,220,232,.6)}' +
    '.nj-search-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
    '@media(max-width:560px){.nj-search{margin-top:4dvh}.nj-search-foot .h{display:none}}' +
    '@media(prefers-reduced-motion:reduce){.nj-search-box{animation:none}}' +
    '@media(forced-colors:active){.nj-search-box,.nj-search-btn,.nj-search-close{border:1px solid ButtonText}.nj-search-item[aria-selected="true"]{background:Highlight;color:HighlightText}.nj-search-item[aria-selected="true"] .c{color:HighlightText;border-color:HighlightText}}' +
    '@media print{.nj-search-btn,.nj-search{display:none!important}}'
  var style = document.createElement('style')
  style.textContent = css
  document.head.appendChild(style)

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.8-3.8"></path></svg>'
  var btn = null
  var nav = document.querySelector('.topbar nav')
  if (nav) {
    btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'nj-search-btn'
    btn.setAttribute('aria-haspopup', 'dialog')
    btn.setAttribute('aria-keyshortcuts', 'Control+K Meta+K')
    btn.innerHTML = ICON + '<kbd>Ctrl K</kbd>'
    nav.insertBefore(btn, nav.firstChild)
  }

  var dlg = document.createElement('dialog')
  dlg.className = 'nj-search'
  dlg.innerHTML =
    '<div class="nj-search-box">' +
    '<div class="nj-search-head">' + ICON +
    '<input class="nj-search-input" type="text" role="combobox" aria-expanded="true" aria-controls="nj-search-list" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go">' +
    '<button type="button" class="nj-search-close" aria-label="✕">✕</button></div>' +
    '<div class="nj-search-list" id="nj-search-list" role="listbox"></div>' +
    '<div class="nj-search-foot"><span class="h"></span><span class="n"></span></div>' +
    '<span class="nj-search-sr" role="status" aria-live="polite"></span>' +
    '</div>'
  document.body.appendChild(dlg)
  var input = dlg.querySelector('.nj-search-input')
  var list = dlg.querySelector('.nj-search-list')
  var footHint = dlg.querySelector('.nj-search-foot .h')
  var footCount = dlg.querySelector('.nj-search-foot .n')
  var sr = dlg.querySelector('.nj-search-sr')
  var results = []
  var active = 0
  var lastFocus = null

  function recentIds() {
    try { return JSON.parse(localStorage.getItem('nj-search-recent') || '[]') } catch (e) { return [] }
  }
  function remember(id) {
    try {
      var r = recentIds().filter(function (x) { return x !== id })
      r.unshift(id)
      localStorage.setItem('nj-search-recent', JSON.stringify(r.slice(0, 5)))
    } catch (e) {}
  }
  function syncLang() {
    var ui = UI[lang]
    if (btn) btn.setAttribute('aria-label', ui.btn + ' (Ctrl+K)')
    input.placeholder = ui.ph
    input.setAttribute('aria-label', ui.btn)
    dlg.setAttribute('aria-label', ui.btn)
    footHint.textContent = ui.hint
    if (lang === 'ar') dlg.setAttribute('dir', 'rtl'); else dlg.removeAttribute('dir')
  }
  function render() {
    var q = input.value.trim()
    var ui = UI[lang]
    var items
    if (!q) {
      var rec = recentIds().map(function (id) { return E.filter(function (e) { return e[0] === id })[0] }).filter(Boolean)
      var base = E.slice(0, 17)
      items = rec.concat(base.filter(function (e) { return rec.indexOf(e) < 0 }))
      results = items
    } else {
      results = E.map(function (e) { return { e: e, s: score(e, q) } })
        .filter(function (x) { return x.s > 0 })
        .sort(function (a, b) { return b.s - a.s })
        .slice(0, 30)
        .map(function (x) { return x.e })
    }
    if (active >= results.length) active = Math.max(0, results.length - 1)
    list.innerHTML = ''
    if (!results.length) {
      var d = document.createElement('div')
      d.className = 'nj-search-empty'
      d.textContent = ui.empty
      list.appendChild(d)
      input.removeAttribute('aria-activedescendant')
    } else {
      var lastCat = null
      var recCount = q ? 0 : recentIds().length
      results.forEach(function (e, i) {
        var cat = (!q && i < recCount) ? ui.recent : (q ? null : ui.cat[e[1]])
        if (cat !== lastCat) {
          lastCat = cat
          var h = document.createElement('div')
          h.className = 'nj-search-cat'
          h.setAttribute('aria-hidden', 'true')
          h.textContent = cat
          list.appendChild(h)
        }
        var o = document.createElement('div')
        o.className = 'nj-search-item'
        o.id = 'nj-search-opt-' + i
        o.setAttribute('role', 'option')
        o.setAttribute('aria-selected', String(i === active))
        o.innerHTML = '<span class="t"></span><span class="c"></span>'
        o.querySelector('.t').textContent = titleOf(e)
        o.querySelector('.c').textContent = ui.cat[e[1]]
        o.addEventListener('mousemove', function () { if (active !== i) { active = i; paint() } })
        o.addEventListener('click', function () { go(e) })
        list.appendChild(o)
      })
      input.setAttribute('aria-activedescendant', 'nj-search-opt-' + active)
    }
    footCount.textContent = ui.count(results.length)
    sr.textContent = ui.count(results.length)
  }
  function paint() {
    var opts = list.querySelectorAll('.nj-search-item')
    opts.forEach(function (o, i) { o.setAttribute('aria-selected', String(i === active)) })
    if (opts[active]) {
      input.setAttribute('aria-activedescendant', opts[active].id)
      opts[active].scrollIntoView({ block: 'nearest' })
    }
  }
  function go(e) {
    remember(e[0])
    dlg.close()
    location.href = urlOf(e)
  }
  function open() {
    if (dlg.open) return
    lastFocus = document.activeElement
    lang = curLang()
    syncLang()
    input.value = ''
    active = 0
    render()
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '')
    input.focus()
  }
  if (btn) btn.addEventListener('click', open)
  dlg.querySelector('.nj-search-close').addEventListener('click', function () { dlg.close() })
  dlg.addEventListener('click', function (ev) { if (ev.target === dlg) dlg.close() })
  dlg.addEventListener('close', function () {
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus()
  })
  input.addEventListener('input', function () { active = 0; render() })
  input.addEventListener('keydown', function (ev) {
    if (ev.key === 'ArrowDown') { ev.preventDefault(); if (results.length) { active = (active + 1) % results.length; paint() } }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); if (results.length) { active = (active - 1 + results.length) % results.length; paint() } }
    else if (ev.key === 'PageDown') { ev.preventDefault(); active = Math.min(results.length - 1, active + 8); paint() }
    else if (ev.key === 'PageUp') { ev.preventDefault(); active = Math.max(0, active - 8); paint() }
    else if (ev.key === 'Enter') { ev.preventDefault(); if (results[active]) go(results[active]) }
  })
  document.addEventListener('keydown', function (ev) {
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && (ev.key === 'k' || ev.key === 'K')) {
      ev.preventDefault()
      if (dlg.open) dlg.close(); else open()
    }
  })
  document.addEventListener('omg:langchange', function (ev) {
    lang = norm(ev.detail && ev.detail.lang) || curLang()
    syncLang()
    if (dlg.open) render()
  })
  syncLang()
})()
