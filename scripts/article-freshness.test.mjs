import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const compile = file => ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const flush = () => new Promise(resolve => setImmediate(resolve));

function mount(initial = [{ slug: 'old', title: 'Older story' }]) {
  let articles = initial;
  let effect;
  const listeners = new Map();
  const intervals = new Map();
  const timeouts = new Map();
  const requests = [];
  let id = 0;
  const events = prefix => ({
    addEventListener(name, handler) { listeners.set(prefix + name, handler); },
    removeEventListener(name) { listeners.delete(prefix + name); },
  });
  const document = { visibilityState: 'visible', ...events('document:') };
  const window = {
    ...events('window:'),
    setInterval(callback, ms) { const key = ++id; intervals.set(key, { callback, ms }); return key; },
    clearInterval(key) { intervals.delete(key); },
    setTimeout(callback) { const key = ++id; timeouts.set(key, callback); return key; },
    clearTimeout(key) { timeouts.delete(key); },
  };
  const exports = {};
  vm.runInNewContext(compile('src/lib/use-public-articles.ts'), {
    exports, document, window, AbortController,
    require(name) {
      if (name === 'react') return { useState: () => [articles, value => { articles = value; }], useMemo: fn => fn(), useEffect: fn => { effect = fn; } };
      if (name === '@/lib/article-list') return { articleListRecord: item => item };
      if (name === '@/lib/articles') return { getSortedArticleCardsFromRecords: value => value };
      throw Error(name);
    },
    fetch(url, options) {
      return new Promise((resolve, reject) => {
        requests.push({ url, options, resolve: data => resolve({ ok: true, json: async () => data }), reject });
        options.signal.addEventListener('abort', () => reject(Error('aborted')), { once: true });
      });
    },
  });
  exports.usePublicArticles(initial);
  const unmount = effect();
  return { requests, intervals, timeouts, listeners, document, unmount, articles: () => articles, event: name => listeners.get(name)?.(), tick: () => [...intervals.values()][0].callback() };
}

test('server-provided homepage stories are refreshed immediately and every 30 seconds', async () => {
  const app = mount();
  assert.equal(app.articles()[0].slug, 'old');
  assert.equal(app.requests.length, 1);
  assert.equal(app.requests[0].url, '/api/public-articles?view=cards&limit=48');
  assert.equal(app.requests[0].options.cache, 'default');
  app.requests[0].resolve({ articles: [{ slug: 'new', title: 'New publication' }] });
  await flush();
  assert.equal(app.articles()[0].slug, 'new');
  assert.equal([...app.intervals.values()][0].ms, 30_000);
  app.tick();
  assert.equal(app.requests.length, 2);
  app.requests[1].resolve({ articles: [{ slug: 'newer', title: 'Another publication' }] });
  await flush();
  assert.equal(app.articles()[0].slug, 'newer');
  app.unmount();
});

test('refreshes on return to the tab and reconnection, skips hidden tabs and overlapping requests', async () => {
  const app = mount();
  app.event('window:focus'); app.tick();
  assert.equal(app.requests.length, 1);
  app.requests[0].resolve({ articles: [{ slug: 'current' }] }); await flush();
  app.document.visibilityState = 'hidden';
  app.tick(); app.event('document:visibilitychange'); app.event('window:focus');
  assert.equal(app.requests.length, 1);
  app.document.visibilityState = 'visible'; app.event('document:visibilitychange');
  assert.equal(app.requests.length, 2);
  app.requests[1].resolve({ articles: [{ slug: 'after-return' }] }); await flush();
  app.event('window:online');
  assert.equal(app.requests.length, 3);
  app.unmount(); await flush();
});

test('retains stories on errors, retries after timeouts and cleans up on leaving the page', async () => {
  const app = mount();
  app.requests[0].reject(Error('offline')); await flush();
  assert.equal(app.articles()[0].slug, 'old');
  app.tick();
  [...app.timeouts.values()][0](); await flush();
  assert.equal(app.requests[1].options.signal.aborted, true);
  app.event('window:focus');
  assert.equal(app.requests.length, 3);
  app.unmount(); await flush();
  assert.equal(app.requests[2].options.signal.aborted, false);
  app.requests[2].resolve({ articles: [{ slug: 'ignored-after-unmount' }] }); await flush();
  assert.equal(app.intervals.size, 0);
  assert.equal(app.listeners.size, 0);
  assert.equal(app.articles()[0].slug, 'old');
});

test('article API exposes fresh compact card data while preserving the original full-data response', async () => {
  const records = [{ title: 'Interview', summary: 'Short card summary', category: 'Music', date: '11/12/2026', image: '/image.jpg', slug: 'interview', hasInterview: true, intro: 'Intro', body: ['Long prose'], bodyHtml: '<p>Long prose</p>', bottomMedia: { src: '/image' }, similarSlugs: ['another'] }];
  const exports = {};
  vm.runInNewContext(compile('src/app/api/public-articles/route.ts'), {
    exports, URL, TextEncoder,
    require(name) {
      if (name === '@/lib/security/public-api') return { publicApiGuard: async () => null };
      if (name === '@/lib/article-list') { const e={}; vm.runInNewContext(compile('src/lib/article-list.ts'), { exports:e }); return e; }
      if (name === 'next/server') return { NextResponse: { json(data, options) { return { data, options }; } } };
      if (name === '@/lib/public-articles') return { getPublicArticles: async () => records };
      throw Error(name);
    },
  });
  const compact = await exports.GET({ url: 'https://example.com/api/public-articles?view=cards' });
  assert.equal(compact.data.articles[0].hasInterview, true);
  assert.equal(compact.data.articles[0].intro, undefined);
  assert.equal(compact.data.articles[0].body, undefined);
  assert.equal(compact.data.articles[0].bodyHtml, undefined);
  assert.equal(compact.options.headers['Cache-Control'], 'public, s-maxage=60, stale-while-revalidate=300');
  const full = await exports.GET({ url: 'https://example.com/api/public-articles' });
  assert.equal(full.data.articles[0].bodyHtml, records[0].bodyHtml);
});
