# onemoregrab.com — NJ Studio 공식 홈페이지

GitHub Pages(`onemoregrab/onemoregrab.github.io`)로 배포되는 정적 사이트다.
커스텀 도메인은 `CNAME` 파일의 `onemoregrab.com`.

## 이 저장소가 정본이다

- HTML·CSS·JS를 여기서 직접 편집하고 커밋·푸시하면 Pages가 배포한다.
  별도의 비공개 소스 저장소는 없다.
- 언어 홈 7종은 각 언어로 손편집된 정적 파일이 정본이다.
  `tools/build_i18n_pages.py`는 본문을 다시 만들지 않고 공유 항목
  (canonical·hreflang·og:locale·manifest·분석 해시·스토어 UTM·공유 자산)
  만 동기화·검사한다(2026-12-23 화해). `--check`가 실패하면 diff를 보고
  공유 항목만 맞춘다. `tools/split-i18n-dicts.mjs --check`는 사전 분리본,
  `tools/check_site.py`는 해시 체인·링크·공지·JSON-LD·i18n·메타를 검사한다.
- 자산 캐시 무효화: JS/CSS를 고치면 참조하는 모든 `?v=<sha256 앞 8자리>`를
  새 내용 해시로 함께 갱신한다(서비스 워커가 해시 자산을 캐시 우선으로
  제공하므로, 해시를 안 바꾸면 옛 파일이 계속 나간다).
- 언어 구조: 홈은 언어별 정적 경로(`/`, `/en/`, `/ja/`, `/zh-tw/`, `/es/`,
  `/pt/`, `/ar/`), 하위 페이지는 `?lang=` 전환(`assets/i18n.js`).
  공지 상세 본문은 ko/en만, 법적 문서는 한국어 정본만 hreflang으로 선언한다.

## 건드리지 않는 구역

- `pv-site/` — 구버전 프리뷰 동결본. 다만 현재 페이지들이
  `pv-site/assets/`의 CSS·이미지·배지를 참조하므로 삭제·이동 금지.
- `agent/` — 해커톤 제출물. 제출 유지 기간이 끝날 때까지 수정 금지.
- `pv-main-ui/` — noindex 프리뷰.
- `app-ads.txt` / `ads.txt` — AdMob 판매자 인증. 루트에 있어야 하며
  지우거나 옮기지 않는다.
- 정책 문서 원본과 앱 공지 파일(`notice.json`)은 별도 저장소
  [omg-policy](https://github.com/jwook0819-prog/omg-policy)에서
  `/omg-policy/` 아래로 게시된다. 배포된 앱이 이 주소를 쓰므로 바꾸지 않는다.

## 운영 문서

계정·도메인·스토어 URL 대장과 롤백·백업 절차는
[docs/operations.md](docs/operations.md) 참조.
