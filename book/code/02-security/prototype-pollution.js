// prototype-pollution.js: how a recursive merge lets input change EVERY object, and the fixes. Run: node prototype-pollution.js

// INSECURE: for demonstration only. A typical "deep merge" helper.
function mergeInsecure(target, source) {
  for (const key of Object.keys(source)) {
    if (typeof source[key] === 'object' && source[key] !== null) {
      if (typeof target[key] !== 'object' || target[key] === null) target[key] = {};
      mergeInsecure(target[key], source[key]);               // for "__proto__", target[key] is Object.prototype itself
    } else target[key] = source[key];
  }
  return target;
}

// Fix 1: refuse the dangerous keys, and only touch own properties.
const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
function mergeSafe(target, source) {
  for (const key of Object.keys(source)) {
    if (BLOCKED.has(key)) continue;
    const v = source[key];
    if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
      if (!Object.hasOwn(target, key) || typeof target[key] !== 'object') target[key] = Object.create(null);
      mergeSafe(target[key], v);
    } else target[key] = v;
  }
  return target;
}
module.exports = { mergeInsecure, mergeSafe };

if (require.main === module) {
  // JSON.parse creates "__proto__" as a normal own key, which is how real attacks arrive (query strings, JSON bodies).
  const payload = JSON.parse('{"theme":"dark","__proto__":{"isAdmin":true}}');

  mergeInsecure({}, payload);
  console.log('INSECURE: a brand-new object now says isAdmin =', ({}).isAdmin);   // true: Object.prototype was changed
  delete Object.prototype.isAdmin;                                                 // clean up for the next demo

  mergeSafe({}, payload);
  console.log('SAFE:     a brand-new object says isAdmin     =', ({}).isAdmin);   // undefined

  // Fix 2: look up user-controlled keys in a Map, or in an object with no prototype.
  const prefs = new Map(Object.entries({ theme: 'dark' }));
  console.log('Map lookup of "__proto__":', prefs.get('__proto__'));
  // Fix 3: check own properties, not inherited ones.
  console.log('"toString" in {} =', 'toString' in {}, '| Object.hasOwn({}, "toString") =', Object.hasOwn({}, 'toString'));
}
