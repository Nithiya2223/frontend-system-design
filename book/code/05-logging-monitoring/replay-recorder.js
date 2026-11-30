// replay-recorder.js (browser): a tiny session recorder to show the idea and the privacy rules. Real tools (rrweb, LogRocket,
// Datadog, Sentry Replay) do the same with far more care. Everything is MASKED BY DEFAULT: you opt content IN, not out.
function startRecording(root = document.body) {
  const events = []; const t0 = performance.now(); const add = (type, data) => events.push({ t: Math.round(performance.now() - t0), type, ...data });
  const maskText = (s) => s.replace(/\S/g, '*');                                       // keep the layout, lose the content
  const snapshot = (node) => {                                                         // serialise the page, with sensitive parts masked
    const c = node.cloneNode(true);
    c.querySelectorAll('input, textarea, select').forEach((el) => { el.removeAttribute('value'); el.value = ''; el.setAttribute('data-masked', ''); });
    c.querySelectorAll('[data-private], .pii').forEach((el) => { el.textContent = maskText(el.textContent); });
    c.querySelectorAll('script').forEach((el) => el.remove());
    return c.outerHTML;
  };
  add('snapshot', { html: snapshot(root) });
  const mo = new MutationObserver((list) => list.forEach((m) => add('mutation', { target: m.target.nodeName, kind: m.type, added: m.addedNodes.length, removed: m.removedNodes.length })));
  mo.observe(root, { childList: true, subtree: true, attributes: true, characterData: true });
  root.addEventListener('input', (e) => add('input', { field: e.target.name || e.target.id, length: undefined, value: '***' }), true);   // never the typed value
  root.addEventListener('click', (e) => add('click', { x: Math.round(e.clientX), y: Math.round(e.clientY), target: e.target.id || e.target.tagName }), true);
  return { events, stop: () => mo.disconnect() };
}
