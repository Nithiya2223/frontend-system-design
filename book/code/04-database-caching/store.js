// store.js: a 25-line Redux-style store: one state tree, actions, a pure reducer, subscribers, memoized selectors.
// Run: node store.js (Node only). Data flows one way: action -> reducer -> new state -> subscribers -> view.
function createStore(reducer, initial) {
  let state = initial; const subs = new Set();
  return { getState: () => state,
    dispatch(action) { const next = reducer(state, action); if (next === state) return; state = next; subs.forEach((f) => f(state)); },
    subscribe(f) { subs.add(f); return () => subs.delete(f); } };
}
const reducer = (s, a) => {
  switch (a.type) {
    case 'todo/added':   return { ...s, todos: [...s.todos, { id: s.todos.length + 1, text: a.text, done: false }] };
    case 'todo/toggled': return { ...s, todos: s.todos.map((t) => (t.id === a.id ? { ...t, done: !t.done } : t)) };
    case 'filter/set':   return { ...s, filter: a.filter };
    default: return s;                                                                // unknown action: same object, no notification
  }
};
// A selector computes DERIVED state. The memoized one recomputes only when its inputs change (compare by reference).
let computed = 0;
const same = (a, b) => a && a.length === b.length && a.every((x, i) => x === b[i]);
const memoize = (select, compute) => { let lastIn, lastOut; return (s) => { const input = select(s); if (!same(lastIn, input)) { lastIn = input; lastOut = compute(...input); } return lastOut; }; };
const visible = memoize((s) => [s.todos, s.filter], (todos, filter) => { computed += 1; return todos.filter((t) => (filter === 'all' ? true : filter === 'done' ? t.done : !t.done)); });

const store = createStore(reducer, { todos: [], filter: 'all', user: 'Asha' });
let renders = 0; store.subscribe((s) => { renders += 1; visible(s); });
['learn caching', 'write notes'].forEach((text) => store.dispatch({ type: 'todo/added', text }));
store.dispatch({ type: 'todo/toggled', id: 1 });
store.dispatch({ type: 'filter/set', filter: 'done' });
store.dispatch({ type: 'unknown' });
store.dispatch({ type: 'user/renamed' });                                            // not handled: nothing happens
console.log('visible todos  :', visible(store.getState()).map((t) => t.text));
console.log('notifications  :', renders, ' (actions dispatched: 6, two changed nothing)');
console.log('filter runs    :', computed, ' (memoized: reused while todos and filter were the same object)');
