// sampling.js: random per-event sampling breaks sessions, per-session sampling keeps them whole. Run: node sampling.js
const crypto = require('crypto');
const keepRandom = (rate) => Math.random() < rate;
const keepSession = (sessionId, rate) => crypto.createHash('sha1').update(sessionId).digest().readUInt32BE(0) / 2 ** 32 < rate;   // same id, same answer

let seed = 7; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const sessions = Array.from({ length: 2000 }, (_, i) => ({ id: `s${i}`, events: 5 + Math.floor(rnd() * 20), hasError: rnd() < 0.03 }));
const RATE = 0.1;

function run(name, keepEvent, keepErrorsAlways = false) {
  let kept = 0, total = 0, complete = 0, partial = 0, errSessionsSeen = 0;
  for (const s of sessions) {
    let k = 0; const forceKeep = keepErrorsAlways && s.hasError;
    for (let e = 0; e < s.events; e += 1) { total += 1; if (forceKeep || keepEvent(s.id)) { k += 1; kept += 1; } }
    if (k === s.events) complete += 1; else if (k > 0) partial += 1;
    if (s.hasError && k > 0) errSessionsSeen += 1;
  }
  console.log(`${name.padEnd(34)} events kept ${(kept / total * 100).toFixed(1).padStart(5)}%  whole sessions ${String(complete).padStart(4)}  broken sessions ${String(partial).padStart(4)}  sessions with an error visible ${errSessionsSeen}/${sessions.filter((s) => s.hasError).length}`);
}
console.log('2000 sessions, keep about 10% of the data');
run('random per event', () => keepRandom(RATE));
run('per session (hash of session id)', (id) => keepSession(id, RATE));
run('per session, but keep every error', (id) => keepSession(id, RATE), true);
