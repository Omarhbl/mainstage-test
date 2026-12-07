import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import ts from 'typescript';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';

const require = createRequire(import.meta.url);
function load(path, dependencies = {}) {
  const exports = {};
  const output = ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  vm.runInNewContext(output, { exports, require: name => dependencies[name] ?? require(name), FormData, File, console });
  return exports;
}
const rich = load('src/lib/article-rich-text.ts');
const interview = load('src/lib/article-interview.ts', { './article-rich-text': rich });
const { splitArticleInterview: split, composeArticleInterview: compose, parseInterviewField: parse, validateInterview: validate } = interview;
const questions = { enabled: true, items: [
  { question: 'Where did it begin?', answer: 'With a melody.\n\nThen came the words.' },
  { question: 'What comes next?', answer: 'More music & discovery.' },
] };

test('saves and reopens prose and ordered questions together, without duplicate interviews', () => {
  const prose = '<p>Article explaining the release.</p><p><strong>The story</strong> continues.</p>';
  const stored = compose(prose, questions);
  const reopened = split(stored);
  assert.equal(reopened.body, prose);
  assert.equal(JSON.stringify(reopened.interview), JSON.stringify(questions));
  assert.equal(compose(stored, questions), stored);
  assert(stored.indexOf('The story') < stored.indexOf('article-interview'));
});

test('normal articles and images are unchanged; disabling removes only the structured interview', () => {
  const prose = '<p>Ordinary article.</p><figure class="article-inline-image"><img src="https://example.com/image.jpg" alt="Image" /></figure>';
  assert.equal(split(prose).body, prose);
  assert.equal(split(prose).interview.enabled, false);
  assert.equal(compose(compose(prose, questions), { enabled: false, items: questions.items }), rich.sanitizeArticleBodyHtml(prose));
  assert.equal(compose('Plain text.\n\nAnother paragraph.', { enabled: false, items: [] }), '<p>Plain text.</p><p>Another paragraph.</p>');
});

test('question and answer HTML is treated as text and dangerous article markup is sanitized', () => {
  const content = { enabled: true, items: [{ question: '<img src=x onerror=alert(1)>?', answer: '<script>alert(1)</script> & "quoted"\nA second line.' }] };
  const html = compose('<p>Story</p><script>alert(2)</script><img src="javascript:alert(3)" onerror="alert(4)">', content);
  assert(!html.includes('<script>'));
  assert(!html.includes('javascript:'));
  assert(!html.includes('onerror="'));
  assert.equal(JSON.stringify(split(html).interview), JSON.stringify(content));
});

test('does not confuse a nested div or the marker mentioned in prose with a structured interview', () => {
  for (const value of ['<p>About article-interview.</p>', '<div><div class="article-interview">Legacy nested content</div></div>']) {
    assert.equal(split(value).body, value);
    assert.equal(split(value).interview.enabled, false);
  }
});

test('validates server input, catches incomplete interviews and preserves Unicode and paragraph breaks', () => {
  assert.throws(() => parse('{'), /could not be read/);
  assert.throws(() => parse(JSON.stringify({ enabled: true, items: Array(101).fill({}) })), /up to 100/);
  assert.throws(() => parse(JSON.stringify({ enabled: true, items: [{ question: {}, answer: 'x' }] })), /must contain text/);
  assert.throws(() => validate(parse(JSON.stringify({ enabled: true, items: [{ question: 'Question', answer: '' }] }))), /complete both/);
  assert.throws(() => validate({ enabled: true, items: [] }), /at least one/);
  assert.doesNotThrow(() => validate({ enabled: false, items: [] }));
  const value = { enabled: true, items: [{ question: 'شنو الجديد؟ / 새로운 음악?', answer: 'Réponse.\n\n두 번째 문단.' }] };
  assert.equal(JSON.stringify(split(compose('<p>Intro.</p>', parse(JSON.stringify(value)))).interview), JSON.stringify(value));
});

test('recovery retains interviews and still accepts recovery copies created before this feature', () => {
  const drafts = load('src/lib/article-drafts.ts');
  const fields = Object.fromEntries(drafts.DRAFT_FIELDS.map(name => [name, []]));
  fields.interview = [JSON.stringify(questions)];
  const draft = { version: 1, token: '681a5af2-a9d0-4a1c-bb3c-98bf175f9963', savedAt: Date.now(), baseVersion: 'new', fields, files: [] };
  assert.equal(drafts.parseArticleDraft(JSON.stringify(draft)).fields.interview[0], JSON.stringify(questions));
  delete fields.interview;
  assert.equal(drafts.parseArticleDraft(JSON.stringify(draft)).fields.interview.length, 0);
});

test('reader renders all answers accessibly and escapes text instead of executing HTML', () => {
  const { default: Interview } = load('src/components/article/ArticleInterview.tsx');
  const html = renderToStaticMarkup(React.createElement(Interview, { interview: questions }));
  assert.match(html, /aria-label="The interview"/);
  assert.match(html, /<h3[^>]*>Where did it begin\?/);
  assert.match(html, /With a melody\./);
  assert.match(html, /Then came the words\./);
  assert(html.indexOf('Where did it begin') < html.indexOf('What comes next'));
  assert.equal(renderToStaticMarkup(React.createElement(Interview, { interview: { enabled: false, items: questions.items } })), '');
});
