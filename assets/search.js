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
    ko: { btn: '검색', ph: '게임, 공지, 인형 이름, 도움말 검색…', empty: '검색 결과가 없어요. 다른 단어로 찾아보세요.', recent: '최근 방문', hint: '↑↓ 이동 · Enter 열기 · Esc 닫기', count: function (n) { return '결과 ' + n + '개' }, cat: { page: '페이지', notice: '공지', dex: '인형 도감', help: '도움말', legal: '약관·정책' } },
    en: { btn: 'Search', ph: 'Search games, notices, doll names, help…', empty: 'No results. Try another word.', recent: 'Recent', hint: '↑↓ move · Enter open · Esc close', count: function (n) { return n + (n === 1 ? ' result' : ' results') }, cat: { page: 'Pages', notice: 'Notices', dex: 'Doll dex', help: 'Help', legal: 'Terms & policies' } },
    ja: { btn: '検索', ph: 'ゲーム、お知らせ、人形の名前、ヘルプを検索…', empty: '結果がありません。別の言葉でお試しください。', recent: '最近の訪問', hint: '↑↓ 移動 · Enter 開く · Esc 閉じる', count: function (n) { return '結果 ' + n + '件' }, cat: { page: 'ページ', notice: 'お知らせ', dex: '人形図鑑', help: 'ヘルプ', legal: '規約・ポリシー' } },
    'zh-tw': { btn: '搜尋', ph: '搜尋遊戲、公告、娃娃名字、說明…', empty: '沒有結果，請換個關鍵字。', recent: '最近造訪', hint: '↑↓ 移動 · Enter 開啟 · Esc 關閉', count: function (n) { return '共 ' + n + ' 個結果' }, cat: { page: '頁面', notice: '公告', dex: '娃娃圖鑑', help: '說明', legal: '條款與政策' } },
    es: { btn: 'Buscar', ph: 'Busca juegos, avisos, muñecos, ayuda…', empty: 'Sin resultados. Prueba otra palabra.', recent: 'Recientes', hint: '↑↓ mover · Enter abrir · Esc cerrar', count: function (n) { return n + (n === 1 ? ' resultado' : ' resultados') }, cat: { page: 'Páginas', notice: 'Avisos', dex: 'Colección', help: 'Ayuda', legal: 'Términos y políticas' } },
    pt: { btn: 'Buscar', ph: 'Busque jogos, avisos, bonecos, ajuda…', empty: 'Sem resultados. Tente outra palavra.', recent: 'Recentes', hint: '↑↓ mover · Enter abrir · Esc fechar', count: function (n) { return n + (n === 1 ? ' resultado' : ' resultados') }, cat: { page: 'Páginas', notice: 'Avisos', dex: 'Coleção', help: 'Ajuda', legal: 'Termos e políticas' } },
    ar: { btn: 'بحث', ph: 'ابحث عن الألعاب والإعلانات وأسماء الدمى والمساعدة…', empty: 'لا توجد نتائج. جرّب كلمة أخرى.', recent: 'الأخيرة', hint: '↑↓ تنقّل · Enter فتح · Esc إغلاق', count: function (n) { return n + ' نتيجة' }, cat: { page: 'الصفحات', notice: 'الإعلانات', dex: 'مجموعة الدمى', help: 'المساعدة', legal: 'الشروط والسياسات' } }
  }
  /* 제목 배열 순서: ko, en, ja, zh-tw, es, pt, ar (공지·나라는 ko/en만, 나머지는 en 폴백) */
  var E = [
    ['home', 'page', '@home', ['NJ Studio 홈', 'NJ Studio home', 'NJ Studio ホーム', 'NJ Studio 首頁', 'Inicio NJ Studio', 'Início NJ Studio', 'NJ Studio الرئيسية'], 'home main 메인 홈'],
    ['studio', 'page', '/studio/', ['NJ Studio 회사 소개', 'About NJ Studio', 'NJ Studio 会社紹介', 'NJ Studio 公司介紹', 'Sobre NJ Studio', 'Sobre a NJ Studio', 'حول NJ Studio'], 'studio company press 프레스 회사 소개'],
    ['game', 'page', '/game/', ['한 판 더! 인형뽑기', 'One More Grab', 'もう一回！クレーンゲーム', '再來一次！夾娃娃機', '¡Una más! Garra', 'Mais uma! Garra', 'مرة أخرى! لعبة المخلب'], 'claw game 인형뽑기 크레인'],
    ['download', 'page', '/game/#download', ['한 판 더! 다운로드', 'Download One More Grab', 'もう一回！ダウンロード', '再來一次！下載', 'Descargar ¡Una más!', 'Baixar Mais uma!', 'تنزيل مرة أخرى!'], 'download install app store google play 다운로드 설치 받기'],
    ['trailer', 'page', '/game/#trailer', ['트레일러 영상', 'Trailer video', 'トレーラー映像', '預告影片', 'Vídeo tráiler', 'Vídeo trailer', 'فيديو الإعلان'], 'trailer video youtube 영상 유튜브'],
    ['try', 'page', '/game/#try', ['웹에서 한 번 뽑아보기', 'Try one grab on the web', 'ウェブで一回つかんでみる', '在網頁上先抓一次', 'Prueba una garra en la web', 'Teste uma garra na web', 'جرّب قبضة واحدة على الويب'], 'claw try mini game 체험 뽑기 집게 claw machine'],
    ['dex', 'dex', '/game/#collection', ['인형 도감 66종', 'Doll dex — all 66', '人形図鑑 全66種', '娃娃圖鑑 全部66種', 'Colección — 66 muñecos', 'Coleção — 66 bonecos', 'مجموعة الدمى — 66'], 'doll collection dex card image 도감 인형 보스 boss 도감카드 수집카드 카드 이미지'],
    ['record', 'page', '/studio/#record', ['내 NJ Studio 기록 · 트로피', 'My NJ Studio record — trophies', '私のNJ Studio記録', '我的 NJ Studio 紀錄', 'Mi registro de NJ Studio', 'Meu registro NJ Studio', 'سجلّي في NJ Studio'], 'record trophy achievement badge level dream team 내 기록 트로피 업적 배지 레벨 드림팀'],
    ['record-card', 'page', '/studio/#record', ['내 기록 카드 이미지', 'My record card image', '記録カード画像', '紀錄卡圖片', 'Imagen de mi registro', 'Imagem do meu registro', 'صورة بطاقة السجلّ'], 'record card image png share download 기록 카드 이미지 공유 내려받기'],
    ['backup', 'page', '/studio/#record-backup', ['기록 백업 · 기기 옮기기', 'Back up & move your record', '記録のバックアップ・端末の引っ越し', '備份紀錄 · 換裝置', 'Copia y traslado de tu registro', 'Backup e mudança de aparelho', 'نسخ السجلّ ونقله'], 'backup export import transfer move device code 백업 가져오기 내보내기 기기 옮기기 코드'],
    ['find', 'page', '/studio/#find', ['내 게임 찾기 · 3문항 추천', 'Find your game — 3-question quiz', '自分に合うゲーム探し', '找到適合你的遊戲', 'Encuentra tu juego', 'Encontre seu jogo', 'اعثر على لعبتك'], 'quiz recommend find game 추천 퀴즈 어떤 게임'],
    ['course', 'dex', '/game/#course', ['오늘의 한 판 코스 · 3정거장', "Today's One More Grab course", '今日のもう一回コース', '今日的再來一次路線', 'Ruta de hoy de ¡Una más!', 'Rota de hoje de Mais uma!', 'مسار اليوم في مرة أخرى!'], 'daily course quest route checklist target today 오늘의 코스 퀘스트 동선 목표 정거장'],
    ['daily', 'dex', '/game/#daily', ['오늘의 인형 · 매일 도장', "Today's doll — daily stamp", '今日の人形 · 毎日スタンプ', '今日娃娃 · 每日蓋章', 'Muñeco de hoy · sello diario', 'Boneco de hoje · carimbo diário', 'دمية اليوم · ختم يومي'], 'daily doll today streak stamp 오늘의 인형 매일 도장 연속'],
    ['stamp-cal', 'dex', '/game/#daily', ['도장 달력 · 그날의 인형', 'Stamp calendar — doll of each day', 'スタンプカレンダー', '蓋章月曆', 'Calendario de sellos', 'Calendário de carimbos', 'تقويم الأختام'], 'stamp calendar month daily doll history 도장 달력 월별 그날의 인형 기록'],
    ['worldcup', 'dex', '/game/#worldcup', ['인형 월드컵 · 우승 고르기', 'Doll World Cup — pick a champion', '人形ワールドカップ', '娃娃世界盃', 'Copa Mundial de Muñecos', 'Copa do Mundo de Bonecos', 'كأس العالم للدمى'], 'world cup tournament champion bracket versus pick favorite champion card image 월드컵 토너먼트 우승 이상형 대진 우승카드 챔피언카드 카드 이미지'],
    ['silhouette', 'dex', '/game/#silhouette', ['실루엣 퀴즈 · 그림자 보고 맞히기', 'Silhouette quiz — guess the shadow', 'シルエットクイズ', '剪影猜猜看', 'Quiz de siluetas', 'Quiz de silhuetas', 'اختبار الظل'], 'silhouette quiz guess shadow streak detective boss 실루엣 퀴즈 그림자 맞히기 연속 탐정 보스 ボス jefe chefão زعيم'],
    ['memory', 'dex', '/game/#memory', ['인형 짝 맞추기 · 카드 뒤집기', 'Doll memory match — flip the cards', '人形ペア合わせ', '娃娃配對', 'Parejas de muñecos', 'Pares de bonecos', 'مطابقة الدمى'], 'memory match pairs flip cards concentration difficulty easy normal hard 짝 맞추기 카드 뒤집기 기억력 메모리 난이도 쉬움 보통 어려움 4쌍 8쌍'],
    ['dex-find', 'dex', '/game/#collection', ['도감에서 인형 찾기 · 정렬', 'Find & sort dolls in the dex', '図鑑で人形を探す・並び替え', '在圖鑑找娃娃・排序', 'Buscar y ordenar muñecos', 'Buscar e ordenar bonecos', 'ابحث ورتّب الدمى'], 'dex find search sort name wishlist first 도감 찾기 검색 정렬 이름 찜 먼저'],
    ['wishlist', 'dex', '/game/#dex-wish', ['찜한 인형 · 다음 목표', 'Wishlist dolls — next targets', 'ほしいもの人形', '收藏的娃娃', 'Muñecos favoritos', 'Bonecos favoritos', 'الدمى المفضلة'], 'wishlist favorite heart wish target 찜 하트 즐겨찾기 다음 목표'],
    ['dream-team', 'dex', '/game/#collection', ['내 드림팀 5 · 인형 다섯 고르기', 'My dream team — pick five dolls', 'ドリームチーム5', '我的夢幻隊伍5', 'Mi equipo soñado de 5', 'Meu time dos sonhos de 5', 'فريق أحلامي الخماسي'], 'dream team pick five favorite lineup team card image 드림팀 팀 다섯 고르기 라인업 팀카드 카드 이미지'],
    ['passport', 'dex', '/game/#collection', ['월드투어 여권 · 나라별 도장', 'World tour passport — country stamps', 'ワールドツアー パスポート', '世界巡迴護照', 'Pasaporte de la gira mundial', 'Passaporte da turnê mundial', 'جواز الجولة العالمية'], 'passport stamp country collection 여권 도장 나라별 다음 목표'],
    ['boomhill', 'page', '/boomhill/', ['붐힐마을 인형뽑기', 'Boomhill Village', 'Boomhill Village', 'Boomhill Village', 'Boomhill Village', 'Boomhill Village', 'Boomhill Village'], 'boomhill nexon 붐힐 넥슨'],
    ['areas', 'page', '/boomhill/#areas', ['붐힐마을 여정 지도', 'Boomhill journey map', 'Boomhill 旅マップ', 'Boomhill 旅程地圖', 'Mapa de viaje de Boomhill', 'Mapa da jornada de Boomhill', 'خريطة رحلة Boomhill'], 'boomhill areas journey map stamp boss lodumani 지역 여정 지도 도장 보스 로두마니'],
    ['bh-dolls', 'page', '/boomhill/#dolls', ['붐힐 인형 12종 수집', 'Boomhill dolls — collect all 12', 'Boomhill 人形 全12種', 'Boomhill 娃娃 全部12種', 'Muñecos Boomhill — los 12', 'Bonecos Boomhill — os 12', 'دمى Boomhill — الـ12'], 'boomhill dolls collection dao bazzi lodumani 붐힐 인형 수집 다오 배찌 로두마니 체크리스트 collection card image 붐힐카드 수집카드 카드 이미지'],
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

  /* 32턴: 인형 66종 — 이름으로 찾아 상세 시트(#doll-슬러그)로 바로 간다.
     제목은 7개 언어 전부(사전 doll.*.name·tab.* 기준), 키워드는 한·영 이름+나라+번호. */
  var DOLLS = [
    ["mongle", "몽글곰", ["몽글곰 · 한국", "Mongle Bear · Korea", "モングルベア · 韓国", "蒙格熊 · 韓國", "Oso Mongle · Corea", "Urso Mongle · Coreia", "دب مونغل · كوريا"], "doll dex 인형 도감 mongle 몽글곰 Mongle Bear korea 한국 no 1"],
    ["songpyeon", "송편 말랑이", ["송편 말랑이 · 한국", "Songpyeon Squishy · Korea", "ソンピョンもちもち · 韓国", "松餅軟糖 · 韓國", "Songpyeon Blandito · Corea", "Songpyeon Macio · Coreia", "سونغبيون الطري · كوريا"], "doll dex 인형 도감 songpyeon 송편 말랑이 Songpyeon Squishy korea 한국 no 2"],
    ["rabbit", "달토끼", ["달토끼 · 한국", "Moon Rabbit · Korea", "月うさぎ · 韓国", "月兔 · 韓國", "Conejo Luna · Corea", "Coelho Lua · Coreia", "أرنب القمر · كوريا"], "doll dex 인형 도감 rabbit 달토끼 Moon Rabbit korea 한국 no 3"],
    ["magpie", "까봉이", ["까봉이 · 한국", "Magpie Kkabong · Korea", "カボンイ · 韓国", "卡蓬鵲 · 韓國", "Urraca Kkabong · Corea", "Pega Kkabong · Coreia", "عقعق كابونغ · كوريا"], "doll dex 인형 도감 magpie 까봉이 Magpie Kkabong korea 한국 no 4"],
    ["bokju", "복주머니 키링", ["복주머니 키링 · 한국", "Lucky Pouch Keyring · Korea", "福袋キーリング · 韓国", "福袋鑰匙圈 · 韓國", "Llavero Bolsa de la Suerte · Corea", "Chaveiro Bolsa da Sorte · Coreia", "سلسلة مفاتيح كيس الحظ · كوريا"], "doll dex 인형 도감 bokju 복주머니 키링 Lucky Pouch Keyring korea 한국 no 5"],
    ["tiger", "대왕 까치호랑이", ["대왕 까치호랑이 · 한국", "Great Magpie Tiger · Korea", "大王カチホランイ · 韓国", "大王鵲虎 · 韓國", "Gran Tigre Urraca · Corea", "Grande Tigre Pega · Coreia", "النمر العقعق العظيم · كوريا"], "doll dex 인형 도감 tiger 대왕 까치호랑이 Great Magpie Tiger korea 한국 no 6 boss 보스"],
    ["mochi", "모찌몽", ["모찌몽 · 일본", "Mochi Mong · Japan", "モチモン · 日本", "麻糬夢 · 日本", "Mochi Mong · Japón", "Mochi Mong · Japão", "موتشي مونغ · اليابان"], "doll dex 인형 도감 mochi 모찌몽 Mochi Mong japan 일본 no 7"],
    ["daruma", "달마 오뚝이", ["달마 오뚝이 · 일본", "Daruma Roly-Poly · Japan", "だるまおきあがり · 日本", "達摩不倒翁 · 日本", "Daruma Tentetieso · Japón", "Daruma João-bobo · Japão", "داروما المتمايلة · اليابان"], "doll dex 인형 도감 daruma 달마 오뚝이 Daruma Roly-Poly japan 일본 no 8"],
    ["fox", "여우 코코", ["여우 코코 · 일본", "Coco the Fox · Japan", "キツネのココ · 日本", "狐狸可可 · 日本", "Coco la Zorra · Japón", "Coco, a Raposa · Japão", "كوكو الثعلب · اليابان"], "doll dex 인형 도감 fox 여우 코코 Coco the Fox japan 일본 no 9"],
    ["tanuki", "너구리 폰타", ["너구리 폰타 · 일본", "Ponta the Raccoon Dog · Japan", "タヌキのポンタ · 日本", "狸貓龐塔 · 日本", "Ponta el Tanuki · Japón", "Ponta, o Tanuki · Japão", "بونتا الراكون · اليابان"], "doll dex 인형 도감 tanuki 너구리 폰타 Ponta the Raccoon Dog japan 일본 no 10"],
    ["koi", "코이 잉어", ["코이 잉어 · 일본", "Koi Carp · Japan", "コイ · 日本", "錦鯉 · 日本", "Carpa Koi · Japón", "Carpa Koi · Japão", "سمك الكوي · اليابان"], "doll dex 인형 도감 koi 코이 잉어 Koi Carp japan 일본 no 11"],
    ["neko", "대왕 황금 복냥이", ["대왕 황금 복냥이 · 일본", "Great Golden Beckoning Cat · Japan", "大王招き猫 · 日本", "大王金招財貓 · 日本", "Gran Gato Dorado de la Suerte · Japón", "Grande Gato Dourado da Sorte · Japão", "القط الذهبي العظيم جالب الحظ · اليابان"], "doll dex 인형 도감 neko 대왕 황금 복냥이 Great Golden Beckoning Cat japan 일본 no 12 boss 보스"],
    ["macaron", "마카롱 키링", ["마카롱 키링 · 프랑스", "Macaron Keyring · France", "マカロンキーリング · フランス", "馬卡龍鑰匙圈 · 法國", "Llavero Macaron · Francia", "Chaveiro Macaron · França", "سلسلة مفاتيح ماكرون · فرنسا"], "doll dex 인형 도감 macaron 마카롱 키링 Macaron Keyring france 프랑스 no 13"],
    ["croissant", "크루아상 쿠션", ["크루아상 쿠션 · 프랑스", "Croissant Cushion · France", "クロワッサンクッション · フランス", "可頌抱枕 · 法國", "Cojín Cruasán · Francia", "Almofada Croissant · França", "وسادة كرواسون · فرنسا"], "doll dex 인형 도감 croissant 크루아상 쿠션 Croissant Cushion france 프랑스 no 14"],
    ["baguette", "바게트 인형", ["바게트 인형 · 프랑스", "Baguette Doll · France", "バゲット人形 · フランス", "法國麵包娃娃 · 法國", "Muñeco Baguette · Francia", "Boneco Baguete · França", "دمية باغيت · فرنسا"], "doll dex 인형 도감 baguette 바게트 인형 Baguette Doll france 프랑스 no 15"],
    ["rooster", "베레모 수탉", ["베레모 수탉 · 프랑스", "Beret Rooster · France", "ベレー帽の雄鶏 · フランス", "貝雷帽公雞 · 法國", "Gallo con Boina · Francia", "Galo de Boina · França", "ديك البيريه · فرنسا"], "doll dex 인형 도감 rooster 베레모 수탉 Beret Rooster france 프랑스 no 16"],
    ["bulldog", "불독 불봉", ["불독 불봉 · 프랑스", "French Bulldog · France", "フレンチブルドッグ · フランス", "法國鬥牛犬 · 法國", "Bulldog Francés · Francia", "Buldogue Francês · França", "بلدوغ فرنسي · فرنسا"], "doll dex 인형 도감 bulldog 불독 불봉 French Bulldog france 프랑스 no 17"],
    ["macatower", "대왕 마카롱 탑", ["대왕 마카롱 탑 · 프랑스", "Great Macaron Tower · France", "大王マカロンタワー · フランス", "大王馬卡龍塔 · 法國", "Gran Torre Macaron · Francia", "Grande Torre Macaron · França", "برج الماكرون العظيم · فرنسا"], "doll dex 인형 도감 macatower 대왕 마카롱 탑 Great Macaron Tower france 프랑스 no 18 boss 보스"],
    ["hotdog", "핫도그 키링", ["핫도그 키링 · 미국", "Hot Dog Keyring · USA", "ホットドッグキーリング · アメリカ", "熱狗鑰匙圈 · 美國", "Llavero Perrito Caliente · EE. UU.", "Chaveiro Cachorro-quente · EUA", "سلسلة مفاتيح هوت دوغ · الولايات المتحدة"], "doll dex 인형 도감 hotdog 핫도그 키링 Hot Dog Keyring usa 미국 no 19"],
    ["popcorn", "팝콘 통 쿠션", ["팝콘 통 쿠션 · 미국", "Popcorn Tub Cushion · USA", "ポップコーンクッション · アメリカ", "爆米花桶抱枕 · 美國", "Cojín Cubo de Palomitas · EE. UU.", "Almofada Balde de Pipoca · EUA", "وسادة دلو الفشار · الولايات المتحدة"], "doll dex 인형 도감 popcorn 팝콘 통 쿠션 Popcorn Tub Cushion usa 미국 no 20"],
    ["bison", "들소 인형", ["들소 인형 · 미국", "Bison Doll · USA", "バッファロー人形 · アメリカ", "野牛娃娃 · 美國", "Muñeco Bisonte · EE. UU.", "Boneco Bisão · EUA", "دمية البيسون · الولايات المتحدة"], "doll dex 인형 도감 bison 들소 인형 Bison Doll usa 미국 no 21"],
    ["baseball", "야구공 말랑이", ["야구공 말랑이 · 미국", "Baseball Squishy · USA", "野球ボールもちもち · アメリカ", "棒球軟糖 · 美國", "Pelota de Béisbol Blandita · EE. UU.", "Bola de Beisebol Macia · EUA", "كرة البيسبول الطرية · الولايات المتحدة"], "doll dex 인형 도감 baseball 야구공 말랑이 Baseball Squishy usa 미국 no 22"],
    ["astrobear", "우주비행사 곰", ["우주비행사 곰 · 미국", "Astro Bear · USA", "アストロベア · アメリカ", "太空熊 · 美國", "Oso Astro · EE. UU.", "Urso Astro · EUA", "دب أسترو · الولايات المتحدة"], "doll dex 인형 도감 astrobear 우주비행사 곰 Astro Bear usa 미국 no 23"],
    ["eagle", "대왕 대머리독수리 대장", ["대왕 대머리독수리 대장 · 미국", "Great Bald Eagle Chief · USA", "大王ハクトウワシ · アメリカ", "大王白頭海鵰 · 美國", "Gran Águila Calva · EE. UU.", "Grande Águia-careca · EUA", "النسر الأصلع العظيم · الولايات المتحدة"], "doll dex 인형 도감 eagle 대왕 대머리독수리 대장 Great Bald Eagle Chief usa 미국 no 24 boss 보스"],
    ["soccerball", "축구공 키링", ["축구공 키링 · 브라질", "Soccer Ball Keyring · Brazil", "サッカーボールキーリング · ブラジル", "足球鑰匙圈 · 巴西", "Llavero Balón de Fútbol · Brasil", "Chaveiro Bola de Futebol · Brasil", "سلسلة مفاتيح كرة القدم · البرازيل"], "doll dex 인형 도감 soccerball 축구공 키링 Soccer Ball Keyring brazil 브라질 no 25"],
    ["pineapple", "파인애플 쿠션", ["파인애플 쿠션 · 브라질", "Pineapple Cushion · Brazil", "パイナップルクッション · ブラジル", "鳳梨抱枕 · 巴西", "Cojín Piña · Brasil", "Almofada Abacaxi · Brasil", "وسادة الأناناس · البرازيل"], "doll dex 인형 도감 pineapple 파인애플 쿠션 Pineapple Cushion brazil 브라질 no 26"],
    ["toucan", "투칸 인형", ["투칸 인형 · 브라질", "Tropical Toucan · Brazil", "トロピカルトゥーカン · ブラジル", "熱帶巨嘴鳥 · 巴西", "Tucán Tropical · Brasil", "Tucano Tropical · Brasil", "طوقان استوائي · البرازيل"], "doll dex 인형 도감 toucan 투칸 인형 Tropical Toucan brazil 브라질 no 27"],
    ["sloth", "나무늘보 인형", ["나무늘보 인형 · 브라질", "Sloth Doll · Brazil", "ナマケモノ人形 · ブラジル", "樹懶娃娃 · 巴西", "Muñeco Perezoso · Brasil", "Boneco Preguiça · Brasil", "دمية الكسلان · البرازيل"], "doll dex 인형 도감 sloth 나무늘보 인형 Sloth Doll brazil 브라질 no 28"],
    ["capybara", "카피바라 인형", ["카피바라 인형 · 브라질", "Capybara Doll · Brazil", "カピバラ人形 · ブラジル", "水豚娃娃 · 巴西", "Muñeco Capibara · Brasil", "Boneco Capivara · Brasil", "دمية الكابيبارا · البرازيل"], "doll dex 인형 도감 capybara 카피바라 인형 Capybara Doll brazil 브라질 no 29"],
    ["parrot", "대왕 축제 깃털 앵무새", ["대왕 축제 깃털 앵무새 · 브라질", "Great Festival Feather Parrot · Brazil", "大王フェザーパロット · ブラジル", "大王嘉年華羽毛鸚鵡 · 巴西", "Gran Loro de Plumas de Fiesta · Brasil", "Grande Papagaio de Penas de Festa · Brasil", "الببغاء الريشي الاحتفالي العظيم · البرازيل"], "doll dex 인형 도감 parrot 대왕 축제 깃털 앵무새 Great Festival Feather Parrot brazil 브라질 no 30 boss 보스"],
    ["koala", "코알라 인형", ["코알라 인형 · 호주", "Koala Doll · Australia", "コアラ人形 · オーストラリア", "無尾熊娃娃 · 澳洲", "Muñeco Koala · Australia", "Boneco Coala · Austrália", "دمية الكوالا · أستراليا"], "doll dex 인형 도감 koala 코알라 인형 Koala Doll australia 호주 no 31"],
    ["wombat", "웜뱃 인형", ["웜뱃 인형 · 호주", "Wombat Doll · Australia", "ウォンバット人形 · オーストラリア", "袋熊娃娃 · 澳洲", "Muñeco Wombat · Australia", "Boneco Wombat · Austrália", "دمية الومبات · أستراليا"], "doll dex 인형 도감 wombat 웜뱃 인형 Wombat Doll australia 호주 no 32"],
    ["quokka", "쿼카 인형", ["쿼카 인형 · 호주", "Quokka Doll · Australia", "クアッカ人形 · オーストラリア", "短尾矮袋鼠娃娃 · 澳洲", "Muñeco Quokka · Australia", "Boneco Quokka · Austrália", "دمية الكوكا · أستراليا"], "doll dex 인형 도감 quokka 쿼카 인형 Quokka Doll australia 호주 no 33"],
    ["kookaburra", "쿠카부라 인형", ["쿠카부라 인형 · 호주", "Kookaburra Doll · Australia", "ワライカワセミ人形 · オーストラリア", "笑翠鳥娃娃 · 澳洲", "Muñeco Cucaburra · Australia", "Boneco Kookaburra · Austrália", "دمية الكوكابورا · أستراليا"], "doll dex 인형 도감 kookaburra 쿠카부라 인형 Kookaburra Doll australia 호주 no 34"],
    ["platypus", "오리너구리 인형", ["오리너구리 인형 · 호주", "Platypus Doll · Australia", "カモノハシ人形 · オーストラリア", "鴨嘴獸娃娃 · 澳洲", "Muñeco Ornitorrinco · Australia", "Boneco Ornitorrinco · Austrália", "دمية خلد الماء · أستراليا"], "doll dex 인형 도감 platypus 오리너구리 인형 Platypus Doll australia 호주 no 35"],
    ["kangaroo", "대왕 아기 품은 캥거루", ["대왕 아기 품은 캥거루 · 호주", "Great Kangaroo with a Joey · Australia", "大王赤ちゃんカンガルー · オーストラリア", "大王袋鼠媽媽 · 澳洲", "Gran Canguro con su Cría · Australia", "Grande Canguru com Filhote · Austrália", "الكنغر العظيم مع صغيره · أستراليا"], "doll dex 인형 도감 kangaroo 대왕 아기 품은 캥거루 Great Kangaroo with a Joey australia 호주 no 36 boss 보스"],
    ["sheep", "뭉치양", ["뭉치양 · 뉴질랜드", "Fluffy Sheep · New Zealand", "モコモコひつじ · ニュージーランド", "蓬鬆綿羊 · 紐西蘭", "Oveja Esponjosa · Nueva Zelanda", "Ovelha Fofinha · Nova Zelândia", "خروف منفوش · نيوزيلندا"], "doll dex 인형 도감 sheep 뭉치양 Fluffy Sheep newzealand 뉴질랜드 no 37"],
    ["kiwifruit", "키위 열매 쿠션", ["키위 열매 쿠션 · 뉴질랜드", "Kiwi Fruit Cushion · New Zealand", "キウイクッション · ニュージーランド", "奇異果抱枕 · 紐西蘭", "Cojín Kiwi · Nueva Zelanda", "Almofada Kiwi · Nova Zelândia", "وسادة الكيوي · نيوزيلندا"], "doll dex 인형 도감 kiwifruit 키위 열매 쿠션 Kiwi Fruit Cushion newzealand 뉴질랜드 no 38"],
    ["penguin", "꼬마펭귄", ["꼬마펭귄 · 뉴질랜드", "Little Penguin · New Zealand", "ちびペンギン · ニュージーランド", "小企鵝 · 紐西蘭", "Pingüinito · Nueva Zelanda", "Pinguinzinho · Nova Zelândia", "البطريق الصغير · نيوزيلندا"], "doll dex 인형 도감 penguin 꼬마펭귄 Little Penguin newzealand 뉴질랜드 no 39"],
    ["tuatara", "투아타라 인형", ["투아타라 인형 · 뉴질랜드", "Tuatara Doll · New Zealand", "ムカシトカゲ人形 · ニュージーランド", "喙頭蜥娃娃 · 紐西蘭", "Muñeco Tuatara · Nueva Zelanda", "Boneco Tuatara · Nova Zelândia", "دمية التواتارا · نيوزيلندا"], "doll dex 인형 도감 tuatara 투아타라 인형 Tuatara Doll newzealand 뉴질랜드 no 40"],
    ["kakapo", "카카포 인형", ["카카포 인형 · 뉴질랜드", "Kakapo Doll · New Zealand", "カカポ人形 · ニュージーランド", "鴞鸚鵡娃娃 · 紐西蘭", "Muñeco Kakapo · Nueva Zelanda", "Boneco Kakapo · Nova Zelândia", "دمية الكاكابو · نيوزيلندا"], "doll dex 인형 도감 kakapo 카카포 인형 Kakapo Doll newzealand 뉴질랜드 no 41"],
    ["kiwibird", "대왕 키위새", ["대왕 키위새 · 뉴질랜드", "Great Kiwi Bird · New Zealand", "大王キーウィ · ニュージーランド", "大王奇異鳥 · 紐西蘭", "Gran Kiwi · Nueva Zelanda", "Grande Kiwi · Nova Zelândia", "طائر الكيوي العظيم · نيوزيلندا"], "doll dex 인형 도감 kiwibird 대왕 키위새 Great Kiwi Bird newzealand 뉴질랜드 no 42 boss 보스"],
    ["poutine", "푸틴 컵 쿠션", ["푸틴 컵 쿠션 · 캐나다", "Poutine Cup Cushion · Canada", "プーティンカップクッション · カナダ", "肉汁薯條杯抱枕 · 加拿大", "Cojín Taza de Poutine · Canadá", "Almofada Copo de Poutine · Canadá", "وسادة كوب البوتين · كندا"], "doll dex 인형 도감 poutine 푸틴 컵 쿠션 Poutine Cup Cushion canada 캐나다 no 43"],
    ["chickadee", "박새 인형", ["박새 인형 · 캐나다", "Chickadee Doll · Canada", "コガラ人形 · カナダ", "山雀娃娃 · 加拿大", "Muñeco Carbonero · Canadá", "Boneco Chapim · Canadá", "دمية القرقف · كندا"], "doll dex 인형 도감 chickadee 박새 인형 Chickadee Doll canada 캐나다 no 44"],
    ["maplesyrup", "메이플시럽 병 키링", ["메이플시럽 병 키링 · 캐나다", "Maple Syrup Bottle Keyring · Canada", "メープルシロップキーリング · カナダ", "楓糖漿瓶鑰匙圈 · 加拿大", "Llavero Botella de Sirope de Arce · Canadá", "Chaveiro Garrafa de Xarope de Bordo · Canadá", "سلسلة مفاتيح زجاجة شراب القيقب · كندا"], "doll dex 인형 도감 maplesyrup 메이플시럽 병 키링 Maple Syrup Bottle Keyring canada 캐나다 no 45"],
    ["moose", "무스 인형", ["무스 인형 · 캐나다", "Moose Doll · Canada", "ヘラジカ人形 · カナダ", "駝鹿娃娃 · 加拿大", "Muñeco Alce · Canadá", "Boneco Alce · Canadá", "دمية الموظ · كندا"], "doll dex 인형 도감 moose 무스 인형 Moose Doll canada 캐나다 no 46"],
    ["polarbear", "북극곰 인형", ["북극곰 인형 · 캐나다", "Polar Bear Doll · Canada", "ホッキョクグマ人形 · カナダ", "北極熊娃娃 · 加拿大", "Muñeco Oso Polar · Canadá", "Boneco Urso Polar · Canadá", "دمية الدب القطبي · كندا"], "doll dex 인형 도감 polarbear 북극곰 인형 Polar Bear Doll canada 캐나다 no 47"],
    ["logbeaver", "대왕 통나무 비버", ["대왕 통나무 비버 · 캐나다", "Great Log Beaver · Canada", "大王丸太ビーバー · カナダ", "大王原木河狸 · 加拿大", "Gran Castor de Troncos · Canadá", "Grande Castor de Troncos · Canadá", "القندس الخشبي العظيم · كندا"], "doll dex 인형 도감 logbeaver 대왕 통나무 비버 Great Log Beaver canada 캐나다 no 48 boss 보스"],
    ["avocado", "아보카도 쿠션", ["아보카도 쿠션 · 멕시코", "Avocado Cushion · Mexico", "アボカドクッション · メキシコ", "酪梨抱枕 · 墨西哥", "Cojín de Aguacate · México", "Almofada de Abacate · México", "وسادة الأفوكادو · المكسيك"], "doll dex 인형 도감 avocado 아보카도 쿠션 Avocado Cushion mexico 멕시코 no 49"],
    ["cactus", "선인장 인형", ["선인장 인형 · 멕시코", "Cactus Buddy · Mexico", "サボテン人形 · メキシコ", "仙人掌娃娃 · 墨西哥", "Muñeco Cactus · México", "Boneco Cacto · México", "دمية الصبار · المكسيك"], "doll dex 인형 도감 cactus 선인장 인형 Cactus Buddy mexico 멕시코 no 50"],
    ["alebrije", "알레브리헤 인형", ["알레브리헤 인형 · 멕시코", "Alebrije Buddy · Mexico", "アレブリヘ人形 · メキシコ", "阿萊布里赫娃娃 · 墨西哥", "Muñeco Alebrije · México", "Boneco Alebrije · México", "دمية الأليبريخي · المكسيك"], "doll dex 인형 도감 alebrije 알레브리헤 인형 Alebrije Buddy mexico 멕시코 no 51"],
    ["axolotl", "아홀로틀 인형", ["아홀로틀 인형 · 멕시코", "Axolotl Buddy · Mexico", "アホロートル人形 · メキシコ", "美西螈娃娃 · 墨西哥", "Muñeco Ajolote · México", "Boneco Axolote · México", "دمية الأكسولوتل · المكسيك"], "doll dex 인형 도감 axolotl 아홀로틀 인형 Axolotl Buddy mexico 멕시코 no 52"],
    ["monarch", "제왕나비 상자", ["제왕나비 상자 · 멕시코", "Monarch Butterfly Box · Mexico", "オオカバマダラボックス · メキシコ", "帝王蝶盒 · 墨西哥", "Caja Mariposa Monarca · México", "Caixa Borboleta-monarca · México", "صندوق فراشة الملك · المكسيك"], "doll dex 인형 도감 monarch 제왕나비 상자 Monarch Butterfly Box mexico 멕시코 no 53"],
    ["pinata", "대왕 피냐타 당나귀", ["대왕 피냐타 당나귀 · 멕시코", "Piñata Donkey Captain · Mexico", "ピニャータロバ大将 · メキシコ", "皮納塔驢大將 · 墨西哥", "Jefe Burro de Piñata · México", "Chefe Burro de Pinhata · México", "زعيم حمار البينياتا · المكسيك"], "doll dex 인형 도감 pinata 대왕 피냐타 당나귀 Piñata Donkey Captain mexico 멕시코 no 54 boss 보스"],
    ["sate", "사테 꼬치 쿠션", ["사테 꼬치 쿠션 · 인도네시아", "Sate Skewer Cushion · Indonesia", "サテ串クッション · インドネシア", "沙嗲串抱枕 · 印尼", "Cojín Brocheta de Satay · Indonesia", "Almofada Espeto de Satay · Indonésia", "وسادة سيخ الساتاي · إندونيسيا"], "doll dex 인형 도감 sate 사테 꼬치 쿠션 Sate Skewer Cushion indonesia 인도네시아 no 55"],
    ["orangutan", "오랑우탄 인형", ["오랑우탄 인형 · 인도네시아", "Orangutan Buddy · Indonesia", "オランウータン人形 · インドネシア", "紅毛猩猩娃娃 · 印尼", "Muñeco Orangután · Indonesia", "Boneco Orangotango · Indonésia", "دمية إنسان الغاب · إندونيسيا"], "doll dex 인형 도감 orangutan 오랑우탄 인형 Orangutan Buddy indonesia 인도네시아 no 56"],
    ["elephant", "바틱 코끼리 인형", ["바틱 코끼리 인형 · 인도네시아", "Batik Elephant Buddy · Indonesia", "バティックゾウ人形 · インドネシア", "巴迪克象娃娃 · 印尼", "Muñeco Elefante Batik · Indonesia", "Boneco Elefante Batik · Indonésia", "دمية فيل الباتيك · إندونيسيا"], "doll dex 인형 도감 elephant 바틱 코끼리 인형 Batik Elephant Buddy indonesia 인도네시아 no 57"],
    ["rhino", "자바코뿔소 피규어", ["자바코뿔소 피규어 · 인도네시아", "Javan Rhino Figure · Indonesia", "ジャワサイフィギュア · インドネシア", "爪哇犀牛公仔 · 印尼", "Figura Rinoceronte de Java · Indonesia", "Figura Rinoceronte-de-java · Indonésia", "مجسّم وحيد القرن الجاوي · إندونيسيا"], "doll dex 인형 도감 rhino 자바코뿔소 피규어 Javan Rhino Figure indonesia 인도네시아 no 58"],
    ["hornbill", "코뿔새 상자", ["코뿔새 상자 · 인도네시아", "Hornbill Box · Indonesia", "サイチョウボックス · インドネシア", "犀鳥盒 · 印尼", "Caja Cálao · Indonesia", "Caixa Calau · Indonésia", "صندوق أبو قرن · إندونيسيا"], "doll dex 인형 도감 hornbill 코뿔새 상자 Hornbill Box indonesia 인도네시아 no 59"],
    ["komodo", "대왕 코모도왕도마뱀", ["대왕 코모도왕도마뱀 · 인도네시아", "Komodo Dragon Captain · Indonesia", "コモドドラゴン大将 · インドネシア", "科莫多龍大將 · 印尼", "Jefe Dragón de Komodo · Indonesia", "Chefe Dragão-de-komodo · Indonésia", "زعيم تنين كومودو · إندونيسيا"], "doll dex 인형 도감 komodo 대왕 코모도왕도마뱀 Komodo Dragon Captain indonesia 인도네시아 no 60 boss 보스"],
    ["halohalo", "할로할로 컵 쿠션", ["할로할로 컵 쿠션 · 필리핀", "Halo-Halo Cup Cushion · Philippines", "ハロハロカップクッション · フィリピン", "哈囉哈囉杯抱枕 · 菲律賓", "Cojín Taza de Halo-halo · Filipinas", "Almofada Copo de Halo-halo · Filipinas", "وسادة كوب الهالو هالو · الفلبين"], "doll dex 인형 도감 halohalo 할로할로 컵 쿠션 Halo-Halo Cup Cushion philippines 필리핀 no 61"],
    ["mango", "망고 인형", ["망고 인형 · 필리핀", "Mango Buddy · Philippines", "マンゴー人形 · フィリピン", "芒果娃娃 · 菲律賓", "Muñeco Mango · Filipinas", "Boneco Manga · Filipinas", "دمية المانجو · الفلبين"], "doll dex 인형 도감 mango 망고 인형 Mango Buddy philippines 필리핀 no 62"],
    ["tarsier", "안경원숭이 인형", ["안경원숭이 인형 · 필리핀", "Tarsier Buddy · Philippines", "ターシャ人形 · フィリピン", "眼鏡猴娃娃 · 菲律賓", "Muñeco Tarsero · Filipinas", "Boneco Társio · Filipinas", "دمية الترسير · الفلبين"], "doll dex 인형 도감 tarsier 안경원숭이 인형 Tarsier Buddy philippines 필리핀 no 63"],
    ["carabao", "카라바오 피규어", ["카라바오 피규어 · 필리핀", "Carabao Figure · Philippines", "カラバオフィギュア · フィリピン", "卡拉寶公仔 · 菲律賓", "Figura Carabao · Filipinas", "Figura Carabao · Filipinas", "مجسّم الكاراباو · الفلبين"], "doll dex 인형 도감 carabao 카라바오 피규어 Carabao Figure philippines 필리핀 no 64"],
    ["jeepney", "지프니 상자", ["지프니 상자 · 필리핀", "Jeepney Box · Philippines", "ジプニーボックス · フィリピン", "吉普尼盒 · 菲律賓", "Caja Jeepney · Filipinas", "Caixa Jeepney · Filipinas", "صندوق الجيبني · الفلبين"], "doll dex 인형 도감 jeepney 지프니 상자 Jeepney Box philippines 필리핀 no 65"],
    ["eagle_ph", "대왕 필리핀독수리", ["대왕 필리핀독수리 · 필리핀", "Philippine Eagle Captain · Philippines", "フィリピンワシ大将 · フィリピン", "菲律賓鷹大將 · 菲律賓", "Jefe Águila Filipina · Filipinas", "Chefe Águia-filipina · Filipinas", "زعيم النسر الفلبيني · الفلبين"], "doll dex 인형 도감 eagle_ph 대왕 필리핀독수리 Philippine Eagle Captain philippines 필리핀 no 66 boss 보스"]
  ]
  DOLLS.forEach(function (d) {
    E.push(['doll-' + d[0], 'dex', '/game/#doll-' + d[0], d[2], d[3]])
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
