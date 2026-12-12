# SEO-02: real article 404 responses

The page already called notFound; generateMetadata instead returned an "Article not found" title. It now also calls notFound. Disable streaming metadata using the documented htmlLimitedBots: /.*/ option so metadata completes before headers commit, including normal browsers. Tradeoff: metadata lookup may increase time to first byte; correct status is prioritized.

Other dynamic routes are authenticated backoffice/partner routes; no public events/people slug detail routes exist. Existing notFound checks remain.

Validation: production build; GET a nonexistent article with curl and a browser User-Agent must return 404; a known article must return 200. No database or infrastructure changes.
