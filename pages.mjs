import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'

// The standalone bundle carries the Three.js license and has no root-relative
// resource requests, so it also works under a GitHub Pages project subpath.
mkdirSync('docs', { recursive: true })
copyFileSync('Riftburn.html', 'docs/index.html')
writeFileSync('docs/.nojekyll', '')
