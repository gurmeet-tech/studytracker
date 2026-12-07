# Class 12 Study Tracker

A single-user, local-first study system for Class 12. It tracks the syllabus, daily tasks,
timestamp-accurate focus sessions, exams, notes, self-tests and study analytics — and every
number shown is derived from data you actually entered.

Built with Next.js 15 (App Router), React 19, TypeScript and Zod. There is no mock production
data, no fake progress and no telemetry.

## Quick start

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. On first launch you complete a short onboarding step: your name,
study level, daily targets, subjects and optional starter chapters. The workspace is then stored
on the server.

```bash
npm run build      # production build
npm start          # run the production build
npm test           # domain, persistence and business-rule tests
npm run typecheck  # TypeScript, no emit
```

## What is included

- **Onboarding & targets** — name, study level, target exam date, daily study minutes and
  practice-question target. Starter CBSE-style subjects/chapters are optional and fully editable.
- **Dashboard** — real-time target progress, streak, countdown, syllabus completion, urgent tasks,
  suggestions, a daily quote and a "lock in today" close-out snapshot.
- **Subjects & chapters** — subject colours, per-subject minute/question targets, chapter status
  and progress. Completing a chapter automatically creates a self-test task due in two days.
- **Tasks** — priorities, kinds, due dates, filters, notes and duplicate prevention. Identical
  pending tasks cannot be created twice.
- **Focus timer** — pause/resume, timestamp-based elapsed time, refresh recovery, manual past
  sessions, delete history. Time is only recorded after you stop and confirm.
- **Exams** — upcoming/past exams, countdowns, types and subject links.
- **Notes** — searchable notes linked to subjects and chapters, with tags.
- **Analytics** — all-time and period totals, streaks, consistency, 30-day chart, subject split,
  task completion, syllabus progress, self-test accuracy and close-out history. Empty states are
  shown until real data exists.
- **Plan** — deterministic suggestions from exams, unfinished chapters, question targets and recent
  completions; accepting a suggestion creates a real task with an idempotent dedupe key.
- **Quiz / self-test** — your own chapter question bank, full-set scoring, review and attempt
  history. Partial submissions are rejected so scores cannot be inflated.
- **Settings** — profile, level, exam date, daily targets and a live summary of stored records.

## Daily study system

Defaults are 6 hours of focused study and 45 practice questions per day, with 2 hours each for
Maths, Physics and Chemistry when the starter subjects are loaded. All values are editable in
**Settings → Profile & targets**. Suggestions and auto-created tasks are based on these targets,
your unfinished chapters and upcoming exams.

## Data and persistence

All data lives in a single server-side JSON database:

```
data/db.json
```

- Writes are serialized and atomic (temporary file + rename), so concurrent requests cannot
  interleave into a corrupt file.
- If the file is corrupted, it is backed up as `data/db.json.corrupt-<timestamp>` and a clean
  database is started rather than crashing.
- Set `STUDY_DB_PATH` to use another location, for example:
  `STUDY_DB_PATH=D:\study-data\db.json npm run dev`.
- The only browser storage is the timer draft (`study-tracker.timer.v1`) so an in-progress session
  survives refreshes. It is cleared after a successful save; failed saves remain retryable.
- To back up, copy `data/db.json` while the app is stopped. To reset, stop the app and delete the
  file — it will be recreated on the next launch.

There are no accounts and no cloud sync. Run the app locally; it is not designed to be exposed to
the public internet without adding authentication and a production database.

## Deploying to Vercel

`vercel.json` declares the Next.js framework preset and build commands. The project builds on
Vercel, but the JSON store is local-first: on Vercel it falls back to an ephemeral `/tmp` file (or
in-memory storage when the filesystem is read-only), so data will not persist across cold starts or
instances. The deployed app will load and can be used as a demo, but replace the JSON store with a
persistent database (or point `STUDY_DB_PATH` at durable storage) and add authentication before
using it with live study data. `data/*.json` is gitignored and must never be committed.

## Project layout

```
src/
  app/                 pages and API route handlers
  components/          feature workspaces, shared UI and ReactBits primitives
  lib/
    analytics.ts       derived stats, streaks, trends and targets
    dates.ts           local-calendar date-key helpers
    plan.ts            deterministic plan generator and schedule
    timer.ts           timestamp-based timer state machine
    validation.ts      Zod request schemas
    db/
      store.ts         serialized atomic JSON store
      repository.ts    CRUD, cascades, dedupe, quiz scoring and commits
tests/                 Vitest suites
docs/                  original design and component references
```

The API is validated on every route and returns `{ data }` on success or
`{ error: { message, code, details } }` on failure. Client mutations go through a small typed
wrapper in `src/lib/client.ts` and refresh the current server-rendered page after success.

## Testing

```bash
npm test
```

The suites cover date arithmetic, the timer state machine and persistence parsing, analytics and
streaks, plan generation and dedupe, repository business rules (duplicate tasks, chapter
self-tests, cascades, quiz scoring, commits, plan acceptance) and the JSON store (atomic writes,
concurrency, isolation and corrupt-file recovery).
