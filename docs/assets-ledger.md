# 자산 대장

- 기준일: 2026-12-23 (배치3 시점 스냅샷, `.git` 제외)
- 이 문서는 `docs/`에 있어 라이브에 공개되지 않는다(`_config.yml` exclude).
- 비밀번호·API 키·개인 연락처·사업자 등록번호는 적지 않는다.

## 규모 스냅샷

전체 약 747파일, 약 324MiB.

| 영역 | 파일 | 크기 | 분류 |
|---|---:|---:|---|
| `assets/` | 409 | 242.18MiB | 아래 세부 참조 |
| `pv-site/` | 157 | 67.79MiB | 동결·의존 (수정 금지 구역) |
| `pv-main-ui/` | 64 | 10.40MiB | 동결 프리뷰 (noindex) |
| `agent/` | 51 | 1.95MiB | 동결 (제출물, 최소 2027-01-18까지 유지) |
| `notice/` | 19 | 0.52MiB | 라이브 필수 |
| `legal/` | 5 | 0.19MiB | 라이브 필수 (법적 본문) |
| 나머지 페이지·루트·도구 | 약 42 | 약 0.5MiB | 라이브 필수 |

`assets/` 세부:

| 하위 | 파일 | 크기 | 분류·비고 |
|---|---:|---:|---|
| `assets/sns/` | 233 | 229.07MiB | 2026-12-23 아카이브 분리 완료(아래 참조) |
| `assets/fonts/` | 104 | 7.47MiB | 라이브 필수 (Pretendard 자체 호스팅, 라이선스 파일 포함) |
| `assets/runway/` | 33 | 2.48MiB | 라이브 필수 (홈 3D·벤더 포함) |
| `assets/video/` | 2 | 2.09MiB | 라이브 필수 |
| `assets/img/` | 18 | 0.49MiB | 라이브 필수 (공지 썸네일 등) |
| `assets/` 루트 JS·CSS·아이콘 | 19 | 0.59MiB | 라이브 필수 (사전 원본 a/b + 분리본 6종 포함) |

확장자별로는 mp4 약 158MiB, png 약 84MiB, jpg 약 55MiB가 대부분이며
대부분 `assets/sns/`와 `pv-site/`에 있다.

## 분류 규칙

- **라이브 필수**: 페이지가 직접 참조한다. 내용 해시(`?v=sha256 앞 8자리`)로
  캐시되므로 수정 시 참조 해시를 함께 갱신한다. `tools/check_site.py`가 검증한다.
- **동결**: `pv-site/`·`agent/`·`pv-main-ui/`. 다른 페이지가 자산(OG·배지·QR·
  portal.css/js 등)을 참조하므로 지우거나 옮기면 라이브가 깨진다.
  `agent/`는 해커톤 제출물이라 최소 2027-01-18까지 유지한다.
- **아카이브 분리 완료(2026-12-23 결정)**: `assets/sns/` 233파일
  240,193,012바이트를 사이트 레포에서 제거하고
  `~/workspace/archive/site-sns-assets-20261223/`에 복사 보관했다.
  파일별 크기·sha256은 `docs/sns-archive-manifest.tsv`, 원본은 git
  히스토리에도 남아 있다. 사이트 코드 참조는 0건이었으나, 외부
  핫링크가 있었다면 그 URL은 이제 404다. 복원이 필요하면 매니페스트로
  대조해 되돌린다.
- **외부 고정 URL**: 스토어 주소와 `/install/`은 QR·스토어 제출·인쇄물에
  박혀 있어 바꾸지 않는다. 목록은 `docs/operations.md` 스토어 URL 대장 참조.
- **생성물**: 언어 홈 6종(`en/` 등)은 `tools/build_i18n_pages.py`,
  사전 분리본 6종은 `tools/split-i18n-dicts.mjs`가 만든다. 직접 고치면
  생성기와 어긋나므로 원본을 고치고 재생성하는 것이 원칙이다
  (현재 언어 홈은 손편집분이 섞여 있어 생성기 화해가 남아 있다).

## QR 정본 (2026-12-23 통일)

사이트 표면 QR은 아래 2종만 쓴다. 여백(quiet zone) 4모듈, 오류정정 M,
디코드 검증 완료(2026-12-23). `tools/check_site.py`가 구 QR 참조 잔존을
막는다.

| 파일 | 크기 | 디코드 목적지 |
|---|---|---|
| `assets/img/qr-install.png` | 784×784 | `https://onemoregrab.com/install/?utm_source=qr&utm_medium=offline&utm_campaign=download` |
| `assets/img/qr-install-boomhill.png` | 848×848 | `https://onemoregrab.com/install/?game=boomhill&lang=ko&utm_source=qr&utm_medium=offline&utm_campaign=download` |

sha256: `qr-install.png`
`c0c9b2507c1653999d87400f0deab7a1ede24cdc57b9087559234447f68c4139`,
`qr-install-boomhill.png`
`1e3543fb5fac407de066dc385af65e3efd621ac884efb12215bd008a8aa740ac`.

사용처: 본편 QR은 `game/` 다운로드 섹션과 `install/` 허브, 붐힐 QR은
`boomhill/` 다운로드 섹션과 `install/` 허브. 붐힐은 스토어별 QR 2종에서
설치 허브 QR 1종으로 합쳤다(기기가 맞는 스토어로 이동, 한국 전용 안내는
페이지 문구 유지).

### 구 QR 3종 (인쇄물·외부 공유본용, 목적지 유지)

교체하지 않고 목적지만 기록한다. 인쇄된 QR은 교체할 수 없으므로
목적지 URL이 계속 살아 있어야 한다. 파일은 동결 구역 `pv-site/`에
그대로 둔다.

| 파일 | 크기 | 디코드 목적지 | 비고 |
|---|---|---|---|
| `pv-site/assets/img/qr-download.png` | 330×330 | `https://onemoregrab.github.io/install/` | 구 도메인 경유. 2026-12-23 확인 시 `https://onemoregrab.com/install/`로 리다이렉트되어 200 |
| `pv-site/assets/img/qr-boomhill-appstore.png` | 240×240 | `https://apps.apple.com/kr/app/id6843220475` | 붐힐 App Store 직행, 귀속 파라미터 없음 |
| `pv-site/assets/img/qr-boomhill-googleplay.png` | 240×240 | `https://play.google.com/store/apps/details?id=com.onemoregrab.boomhill` | 붐힐 Google Play 직행, 귀속 파라미터 없음 |

sha256:

- `qr-download.png` `f3a37f7eddf1cf696957dc7e027650c176264595d2dee0b16ca533721f4cd7ed`
- `qr-boomhill-appstore.png` `6954a780d6ae37d05a13ba725817256600fa432d9543db628c51663a26c509de`
- `qr-boomhill-googleplay.png` `d7d0f0da23d00f3ab04f48158aa2d417a0115d9c084548ea071759c50ae410c9`


## 외부 링크 생존 점검 (2026-12-23)

사이트 코드(`pv-site/`·`agent/` 제외)가 참조하는 외부 목적지의 대표 URL을
점검했다. 캠페인 파라미터 변형은 대표 URL로 갈음한다.

| 목적지 | 결과 |
|---|---|
| App Store 본편 `apps.apple.com/app/id6832755431` | 200 |
| App Store 붐힐 `apps.apple.com/kr/app/id6843220475` | 200 |
| Google Play 본편·붐힐 | 200 |
| Instagram·Threads·YouTube 채널·YouTube Shorts·X·네이버 블로그 | 200 |
| TikTok `@njstudio_official` | 403 (봇 차단으로 추정, 링크 자체는 공식 계정 주소) |
| Devpost (Reddit·Cloud9), Grok Builders, Sail for Startups, itch.io Tripothon | 200 |
| Google 정책·계정 페이지, RevenueCat 개인정보 | 200 |
| Apple `reportaproblem.apple.com` | 403 (로그인으로 리다이렉트, 인증 필요 페이지) |
| 구 도메인 `onemoregrab.github.io/install/` | 200 (`onemoregrab.com/install/`로 리다이렉트) |

점검 절차: 분기 1회, 위 대표 URL을 다시 확인하고 결과를 이 표에 갱신한다.
403은 로그인·봇 차단일 수 있으니 브라우저로 한 번 더 확인한 뒤 판단한다.
