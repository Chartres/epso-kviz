// Persona journeys from docs/PERSONAS.md that no other spec walks end to end. P1–P4 live in
// quiz, question-first, unfinished-round, readiness, exam-unseen, commonplace and the reasoning
// specs; P7 is a documented gap.
import { test, expect } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

// Options straight away, so the journeys read the feedback; question first has its own spec.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('epso-kviz:settings:v1', JSON.stringify({ questionFirst: 'none' })))
})

test('P5 Ondřej: learned the AI Act in 2024 — checks the Omnibus dates from a search, then practises governance', async ({ page }) => {
  // His search: "AI Act Article 113 high-risk application date Omnibus".
  await page.goto('/ai-act/article-113/')
  await expect(page.getByRole('heading', { level: 1, name: /AI Act Article 113/ })).toBeVisible()
  // The amended date is quoted, with the amending act named and linked.
  await expect(page.getByText(/2 December 2027 as regards AI systems classified as high-risk pursuant to Article 6\(2\) and Annex III/).first()).toBeVisible()
  await expect(page.getByRole('link', { name: /Digital Omnibus on AI, Art 1\(40\)/ }).first()).toHaveAttribute('href', /eur-lex\.europa\.eu\/eli\/reg\/2026\/1744/)
  await page.screenshot({ path: 'e2e/shots/persona-ondrej-article-113.png' })

  // Into the trainer: the link lands on home (not on this article's questions; see PERSONAS.md P5).
  await page.getByRole('link', { name: /^Practise with spaced repetition/ }).click()
  await expect(page.getByRole('heading', { name: 'EPSO AI Field Trainer' })).toBeVisible()
  await page.getByRole('button', { name: 'Practice', exact: true }).click()
  await page.getByRole('button', { name: /AI Act & Governance/ }).click()
  await page.getByRole('button', { name: 'Start practicing' }).click()
  await expect(page.getByText(/^01 \/ \d+$/)).toBeVisible()
  await page.locator('button[data-state="idle"]').first().click()
  await expect(page.locator('button[data-state="correct"]')).toBeVisible()
  await page.screenshot({ path: 'e2e/shots/persona-ondrej-governance-answer.png', fullPage: true })
})

test('P6 Eva: a policy officer drills the engineering category, where answers are judgments', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Practice', exact: true }).click()
  await page.getByRole('button', { name: /AI Engineering & Operations/ }).click()
  await page.getByRole('button', { name: 'Start practicing' }).click()

  // Five questions on her commute: each answer shows the key and a rationale at once.
  for (let i = 1; i <= 5; i++) {
    await expect(page.getByText(`${String(i).padStart(2, '0')} / `, { exact: false }).first()).toBeVisible()
    await page.locator('button[data-state="idle"]').first().click()
    await expect(page.locator('button[data-state="correct"]')).toHaveCount(1)
    if (i === 1) await page.screenshot({ path: 'e2e/shots/persona-eva-engineering-feedback.png', fullPage: true })
    await page.getByRole('button', { name: /^(Next|Finish)/ }).click()
  }
  await expect(page.getByText(/^06 \/ \d+$/)).toBeVisible()
})
