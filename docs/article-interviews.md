# Article interviews

In **Backoffice → Articles**, create or edit an article as usual. Write the intro and article text, then enable **Add interview section** underneath the body editor.

Each entry has separate question and answer fields. Answers support line breaks and multiple paragraphs. Use the arrows to change the order, **Add a question** to extend the interview, and **Undo** after removing a question. Preview shows the article text first, then the interview in the approved plain Q&A style. Save using the existing publishing controls.

Turning the section off removes it from the saved article. Questions remain in the current editor until the article is saved or the page is left. Browser draft recovery includes the interview, including its enabled state and question order. Older recovery copies still work.

## Storage and validation

The server validates the `interview` JSON form field and stores the result atomically with the existing sanitized `body` column. No database migration or separate save is required. A top-level `div.article-interview` contains ordered `div.article-interview-item` entries with a question `h3` and answer paragraphs. `splitArticleInterview` separates these from article prose when reopening the editor or rendering the article.

Questions and answers are escaped as text, not trusted HTML. Empty entries are ignored; partially completed entries or an enabled interview with no completed entries prevent saving. Limits: 100 questions, 2,000 characters per question, 50,000 per answer, and 1,000,000 characters for the JSON field. Ordinary articles do not need this field, and older clients preserve an existing interview if they submit its full body without a separate field.

Tests: `node --test scripts/article-interview.test.mjs scripts/article-drafts.test.mjs scripts/article-seo-settings.test.mjs scripts/security.test.mjs`.

## Earlier interviews

The Reina Khoury debut-album interview (`reina-khoury-debut-album-reina-interview`) and Oddity interview (`oddity-beyond-the-decks`) use the same card label via the explicit legacy list in `src/lib/public-articles.ts`. Their existing article text and formatting are preserved. New interviews are labelled automatically from their structured Q&A section.
