// eval-vs-safe.js: why eval and new Function on user input is remote code execution, and what to use instead.
// Run: node eval-vs-safe.js
// INSECURE: for demonstration only. The "calculator" below runs ANY JavaScript the user sends.
const calcInsecure = (expr) => eval(expr);                      // new Function(`return ${expr}`)() and vm.runInNewContext are the same problem:
                                                                // the vm module is not a security boundary (see the Node.js docs)

// Safe: parse only what you mean to support. This recursive-descent parser handles numbers, + - * / and parentheses.
function calcSafe(input) {
  const tokens = String(input).match(/\d+(?:\.\d+)?|[-+*/()]|\S/g) || [];
  let i = 0;
  const peek = () => tokens[i], next = () => tokens[i++];
  function primary() {
    const t = next();
    if (t === '(') { const v = sum(); if (next() !== ')') throw new Error('missing )'); return v; }
    if (t === '-') return -primary();
    if (/^\d/.test(t || '')) return Number(t);
    throw new Error(`unexpected "${t ?? 'end'}"`);                // anything else, such as "process" or "require", is an error
  }
  function product() { let v = primary(); while (peek() === '*' || peek() === '/') v = next() === '*' ? v * primary() : v / primary(); return v; }
  function sum() { let v = product(); while (peek() === '+' || peek() === '-') v = next() === '+' ? v + product() : v - product(); return v; }
  const result = sum();
  if (i < tokens.length) throw new Error(`unexpected "${tokens[i]}"`);
  return result;
}
module.exports = { calcSafe };

if (require.main === module) {
  console.log('normal input     :', calcInsecure('2 * (3 + 4)'), '|', calcSafe('2 * (3 + 4)'));
  const attack = 'typeof process.env + " / " + process.version';   // harmless here, but it proves the attacker reaches Node internals
  console.log('INSECURE attack  :', calcInsecure(attack));
  try { calcSafe('process.exit(1)'); } catch (e) { console.log('safe parser says :', e.message); }
  // For data, use JSON.parse, never eval. Never revive functions from JSON, YAML or "serialize" libraries.
  console.log('JSON.parse       :', JSON.parse('{"theme":"dark","size":3}'));
}
