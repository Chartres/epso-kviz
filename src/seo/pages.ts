import type { Citation, Meta, Question } from '../domain/types'
import { labelFor, urlFor, type Sources } from '../domain/citationRefs.ts'
import { beaconScript, type BeaconConfig } from './beacon.ts'

/**
 * Static pages prerendered at build time (scripts/prerender.ts), so search engines and AI
 * assistants, which mostly don't run JavaScript, can read and cite the verified material:
 * AI Act article pages, a page per other EU act, one page of questions per category, and a
 * guide to the test.
 * Pure functions with type-only imports, so the plain-Node build script can run them.
 */

export interface SiteInput {
  questions: readonly Question[]
  sources: Sources
  meta: Meta
  /** https://host, no trailing slash. */
  base: string
  /** YYYY-MM-DD, used for sitemap lastmod. */
  date: string
  /** AI Act article titles ("Penalties"), keyed by article ("99", "4a"), read from the pinned text. */
  articleTitles?: Record<string, string>
  /** Analytics config from the build env; without it the pages carry no script. */
  beacon?: BeaconConfig
}

export interface Page {
  path: string
  title: string
  description: string
  /** Inner HTML of <main>. */
  body: string
  jsonLd: Record<string, unknown>[]
  /** YYYY-MM-DD of the newest verification on the page (sitemap lastmod); falls back to the build date. */
  lastmod?: string
}

const NOTICE_URL = 'https://eur-lex.europa.eu/eli/C/2026/4668/oj'
const APP = 'EPSO AI Field Trainer'

export function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * The AI Act article a citation is about ("99", or "4a" for an inserted article): its own
 * "Art N", or the article an Omnibus change amends.
 */
export function articleOf(c: Citation): string | null {
  const m =
    c.doc === 'ai-act'
      ? /^Art(?:icle)?\s+(\d+[a-z]?)/i.exec(c.ref)
      : c.doc === 'ai-omnibus'
        ? /AI Act Art(?:icle)?\s+(\d+[a-z]?)/i.exec(c.ref)
        : null
  return m ? m[1].toLowerCase() : null
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const natural = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true })
const newest = (qs: readonly Question[]) =>
  qs.map((q) => q.verified ?? '').sort().pop() || undefined

function passageHtml(c: Citation, input: SiteInput): string {
  return `<figure><blockquote>${esc(c.quote)}</blockquote><figcaption><a href="${esc(urlFor(c, input.sources))}" rel="noopener" data-doc="${esc(c.doc)}" data-ref="${esc(c.ref)}">${esc(labelFor(c, input.sources))}</a></figcaption></figure>`
}

const LETTERS = ['a', 'b', 'c', 'd'] as const

function questionHtml(q: Question, n: number, input: SiteInput): string {
  const opts = LETTERS.map((k) => `<li>${esc(q[k])}</li>`).join('')
  const src =
    q.verified && q.sources?.length
      ? `<div class="src">${q.sources.map((c) => passageHtml(c, input)).join('')}<p class="chk">Checked against the official text on ${esc(q.verified)}.</p></div>`
      : ''
  return `<article class="q" id="q${q.id}"><h3>${n}. ${esc(q.q)}</h3><ol type="A">${opts}</ol><p class="ans"><strong>Answer: ${q.correct.toUpperCase()}</strong> — ${esc(q[q.correct])}</p><p>${esc(q.explain)}</p>${src}</article>`
}

function quizLd(name: string, qs: readonly Question[], path: string, input: SiteInput) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Quiz',
    name,
    url: input.base + path,
    inLanguage: 'en',
    learningResourceType: 'Practice problem',
    educationalUse: 'EPSO/AD/430/26 Field 1 (Artificial Intelligence) field-related MCQ preparation',
    isAccessibleForFree: true,
    hasPart: qs.map((q) => ({
      '@type': 'Question',
      eduQuestionType: 'Multiple choice',
      text: q.q,
      acceptedAnswer: { '@type': 'Answer', text: q[q.correct] },
      suggestedAnswer: LETTERS.filter((k) => k !== q.correct).map((k) => ({ '@type': 'Answer', text: q[k] })),
    })),
  }
}

const cta = `<p class="cta"><a href="/">Practise with spaced repetition, a 30-question timed mock and your likely-score range →</a></p>`

/** A page's own questions as a practice round in the trainer (`?q=` is read by `linkedIds`). */
const ctaFor = (qs: readonly Question[]) =>
  `<p class="cta"><a href="/?q=${qs.map((q) => q.id).join(',')}">Practise ${qs.length === 1 ? 'this question' : `these ${qs.length} questions`} in the trainer →</a></p>`

function articlePages(input: SiteInput): Page[] {
  const byArticle = new Map<string, { qs: Question[]; passages: Citation[] }>()
  for (const q of input.questions) {
    if (!q.verified) continue
    const seen = new Set<string>()
    for (const c of q.sources ?? []) {
      const n = articleOf(c)
      if (n === null) continue
      const entry = byArticle.get(n) ?? { qs: [], passages: [] }
      if (!entry.passages.some((p) => p.quote === c.quote)) entry.passages.push(c)
      if (!seen.has(n)) entry.qs.push(q)
      seen.add(n)
      byArticle.set(n, entry)
    }
  }
  const nums = [...byArticle.keys()].sort(natural)
  const name = (n: string) => {
    const t = input.articleTitles?.[n]
    return t ? `Article ${n} (${t})` : `Article ${n}`
  }

  const pages: Page[] = nums.map((n) => {
    const { qs, passages } = byArticle.get(n)!
    const path = `/ai-act/article-${n}/`
    const title = `AI Act ${name(n)}: official text and EPSO practice questions`
    return {
      path,
      title,
      lastmod: newest(qs),
      description: `${plural(qs.length, 'verified practice question')} on Article ${n} of the EU AI Act (Regulation (EU) 2024/1689, as amended by the Digital Omnibus 2026/1744), with the official passage quoted and linked to EUR-Lex.`,
      body:
        `<p class="crumb"><a href="/ai-act/">AI Act articles</a></p><h1>AI Act ${esc(name(n))}</h1>` +
        `<p>${plural(qs.length, 'practice question')} for the EPSO/AD/430/26 Field 1 (Artificial Intelligence) test cite Article ${n} of Regulation (EU) 2024/1689. Every answer below was checked against the official text, and the passage that settles it is quoted under the explanation. Where the Digital Omnibus on AI (Regulation (EU) 2026/1744) changed the article, the amending text is quoted.</p>` +
        `<h2>The text</h2>` +
        passages.map((c) => passageHtml(c, input)).join('') +
        `<h2>Practice questions</h2>` +
        qs.map((q, i) => questionHtml(q, i + 1, input)).join('') +
        ctaFor(qs),
      jsonLd: [quizLd(title, qs, path, input)],
    }
  })

  const allQs = [...new Map(nums.flatMap((n) => byArticle.get(n)!.qs).map((q) => [q.id, q])).values()]
  const total = allQs.length
  pages.unshift({
    lastmod: newest(allQs),
    path: '/ai-act/',
    title: 'EU AI Act article by article: verified practice questions for EPSO AD/430/26',
    description: `Practice questions on ${nums.length} articles of the EU AI Act, each answer checked against the official text of Regulation (EU) 2024/1689 and the Digital Omnibus on AI, for the EPSO AI field test.`,
    body:
      `<h1>The AI Act, article by article</h1><p>${total} verified practice questions on ${nums.length} articles of Regulation (EU) 2024/1689 (the AI Act), as amended by Regulation (EU) 2026/1744 (Digital Omnibus on AI). Each page quotes the official text and links it to EUR-Lex.</p><ul class="toc">` +
      nums
        .map((n) => `<li><a href="/ai-act/article-${n}/">${esc(name(n))}</a> — ${plural(byArticle.get(n)!.qs.length, 'question')}</li>`)
        .join('') +
      `</ul>` +
      cta,
    jsonLd: [],
  })
  return pages
}

/** An act gets its own page once this many verified questions cite it (no thin pages). */
export const ACT_PAGE_MIN = 2
const OWN_PAGES = new Set(['ai-act', 'ai-omnibus']) // covered article by article under /ai-act/

/** One page per other EU act (and other pinned text) that verified questions cite: /acts/<doc>/. */
function actPages(input: SiteInput): Page[] {
  const byDoc = new Map<string, { qs: Question[]; passages: Citation[] }>()
  for (const q of input.questions) {
    if (!q.verified) continue
    for (const c of q.sources ?? []) {
      if (OWN_PAGES.has(c.doc) || !input.sources[c.doc]) continue
      const entry = byDoc.get(c.doc) ?? { qs: [], passages: [] }
      if (!entry.passages.some((p) => p.quote === c.quote)) entry.passages.push(c)
      if (!entry.qs.includes(q)) entry.qs.push(q)
      byDoc.set(c.doc, entry)
    }
  }
  const docs = [...byDoc.keys()]
    .filter((d) => byDoc.get(d)!.qs.length >= ACT_PAGE_MIN)
    .sort((a, b) => byDoc.get(b)!.qs.length - byDoc.get(a)!.qs.length || natural(a, b))

  const pages: Page[] = docs.map((doc) => {
    const { qs, passages } = byDoc.get(doc)!
    const src = input.sources[doc]
    const path = `/acts/${doc}/`
    const title = `${src.short}: EPSO AD/430/26 practice questions with the official text`
    const sorted = [...passages].sort((a, b) => natural(a.ref, b.ref))
    return {
      path,
      title,
      lastmod: newest(qs),
      description: `${plural(qs.length, 'verified practice question')} on the ${src.short} for the EPSO AD/430/26 AI field test, with the passage that settles each answer quoted and linked to the source.`,
      body:
        `<p class="crumb"><a href="/acts/">EU acts and texts</a></p><h1>${esc(src.short)}</h1>` +
        `<p>${esc(src.title)}. ${plural(qs.length, 'practice question')} for the EPSO/AD/430/26 Field 1 (Artificial Intelligence) test turn on this text. Every answer below was checked against it, and the passage that settles it is quoted under the explanation. <a href="${esc(src.url)}" rel="noopener">Read the source</a>.</p>` +
        `<h2>The text</h2>` +
        sorted.map((c) => passageHtml(c, input)).join('') +
        `<h2>Practice questions</h2>` +
        qs.map((q, i) => questionHtml(q, i + 1, input)).join('') +
        ctaFor(qs),
      jsonLd: [quizLd(title, qs, path, input)],
    }
  })

  const all = [...new Set(docs.flatMap((d) => byDoc.get(d)!.qs))]
  pages.unshift({
    lastmod: newest(all),
    path: '/acts/',
    title: 'EU acts and AI texts beyond the AI Act: verified practice questions for EPSO AD/430/26',
    description: `Practice questions on ${docs.length} texts besides the AI Act (GDPR, DSA, Data Act, NIS2, the GPAI Code of Practice and more), each answer checked against the text itself, for the EPSO AI field test.`,
    body:
      `<h1>EU acts and texts, beyond the AI Act</h1><p>The Field 1 test reaches past the AI Act into the wider EU digital acquis, the Union's AI policy and the guidance and reports around them. ${plural(all.length, 'verified question')} on ${docs.length} texts, each page quoting the passages that settle the answers. The AI Act itself is <a href="/ai-act/">article by article</a>.</p><ul class="toc">` +
      docs
        .map((d) => `<li><a href="/acts/${d}/">${esc(input.sources[d].short)}</a> — ${esc(input.sources[d].title)} · ${plural(byDoc.get(d)!.qs.length, 'question')}</li>`)
        .join('') +
      `</ul>` +
      cta,
    jsonLd: [],
  })
  return pages
}

function categoryPages(input: SiteInput): Page[] {
  return input.meta.categories.map((c) => {
    const all = input.questions.filter((q) => q.cat === c.name)
    const verified = all.filter((q) => q.verified)
    // A category with few verified questions tops the page up with a fixed sample; the intro says which are which.
    const SAMPLE = 20
    const fill = verified.length >= SAMPLE ? [] : all.filter((q) => !q.verified).slice(0, SAMPLE - verified.length)
    const shown = [...verified, ...fill]
    const path = `/questions/${c.id}/`
    const title = `${c.name}: ${shown.length} practice questions for EPSO AD/430/26 Field 1 (AI)`
    // Engineering (Pavol, 2026-11-04, option A): mostly practice judgments, said plainly.
    const judgment =
      c.group === 'engineering'
        ? `Most questions here are practice judgments: which control, metric or design fits the case. No public text decides them, so they carry a rationale but no quoted source.${verified.length ? ` ${verified.length === 1 ? 'The one question that a public text does settle is verified and comes first' : `The ${verified.length} that a public text does settle are verified and come first`}, with their passages quoted.` : ''}`
        : ''
    const intro = judgment
      ? `A sample of ${shown.length} of the ${all.length} questions in this category. ${judgment}`
      : !verified.length
        ? `A sample of ${shown.length} of the ${all.length} questions in this category, not yet cited to pinned sources.`
        : fill.length
          ? `${verified.length} of the ${all.length} questions in this category are verified: the answer was checked against a pinned text, and the passage that settles it is quoted. They come first; the other ${fill.length} shown here are not yet cited.`
          : `${verified.length} of the ${all.length} questions in this category are verified: the answer was checked against the official text, and the passage that settles it is quoted. The others are in the trainer, marked as not yet verified.`
    const comp = input.meta.exam.composition
    const paper = comp.every((p) => p.count === comp[0].count)
      ? `the ${input.meta.exam.totalQuestions}-question paper draws ${comp[0].count} from each`
      : `the ${input.meta.exam.totalQuestions}-question paper draws ${comp.map((p) => p.count).join(' / ')} from the three`
    return {
      path,
      title,
      lastmod: newest(shown),
      description: `${c.name} practice questions for the EPSO/AD/430/26 Field 1 (Artificial Intelligence) field-related test, with answers and explanations${judgment ? '; mostly practice judgments, with the few that a public text settles cited' : !verified.length ? '' : fill.length ? `; ${verified.length} checked against public texts` : ' checked against the official texts'}.`,
      body: `<h1>${esc(c.name)}</h1><p>One of the three Annex II categories of the EPSO/AD/430/26 Field 1 test; ${paper}. ${intro}</p>${shown.map((q, i) => questionHtml(q, i + 1, input)).join('')}${cta}`,
      jsonLd: [quizLd(title, shown, path, input)],
    }
  })
}

function guidePage(input: SiteInput): Page {
  const e = input.meta.exam
  const marked = Math.round(e.places * e.essayMultiple)
  const faq: [string, string][] = [
    [
      'How long is the AD/430/26 Field 1 field-related test, and how many questions does it have?',
      `${e.totalQuestions} multiple-choice questions in ${e.timeLimitMinutes} minutes, taken in your language 2, scored 0 to ${e.totalQuestions}.`,
    ],
    [
      'What is the pass mark?',
      `${e.passThreshold}/${e.totalQuestions}. Passing only keeps you in the ranking: the field-related test is the one test that ranks candidates, and only the top scorers go on.`,
    ],
    [
      'How many candidates go forward after the field-related test?',
      `The essay (EUFTE) is marked, and eligibility checked, for a number that in principle does not exceed ${e.essayMultiple} times the places sought. With ${e.places} places in Field 1, that is about ${marked} candidates, in descending order of their field-test score.`,
    ],
    [
      'Which other tests are there?',
      'Reasoning tests in your language 1: verbal (20 questions, 35 minutes, pass 10/20), numerical (10 questions, 20 minutes) and abstract (10 questions, 10 minutes) with a combined pass of 10/20. They are eliminatory. The EU free-text essay (EUFTE) is 40 minutes in language 2, pass 5/10. All tests are taken remotely.',
    ],
    [
      'What does the Field 1 test cover?',
      `The duties in Annex II of the notice, which this trainer groups as ${input.meta.categories.map((c) => c.name).join(', ')}.`,
    ],
    [
      'Does EPSO publish sample questions for the AI field test?',
      'No. EPSO publishes sample reasoning tests but no field-related MCQ samples and no syllabus beyond Annex II.',
    ],
    [
      'Is this trainer official?',
      'No. It is an unofficial, free study aid, not affiliated with EPSO or the European Commission.',
    ],
  ]
  const path = '/guide/ad-430-26-field-1/'
  return {
    path,
    lastmod: newest(input.questions),
    title: 'EPSO AD/430/26 Field 1 (Artificial Intelligence): how the tests work',
    description: `The EPSO/AD/430/26 AI field test: ${e.totalQuestions} questions in ${e.timeLimitMinutes} minutes, pass ${e.passThreshold}/${e.totalQuestions}, the only ranking test; about ${marked} essays marked for ${e.places} places. Taken from the Notice of Competition.`,
    body:
      `<h1>EPSO/AD/430/26 Field 1 (Artificial Intelligence): how the tests work</h1>` +
      `<p>From the <a href="${NOTICE_URL}" rel="noopener">Notice of Competition, OJ C/2026/4668</a>. AD8, ${e.places} places in Field 1.</p>` +
      `<table><thead><tr><th>Test</th><th>Language</th><th>Format</th><th>Pass</th><th>Role</th></tr></thead><tbody>` +
      `<tr><td>Verbal reasoning</td><td>1</td><td>20 questions, 35 min</td><td>10/20</td><td>eliminatory</td></tr>` +
      `<tr><td>Numerical + abstract reasoning</td><td>1</td><td>10 q, 20 min + 10 q, 10 min</td><td>10/20 combined</td><td>eliminatory</td></tr>` +
      `<tr><td>Field-related MCQ</td><td>2</td><td>${e.totalQuestions} questions, ${e.timeLimitMinutes} min</td><td>${e.passThreshold}/${e.totalQuestions}</td><td><strong>ranking</strong></td></tr>` +
      `<tr><td>EU free-text essay (EUFTE)</td><td>2</td><td>40 min</td><td>5/10</td><td>eliminatory, marked for about ${marked}</td></tr>` +
      `</tbody></table>` +
      `<h2>Questions candidates ask</h2>` +
      faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('') +
      `<h2>Practice material</h2><ul class="toc"><li><a href="/ai-act/">The AI Act, article by article</a></li><li><a href="/acts/">EU acts and texts beyond the AI Act</a></li>${input.meta.categories.map((c) => `<li><a href="/questions/${c.id}/">${esc(c.name)}</a></li>`).join('')}</ul>` +
      cta,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
    ],
  }
}

export function buildSite(input: SiteInput): Page[] {
  return [guidePage(input), ...categoryPages(input), ...articlePages(input), ...actPages(input)]
}

const CSS = `:root{color-scheme:dark}body{margin:0;background:#0d0f13;color:#d6dae1;font:17px/1.6 system-ui,-apple-system,Segoe UI,sans-serif}
header,main,footer{max-width:46rem;margin:0 auto;padding:0 16px}header{padding-top:16px;display:flex;flex-wrap:wrap;gap:8px 20px;align-items:baseline}
header a{color:#e3c27a;text-decoration:none}header strong a{color:#f2f4f7;text-transform:uppercase;letter-spacing:.02em}
h1{font-size:28px;line-height:1.15;color:#f2f4f7}h2{font-size:20px;margin-top:48px;color:#f2f4f7}h3{font-size:17px;color:#f2f4f7}
a{color:#e3c27a}.crumb{font-size:13px;text-transform:uppercase;letter-spacing:.12em}
.q{border-top:1px solid #2a2f38;padding:24px 0}.q ol{padding-left:24px}.ans{color:#7fd1b4}
figure{margin:12px 0}blockquote{margin:0;padding-left:12px;border-left:2px solid #4a5160;font-family:Georgia,'Times New Roman',serif;font-style:italic;color:#b9bfca}
figcaption{padding-left:12px;font:13px ui-monospace,Menlo,monospace}.chk{font:13px ui-monospace,Menlo,monospace;color:#8b93a1}
table{border-collapse:collapse;width:100%;font-size:15px}td,th{border-bottom:1px solid #2a2f38;padding:8px 6px;text-align:left;vertical-align:top}
.cta{margin:48px 0;font-weight:600}footer{padding-bottom:48px;font-size:13px;color:#8b93a1}`

export function renderPage(p: Page, input: SiteInput): string {
  const url = input.base + p.path
  const ld = p.jsonLd.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`).join('')
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title><meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${url}"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.description)}"><meta property="og:url" content="${url}">
<meta property="og:site_name" content="${APP}"><meta property="og:locale" content="en_US"><meta property="og:image" content="${input.base}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${APP} — practice for the EPSO/AD/430/26 Field 1 MCQ"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${input.base}/og.png">
<style>${CSS}</style>${ld}</head>
<body><header><strong><a href="/">${APP}</a></strong><a href="/guide/ad-430-26-field-1/">How the test works</a><a href="/ai-act/">AI Act articles</a><a href="/acts/">Other EU texts</a>${input.meta.categories.map((c) => `<a href="/questions/${c.id}/">${esc(c.name)}</a>`).join('')}</header>
<main>${p.body}</main>
<footer><p>Unofficial study aid, not affiliated with EPSO or the European Commission. Questions and explanations: CC BY-NC-SA 4.0. Quoted passages: © European Union, reused under Commission Decision 2011/833/EU, and other sources as credited.</p></footer>
${input.beacon ? `<script>${beaconScript(input.beacon)}</script>\n` : ''}</body></html>
`
}

export function sitemapXml(pages: Page[], input: SiteInput): string {
  const home = newest(input.questions) ?? input.date
  const rows: [string, string][] = [['/', home], ...pages.map((p): [string, string] => [p.path, p.lastmod ?? input.date])]
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows.map(([u, d]) => `  <url><loc>${input.base}${u}</loc><lastmod>${d}</lastmod></url>`).join('\n')}
</urlset>
`
}

function citedLine(input: SiteInput): string {
  const eng = input.questions.filter((q) => q.cat === 'AI Engineering & Operations')
  const v = eng.filter((q) => q.verified).length
  return v
    ? `${v} of the ${eng.length} AI-engineering questions are cited to public texts; the others are practice judgments that no public text decides, given with a rationale but no quoted source.`
    : 'AI-engineering questions are not yet cited.'
}

export function llmsTxt(pages: Page[], input: SiteInput): string {
  const e = input.meta.exam
  const verified = input.questions.filter((q) => q.verified).length
  const lines = [
    `# ${APP}`,
    '',
    `> Free, unofficial practice trainer for the EPSO/AD/430/26 competition, Field 1 (Artificial Intelligence): the field-related MCQ (${e.totalQuestions} questions, ${e.timeLimitMinutes} minutes, pass ${e.passThreshold}/${e.totalQuestions}, the only ranking test). Not affiliated with EPSO or the European Commission.`,
    '',
    `- ${input.questions.length} questions across the three Annex II categories: ${input.meta.categories.map((c) => `${c.name} (${c.count})`).join(', ')}.`,
    `- ${verified} of ${input.questions.length} are verified: the answer was checked against a pinned public text (mostly the AI Act 2024/1689 as amended by the Digital Omnibus 2026/1744 and other EU acts; for engineering, NIST and the International AI Safety Report), and the passage is quoted. ${citedLine(input)}`,
    `- Features: daily 12-question lessons with spaced repetition, practice by category, a timed 30-question mock in the official composition, a likely-score range from first attempts only, and a commonplace book of collected passages.`,
    `- Free, no account needed, works offline. Source code: https://github.com/Chartres/epso-kviz`,
    '',
    '## Pages',
    '',
    ...pages.map((p) => `- [${p.title}](${input.base}${p.path})`),
    '',
  ]
  return lines.join('\n')
}
