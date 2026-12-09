import { expect, it } from 'vitest'
import html from '../public/404.html?raw'

// Cloudflare Pages serves a top-level 404.html with status 404; without it, unknown paths
// return the home page with status 200 (a soft 404). public/ is copied into dist/ by the build.
it('ships public/404.html with a link home', () => {
  expect(html).toContain('href="/"')
})
