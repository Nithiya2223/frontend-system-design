// metric-triage.js: the "metric-first" step of a performance answer: from numbers to the first thing to investigate.
// Run: node metric-triage.js   (Node only). Edit the sample or call triage() with your own measurements.
const THRESHOLDS = { ttfb: [800, 1800], fcp: [1800, 3000], lcp: [2500, 4000], inp: [200, 500], cls: [0.1, 0.25], tbt: [200, 600] };
const status = (k, v) => (v <= THRESHOLDS[k][0] ? 'good' : v <= THRESHOLDS[k][1] ? 'needs work' : 'poor');

function triage(m) {
  const findings = [];
  const bad = (k) => m[k] !== undefined && status(k, m[k]) !== 'good';
  if (bad('ttfb')) findings.push(['network and server', `TTFB ${m.ttfb} ms: slow server, no CDN or cache, redirects, or a long DNS/TLS chain`, 'Check cache headers, CDN hit rate, server timing, redirects, region']);
  if (bad('lcp') && !bad('ttfb')) findings.push(['resource loading', `LCP ${m.lcp} ms with a fine TTFB: the LCP element is found or loaded late`, 'Find the LCP element. Preload it, set fetchpriority=high, shrink it, avoid lazy-loading it']);
  if (bad('fcp') && !bad('ttfb')) findings.push(['render blocking', `FCP ${m.fcp} ms: CSS or scripts block the first paint`, 'Inline critical CSS, defer scripts, remove unused CSS']);
  if (bad('tbt') || bad('inp')) findings.push(['main-thread JavaScript', `TBT ${m.tbt ?? '-'} ms, INP ${m.inp ?? '-'} ms: long tasks block input`, 'Profile in DevTools. Split code, defer third parties, yield to the main thread, move work to a worker']);
  if (bad('cls')) findings.push(['layout stability', `CLS ${m.cls}: content moves after it appears`, 'Reserve space for images, ads and embeds. Fix font swaps. Avoid inserting content above existing content']);
  return findings;
}
module.exports = { triage };

if (require.main === module) {
  const sample = { ttfb: 420, fcp: 2100, lcp: 4600, inp: 380, cls: 0.02, tbt: 540 };
  console.log('Measurements:', JSON.stringify(sample));
  for (const [k, v] of Object.entries(sample)) console.log(`  ${k.padEnd(5)} ${String(v).padStart(5)}  ${status(k, v)}`);
  console.log('\nInvestigate in this order:');
  triage(sample).forEach(([area, why, next], i) => console.log(`${i + 1}. ${area}\n   why : ${why}\n   next: ${next}`));
}
