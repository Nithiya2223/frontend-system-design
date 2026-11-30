// batched-logger.js (browser): queue events, send them in batches, survive page unload and a failing server.
// Plain JavaScript for a <script> tag. In a bundle, export the class instead of attaching it to window.
class BatchedLogger {
  constructor({ endpoint, context = {}, maxBatch = 20, flushMs = 2000, maxQueue = 500, sampleRate = 1 }) {
    Object.assign(this, { endpoint, context, maxBatch, flushMs, maxQueue, queue: [], failures: 0, dropped: 0, sent: 0 });
    this.sampled = Math.random() < sampleRate;                                    // decide once per page visit, so a session is kept or dropped as a whole
    this.timer = setInterval(() => this.flush('timer'), flushMs);
    // The ONLY reliable moments to send on the way out: the page becoming hidden, or pagehide. "unload" is not reliable and blocks the cache.
    addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') this.flush('hidden', true); });
    addEventListener('pagehide', () => this.flush('pagehide', true));
  }
  log(level, message, data = {}) {
    if (!this.sampled && level !== 'error') return;                               // always keep errors, sample the rest
    if (this.queue.length >= this.maxQueue) { this.queue.shift(); this.dropped += 1; }   // bounded memory: drop the OLDEST when the server is unreachable
    this.queue.push({ id: crypto.randomUUID(), t: Date.now(), level, message, ...data });
    if (this.queue.length >= this.maxBatch) this.flush('size');
  }
  flush(reason, leaving = false) {
    if (!this.queue.length || this.inFlight) return;
    const batch = this.queue.splice(0, this.maxBatch);
    const body = JSON.stringify({ context: this.context, events: batch, reason });
    if (leaving && navigator.sendBeacon && navigator.sendBeacon(this.endpoint, body)) { this.sent += batch.length; return; }   // queued by the browser, survives the page
    this.inFlight = true;
    fetch(this.endpoint, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } })      // keepalive lets the request outlive the page
      .then((r) => { if (!r.ok) throw new Error(r.status); this.sent += batch.length;
        if (this.failures) { this.failures = 0; clearInterval(this.timer); this.timer = setInterval(() => this.flush('timer'), this.flushMs); } })   // healthy again: back to the normal rhythm
      .catch(() => { this.queue.unshift(...batch); this.failures += 1; clearInterval(this.timer); this.timer = setInterval(() => this.flush('retry'), Math.min(30000, this.flushMs * 2 ** this.failures)); })   // back off, then retry
      .finally(() => { this.inFlight = false; });
  }
}
