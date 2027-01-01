import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
function load(file, dependencies = {}) {
  const exports = {};
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  vm.runInNewContext(source, { exports, require: name => dependencies[name] ?? require(name) });
  return exports;
}
const rich = load('src/lib/article-rich-text.ts');
const interviews = load('src/lib/article-interview.ts', { './article-rich-text': rich });
const articles = load('src/lib/articles.ts');

test('interview status survives published record → body-free listing → sorted card', async () => {
  const base = { primary_category: 'Music', secondary_categories: [], summary: 'Summary', intro: 'Intro', image: '/cover.jpg', hero_media_type: 'image', hero_media_src: '/cover.jpg', bottom_media_type: 'none', status: 'published', date_label: '07/12/2026', created_at: '', updated_at: '' };
  const rows = [
    { ...base, slug: 'interview', title: 'With interview', body: interviews.composeArticleInterview('<p>Story</p>', { enabled: true, items: [{ question: 'Your sound?', answer: 'My answer.' }] }) },
    { ...base, slug: 'news', title: 'Regular news', body: '<p>This article mentions an interview but has no Q&A.</p>' },
    { ...base, slug: 'reina-khoury-debut-album-reina-interview', title: 'Reina interview', body: '<p>Original Reina interview.</p>' },
    { ...base, slug: 'oddity-beyond-the-decks', title: 'Oddity interview', body: '<p>Original Oddity interview.</p>' },
    { ...base, slug: 'another-interview-news', title: 'News about an interview', body: '<p>Ordinary news.</p>' },
  ];
  const client = { from() { return { select() { return { eq() { return { async order() { return { data: rows, error: null }; } }; } }; } }; } };
  const api = load('src/lib/public-articles.ts', {
    '@/lib/public-snapshot': { publicSnapshotEnabled: false },
    'server-only': {}, react: { cache: fn => fn }, '@/lib/articles': articles,
    '@/lib/article-rich-text': rich, '@/lib/article-interview': interviews,
    '@/lib/supabase/server': { createSupabaseAdminClient: () => client, getArticleImageOverrides: async () => ({}), getArticleTags: async () => ({}) },
  });
  const listing = await api.getPublicListingArticles('music');
  assert.equal(listing[0].hasInterview, true);
  assert.equal(listing[1].hasInterview, false);
  assert.equal(listing[0].body.length, 0);
  assert.equal(listing[0].bodyHtml, undefined);
  const cards = articles.getSortedArticleCardsFromRecords(listing);
  assert.equal(cards.find(card => card.slug === 'interview').hasInterview, true);
  assert.equal(cards.find(card => card.slug === 'news').hasInterview, false);
  assert.equal(articles.getArticleCardsFromRecords(listing)[0].hasInterview, true);
  for (const slug of ['reina-khoury-debut-album-reina-interview', 'oddity-beyond-the-decks']) {
    assert.equal(listing.find(article => article.slug === slug).hasInterview, true);
    assert.equal(cards.find(card => card.slug === slug).hasInterview, true);
  }
  assert.equal(cards.find(card => card.slug === 'another-interview-news').hasInterview, false);
});

test('only interview cards expose the format label, without adding another link', () => {
  const { default: Badge } = load('src/components/article/ArticleInterviewBadge.tsx');
  assert.equal(renderToStaticMarkup(React.createElement(Badge, { hasInterview: false })), '');
  assert.equal(renderToStaticMarkup(React.createElement(Badge)), '');
  const html = renderToStaticMarkup(React.createElement(Badge, { hasInterview: true }));
  assert.match(html, />Interview<\/span>/);
  assert.doesNotMatch(html, /<a |<button /);
});
