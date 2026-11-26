<div align="center">

<img src="docs/brand/app-icon.svg" width="76" alt="Tars logo" />

# Tars

**A personal goal-tracking app for money, exercise (strength and running), studying and reading — built mobile-first.**

One screen that answers a single question: *am I on pace this week?*

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=next.js)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Tests](https://img.shields.io/badge/tests-698%20unit%20%2B%20358%20e2e-0B6B4F?style=flat-square)](#how-i-verified-it)

<img src="docs/screenshots/home.png" width="230" alt="Home screen" />
<img src="docs/screenshots/finance.png" width="230" alt="Finance screen" />
<img src="docs/screenshots/workout-session.png" width="230" alt="Live workout session" />

</div>

> **The interface is in Brazilian Portuguese on purpose** — it is a personal app for daily use in Brazil. Code, comments and documentation are in English.

---

## The brief

I wrote a product spec for an app I actually wanted to use: a single place to track **spending, workouts, study time and reading**, with fast logging and a history I can trust. The full spec lives in [`docs/especificacao-app-pessoal.md`](docs/especificacao-app-pessoal.md).

The spec is deliberately opinionated about the hard parts, and those constraints are what make the project interesting:

- Money must be exact. Dates must survive timezones. A week starts on Monday.
- Changing a goal today must **not** rewrite what last month's goal was.
- Editing a workout plan must **not** rewrite workouts already performed.
- A timer must survive a reload, a locked screen and an app switch.
- The AI may *propose*, but may never *save* without explicit confirmation.

Most of the engineering effort went into honoring those rules, not into drawing screens.

## The first decision: prove the experience before building a backend

The spec asks for Supabase, auth and AI. I deliberately **did not start there**.

The riskiest part of a personal productivity app is not persistence — it is whether the owner actually opens it every day. So phase zero ships the **entire interface running on realistic mock data**, with every business rule already implemented and unit-tested, so the experience can be judged on a real phone before a single table exists.

That choice shaped the architecture: all business logic lives in pure, dependency-free functions, and the screens read through a single data layer. Swapping mock storage for a real database meant rewriting **one folder**, not the app — and that is exactly what happened in the second phase (see [The backend](#the-backend)).

```
Screens
  ├─▶ src/data     reads and writes      → demo adapter (browser) or remote adapter (Supabase via the server),
  │                                        chosen per deploy; the screens cannot tell which
  └─▶ src/domain   every calculation     → pure functions, no React, no I/O
```

---

## The screens

### Home — pace at a glance

The home screen answers "am I on track?" in one scroll. A single hero number for the month, four one-tap actions, and one row per weekly goal with a progress bar. Alerts are capped at two so the screen never turns into a wall of warnings.

Progress is always phrased with numerator, denominator and period — `1 de 4` (1 of 4) this week — never a bare percentage.

<div align="center">
<img src="docs/screenshots/home.png" width="250" alt="Home" />
<img src="docs/screenshots/home-dark.png" width="250" alt="Home in dark mode" />
</div>

### Money — where it went, and whether I am within budget

The month's **result** (income minus expenses) leads, followed by spending per category against its budget. Filters are hidden behind a button: the common case is reading the list, not filtering it.

Logging an expense opens a numeric keypad first, with recent categories and saved shortcuts — the daily action takes two or three taps.

<div align="center">
<img src="docs/screenshots/finance.png" width="250" alt="Finance" />
<img src="docs/screenshots/quick-entry.png" width="250" alt="Quick expense entry" />
<img src="docs/screenshots/finance-dark.png" width="250" alt="Finance in dark mode" />
</div>

### Training — a session you can run at the gym

Starting a workout pre-fills every set with **what you lifted last time**, so confirming a set is one tap. The live session is kept on the device and only written on finish: gyms have bad signal, and an abandoned session should never pollute the history or count toward the weekly goal.

When every planned set last time reached the top of the rep range at the same load, the exercise card suggests the next load (**double progression**), with the reason spelled out; it is applied with one tap, never silently. Finishing asks one question, "how did it feel?" (four levels, or skip). A monthly summary turns the log into a picture without any AI: sessions vs last month, weeks on goal, sets per muscle group, records, what progressed and what has stalled for three or more sessions. Exercises can be linked to a built-in library (equipment, muscles, movement pattern), which is what sets the load step and what the training plan builds on.

**Training plan.** A short questionnaire (goal, experience, days, time per session, where you train, optional health questions behind an explicit consent screen, priorities and one free-text note) produces a plan as regular workout templates. The app's rules build the skeleton — split, slots, sets, rep ranges, what fits in the time, and a closed list of allowed exercises per slot filtered by equipment, sore regions and experience — and the AI (Groq) only picks within those lists and explains, through strict structured output whose schema enumerates each slot's options. Anything invalid gets one retry and then falls back to the rules' own plan, so a valid plan always comes out, with or without AI. You review it, swap any exercise for an equivalent one, and accepting creates the templates (archiving the old ones by default) in a single atomic command.

<div align="center">
<img src="docs/screenshots/workout.png" width="250" alt="Training" />
<img src="docs/screenshots/workout-session.png" width="250" alt="Live session with rest timer" />
</div>

### Exercises — strength and running

The bottom-nav tab is **Exercises**, with two real routes inside it, like Study and Reading: **Strength** (`/treino`, the session screen above) and **Running** (`/treino/corrida`). Running is logged by hand and as fast as possible: one button at the top, a date that defaults to today, and **distance is optional** — "I ran today" is a complete record, and the distance can be filled in (or corrected, or removed) later. Duration and a note live under a "details" fold that opens by itself when you edit a run that has them.

What the screen answers: how far this week (against an optional weekly km goal), how many runs, on how many days, and the latest runs — with a full, paginated history. Pace (min/km) is *derived* from distance and duration, never stored.

### Water — one tap, then the context

Water is the one habit I do many times a day, so it gets a **one-tap counter on Home, above the weekly card**, and its own screen (`/agua`). A big drop adds the selected portion; next to it are three portions — a glass (100 ml), a bottle (500 ml, selected by default) and a large bottle (1 L) — drawn as small SVGs in the app's own stroke style and **editable**, since a "glass" is different for everyone. Picking a portion adds nothing; only the drop does, and its label always says how much it will add. A wrong tap is fixed in place: an **Undo** button appears in the card header for a few seconds (it lives in the header, which never changes height, so it can't push the drop out from under the thumb).

The daily goal is in litres and stored as integer millilitres per day. The card shows today's total, what's missing, "x of 7 days on goal" and the current streak (today never breaks it while it is still in progress); passing the goal is a success state, never red. The detail screen adds today's log (each tap is its own removable record), a manual entry for a different amount or a forgotten sip from today or yesterday, a week chart with the goal line, a month calendar (darker means closer to the goal; tap a day for its records) and a **rhythm of the day** — how the last 30 days split between morning, afternoon and night, with one computed sentence once there's enough data. There are no push reminders (out of scope); instead, between 2 pm and 10 pm Home shows a quiet in-app note when the day is behind pace.

Every tap is a row with its own id and an instant, not a per-day counter: a counter can't be made idempotent (a lost response would add twice), can't undo the exact tap and loses the time of day. The day is derived from the instant in `America/Sao_Paulo` on both sides, so a tap at 11:58 pm and one at 12:01 am land on different days — covered by a parity test and by an end-to-end test that crosses midnight with the browser's clock.

### Breathe — a pause, not a task

A quiet wind icon in the header opens `/respirar`: a small orb of light with a simple face that breathes with you. It closes its eyes as the session starts, inflates and blushes on the inhale, and makes an "o" and puffs out air on the exhale. Tap to start, tap to stop; a thin bar and the phase name ("Inspire", "Segure", "Expire") follow the same clock. Coherent breathing (5 s in, 5 s out) is the default; a pill shows the current rhythm and unfolds into a card with the longer-exhale, box and 4-7-8 options. One `requestAnimationFrame` reads `performance.now()` and drives every element through CSS variables, so nothing drifts; it respects reduced motion, pauses in the background and keeps the screen awake while running.

### Studying and reading

The study timer is driven by timestamps, not by a running counter, so it survives a reload, a background switch and a locked screen. Reading is logged as "I was on page X, now I'm on page Y" — the app derives pages read, so edits and deletions always recompute cleanly.

<div align="center">
<img src="docs/screenshots/studies-dark.png" width="250" alt="Study timer" />
<img src="docs/screenshots/reading.png" width="250" alt="Reading" />
</div>

### Assistant — proposes, never saves

Natural-language logging ("I spent 42 reais at Outback yesterday") produces an **editable proposal**. Nothing is written until the user confirms, and confirming twice cannot create two entries. Summary answers are computed from the same domain functions that render the screens, so the assistant can never disagree with the UI.

In this phase the parsing runs locally, which keeps the interaction honest to review before paying for an API.

<div align="center">
<img src="docs/screenshots/assistant.png" width="250" alt="Assistant" />
</div>

---

## The rules that actually drive the product

This is the part of the spec I care most about, and where the tests are concentrated.

| Rule | Why it matters | Where it lives |
| --- | --- | --- |
| Money is **integer cents**, never floats | `R$ 3.500 − R$ 42` must be exactly `R$ 3.458,00`, forever | [`domain/money.ts`](src/domain/money.ts) |
| It is called **"result of the month"**, not "balance" | It is the sum of what was logged, not a bank balance — the wording avoids a false promise | [`domain/finance.ts`](src/domain/finance.ts) |
| Business dates are `YYYY-MM-DD`; instants are epoch ms | A purchase at 23:30 in São Paulo belongs to *that* day, not to the UTC one | [`lib/dates.ts`](src/lib/dates.ts) |
| Goals carry a **validity date** | Raising this week's target must not retroactively change whether March was met | [`domain/goals.ts`](src/domain/goals.ts) |
| Sessions snapshot the plan | Renaming or reordering a workout plan must not rewrite sessions already performed | [`domain/workouts.ts`](src/domain/workouts.ts) |
| The timer stores timestamps + accumulated time | A counter stops when the phone sleeps; a timestamp does not | [`domain/studies.ts`](src/domain/studies.ts) |
| Pages read = `end − start` | The page you were on when you registered the book is not "read this week" | [`domain/reading.ts`](src/domain/reading.ts) |
| A run's **distance is optional and never zero** | "I ran, but I don't know how far" must not become "0 km": a run without distance still counts as a run and marks the day, but adds no kilometres, and no screen shows a 0 km total built from missing data | [`domain/running.ts`](src/domain/running.ts), [`running-text.ts`](src/domain/running-text.ts) |
| Distance is **integer metres**, parsed from text without floats | `5,2` and `5.2` are both 5200 m, `1,005` is 1005 m (a float gives 1004.9999…), `12,5` never becomes 125, and an unparseable entry is refused instead of silently turned into another number | [`domain/running.ts`](src/domain/running.ts) |
| Runs, active days and distance are **three different counts** | Two runs on one day are 2 runs, 1 day, and the sum of the *reported* distances | [`domain/summary.ts`](src/domain/summary.ts) |
| A run can't be in the future — **decided by the server's clock** | A phone with the wrong clock must not be able to log tomorrow's run; the database trigger uses the app's time zone, and also blocks direct table writes | [`migrations/…_running.sql`](supabase/migrations/20261014000013_running.sql) |
| A retry after a lost response **doesn't duplicate** | The run's id is created when the form opens and re-sent on every retry, so "saved on the server, the answer never arrived" is the same record, not a second one | [`components/running/run-sheet.tsx`](src/components/running/run-sheet.tsx) |
| Only **finished** sessions count toward goals | A workout in progress is not an achievement | [`domain/summary.ts`](src/domain/summary.ts) |
| Progress bars clamp to 0–100%, the real number stays in text | A 208% month should read as 208%, while the bar stays sane | [`domain/progress.ts`](src/domain/progress.ts) |
| The weekly streak is forgiving | The current, unfinished week never breaks a streak — motivation shouldn't punish Tuesday | [`domain/streaks.ts`](src/domain/streaks.ts) |
| Home computes its summary locally | Opening the app must never cost an AI call | [`domain/attention.ts`](src/domain/attention.ts) |

A few decisions diverge from my original spec. Each one is written down with its reasoning in [`docs/decisoes.md`](docs/decisoes.md) — including goals-by-validity (which replaced four separate goal tables) and keeping the live workout on-device.

---

## Architecture

```
src/
  domain/      Pure business rules and the command language. No React, no I/O, fully unit-tested.
               money · dates/periods · goals · summaries · streaks · commands · reducers · Zod command schemas
  data/        The only way screens reach data. One contract, two adapters picked per deploy:
               demo/   fake data in the browser (development, previews, E2E)
               remote/ Supabase through the server, optimistic updates, TanStack Query
  server/      server-only: auth, Supabase client, command execution, AI assistant, env validation, logging
  components/  Screens per module (finance, workouts, studies, reading, home, catalog)
               plus shared primitives (progress, sheets, empty states).
  app/         Routes: (tabs) with the floating nav, (sub) for full-screen flows, plus /api route handlers.
  lib/         Constants, timezone-safe dates, formatting, security headers.
supabase/      Migrations (schema, RLS, functions) and database tests that run on an in-process Postgres.
e2e/           Playwright flows: demo mode, and live mode against a fake Supabase + a fake OpenAI-compatible AI API.
```

Rules that keep it honest:

1. **Screens never compute business values inline.** Totals, goals and periods all come from `src/domain`, which is why the home screen and each module can never show different numbers for the same period.
2. **Screens never import an adapter.** They depend on `@/data` only.
3. **Every change is a command.** `applyCommand(state, command)` is a pure reducer: it is the optimistic update in the browser, the whole of demo mode, and the specification the database must match (see below).
4. **Design tokens live in one file.** The entire palette — Emerald Pine `#084734`, Lime Glow `#CEF17B`, Green Tea `#CDEDB3` — is defined at the top of [`globals.css`](src/app/globals.css), in light and dark variants.

The logo is four identical vertical blades, offset from one another: the segmented monolith of the robot the app is named after, caught mid-stride. The heights are deliberately equal — blades of *different* heights read as a bar chart, which is exactly what a goal-tracking app should avoid looking like. It inherits `currentColor`, so one shape serves the header, the app icon and both themes ([`logo.tsx`](src/components/brand/logo.tsx), [`docs/brand/`](docs/brand)).

### Interface details worth calling out

- Floating glass navigation bar with a **single pill that slides** to the tapped icon. The target is set on tap rather than after navigation resolves, because waiting left the pill frozen for ~160 ms and the motion felt broken. It respects `prefers-reduced-motion`.
- Touch targets are at least 44 px; the shadcn/ui defaults were adjusted upward for that.
- Safe-area insets, no horizontal scroll at 375 px, and installable to the iOS home screen via a web manifest.
- If the JavaScript never boots, an inline script explains why instead of leaving a skeleton spinning forever.
- A 3.65-second branded launch animates the four logo blades, then fades into the loaded app. It runs only on a full page load: coming back to the app (installed or in a browser tab) and internal navigation never replay it, and forms/timers are left as they were. Reduced motion uses a brief static reveal. Thirteen portrait iPhone startup images match the logo and background before JavaScript starts; the native handoff still needs verification on a physical iPhone.

---

## The backend

Supabase (Postgres, Auth, RLS) behind Next.js route handlers and Server Actions, deployed on Vercel's free plan. Decisions and their reasons are in [`docs/arquitetura-backend.md`](docs/arquitetura-backend.md); setup is in [`docs/setup-supabase.md`](docs/setup-supabase.md) and [`docs/setup-vercel.md`](docs/setup-vercel.md).

- **One owner, enforced in the database.** Sign-up is disabled; every table has row-level security and **composite foreign keys** `(parent_id, user_id)`, so a row can never point at another user's data even through a direct API call. A test fails if any table lacks RLS, or if a database function becomes callable by anonymous users.
- **The browser never talks to Supabase.** No client-side key, no service role anywhere; the CSP is `connect-src 'self'`. All reads and writes go through the server, which revalidates the session on every request (the proxy is only an optimistic redirect).
- **Idempotent by construction.** Ids are UUIDs generated on the device and writes are `INSERT … ON CONFLICT DO NOTHING`, so a double tap or a retry can never duplicate an expense, a workout or a timer.
- **The database is a second implementation of the same rules.** Each command runs through the TypeScript reducer *and* the SQL function, and a parity suite requires identical state and identical error messages after every step. I validated that suite by breaking SQL rules on purpose and checking it noticed.
- **The assistant proposes; it never saves.** Its tools run the same pure functions that feed the screens, so its numbers are the screen's numbers. It has no write tool; a proposal carries a stable id that becomes the transaction id on confirmation. Usage is capped per minute, per day and per month **in the database before the model is called**, and if the limits cannot be checked the model is not called at all. With no provider configured the whole app still works.
- **An honest offline story.** The service worker caches only static files and an offline page — never screens, API responses or anything financial. Offline, an action fails with a clear message instead of pretending it saved.

## How I verified it

| Layer | What it covers |
| --- | --- |
| **1,067 unit and database tests** (Vitest) | Money arithmetic, timezone boundaries, goal validity, timer logic, command reducers and schemas, the AI tools and orchestration (with a scripted model), the OpenAI-compatible adapter (Groq / xAI) against a local fake API, the service worker policy (running the real `sw.js` in a sandbox), security headers — plus **a real Postgres (PGlite) running the actual migrations**: row-level security with two users, constraints, idempotency, midnight in the app's timezone, AI usage limits, and the reducer-vs-SQL parity suite |
| **228 demo-mode end-to-end flows** ([`e2e/flows.mjs`](e2e/flows.mjs), [`e2e/running.mjs`](e2e/running.mjs), [`e2e/profile.mjs`](e2e/profile.mjs) and [`e2e/water.mjs`](e2e/water.mjs), Playwright; the water suite even crosses midnight with the browser's clock) | Logging and deleting an expense and watching totals recompute, a full workout including a reload mid-session, the timer surviving a refresh, reading 30 → 50 counting as 20 pages, and double-tap protection on every confirm |
| **215 live-mode end-to-end checks** ([`e2e/live.mjs`](e2e/live.mjs)) | The real production build against a **fake Supabase** (Auth + PostgREST over the real migrations) and a **fake AI API**: login and password reset (including an email scanner opening the link first), R$ 3.500 − R$ 42 = R$ 3.458 persisting across reloads, the server going down mid-save, a timer visible from a second device with a skewed clock, creating plans/categories/books from an empty account, the assistant end to end, usage limits stopping the provider call, a deploy with AI off, security headers, export, health, cron auth, and the offline fallback |
| **Build & static checks** | `tsc --noEmit`, ESLint (also on the E2E scripts), `npm audit` for production dependencies, and a build that **fails** when the live-mode configuration is incomplete |

Two things I want to be upfront about. The fakes prove the integration without keys, but they are not Supabase or the model provider, so on 2026-10-07 I also ran the app **once against the real services** with a throwaway user (created and deleted by a script kept outside the repo, so the service key never touched the app): the migrations applied to the real project, row-level security was confirmed on all 18 tables and anonymous access to tables and `get_snapshot` is refused, login set an `httpOnly` session cookie verified through the project's JWKS, R$ 3.500 − R$ 42 = R$ 3.458 persisted in the real Postgres, and the assistant answered and proposed through the real Groq API (and its usage was recorded in `ai_usage`). **Still not validated:** a physical iPhone, a real Vercel deploy, and the password-reset email through Supabase's real mailer. The test pass also earned its keep: the live suite caught a login page that reloaded in a loop after a 401, a malformed `Permissions-Policy` header, and an unused font; the real-service run caught the login form clearing the e-mail after a wrong password, and a session cookie readable by JavaScript.

```bash
npm test                # unit + database tests (no Docker needed)
npm run test:e2e        # demo-mode flows (needs `npm run dev` running)
npm run test:e2e:running # running flows in demo mode (same server)
npm run test:e2e:profile # display-name editing in demo mode (same server)
npm run test:e2e:live   # live-mode flows (builds and starts everything itself)
npm run test:splash     # launch, resume without splash, accessibility and recovery flows
npm run lint            # ESLint
npm run build           # production build
```

---

## Running it

Requires Node 20+ (developed on 22).

```bash
npm install
npm run dev       # http://localhost:3000, and your machine's IP on the same network
```

**To try it on a phone:** open `http://<your-ip>:3000` in Safari, then *Share → Add to Home Screen*. The dev config detects local network addresses automatically, so the app is reachable from the phone without extra setup.

By default the app runs in **demo mode**: it seeds itself with realistic data generated relative to today, is labeled **Demo** in the header, and can be reset from Settings. Nothing leaves the browser.

If `npm run dev` restarts in a loop with `ENOSPC … file watchers`, the system's inotify limit is exhausted (an editor watching many projects does it). Use `npm run dev:poll`, or raise `fs.inotify.max_user_watches`.

**Live mode** (real data) is selected per deploy with `NEXT_PUBLIC_APP_MODE=live` and needs Supabase and, optionally, an AI provider. Copy [`.env.example`](.env.example), then follow [`docs/setup-supabase.md`](docs/setup-supabase.md) and [`docs/setup-vercel.md`](docs/setup-vercel.md). A live build with a missing variable fails with the list of what is missing.

---

## Status and what comes next

**Done:** the full interface (including running — manual log, weekly km goal, history — and the water counter with its goal, history and insights); every business rule, tested; accounts and persistence on Supabase with row-level security; create/edit/archive for plans, exercises, categories, subjects and books; the AI assistant with confirmation, limits and a manual fallback; backup export; installable PWA with an honest offline page; strict security headers; CI that runs everything above.

**Still pending, stated plainly:**

| Pending | Why it matters |
| --- | --- |
| Applying the **water migration** (`20261014000015_water.sql`), together with the running and profile-name ones, to the real Supabase project (`npm run db:push` applies all three in order, **before** publishing the app) | Same situation as running: exercised on PGlite and on the fake Supabase (RLS, immutability, the server-side time window, reducer-vs-SQL parity, an exact millisecond round-trip), but not on the real project. The app refuses to open against a database without it and says which migration to apply |
| Applying the **running migration** (`20261014000013_running.sql`) to the real Supabase project | It was exercised on PGlite and on the fake Supabase (RLS, constraints, idempotency, the server-side future-date rule, reducer-vs-SQL parity), but not on the real project. Order matters: `npm run db:push` first, deploy the app after ([`docs/setup-supabase.md`](docs/setup-supabase.md#atualizar-um-projeto-que-já-está-em-uso-ordem-de-implantação)) |
| Password-reset email and a real Vercel deploy | The first real-service run covered migrations, auth, data and the assistant; the reset email depends on the Supabase email template and redirect URLs set in the dashboard |
| Validation on a physical iPhone | Safe areas, keyboard, the splash handoff and lock-screen timer behaviour are only verified in a desktop browser |
| Groq free-tier limits | The free tier caps tokens per minute (about 8K when I tested), so a burst of questions can be refused with a clear message; usage limits in the app and the manual forms are the fallback |
| No hard delete for catalog items | Categories, exercises, subjects and plans are archived, never deleted (books are the exception), so old unused entries stay in the "archived" list |

**Not in scope, on purpose:** multiple users, bank integration, push notifications, offline writes (water taps are the first place where this will hurt, and a local queue of taps is the first thing I would reconsider).

---

## Tech

**Next.js 16** (App Router, Cache Components, Partial Prefetching, `proxy.ts`) · **React 19** · **TypeScript** · **Tailwind CSS 4** · **shadcn/ui** on Radix · **Supabase** (Postgres, Auth, RLS) · **TanStack Query** · **Zod** · **Zustand** · **date-fns** · **Vitest** · **PGlite** (Postgres in WASM, for database tests) · **Playwright**

No charting library: the rings, bars and sparklines are hand-written SVG and CSS, which keeps the bundle small and the visuals consistent with the palette.
