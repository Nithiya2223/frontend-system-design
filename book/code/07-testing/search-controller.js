// search-controller.js: a framework-free "search as you type" controller. It debounces input, calls an API and ignores stale answers.
// The API client is INJECTED, so a test can pass a fake. That is the simplest and most reliable form of mocking.
const { debounce } = require('./debounce');

function createSearch({ api, onState, delay = 300 }) {
  let latest = 0;
  const run = async (query) => {
    if (!query.trim()) return onState({ status: 'idle', results: [] });
    const id = ++latest;                                          // each request gets a number
    onState({ status: 'loading', results: [] });
    try {
      const results = await api.search(query);
      if (id === latest) onState({ status: 'ready', results });   // an older, slower answer must not overwrite a newer one
    } catch (error) {
      if (id === latest) onState({ status: 'error', results: [], message: error.message });
    }
  };
  const debounced = debounce(run, delay);
  return { type: debounced, flush: run };
}
module.exports = { createSearch };
