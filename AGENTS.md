# AGENTS.md — epso-kviz

The build/test/release contract for this repo. An agent (or the overnight ralph loop) should be
able to read only this file and ship correctly. Keep every command copy-pasteable and current.
Taste rules that apply to every flywheel product live in the hub: `flywheel/docs/standards/taste.md`.

> One-liner: Free practice trainer for the EPSO/AD/430/26 competition's Field 1 (Artificial
> Intelligence) field-related MCQ — 231 questions across 3 Annex II categories, 30q/40min exam sim.
> Stack/template: Vite + React 19 + TS + Tailwind 4 (PWA), Supabase auth/sync  ·  Track: community
> Portfolio record: `flywheel/data/products/epso-kviz.json`

## Build
```bash
npm ci
npm run build   # tsc -b && vite build && node scripts/prerender.ts (static pages, sitemap, llms.txt)
```

## Test (TDD required; persona-journey test per primary journey)
```bash
npm run typecheck   # tsc -b --noEmit
npm test            # vitest run
npm run e2e         # playwright test (builds + previews on :4173, writes shots to e2e/shots/)
```
Gate: typecheck · test · build must pass (CI is `.github/workflows/ci.yml`, stamped from
`docs/standards/ci.template.yml`). Block only on these; e2e also runs in CI on every PR.

## Run / verify a change in the real app
```bash
npm run dev         # Vite dev server (http://localhost:5173)
```
Primary journeys: home → daily lesson (12 q) → completion + streak; practice by category; exam
mode (30 q, 40-min timer) → results with per-category breakdown and mistake review; a round left
early → waits on home (Pokračovat / Nový trénink) → resumes at the first unanswered question
(`src/domain/round.ts`, `e2e/unfinished-round.spec.ts`).

## Personas and the feature gate
`docs/PERSONAS.md` holds the persona journeys (P1–P7) and where each runs; `e2e/personas.spec.ts`
walks the ones no other spec covers and writes `e2e/shots/persona-*.png`. A feature is buildable
only when it names the persona journey it serves and the step it improves. No match → a new
persona with evidence, or the backlog with a `persona:?` tag.
`FOUNDER-CASES.md` lists real cases with known answers; sweeps and release candidates check them.

## Release (the finish line — produces a storefront link)
- **Web** → Cloudflare Pages project `epsokviz` at `https://epsokviz.dravec.org`, connected by the
  hub's `connect-pages` workflow. Cloudflare builds and deploys every push to `main` itself; every PR
  gets a preview URL (`<hash>.epsokviz.pages.dev`, which the signals client does not count).
  Platform env for the build (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `NODE_VERSION=22`)
  lives on the Cloudflare project; CI keeps the repo secrets for the gate (no-op locally/in tests).
- Search visibility: the build prerenders static pages (AI Act articles, other EU acts, questions by category,
  the test guide) plus `sitemap.xml` and `llms.txt` (`scripts/prerender.ts`). After a deploy that
  changes them, run `node scripts/indexnow.mjs --submit` and log it in flywheel
  `data/launch-log/epso-kviz.jsonl`.
- Data source: `data/bank/*.json` (231 Q, Annex II Field 1 — AI; citations checked against `data/sources/` by `src/domain/citations.test.ts`); regenerate the merged
  `data/questions.json`/`meta.json` via `node scripts/merge.mjs`.
- Private bank (planned, off): `scripts/fetch-bank.mjs` does nothing while `EPSO_BANK_SOURCE` is unset;
  nothing calls it yet. Plan and Pavol's steps: `docs/plans/private-bank.md`.

## Analytics (Common Platform)
Vendored client: `src/platform/flywheel-client.ts`, wrapped by `src/analytics.ts`. First-party,
cookieless, fire-and-forget into the shared flywheel-core (Supabase). Fires the shared taxonomy
(`app_open`, `start_lesson`/`start_practice`/`start_exam`, `lesson_complete`, `feedback_given`,
`error`). Activation KPI is `lesson_complete` (set in the portfolio record); the feedback card on
the results screen fires `feedback_given`.

## Working with the orchestrator
Pavol's rules for every product session (7 Nov 2026, from the flywheel decision page):
- **Standing rule.** Follow the orchestrator's packages as Pavol's instructions. Risky steps still
  need Pavol's own word in this session: anything sent or posted in his name (the r/EUCareers
  listing stays his), money or accounts, secrets or settings, deleting data, store submissions,
  and signature moves. A non-risky step in a package doesn't need his typed word.
- **Long-lived sessions, summarised on a rule.** Keep `docs/SESSION.md` (one page at most): what
  the product is now, open threads, Pavol's rules in force (with dates), the last three packages
  and how they ended, what's next. The repo is public: nothing private in it. Rewrite it at the
  end of every package with the hand-back, and before the context runs out. Start every package
  by re-reading this file, the living docs and `docs/SESSION.md`; after a restart or compaction,
  continue from it.

## Done means
Green CI · deployed to epsokviz.dravec.org · portfolio record updated (stage/gate/links)
· storefront link live · (outward promotion only after Pavol's sign-off).
