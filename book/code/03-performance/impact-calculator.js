// impact-calculator.js: turn a measured speed-up into a rough revenue estimate. Run: node impact-calculator.js
// The model is simple on purpose: revenue = sessions x conversion rate x order value. The uplift is YOUR input.
// Take it from your own A/B test, not from another company's case study, because sites differ a lot.
function estimate({ monthlySessions, conversionRate, averageOrderValue, relativeUplift }) {
  const base = monthlySessions * conversionRate * averageOrderValue;
  const faster = base * (1 + relativeUplift);
  return { base, faster, gainPerMonth: faster - base };
}
const money = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 0 });

const shop = { monthlySessions: 500_000, conversionRate: 0.02, averageOrderValue: 40 };      // example numbers, not a forecast
console.log('Example shop: 500,000 sessions a month, 2% convert, 40 per order');
for (const uplift of [0.01, 0.03, 0.08]) {
  const r = estimate({ ...shop, relativeUplift: uplift });
  console.log(`  if sales rise ${(uplift * 100).toFixed(0).padStart(2)}% -> ${money(r.base)} becomes ${money(r.faster)} per month (+${money(r.gainPerMonth)})`);
}
console.log('\nUse it to decide priority: compare the monthly gain with the engineering cost, and re-run it with a measured uplift.');
