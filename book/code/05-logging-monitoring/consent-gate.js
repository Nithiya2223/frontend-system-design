// consent-gate.js: send telemetry only for what the user agreed to. Run: node consent-gate.js (Node only)
// Rule of thumb (not legal advice): strictly necessary diagnostics (security, fraud, the error that stops the page) may need no consent in
// many places, while analytics, replay and marketing need opt-in under GDPR-style rules (VERIFY with your legal team).
const CATEGORIES = { error: 'necessary', security: 'necessary', performance: 'analytics', analytics: 'analytics', replay: 'analytics', marketing: 'marketing' };
function createTelemetry({ consent, doNotTrack = false, send }) {
  const allowed = (kind) => { const cat = CATEGORIES[kind]; if (!cat) return false; if (cat === 'necessary') return true; return !doNotTrack && consent[cat] === true; };
  return { track(kind, data) { if (!allowed(kind)) return false; send({ kind, ...data }); return true; }, setConsent(c) { Object.assign(consent, c); } };
}
const sent = []; const t = createTelemetry({ consent: { analytics: false, marketing: false }, send: (e) => sent.push(e.kind) });
const run = (label) => { sent.length = 0; ['error', 'performance', 'analytics', 'replay', 'marketing', 'unknown-kind'].forEach((k) => t.track(k, {})); console.log(label.padEnd(30), 'sent:', sent.join(', ') || 'nothing'); };
run('no choice made yet'); t.setConsent({ analytics: true }); run('analytics accepted');
t.setConsent({ analytics: true, marketing: true }); run('everything accepted');
const dnt = createTelemetry({ consent: { analytics: true }, doNotTrack: true, send: (e) => sent.push(e.kind) }); sent.length = 0; ['error', 'analytics'].forEach((k) => dnt.track(k, {}));
console.log('Do Not Track / GPC on'.padEnd(30), 'sent:', sent.join(', '));
console.log('\nUnknown event kinds are dropped by default: new telemetry needs a category before it can ship.');
