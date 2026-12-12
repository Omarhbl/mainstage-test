# SEO-02: real article 404 responses

The page already called notFound; generateMetadata instead returned an "Article not found" title. It now also calls notFound. Disable streaming metadata using the documented htmlLimitedBots: /.*/ option so metadata completes before headers commit, including normal browsers. Tradeoff: metadata lookup may increase time to first byte; correct status is prioritized.

Other dynamic routes are authenticated backoffice/partner routes; no public events/people slug detail routes exist. Existing notFound checks remain.

Validation: production build; GET a nonexistent article with curl and a browser User-Agent must return 404; a known article must return 200. No database or infrastructure changes.

Integration finding: blocking metadata alone still allowed the async root layout to stream a 200. The request proxy now preflights a single published slug before rendering. Missing articles get a small 404 page; lookup failures get 503, never a false 404. No bodies or private/draft rows are queried. Explicit article/backoffice matchers cover slugs with dots as well as extensionless routes. Unit tests exercise true/false/error outcomes and the published-only filter.
