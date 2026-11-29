// compression-js-css.js: how much gzip and Brotli save on JavaScript and CSS, and how much minifying adds on top.
// Run: node compression-js-css.js     (Node only). Chapter 1 showed compression on JSON, this is the build-output view.
const zlib = require('zlib');

// Real files: this book's own build script (hand-written JavaScript with comments and long names) and print stylesheet.
// Pass your own files to test them:  node compression-js-css.js app.js styles.css
const fs = require('fs');
const path = require('path');
const files = process.argv.length > 2 ? process.argv.slice(2) : [path.join(__dirname, '../../build/build.js'), path.join(__dirname, '../../src/book.css')];

// A toy minifier: drops comments and extra whitespace. Real tools (terser, esbuild, swc, lightningcss) also rename local
// variables and remove dead code, so they save more. The point here is the ORDER of magnitude, and that the steps stack.
// It is NOT safe for real code (it would break strings and regular expressions that contain these characters).
const toyMinify = (s, isCss) => (isCss ? s.replace(/\/\*[\s\S]*?\*\//g, '') : s.replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, ''))
  .replace(/\s+/g, ' ').replace(/\s*([{}();,:=+*<>])\s*/g, '$1').trim();

const gz = (s) => zlib.gzipSync(s, { level: 9 }).length;
const br = (s) => zlib.brotliCompressSync(s, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } }).length;
const kb = (n) => (n / 1024).toFixed(1).padStart(6) + ' KB';
console.log('file            version       raw      gzip    brotli   sent vs raw');
for (const f of files) {
  const source = fs.readFileSync(f, 'utf8');
  const isCss = f.endsWith('.css');
  for (const [label, s] of [['source', source], ['toy-minified', toyMinify(source, isCss)]]) {
    console.log(`${path.basename(f).padEnd(14)}  ${label.padEnd(12)} ${kb(Buffer.byteLength(s))} ${kb(gz(s))} ${kb(br(s))}   ${(100 * br(s) / Buffer.byteLength(source)).toFixed(0).padStart(3)}% (brotli)`);
  }
}
console.log('\nCompress text (HTML, CSS, JS, JSON, SVG). Do not compress JPEG, PNG, WebP, MP4 or WOFF2: they are already compressed.');
console.log('Minifying and compression stack, and Brotli beats gzip on text. Real minifiers save more than this toy one.');
