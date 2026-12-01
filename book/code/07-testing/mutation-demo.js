// mutation-demo.js: coverage says which lines RAN. Mutation testing asks whether your tests would NOTICE a bug there.
// Run: node mutation-demo.js (Node only). We break cart.js on purpose, one small change at a time ("mutants"), and run two test suites.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('node:assert/strict');
const source = fs.readFileSync(path.join(__dirname, 'cart.js'), 'utf8');
const load = (code) => { const m = { exports: {} }; vm.runInNewContext(code, { module: m, exports: m.exports, Number, Math, RangeError }); return m.exports; };

// Suite 1: the weak checks (only types). Suite 2: the real assertions from cart.test.js.
const weak = ({ lineTotal, discountFor, shipping, cartSummary }) => {
  assert.ok(lineTotal({ price: 2, qty: 3 }) !== undefined); assert.throws(() => lineTotal({ price: -1, qty: 1 })); assert.throws(() => lineTotal({ price: 1, qty: 0.5 }));
  ['SAVE10', 'FREESHIP', 'NOPE'].forEach((c) => assert.ok(typeof discountFor(80, c) === 'number'));
  [[120], [10, 'FREESHIP'], [0], [10]].forEach((a) => assert.ok(typeof shipping(...a) === 'number')); assert.ok(cartSummary([{ price: 30, qty: 2 }], 'SAVE10'));
};
const strong = ({ lineTotal, discountFor, shipping, cartSummary }) => {
  assert.equal(lineTotal({ price: 19.99, qty: 3 }), 59.97); assert.throws(() => lineTotal({ price: -1, qty: 1 }), RangeError); assert.throws(() => lineTotal({ price: 5, qty: 1.5 }), /qty must be/);
  [[49.99, 'SAVE10', 0], [50, 'SAVE10', 5], [200, 'SAVE10', 20], [80, 'WRONG', 0]].forEach(([s, c, e]) => assert.equal(discountFor(s, c), e));
  assert.equal(shipping(100), 0); assert.equal(shipping(99.99), 5.99); assert.equal(shipping(20, 'FREESHIP'), 0); assert.equal(shipping(0), 0); assert.equal(shipping(20), 5.99);
  assert.deepEqual(JSON.parse(JSON.stringify(cartSummary([{ price: 30, qty: 2 }], 'SAVE10'))), { subtotal: 60, discount: 6, shipping: 5.99, total: 59.99 });   // JSON round trip: objects from the vm sandbox have another prototype
};

// The mutants: each one replaces a piece of the source by a plausible mistake.
const mutations = [['subtotal >= 50', 'subtotal > 50'], ['subtotal >= 100', 'subtotal > 100'], ['subtotal * 0.10', 'subtotal * 0.01'], ['subtotal === 0 ? 0 : 5.99', 'subtotal === 0 ? 5.99 : 5.99'],
  ["code === 'FREESHIP' || subtotal", "code === 'FREESHIP' && subtotal"], ['price * qty', 'price + qty'], ['subtotal - discount + ship', 'subtotal + discount + ship'], ['price < 0', 'price < -1'], ['qty < 0', 'qty < -1'], ["code === 'SAVE10' && subtotal", "code === 'SAVE10' || subtotal"]];

const run = (suite, mod) => { try { suite(mod); return true; } catch { return false; } };
console.log('original code passes   : weak', run(weak, load(source)), ' strong', run(strong, load(source)));
const killed = { weak: 0, strong: 0 };
console.log('\nmutant (original  ->  mutated)'.padEnd(70) + 'weak suite   strong suite');
for (const [from, to] of mutations) {
  const mod = load(source.replace(from, to));
  const w = !run(weak, mod), s = !run(strong, mod); killed.weak += w; killed.strong += s;
  console.log(`${(from + '  ->  ' + to).padEnd(70)}${(w ? 'caught' : 'SURVIVED').padEnd(13)}${s ? 'caught' : 'SURVIVED'}`);
}
const pct = (n) => `${Math.round((n / mutations.length) * 100)}%`;
console.log(`\nmutation score: weak suite ${pct(killed.weak)} (${killed.weak}/${mutations.length}), strong suite ${pct(killed.strong)} (${killed.strong}/${mutations.length})`);
console.log('The weak suite runs every line, so coverage is high, but it would not notice most of these bugs.');
