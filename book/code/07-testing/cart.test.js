// cart.test.js: unit tests with Node's built-in test runner (same ideas as Jest and Vitest). Run: node --test cart.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { lineTotal, discountFor, shipping, cartSummary } = require('./cart');

test('lineTotal multiplies price by quantity and rounds to cents', () => {
  assert.equal(lineTotal({ price: 19.99, qty: 3 }), 59.97);
  assert.equal(lineTotal({ price: 0.1, qty: 3 }), 0.3);                     // 0.1 * 3 is 0.30000000000000004 in floating point
});

test('lineTotal rejects invalid input', () => {
  assert.throws(() => lineTotal({ price: -1, qty: 1 }), RangeError);
  assert.throws(() => lineTotal({ price: 5, qty: 1.5 }), /qty must be/);
});

// A table of cases: one test body, many inputs. This is "parametrised" testing (test.each in Jest).
for (const [subtotal, code, expected] of [[49.99, 'SAVE10', 0], [50, 'SAVE10', 5], [200, 'SAVE10', 20], [80, 'WRONG', 0], [80, undefined, 0]]) {
  test(`discountFor(${subtotal}, ${code}) is ${expected}`, () => assert.equal(discountFor(subtotal, code), expected));
}

test('shipping is free for large orders and with FREESHIP, and not charged for an empty cart', () => {
  assert.equal(shipping(100, undefined), 0);
  assert.equal(shipping(20, 'FREESHIP'), 0);
  assert.equal(shipping(0, undefined), 0);
  assert.equal(shipping(20, undefined), 5.99);
});

test('cartSummary combines everything', () => {
  const summary = cartSummary([{ price: 30, qty: 2 }], 'SAVE10');          // 60, discount 6, shipping 5.99
  assert.deepEqual(summary, { subtotal: 60, discount: 6, shipping: 5.99, total: 59.99 });
});

test('cartSummary of an empty cart is all zero', () => {
  assert.deepEqual(cartSummary([], 'SAVE10'), { subtotal: 0, discount: 0, shipping: 0, total: 0 });
});
