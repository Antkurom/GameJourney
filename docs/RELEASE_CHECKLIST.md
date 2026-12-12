# GameJourney — release candidate checklist

Source: Web_Development_Coursework.docx, sections 1–3 and Module Details (UFCE4W-30-2, Web Development and User Experience). Submission: TSI LMS/Moodle, 13 December 2026 at 23:59; PDF report, maximum 2750 words. Demonstrate the project code to teaching staff and be ready to answer questions. The following is a verification plan, not a claim that the tests have been performed.

| Coursework requirement | Existing implementation / evidence to collect |
| --- | --- |
| Front-end and back-end | Next.js React workspace; server components and authenticated mutation endpoints. Demonstrate an end-to-end preference/session update. |
| User session management | Better Auth, persistent database-backed sessions; registration/login/logout and protected routes. Verify anonymous denial, two-user separation and logout. |
| External API using back-end | Steam library import and metadata. Demonstrate actual successful import, server-only key, privacy/API error handling. |
| Responsive design | Desktop sidebar, mobile navigation, responsive grids/forms. Test mobile and desktop on deployed version. |
| SEO optimization elements | Existing public landing metadata; private workspace noindex. Check actual production metadata, semantic heading hierarchy, public canonical, robots policy and sitemap; add missing essentials in release candidate. |
| Database communication | Prisma + PostgreSQL; local Docker and Neon production. Demonstrate data persistence, migrations, relational constraints and scoped queries. |
| UI/UX practices | Optional onboarding, collection-based organization, feedback, flexible planning. Verify keyboard navigation, focus, contrast, readable controls and real usability observations. |
| Rendering (overview in task) | Public static rendering; authenticated server-rendered workspace; client timer and interactive forms. Capture production build route list and explain why these choices were made. |
| MO4 web security | Auth, origin checking, ownership checks, validation, secret handling, HTTPS. Verify cross-account resource access, invalid mutations, session handling, dependency audit and review registration abuse/privacy. A zero-vulnerability dependency audit does not prove security. Rotate exposed credentials if not already done. |
| MO2 usability testing / MO3 external audience | Obtain feedback from actual testers, record tasks, observed problems and changes; distinguish tested results from planned tests. |

## Report content (recommended by brief)
- Domain analysis and application description.
- Functional and non-functional requirements.
- Architecture overview.
- Discuss and justify the selected approaches to session management, responsive design, SEO and database communication.
- Overall application description, with evidence of implementation and testing.
- Consistent technical-document style, max 2750 words, PDF. Include clear arguments for decisions (the excellent rubric specifically requires this).

## Before submission
- Run automated tests, lint, production build and audit; record results.
- Test live domain in private browsing and on mobile; register distinct accounts and verify record isolation.
- Check SEO and accessibility, then address material issues only. Do not invent feedback or test results.
- Save a stable Git commit and verify Vercel production source matches it.
- Capture screenshots of main workflows and final user feedback. Prepare a short demonstration and PDF report; do not rely only on screenshots or deployment success.
