// parallel-sim.js: how long does a test run take with more workers, and how often does a flaky suite fail? Run: node parallel-sim.js
// A seeded simulation. The numbers show the SHAPE of the trade-off, not a benchmark of any tool.
let seed = 9; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
// 240 end-to-end tests in 30 files. Test length: 2 to 12 seconds, a few much longer. Some files are heavy.
const files = Array.from({ length: 30 }, (_, f) => Array.from({ length: 8 }, () => 2 + rnd() * 6 + (rnd() < 0.08 ? 25 : 0)));
const tests = files.flat();
const total = tests.reduce((a, b) => a + b, 0);

// Schedule jobs on N workers: always give the next job to the worker that is free first (what test runners do).
const makespan = (jobs, workers, overhead = 0) => { const w = Array(workers).fill(0); for (const j of jobs) { const i = w.indexOf(Math.min(...w)); w[i] += j + overhead; } return Math.max(...w); };
const fileJobs = files.map((f) => f.reduce((a, b) => a + b, 0));
console.log(`240 tests, ${(total / 60).toFixed(1)} minutes of work if run one after another\n`);
console.log('workers  by test (fully parallel)  by file (tests of a file stay together)  speed-up by test');
for (const n of [1, 2, 4, 8, 16, 32]) {
  const byTest = makespan([...tests].sort((a, b) => b - a), n, 0.3), byFile = makespan([...fileJobs].sort((a, b) => b - a), n, 2);   // each file pays a start-up cost
  console.log(`${String(n).padStart(5)}    ${(byTest / 60).toFixed(1).padStart(8)} min              ${(byFile / 60).toFixed(1).padStart(8)} min                          ${(total / byTest).toFixed(1)}x`);
}
console.log('A floor appears: by test it is the longest single test, and by file it is the heaviest file. Past that, extra workers only add cost.\n');

// Flaky tests: a suite fails if ANY test fails, so small flake rates add up.
console.log('chance that a suite run fails by pure flakiness (no real bug):');
console.log('tests   flake rate per test   no retries   with 2 retries');
for (const n of [50, 200, 500]) for (const p of [0.002, 0.01]) {
  const noRetry = 1 - (1 - p) ** n, retry = 1 - (1 - p ** 3) ** n;                 // a test fails the run only if all 3 attempts fail
  console.log(`${String(n).padStart(5)}   ${(p * 100).toFixed(1).padStart(6)}%              ${(noRetry * 100).toFixed(0).padStart(6)}%       ${(retry * 100).toFixed(4).padStart(8)}%`);
}
console.log('\nRetries hide flakiness, they do not fix it: a test that needs a retry is still wrong, and it still costs time. Track the retry rate.');
