# 운영 대장·런북

비밀번호·API 키·개인 연락처·사업자 등록번호는 이 문서에 적지 않는다.
계정 자격 증명은 비밀번호 관리자에만 둔다.

## 계정·도메인·서비스 대장

| 항목 | 값/위치 | 비고 |
|---|---|---|
| 도메인 | onemoregrab.com | 등록기관·만료일·자동갱신 결제수단은 비밀번호 관리자에 기록. 만료 30일 전 알림 설정 유지 |
| 호스팅 | GitHub Pages, 저장소 onemoregrab/onemoregrab.github.io, 브랜치 main | 푸시하면 자동 배포. 배포 상태는 저장소 Actions/Pages 설정에서 확인 |
| 정책·공지 원본 | omg-policy 저장소 → onemoregrab.com/omg-policy/ | 앱이 직접 읽는 주소라 변경 금지. notice.json 포함 |
| DNS·메일 라우팅 | Cloudflare | njstudio@onemoregrab.com은 전달 주소(별도 메일함 아님). SPF `v=spf1 include:_spf.mx.cloudflare.net ~all`, MX는 Cloudflare Email Routing |
| 메일 인증(DMARC) | 미설정 (2026-12-23 확인) | 결정: `p=none`부터 시작. Cloudflare DNS에 TXT 추가 — 이름 `_dmarc`, 값 `v=DMARC1; p=none; rua=mailto:njstudio@onemoregrab.com; fo=1`. 보고서가 쌓이면 정렬 실패가 없는지 보고 `p=quarantine`→`p=reject`로 단계 강화. 도메인 주소 발신 체계가 생기면 SPF/DKIM부터 맞출 것 |
| 분석 | GA4 (측정 ID는 assets/config.js) | 이벤트: store_click, search, page_not_found, js_error, web_vitals |
| 서비스 워커 | /sw.js | pv-site·agent·pv-main-ui·omg-policy·install은 가로채지 않음 |
| 보안 신고 | /.well-known/security.txt | Expires 2027-12-22. 만료 전에 갱신할 것 |

## 스토어 URL 대장 (공개 주소)

| 게임 | 스토어 | 주소 |
|---|---|---|
| 한 판 더! 인형뽑기 | App Store | https://apps.apple.com/app/id6832755431 |
| 한 판 더! 인형뽑기 | Google Play | https://play.google.com/store/apps/details?id=com.onemoregrab.clawgame |
| 한 판 더! 인형뽑기 | 원스토어 | https://m.onestore.co.kr/v2/ko-kr/app/0001015142 |
| 붐힐마을 인형뽑기 | App Store (KR) | https://apps.apple.com/kr/app/id6843220475 |
| 붐힐마을 인형뽑기 | Google Play | https://play.google.com/store/apps/details?id=com.onemoregrab.boomhill |
| 한 판 더! 바나나런 | Verse8(웹) | https://verse8.io/s5C2j4a |
| 설치 허브 | 웹 | https://onemoregrab.com/install/ (QR 목적지 정본) |

스토어 콘솔 계정 소유권(어느 계정이 어느 앱을 소유하는지)은 비밀번호
관리자의 항목 메모에 기록하고, 콘솔 로그인 정보와 함께 관리한다.

## 공지 운영

- 공지 목록은 정적 HTML(`notice/index.html`)과 앱 공지 파일
  (`/omg-policy/notice.json`)을 합쳐 보여 준다. 새 공지는 상세 페이지,
  목록, sitemap.xml, `assets/search.js`의 NOTICES를 함께 갱신한다.
- 기간 제한(정책 결정 2026-12-23): 기간이 있는 공지는 만료일을 넣고,
  만료 후에는 목록에서 빼되 상세 페이지는 기록으로 남긴다. 미래 공지는
  시작일 전에는 숨긴다. 지정은 notice.json 항목의 `from`/`until`, 또는
  정적 목록 `<li data-from="YYYY-MM-DD" data-until="YYYY-MM-DD">`
  (한국 날짜, until 당일까지 노출). 형식이 깨진 값은 무시되며
  `tools/check_site.py`가 형식·순서를 검사한다.
  적용: `jan5-event`(1월 10일까지 접속 이벤트) `data-until="2027-01-10"`,
  상세에 `article:expiration_time` 병기. 종료일이 본문에 명시되지 않은
  공지(출시·업데이트·신청 기록)는 만료일을 임의로 넣지 않는다.
- 공지 상세 hreflang은 ko/en만 선언한다(본문이 ko/en뿐). 새 언어를
  추가하면 hreflang과 sitemap alternate를 함께 늘린다.

## 배포·검증 절차

1. 수정 후 자산 해시(`?v=`) 갱신 여부를 확인한다. JS/CSS 내용 해시
   (sha256 앞 8자리)와 참조가 일치해야 한다.
2. 커밋·푸시 후 GitHub Pages 빌드 완료를 확인한다.
3. 라이브에서 홈·게임·공지·고객센터와 수정한 페이지를 직접 열어
   200 응답과 변경 반영을 확인한다. 캐시가 의심되면 쿼리 문자열을
   붙여 우회 확인한다.
4. 서비스 워커를 바꿨으면 sw.js의 VERSION을 올렸는지 확인한다.

## 롤백 절차

- 코드 롤백: 문제 커밋을 `git revert`해 푸시한다(히스토리 보존).
  긴급 시에는 직전 정상 커밋으로 되돌리는 커밋을 만든다.
- 서비스 워커가 옛 자산을 붙잡으면: sw.js VERSION을 올려 재배포하면
  새 캐시로 교체된다. 그래도 안 되면 sw.js를 자기 자신을 등록 해제하는
  내용으로 한 번 배포한 뒤 정상본으로 복원한다.
- 도메인·DNS 사고: Cloudflare에서 직전 DNS 레코드 스냅샷으로 복원한다.
  변경 전에는 레코드 목록을 내보내 보관한다.

## 백업 드릴 (분기 1회 권장)

1. 저장소를 새 폴더에 클론해 정적 서버로 띄우고 홈·하위 페이지가
   열리는지 확인한다.
2. omg-policy 저장소도 같은 방식으로 확인한다(앱 공지·정책 주소).
3. Cloudflare DNS 레코드 내보내기와 도메인 만료일·자동갱신 상태를
   확인한다.
4. 스토어 콘솔·GitHub·Cloudflare·GA4에 실제로 로그인되는지 확인한다
   (2단계 인증 수단 포함).
5. 드릴 날짜와 결과를 이 문서 하단에 한 줄로 남긴다.

## 드릴 기록

- (아직 없음)

## 에이전트 페이지(/agent/) 심사 후 보안 조치

- 결정(2026-12-23): 해커톤 심사 유지 기간(2027-01-18까지)에는 지금 상태를
  유지하고, 기간이 끝난 뒤에 조치한다. 제출 항목은 그전에 바꾸지 않는다.
- 조치 목록: API 키를 localStorage 평문에서 세션 한정 저장으로 전환,
  키 전송 호스트를 허용 목록으로 제한, Export trace 마스킹,
  sandbox CSP 헤더 적용(GitHub Pages는 커스텀 헤더 불가 — 필요하면
  Cloudflare 프록시/Workers 경유를 검토).

## 원스토어 링크 노출 결정

- 결정(2026-12-23): 검증 통과와 라이브 상품 확인 후에만 홈페이지에
  일괄 추가한다. 그전까지는 사전 안내 없이 무노출을 유지한다.
- 노출 범위는 한국어 표면만으로 한다. 승인 후 홈·게임 상세·설치·
  고객센터·공지·약관 병기와 JSON-LD를 한 배치로 맞춘다.
- 실행(2026-12-23): 검증 승인·라이브 상품 확인 후 위 배치를 반영했다.
  원스토어 공식 배지 자산이 없어 텍스트 배지로 처리했고, 게임·설치·
  고객센터에서는 한국어(본편)일 때만 보인다.

## 인트로·성능 예산 (결정 2026-12-23)

- 인트로: 세션당 1회, 스킵 가능(클릭·휠·터치·키), 움직임 줄이기·
  Save-Data·2G·해시 착지·백그라운드 탭에서는 생략하는 현행을 유지한다.
- 실측 지표: `assets/analytics.js`가 LCP·INP·CLS·FCP·TTFB를
  `web_vitals` 이벤트로 보낸다(동의한 방문자만). 목표는 p75 기준
  LCP 2.5초 이하, INP 200ms 이하, CLS 0.1 이하.
- 자산 상한(2026-12-23 실측 + 여유분, `tools/check_site.py` 강제):
  home.js 48KB, runway.mjs 92KB, home.css 44KB, three.slim 540KB,
  lenis 16KB, 패널 텍스처 개당 220KB, 모바일 텍스처 합계 430KB
  (2026-12-27: 홈 게임이 3종에서 4종으로 늘어 340KB에서 상향. 첫 화면에 받는
  그림은 그대로 1장이고 나머지는 load 뒤에 받는다. 4종 실측 합계 385KB).
  연출 추가는 이 상한 안에서만 하고, 상한을 올리려면 실측 근거와
  함께 이 문서를 먼저 고친다.
- 동의 배너가 붙기 전까지 GA4가 꺼져 있어 CWV 표본이 쌓이지 않는다.
  배너 적용 후 첫 달 p75를 보고 상한을 재조정한다.

## 홈 런웨이에 게임을 더하거나 뺄 때 (2026-12-27 정리)

- 게임 수는 `#dots`의 버튼 수(home.js)와 `window.__GAMES`(runway.mjs)에서 읽는다. 둘이 같아야 한다.
- 함께 고칠 곳: 언어 홈 7종의 메뉴·`#game-N`·대체 목록·`sr-links`·도트 `(N/전체)`·본문·`data-gamebtn`·`__GAMES`·
  `innerHeight*1.05*N`·미리 받기·JSON-LD, runway.mjs의 구간 색 배열과 바닥 셰이더 `zone()`, home.js의 `THEME`·`ZONE`·
  `GAME_HREFS`·별칭·`#game-[0-N]`, home.css 도트 색, 제목 글꼴(`title-neodgm.woff2`)에 새 글자가 있는지.
