#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""사이트 정합성 검사 (CI·로컬 공용, 표준 라이브러리만 사용).

검사 항목:
  1. 해시 체인: ?v=<sha256 앞 8자리> 참조가 실제 파일 내용과 일치하는가
     (assets/i18n.js의 DICT_HASH 포함)
  2. 내부 링크: href/src가 가리키는 파일·디렉터리·#앵커가 존재하는가
     (/pv-site/·/agent/·/pv-main-ui/는 검사 대상에서 제외하되, 그쪽을
      가리키는 링크의 파일 존재는 확인한다. /omg-policy/는 별도 저장소라 제외)
  3. 공지 4면 일치: 상세 디렉터리 = 목록(notice/index.html) =
     sitemap.xml = assets/search.js NOTICES
  4. JSON-LD: 모든 application/ld+json 블록이 파싱되고 @context/@type이 있는가
  5. i18n 키 패리티: 사전 원본(a/b)과 언어별 분리본의 키 집합이
     6개 언어 모두 같은가, HTML data-i18n 키가 영어 사전에 있는가
  6. 매니페스트·sitemap·robots 기본 유효성
  7. 성능 예산: 홈 런웨이 자산 상한 (docs/operations.md 성능 예산)
  8. 공지 기간: data-from/data-until 형식과 순서

사용법: python3 tools/check_site.py   (실패 시 종료 코드 1)
"""
import hashlib
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from datetime import date, timedelta
from urllib.parse import unquote, urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://onemoregrab.com'
EXCLUDE_SRC = ('pv-site/', 'agent/', 'pv-main-ui/', '.git/')
errors = []
warnings = []


def err(msg):
    errors.append(msg)


def read(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8', errors='replace') as f:
        return f.read()


def walk(exts):
    out = []
    for base, dirs, files in os.walk(ROOT):
        rel_base = os.path.relpath(base, ROOT)
        dirs[:] = [d for d in dirs if d != '.git']
        for name in files:
            if os.path.splitext(name)[1].lower() in exts:
                rel = os.path.normpath(os.path.join(rel_base, name))
                if rel.startswith(EXCLUDE_SRC):
                    continue
                out.append(rel)
    return sorted(out)


HTMLS = walk({'.html'})
TEXTS = HTMLS + walk({'.js', '.css', '.mjs'})


def resolve_ref(src_rel, ref):
    """참조를 저장소 상대 경로로 바꾼다. 외부/특수 스킴이면 None."""
    ref = ref.strip()
    if not ref or ref.startswith(('#', 'mailto:', 'tel:', 'data:', 'javascript:')):
        return None
    if ref.startswith('//onemoregrab.com/'):
        ref = ref[len('//onemoregrab.com'):]
    elif ref.startswith(SITE + '/'):
        ref = ref[len(SITE):]
    elif '://' in ref:
        return None
    path = unquote(urlparse(ref).path)
    if not path:
        return None
    if path.startswith('/'):
        return path.lstrip('/')
    return os.path.normpath(os.path.join(os.path.dirname(src_rel), path))


# ---------------------------------------------------------------- 1. 해시 체인
def check_hashes():
    pat = re.compile(r'([^\s"\'()<>]+?)\?v=([0-9a-f]{8})(?![0-9a-f])')
    seen = {}
    for rel in TEXTS:
        if '/vendor/' in rel or rel.startswith('assets/i18n-dict'):
            continue
        for m in pat.finditer(read(rel)):
            target = resolve_ref(rel, m.group(1))
            if target is None:
                continue
            seen.setdefault(target, set()).add((m.group(2), rel))
    for target, refs in sorted(seen.items()):
        full = os.path.join(ROOT, target)
        if not os.path.isfile(full):
            err('해시 참조 대상 없음: %s (from %s)' % (target, sorted(r[1] for r in refs)[0]))
            continue
        with open(full, 'rb') as f:
            actual = hashlib.sha256(f.read()).hexdigest()[:8]
        for declared, src in sorted(refs):
            if declared != actual:
                err('해시 불일치: %s?v=%s != 실제 %s (from %s)' % (target, declared, actual, src))
    # i18n.js DICT_HASH
    m = re.search(r'DICT_HASH = \{([^}]*)\}', read('assets/i18n.js'))
    if not m:
        err('assets/i18n.js에서 DICT_HASH를 찾지 못함')
        return
    slug = {'en': 'en', 'ja': 'ja', 'zh-TW': 'zh-tw', 'es': 'es', 'pt': 'pt', 'ar': 'ar'}
    for lang, declared in re.findall(r"'?([\w-]+)'?: '([0-9a-f]{8})'", m.group(1)):
        rel = 'assets/i18n-dict-%s.js' % slug[lang]
        with open(os.path.join(ROOT, rel), 'rb') as f:
            actual = hashlib.sha256(f.read()).hexdigest()[:8]
        if declared != actual:
            err('DICT_HASH 불일치: %s %s != 실제 %s' % (lang, declared, actual))


# ---------------------------------------------------------------- 2. 내부 링크
def check_links():
    ids_cache = {}

    def ids_of(rel):
        if rel not in ids_cache:
            try:
                ids_cache[rel] = set(re.findall(r'\bid="([^"]+)"', read(rel)))
            except OSError:
                ids_cache[rel] = set()
        return ids_cache[rel]

    attr = re.compile(r'(?:href|src)="([^"]*)"')
    for rel in HTMLS:
        for m in attr.finditer(read(rel)):
            raw = m.group(1).replace('&amp;', '&')
            if raw.startswith(('/omg-policy/', SITE + '/omg-policy/')):
                continue  # 별도 저장소(앱이 읽는 정책·공지 원본)
            frag = unquote(urlparse(raw).fragment) if '#' in raw else ''
            target = resolve_ref(rel, raw)
            if target is None:
                if raw.startswith('#') and len(raw) > 1:
                    if unquote(raw[1:]) not in ids_of(rel):
                        err('앵커 없음: %s -> %s' % (rel, raw))
                continue
            full = os.path.join(ROOT, target)
            page = None
            if os.path.isdir(full):
                page = os.path.join(target, 'index.html')
                if not os.path.isfile(os.path.join(ROOT, page)):
                    err('디렉터리에 index.html 없음: %s -> %s' % (rel, raw))
                    continue
            elif os.path.isfile(full):
                page = target if target.endswith('.html') else None
            else:
                err('내부 링크 깨짐: %s -> %s' % (rel, raw))
                continue
            if frag and page and not page.startswith(EXCLUDE_SRC):
                if frag not in ids_of(page):
                    err('앵커 없음: %s -> %s' % (rel, raw))


# ---------------------------------------------------------------- 3. 공지 4면
def check_notices():
    detail = sorted(d for d in os.listdir(os.path.join(ROOT, 'notice'))
                    if os.path.isfile(os.path.join(ROOT, 'notice', d, 'index.html')))
    listed = sorted(set(re.findall(r'href="/notice/([a-z0-9-]+)/', read('notice/index.html'))))
    sitemap = read('sitemap.xml')
    in_sitemap = sorted(set(re.findall(r'<loc>%s/notice/([a-z0-9-]+)/</loc>' % re.escape(SITE), sitemap)))
    search = read('assets/search.js')
    block = re.search(r'var NOTICES = \[(.*?)\n  \]', search, re.S)
    if not block:
        err('assets/search.js에서 NOTICES를 찾지 못함')
        return
    in_search = sorted('terms' if s == 'terms-notice' else s
                       for s in re.findall(r"\['([a-z0-9-]+)',", block.group(1)))
    for name, got in (('목록', listed), ('sitemap', in_sitemap), ('search.js', in_search)):
        if got != detail:
            err('공지 4면 불일치(%s): 상세에만 %s / %s에만 %s'
                % (name, sorted(set(detail) - set(got)), name, sorted(set(got) - set(detail))))

    # 공지 기간 정책(2026-12-23): 기간 공지는 data-until, 미래 공지는 data-from.
    # 만료 후 목록에서 빠지고 상세는 기록으로 남는다(site.js inPeriod).
    for m in re.finditer(r'<li id="([a-z0-9-]+)"([^>]*)>', read('notice/index.html')):
        attrs = m.group(2)
        vals = {}
        for key in ('data-from', 'data-until'):
            mm = re.search(key + r'="(\d{4}-\d{2}-\d{2})"', attrs)
            if key in attrs and not mm:
                err('공지 %s %s 형식 이상' % (m.group(1), key))
            if mm:
                vals[key] = mm.group(1)
                try:
                    date.fromisoformat(mm.group(1))
                except ValueError:
                    err('공지 %s %s 날짜 이상: %s' % (m.group(1), key, mm.group(1)))
        if vals.get('data-from') and vals.get('data-until') and vals['data-from'] > vals['data-until']:
            err('공지 %s 기간 순서 이상: %s > %s' % (m.group(1), vals['data-from'], vals['data-until']))


# ---------------------------------------------------------------- 4. JSON-LD
def check_jsonld():
    pat = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)
    for rel in HTMLS:
        for m in pat.finditer(read(rel)):
            try:
                data = json.loads(m.group(1))
            except ValueError as e:
                err('JSON-LD 파싱 실패: %s (%s)' % (rel, e))
                continue
            nodes = data if isinstance(data, list) else [data]
            graph_children = set()
            for node in nodes:
                if isinstance(node, dict) and '@graph' in node:
                    if '@context' not in node:
                        warnings.append('JSON-LD에 @context 없음: %s' % rel)
                    graph_children.update(id(c) for c in node['@graph'])
                    nodes = nodes + list(node['@graph'])
                    continue
                if not isinstance(node, dict) or '@type' not in node:
                    err('JSON-LD에 @type 없음: %s' % rel)
                if isinstance(node, dict) and '@context' not in node and id(node) not in graph_children:
                    warnings.append('JSON-LD에 @context 없음: %s' % rel)


# ---------------------------------------------------------------- 5. i18n 패리티
def split_dict_keys(slug):
    src = read('assets/i18n-dict-%s.js' % slug)
    m = re.search(r'Object\.assign\(window\.OMG_I18N_DICT \|\| \{\}, (\{.*\})\);\s*$', src, re.S)
    if not m:
        err('분리 사전 파싱 실패: %s' % slug)
        return set(), {}
    table = list(json.loads(m.group(1)).values())[0]
    return set(table), table


def source_dict_keys():
    """원본 a/b의 언어별 키 집합(줄 시작 키 패턴으로 추출, 코드 실행 없음)."""
    out = {}
    for name in ('i18n-dict-a.js', 'i18n-dict-b.js'):
        lang = None
        for line in read('assets/' + name).splitlines():
            m = re.match(r"\s{2}'?([A-Za-z-]+)'?: \{", line)
            if m:
                lang = m.group(1)
                out.setdefault(lang, set())
                continue
            m = re.match(r"\s+'([^']+)':", line)
            if m and lang:
                if m.group(1) in out[lang]:
                    err('사전 원본 중복 키: %s %s' % (lang, m.group(1)))
                out[lang].add(m.group(1))
    return out


def check_i18n():
    slug = {'en': 'en', 'ja': 'ja', 'zh-TW': 'zh-tw', 'es': 'es', 'pt': 'pt', 'ar': 'ar'}
    split = {}
    tables = {}
    for lang, s in slug.items():
        split[lang], tables[lang] = split_dict_keys(s)
    source = source_dict_keys()
    base = split['en']
    for lang in slug:
        if split[lang] != base:
            err('i18n 키 패리티(%s): en에만 %s / %s에만 %s'
                % (lang, sorted(base - split[lang])[:5], lang, sorted(split[lang] - base)[:5]))
        if source.get(lang, set()) != split[lang]:
            err('사전 원본-분리본 키 불일치(%s): 원본에만 %s / 분리본에만 %s'
                % (lang, sorted(source.get(lang, set()) - split[lang])[:5],
                   sorted(split[lang] - source.get(lang, set()))[:5]))
    used = set()
    for rel in HTMLS:
        if rel.startswith('studio/'):
            continue  # 스튜디오는 자체 사전
        used |= set(re.findall(r'data-i18n(?:-[a-z-]+)?="([^"]+)"', read(rel)))
    missing = sorted(used - base)
    if missing:
        err('HTML data-i18n 키가 영어 사전에 없음: %s' % missing[:10])


# ---------------------------------------------------------------- 6. 메타 파일
def check_meta():
    for name in sorted(os.listdir(ROOT)):
        if not (name.startswith('manifest') and name.endswith('.webmanifest')):
            continue
        try:
            m = json.loads(read(name))
        except ValueError as e:
            err('매니페스트 파싱 실패: %s (%s)' % (name, e))
            continue
        for field in ('name', 'start_url', 'display', 'icons', 'lang', 'dir'):
            if field not in m:
                err('매니페스트 필드 없음: %s %s' % (name, field))
        if m.get('lang') == 'ar' and m.get('dir') != 'rtl':
            err('아랍어 매니페스트 dir가 rtl이 아님: %s' % name)
        for icon in m.get('icons', []):
            target = resolve_ref(name, icon.get('src', ''))
            if target and not os.path.isfile(os.path.join(ROOT, target)):
                err('매니페스트 아이콘 없음: %s -> %s' % (name, icon.get('src')))
    # sitemap
    try:
        tree = ET.parse(os.path.join(ROOT, 'sitemap.xml'))
    except ET.ParseError as e:
        err('sitemap.xml 파싱 실패: %s' % e)
        tree = None
    if tree is not None:
        ns = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
        locs = [el.text for el in tree.getroot().findall('.//s:loc', ns)]
        if len(locs) != len(set(locs)):
            err('sitemap loc 중복')
        for loc in locs:
            target = resolve_ref('sitemap.xml', loc)
            if target is None:
                err('sitemap loc가 사이트 주소가 아님: %s' % loc)
                continue
            full = os.path.join(ROOT, target)
            if not (os.path.isfile(full) or os.path.isfile(os.path.join(full, 'index.html'))):
                err('sitemap loc 대상 없음: %s' % loc)
        today = (date.today() + timedelta(days=1)).isoformat()  # 시간대 차이 허용
        for el in tree.getroot().findall('.//s:lastmod', ns):
            if not re.match(r'^\d{4}-\d{2}-\d{2}$', el.text or '') or el.text > today:
                err('sitemap lastmod 이상: %s' % el.text)
    robots = read('robots.txt')
    if 'Sitemap: %s/sitemap.xml' % SITE not in robots:
        err('robots.txt에 Sitemap 줄 없음')

# ---------------------------------------------------------------- 7. 성능 예산
def check_budgets():
    """홈 런웨이 자산 상한. 실측(2026-12-23) 기준 + 여유분. 연출 추가는
    이 상한 안에서만 하고, 상한을 올리려면 docs/operations.md를 먼저 고친다."""
    caps = {
        'assets/runway/home.js': 48 * 1024,
        'assets/runway/runway.mjs': 92 * 1024,
        'assets/runway/home.css': 44 * 1024,
        'assets/runway/vendor/three.slim.min.js': 540 * 1024,
        'assets/runway/vendor/lenis.min.js': 16 * 1024,
    }
    for rel, cap in caps.items():
        size = os.path.getsize(os.path.join(ROOT, rel))
        if size > cap:
            err('성능 예산 초과: %s %d > %d' % (rel, size, cap))
    # 패널 텍스처: 개당 220KB, 모바일 세트 합계 430KB(게임 4종)
    mobile = 0
    for name in sorted(os.listdir(os.path.join(ROOT, 'assets/runway'))):
        if name.endswith('.webp') and not name.startswith('badge-'):
            size = os.path.getsize(os.path.join(ROOT, 'assets/runway', name))
            if size > 220 * 1024:
                err('성능 예산 초과(텍스처): %s %d > %d' % (name, size, 220 * 1024))
            if name.endswith('-m.webp') or name == 'minigames-icon-m.webp':
                mobile += size
    if mobile > 430 * 1024:
        err('성능 예산 초과(모바일 텍스처 합계): %d > %d' % (mobile, 430 * 1024))
    # QR 정본: 사이트 표면 QR은 /assets/img/qr-install*.png만 쓴다(구 pv-site QR 재사용 금지)
    for rel in HTMLS:
        if 'pv-site/assets/img/qr-' in read(rel):
            err('구 QR 참조 잔존: %s' % rel)


def main():
    check_hashes()
    check_links()
    check_notices()
    check_jsonld()
    check_i18n()
    check_meta()
    check_budgets()
    for w in warnings:
        print('WARN  ' + w)
    if errors:
        for e in errors:
            print('ERROR ' + e)
        print('%d건 실패' % len(errors))
        return 1
    print('ok (해시 체인·내부 링크·공지 4면·기간·JSON-LD·i18n 패리티·메타·성능 예산)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
