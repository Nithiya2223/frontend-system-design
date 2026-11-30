// release-health.js: staged rollout with an automatic halt, and how fast each kind of fix stops the damage.
// Run: node release-health.js (Node only)
let seed = 21; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const USERS_PER_HOUR = 20000, CRASH = { old: 0.004, bad: 0.06 };                          // the new release crashes 6% of sessions, the old one 0.4%

console.log('A. staged rollout of a bad release (halt if crash-free falls 0.5 points below the old release, with 500 sessions)');
const stages = [0.01, 0.05, 0.25, 1.0]; let affected = 0, halted = null;
for (const share of stages) {
  const sessions = Math.round(USERS_PER_HOUR * share), newCount = sessions, oldCount = USERS_PER_HOUR - sessions;
  let newCrash = 0, oldCrash = 0; for (let i = 0; i < newCount; i += 1) if (rnd() < CRASH.bad) newCrash += 1; for (let i = 0; i < Math.min(oldCount, 20000); i += 1) if (rnd() < CRASH.old) oldCrash += 1;
  const cfNew = 1 - newCrash / newCount, cfOld = 1 - oldCrash / Math.max(1, Math.min(oldCount, 20000)); affected += newCrash;
  const halt = newCount >= 500 && cfOld - cfNew > 0.005;
  console.log(`  ${String(share * 100).padStart(3)}% of users: ${String(newCount).padStart(5)} sessions on v2, crash-free v2 ${(cfNew * 100).toFixed(1)}% vs v1 ${(cfOld * 100).toFixed(1)}% -> ${halt ? 'HALT and roll back' : 'continue'}`);
  if (halt) { halted = share; break; }
}
const full = Math.round(USERS_PER_HOUR * CRASH.bad);
console.log(`  crashed sessions in that first hour: ${affected} with staged rollout, about ${full} if it had gone to everyone at once\n`);

console.log('B. time to stop the damage (crash rate 6%, 20,000 sessions per hour, detected 10 minutes after release)');
const fixes = [['feature flag kill switch (config poll 30 s)', 1], ['roll back the deploy (build, deploy, CDN purge)', 12], ['forward fix: hotfix, review, test, deploy', 55]];
for (const [name, mins] of fixes) console.log(`  ${name.padEnd(48)} +${String(mins).padStart(2)} min -> ${Math.round(USERS_PER_HOUR / 60 * (10 + mins) * CRASH.bad)} crashed sessions`);
