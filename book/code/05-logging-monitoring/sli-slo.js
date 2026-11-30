// sli-slo.js: error budgets and burn-rate alerts against a simple threshold alert. Run: node sli-slo.js (Node only)
// SLI = share of API requests that succeed. SLO = 99.9% over 30 days, so the error budget is 0.1% of requests.
let seed = 11; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const normal = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
const SLO = 0.999, BUDGET = 1 - SLO, RPM = 1000, MINUTES = 30 * 24 * 60;
const incidents = [{ from: 12 * 1440 + 600, to: 12 * 1440 + 640, rate: 0.05 },        // a 40 minute outage: 5% of requests fail
                   { from: 20 * 1440 + 300, to: 20 * 1440 + 660, rate: 0.01 }];        // a 6 hour slow burn: 1% fail (10x the budget rate)
const series = Array.from({ length: MINUTES }, (_, m) => {
  const inc = incidents.find((i) => m >= i.from && m < i.to); const p = inc ? inc.rate : 0.0004;           // normal background: 0.04%
  const failed = Math.max(0, Math.round(RPM * p + normal() * Math.sqrt(RPM * p)));                          // a noisy count per minute
  return { total: RPM, failed };
});
const rate = (end, win) => { let f = 0, t = 0; for (let i = Math.max(0, end - win + 1); i <= end; i += 1) { f += series[i].failed; t += series[i].total; } return f / t; };

// A: the naive alert. "Page when the error rate in the last minute is above the budget rate (0.1%)."
// B: multi-window burn rate. Burn rate 1 = spending the budget exactly over the full 30 days. Page at 14.4x for BOTH 1 h and 5 min,
//    or 6x for BOTH 6 h and 30 min. The short window makes it stop firing soon after the problem ends.
const naive = [], burn = [];
let nOn = false, bOn = false;
for (let m = 0; m < MINUTES; m += 1) {
  const n = rate(m, 1) > BUDGET; if (n && !nOn) naive.push(m); nOn = n;
  const b = (rate(m, 60) / BUDGET > 14.4 && rate(m, 5) / BUDGET > 14.4) || (rate(m, 360) / BUDGET > 6 && rate(m, 30) / BUDGET > 6); if (b && !bOn) burn.push(m); bOn = b;
}
const day = (m) => `day ${Math.floor(m / 1440) + 1} ${String(Math.floor(m % 1440 / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const spent = series.reduce((s, x) => s + x.failed, 0) / series.reduce((s, x) => s + x.total, 0);
console.log(`budget used over 30 days: ${(spent / BUDGET * 100).toFixed(0)}% of the error budget (${(spent * 100).toFixed(3)}% of requests failed)`);
console.log(`\nA. threshold on 1 minute  : ${naive.length} pages in 30 days, 2 real incidents -> ${naive.length - 2} or more false alarms`);
console.log(`B. burn rate, two windows : ${burn.length} pages: ${burn.map(day).join(', ')}`);
console.log(`   incident 1 began ${day(incidents[0].from)}, incident 2 began ${day(incidents[1].from)}`);
