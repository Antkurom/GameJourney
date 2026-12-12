# GameJourney — experience refinement

Principle: GameJourney recommends, organizes and observes. The player decides. Gaming is leisure, not an obligation.

## Different ways to use the application

- Completionist: return to unfinished games and celebrate voluntary personal goals.
- Explorer: draw games from a Want to play collection and try them without committing.
- Mastery-focused: create a collection for a mechanic or experience, such as movement optimization and personal records.
- Social player: track multiplayer sessions without a rotation or roadmap.
- Structured planner: optionally use detailed time allocations and priorities.

These are examples, not mandatory player profiles. A user may combine or change them.

## Refinement A (this patch)

- Confirmed success/error notifications for workspace form mutations; same-page refresh of server data, no optimistic assumptions. Keep native navigation for changed workflow context and ordinary navigation between sections.
- System collections: All games, Playing, Stopped / paused, Completed, 100% completed, Abandoned / retired, Unplayed. Completion collections use existing self-reported state and reached goals, not invented dates.
- Personal collections: Favorites, Want to play, Don't want to play; named custom collections. Create, rename, delete, single-game and bulk membership editing. Each game may belong to multiple collections. Removal of a collection does not remove games or gaming records.
- Draw a random eligible game from a filtered collection and explicitly add it to the queue. Exclude active, queued, retired, unwanted, and completed games without an open goal. Unwanted games are excluded from automatic roadmap recommendations but manually queued/active games retain priority.
- Optional introductory guide on Overview and Settings with links to real tools. No forced onboarding or user-type assignment.

## Next refinements (not implemented in A)

1. Guided onboarding: optional favorite games, genres, mechanics and preferred experiences; library import, historical classification and first recommendations.
2. Optional balanced-rotation suggestions based on complementary experiences, unfinished games, mood and user preferences. No enforced balance.
3. Flexible monthly intentions: separate forecast, intentions and actual activity. User-defined collection rules, random picks and optional targets. Existing numerical allocations become an optional structured planning mode.
4. Improve game metadata, Steam collections import, achievement synchronization and collection-specific statistics when feasible.
5. Extend smooth feedback after production browser testing; optimistic reordering and undo with server-backed conflict handling are later refinements.

## Deployment notes

This refinement adds two tables through an additive Prisma migration. Apply the checked-in migration locally, generate Prisma Client, run tests/lint/build and test both desktop and mobile before migrating Neon and pushing the production branch. Do not edit existing applied migrations or reset either database.

### Stage 8B: optional onboarding and library organization
- Uncategorized is derived from zero personal collection memberships; bulk categorization preserves history.
- Five freely navigable steps: welcome, import, interests, favorites/history, recommendations. Skip/finish marks the guide reviewed; it is always available from Settings.
- Personal interests and strategy persist per account. Favorites are ordinary collection memberships. Recommendation evidence is known Steam genres and custom collection names; absent metadata is explicitly unknown. Optional genre enrichment is bounded to six titles per account per minute, with daily per-title freshness; external service may fail. Shared metadata is public game information only.
- Starter suggestions exclude unwanted, retired, active, queued and completed games unless a new open goal exists. Users select which to append to the queue; no changes to rotation or completion history.
- Next: flexible monthly intentions, collection-based recurring recommendations, optional mood selection, richer metadata. The existing roadmap is unchanged.

## Stage 8C — Flexible monthly journey and visual library organization
- Monthly intentions are optional game references and notes, with no hour allocations or quotas. Forecast and actual activity are separate information. Previous budget plans remain in Advanced time planning and can be copied into intentions.
- Reusable collection-based rules draw random, unfinished-first or interest-matched suggestions. The user explicitly accepts suggestions; nothing is automatically activated. Missing or renamed collection rules must be reselected.
- Collection organization supports artwork or compact mode, a source selector for Uncategorized, all nonmembers, or current members. System classification records genuine completion types and dates (unknown historical dates do not increase dated statistics). Paused/retired classification preserves history. Uncategorized now excludes explicit activity/completion states as well as personal membership.
- Next: everyday mood recommendations and final release verification. Advanced historical import, richer metadata and additional integrations remain optional.

## Stage 8D — Everyday choices and collection usability
- Collection organizer uses full available width, fixed-aspect portrait images, content-sized scroll rows and readable title wrapping. Compact mode remains available.
- Game details offer personal collection memberships and separate system classifications with the existing completion type/date form. Playing continues through the rotation capacity/replacement workflow. All games, Uncategorized and Unplayed remain derived views.
- Overview offers optional mood-based suggestions from the user's library, including active and queued games. Only known tags match mood categories; no inferred session length or automatic rotation change. The user can open a game, log a session or try another suggestion.
- No database migration. Release candidate should focus on evidence against the actual assessment brief, security, accessibility, SEO and usability testing, not new major features.
