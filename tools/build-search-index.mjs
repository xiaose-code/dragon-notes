#!/usr/bin/env node
/**
 * 从 index.html 抽取全文检索数据，生成 search-index.js。
 *
 * 页面内容有三处来源，这个脚本统一处理：
 *   1. 章节模板里的静态文本（.section / .section-title）
 *   2. v-for 渲染出来的卡片（渲染后才有内容，所以要真跑一遍 Vue）
 *   3. 章节外的游离卡片（例如第四章顶部的真假 T 位）
 *
 * 用法（jsdom 只作为开发依赖，不进仓库）：
 *   npm i -D jsdom
 *   node tools/build-search-index.mjs
 *
 * 产物 search-index.js 需要提交到仓库，站点本身保持零依赖。
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';

const ROOT = process.cwd();
const FILE = path.join(ROOT, 'index.html');
const OUT = path.join(ROOT, 'search-index.js');

const PAGES = ['home', 'chapter1', 'chapter2', 'chapter3', 'chapter4', 'chapter5', 'chapter6', 'chapter7'];
const LABELS = {
  home: '文档首页',
  chapter1: '第一章',
  chapter2: '第二章',
  chapter3: '第三章',
  chapter4: '第四章',
  chapter5: '第五章',
  chapter6: '第六章',
  chapter7: '第七章'
};

const clean = (s) => s.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const virtualConsole = new VirtualConsole();

async function open(page) {
  const dom = await JSDOM.fromFile(FILE, {
    runScripts: 'dangerously',
    resources: 'usable',
    pretendToBeVisual: true,
    virtualConsole,
    url: pathToFileURL(FILE).href + '#/' + page,
    beforeParse(window) {
      window.scrollTo = () => {};
    }
  });
  await wait(900);
  return dom;
}

function sectionChunk(section, page, suffix) {
  const head = section.querySelector('.section-title');
  let title = '';
  if (head) {
    const clone = head.cloneNode(true);
    clone.querySelectorAll('.s-icon, .section-num').forEach((n) => n.remove());
    title = clean(clone.textContent);
    const num = head.querySelector('.section-num');
    if (num) title = clean(num.textContent) + ' ' + title;
  }
  const text = clean(section.textContent);
  if (text.length < 10) return null;
  if (suffix) title = title ? `${title} · ${suffix}` : suffix;
  return { page, chapter: LABELS[page], title, text };
}

function collect(doc, page, out) {
  const main = doc.querySelector('main');
  if (!main) return;

  for (const section of main.querySelectorAll('.section')) {
    const chunk = sectionChunk(section, page);
    if (chunk) out.push(chunk);
  }

  // 章节外、不属于任何 section 的卡片
  for (const card of main.querySelectorAll('.card')) {
    if (card.closest('.section')) continue;
    const text = clean(card.textContent);
    if (text.length < 10) continue;
    const titleNode = card.querySelector('.card-title');
    out.push({
      page,
      chapter: LABELS[page],
      title: titleNode ? clean(titleNode.textContent) : LABELS[page],
      text
    });
  }

  if (page === 'home') {
    out.push({
      page,
      chapter: LABELS.home,
      title: '文档首页 · 核心心法',
      text: clean(main.textContent).slice(0, 1200)
    });
  }
}

const entries = [];

for (const page of PAGES) {
  const dom = await open(page);
  const doc = dom.window.document;

  collect(doc, page, entries);

  // 第一章的止盈方法论用 tab 切换，未激活的 tab 不在 DOM 里，需要逐个点开抽取
  if (page === 'chapter1') {
    const tabs = doc.querySelectorAll('.tab-btn');
    const tabNames = ['冲高型止盈', '震荡型止盈', '四方体止盈'];
    for (let i = 1; i < tabs.length; i += 1) {
      tabs[i].dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
      await wait(300);
      const panel = doc.querySelector('.tabs');
      const section = panel && panel.closest('.section');
      if (!section) continue;
      const chunk = sectionChunk(section, page, tabNames[i]);
      if (chunk) entries.push(chunk);
    }
  }

  dom.window.close();
}

// 去重（同一标题同一正文只保留一条）
const seen = new Set();
const unique = entries.filter((e) => {
  const key = e.page + '|' + e.title + '|' + e.text.slice(0, 80);
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});

const payload = '/* 由 tools/build-search-index.mjs 自动生成，请勿手改 */\n' +
  'window.SEARCH_INDEX = ' + JSON.stringify(unique) + ';\n';

fs.writeFileSync(OUT, payload, 'utf8');
console.log(`index.html -> search-index.js: ${unique.length} chunks, ${(payload.length / 1024).toFixed(1)} KB`);