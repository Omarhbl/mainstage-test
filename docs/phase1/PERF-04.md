# PERF-04: hydration mismatch root cause

Reproduced the full development React hydration error with a browser timezone of America/Los_Angeles. The homepage EditorialGrid YouTube date read 10/04/2026 on the server and 09/04/2026 on the client. formatYouTubeDate used local getDate/getMonth/getFullYear, so a UTC timestamp crossed the calendar boundary between server and visitor timezones. Hero selection itself is deterministic at initial render; rotation and localStorage access run after mount.

Fix: explicit en-GB locale and Africa/Casablanca timezone. No suppressHydrationWarning added. Test covers the same timestamp under UTC, Los Angeles and Seoul. Production browser checks will cover homepage, music, radio and a real fallback article. The CMS-only Aya URL cannot be validated locally without production credentials; it is checked after deployment.
