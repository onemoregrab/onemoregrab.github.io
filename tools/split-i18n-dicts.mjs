// i18n-dict-a/b.js(원본, build_i18n_pages.py가 읽음)에서 언어별 런타임 사전을 만든다.
// 하위 페이지는 현재 언어 사전 하나만 지연 로드한다(한국어는 사전 없음).
// 사전 내용을 고치면 이 스크립트를 다시 실행할 것: node tools/split-i18n-dicts.mjs
// 분리본이 원본과 어긋났는지만 확인할 때: node tools/split-i18n-dicts.mjs --check
// 원본은 eval 없이 객체 리터럴만 읽는 안전 파서로 파싱한다(코드 실행 없음).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');

// --- JS 객체 리터럴 최소 파서 (문자열·숫자·불리언·null·배열·객체만 허용) ---
function parseLiteral(src, file) {
  let i = 0;
  const err = (msg) => new Error(`${file}: ${msg} (at ${i}: ${JSON.stringify(src.slice(Math.max(0, i - 40), i + 40))})`);
  function ws() {
    for (;;) {
      const c = src[i];
      if (c === ' ' || c === '\t' || c === '\r' || c === '\n') i++;
      else if (src.startsWith('//', i)) { const j = src.indexOf('\n', i); i = j < 0 ? src.length : j + 1; }
      else if (src.startsWith('/*', i)) { const j = src.indexOf('*/', i + 2); if (j < 0) throw err('unterminated comment'); i = j + 2; }
      else return;
    }
  }
  function string() {
    const q = src[i];
    if (q !== "'" && q !== '"') throw err('string expected');
    i++;
    let out = '';
    while (i < src.length) {
      const c = src[i];
      if (c === '\\') {
        const n = src[i + 1];
        i += 2;
        if (n === 'n') out += '\n';
        else if (n === 't') out += '\t';
        else if (n === 'r') out += '\r';
        else if (n === 'b') out += '\b';
        else if (n === 'f') out += '\f';
        else if (n === 'v') out += '\v';
        else if (n === '0') out += '\0';
        else if (n === '\n') { /* 줄 잇기 */ }
        else if (n === 'u') {
          if (src[i] === '{') {
            const j = src.indexOf('}', i);
            if (j < 0) throw err('bad \\u escape');
            out += String.fromCodePoint(parseInt(src.slice(i + 1, j), 16));
            i = j + 1;
          } else {
            out += String.fromCharCode(parseInt(src.slice(i, i + 4), 16));
            i += 4;
          }
        } else if (n === 'x') {
          out += String.fromCharCode(parseInt(src.slice(i, i + 2), 16));
          i += 2;
        } else out += n;
      } else if (c === q) {
        i++;
        return out;
      } else if (c === '\n') {
        throw err('unterminated string');
      } else {
        out += c;
        i++;
      }
    }
    throw err('unterminated string');
  }
  function key() {
    ws();
    if (src[i] === "'" || src[i] === '"') return string();
    const m = /^[A-Za-z0-9_$]+/.exec(src.slice(i));
    if (!m) throw err('key expected');
    i += m[0].length;
    return m[0];
  }
  function value() {
    ws();
    const c = src[i];
    if (c === '{') return object();
    if (c === '[') return array();
    if (c === "'" || c === '"') return string();
    const m = /^(true|false|null|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(src.slice(i));
    if (!m) throw err('value expected (only literals are allowed)');
    i += m[0].length;
    if (m[0] === 'true') return true;
    if (m[0] === 'false') return false;
    if (m[0] === 'null') return null;
    return Number(m[0]);
  }
  function array() {
    i++; // [
    const out = [];
    for (;;) {
      ws();
      if (src[i] === ']') { i++; return out; }
      out.push(value());
      ws();
      if (src[i] === ',') i++;
      else if (src[i] !== ']') throw err(', or ] expected');
    }
  }
  function object() {
    i++; // {
    const out = {};
    for (;;) {
      ws();
      if (src[i] === '}') { i++; return out; }
      const k = key();
      if (Object.prototype.hasOwnProperty.call(out, k)) throw err('duplicate key: ' + k);
      ws();
      if (src[i] !== ':') throw err(': expected');
      i++;
      out[k] = value();
      ws();
      if (src[i] === ',') i++;
      else if (src[i] !== '}') throw err(', or } expected');
    }
  }
  return {
    // Object.assign(window.OMG_I18N_DICT || {}, { ... }) 의 두 번째 인자만 읽는다
    dictObject() {
      const m = /Object\.assign\([^,]*,\s*\{/.exec(src);
      if (!m) throw err('dictionary object not found');
      i = m.index + m[0].length - 1;
      return object();
    },
  };
}

const D = {};
for (const name of ['i18n-dict-a.js', 'i18n-dict-b.js']) {
  const part = parseLiteral(readFileSync(join(root, 'assets', name), 'utf8'), name).dictObject();
  for (const [lang, table] of Object.entries(part)) {
    if (D[lang]) throw new Error(`duplicate language across dict files: ${lang}`);
    D[lang] = table;
  }
}
const slug = { en: 'en', ja: 'ja', 'zh-TW': 'zh-tw', es: 'es', pt: 'pt', ar: 'ar' };
let bad = 0;
for (const [lang, file] of Object.entries(slug)) {
  if (!D[lang]) throw new Error('missing dict: ' + lang);
  const body =
    `// ${lang} 사전 (i18n-dict-a/b.js에서 분리 생성 — 직접 고치지 말고 원본을 고친 뒤 tools/split-i18n-dicts.mjs 실행)\n` +
    `window.OMG_I18N_DICT = Object.assign(window.OMG_I18N_DICT || {}, ${JSON.stringify({ [lang]: D[lang] })});\n`;
  const out = join(root, 'assets', `i18n-dict-${file}.js`);
  if (check) {
    if (!existsSync(out) || readFileSync(out, 'utf8') !== body) {
      console.log('STALE   ' + out);
      bad++;
    } else {
      console.log('ok      ' + out);
    }
    continue;
  }
  writeFileSync(out, body);
  console.log(file, Object.keys(D[lang]).length, 'keys', body.length, 'bytes');
}
if (check) {
  console.log(bad ? `${bad} 파일이 원본과 다릅니다: node tools/split-i18n-dicts.mjs 실행 후 해시 동반 갱신` : 'ok');
  process.exit(bad ? 1 : 0);
}
