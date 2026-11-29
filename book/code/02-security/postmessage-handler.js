// postmessage-handler.js: receive window.postMessage data safely. Browser code, with the check testable in Node.
// Run (the check only): node postmessage-handler.js

// Receiver. Three rules: check event.origin against an exact value, check the shape of the data, and never
// treat the data as HTML or code.
function makeMessageHandler({ allowedOrigin, expectedSource, onMessage }) {
  return function handle(event) {
    if (event.origin !== allowedOrigin) return;                  // exact match, not startsWith or includes
    if (expectedSource && event.source !== expectedSource) return; // the iframe or popup we actually opened
    const data = event.data;
    if (typeof data !== 'object' || data === null) return;       // validate the shape
    if (data.type !== 'resize' || !Number.isInteger(data.height) || data.height < 0 || data.height > 5000) return;
    onMessage(data);                                             // use the validated number, not raw markup
  };
}
module.exports = { makeMessageHandler };

// Sender. Name the target origin. Never use '*', or any page loaded into that window receives the data.
//   frame.contentWindow.postMessage({ type: 'resize', height: 480 }, 'https://widget.example.com');
// Browser wiring:
//   window.addEventListener('message', makeMessageHandler({
//     allowedOrigin: 'https://widget.example.com', expectedSource: frame.contentWindow,
//     onMessage: ({ height }) => { frame.style.height = `${height}px`; },
//   }));

if (require.main === module) {
  const seen = [];
  const handle = makeMessageHandler({ allowedOrigin: 'https://widget.example.com', onMessage: (d) => seen.push(d.height) });
  handle({ origin: 'https://widget.example.com', data: { type: 'resize', height: 480 } });          // accepted
  handle({ origin: 'https://evil.example', data: { type: 'resize', height: 480 } });                // wrong origin
  handle({ origin: 'https://widget.example.com.evil.example', data: { type: 'resize', height: 1 } });// look-alike origin
  handle({ origin: 'https://widget.example.com', data: '<img src=x onerror=alert(1)>' });           // wrong shape
  handle({ origin: 'https://widget.example.com', data: { type: 'resize', height: 'tall' } });       // wrong type
  console.log('accepted heights:', seen);                                                          // [ 480 ]
}
