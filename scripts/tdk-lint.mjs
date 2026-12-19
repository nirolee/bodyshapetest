#!/usr/bin/env node
// 檢查正式構建後的 HTML。長度是本站編輯預算，搜尋引擎可自行改寫摘要。
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { parse } from 'parse5';

const dist = 'dist';
const read = (path) => readFileSync(path, 'utf8');
if (!existsSync(join(dist, 'index.html'))) throw Error('找不到 dist，請先執行 npm run build');
const base = read('src/lib/site-config.ts').match(/export const SITE_URL\s*=\s*['"]([^'"]+)['"]/)[1];
const weighted = (text) => [...text].reduce((n, ch) => n + (/[぀-ヿ㐀-鿿＀-￯]/.test(ch) ? 2 : 1), 0);
const pages = new Map(),
  problems = [];
let count = 0,
  schemas = 0;
function files(folder) {
  return readdirSync(folder).flatMap((f) => {
    const path = join(folder, f);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}
function content(node) {
  return node.nodeName === '#text' ? node.value : (node.childNodes || []).map(content).join('');
}
function find(node, tags = {}) {
  if (node.tagName) {
    const attrs = Object.fromEntries(node.attrs.map(({ name, value }) => [name, value]));
    (tags[node.tagName] ??= []).push({ attrs, node });
  }
  for (const child of node.childNodes || []) find(child, tags);
  return tags;
}
const error = (path, reason) => problems.push(path + ' · ' + reason);
const titles = new Map(),
  descs = new Map();
const entries = files(dist);
for (const f of entries.filter((f) => f.endsWith('.html'))) {
  const path =
    '/' +
    relative(dist, f)
      .split(sep)
      .join('/')
      .replace(/index\.html$/, '');
  const tags = find(parse(read(f)));
  const meta = (key) => tags.meta?.filter((x) => x.attrs.name === key || x.attrs.property === key) || [];
  const value = (key) => meta(key)[0]?.attrs.content?.trim() || '';
  const title = tags.title?.length === 1 ? content(tags.title[0].node).trim() : '';
  const desc = meta('description').length === 1 ? value('description') : '';
  const canonical = tags.link?.filter((x) => x.attrs.rel === 'canonical') || [];
  const robots = value('robots');
  const noindex = /\bnoindex\b/i.test(robots);
  const lang = tags.html[0]?.attrs.lang;
  count++;
  for (const [text, key, limit, seen] of [
    [title, 'title', 60, titles],
    [desc, 'description', 155, descs],
  ]) {
    if (!text || weighted(text) > limit) error(path, key + ' 長度 ' + weighted(text) + '，目標 1–' + limit);
    if (seen.has(text)) error(path, key + ' 與 ' + seen.get(text) + ' 重複');
    seen.set(text, path);
    if (/\$\{|undefined|\[object Object\]|face rating test|臉部分析/i.test(text))
      error(path, key + ' 含殘留模板內容');
  }
  if (value('og:title') !== title || value('og:description') !== desc) error(path, 'Open Graph 與頁首資料不一致');
  if (path === '/404.html') {
    if (!noindex) error(path, '錯誤頁應禁止索引');
    continue;
  }
  if (!path.endsWith('/')) error(path, '非預期的頁面路徑');
  if (lang !== (path.startsWith('/zh/') ? 'zh-Hant' : 'en')) error(path, '語言與路徑不一致');
  if (canonical.length !== 1 || canonical[0]?.attrs.href !== base + path || value('og:url') !== base + path)
    error(path, 'canonical 或 og:url 不一致');
  if (tags.h1?.length !== 1 || !content(tags.h1[0].node).trim()) error(path, '需要一個有效 H1');
  if (noindex !== /^\/(zh\/)?(privacy|terms)\/$/.test(path)) error(path, '意外的索引設定');
  const alt = tags.link
    .filter((x) => x.attrs.rel === 'alternate' && x.attrs.hreflang)
    .map((x) => [x.attrs.hreflang, x.attrs.href]);
  const ids = Object.values(tags)
    .flat()
    .map((x) => x.attrs.id)
    .filter(Boolean);
  if (new Set(ids).size !== ids.length) error(path, 'HTML id 重複');
  const refs = (tags.a || []).map((a) => a.attrs.href).filter((h) => h && /^[#\/]/.test(h));
  for (const { attrs, node } of tags.script || []) {
    if (attrs.type !== 'application/ld+json') continue;
    const obj = JSON.parse(content(node));
    schemas++;
    if (!obj['@type'] || obj['@context'] !== 'https://schema.org') error(path, '結構化資料缺少類型或語境');
    if (obj['@type'] === 'WebApplication' && obj.url !== base + path) error(path, '工具網址錯誤');
  }
  pages.set(path, { alt, ids, noindex, refs });
}
const expected = new Set();
for (const [path, { noindex, alt, refs }] of pages) {
  const en = path.replace(/^\/zh\//, '/'),
    zh = '/zh' + en;
  if (!noindex) {
    expected.add(base + path);
    const hreflang = Object.fromEntries(alt);
    if (
      alt.length !== 3 ||
      hreflang.en !== base + en ||
      hreflang['zh-Hant'] !== base + zh ||
      hreflang['x-default'] !== base + en ||
      !pages.has(en) ||
      !pages.has(zh)
    )
      error(path, '雙語 alternate 或 x-default 缺失');
  }
  for (const ref of refs) {
    const url = new URL(ref, base + path);
    if (!url.hash || url.origin !== base) continue;
    const page = pages.get(url.pathname);
    if (!page || !page.ids.includes(decodeURIComponent(url.hash.slice(1)))) error(path, '無效的錨點 ' + ref);
  }
}
const locations = (xml) => [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
const siteMaps = locations(read(join(dist, 'sitemap-index.xml')));
const listed = [];
for (const url of siteMaps) {
  const p = new URL(url);
  if (p.origin !== base || !/^\/sitemap-\d+\.xml$/.test(p.pathname)) throw Error('意外的 Sitemap 網址');
  listed.push(...locations(read(join(dist, p.pathname.slice(1)))));
}
if (new Set(listed).size !== listed.length) error('Sitemap', '網址重複');
for (const url of expected) if (!listed.includes(url)) error('Sitemap', '遺漏 ' + url);
for (const url of listed) if (!expected.has(url)) error('Sitemap', '多出 ' + url);
if (!read(join(dist, 'robots.txt')).includes('Sitemap: ' + base + '/sitemap-index.xml'))
  error('robots.txt', '未列出正確的 Sitemap');
if (problems.length) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
}
console.log(
  count +
    ' 個 HTML 頁面，' +
    expected.size +
    ' 個可索引網址，' +
    schemas +
    ' 筆 JSON-LD，' +
    problems.length +
    ' 個問題',
);
