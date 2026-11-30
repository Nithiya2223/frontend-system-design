// alert-dedupe.js: from 185 raw alerts to a handful of notifications. Run: node alert-dedupe.js (Node only)
// Techniques: require N consecutive breaches (flap damping), group by fingerprint, cooldown, route by severity.
let seed = 3; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const raw = [];                                                                          // one evaluation per minute for 3 hours
for (let m = 0; m < 180; m += 1) {
  if (rnd() < 0.35) raw.push({ m, rule: 'error-rate-high', service: 'checkout', sev: 'warning' });                  // a flapping condition
  if (rnd() < 0.2) raw.push({ m, rule: 'lcp-p75-over-2.5s', service: 'web', sev: 'warning' });
  if (m >= 100 && m < 130) { raw.push({ m, rule: 'error-rate-high', service: 'checkout', sev: 'critical' }, { m, rule: 'payment-failures', service: 'checkout', sev: 'critical' }, { m, rule: 'checkout-success-drop', service: 'checkout', sev: 'critical' }); }   // a real incident
}
const route = { critical: 'page the on-call', warning: 'Slack channel', info: 'ticket' };
function process(alerts, { consecutive = 3, cooldown = 30 } = {}) {
  const streak = new Map(), lastSent = new Map(), out = [];
  const byMinute = new Map(); alerts.forEach((a) => { const k = a.m; byMinute.set(k, [...(byMinute.get(k) || []), a]); });
  for (let m = 0; m < 180; m += 1) {
    const now = byMinute.get(m) || [], active = new Set(now.map((a) => `${a.service}:${a.rule}`));
    for (const key of new Set([...streak.keys(), ...active])) streak.set(key, active.has(key) ? (streak.get(key) || 0) + 1 : 0);          // reset when it clears: flap damping
    for (const a of now) {
      const key = `${a.service}:${a.rule}`; if (streak.get(key) < consecutive) continue;
      const group = a.sev === 'critical' ? `${a.service}:incident` : key;                      // critical alerts of one service become ONE incident
      if (lastSent.has(group) && m - lastSent.get(group) < cooldown) continue;                 // cooldown: do not repeat
      lastSent.set(group, m); out.push({ m, group, channel: route[a.sev] });
    }
  }
  return out;
}
const naive = raw.length, tuned = process(raw);
console.log(`raw alert evaluations : ${naive} (every one would notify someone)`);
console.log(`after damping, grouping and cooldown: ${tuned.length} notifications`);
tuned.forEach((n) => console.log(`  minute ${String(n.m).padStart(3)}  ${n.channel.padEnd(16)} ${n.group}`));
