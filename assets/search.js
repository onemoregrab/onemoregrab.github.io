/* 전역 퀵 서치 (7시간 개선 20턴) — 상단바 버튼 + Ctrl/Cmd+K.
   페이지·공지·도움말을 한 번에 찾는다. topbar.js/home.js가 지연 로드한다.
   열었을 때는 검색창만 보이고, 글자를 입력해야 아래에 결과가 나온다.
   접근성: 네이티브 <dialog>(포커스 트랩·Esc·복귀) + combobox/listbox 패턴
   (포커스는 입력에 고정, aria-activedescendant로 활성 항목 안내, 결과 수 라이브 영역). */
;(function () {
  'use strict'
  if (window.__njSearch) return
  window.__njSearch = true
  var LANGS = ['ko', 'en', 'ja', 'zh-tw', 'es', 'pt', 'ar']
  var HOME = { ko: '/', en: '/en/', ja: '/ja/', 'zh-tw': '/zh-tw/', es: '/es/', pt: '/pt/', ar: '/ar/' }
  function norm(v) { v = String(v || '').toLowerCase(); if (v.indexOf('zh') === 0) return 'zh-tw'; v = v.split('-')[0]; return LANGS.indexOf(v) >= 0 ? v : null }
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
    ko: { close: '닫기', btn: '검색', ph: '게임, 공지, 도움말 검색…', empty: '검색 결과가 없어요. 다른 단어로 찾아보세요.', hint: '↑↓ 이동 · Enter 열기 · Esc 닫기', count: function (n) { return '결과 ' + n + '개' }, cat: { page: '페이지', notice: '공지', help: '도움말', legal: '약관·정책' } },
    en: { close: 'Close', btn: 'Search', ph: 'Search games, notices, help…', empty: 'No results. Try another word.', hint: '↑↓ move · Enter open · Esc close', count: function (n) { return n + (n === 1 ? ' result' : ' results') }, cat: { page: 'Pages', notice: 'Notices', help: 'Help', legal: 'Terms & policies' } },
    ja: { close: '閉じる', btn: '検索', ph: 'ゲーム、お知らせ、ヘルプを検索…', empty: '結果がありません。別の言葉でお試しください。', hint: '↑↓ 移動 · Enter 開く · Esc 閉じる', count: function (n) { return '結果 ' + n + '件' }, cat: { page: 'ページ', notice: 'お知らせ', help: 'ヘルプ', legal: '規約・ポリシー' } },
    'zh-tw': { close: '關閉', btn: '搜尋', ph: '搜尋遊戲、公告、說明…', empty: '沒有結果，請換個關鍵字。', hint: '↑↓ 移動 · Enter 開啟 · Esc 關閉', count: function (n) { return '共 ' + n + ' 個結果' }, cat: { page: '頁面', notice: '公告', help: '說明', legal: '條款與政策' } },
    es: { close: 'Cerrar', btn: 'Buscar', ph: 'Busca juegos, avisos, ayuda…', empty: 'Sin resultados. Prueba otra palabra.', hint: '↑↓ mover · Enter abrir · Esc cerrar', count: function (n) { return n + (n === 1 ? ' resultado' : ' resultados') }, cat: { page: 'Páginas', notice: 'Avisos', help: 'Ayuda', legal: 'Términos y políticas' } },
    pt: { close: 'Fechar', btn: 'Buscar', ph: 'Busque jogos, avisos, ajuda…', empty: 'Sem resultados. Tente outra palavra.', hint: '↑↓ mover · Enter abrir · Esc fechar', count: function (n) { return n + (n === 1 ? ' resultado' : ' resultados') }, cat: { page: 'Páginas', notice: 'Avisos', help: 'Ajuda', legal: 'Termos e políticas' } },
    ar: { close: 'إغلاق', btn: 'بحث', ph: 'ابحث عن الألعاب والإعلانات والمساعدة…', empty: 'لا توجد نتائج. جرّب كلمة أخرى.', hint: '↑↓ تنقّل · Enter فتح · Esc إغلاق', count: function (n) { return n + ' نتيجة' }, cat: { page: 'الصفحات', notice: 'الإعلانات', help: 'المساعدة', legal: 'الشروط والسياسات' } }
  }
  /* 제목 배열 순서: ko, en, ja, zh-tw, es, pt, ar (공지·나라는 ko/en만, 나머지는 en 폴백) */
  var E = [
    ['home', 'page', '@home', ['NJ Studio 홈', 'NJ Studio home', 'NJ Studio ホーム', 'NJ Studio 首頁', 'Inicio NJ Studio', 'Início NJ Studio', 'NJ Studio الرئيسية'], 'home main 메인 홈'],
    ['studio', 'page', '/studio/', ['NJ Studio 회사 소개', 'About NJ Studio', 'NJ Studio 会社紹介', 'NJ Studio 公司介紹', 'Sobre NJ Studio', 'Sobre a NJ Studio', 'حول NJ Studio'], 'studio company developer sns instagram youtube tiktok blog 회사 소개 개발자 인스타그램 유튜브 틱톡 블로그 開発者 開發者 desarrollador desenvolvedor مطور'],
    ['game', 'page', '/game/', ['한 판 더! 인형뽑기', 'One More Grab', 'もう一回！クレーンゲーム', '再來一次！夾娃娃機', '¡Una más! Garra', 'Mais uma! Garra', 'مرة أخرى! لعبة المخلب'], 'claw game crane coin doll price free ads stage boss country collection onestore 원스토어 인형뽑기 크레인 코인 가격 무료 광고 스테이지 보스 국가 도감 クレーン コイン 無料 広告 ステージ ボス 人形 夾娃娃 金幣 免費 廣告 關卡 玩偶 garra monedas gratis anuncios niveles muñecos moedas grátis anúncios fases pelúcia مخلب عملات مجانا إعلانات مراحل دمى'],
    ['download', 'page', '/game/#download', ['한 판 더! 다운로드', 'Download One More Grab', 'もう一回！ダウンロード', '再來一次！下載', 'Descargar ¡Una más!', 'Baixar Mais uma!', 'تنزيل مرة أخرى!'], 'download install app store google play ios iphone android 다운로드 설치 받기 아이폰 안드로이드 アプリ 商店 蘋果 安卓 tienda loja متجر'],
    ['trailer', 'page', '/game/#trailer', ['트레일러 영상', 'Trailer video', 'トレーラー映像', '預告影片', 'Vídeo tráiler', 'Vídeo trailer', 'فيديو الإعلان'], 'trailer video youtube gameplay 영상 유튜브 동영상 プレイ動画 遊戲影片'],
    ['minigames', 'page', '/minigames/', ['한 판 더! 미니게임', 'One More Mini Game', 'ミニゲーム', '小遊戲', 'Minijuegos', 'Minijogos', 'ألعاب مصغرة'], 'minigame minigames mini game coming soon 미니게임 출시준비중 ミニゲーム 小遊戲 minijuegos minijogos ألعاب مصغرة'],
    ['bananarun', 'page', '/bananarun/', ['한 판 더! 바나나런', 'One More! Banana Run'], 'banana run bananarun runner christmas verse8 web browser 바나나런 바나나 러너 웹게임 브라우저 크리스마스 バナナ 香蕉 plátano banana الموز'],
    ['boomhill', 'page', '/boomhill/', ['붐힐마을 인형뽑기', 'Boomhill Village', 'Boomhill Village', 'Boomhill Village', 'Boomhill Village', 'Boomhill Village', 'Boomhill Village'], 'boomhill nexon dao bazzi download install google play app store android iphone 붐힐 넥슨 다오 배찌 다운로드 설치 안드로이드 아이폰'],
    ['shots', 'page', '/boomhill/#shots', ['붐힐마을 게임 화면', 'Boomhill screenshots', 'Boomhill ゲーム画面', 'Boomhill 遊戲畫面', 'Capturas de Boomhill', 'Capturas de Boomhill', 'لقطات Boomhill'], 'screenshot photo 스크린샷 화면 사진'],
    ['notice', 'notice', '/notice/', ['공지 전체', 'All notices', 'お知らせ一覧', '全部公告', 'Todos los avisos', 'Todos os avisos', 'كل الإعلانات'], 'notice news update patch notes event 공지 공지사항 소식 업데이트 패치노트 이벤트 お知らせ 公告 novedades novidades أخبار'],
    ['support', 'help', '/support/', ['고객센터 · 자주 묻는 질문', 'Support · FAQ', 'サポート · よくある質問', '客服 · 常見問題', 'Soporte · Preguntas frecuentes', 'Suporte · Perguntas frequentes', 'الدعم · الأسئلة الشائعة'], 'support faq help bug problem error login password sound music vibration settings 고객센터 문의 도움말 버그 오류 로그인 비밀번호 소리 음악 진동 설정 不具合 バグ 問題回報 problema erro مشكلة خطأ'],
    ['contact', 'help', '/support/#contact', ['문의 메일 보내기', 'Contact by email', 'メールで問い合わせ', '以電子郵件聯絡', 'Contacto por correo', 'Contato por e-mail', 'التواصل بالبريد'], 'contact email 문의 메일 연락 連絡先 聯絡方式 correo electrónico البريد الإلكتروني'],
    ['refund', 'help', '/support/#refund', ['환불 안내', 'Refund guide', '返金案内', '退款說明', 'Guía de reembolso', 'Guia de reembolso', 'دليل الاسترداد'], 'refund restore purchase billing coin order number 환불 결제 구매 복원 코인 주문번호 復元 課金 注文番号 還原購買 付費 訂單編號 restaurar compra pago monedas pedido pagamento moedas استعادة الشراء الدفع عملات رقم الطلب'],
    ['install', 'page', '/install/', ['앱 설치 링크 · QR', 'Install link · QR', 'アプリインストール · QR', 'App 安裝連結 · QR', 'Enlace de instalación · QR', 'Link de instalação · QR', 'رابط التثبيت · QR'], 'install qr code qr코드 설치 큐알 코드'],
    ['privacy', 'legal', '/legal/privacy/', ['개인정보처리방침', 'Privacy policy', 'プライバシーポリシー', '隱私權政策', 'Política de privacidad', 'Política de privacidade', 'سياسة الخصوصية'], 'privacy 개인정보 방침 個人情報 個人資料 datos personales dados pessoais البيانات الشخصية'],
    ['terms', 'legal', '/legal/terms/', ['이용약관', 'Terms of service', '利用規約', '使用條款', 'Términos de servicio', 'Termos de serviço', 'شروط الخدمة'], 'terms 약관'],
    ['refund-policy', 'legal', '/legal/refund/', ['환불정책', 'Refund policy', '返金ポリシー', '退款政策', 'Política de reembolso', 'Política de reembolso', 'سياسة الاسترداد'], 'refund policy 환불정책'],
    ['delete', 'legal', '/legal/delete-request/', ['데이터 삭제 요청', 'Data deletion request', 'データ削除リクエスト', '資料刪除申請', 'Solicitud de eliminación de datos', 'Solicitação de exclusão de dados', 'طلب حذف البيانات'], 'delete data account 삭제 데이터 계정탈퇴 회원탈퇴 退会 刪除帳號 eliminar cuenta excluir conta حذف الحساب'],
    ['delete-boomhill', 'legal', '/legal/delete-request-boomhill/', ['붐힐마을 데이터 삭제 요청', 'Boomhill Village data deletion request', 'Boomhill データ削除リクエスト', 'Boomhill 資料刪除申請', 'Solicitud de eliminación de datos de Boomhill', 'Solicitação de exclusão de dados do Boomhill', 'طلب حذف بيانات Boomhill'], 'delete boomhill data 삭제 붐힐 데이터 계정']
  ]
  var NOTICES = [
    ['bananarun', '한 판 더! 바나나런 공개 — 웹에서 바로 플레이', 'One More! Banana Run is live — play in your browser'],
    ['privacy-ranking', '약관·개인정보처리방침 개정 안내 (시행일 2027년 1월 3일)', 'Terms and Privacy Policy revision (effective January 3, 2027)'],
    ['onestore-launch', '한 판 더! 인형뽑기, 원스토어 출시', 'One More Grab now on ONE store'],
    ['privacy-ga4', '개인정보처리방침 개정 안내 (시행일 2027년 1월 21일)', 'Privacy Policy revision (effective January 21, 2027)'],
    ['boomhill-android', '붐힐마을 인형뽑기, Google Play 출시', 'Boomhill Village now on Google Play'],
    ['nvidia-inception', 'NVIDIA Inception 승인', 'Approved for NVIDIA Inception'],
    ['v1011', '본편 v1.0.11 업데이트', 'One More Grab v1.0.11 update'],
    ['jan5-event', '1월 10일까지 접속하면 한정 아이템 증정!', 'Play by Jan 10 for a limited item'],
    ['reddit-gotd', 'Reddit Game of the Day 해커톤 출품', 'Reddit Game of the Day entry'],
    ['grok-builders', 'Grok for Builders 신청', 'Grok for Builders application'],
    ['sail-startups', 'Sail for Startups 신청', 'Sail for Startups application'],
    ['cloud9-jetbrains', 'Cloud9 x JetBrains 해커톤 참가', 'Cloud9 x JetBrains hackathon'],
    ['verse8-tripothon', 'Tripothon S1.5 출품', 'Tripothon S1.5 application'],
    ['boomhill-launch', '붐힐마을 인형뽑기 iPhone 출시', 'Boomhill Village on iPhone'],
    ['v1010', '본편 v1.0.10 업데이트 — 멕시코·인도네시아·필리핀 추가', 'v1.0.10 — Mexico, Indonesia, Philippines added'],
    ['v109-christmas', '본편 v1.0.9 크리스마스 시즌 업데이트', 'v1.0.9 Christmas update'],
    ['v105', 'v1.0.5 업데이트 배포 완료', 'v1.0.5 update released'],
    ['terms-notice', '이용약관·환불정책·개인정보처리방침 개정 안내', 'Terms, refund and privacy policy revision'],
    ['worldtour', 'v1.0.1 업데이트 배포 완료와 글로벌 월드투어 안내', 'v1.0.1 update and world tour'],
    ['trophy', '트로피 진열장과 트로피 모으기 안내', 'Trophy shelf guide'],
    ['launch', '양대 마켓 146개국 정식 출시', 'Launched in 146 countries']
  ]
  NOTICES.forEach(function (n) {
    E.push(['notice-' + n[0], 'notice', '/notice/' + (n[0] === 'terms-notice' ? 'terms' : n[0]) + '/', [n[1], n[2]], 'notice 공지 ' + n[0]])
  })
  function titleOf(e) {
    var i = LANGS.indexOf(lang)
    return e[3][i] || e[3][1] || e[3][0]
  }
  function urlOf(e) {
    if (e[2] === '@home') return HOME[lang]
    var parts = e[2].split('#')
    return parts[0] + '?lang=' + (lang === 'zh-tw' ? 'zh-TW' : lang) + (parts[1] ? '#' + parts[1] : '')
  }
  function hay(e) {
    return (e[3].join(' ') + ' ' + e[4] + ' ' + UI[lang].cat[e[1]]).toLowerCase()
  }
  /* 악센트 폴딩: NFD 분해 후 결합문자(U+0300~U+036F) 제거 — instalacion으로 instalación 검색 가능 */
  function squash(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s\-_·!！¡.,/()]/g, '') }
  function score(e, q) {
    if (!q) return 1
    var t = squash(titleOf(e)), h = squash(hay(e)), s = squash(q)
    if (!s) return 0
    if (t.indexOf(s) === 0) return 100
    if (t.indexOf(s) >= 0) return 80
    if (h.indexOf(s) >= 0) return 60
    var toks = q.split(/\s+/).map(squash).filter(Boolean)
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
    '.nj-search-box.is-idle .nj-search-head{border-bottom:0}' +
    '.nj-search-list[hidden],.nj-search-foot[hidden]{display:none}' +
    '.nj-search-head{display:flex;align-items:center;gap:10px;padding:8px 8px 8px 18px;border-bottom:1px solid rgba(255,255,255,.12)}' +
    '[dir="rtl"] .nj-search-head{padding:8px 18px 8px 8px}' +
    '.nj-search-head svg{width:20px;height:20px;flex:none;color:#7db1ff}' +
    '.nj-search-input{flex:1;min-width:0;min-height:48px;background:transparent;border:0;outline:0;color:#fff;font:inherit;font-size:17px;font-weight:600}' +
    '.nj-search-input::placeholder{color:rgba(216,220,232,.5)}' +
    '.nj-search-close{min-width:44px;min-height:44px;border:0;border-radius:10px;background:rgba(255,255,255,.07);color:#d8dce8;font-size:17px;cursor:pointer;font-family:inherit}' +
    '.nj-search-list{max-height:min(56dvh,480px);overflow-y:auto;overscroll-behavior:contain;padding:8px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.28) transparent}'+
    '.nj-search-list::-webkit-scrollbar{width:8px}.nj-search-list::-webkit-scrollbar-thumb{background:rgba(255,255,255,.24);border-radius:99px}.nj-search-list::-webkit-scrollbar-track{background:transparent}' +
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
    nav.classList.add('has-search')
    nav.insertBefore(btn, nav.firstChild)
  }

  var dlg = document.createElement('dialog')
  dlg.className = 'nj-search'
  dlg.innerHTML =
    '<div class="nj-search-box is-idle">' +
    '<div class="nj-search-head">' + ICON +
    '<input class="nj-search-input" type="text" inputmode="search" autocorrect="off" role="combobox" aria-expanded="false" aria-controls="nj-search-list" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go">' +
    '<button type="button" class="nj-search-close" aria-label="✕">✕</button></div>' +
    '<div class="nj-search-list" id="nj-search-list" role="listbox" hidden></div>' +
    '<div class="nj-search-foot" hidden><span class="h"></span><span class="n"></span></div>' +
    '<span class="nj-search-sr" role="status" aria-live="polite"></span>' +
    '</div>'
  document.body.appendChild(dlg)
  var box = dlg.querySelector('.nj-search-box')
  var input = dlg.querySelector('.nj-search-input')
  var list = dlg.querySelector('.nj-search-list')
  var foot = dlg.querySelector('.nj-search-foot')
  var footHint = dlg.querySelector('.nj-search-foot .h')
  var footCount = dlg.querySelector('.nj-search-foot .n')
  var sr = dlg.querySelector('.nj-search-sr')
  var results = []
  var active = 0
  var lastFocus = null
  var srTimer = null
  /* 결과 수 낭독은 입력이 멎은 뒤 한 번만 — 키 입력마다 polite 낭독이 쌓이지 않게 */
  function announceCount(n) {
    clearTimeout(srTimer)
    srTimer = setTimeout(function () { sr.textContent = UI[lang].count(n) }, 600)
  }

  function syncLang() {
    var ui = UI[lang]
    if (btn) btn.setAttribute('aria-label', ui.btn + ' (Ctrl+K)')
    input.placeholder = ui.ph
    input.setAttribute('aria-label', ui.btn)
    dlg.setAttribute('aria-label', ui.btn)
    dlg.querySelector('.nj-search-close').setAttribute('aria-label', ui.close)
    list.setAttribute('aria-label', ui.btn)
    footHint.textContent = ui.hint
    if (lang === 'ar') dlg.setAttribute('dir', 'rtl'); else dlg.removeAttribute('dir')
  }
  function render() {
    var q = input.value.trim()
    var ui = UI[lang]
    if (!q) {
      /* 입력 전에는 아래 메뉴 없이 검색창만 */
      results = []
      active = 0
      list.innerHTML = ''
      list.removeAttribute('role')
      list.hidden = true
      foot.hidden = true
      box.classList.add('is-idle')
      input.setAttribute('aria-expanded', 'false')
      input.removeAttribute('aria-activedescendant')
      footCount.textContent = ''
      clearTimeout(srTimer)
      sr.textContent = ''
      return
    }
    list.hidden = false
    foot.hidden = false
    box.classList.remove('is-idle')
    results = E.map(function (e) { return { e: e, s: score(e, q) } })
      .filter(function (x) { return x.s > 0 })
      .sort(function (a, b) { return b.s - a.s })
      .slice(0, 30)
      .map(function (x) { return x.e })
    if (active >= results.length) active = Math.max(0, results.length - 1)
    list.innerHTML = ''
    input.setAttribute('aria-expanded', String(results.length > 0))
    if (!results.length) {
      list.removeAttribute('role')
      var d = document.createElement('div')
      d.className = 'nj-search-empty'
      d.textContent = ui.empty
      list.appendChild(d)
      input.removeAttribute('aria-activedescendant')
    } else {
      list.setAttribute('role', 'listbox')
      results.forEach(function (e, i) {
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
    announceCount(results.length)
  }
  function paint() {
    var opts = list.querySelectorAll('.nj-search-item')
    opts.forEach(function (o, i) { o.setAttribute('aria-selected', String(i === active)) })
    if (opts[active]) {
      input.setAttribute('aria-activedescendant', opts[active].id)
      opts[active].scrollIntoView({ block: 'nearest' })
    }
  }
  /* 내부 검색 측정: 선택한 목적지와 결과 수, 정제한 검색어만 보낸다.
     이메일·긴 숫자열이 섞인 검색어는 통째로 가린다. */
  function trackSearch(destId) {
    try {
      if (!window.gtag) return
      var q = input.value.trim()
      var term = /@|\d{7,}/.test(q) ? '(redacted)' : q.slice(0, 50)
      window.gtag('event', 'search', { search_term: term, result_count: results.length, destination: destId || '', page_path: location.pathname, page_language: window.__omgPageLang || lang, transport_type: 'beacon' })
    } catch (err) {}
  }
  function go(e) {
    trackSearch(e[0])
    dlg.close()
    var url = urlOf(e)
    // 유입 utm을 검색 이동에도 이어 준다(analytics 클릭 보정은 직접 이동에 안 걸림)
    try {
      var utm = window.__omgUtm || JSON.parse(sessionStorage.getItem('omg-utm') || '{}') || {}
      var u = new URL(url, location.href)
      ;['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) {
        if (utm[k] && !u.searchParams.has(k)) u.searchParams.set(k, utm[k])
      })
      url = u.pathname + u.search + u.hash
    } catch (err) {}
    location.href = url
  }
  function open() {
    if (dlg.open) return
    // 인트로·돌진·패널 메뉴·다른 다이얼로그(라이트박스) 위에서는 열지 않는다:
    // 모달 중첩과 Esc 동시 닫힘, 런웨이 입력과의 충돌 방지
    if (window.__introActive || window.__transitioning) return
    var pm = document.getElementById('panelMenu')
    if (pm && pm.classList.contains('open')) return
    if (document.querySelector('dialog[open]')) return
    lastFocus = document.activeElement
    lang = curLang()
    syncLang()
    input.value = ''
    active = 0
    render()
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '')
    window.__njSearchOpen = true
    input.focus()
  }
  window.__njSearchOpenFn = open
  if (btn) btn.addEventListener('click', open)
  dlg.querySelector('.nj-search-close').addEventListener('click', function () { dlg.close() })
  dlg.addEventListener('click', function (ev) { if (ev.target === dlg) dlg.close() })
  dlg.addEventListener('close', function () {
    if (input.value.trim() && !results.length) trackSearch('')
    window.__njSearchOpen = false
    clearTimeout(srTimer)
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus()
  })
  input.addEventListener('input', function () { active = 0; render() })
  dlg.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') ev.stopPropagation()
  })
  input.addEventListener('keydown', function (ev) {
    if (ev.isComposing) return // IME 조합 중 Enter·화살표는 글자 확정 몫
    if (ev.key === 'ArrowDown') { ev.preventDefault(); if (results.length) { active = (active + 1) % results.length; paint() } }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); if (results.length) { active = (active - 1 + results.length) % results.length; paint() } }
    else if (ev.key === 'PageDown') { ev.preventDefault(); if (results.length) { active = Math.min(results.length - 1, active + 8); paint() } }
    else if (ev.key === 'PageUp') { ev.preventDefault(); if (results.length) { active = Math.max(0, active - 8); paint() } }
    else if (ev.key === 'Enter') { ev.preventDefault(); if (results[active]) go(results[active]) }
  })
  document.addEventListener('keydown', function (ev) {
    if (ev.isComposing) return
    var t = ev.target
    if (t && t !== input && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''))) return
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
