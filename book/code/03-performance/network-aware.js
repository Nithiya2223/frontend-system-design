// network-aware.js (browser): adapt to slow connections and data-saver mode. navigator.connection is not available in every browser (VERIFY).
const c = navigator.connection || {};
const slow = c.saveData === true || /(^|-)2g$/.test(c.effectiveType || '') || (c.downlink && c.downlink < 1);   // downlink is in Mbit/s

if (slow) {
  document.documentElement.classList.add('lite');          // CSS can hide heavy decoration: .lite .hero-video { display: none }
  document.querySelectorAll('video[autoplay]').forEach((v) => { v.removeAttribute('autoplay'); v.preload = 'none'; });
}
addEventListener('offline', () => showBanner('You are offline. Showing saved content.'));
addEventListener('online', () => showBanner('Back online.'));
function showBanner(text) { const el = document.getElementById('net-banner'); if (el) { el.textContent = text; el.hidden = false; } }
