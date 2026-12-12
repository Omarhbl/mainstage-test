# SEC-03: Backoffice authorization review

Next.js 16 uses `src/proxy.ts` instead of the deprecated middleware filename. The proxy verifies the team user with Supabase and checks the current profile role before rendering. No service key is used in the proxy. All article pages and privileged article loaders also check access.

## Server-action inventory

| File | Action | Access check |
|---|---|---|
| src/app/backoffice/backstage/actions.ts | updateBackstagePortalSettingsAction | requireBackofficeAccess(["admin"]) |
| src/app/backoffice/backstage/actions.ts | createBackstageClientAction | requireBackofficeAccess(["admin"]) |
| src/app/backoffice/backstage/actions.ts | removeBackstageClientAction | requireBackofficeAccess(["admin"]) |
| src/app/backoffice/upcoming/cinema-actions.ts | refreshCinemaAction | requireBackofficeAccess(["admin", "editor"]) |
| src/app/backoffice/upcoming/event-actions.ts | refreshEventsAction | requireBackofficeAccess(["admin", "editor"]) |
| src/app/backoffice/upcoming/actions.ts | updateUpcomingSettingsAction | requireBackofficeAccess(["admin", "editor"]) |
| src/app/backoffice/notification-actions.ts | getSubmissionNotificationsAction | requireBackofficeAccess(["admin"]) |
| src/app/backoffice/notification-actions.ts | markSubmissionNotificationsReadAction | requireBackofficeAccess(["admin"]) |
| src/app/backoffice/team/actions.ts | updateMemberRoleAction | requireBackofficeAccess(["admin"]) |
| src/app/backoffice/team/actions.ts | createMemberAction | requireBackofficeAccess(["admin"]) |
| src/app/backoffice/team/actions.ts | removeMemberAccessAction | requireBackofficeAccess(["admin"]) |
| src/app/backoffice/team/actions.ts | updateDashboardEditorialNoteAction | requireBackofficeAccess(["admin"]) |
| src/app/backoffice/actions.ts | signOutAction | Sign-out only: clears caller session; no privileged reads or writes |
| src/app/backoffice/articles/actions.ts | createArticleAction | requireBackofficeAccess(["admin", "editor"]) |
| src/app/backoffice/articles/actions.ts | updateArticleAction | requireBackofficeAccess(["admin", "editor"]) |
| src/app/backoffice/articles/actions.ts | importExistingArticlesAction | requireBackofficeAccess(["admin", "editor"]) |
| src/app/backoffice/articles/actions.ts | publishArticleQuickAction | requireBackofficeAccess(["admin", "editor"]) |
| src/app/backoffice/articles/actions.ts | unpublishArticleQuickAction | requireBackofficeAccess(["admin", "editor"]) |
| src/app/backoffice/articles/actions.ts | deleteArticleQuickAction | requireBackofficeAccess(["admin", "editor"]) |
| src/app/backoffice/homepage/actions.ts | updateHomepageSettingsAction | requireBackofficeAccess(["admin", "editor"]) |
| src/app/backoffice/homepage/actions.ts | refreshYoutubeFeedAction | requireBackofficeAccess(["admin", "editor"]) |
| src/app/backoffice/homepage/actions.ts | refreshSpotifyFeedAction | requireBackofficeAccess(["admin", "editor"]) |
| src/app/backoffice/homepage/instagram-actions.ts | refreshInstagramAction | requireBackofficeAccess(["admin", "editor"]) |
| src/app/backoffice/app/actions.ts | saveAppSettingsAction | requireBackofficeAccess(["admin"]) |
| src/app/backoffice/settings/actions.ts | updateSiteSettingsAction | requireBackofficeAccess(["admin"]) |
| src/app/backoffice/settings/actions.ts | updateContactMessageStatusAction | requireBackofficeAccess(["admin", "editor"]) |
| src/app/backoffice/settings/actions.ts | deleteContactMessageAction | requireBackofficeAccess(["admin", "editor"]) |
| src/app/backoffice/settings/actions.ts | deleteGuestlistSignupAction | requireBackofficeAccess(["admin", "editor"]) |

## Admin route handlers

- src/app/api/analytics/route.ts: await requireBackofficeAccess(["admin", "editor"]) before data access.
- src/app/api/guestlist/export/route.ts: await requireBackofficeAccess(["admin"]) before data access.
- src/app/api/contact/export/route.ts: await requireBackofficeAccess(["admin", "editor"]) before data access.
- src/app/api/backoffice/app-image/route.ts: await requireBackofficeAccess(["admin"]) before data access.
- src/app/api/backoffice/article-inline-image/route.ts: await requireBackofficeAccess(["admin", "editor"]) before data access.

## RLS evidence and gaps

Repository evidence: `docs/security/lock-down-database.sql` is an operator-run SQL script, not proof of current database deployment. No policies were changed or live database configuration inspected.

| Table | Repository policy evidence | Live status |
|---|---|---|
| backoffice_articles | RLS enabled; anon/authenticated privileges revoked; restrictive deny policy | Unverified; operator must confirm applied, especially drafts/review |
| site_settings | RLS enabled; anon/authenticated privileges revoked; restrictive deny policy | Unverified |
| profiles | RLS enabled; authenticated SELECT own id only; no direct role writes | Unverified |
| storage.objects/media-assets | Restrictive policy blocks browser bucket operations | Unverified |
| guestlist_signups | No RLS definition found in repository | Gap: confirm server-only access |
| contact_messages | No RLS definition found in repository | Gap: confirm server-only access |

Service-role client construction is confined to `src/lib/supabase/server.ts`, which imports `server-only`; privileged article loaders now do too. No NEXT_PUBLIC service-role variable found.

## Test steps

- Run `node --test scripts/backoffice-access.test.mjs` and lint changed files.
- Build production locally and run `next start`; without cookies, GET /backoffice and each nested page (articles, articles/new, articles/<id>, team, settings, media, homepage, upcoming, feeds, app, backstage): expect 307, Location /login, no articleTitle or private content in response. Repeat with RSC request headers.
- Mocked proxy checks cover invalid sessions, reader roles, errors, and allowed editor/admin roles, plus refreshed-cookie forwarding.
- Manual preview checks still required with actual team and non-team accounts: sign in, list/edit articles, sign out; reader must redirect. No account permissions or dashboard settings changed.
