// weak.test.js: a test file that executes every line of cart.js and checks almost nothing.
// Run: node --test --experimental-test-coverage weak.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { lineTotal, discountFor, shipping, cartSummary } = require('./cart');

test('everything runs', () => {
  assert.ok(lineTotal({ price: 2, qty: 3 }) !== undefined);
  assert.throws(() => lineTotal({ price: -1, qty: 1 }));
  assert.throws(() => lineTotal({ price: 1, qty: 0.5 }));
  assert.ok(typeof discountFor(80, 'SAVE10') === 'number');
  assert.ok(typeof discountFor(80, 'FREESHIP') === 'number');
  assert.ok(typeof discountFor(80, 'NOPE') === 'number');
  assert.ok(typeof shipping(120) === 'number');
  assert.ok(typeof shipping(10, 'FREESHIP') === 'number');
  assert.ok(typeof shipping(0) === 'number');
  assert.ok(typeof shipping(10) === 'number');
  assert.ok(cartSummary([{ price: 30, qty: 2 }], 'SAVE10'));
});
