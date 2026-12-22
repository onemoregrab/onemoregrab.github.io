#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""언어별 홈(런웨이) 공유 항목 동기화·검사 도구.

2026-12-23 화해: 언어 홈 7종(/, /en/, /ja/, /zh-tw/, /es/, /pt/, /ar/)은
각 언어로 손편집된 정적 파일이 정본이다. 옛 생성기는 포털 시절 홈을
한국어 원문+사전으로 다시 찍어내던 것이라, 지금 돌리면 런웨이 홈의
현지화(메뉴·푸터·스크린리더 본문·JSON-LD·OG 이미지 등)가 한국어로
되돌아갔다. 그래서 이 도구는 본문을 다시 만들지 않는다.

대신 언어와 무관하게 같아야 하는 공유 항목만 맞추고 검사한다.
- <html lang/dir/data-lang-set>, canonical, hreflang 8종
- og:locale(+alternate), og:site_name(NJ Studio), og:url, 언어별 manifest
- config.js/analytics.js 참조 해시(실제 파일 내용 sha256 앞 8자리)
- 스토어 링크 UTM: 캠페인=언어 경로, 콘텐츠=runway
  (Apple ct=omgweb_runway_<언어>, Play referrer utm_campaign=<언어>)
- 공유 자산(/assets/...) 참조 집합이 한국어 홈과 같은지
  (허용 차이: 붐힐 영문 썸네일, ja/zh-tw/ar 제목 폰트 프리로드)

사용법:  python3 tools/build_i18n_pages.py          # 공유 항목만 동기화(본문 무변경)
        python3 tools/build_i18n_pages.py --check  # 어긋나면 diff를 보여 주고 실패(0/1)
        python3 tools/build_i18n_pages.py --check --diff-lines=0
"""
import difflib
import hashlib
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://onemoregrab.com'

# (캠페인/경로 코드, 디렉터리, html lang, data-lang-set, og:locale, manifest)
LANGS = [
    ('ko', '', 'ko', 'ko', 'ko_KR', '/manifest.webmanifest'),
    ('en', 'en', 'en', 'en', 'en_US', '/manifest-en.webmanifest'),
    ('ja', 'ja', 'ja', 'ja', 'ja_JP', '/manifest-ja.webmanifest'),
    ('zh-tw', 'zh-tw', 'zh-TW', 'zh-TW', 'zh_TW', '/manifest-zh-tw.webmanifest'),
    ('es', 'es', 'es', 'es', 'es_ES', '/manifest-es.webmanifest'),
    ('pt', 'pt', 'pt', 'pt', 'pt_BR', '/manifest-pt.webmanifest'),
    ('ar', 'ar', 'ar', 'ar', 'ar_EG', '/manifest-ar.webmanifest'),
]
ALL_LOCALES = [row[4] for row in LANGS]

# 한국어 홈과 달라도 되는 공유 자산 차이
ALLOWED_ASSET_DIFF = {
    '/assets/runway/product-boomhill-hq.webp',
    '/assets/runway/product-boomhill-en-16x9.webp',
    '/assets/runway/vendor/title-dotgothic.woff2?v=eaed1aff',
    '/assets/runway/vendor/title-fusion-tc.woff2?v=a182154a',
    '/assets/runway/vendor/title-handjet.woff2?v=698334f4',
}


def content_hash(rel):
    with open(os.path.join(ROOT, rel), 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()[:8]


def hreflang_block():
    rows = ['<link rel="alternate" hreflang="ko" href="%s/">' % SITE]
    for code, path, _lang, data_lang, _locale, _manifest in LANGS[1:]:
        rows.append('<link rel="alternate" hreflang="%s" href="%s/%s/">'
                    % (data_lang, SITE, path))
    rows.append('<link rel="alternate" hreflang="x-default" href="%s/">' % SITE)
    return '\n'.join(rows)


def sync(src, row):
    code, path, html_lang, data_lang, og_locale, manifest = row
    url = '%s/%s/' % (SITE, path) if path else '%s/' % SITE
    direction = 'rtl' if code == 'ar' else 'ltr'

    src = re.sub(r'<html[^>]*>',
                 lambda _: '<html lang="%s" dir="%s" data-lang-set="%s">'
                 % (html_lang, direction, data_lang), src, count=1)
    src = re.sub(r'<link rel="canonical" href="[^"]*">',
                 lambda _: '<link rel="canonical" href="%s">' % url, src, count=1)
    src = re.sub(r'<link rel="alternate" hreflang="ko".*?'
                 r'<link rel="alternate" hreflang="x-default"[^>]*>',
                 lambda _: hreflang_block(), src, count=1, flags=re.S)
    src = re.sub(r'<link rel="manifest" href="[^"]*">',
                 lambda _: '<link rel="manifest" href="%s">' % manifest, src, count=1)
    src = re.sub(r'<meta property="og:locale" content="[^"]*">',
                 lambda _: '<meta property="og:locale" content="%s">' % og_locale,
                 src, count=1)
    alts = [lo for lo in ALL_LOCALES if lo != og_locale]
    src = re.sub(r'(<meta property="og:locale:alternate" content="[^"]*">\n?)+',
                 lambda _: ''.join(
                     '<meta property="og:locale:alternate" content="%s">\n' % a
                     for a in alts), src, count=1)
    src = re.sub(r'<meta property="og:site_name" content="[^"]*">',
                 lambda _: '<meta property="og:site_name" content="NJ Studio">',
                 src, count=1)
    src = re.sub(r'<meta property="og:url" content="[^"]*">',
                 lambda _: '<meta property="og:url" content="%s">' % url, src, count=1)

    # 분석 스크립트 해시는 실제 파일 내용 해시와 맞춘다.
    src = re.sub(r'/assets/config\.js\?v=[0-9a-z]+',
                 '/assets/config.js?v=%s' % content_hash('assets/config.js'), src)
    src = re.sub(r'/assets/analytics\.js\?v=[0-9a-z]+',
                 '/assets/analytics.js?v=%s' % content_hash('assets/analytics.js'), src)

    # 스토어 링크 UTM: 언어·위치(runway) 귀속을 현재 규칙으로 맞춘다.
    src = re.sub(r'ct=omgweb_[A-Za-z]+_[A-Za-z-]+',
                 'ct=omgweb_runway_%s' % code, src)
    src = re.sub(r'utm_campaign%3D[A-Za-z-]+%26utm_content%3D[A-Za-z]+',
                 'utm_campaign%%3D%s%%26utm_content%%3Drunway' % code, src)
    return src


def asset_refs(src):
    return set(re.findall(r'(?:src|href)="(/assets/[^"]+)"', src))


def build():
    results = {}
    for row in LANGS:
        path = row[1]
        out_file = os.path.join(ROOT, path, 'index.html') if path \
            else os.path.join(ROOT, 'index.html')
        with open(out_file, encoding='utf-8') as f:
            current = f.read()
        results[path] = sync(current, row)
    return results


def check_asset_parity(results):
    base = asset_refs(results[''])
    problems = []
    for row in LANGS[1:]:
        refs = asset_refs(results[row[1]])
        diff = (refs ^ base) - ALLOWED_ASSET_DIFF
        if diff:
            problems.append('%s 홈 공유 자산 차이: %s'
                            % (row[0], ', '.join(sorted(diff))))
    return problems


def main():
    check = '--check' in sys.argv
    diff_lines = 80
    for arg in sys.argv:
        if arg.startswith('--diff-lines='):
            diff_lines = max(0, int(arg.split('=', 1)[1]))
    results = build()
    bad = 0
    for path, src in results.items():
        out_file = os.path.join(ROOT, path, 'index.html') if path \
            else os.path.join(ROOT, 'index.html')
        with open(out_file, encoding='utf-8') as f:
            current = f.read()
        if check:
            if current != src:
                print('STALE   %s' % out_file)
                bad += 1
                if diff_lines:
                    diff = list(difflib.unified_diff(
                        current.splitlines(), src.splitlines(),
                        fromfile=out_file + ' (현재)',
                        tofile=out_file + ' (동기화 결과)',
                        lineterm='', n=2))
                    for line in diff[:diff_lines]:
                        print(line[:300])
                    if len(diff) > diff_lines:
                        print('... diff %d줄 중 %d줄만 표시 (--diff-lines=N으로 조절)'
                              % (len(diff), diff_lines))
            continue
        if current != src:
            with open(out_file, 'w', encoding='utf-8') as f:
                f.write(src)
            print('synced %s' % out_file)
        else:
            print('ok     %s' % out_file)
    for problem in check_asset_parity(results):
        print('ERROR ' + problem)
        bad += 1
    if check:
        print('ok' if not bad else '%d건 어긋남: 동기화하세요' % bad)
        return 1 if bad else 0
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
