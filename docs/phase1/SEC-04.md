# SEC-04: response headers and report-only CSP

Disable powered-by, deny camera/microphone/geolocation/payment, add same-origin COOP. Code search found password-based login and no OAuth popup/window.open dependency. HSTS is unchanged (no includeSubDomains/preload).

Proxy issues a random nonce per HTML request and forwards it in request headers for Next.js script tagging and JSON-LD. Existing enforced CSP stays unchanged. Report-only policy adds default/script/style/font/media/connect/frame restrictions; API/static requests bypass nonce generation so public edge caches remain usable. HTML becomes dynamically rendered to ensure nonce and HTML match; this is an intentional nonce cost, not ISR for HTML.

Scripts: self, nonce, strict-dynamic, Google Tag Manager. Connect: self, Supabase subdomains, GA regional subdomains, Tag Manager, AzuraCast. Frames: YouTube, youtube-nocookie, Spotify, Cloudflare Turnstile. Media: self, blob, AzuraCast, Cloudinary. Images intentionally permit HTTPS plus self/data/blob because article/event artwork comes from multiple CMS/external sources (Cloudinary, Unsplash, Spotify CDNs, YouTube, ticketing/CDN/S3, movie/media publisher hosts). Restricting images to the brief's four hosts would report valid existing content; script and connect restrictions remain specific. Development permits unsafe-eval for webpack; production does not.

Validation: proxy tests, production headers (no powered-by; Permissions-Policy, COOP and report-only present), matching nonces on scripts; browser console inspection on homepage/music/radio/article. Review report-only warnings before future CSP enforcement. No dashboard changes.
