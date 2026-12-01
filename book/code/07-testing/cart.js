// cart.js: the code under test in the unit examples. Pure functions: same input, same output, no network, no clock.
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

function lineTotal({ price, qty }) {
  if (!Number.isFinite(price) || price < 0) throw new RangeError('price must be a non-negative number');
  if (!Number.isInteger(qty) || qty < 0) throw new RangeError('qty must be a non-negative integer');
  return round2(price * qty);
}

function discountFor(subtotal, code) {
  if (code === 'SAVE10' && subtotal >= 50) return round2(subtotal * 0.10);   // 10% off orders of 50 or more
  if (code === 'FREESHIP') return 0;                                          // handled in shipping, not here
  return 0;
}

function shipping(subtotal, code) {
  if (code === 'FREESHIP' || subtotal >= 100) return 0;
  return subtotal === 0 ? 0 : 5.99;
}

function cartSummary(items, code) {
  const subtotal = round2(items.reduce((sum, i) => sum + lineTotal(i), 0));
  const discount = discountFor(subtotal, code);
  const ship = shipping(subtotal, code);
  return { subtotal, discount, shipping: ship, total: round2(subtotal - discount + ship) };
}
module.exports = { lineTotal, discountFor, shipping, cartSummary };
