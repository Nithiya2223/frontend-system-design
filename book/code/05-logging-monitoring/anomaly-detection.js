// anomaly-detection.js: static threshold vs a seasonal baseline on hourly error counts. Run: node anomaly-detection.js
// Traffic follows the day: busy afternoons, quiet nights. A fixed threshold either misses a night regression or fires every afternoon.
let seed = 5; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const DAYS = 8, hourly = [];
for (let d = 0; d < DAYS; d += 1) for (let h = 0; h < 24; h += 1) {
  const load = 0.2 + 0.8 * Math.max(0, Math.sin((h - 6) / 24 * 2 * Math.PI));                    // peaks mid-afternoon
  let errors = 20 + 80 * load + (rnd() - 0.5) * 12;                                              // normal: 20 at night, about 100 at peak
  if (d === DAYS - 1 && h >= 2 && h <= 4) errors += 45;                                          // a bad release at night: small in absolute terms
  hourly.push(Math.round(errors));
}
const STATIC = 90, hrs = (i) => `day ${Math.floor(i / 24) + 1} ${String(i % 24).padStart(2, '0')}:00`;
const staticAlerts = [], seasonal = [];
for (let i = 24 * 3; i < hourly.length; i += 1) {
  if (hourly[i] > STATIC) staticAlerts.push(i);
  const same = [1, 2, 3].map((k) => hourly[i - 24 * k]);                                         // same hour on the previous days
  const mean = same.reduce((a, b) => a + b) / same.length, sd = Math.max(4, Math.sqrt(same.reduce((a, b) => a + (b - mean) ** 2, 0) / same.length));
  if ((hourly[i] - mean) / sd > 3.5) seasonal.push(i);                                           // more than 3.5 standard deviations above normal for this hour
}
console.log(`hours checked: ${hourly.length - 72}. The real regression is on day ${DAYS}, 02:00 to 04:00.`);
console.log(`static threshold (> ${STATIC} errors/hour): ${staticAlerts.length} alerts. At night it never fires (about 45 + 20 = 65 errors), in the afternoon it fires on normal load`);
console.log(`  hours: ${staticAlerts.map(hrs).slice(0, 4).join(', ')} ...`);
console.log(`seasonal baseline (same hour, 3 days): ${seasonal.length} alerts: ${seasonal.map(hrs).join(', ') || 'none'}`);
