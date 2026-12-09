import { expect, it } from 'vitest'
import html from '../public/404.html?raw'

// Cloudflare Pages serves a top-level 404.html with status 404; without it, unknown paths
// return the home page with status 200 (a soft 404). public/ is copied into dist/ by the build.
it('ships public/404.html with a titled page and a link home', () => {
  expect(html).toContain('<title>Page not found — EPSO quiz</title>')
  expect(html).toContain('<h1>Page not found</h1>')
  expect(html).toContain('<p>This address does not exist.</p>')
  expect(html).toContain('<a href="/">Back to the start</a>')
})
