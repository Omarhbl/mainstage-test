# PRIV-01: opt-in analytics

Remove unconditional GoogleAnalytics injection. Consent defaults deny analytics and all three advertising categories before any Google script loads. Basic consent mode: the Google script is only appended after analytics acceptance, so denied visitors generate no cookieless measurement pings either. Remember choice in a first-party SameSite=Lax cookie for 180 days. Footer Cookie settings reopens preferences; revocation disables GA and clears accessible _ga cookies. Advertising stays denied. Accept/Reject/Settings have equal visual weight and native keyboard controls.

Validation: fresh browser and Reject: no gtag script, _ga cookies or collect requests; Accept: consent update precedes script/config, Google script loads; reload restores choice; revoke disables analytics and removes cookies; keyboard navigation and footer reopen. Legal policy wording needs operator review; unchanged here. Tag Assistant confirmation requires operator access.
