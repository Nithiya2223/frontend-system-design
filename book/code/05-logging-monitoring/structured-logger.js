// structured-logger.js: levels, context, redaction and volume control. Run: node structured-logger.js (Node only)
const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const REDACT_KEYS = /^(password|passwd|token|accesstoken|authorization|cookie|card|cardnumber|cvv|ssn)$/i;
const PATTERNS = [[/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]'], [/\b(?:\d[ -]?){13,16}\b/g, '[card]'], [/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[jwt]']];

function redact(value, depth = 0) {                                          // never log secrets: drop by key AND scan strings by pattern
  if (depth > 5) return '[deep]';
  if (typeof value === 'string') return PATTERNS.reduce((s, [re, to]) => s.replace(re, to), value);
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, REDACT_KEYS.test(k) ? '[redacted]' : redact(v, depth + 1)]));
  return value;
}
function createLogger({ context = {}, minLevel = 'info', sampleRates = {}, sink = (line) => console.log(line) } = {}) {
  const stats = { written: 0, dropped: 0, bytes: 0 };
  const log = (level, message, fields = {}) => {
    if (LEVELS[level] < LEVELS[minLevel]) { stats.dropped += 1; return; }                      // level filter
    if (Math.random() >= (sampleRates[level] ?? 1)) { stats.dropped += 1; return; }            // sampling: keep a fraction of noisy levels
    const line = JSON.stringify({ ts: new Date().toISOString(), level, message, ...context, ...redact(fields) });
    stats.written += 1; stats.bytes += line.length; sink(line);
  };
  return { ...Object.fromEntries(Object.keys(LEVELS).map((l) => [l, (m, f) => log(l, m, f)])), stats, child: (extra) => createLogger({ context: { ...context, ...extra }, minLevel, sampleRates, sink }) };
}

const ctx = { app: 'shop-web', version: '2026.11.3', session: 's-81f2', route: '/checkout', browser: 'Chrome 131' };
const logger = createLogger({ context: ctx });
logger.info('payment submitted', { email: 'asha@example.com', card: '4111 1111 1111 1111', note: 'paid by asha@example.com', token: 'abc' });
logger.error('payment failed', { status: 502, url: '/api/pay', auth: 'eyJhbGciOi.eyJzdWIi.sig' });
logger.debug('this is dropped at minLevel info');

// Volume and cost: 100,000 sessions a day, each producing 40 debug, 25 info, 1 warn events, errors are rare.
const sessions = 100000, avg = 330;
const perDay = (n, rate = 1) => (n * sessions * rate * avg) / 1e9;
console.log('\nvolume per day (GB) at about 330 bytes per event');
console.log('  everything, no sampling :', (perDay(66)).toFixed(2));
console.log('  drop debug              :', (perDay(26)).toFixed(2));
console.log('  info sampled at 10%     :', (perDay(1) + perDay(25, 0.1)).toFixed(2), '(warn and error kept at 100%)');
