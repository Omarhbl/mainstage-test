# SEC-02: private server-side sessions

Depends on SEC-03. Both team and Backstage partner authentication already use server actions and @supabase/ssr; no browser Supabase auth client exists. The brief's reader-client assumption is corrected: client scope belongs to Backstage partner accounts.

Set HttpOnly, Secure in production, SameSite=Lax and Path=/ for both cookie scopes, including refreshed cookies. Proxy refreshes sessions on login/backoffice/backstage routes before server components render; existing per-page/action partner ownership checks remain. Do not artificially shorten refresh-cookie persistence: token expiry and server-enforced session lifetimes must be configured in Supabase; reducing cookie maxAge alone is not a server-enforced expiry.

Validation: proxy behavior suite and production build. Manual acceptance: sign in as editor and partner, confirm document.cookie excludes both auth tokens, inspect Set-Cookie flags, navigate and refresh after access-token expiry, sign out, verify reader/public browsing unaffected. Existing cookies become HttpOnly when rewritten; sign out/in after release to replace old cookies. Live-account tests require operator sessions and are not claimed complete.

Final integration: authenticated navigation rewrites existing pre-release cookies as HttpOnly even before token refresh. Browser persistence is now seven days for team sessions and thirty days for partners; this is not a substitute for Supabase server-enforced session expiry.

Dashboard action: enable MFA for all team accounts; assess session duration in Supabase. No dashboard settings changed.
