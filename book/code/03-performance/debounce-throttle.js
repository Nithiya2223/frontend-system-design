// debounce-throttle.js: how many times an expensive handler runs for 100 key presses. Run: node debounce-throttle.js (Node only)
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };       // run after the calls STOP
const throttle = (fn, ms) => { let last = 0; return (...a) => { const now = Date.now(); if (now - last >= ms) { last = now; fn(...a); } }; };   // run at most once per interval

(async () => {
  const counts = { raw: 0, debounced: 0, throttled: 0 };
  const raw = () => { counts.raw += 1; }, deb = debounce(() => { counts.debounced += 1; }, 150), thr = throttle(() => { counts.throttled += 1; }, 100);
  for (let i = 0; i < 100; i += 1) { raw(); deb(); thr(); await new Promise((r) => setTimeout(r, 20)); }     // a key press every 20 ms for 2 seconds
  await new Promise((r) => setTimeout(r, 300));                                                              // let the last debounce fire
  console.log('100 events over 2 seconds');
  console.log(`  every event runs the handler : ${counts.raw} calls`);
  console.log(`  debounce 150 ms              : ${counts.debounced} call  (runs once, after typing stops: search-as-you-type)`);
  console.log(`  throttle 100 ms              : ${counts.throttled} calls (runs steadily while it continues: scroll, resize, drag)`);
  console.log('For visual updates prefer requestAnimationFrame over a fixed throttle: it runs once per frame, right before painting.');
})();
