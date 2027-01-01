import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const snapshot = JSON.parse(fs.readFileSync('src/data/public-snapshot.json', 'utf8'));
const compile = file => ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
test('recovery export contains published articles and only public settings', () => {
  assert.equal(snapshot.articles.length, 162);
  const slugs = new Set(snapshot.articles.map(a => a.slug));
  assert.equal(slugs.size, snapshot.articles.length);
  for (const article of snapshot.articles) assert.equal(article.status, 'published');
  const allowed = new Set(['homepage_settings','site_config','feed_settings','upcoming_settings','instagram_feed','article_image_overrides','article_tags']);
  for (const key of Object.keys(snapshot.settings)) assert.ok(allowed.has(key) || (key.startsWith('article_seo:') && slugs.has(key.slice(12))));
  for (const key of ['article_image_overrides','article_tags']) for (const slug of Object.keys(snapshot.settings[key])) assert.ok(slugs.has(slug));
});
test('published route preflight works without touching the database in recovery mode', async () => {
  const exports = {};
  vm.runInNewContext(compile('src/lib/article-exists.ts'), { exports, require: name => name === '@/lib/public-snapshot' ? { publicSnapshotEnabled: true, snapshotArticles: snapshot.articles } : name === '@/lib/supabase/server' ? { createSupabaseAdminClient() { throw Error('Database must not be queried'); } } : {} });
  assert.equal(await exports.publishedArticleExists(snapshot.articles[0].slug), true);
  assert.equal(await exports.publishedArticleExists('unpublished-test'), false);
});
test('recovery public reads retain query validation and writes retain the database guard', async () => {
  let limits = 0;
  class SubmissionError extends Error {}
  const exports = {};
  vm.runInNewContext(compile('src/lib/security/public-api.ts'), { exports, URL, process: {env:{NODE_ENV:'production'}}, require: name => name === '@/lib/public-snapshot' ? { publicSnapshotEnabled:true } : name === '@/lib/security/submissions' ? { SubmissionError, limitSubmission: async () => { limits++; }, submissionFailure: () => 'denied' } : {} });
  assert.equal(await exports.publicApiGuard(new Request('https://example.com/api/public-articles?view=cards'), ['view']), null);
  assert.equal(limits, 0);
  assert.equal(await exports.publicApiGuard(new Request('https://example.com/api/public-articles?bad=1'), ['view']), 'denied');
  await exports.publicApiGuard(new Request('https://example.com/api/feeds/heartbeat'), [], 'heartbeat');
  assert.equal(limits, 1);
});
