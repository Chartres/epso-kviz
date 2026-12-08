# PERSONAS.md — EPSO AI Field Trainer

Personas with concrete journeys, built by the flywheel recipe
(`flywheel/docs/standards/persona-journeys.md`). Each one is a trigger, a constraint and a finish
line in the person's life. They are the test scripts for the persona pass and the lens for
feature selection.

How to use:
- **Testing:** journeys marked `e2e` run in the spec named next to them (`npm run e2e`; e2e also
  runs in CI). Shots land in `e2e/shots/`. Journeys marked `gap` say what the product cannot do
  yet; they are not faked.
- **Feature selection:** a feature is buildable only when it names the journey below it serves and
  the step it improves. No match → a new persona with evidence (a real trigger you can name a real
  person for), or the backlog with a `persona:?` tag.

**Evidence and its limits.** One competition, one field: EPSO/AD/430/26, Field 1 (Artificial
Intelligence), 240 places, 3,665 applications across the competition, testing from December 2026
(indicative). The test structure below is from the Notice of Competition (OJ C/2026/4668) as
recorded in `docs/MOAT.md`. Usage is small: 6 of 19 users activated in 60 days (product record,
2026-11-20). The founder is a candidate in this competition, so P1's trigger is first-hand; the
others are inferred from the Notice's three Annex II categories and its language rules, not from
interviews. Names are illustrative; the trigger and the constraint are what matter.

The test, in one table (Notice, via `docs/MOAT.md`):

| Test | Language | Format | Pass mark | Role |
|---|---|---|---|---|
| Verbal reasoning | L1 | 20 q / 35 min | 10/20 | eliminatory |
| Numerical + abstract | L1 | 10 q / 20 min + 10 q / 10 min | 10/20 combined | eliminatory |
| Field-related MCQ | L2 | 30 q / 40 min | 15/30 | the only ranking test |
| EU free-text essay | L2 | 40 min | 5/10 | eliminatory, marked for about 1.5 × 240 |

---

## P1 · Pavlína — the daily lesson on the tram (anchor persona)

Works full time and sits the field MCQ in a few weeks. Practises on her phone on the way to work;
the lesson must fit the ride and survive her stop.

- **Trigger:** the commute, every working day.
- **Constraint:** 12 questions, one thumb, interrupted at any moment; answers from memory before
  the options prompt her (question first, form B by default).
- **Journey (e2e — `quiz.spec.ts`, `question-first.spec.ts`, `unfinished-round.spec.ts`):**
  1. Home → **Today's lesson** → 12 questions mixing due review and new ones.
  2. Writes a few words, then sees the options; answers → key + rationale at once.
  3. Gets off at question 8. Evening: the lesson waits on home → **Pokračovat** → question 9.
  4. Finishes → **Lesson complete**, streak +1.
- **Done:** twelve questions a day until the test, none lost to a tram stop.
- **Watch for:** the streak counting an unfinished lesson; a resumed lesson restarting at 1;
  question first holding back the options in the exam simulation.

## P2 · Lucie — where do I stand against the ranking?

A policy officer three weeks out. Passing 15/30 is not the bar: about 360 top scorers have their
essay marked (1.5 × 240 places). She wants a number that tells her if she is near that.

- **Trigger:** the test invitation arrives; three weeks left.
- **Constraint:** every question in the real test is new to her, so a mock of seen questions
  flatters her.
- **Journey (e2e — `exam-unseen.spec.ts`, `readiness.spec.ts`):**
  1. **Practice** → the exam card says how many of its 30 are new to her.
  2. **Exam simulation**: 30 questions (10 per category), 40-minute timer, no feedback.
  3. Results: the ranking rule instead of pass/fail, and the likely-score range from first tries.
  4. **Progress**: "likely score on a fresh paper", a 10th–90th percentile range.
- **Done:** she spends the last weeks on the category that drags her range down.
- **Watch for:** a mock drawn from seen questions without saying so; a single score shown as
  if it were a forecast; "pass" wording that hides the ranking.

## P3 · Marek — the lawyer who learns from the text

A data-protection lawyer. He trusts the wording of the act, not a summary of it, and wants the
passages that settle each answer in one place to reread before the test.

- **Trigger:** governance questions he gets wrong on a detail.
- **Constraint:** the answer must cite the exact passage, and the passage must be current law
  (the AI Act as amended by Regulation (EU) 2026/1744).
- **Journey (e2e — `quiz.spec.ts` "verified question", `commonplace.spec.ts`, `guide-layout.spec.ts`):**
  1. Answers a verified governance question → the verbatim passage with article and EUR-Lex link.
  2. **+ Copy to my commonplace book**.
  3. **Guide** → the lessons first, his book below, filed by act and article.
- **Done:** the night before, he rereads his own book of passages, not the whole act.
- **Watch for:** a quote that is not verbatim in the pinned source (CI checks this); a passage
  shown on an unverified question.

## P4 · Jana — the reasoning tests in Czech

A Czech policy officer. The reasoning tests are eliminatory and taken in her L1; prep she has
found is in English. (Zuzana, a Slovak data scientist, and Tomáš, a Czech ML engineer, are the
same trigger in Slovak and for the abstract test.)

- **Trigger:** the eliminatory tests come before the ranking one; failing them ends the
  competition.
- **Constraint:** Czech or Slovak instructions and items; the Notice's timings.
- **Journey (e2e — `verbal.spec.ts`, `numerical.spec.ts`, `abstract.spec.ts`):**
  1. Verbal in Czech: 20 statements on EUR-Lex passages, 35 minutes, true / false / cannot say.
  2. Results → the reason for each statement.
  3. Numerical in Slovak (10 / 20 min) and abstract in Czech (10 / 10 min) the same way.
- **Done:** she clears 10/20 on verbal and the combined 10/20, so her field MCQ counts.
- **Watch for:** a timer that differs from Table 3 of the Notice; a verbal item whose answer
  needs outside knowledge.

## P5 · Ondřej — learned the AI Act in 2024

An engineer who read the AI Act when it came out. The Digital Omnibus on AI (Regulation (EU)
2026/1744, OJ 24 July 2026) moved the high-risk dates (Annex III to 2 December 2027, Annex I to
2 August 2028). He suspects his dates are stale and searches.

- **Trigger:** doubt about one fact; verification, not study.
- **Constraint:** he lands from a search on a static page; it has to show the amended text and
  its source before he trusts the app.
- **Journey (e2e — `personas.spec.ts` P5; no-JS pages in `seo.spec.ts`):**
  1. Search → `/ai-act/article-113/`.
  2. Reads "2 December 2027 as regards AI systems classified as high-risk pursuant to Article
     6(2) and Annex III", quoted from the Omnibus with its EUR-Lex link.
  3. **Practise these 7 questions in the trainer →** → a practice round of the questions that
     cite Article 113 → answers one.
- **Done:** his dates are current, and he is practising the category he trusted least.
- **Fixed 8 Dec 2026:** the link used to land on home, and he had to find the category himself.
  Article and act pages now link to `/?q=<ids>`, which opens a practice round of that page's
  questions (`linkedIds`, `src/app/store.ts`).

## P6 · Eva — a policy officer in the engineering category

Strong on law and policy, weak on MLOps and evaluation. A third of the paper is AI Engineering &
Operations, so she cannot skip it.

- **Trigger:** her first mock shows engineering as her weakest category.
- **Constraint:** most engineering questions are practice judgments that no public text decides
  (78 of 80; product decision 2026-11-04). She needs to know when an answer is a judgment and
  when it is the law.
- **Journey (e2e — `personas.spec.ts` P6):**
  1. **Practice** → **AI Engineering & Operations** → **Start practicing**.
  2. Answers five questions; each shows the key and a rationale at once.
- **Done:** her engineering share of the mock rises to match the other two.
- **Gap:** in the app, an unverified engineering answer shows a rationale and simply no passage;
  only the static page `/questions/engineering/` says these are practice judgments. She cannot
  tell from the question screen. Documented here, not changed: copy changes go to Pavol.

## P7 · Claire — field MCQ in her L2, French (gap)

A French-speaking candidate. The field MCQ and the essay are taken in L2, which can be any of
the 23 other official languages; hers is French.

- **Trigger:** choosing L2 at application time; studying in that language.
- **Constraint:** the bank, the guide and the static pages are English only.
- **Journey (gap — not automated):** opens the app; practises in English, then sits the test in
  French.
- **Done:** not reachable today.
- **Gap:** no L2 other than English. The EU free-text essay is not covered either (EPSO publishes
  its document pack shortly before the test). Run this journey with a real non-English L2
  candidate before any translation work.

---

## Journey ↔ automation map

| Persona | Journey | Where it runs |
|---------|---------|---------------|
| P1 Pavlína | daily lesson, question first, resume | `e2e/quiz.spec.ts`, `e2e/question-first.spec.ts`, `e2e/unfinished-round.spec.ts` |
| P2 Lucie | unseen-first mock → ranking + likely range | `e2e/exam-unseen.spec.ts`, `e2e/readiness.spec.ts` |
| P3 Marek | cited passage → commonplace book | `e2e/quiz.spec.ts`, `e2e/commonplace.spec.ts`, `e2e/guide-layout.spec.ts` |
| P4 Jana | reasoning tests in CS/SK | `e2e/verbal.spec.ts`, `e2e/numerical.spec.ts`, `e2e/abstract.spec.ts` |
| P5 Ondřej | search → article 113 → its questions in the trainer | `e2e/personas.spec.ts` (shots `persona-ondrej-*`), `e2e/seo.spec.ts` |
| P6 Eva | engineering category drill | `e2e/personas.spec.ts` (shot `persona-eva-*`) |
| P7 Claire | field MCQ in French | gap, not automated |

**Seasonal pass.** Testing starts in December 2026 (indicative). In the week before the
founder's own test slot, walk P1, P2 and P4 on the live site on a phone and log the shots as
`e2e/shots/seasonal-*.png`. When an act in `data/sources/` changes, walk P3 and P5 again.

## Sources

- Notice of Competition EPSO/AD/430/26, OJ C/2026/4668: https://eur-lex.europa.eu/eli/C/2026/4668/oj
  (test table, L1/L2 rules, 240 places; read via `docs/MOAT.md`, 2026-10-25).
- Regulation (EU) 2024/1689 and Regulation (EU) 2026/1744, pinned in `data/sources/`.
- Usage: `flywheel/data/products/epso-kviz.json` (decision 2026-11-20).
- Engineering verification decision: `docs/SESSION.md` (2026-11-04, option A).
