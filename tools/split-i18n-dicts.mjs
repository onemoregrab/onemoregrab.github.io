// i18n-dict-a/b.js(원본, build_i18n_pages.py가 읽음)에서 언어별 런타임 사전을 만든다.
// 하위 페이지는 현재 언어 사전 하나만 지연 로드한다(한국어는 사전 없음).
// 사전 내용을 고치면 이 스크립트를 다시 실행할 것: node tools/split-i18n-dicts.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.window = {};
for (const name of ['i18n-dict-a.js', 'i18n-dict-b.js']) {
  eval(readFileSync(join(root, 'assets', name), 'utf8'));
}
const D = window.OMG_I18N_DICT;
const slug = { en: 'en', ja: 'ja', 'zh-TW': 'zh-tw', es: 'es', pt: 'pt', ar: 'ar' };
for (const [lang, file] of Object.entries(slug)) {
  if (!D[lang]) throw new Error('missing dict: ' + lang);
  const body =
    `// ${lang} 사전 (i18n-dict-a/b.js에서 분리 생성 — 직접 고치지 말고 원본을 고친 뒤 tools/split-i18n-dicts.mjs 실행)\n` +
    `window.OMG_I18N_DICT = Object.assign(window.OMG_I18N_DICT || {}, ${JSON.stringify({ [lang]: D[lang] })});\n`;
  writeFileSync(join(root, 'assets', `i18n-dict-${file}.js`), body);
  console.log(file, Object.keys(D[lang]).length, 'keys', body.length, 'bytes');
}
