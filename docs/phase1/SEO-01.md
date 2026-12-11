# SEO-01: canonical www host

Use the existing shared getSiteUrl/toAbsoluteUrl helpers for metadataBase, OpenGraph, JSON-LD and sitemaps. Default and legacy apex environment values normalize to https://www.themainstagent.com; no infrastructure redirect changed. Remove robots Host directive. The security submission origin allowlist intentionally continues accepting apex requests (not a canonical output).

Validation: existing SEO/news-sitemap tests; production HTTP canonical checks on /, /music, /radio and article; all sitemap locs must use www. Dashboard follow-up: set NEXT_PUBLIC_SITE_URL=https://www.themainstagent.com and confirm apex redirects in one 308. No dashboard settings changed.
