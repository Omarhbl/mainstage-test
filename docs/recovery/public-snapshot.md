# Public content recovery — 1 January 2027

Supabase dropped requests after its bandwidth quota was exhausted. The previous error fallback showed demo articles and homepage settings.

The validated SQL Editor export contains 162 published articles and 25 public settings. It is bundled server-side in `src/data/public-snapshot.json`; no accounts, draft articles, customer submissions or credentials are included. Existing rendering and settings normalization remain in place. Public article existence checks also use the snapshot, so unpublished/unknown routes remain 404. Read-only public API query validation remains active; snapshot reads avoid the database-backed rate counter. Authentication, writes and submission limits are unchanged.

This mode makes no Supabase calls for article content, homepage, public site settings, tags, image positions, SEO overrides or saved Instagram highlights. Radio is independent. Remote image services can still have their own availability/expiry limits. Backoffice editing and submissions require database access and are not restored by this snapshot.

The snapshot is fixed at the export date: new CMS publications will not appear until database mode is restored. After Supabase access recovers, set `PUBLIC_CONTENT_SOURCE=database` in Vercel and redeploy, then verify current homepage selections and publications. Remove the recovery file/module in a follow-up once live reads are stable. Do not automatically switch on a guessed reset date.

Before returning to database mode, cache published reads and query only card fields for listings; the previous implementation fetched the full article archive, including all bodies, repeatedly. The snapshot removes those reads during recovery but does not claim to solve that live-mode query cost.
