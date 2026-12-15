import { build } from 'esbuild'
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  readdirSync,
} from 'node:fs'
// Keep file:// support while letting the hosted game cache each background separately.
mkdirSync('dist/site/art', { recursive: true })
const offline = {}
const site = {}
for (const file of readdirSync('art')) {
  if (!file.endsWith('.webp') || file === 'overview.webp') continue
  const key = file.slice(0, -5)
  const bytes = read('art/' + file)
  if (bytes.toString('ascii', 12, 16) !== 'VP8L') {
    throw new Error(file + ' must be lossless WebP')
  }
  offline[key] = 'data:image/webp;base64,' + bytes.toString('base64')
  site[key] = 'art/' + file
  write('dist/site/' + site[key], bytes)
}
const js = (
  await build({
    entryPoints: ['src/main.ts'],
    format: 'iife',
    bundle: true,
    write: false,
    minify: true,
    legalComments: 'inline',
  })
).outputFiles[0].text
let fonts = ''
for (const lang of ['latin', 'cyrillic'])
  for (const [family, file] of Object.entries({
    Pixel:
      '@fontsource/press-start-2p/files/press-start-2p-' + lang + '-400-normal',
    Golos:
      '@fontsource-variable/golos-text/files/golos-text-' +
      lang +
      '-wght-normal',
  })) {
    const data = read('node_modules/' + file + '.woff2').toString('base64')
    fonts +=
      '@font-face{font-family:' +
      family +
      ';font-weight:100 900;src:url(data:font/woff2;base64,' +
      data +
      ') format("woff2");unicode-range:' +
      (lang === 'latin' ? 'U+0000-03FF,U+2000-206F' : 'U+0400-052F,U+20BD') +
      '}'
  }
const html = read('index.html', 'utf8').replace(
  '/*STYLE*/',
  () => fonts + read('src/style.css', 'utf8'),
)
const licenses = [
  'phaser/LICENSE.md',
  '@fontsource/press-start-2p/LICENSE',
  '@fontsource-variable/golos-text/LICENSE',
]
  .map((f) => read('node_modules/' + f, 'utf8'))
  .join('\n')
for (const [path, assets] of [
  ['dist/index.html', offline],
  ['dist/site/index.html', site],
]) {
  const script =
    'const PLATES=' +
    JSON.stringify(assets) +
    ';' +
    js.replaceAll('</script', '<\\/script')
  write(
    path,
    html.replace('/*SCRIPT*/', () => script) + '\n<!--\n' + licenses + '\n-->',
  )
}
