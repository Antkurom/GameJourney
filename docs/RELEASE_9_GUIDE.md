# GameJourney — Release 9 usability and verification

This patch follows Stage 8D. No schema migration, npm package installation, or database reset is required. The source was reconstructed from the previously delivered patches, not cloned from the current private repository. Preserve a clean commit before installing. The password minimum remains 8, and known prior roadmap and lint fixes are preserved. The complete app has not been built in the reconstruction environment.

## Changes and decisions

- Successful Steam import advances to a practical collection exercise; failed imports remain on the import step. The visible progress indicator is indeterminate, not a fabricated percentage. Actual granular progress requires a different import job architecture.
- Five randomly selected uncategorized games can be assigned to existing collections. The seven onboarding screens plus seven actual workspace tour stops total 14. Both are optional. Preferences and favorite saves advance to the next step; recommendations go to the tour.
- Autocomplete replaces the paired search and selection controls in the shared GamePicker. Exact game IDs are submitted, not ambiguous titles. Dedicated rotation selection can filter by collection, paused games or queue. Existing replacement flow is retained.
- Shared Add to… in Uncategorized and game details supports multiple personal collections plus queue or active rotation. Bulk activation and goal creation use one serializable transaction, with explicit capacity increase up to 10 and per-game goal selection. Completed/paused/retired classification stays separate because it changes history. Existing collection-management screens retain their add/remove workflow. Mouse drag selection is deferred to avoid interfering with mobile scrolling and accessible checkboxes.
- Online / ongoing games is a personal default collection (not automatically assigned). Users can track sessions without a finite completion goal. Internal activity states remain essential to rotation and history, while normal display distinguishes completed, played and unknown history. Advanced filters remain available.
- Settings now allow changing display name/password, deletion with current password and explicit confirmation, timezone, rotation limit, reserve and reminder preference. Review reminders are not implemented. Account deletion must be tested on a disposable account before public deployment. The Better Auth native delete endpoint checks the supplied password; the before hook rejects missing passwords. Password change revokes other sessions. Existing email/password login remains supported.
- Email verification is optional until a real delivery provider is configured. Google and Steam login, password reset, email change and distributed abuse/rate-limit protection are not implemented in this patch. Enabling email verification gates new email/password sign-ins, not all previously issued sessions; do not claim a complete verified-only access policy until existing sessions and all API authorization checks are reviewed. Sign-up UI in the local repository may still redirect to login when a verification-only signup returns no session. Test that flow and add a dedicated verification screen before wider launch.
- IGDB benchmarks use exact Steam AppID mapping and skip ambiguous matches. Community total durations are not personal remaining time. No automatic subtraction of lifetime playtime. Cached values show in game details and for matching monthly intentions. Lookup is on demand, throttled per user, and cached for 30 days when estimates exist; missing values remain unknown. No mastery or achievements time is inferred.
- Public landing page canonical, Open Graph, robots.txt and sitemap.xml added. Private workspace already uses noindex. Robots rules are not an access-control mechanism.

## Installation and verification

1. Commit current working Stage 8D, stop the server, extract the ZIP at the repository root, inspect git diff.
2. Run `node --test tests/*.test.cjs && npm run lint && npm run build && npm audit`.
3. Run `npm run start -- --hostname 0.0.0.0`; test locally before deploying.
4. Verify onboarding with new account, successful/failed import, collection practice, tour and skip. Verify autocomplete keyboard/mouse/mobile, choosing duplicate names, no match and form submission without selection.
5. Test multi-collection assignment and multi-game queue/activation with different goals, an explicit increase and capacity exceeding 10. Verify invalid goal or insufficient capacity leaves all records unchanged; test full rotation replacement. Verify historical completions never create today's records.
6. Test settings persistence and invalid timezone/capacity. With disposable accounts, verify wrong current password rejects password change/deletion, correct password changes it and revokes other sessions, and deletion removes only that account and records. Verify direct requests without password cannot delete accounts, and two independent accounts cannot modify one another's game IDs. Inspect existing logs for errors; do not log credentials.
7. Check public `/robots.txt`, `/sitemap.xml`, landing canonical, accessibility focus order, phone layouts, and actual production flows. Record real user feedback; do not fabricate results.

## IGDB configuration (optional)

Official docs: https://api-docs.igdb.com/ (authentication, External Game, Game Time To Beat).
Register an application in https://dev.twitch.tv/console/apps using your Twitch developer account (2FA may be required). Use a confidential application and a server-held client secret. Register a callback URL if the console requires one; this integration uses client credentials, not browser login. Add `IGDB_CLIENT_ID` and `IGDB_CLIENT_SECRET` to the local ignored `.env` and Vercel Production environment variables. Never expose them in Git or chat. Restart/redeploy, open a Steam-linked game, click Load completion-time estimates, and check if IGDB has data. Test missing and ambiguous matches. API quotas apply; values are community averages. Do not invent duration data. The local tests use mocked responses; live data is not verified.

## Email verification (optional until tested)

The included server sender uses Resend's email API. Set up a verified sending domain in https://resend.com/; a test-only sender cannot deliver to arbitrary users. Add these server-only variables locally and to Vercel Production:

```
RESEND_API_KEY=<server-side API key>
AUTH_FROM_EMAIL=GameJourney <verify@YOUR-VERIFIED-DOMAIN>
AUTH_REQUIRE_VERIFIED_EMAIL=false
```

Do not include actual credentials in the repository. Redeploy. Existing users can request a verification email in Settings; new signups receive one. Test email delivery to a second person's mailbox, link expiry, resend behavior, verification and callback on the production HTTPS domain. Only after delivery and sign-up/sign-in UX are verified consider changing `AUTH_REQUIRE_VERIFIED_EMAIL` to `true` and redeploy. Test unverified new signup, existing unverified login and verified login. A failure to configure delivery with enforcement enabled intentionally blocks initialization. The patch does not implement a global revocation of existing unverified sessions, password recovery, or a full anti-abuse strategy. Use a disposable account to test deletion. Do not publicly claim production-grade security based solely on these settings.

## Coursework

The original Web Development and User Experience coursework (UFCE4W-30-2) specifies a PDF report of at most 2,750 words, submission through TSI LMS/Moodle, and a code demonstration with questions. It evaluates frontend/backend, user session management, backend external API integration, responsive design, SEO, database communication, UI/UX, rendering, accessibility, usability testing and web security. The 76–100% rubric expects clear arguments for technical choices. Document only actually verified features and outcomes. Original deadline was 13 December 2026 23:59; confirm any extension before relying on a later submission. The report should be prioritized over further optional features.
