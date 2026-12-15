import { build } from 'esbuild'
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  readdirSync,
} from 'node:fs'
const assets = Object.fromEntries(
  readdirSync('art')
    .filter((f) => f.endsWith('.png') && f !== 'overview.png')
    .map((f) => [
      f.slice(0, -4),
      'data:image/png;base64,' + read('art/' + f).toString('base64'),
    ]),
)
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
mkdirSync('dist', { recursive: true })
const html = read('index.html', 'utf8')
  .replace('/*STYLE*/', () => fonts + read('src/style.css', 'utf8'))
  .replace(
    '/*SCRIPT*/',
    () =>
      'const PLATES=' +
      JSON.stringify(assets) +
      ';' +
      js.replaceAll('</script', '<\\/script'),
  )
const licenses = [
  'phaser/LICENSE.md',
  '@fontsource/press-start-2p/LICENSE',
  '@fontsource-variable/golos-text/LICENSE',
]
  .map((f) => read('node_modules/' + f, 'utf8'))
  .join('\n')
write('dist/index.html', html + '\n<!--\n' + licenses + '\n-->')
