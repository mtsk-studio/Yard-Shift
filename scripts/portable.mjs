import { readFileSync, writeFileSync, readdirSync, mkdirSync, copyFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const root = 'dist/'
const text = (f) => readFileSync(f, 'utf8')
let html = text(root + 'index.html')
const data = (f, t) => 'data:' + t + ';base64,' + readFileSync(root + f).toString('base64')
const js = html.match(/<script[^>]*src="(?:\.\/)?([^"]+\.js)"[^>]*><\/script>/)
const css = html.match(/<link[^>]*href="(?:\.\/)?([^"]+\.css)"[^>]*>/)
if (!js || !css) throw Error('Expected a module and a style sheet')
const sheet = text(root + css[1])
if (sheet.includes('.woff2)')) throw Error('Missing inline fonts')
const code = text(root + js[1]).replaceAll('</script', '<\\/script')
const fleet = {}
for (const file of readdirSync(root + 'fleet')) fleet[file.slice(0, -5)] = data('fleet/' + file, 'image/webp')
if (Object.keys(fleet).length !== 50) throw Error('Missing fleet preview')
const audio = data('audio/yard.mp3', 'audio/mpeg')
const titan = data('lifts/titan.glb', 'model/gltf-binary')
copyFileSync('LICENSE', root + 'LICENSE')
const license = (text('LICENSE') + '\n' + text(root + 'NOTICES.txt')).replaceAll('--', '- -')
html = html
  .replace(js[0], '')
  .replace(css[0], () => '<style>' + sheet + '</style>')
  .replace(
    '</body>',
    () =>
      '<script>globalThis.YARDSHIFT_AUDIO="' +
      audio +
      '";globalThis.YARDSHIFT_TITAN="' +
      titan +
      '";globalThis.YARDSHIFT_FLEET=' +
      JSON.stringify(fleet) +
      '</script><script type="module">' +
      code +
      '</script>\n<!--\n' +
      license +
      '\n-->\n</body>',
  )
mkdirSync('portable', { recursive: true })
writeFileSync('portable/Yard Shift.html', html)
console.log(
  'Portable build',
  Buffer.byteLength(html),
  'bytes, SHA256',
  createHash('sha256').update(html).digest('hex'),
)
