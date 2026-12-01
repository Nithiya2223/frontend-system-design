// snapshot-brittle.test.js: a markup snapshot against a behaviour test, when someone refactors harmlessly. Run: node --test snapshot-brittle.test.js
const test = require('node:test');
const assert = require('node:assert/strict');

// Two versions of the same "price tag" component. The second only changes class names and wraps the text: nothing the user can see or do differs.
const v1 = (price) => `<div class="price"><span class="amount">$${price.toFixed(2)}</span></div>`;
const v2 = (price) => `<div class="price-tag"><span class="price-tag__amount">$${price.toFixed(2)}</span></div>`;

const SNAPSHOT_OF_V1 = '<div class="price"><span class="amount">$19.99</span></div>';          // what a stored snapshot file would contain
const visibleText = (html) => html.replace(/<[^>]+>/g, '');                                       // a stand-in for "what the user reads"

for (const [name, render] of [['version 1', v1], ['version 2 (harmless refactor)', v2]]) {
  test(`snapshot test, ${name}`, () => assert.equal(render(19.99), SNAPSHOT_OF_V1));
  test(`behaviour test, ${name}`, () => assert.equal(visibleText(render(19.99)), '$19.99'));
}
