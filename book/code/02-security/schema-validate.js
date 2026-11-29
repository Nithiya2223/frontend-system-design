// schema-validate.js: one schema, used by the browser form AND the server handler. No dependencies.
// Run: node schema-validate.js
const schema = {
  name:  { type: 'string', min: 1, max: 60 },
  email: { type: 'string', max: 254, pattern: /^[^@\s]+@[^@\s]+\.[^@\s]+$/ },
  age:   { type: 'integer', min: 13, max: 120 },
  role:  { type: 'string', oneOf: ['reader', 'author'] },           // an allowlist, not a denylist
};

function validate(schema, input) {
  // Null-prototype objects: with a plain {}, errors['__proto__'] = 'text' is silently ignored (a classic trap),
  // so the attack field would never be reported.
  const errors = Object.create(null);
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return { ok: false, errors: { _: 'object expected' } };
  for (const key of Object.keys(input)) {
    if (!Object.hasOwn(schema, key)) errors[key] = 'unknown field';  // reject extras (hasOwn: "in" would find inherited keys)
  }
  const value = Object.create(null);
  for (const [key, rule] of Object.entries(schema)) {
    const v = input[key];
    if (v === undefined) { errors[key] = 'required'; continue; }
    if (rule.type === 'string' && typeof v !== 'string') { errors[key] = 'must be text'; continue; }
    if (rule.type === 'integer' && !Number.isInteger(v)) { errors[key] = 'must be a whole number'; continue; }
    const size = rule.type === 'string' ? v.length : v;
    if (rule.min !== undefined && size < rule.min) errors[key] = `at least ${rule.min}`;
    else if (rule.max !== undefined && size > rule.max) errors[key] = `at most ${rule.max}`;
    else if (rule.pattern && !rule.pattern.test(v)) errors[key] = 'wrong format';
    else if (rule.oneOf && !rule.oneOf.includes(v)) errors[key] = `one of ${rule.oneOf.join(', ')}`;
    else value[key] = v;
  }
  return { ok: Object.keys(errors).length === 0, errors, value };
}
module.exports = { schema, validate };

if (require.main === module) {
  // Browser: validate for fast feedback (UX). Server: validate AGAIN, because the client can be bypassed with curl.
  const good = { name: 'Asha', email: 'asha@example.com', age: 29, role: 'author' };
  const bad = JSON.parse('{"name":"","email":"nope","age":"29","role":"admin","__proto__":{"isAdmin":true}}');
  console.log('good:', validate(schema, good).ok);
  console.log('bad :', Object.entries(validate(schema, bad).errors));
}
