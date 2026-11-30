// source-map-demo.js: how a minified stack frame becomes a readable one. Run: node source-map-demo.js (Node only)
// We "minify" a small file (strip indentation and comments, join the lines), write a real source map for it by hand,
// then use Node's own source map reader to translate a production stack frame back to the original line.
const { SourceMap } = require('module');
const original = `function total(cart) {
  // sum the line items
  let sum = 0;
  for (const item of cart.items) {
    sum += item.price * item.qty;   // item.price is undefined when the API returns a draft
  }
  return sum;
}
total({ items: [{ qty: 1 }] });`;

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const vlq = (n) => { let v = n < 0 ? ((-n) << 1) | 1 : n << 1, out = ''; do { let d = v & 31; v >>>= 5; if (v) d |= 32; out += B64[d]; } while (v); return out; };

// "minify": one generated line, one mapping segment per original line that has code
let generated = '', segments = [], prev = { gc: 0, ol: 0, oc: 0 };
original.split('\n').forEach((line, i) => {
  const code = line.replace(/\/\/.*$/, '').trim(); if (!code) return;
  const oc = line.search(/\S/), gc = generated.length;
  segments.push(vlq(gc - prev.gc) + vlq(0) + vlq(i - prev.ol) + vlq(oc - prev.oc));        // [generated col, source index, original line, original col], all relative
  prev = { gc, ol: i, oc }; generated += code;
});
const map = { version: 3, file: 'app.min.js', sources: ['src/cart/total.js'], sourcesContent: [original], names: [], mappings: segments.join(',') };

console.log('minified (', generated.length, 'characters on one line ):');
console.log(' ', generated);
const sm = new SourceMap(map);
// An error report from production only has the generated position. Pretend the error was thrown at the multiplication.
const at = generated.indexOf('item.price * item.qty');
const e = sm.findEntry(0, at);
console.log(`\nproduction stack frame : app.min.js:1:${at + 1}`);
console.log(`after the source map   : ${e.originalSource}:${e.originalLine + 1}:${e.originalColumn + 1}`);
console.log(`original line          : ${original.split('\n')[e.originalLine].trim()}`);
console.log('\nThe map contains', Buffer.byteLength(JSON.stringify(map)), 'bytes here and includes the FULL original source (sourcesContent). Upload it to the error tracker, do not serve it to users.');
