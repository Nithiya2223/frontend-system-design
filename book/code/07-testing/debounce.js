// debounce.js: run fn only after calls have stopped for `ms`. The classic thing that is hard to test with real time.
function debounce(fn, ms) {
  let timer;
  const debounced = (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}
module.exports = { debounce };
