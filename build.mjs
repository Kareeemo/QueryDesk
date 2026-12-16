import { build } from 'esbuild'
import { readFileSync as read, writeFileSync as write } from 'node:fs'
import { gzipSync } from 'node:zlib'
const bundle = async (path) =>
  (
    await build({
      entryPoints: ['src/' + path + '.js'],
      write: false,
      bundle: true,
      minify: true,charset:'ascii',
      format: 'iife',
      define: { 'import.meta.url': '"https://localhost/worker.js"' },
      external: ['node:*'],
    })
  ).outputFiles[0].text
const worker = await bundle('worker')
const pack = (ext) =>
  gzipSync(
    read('node_modules/@electric-sql/pglite/dist/pglite.' + ext),
  ).toString('base64')
let js =
  'const engine=' +
  JSON.stringify(worker) +
  ',wasm="' +
  pack('wasm') +
  '",data="' +
  pack('data') +
  '";\n' +
  (await bundle(process.argv.includes('--check') ? 'check' : 'app'))
write(
  process.argv.includes('--check') ? 'checks.html' : 'index.html',
  read('src/layout.html', 'utf8')
    .replace(
      '</head>',
      () =>
        '<style>' +
        [
          'lib/codemirror.css',
          'theme/material-darker.css',
          'addon/hint/show-hint.css',
        ]
          .map((f) => read('node_modules/codemirror/' + f, 'utf8'))
          .join('\n') +
        '</style></head>',
    )
    .replace(
      '<!--app-->',
      () =>
        '<script type="module">' +
        js.replace(/<\/script/gi, '<\\/script') +
        '</script>',
    ),
)
write(
  'THIRD_PARTY.txt',
  [
    '@electric-sql/pglite/LICENSE',
    'mingo/LICENSE',
    'json5/LICENSE.md',
    'codemirror/LICENSE',
  ]
    .map((p) => p + '\n' + read('node_modules/' + p, 'utf8'))
    .join('\n\n'),
)
if (!process.argv.includes('--check')) {
  const license = read('THIRD_PARTY.txt', 'utf8').replaceAll('&','&amp;').replaceAll('<','&lt;')
  write('index.html',read('index.html','utf8').replace('</body>',()=>'<pre hidden id="third-party-notices">'+license+'</pre></body>'))
}
