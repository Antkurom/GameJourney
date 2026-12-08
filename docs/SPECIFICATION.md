# GameJourney
## Product & Technical Specification

**Version:** 1.0 · **Date:** 6 December 2026 · **Status:** Development baseline  
**Course:** UFCE4W-30-2 — Web Development and User Experience  
**Working tagline:** Play intentionally. Finish meaningfully.

> Success is not measured by how many games a player completes, but by how satisfied they are with the time they spend playing. Finishing more games should be a consequence of better decisions, not another obligation.

This specification consolidates the agreed product concept, interaction preferences and proposed implementation decisions. It is a development reference, not the final coursework report. The product requirements reflect the discussion; technical defaults, thresholds and visual details are proposed implementation choices. No native software or paid AI service is required for the initial release.

## Contents

1. Product vision and scope
2. Requirements and priorities
3. Information architecture and workflows
4. Visual design and responsive behavior
5. Session tracking and time accounting
6. Game lifecycle, rotation and recovery
7. Recommendation and roadmap algorithms
8. Analytics and completion experience
9. System architecture and technology stack
10. Database model
11. Backend API contract
12. External integrations
13. Security, privacy, accessibility and SEO
14. Testing and acceptance criteria
15. Implementation plan and coursework evidence
16. Risks, assumptions and references

---

## 1. Product vision and scope

### 1.1 Problem

A player with a large Steam library, limited free time and limited funds may repeatedly start games without finishing existing ones. Steam records playtime and achievements, but those numbers do not explain why a player stopped, what their next goal was or how much time was spent actively playing rather than leaving a game open.

A completionist may want to finish the main game and then collect every achievement, but difficult sections, interruptions, competing games and long breaks can make even the main story remain unfinished. A rigid calendar or mandatory journal can add more friction than it removes.

The motivating example is Cult of the Lamb: the player spent around 16 hours, upgraded the village, defeated approximately two or three bishops, struggled to progress on maximum difficulty, took a break and moved on to another game. The product should help this player return to the existing save with a practical next step, not insist on lower difficulty or treat frustration as failure.

### 1.2 Product goal

GameJourney is a responsive, private, personal gaming workspace that imports a player's Steam library, tracks actual gaming sessions and breaks, maintains a limited active rotation, prioritizes unfinished games, and creates flexible monthly roadmaps from observed gaming habits.

Its default behavior encourages finishing games already started while leaving room for spontaneous gaming, multiplayer sessions, replays and new releases. It does not recommend buying games or artificially increase gaming time.

### 1.3 Principles

- Observe natural habits before making a plan; do not require a change in routine.
- Record time, games, attempts and progress with as little manual work as possible.
- Analyze observed activity rather than guessing how much free time the player has.
- Plan a realistic selection of games, not appointments on a calendar.
- Preserve freedom, with a configurable structured limit on committed active games.
- Separate main story, personal completion goals and Steam achievements.
- Treat a pause or deliberate retirement as valid decisions, not failures.
- Offer optional mood emojis and short progress updates, not mandatory reviews or long journals.
- Deliver the same functionality on desktop and mobile browsers.
- Never infer satisfaction, story completion or exact active playing time from Steam playtime alone.

### 1.4 Target users

Primary: players who own many Steam games, start more than they complete, have limited time and want a personal planning tool. Secondary: completionists, returning players and people who want to understand their gaming habits. A single user owns their data; social features are outside the first release.

### 1.5 Scope and priorities

P0 = required coursework working release; P1 = agreed first-product-release features to add after the P0 vertical slice is stable (deliver before the deadline if feasible); P2 = future extensions. The priority distinction is a delivery decision, not removal of any agreed product feature.

| Area | P0 | P1 | P2 |
|---|---|---|---|
| Account and data | Registration, login, logout, persistent sessions, settings, DB | Account export and deletion UI | Additional providers |
| Steam | Live backend library and playtime sync, sync status, retry | Per-game achievements and optional richer metadata | Other gaming platforms |
| Library | Game list, filters, details, status, goals, manual add/edit fallback | Cover enrichment, bulk classification, spoiler controls | Shared collections |
| Tracking | Persistent timer, pause/resume, multiple breaks, manual sessions, correction, optional emoji and short notes | Richer interval editor, stale-session prompts | Desktop detection / automatic idle tracking |
| Rotation | Configurable default four slots, replacement flow, ordered queue | Advanced prioritization and temporary slot flexibility | Community voting |
| Planning | Observed averages, flexible monthly allocation, free reserve, editable roadmap | Multi-month outlook, confidence and change history | Personal challenges |
| Recovery | Resume card with last update, next objective, reason and attempt tracking | Rule-based obstacle suggestions and return reminders | Advanced behavioral insights |
| Insights | Time, sessions, starts, completions, attempts, mood breakdown | Heatmap, additional trends, achievement metrics | Annual retrospective |
| Completion | Story/goal events, release slot, Steam review reminder | Celebration detail and reminder snooze | Optional reviews and journals |
| UX and quality | Responsive full feature parity, accessibility, public SEO, security, error states | Expanded usability polish | PWA installation, native apps |

Explicitly excluded from current scope: calendar scheduling; mandatory ratings or reviews; paid-game discovery; a local desktop agent; automatic detection of exact idle time; mandatory long journal entries. A PWA or native app may follow later but cannot be a dependency of the web project.

## 2. Functional and non-functional requirements

### 2.1 Functional requirements

| ID | Priority | Requirement / expected behavior |
|---|---|---|
| FR-01 | P0 | Register, authenticate, sign out, and retain a secure session across refreshes. |
| FR-02 | P0 | Configure an import source using a SteamID64, sync visible games and display last sync status. |
| FR-03 | P0 | Search and filter library by activity, completion, owned/unplayed, and priority; sort by title, recent play, total time or queue. |
| FR-04 | P0 | Open a game record and edit personal goal, activity status, difficulty (optional), remaining-time estimate and next objective. |
| FR-05 | P0 | Start, pause, resume, finish and discard a running session. At most one unfinished timer per account. |
| FR-06 | P0 | Persist a timer across navigation, refresh, tab closure and device changes. |
| FR-07 | P0 | Add a manual session with unrestricted practical duration (not capped at 3h), multiple breaks, date and optional context; edit or delete historical records. |
| FR-08 | P0 | Save optional mood emoji, progress category, last-session update, next objective and stop reason. None is required for saving time. |
| FR-09 | P0 | Track attempts distinct from sessions and allow continuing an existing save or recording a restart. |
| FR-10 | P0 | Maintain configurable committed active rotation, default four; when full, require an explicit pause/replacement before adding another committed game. |
| FR-11 | P0 | Move a displaced game to the front of the upcoming queue by default; allow reordering and explicit opt-out. |
| FR-12 | P0 | Support spontaneous sessions that do not occupy a rotation slot; include their time in statistics. |
| FR-13 | P0 | Show recovery information and offer a next session objective for unfinished or paused games. |
| FR-14 | P0 | Record main story completion, goal attainment, retirement and reopening independently of Steam playtime. |
| FR-15 | P0 | Calculate observed gaming capacity and create a flexible monthly roadmap with a reserved share for spontaneous play. |
| FR-16 | P0 | Let users edit allocations, priorities and reserve; carry unfinished objectives forward without overdue status. |
| FR-17 | P0 | Show objective time, session, attempt, game-start, return and completion analytics and distinguish incomplete observation from zero activity. |
| FR-18 | P0 | Show mood history and positive/neutral/negative distribution; exclude unreported moods from the denominator. |
| FR-19 | P0 | Offer a completion acknowledgment, next goal decisions and dismissible Steam review reminder. |
| FR-20 | P1 | Fetch achievements for supported games on demand, show unlocked/total and protect hidden descriptions. |
| FR-21 | P1 | Provide metadata and estimated completion times from an optional external provider, allowing manual overrides. |
| FR-22 | P0 | Provide full desktop/mobile functionality, settings and persistent timer controls. |
| FR-23 | P0 | Handle private profiles, API failures, missing artwork and unknown data without destroying stored history. |
| FR-24 | P1 | Provide more detailed recovery suggestions, heatmap and a multi-month roadmap. |
| FR-25 | P0 | Allow correction of local data without corrupting Steam data; separate all time sources. |

### 2.2 Non-functional requirements

| ID | Target |
|---|---|
| NFR-01 | Quick logging: a timer-based session can be ended and saved in 2–3 actions with optional fields skipped. |
| NFR-02 | Responsive: usable at 360, 390, 768, 1024 and 1440 CSS pixels; no unintended horizontal scrolling. |
| NFR-03 | Accessibility: aim for WCAG 2.2 AA, keyboard access, visible focus, meaningful labels, contrast and reduced-motion support. |
| NFR-04 | Security: authenticated ownership checks at every private route/action, secure session cookies, CSRF defenses, validation, least privilege and server-only secrets. |
| NFR-05 | Reliability: timer computed from server timestamps, atomic mutations, idempotent retry, no duplicate imports or sessions. |
| NFR-06 | Performance target: public landing LCP ≤2.5s in a controlled mobile Lighthouse test; ordinary cached dashboard requests target <500ms locally excluding network APIs. Targets, not measured results. |
| NFR-07 | Maintainability: typed interfaces, isolated domain services, database migrations, versioned dependencies and unit/integration tests. |
| NFR-08 | Privacy: user gaming data private by default, no unnecessary personal information, no public activity pages, deletion procedure documented. |
| NFR-09 | SEO: indexable public landing/help, descriptive metadata, semantic HTML, sitemap and canonical URLs; protected pages excluded. |
| NFR-10 | Graceful degradation: app remains usable for tracking and planning when Steam or IGDB is unavailable. |
| NFR-11 | Time accuracy: durations stored in integer seconds; events stored in UTC; periods grouped by user timezone. |
| NFR-12 | Cost: local development free of paid service dependencies; hosting and optional external access costs checked before deployment. |

## 3. Information architecture and workflows

### 3.1 Routes and page content

| Route | Page | Primary components |
|---|---|---|
| `/` | Public landing | Product value, workflow explanation, screenshots or demo preview, sign-in/sign-up, privacy link |
| `/login`, `/register` | Authentication | Accessible forms, validation, clear errors |
| `/help`, `/privacy` | Public support | Import/privacy instructions, data explanation |
| `/app` | Overview | Continue game, last update, primary action, rotation preview, weekly/monthly time, roadmap preview |
| `/app/library` | Library | Search, filters, sort, grid/list, import, empty/loading states, manual classification |
| `/app/library/[id]` | Game details | Banner, goal, activity, playtime sources, next objective, attempts, sessions, achievements, recovery, store link |
| `/app/rotation` | Rotation | Active slots, priority queue, replace/pause dialog, reorder, capacity setting |
| `/app/roadmap` | Roadmap | Month selector (not calendar), observed capacity, allocated/reserved time, game list, regenerate/edit |
| `/app/activity` | Activity | Session list grouped by date, time/break details, mood, progress, edit/delete, attempt history |
| `/app/insights` | Insights | Period selector, time and game counts, time distribution, mood report counts, trends |
| `/app/settings` | Settings | Steam source and sync, rotation limit, reserve, timezone, observation, review reminders, account |

Global controls: persistent session bar, manual log dialog, synchronization status and responsive navigation. Achievements and recovery are embedded in game details, not separate top-level pages. Activity is generated from sessions and events, not a diary.

### 3.2 Onboarding

1. Register/login; choose timezone (browser suggestion, editable).
2. Enter SteamID64 or supported profile URL; explain that visible game details are required for import. Do not request Steam passwords. Import identity is not verified account ownership in P0.
3. Import and show summary (new, updated, unavailable), including last sync timestamp. If import is blocked, allow retry and manual records.
4. Review games already played. Steam time >0 suggests prior play but does not determine completion; offer quick actions: active, paused, finished, retired or unknown.
5. Choose up to four committed games and initial goals. Skip optional choices if desired.
6. Begin tracking. Roadmap offers a provisional capacity estimate until enough observed history exists. User can enter a temporary monthly budget or leave planning unestimated.

### 3.3 Typical gaming flow

`Overview → Continue game → Start timer → Pause for interruption → Resume → End session → Optional emoji/progress/update → Save → Overview updated`

A user may instead log a past session manually. Starting a game outside the rotation opens a choice: add as a committed game (respect capacity), or play spontaneously without adding a committed slot. Existing game details and progress remain intact either way.

### 3.4 Recovery flow

`Paused game → Review last session and objective → Continue existing save or start a new attempt → Join rotation (if desired) → Start session`

A recently displaced game is visible at the front of the queue. The application never automatically restarts a save or changes in-game settings. If a player is stuck, the interface offers selectable actions: focus on the next story milestone, try a short return session, continue at the current difficulty, optionally reconsider difficulty, pause, or retire.

### 3.5 Completion flow

`Finish session → Main story finished / personal goal reached → Confirm event → Completion summary → Keep for achievements, pause for later, or close goal and free slot → Optional Steam review reminder`

The completion screen must not automatically mark every achievement unlocked. The player can undo an incorrect completion event. A review is written on Steam, not inside GameJourney; completion does not depend on leaving one.

## 4. Visual design and responsive behavior

### 4.1 Direction

A calm dark gaming library combined with a personal collection and lightweight planning workspace. Artwork supplies the color and atmosphere; the surrounding UI stays restrained. Do not imitate Steam's shopping interface or workplace task managers. No intrusive streaks, overdue red warnings, mandatory ratings, or backlog debt counters on the dashboard.

| Token | Value / role |
|---|---|
| Background | `#14171B` |
| Surface | `#20252C` |
| Raised surface | `#2B3037` |
| Border | `#343A40` |
| Primary | `#B6D8A5` sage green, primary actions |
| Secondary | `#D4B583` warm gold, milestones/achievements |
| Text | `#EBEDE9` |
| Muted text | `#A2A8AF` (validate contrast in actual context) |
| Negative mood | muted red `#C6535B` / `#A9686D` with text/emoji |
| Positive mood | `#70997B` / `#529B69` with text/emoji |
| Neutral mood | normal surface, no colored highlight |
| Typography | Manrope headings; Inter body; system fallback; tabular numeric display |
| Spacing | 4, 8, 12, 16, 24, 32, 48px; consistent 8–12px radii |

Use a 44px touch-target goal, semantic icon buttons with accessible labels, consistent loading skeletons and focus rings. Red mood markers describe session experience, not a warning about the player. Show a text/emoji alternative to color. Avoid motion-heavy celebrations and respect reduced-motion preferences.

### 4.2 Desktop dashboard wireframe

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ gamejourney.          Search             Sync status      Account       │
├───────────────┬──────────────────────────────────────────────────────────┤
│ Overview      │ Your gaming journey                 [Log session]      │
│ Library       │ ┌───────────────────────────────┬─────────────────────┐ │
│ Rotation      │ │ Continue: Cult of the Lamb    │ This month          │ │
│ Roadmap       │ │ Cinematic art + last update   │ Time / completions  │ │
│ Activity      │ │ Next objective · Start timer  │ Available reserve   │ │
│ Insights      │ └───────────────────────────────┴─────────────────────┘ │
│               │ Active rotation (4 slots)                              │
│               │ [ cover ] [ cover ] [ cover ] [ cover ]                 │
│ Settings      │ Up next / monthly roadmap / recent activity            │
├───────────────┴──────────────────────────────────────────────────────────┤
│ Running session · Game title · Active 02:34:18 · Pause · Finish          │
└──────────────────────────────────────────────────────────────────────────┘
```

### 4.3 Mobile dashboard wireframe

```text
┌───────────────────────────┐
│ gamejourney.      Sync ☰  │
│ Your gaming journey       │
│ [ Continue game artwork ] │
│ Last update / next goal   │
│ [ Start session ]         │
│ Month: time / completions │
│ Rotation: 2-column covers │
│ Up next / roadmap         │
│ Recent activity           │
├───────────────────────────┤
│ Active timer  [Ⅱ] [■]     │
│ Home Library Rotation More│
└───────────────────────────┘
```

Mobile navigation may consolidate Roadmap, Activity, Insights and Settings under More, but must expose all actions and settings. Timer stays above the bottom navigation. Modals become full-height sheets when space is limited. Desktop charts and tables have mobile equivalents with the same data and controls; use stacked cards or scrollable charts with accessible table alternatives. Provide non-drag alternatives to reorder the queue. Suggested breakpoints: <640 compact, 640–1023 intermediate, ≥1024 desktop. These are layout proposals to validate with real devices.

### 4.4 Page-specific UX

- Library: cover grid (2 columns on compact mobile, 4–6 on desktop), optional list mode, status pills, filters in a mobile sheet. Missing covers use a neutral placeholder and title.
- Game detail: banner artwork, last update and next objective first; clearly separated Steam time and tracked time; tabs or anchored sections for activity, goals and achievements. Hide hidden achievement descriptions until requested.
- Rotation: four visible slots by default, upcoming ordered list, explicit replacement dialog, empty slots inviting the next queued game. Never use a red warning merely because the rotation is full.
- Roadmap: monthly time allocation bar, estimates, free reserve, editable game rows; no appointment calendar, deadlines or overdue tasks.
- Activity: chronological session cards, mood accent only for positive/negative, editable duration and interruptions; neutral and unrated distinguished via emoji or label.
- Insights: prominent objective metrics, time distribution and mood trends with visible sample counts; no fabricated statistics.
- Settings: timezone, capacity, free-time reserve, Steam source and status, reminder preferences and privacy controls.
- All pages: loading, empty, error, offline/unreachable and success states. Use visible retry actions, not silent failures.

## 5. Session tracking and time accounting

### 5.1 Timer states and authoritative clock

Timer state: `RUNNING → PAUSED → RUNNING → FINISH_PENDING → FINALIZED`; either running or paused may enter finish-pending or be discarded. A pause is a break, not a game status change. One unfinished tracked session per user is allowed, enforced at database level. Store start/end timestamps and break intervals on the server. Client display derives current time from authoritative timestamps; browser intervals only repaint. Refreshing, closing the tab or changing devices does not stop elapsed time. The server is not running a per-user background timer.

| Action | Server behavior |
|---|---|
| Start | Create session + start timestamp; check ownership, rotation mode and no unfinished timer |
| Pause | Insert one open break with server time; change state atomically |
| Resume | Close open break with server time; return to running |
| Finish | Capture end time; close open break at that time; freeze totals; enter FINISH_PENDING |
| Save | Validate edits, record optional metadata, finalize and apply selected progress event atomically |
| Discard | Explicit confirmation; discard pending session, do not count in analytics |
| Edit | Validate ownership and timeline; recompute totals and affected statistics; retain audit timestamps |

Use a version number and conditional update or row lock for actions; repeated requests with the same idempotency key return the original result. Conflicting actions return a state conflict and the client reloads the current timer. A finish-pending record survives refresh until saved/discarded. A forgotten timer can be corrected; never assume that an open game means playing.

### 5.2 Time formulas

```text
elapsed_seconds = end_timestamp - start_timestamp
break_seconds   = sum(end_of_break - start_of_break)
active_seconds  = elapsed_seconds - break_seconds
```

Intervals must be contained in the session, sorted and non-overlapping; there may be at most one open break, and only while paused. Reject negative values, invalid timestamps, breaks exceeding duration and overlapping intervals. Finalized sessions require active time >0; a zero-play timer may be discarded. For a live timer use current server time as temporary end. Use integer seconds and round only for display. Keep cross-midnight sessions as one session; split duration across local dates for exact timestamped intervals.

Example: 16:00–22:00 elapsed 6h, interruptions of 15m and 1h30m, active 4h15m, one session. Breaks can last any reasonable duration; no automatic split threshold. If a family interruption lasts 90 minutes, pause and resume the same session if desired.

### 5.3 Manual records and corrections

Provide presets 30m, 1h, 2h, 3h, 4h, 6h, 8h and 12h plus unrestricted custom hours/minutes; presets are shortcuts, not limits. Two entry modes:

- Exact timeline: start/end date and time, optional precise break intervals; use when known.
- Duration-only: selected local date, elapsed duration and zero or more break durations; no fabricated timestamps. Attribute active duration to that selected date, and label the time-of-day as unknown. Allow directly entering active duration if elapsed/break information is unknown; store elapsed/break as unknown rather than inventing zero.

For exact records, prevent overlapping active intervals across sessions to avoid double counting. Duration-only records cannot be reliably checked for overlap; show a possible duplicate warning when same game/date/duration appears and allow confirmation. Do not create sessions automatically from Steam changes. A configurable warning (proposed 12h uninterrupted timer) asks whether correction is needed, but does not automatically truncate valid long sessions.

### 5.4 Session form

Required: game, date/duration (pre-filled from timer), mode (committed/spontaneous, pre-filled). Optional: progress (`NO_PROGRESS`, `SOME`, `MILESTONE`, `STORY_FINISHED`, `GOAL_REACHED`), mood (`VERY_BAD`, `BAD`, `NEUTRAL`, `GOOD`, `VERY_GOOD`, null), short update, next objective and stop reason (time, natural stop, difficulty, another game, tired, lost interest, other). Blank progress means unreported, not no progress. Suggested note limits 500 characters for update and 200 for objective; avoid long journal requirements. Confirmation is needed for completion events. Use a single Save action once duration is valid; optional items may be skipped.

Last session update shows the newest non-empty update and date; next objective is a separate editable game field that persists until changed or explicitly cleared. Deleting/editing a session must not silently overwrite a newer objective; use linked event history or explicit correction. Mood is optional; no mandatory numerical rating.

### 5.5 Separate time sources

Steam lifetime/recent minutes are snapshots from an external service. Local tracked time is the sum of finalized active sessions. They may describe the same playing and must never be added together. Preserve both, label them and show the last sync time. If Steam increases by 6h while local active time is 4h15m, show both without inventing a missing session or treating the difference as a measured break. A negative Steam delta is a correction/source change, not negative playtime. Exact historical sessions before GameJourney usage are generally unavailable.

## 6. Game lifecycle, rotation and recovery

### 6.1 Independent state dimensions

Activity and completion are separate. A single status enum mixing story progress and active rotation would lose information.

| Dimension | Values / interpretation |
|---|---|
| Activity | `UNCLASSIFIED`, `UNPLAYED`, `ACTIVE`, `PAUSED`, `INACTIVE`, `RETIRED` |
| Story | `UNKNOWN`, `NOT_STARTED`, `IN_PROGRESS`, `FINISHED`, `NOT_APPLICABLE` |
| Goal type | `EXPERIENCE`, `MAIN_STORY`, `STORY_PLUS_EXTRAS`, `FULL_COMPLETION`, `ALL_ACHIEVEMENTS`, `CUSTOM` |
| Goal state | Open, reached, superseded or abandoned; retain historical goals |
| Achievement progress | Unlocked/total or unknown/not supported; not identical to full game completion |
| Attempt | In progress, paused, ended; independent of number of sessions |

`INACTIVE` means not occupying a slot and no current commitment (e.g. goal reached). `PAUSED` means intends to return. Retired games are excluded from automatic recommendations until restored. Storyless games can have custom goals. A story-finished game can be paused for achievement hunting later. Imported games with playtime have unknown completion until user classifies them; do not automatically fill rotation slots.

### 6.2 Attempts and milestones

An attempt represents a coherent effort to reach a game objective, potentially across multiple sessions. First committed play creates an attempt if none exists. Ordinary breaks or brief pauses do not create a new attempt. On returning from a deliberate long pause the user can choose to continue the existing attempt or begin a new one; record whether continuing an existing save or restarting. Duration, mood and session counts are derived from linked sessions. Historical imported playtime is not fabricated into exact attempts; the user can add a coarse historical attempt with approximate hours labeled estimated (excluded from tracked-session totals).

Milestones are dated events (story finished, goal reached, custom achievement, restart, return, pause, retirement) with optional short label. Store events with source/session linkage and support explicit correction. Achievements from Steam are separate external events.

### 6.3 Rotation invariant and queue

Default max committed active games = 4; configurable 1–10 (proposed range). A database transaction locks the user's settings row, counts active committed games and validates changes. Reducing the cap below occupancy requires the user to select games to pause before saving. One game can occupy at most one slot. Active slots can contain story progression or achievement goals; both count toward the cap.

When a fifth committed game is requested, display the existing four and require a replacement or cancellation. On confirm, pause chosen game, remove its slot, insert/move it to the first upcoming queue position (unless opted out), and activate target game in one transaction. Preserve notes, goals, achievements and attempt history. If the displaced game has a live timer, require finishing/discarding that session first. Completing or retiring a game normally frees its slot; choosing immediate achievement hunting retains it. Queue order is unique per user; reorder transactionally and provide accessible move-up/down controls.

Spontaneous play is explicitly marked as such and does not occupy a slot or move the game into the queue automatically. It can include multiplayer, familiar games, a new release already accessible to the player or a short experiment. It does count toward time and activity. If a spontaneous session becomes an ongoing committed game, the user must activate it through the same capacity check; no hidden automatic promotion. The UI shows the free-time reserve, not a hard gameplay lock.

### 6.4 Recovery rules

Show recovery card when a game is paused, has a saved obstacle, or has not been played for a proposed 14 days while unfinished. If recent sessions contain two difficulty stop reasons or two negative moods in the last three reported sessions, suggest a check-in; mood alone must not lower priority or diagnose loss of enjoyment. Suggested options: short reorientation session, review previous objective, focus on main story milestone, continue at current difficulty, reconsider difficulty if wanted, reschedule to queue, or retire. Show evidence (e.g., “2 sessions marked difficulty”) and allow dismissal. No external spoilers or automatic walkthroughs required.

## 7. Recommendation and roadmap algorithms

### 7.1 Priority queue versus automatic suggestions

User's explicit queue order takes precedence. Recently displaced games are inserted at the top as requested. Automatic suggestions operate on eligible games not manually ordered and can help fill the queue, not silently reorder manual choices. Retired games are excluded; finished goals are excluded unless a new goal is open. Active games are shown in a separate continue section.

Proposed deterministic ranking for eligible unfinished candidates (points):

| Factor | Points |
|---|---:|
| Known previously started | +40 |
| Recently played (≤14 days) | +20 |
| Played 15–30 days ago | +10 |
| Known remaining time ≤5h | +20 |
| Known remaining time >5h and ≤15h | +10 |
| Explicit high priority (not pinned) | +30 |
| Fits available session time (if user supplies one) | +10 |
| Unknown completion or time | No inferred bonus |
| Never played | 0 baseline |
| Mood | 0; recovery context only |

Tie-break: last local play timestamp descending, then stable game ID. Use Steam last-played only when available and label its source. For unknown estimate do not treat as zero. A manual pin/order overrides the scoring entirely. These weights are initial defaults to test against examples, not claims about optimal behavior.

### 7.2 Observation and capacity

Start with a suggested 28-day observation window (four weeks). Do not require waiting to use the app. Before 14 observed days, use a user-entered weekly/monthly budget if supplied and mark plan provisional; otherwise show a partial estimate or no estimate with explanation. After ≥14 days, allow provisional data-derived capacity; ≥28 days yields a normal estimate if tracking coverage is adequate. User can mark a week incomplete or select observation start. Never assume untracked days before onboarding were zero gaming. Once tracking starts, days with no records count as zero only within the observed period; missed logs remain a known source of uncertainty. If a user marks an entire week incomplete, exclude its days from the estimate and display coverage. A genuinely observed zero-time period may produce a zero budget.

```text
weekly_average = tracked_active_seconds_in_observed_days / observed_days * 7 / 3600
monthly_capacity = weekly_average * days_in_target_month / 7
reserve = monthly_capacity * reserve_fraction
planned_capacity = monthly_capacity - reserve
```

Default reserve fraction 25% (user-adjustable 0–100%; propose warning if no reserve, never mandatory). Optional user override supersedes estimated capacity and is labeled. Display average completed goals/main stories per observed month as descriptive context, not a quota; use counts and exposure days. Show tracked date range, coverage and whether estimate is manual or observed. Example: 42h across 28 days gives 10.5h/week; for 30-day month, 45h capacity; 25% reserve = 11.25h, planned = 33.75h. Use minutes internally for plan allocations and round only at display.

### 7.3 Remaining time

Prefer explicit user estimate of hours remaining for the current goal. Otherwise use optional IGDB time-to-beat as a rough full-game benchmark matched to goal type. Do not subtract lifetime Steam time blindly: replays, idle time, difficulty and previous attempts make it unreliable. A user-entered rough goal progress may scale a benchmark, clearly labeled approximate. If no credible remaining estimate exists, allocate a configurable exploratory chunk (proposed 2h) and mark estimate unknown; do not predict completion. All-achievements time has no guaranteed match to IGDB full-completion time; manual estimate preferred. Unknowns stay unknown, not zero.

### 7.4 Roadmap generation

The roadmap is a ranked list of gaming priorities and time allocations for a month, not a calendar. No dates assigned to individual games. Algorithm:

```text
budget = observed or manual monthly capacity
reserve = budget * user reserve fraction
remaining = budget - reserve
candidates = active committed games (user order), then explicit upcoming queue,
             then eligible automatic suggestions (ranked)
for each candidate while remaining > 0:
    estimate = user remaining estimate or qualified approximate estimate
    requested = estimate if known else default exploratory chunk
    allocate min(requested, remaining)
    label allocation as expected goal / partial progress / estimate unknown
    remaining -= allocation
return proposed allocations, protected free reserve, unallocated planned time
```

An optional achievement share can be configured later; no forced percentage in P0. Candidate list may include more than four games over a month because rotation limits simultaneous commitments, not monthly plans. Candidate allocations do not activate games. For a long game, allocate remaining budget without promising completion; user may split time between games by editing. Never require buying a game to fill a plan.

After save, retain the plan and manual overrides; regenerating presents a preview, not a silent destructive rewrite. Track actual time against planned games for the target month and show spontaneous time separately. Time on a planned game in spontaneous mode counts as spontaneous, not both. Committed play of an unplanned game is shown as unallocated committed time, not silently reassigned. Changes do not create overdue work. Next month starts with unfinished goals and recent queue priorities; no automatic doubling of hours or carryover debt. Users may accept an adjusted plan when real habits change.

## 8. Analytics and completion experience

### 8.1 Metrics

Only finalized, non-discarded local sessions count for tracked time. Imported snapshots are presented separately. Periods use selected timezone. Exact sessions spanning a period boundary split active time across boundaries; session count is attributed to start date (duration-only date if manual). Game starts, returns and completion events count at their event date. Use distinct game IDs where metrics say games, and distinct goal IDs for completed goals.

| Metric | Definition |
|---|---|
| Actual playtime | Sum of active seconds within period |
| Elapsed time / breaks | Sum of known values; display record coverage if some unknown |
| Sessions | Count finalized sessions starting in period |
| Average session | Total active duration of sessions starting in period / session count (full duration, not boundary-split total) |
| Games played | Distinct games with positive active time in period |
| Games started | Distinct first local start events in period; imported historical start dates unknown |
| Games returned to | Distinct games with explicit resume after deliberate pause in period |
| Stories completed | Distinct games first reaching story completion in period (replays can be shown separately) |
| Goals completed | Distinct goal completions in period |
| Attempts per completed goal | Mean linked attempt count for goals reached; historical estimates excluded or labeled |
| Time distribution | Mutually exclusive recorded session purpose: continue, first play, achievement hunt, replay, other; unknown shown separately |
| Spontaneous share | Spontaneous active time / total active time |
| Mood distribution | Counts and percentages of reported sessions only, plus coverage |
| Achievements | Supported unlocked/total snapshot; newly unlocked dates when supplied, otherwise changes between snapshots labeled |

No denominator => display “Not enough data”, not 0% or NaN. Use a weekly/monthly activity bar chart, summary metric cards and distribution bars. Averages and counts must explain what they represent. When only a short observation period exists, avoid broad behavioral claims.

### 8.2 Mood visualizations

Five emojis: 😣, 😕, 😐, 🙂, 😄; optional null is unreported, not neutral. Use two negative and two positive intensity colors; neutral has no colored highlight. For daily heatmap (P1), aggregate signed values −2, −1, 0, +1, +2 by arithmetic mean of reported sessions starting that local day; label as aggregate, show per-day counts and use a distinct unreported/no-session state. Mixed positive and negative reports may average to neutral; show tooltip or accessible detail. On activity rows use emoji and textual label so color alone is never the signal. Mood informs recovery suggestions but never an automatic score penalty.

### 8.3 Completion and review

Show title/artwork, achieved goal, tracked duration, attempts and sessions with explicit coverage labels. Offer mark goal reached, set achievement goal and keep active, queue achievement goal for later, or leave inactive. The review reminder links to `https://store.steampowered.com/app/{appid}/` using validated numeric AppID. Provide dismiss, open Steam, and (P1) remind later, shown in-app on next visit after due time. No push/email or writing platform required. A short review is optional and user-written on Steam.

## 9. System architecture and technology stack

### 9.1 Proposed architecture

A modular full-stack monolith is the recommended baseline. Next.js supplies React frontend and server-side route handlers, with domain services isolated from UI. This meets the coursework frontend/backend distinction without the deployment overhead of two separate applications. No separate Flask/FastAPI process is required. PostgreSQL stores persistent data.

```mermaid
flowchart TD
  B[Desktop or mobile browser] -->|HTTPS| N[Next.js web application]
  N --> F[React pages and components]
  N --> A[Authenticated route handlers]
  A --> S[Domain services: tracking, rotation, roadmap, analytics]
  A --> U[Authentication and session service]
  S --> D[(PostgreSQL)]
  U --> D
  S --> I[Server-only integration adapters]
  I --> ST[Steam Web API]
  I -. optional .-> IG[IGDB API]
```

The client never calls external authenticated APIs directly. Server-side rendered public pages serve metadata and semantic HTML; authenticated dashboard pages load private data per request and use client components for interactive timer, charts, dialogs and reordering. No user data is cached publicly. Use polling/refetch after actions and window focus to keep timer synchronized; WebSockets are not required.

| Layer | Proposed technology | Rationale |
|---|---|---|
| Language | TypeScript | Shared types, validation and fewer integration mismatches |
| Framework | Next.js App Router + React | Public static/server rendering, backend routes, responsive interface in one deployment |
| Styling | Tailwind CSS + reusable component primitives | Consistent tokens, responsive utilities and accessible controls |
| Charts | Recharts or accessible equivalent | Practical analytics; provide text/table alternative |
| Database | PostgreSQL | Relational constraints, transactions, aggregation and durable data |
| ORM | Prisma | Typed query layer and migrations; raw SQL migrations for partial indexes where needed |
| Auth | Better Auth with database-backed sessions | Avoid handwritten authentication; standard integration for Next.js |
| Validation | Zod | Shared input and server validation schemas |
| Testing | Vitest + Playwright | Domain unit tests, integration and browser flows |
| Deployment | Node.js LTS, Docker Compose for local/demo, HTTPS hosting | Reproducible environment; deployment choice depends on available resources |

Select compatible stable versions at project initialization and commit the lockfile. Do not rely on beta APIs. Validate the auth/ORM combination with a small login test before building application features. The stack is a proposed technical choice, not a user-mandated requirement.

### 9.2 Repository structure

```text
gamejourney/
  docs/                      specification, API contract, test evidence
  prisma/                    schema, migrations, seed
  public/                    local static assets
  src/
    app/                     public pages, auth pages, private layout, api routes
    components/              navigation, dialogs, cards, charts, timer
    features/                library, rotation, roadmap, activity, insights
    server/
      auth/                  authentication and ownership helpers
      db/                    client and repositories
      services/              game, session, rotation, planning, analytics
      integrations/          steam, igdb, external DTO mapping
    lib/                     shared types, validation, time and formatting
  tests/                     unit, integration, e2e
  .env.example               names only, never secrets
  compose.yaml
  Dockerfile
  README.md
```

### 9.3 Server responsibilities

- Authentication: issue/revoke sessions; authorize every user-specific read and write.
- Library service: upsert shared game metadata and user library records; retain user-entered state on sync.
- Session service: state machine, clock, interruptions, corrections and idempotency.
- Rotation service: capacity checks, atomic replacement and queue reorder.
- Planning service: observation, priority ranking, allocation and saved plans.
- Analytics service: period grouping, counts, coverage and mood aggregations.
- Integration service: HTTPS requests, rate limits, retries, caching, mapping and sanitized errors.

## 10. Database model

### 10.1 Conceptual entities

Identifiers for local records use UUIDs or ORM-generated collision-resistant IDs. SteamID64 is stored as a string (not JS Number). Steam AppID is an integer or validated numeric string. Timestamps use `timestamptz` UTC; date-only entries use a date and timezone. Durations are integer seconds. Use `NULL` for unknown data. All user-specific rows must be ownership-scoped.

| Table | Important fields and constraints |
|---|---|
| `user`, `auth_session`, `account`, `verification` | Auth library-managed schema; IDs, email, hashed credential, session expiry/revocation. Use library-generated migrations. |
| `user_settings` | user_id PK/FK, timezone, rotation_limit, reserve_percent, observation_started_at, optional capacity_override_minutes, review_reminders_enabled |
| `steam_source` | user_id unique, steam_id64 text, source_verified bool default false, sync_status, last_success_at, last_attempt_at |
| `game` | id PK, steam_app_id unique nullable for manual games, title, cover_url, igdb_id, metadata timestamps; manual games user-scoped or private association with no public exposure |
| `user_game` | id PK, user_id FK, game_id FK, activity_state, story_state, next_objective, difficulty, manual_priority, first_local_play_at, last_local_play_at, steam_owned nullable, unique(user_id,game_id) |
| `game_goal` | id, user_game_id FK, type, status, custom_label, remaining_minutes nullable, estimate_source, created_at, reached_at, superseded_at; at most one current open goal per game |
| `game_attempt` | id, user_game_id FK, optional goal_id, ordinal, state, start/end timestamps, restart_kind, estimated_historical_minutes nullable; unique(user_game_id,ordinal) |
| `gaming_session` | id, user_id, user_game_id, optional attempt_id, optional goal_id, state, tracking_mode (timer/manual), time_precision, start_at/end_at nullable, local_date/timezone, elapsed_seconds nullable, break_seconds nullable, active_seconds, play_mode, purpose, mood nullable, progress nullable, update_text nullable, stop_reason nullable, version, created_at/updated_at |
| `session_break` | id, gaming_session_id FK, start_at/end_at nullable for duration-only entries, duration_seconds, position; exact intervals validated for containment and overlap |
| `game_event` | id, user_game_id FK, optional session_id, goal_id, attempt_id, event_type, occurred_at/local_date, source, short_label, correction_of nullable |
| `rotation_slot` | user_id, user_game_id unique, position; unique(user_id,position); explicit committed state |
| `queue_entry` | user_id, user_game_id unique, position, reason, created_at; unique(user_id,position) |
| `steam_playtime_snapshot` | user_game_id FK, fetched_at, total_minutes, recent_minutes nullable, last_played_at nullable, unique snapshot/request identity |
| `achievement_definition` | game_id FK, api_name, title, description, hidden, icon_url, unique(game_id,api_name) |
| `user_achievement` | user_game_id FK, achievement_definition_id FK, unlocked nullable, unlock_at nullable, fetched_at, unique pair |
| `metadata_estimate` | game_id, source, goal_mapping, total_seconds, sample_count nullable, fetched_at; only qualified positive times |
| `roadmap` | id, user_id, month_start, capacity_minutes, reserve_minutes, source, coverage_days, version, timestamps; one current saved plan per month, revision strategy optional |
| `roadmap_item` | roadmap_id, user_game_id, goal_id nullable, allocated_minutes, position, estimate_source, manual_override, unique roadmap/game/goal as applicable |
| `observation_exclusion` | user_id, local_date or range, reason optional; excludes selected incomplete days from capacity calculation |
| `reminder` | user_id, user_game_id, kind, status, due_at, created_at; dismiss/snooze review or recovery |
| `sync_run` | id, user_id, provider, status, counts, sanitized error_code, start/end timestamp |
| `idempotency_record` | user_id, key, operation, request_hash, response reference, expiry; unique(user_id,key) |

### 10.2 Entity relationships

```mermaid
erDiagram
    USER ||--|| USER_SETTINGS : configures
    USER ||--o| STEAM_SOURCE : imports
    USER ||--o{ USER_GAME : owns_record
    GAME ||--o{ USER_GAME : describes
    USER_GAME ||--o{ GAME_GOAL : targets
    USER_GAME ||--o{ GAME_ATTEMPT : attempts
    USER_GAME ||--o{ GAMING_SESSION : tracks
    GAME_ATTEMPT o|--o{ GAMING_SESSION : groups
    GAMING_SESSION ||--o{ SESSION_BREAK : contains
    USER_GAME ||--o{ GAME_EVENT : records
    USER_GAME ||--o| ROTATION_SLOT : occupies
    USER_GAME ||--o| QUEUE_ENTRY : queues
    USER_GAME ||--o{ STEAM_PLAYTIME_SNAPSHOT : imports
    GAME ||--o{ ACHIEVEMENT_DEFINITION : defines
    USER_GAME ||--o{ USER_ACHIEVEMENT : unlocks
    USER ||--o{ ROADMAP : plans
    ROADMAP ||--o{ ROADMAP_ITEM : contains
    USER_GAME ||--o{ ROADMAP_ITEM : prioritizes
```

### 10.3 Integrity and indexes

- Foreign keys prevent orphaned sessions, attempts, goals and breaks. Enforce consistent user/game ownership across linked IDs using composite constraints or validated transactions; never trust a client-supplied user ID.
- Partial unique index on `gaming_session(user_id)` where state is RUNNING, PAUSED or FINISH_PENDING; partial unique index for a single open goal and a single open break. Use a transaction for capacity and slot changes.
- Check nonnegative durations, reserve 0–100, capacity range, valid time precision and legal state transitions. For exact intervals check overlap/containment in a locked transaction or exclusion constraint.
- Index `(user_id, start_at)`, `(user_id, local_date)`, `(user_game_id, created_at)`, queue positions, snapshot timestamps and completion events.
- Keep source metadata separate from user-entered data so synchronization cannot reset personal goals, progress, notes or rotation.
- Prefer reversible correction events and recomputation of derived data rather than storing conflicting aggregates. Discarded sessions excluded; delete user-owned data on account deletion; shared non-personal game metadata can remain. Manual games must not leak user content to other accounts.

## 11. Backend API contract

All paths below are proposed same-origin JSON endpoints under `/api/v1` except the auth library routes. Authenticated calls derive user from session. Responses use consistent success payloads, and errors such as `{ "error": { "code": "ROTATION_FULL", "message": "Choose a game to pause" } }`. Pagination for library/activity uses cursor or bounded page size (default 30, maximum 100). Validation errors 400/422, unauthenticated 401, inaccessible ownership-scoped resource 404, conflicts 409, throttling 429, upstream failures 502/503. State-changing endpoints use CSRF/origin protection and idempotency for retry-sensitive operations.

| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | `/api/auth/*` | Auth library routes, registration/login/logout/session |
| GET/PATCH | `/settings` | Read/update preferences; cap reduction validated transactionally |
| PUT | `/steam/source` | Set import source; require confirmation for changing source |
| POST | `/steam/sync` | Fetch/update owned/recent games, return status/counts |
| GET | `/steam/sync/status` | Last sync and error status |
| GET/POST | `/games` | List/search or manually add game |
| GET/PATCH | `/games/{id}` | Personal game detail and editable fields |
| POST | `/games/{id}/goals` | Set/supersede goal |
| POST | `/games/{id}/events` | Confirm story, goal, pause/recovery or retirement event |
| POST | `/games/{id}/attempts` | Begin or restart attempt |
| POST | `/games/{id}/achievements/sync` | P1: refresh supported achievements |
| GET | `/sessions/current` | Authoritative unfinished timer and server_now |
| POST | `/sessions/start` | Start timer (game, mode, purpose, optional attempt) |
| POST | `/sessions/{id}/pause` | Start break |
| POST | `/sessions/{id}/resume` | End break |
| POST | `/sessions/{id}/finish` | Freeze timer, pending summary |
| POST | `/sessions/{id}/finalize` | Validate edits, save optional fields/events |
| POST | `/sessions/{id}/discard` | Discard unfinished record |
| GET/POST | `/sessions` | List records / add manual session |
| PATCH/DELETE | `/sessions/{id}` | Correct/delete finalized record and linked events safely |
| GET | `/rotation` | Active slots, queue, capacity |
| POST | `/rotation/activate` | Activate when space exists, otherwise conflict |
| POST | `/rotation/replace` | Atomic pause and activation |
| POST | `/rotation/{id}/pause` | Release slot and optionally enqueue |
| PUT | `/queue/order` | Save explicit order, validate all IDs and no duplicates |
| GET | `/roadmaps/{month}` | Saved plan, actual activity and capacity evidence |
| POST | `/roadmaps/{month}/preview` | Calculate proposal without saving |
| PUT | `/roadmaps/{month}` | Save validated allocations / edits |
| GET | `/insights?from=&to=` | Aggregated statistics, coverage and mood |
| GET/PATCH | `/reminders`, `/reminders/{id}` | List and dismiss/snooze |
| DELETE | `/account` | Account deletion after reauthentication (P1 UI; documented procedure in P0) |

Example timer response (illustrative, not a live service):

```json
{
  "id": "session_123", "state": "PAUSED", "version": 2,
  "startedAt": "2026-12-06T14:00:00Z",
  "serverNow": "2026-12-06T16:30:00Z",
  "elapsedSeconds": 9000, "breakSeconds": 1800, "activeSeconds": 7200,
  "breaks": [{"startedAt":"2026-12-06T16:00:00Z","endedAt":null}]
}
```

Example rotation replacement request: `{ "activateGameId": "g5", "pauseGameId": "g1", "queueAtTop": true }`. Server validates both ownership and active states, checks timer conflict, commits both changes together, and returns new rotation. A stale/conflicting request does not partially apply.

## 12. External integrations

### 12.1 Steam Web API (required)

Official documentation distinguishes public host `https://api.steampowered.com` from publisher-only partner host. For this student application use public host with an appropriate Steam Web API user key, stored only on backend. Actual endpoint availability and key eligibility must be tested with the intended account before relying on them. Never use a publisher-only key or request the user's Steam password.

| Endpoint (public host) | Purpose |
|---|---|
| `IPlayerService/GetOwnedGames/v1/` | Visible owned games; request app info and include played free games where supported |
| `IPlayerService/GetRecentlyPlayedGames/v1/` | Recent games and recent/lifetime playtime where visible |
| `ISteamUserStats/GetPlayerAchievements/v1/` | P1: achievement status for a particular player/game when accessible |
| `ISteamUserStats/GetSchemaForGame/v2/` | P1: supported achievement definitions where available |

Use SteamID64 as import source, not a proof of identity. P0 local application authentication is separate from Steam import; label source as unverified. If verified Steam account linking is needed later, implement Valve's documented browser authentication/OpenID flow using a vetted library and validate returned identity server-side. Do not claim that public import bypasses privacy restrictions. Explain how user can make required game details visible if comfortable; manual use remains possible without changing privacy settings.

Sync workflow: validate source ID/URL, check cooldown, call endpoints on backend with timeout, parse response, upsert games and user associations transactionally, store timestamped playtime snapshots and return counts. Keep previous data if provider fails or returns ambiguous empty result. Never interpret a private/empty/failed response as ownership removal; do not reset personal history. Changing source requires explicit confirmation and separation from previous Steam snapshot identity; safest P0 behavior is to prevent switching once import exists until user explicitly disconnects/resets imported source (retain local data). No automatic mass achievement requests; fetch for selected game on demand and cache definitions. Proposed manual sync cooldown 5 minutes, background automation not required; optionally refresh when dashboard opens after a stale threshold with user-visible status. Use bounded retries/backoff for transient errors, honor provider throttling, and redact keys from logs. Validate external artwork URLs, restrict approved HTTPS hosts and use fallback imagery. Never proxy arbitrary URLs.

### 12.2 IGDB (optional enrichment)

IGDB offers game metadata and `game_time_to_beats` fields (`hastily`, `normally`, `completely`) in seconds with sample count when available. It uses Twitch application credentials; documentation describes free non-commercial access subject to terms. Backend acquires/caches app access token, matches Steam AppID using external game mapping, fetches metadata/estimates and records provenance. Name-only matching must not silently attach an uncertain match. Suggested mapping: hastily = rough main-story benchmark, normally = typical run benchmark, completely = full-completion benchmark; these are provider estimates, not personal predictions. No estimate means manual remaining time or unknown allocation. Steam alone satisfies the required external API if IGDB setup or coverage becomes a blocker. Respect artwork/metadata terms, rate limits and attribution as applicable.

### 12.3 Environment configuration

```dotenv
DATABASE_URL=
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=
STEAM_WEB_API_KEY=
IGDB_CLIENT_ID=
IGDB_CLIENT_SECRET=
APP_BASE_URL=
```

Use server-only variables; no external credentials in `NEXT_PUBLIC_*`, logs, committed files or browser requests. Keep `.env.example` with empty values. Test with actual credentials locally, separate fixtures from live data, and mark demo/seed content visibly.

## 13. Security, privacy, accessibility and SEO

### 13.1 Authentication and authorization

Use Better Auth with email/password and database sessions; use its established credential hashing and cookie mechanisms. Configure HttpOnly, Secure in production, SameSite appropriate to same-origin workflow, expiry and revocation. Validate session and ownership at each server operation, not just page navigation. Session IDs and secrets are never exposed in logs. Provide generic login errors and rate limits for authentication. Use HTTPS in deployment. Email verification/password reset require a configured mail service; do not expose an unrestricted production registration flow without deciding these controls. For local/coursework demo, use controlled accounts and clearly document any unimplemented mail flows. Never hand-roll password hashing or accept a Steam password.

### 13.2 Threats and mitigations

| Risk | Mitigation / evidence |
|---|---|
| SQL injection | ORM parameterization, validated filters, no unsafe raw SQL |
| XSS | React escaping, plain text notes, no unsanitized HTML, CSP where practical |
| CSRF | Same-origin checks, auth framework protections, CSRF token for custom mutation routes if needed; no state changes via GET |
| Broken object-level access | Ownership-scoped queries and negative cross-account tests |
| Credential guessing | Rate limiting, library password policy, generic errors |
| Session theft/fixation | HTTPS, secure cookies, session rotation/revocation via library |
| SSRF | Fixed API hosts, allowlisted artwork sources, validate numeric IDs and reject arbitrary URL fetching |
| Secret exposure | Environment variables, .gitignore, redacted logs, server-only integration modules |
| Duplicate or conflicting timer/rotation actions | DB transaction, unique index, version checks, idempotency |
| Personal data leaks via caches/SEO | Private dynamic responses, no-store, no public personal routes, noindex |
| Dependency vulnerability | Pin supported versions, lockfile, dependency audit and updates |

Privacy: collect only account identity and gaming data needed for features. Explain public Steam data import and optional moods/notes; do not share these records publicly. Provide deletion/export plan, backup policy and clear privacy notice. Account deletion must remove personal data and invalidate sessions; retention of backups should be documented. This is a technical privacy baseline, not a claim of legal compliance.

### 13.3 SEO and rendering

Public landing/help/privacy pages use server rendering or static generation with unique title, description, canonical, Open Graph metadata and meaningful headings. Generate `robots.txt` and sitemap containing only public indexable routes. Login/register and private `/app` routes use `noindex`; private content requires authentication regardless of robots rules. Use semantic landmarks, useful alt text, optimized images, descriptive links and responsive layouts. A crawler must be able to read landing text without client JS. Do not index individual private game records for SEO. Document this choice as appropriate to a personal application.

### 13.4 Accessibility and UX testing

Test keyboard-only use: start/pause/finish timer, replace rotation slot, edit roadmap, search/filter, select emoji, dismiss modal and navigate pages. Dialogs trap focus, restore it on close and support Escape unless an explicit confirmation protects unsaved work. Avoid announcing every timer tick to assistive technology; announce state changes. Charts include a data table or summary. Validate text contrast, zoom to 200%, responsive controls, touch targets, reduced motion and error messages. Use automated checks plus manual testing with at least the developer and one other participant if available; do not claim feedback that has not been collected.

## 14. Testing and acceptance criteria

### 14.1 Core cases

| ID | Scenario | Expected result |
|---|---|---|
| T01 | Register/login/logout, refresh authenticated page | Valid session persists, logout revokes access |
| T02 | User A requests User B's game/session ID | 404/denial; no data disclosed or modified |
| T03 | Import same Steam library twice | No duplicate user games; personal notes and statuses unchanged |
| T04 | API private/timeout/invalid response | Explain issue, retain previous library and sync timestamp |
| T05 | 6h timer with 15m + 90m breaks | 4h15m active, 1h45m breaks, one session |
| T06 | Refresh/close browser while running, reopen on mobile | Same session, correct elapsed duration based on timestamps |
| T07 | Pause in one tab, resume in another | Server state authoritative; stale/conflicting actions handled |
| T08 | Double-click start/finish/save or repeat request | At most one session and one completion event |
| T09 | Forgotten break added manually | Totals recomputed; invalid overlaps rejected |
| T10 | 8h manual session; active duration-only record | Accepted; unknown elapsed/break not falsely zero |
| T11 | Attempt to create fifth committed game | Replacement required; displaced game placed top by default |
| T12 | Play spontaneous game while rotation full | No slot removed; time recorded as spontaneous |
| T13 | Reduce cap below occupancy | Requires explicit choices; no silent pauses |
| T14 | Story complete then choose achievements | Story remains finished; new goal separate, slot retained or freed by choice |
| T15 | Recently paused game recovered | Last note/objective and attempt preserved; new attempt only if chosen |
| T16 | 42h over 28 days, 30-day month, 25% reserve | 45h capacity, 11.25h reserve, 33.75h planned |
| T17 | No observed history; unknown estimates | Provisional/no estimate; no invented completion dates |
| T18 | Manual queue and roadmap overrides | Recommendations respect order; preview doesn't overwrite saved plan |
| T19 | Mood reports: good, neutral, bad, null | 3 reported; one positive, neutral and negative each; null excluded |
| T20 | Steam delta 6h and local active 4h15m | Display separately; no double counting or fabricated breaks |
| T21 | Session crosses midnight or DST boundary | UTC duration correct; local date allocation correct for exact intervals |
| T22 | Completion reminder dismissed | No repeated reminder for same completion unless intentionally reset |
| T23 | Invalid duration, duplicate queue IDs, unauthorized mutation | Rejected consistently; no partial state change |
| T24 | Mobile widths and keyboard-only flows | All core features accessible, no overflow or hidden controls |
| T25 | Public page HTML and private routes | Public metadata/headings render; private data requires login and is not indexable |
| T26 | Achievement unavailable or game has none | Distinguish unavailable from zero achievements; no false 100% |
| T27 | Edit/delete session linked to completion event | Explicitly reconcile affected event and recompute metrics; no phantom completion |
| T28 | External credentials checked in browser/network/build | No secret present in frontend or logs |

### 14.2 Test strategy

Unit: timer arithmetic, interval validation, timezone grouping, scoring, capacity/reserve, mood denominator, state transitions. Integration: PostgreSQL constraints, auth ownership, idempotency, concurrent timer/rotation, mocked Steam adapter failures and imports. End-to-end: onboarding, import, full timer session, rotation replacement, roadmap, analytics, responsive navigation and review reminder. Include at least one real Steam import and document the account visibility prerequisites; mocked API alone is not proof of live integration. Seed fixtures only for repeatable test/demo data, clearly labeled. Store screenshots and test output in docs. Record actual results, failures, fixes and remaining limitations.

### 14.3 Definition of done

P0 is complete only when: a user can authenticate, import a visible Steam library through the backend, classify a game, start/pause/resume and save a session, enforce rotation cap, generate and save a roadmap, view analytics derived from persisted data, and use all of these on mobile and desktop. Core flows pass tests, private data is protected, public metadata exists, and the README allows another person to run the application. A static prototype or fixture-only frontend does not qualify as complete. P1 items that are not finished are listed honestly as limitations, not presented as implemented.

## 15. Implementation plan and coursework evidence

The supplied coursework specifies front end, back end, user session management, external API through back end, responsive design, SEO, database, and UI/UX. It also assesses web security, accessibility/usability and demonstration of a functional application. Submission is a PDF report of at most 2,750 words via TSI LMS/Moodle on 13 December 2026 at 23:59; code is demonstrated to teaching staff. The specification is intentionally longer than the report and should not be submitted unchanged.

### 15.1 Suggested build sequence (6–13 December)

The dates are a proposed priority schedule, not a guarantee of implementation speed. Keep a working vertical slice at every stage; defer P1 rather than sacrificing core functionality or the report.

| Date | Deliverable / exit condition |
|---|---|
| 6 Dec | Create repo, Next.js/DB/auth spike, migrations, Steam key/API smoke test, wireframe tokens and responsive shell |
| 7 Dec | Registration/login, public landing/SEO baseline, library adapter, real import and manual fallback |
| 8 Dec | Game details, goals, session state machine, timer controls and persistence |
| 9 Dec | Breaks/manual logging, session edits, attempts and rotation cap/replacement/queue |
| 10 Dec | Roadmap calculation and saved plan; basic analytics and optional mood/updates |
| 11 Dec | Recovery card, completion event/review reminder, responsive and accessibility refinements; achievements if core stable |
| 12 Dec | Integration/E2E/security tests, usability feedback, evidence screenshots, report draft |
| 13 Dec | Fix blockers, run demo from clean environment, finalize and submit PDF before deadline |

Use a small clickable UI shell with seed records first, then replace each slice with real backend immediately. Do not spend the first half of the week polishing static pages that cannot demonstrate the required functionality.

### 15.2 Coursework traceability

| Coursework element | Implementation | Evidence to collect |
|---|---|---|
| Frontend/back end | React pages + Next.js route handlers/domain services | Architecture diagram, live interaction, request/response |
| User sessions | Auth library + database sessions | Login/logout, refresh, unauthorized request denial |
| External API via backend | Steam adapter, optional IGDB | Real import screenshot, sanitized network/server output, error case |
| Responsive design | Shared UI + breakpoints | Same workflow on desktop/mobile screenshots |
| SEO/rendering | Public server/static pages, metadata, sitemap, robots | Page source, metadata checks, Lighthouse |
| Database | PostgreSQL relational schema and migrations | ER diagram, persisted session/library/roadmap records |
| UI/UX/accessibility | Wireframes, accessible controls, usability tasks | Before/after feedback, keyboard tests, responsive checks |
| Security | Auth, authorization, validation, secure cookies, CSRF controls | Cross-account test, invalid input test, secret handling |
| Functionality/demo | End-to-end P0 workflow | Demonstration script, screenshots, test summary |

Suggested report allocation (maximum 2,750 words; example 2,500 words total): domain/problem 300; requirements 350; architecture/stack 400; sessions and security 350; external API/database 400; responsive design/SEO/accessibility 350; testing/results/limitations 250; conclusion 100. Adjust to the official structure and actual work. Explain why technologies were chosen rather than merely naming them. Include only results supported by implementation and tests. The coursework rubric rewards clear justification and well-functioning features rather than feature count alone.

### 15.3 Demo script

1. Open public landing and sign in; show source/rendered metadata if asked.
2. Synchronize Steam using a visible test account; show live library and filters.
3. Open an unfinished game (Cult of the Lamb example if available); set goal and next objective.
4. Start timer, pause/resume, refresh page, finish with emoji/update; show persisted history and correct totals.
5. Fill four slots and attempt a fifth; replace one and show it at queue top.
6. Generate roadmap from labeled seed observation or actual data; adjust reserve and save.
7. Open insights and verify mood/time counts; show review reminder via a confirmed completion test.
8. Repeat key controls on mobile viewport; demonstrate authorization/error handling. Explain Steam vs tracked time and external restrictions.

## 16. Risks, assumptions and references

### 16.1 Open implementation decisions and limitations

- **Steam access:** documentation confirms interfaces, not successful access with the intended credentials. Verify key availability, public game details and game-specific achievements immediately. Private or unsupported data requires fallback; do not bypass privacy settings.
- **Steam identity:** manually supplied SteamID64 is an unverified import source, not ownership verification. Verified Steam login can be added later; local account authentication covers current coursework session requirements.
- **Time estimates:** no source can provide exact remaining story time for every player. IGDB optional; manual estimate/unknown allocation remains usable. Imported Steam time cannot reconstruct actual past sessions or breaks.
- **Tracking:** web app does not detect game launch or inactivity; manual timer and Steam aggregate sync are the agreed initial methods. A closed browser does not pause timer automatically. No native helper needed.
- **Observation:** seven-day development window is insufficient to collect a genuine four-week personal dataset before submission. Use explicitly labeled seed/demo data for analytics demonstration and real data for smoke tests. Do not present synthetic statistics as personal history.
- **Scope:** achievements, detailed heatmap and richer recovery may be delayed behind the P0 vertical slice. These remain part of the agreed product vision. No calendar, mandatory reviews or journals introduced.
- **Defaults proposed here:** Next.js/TypeScript/PostgreSQL stack, Better Auth, manual Steam source linking, 28-day observation, 25% reserve, 1–10 adjustable rotation range, 14-day recovery threshold, 12h stale warning, 2h unknown-estimate allocation, scoring weights, responsive breakpoints and token details. These can be tested and adjusted without changing the product philosophy.
- **Deployment/security:** hosting availability, external credentials, email delivery, actual accessibility/performance results and account deletion/export implementation are not yet verified. Document any incomplete functionality in the final report.

### 16.2 Sources and references

Coursework basis: *Web Development and User Experience*, UFCE4W-30-2, assessment specification, 2026/2027, supplied `Web_Development_Coursework.docx`, pp. 1, 3–5. Product basis: agreed GameJourney concept and user feedback in the AntKur project conversation; video inspiration as described by the user, not independently transcribed: https://youtu.be/L6RJfWjm-QE .

Technical references reviewed 6 December 2026:

1. Valve, Steamworks Web API Overview — https://partner.steamgames.com/doc/webapi_overview?language=english
2. Valve, IPlayerService interface — https://partner.steamgames.com/doc/webapi/iplayerservice?language=english
3. Valve, ISteamUserStats interface — https://partner.steamgames.com/doc/webapi/ISteamUserStats?language=english
4. IGDB API documentation, authentication, external games, time to beats — https://api-docs.igdb.com/
5. Next.js authentication guide — https://nextjs.org/docs/app/guides/authentication
6. Next.js metadata API — https://nextjs.org/docs/app/api-reference/functions/generate-metadata
7. Better Auth email/password — https://better-auth.com/docs/authentication/email-password
8. Better Auth session management — https://better-auth.com/docs/concepts/session-management
9. Better Auth Next.js integration — https://better-auth.com/docs/integrations/next

Further implementation standards to consult: WCAG 2.2 (https://www.w3.org/TR/WCAG22/); OWASP Cheat Sheet Series (https://cheatsheetseries.owasp.org/). These are recommended implementation references, not claims that the application already conforms.

---

**End of specification — v1.0.** The next engineering artifact should be a repository with the proposed structure, initial schema migrations and a working authentication + Steam import vertical slice. This document is the baseline against which implementation and coursework evidence can be checked.
