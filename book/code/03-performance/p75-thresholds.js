// p75-thresholds.js: why field data uses the 75th percentile and not the average. Run: node p75-thresholds.js
// 1000 synthetic page loads with a realistic long tail (most visits are fast, some are on slow phones).
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rand = rng(42);
const normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
const lcpSamples = Array.from({ length: 1000 }, () => Math.exp(Math.log(1900) + 0.45 * normal()));   // ms, log-normal: median about 1.9 s

const percentile = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)]; };
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const rate = (ms) => (ms <= 2500 ? 'good' : ms <= 4000 ? 'needs improvement' : 'poor');     // LCP thresholds

console.log('LCP over 1000 simulated visits');
for (const [label, v] of [['average', mean(lcpSamples)], ['median (p50)', percentile(lcpSamples, 50)], ['p75  <- the one that counts', percentile(lcpSamples, 75)], ['p95', percentile(lcpSamples, 95)]]) {
  console.log(`  ${label.padEnd(28)} ${String(Math.round(v)).padStart(5)} ms   ${rate(v)}`);
}
const buckets = { good: 0, 'needs improvement': 0, poor: 0 };
lcpSamples.forEach((x) => { buckets[rate(x)] += 1; });
console.log('\nShare of visits in each band:', Object.entries(buckets).map(([k, n]) => `${k} ${(n / 10).toFixed(1)}%`).join(', '));
console.log('The page passes LCP only if p75 is good, meaning at least 75% of visits are good.');
