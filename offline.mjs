import { readFileSync, writeFileSync } from 'node:fs'
const html = readFileSync('dist/index.html', 'utf8')
const license = readFileSync('node_modules/three/LICENSE', 'utf8')
const output = html
  .replace(
    /<script [^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, path) =>
      '<script type="module">\n' +
      readFileSync('dist' + path, 'utf8').replaceAll('</script', '<\\/script') +
      '\n</script>',
  )
  .replace(
    /<link rel="stylesheet" [^>]*href="([^"]+)"[^>]*>/,
    (_, path) => '<style>' + readFileSync('dist' + path, 'utf8') + '</style>',
  )
if (!output.includes('<style>') || !output.includes('<script type="module">'))
  throw Error('Missing bundled resources')
writeFileSync('Riftburn.html', output + '\n<!-- Three.js\n' + license + '-->\n')
