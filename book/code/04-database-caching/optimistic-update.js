// optimistic-update.js: show the result of an action before the server confirms it, and roll back on failure. Run: node optimistic-update.js
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = { items: [{ id: 1, text: 'first' }], nextId: 2, fail: false };
async function serverAdd(text) { await sleep(80); if (server.fail) throw new Error('500'); const t = { id: server.nextId++, text }; server.items.push(t); return t; }

let ui = [...server.items];                                                  // what the user sees
const log = (m) => console.log(`${m.padEnd(34)} ui = ${JSON.stringify(ui.map((i) => i.text + (i.pending ? '*' : '')))}`);

async function addTodo(text) {
  const snapshot = ui;                                                       // 1. remember the state to roll back to
  const temp = { id: `tmp-${Math.random().toString(36).slice(2, 6)}`, text, pending: true };
  ui = [...ui, temp]; log(`add "${text}" (optimistic)`);                    // 2. show it NOW
  try {
    const saved = await serverAdd(text);                                     // 3. send it
    ui = ui.map((i) => (i.id === temp.id ? saved : i)); log('server confirmed');      // 4a. replace the temp id with the real one
  } catch (e) {
    ui = snapshot; log(`server failed (${e.message}), rolled back`);                    // 4b. roll back, and tell the user
  }
}
(async () => { await addTodo('second'); server.fail = true; await addTodo('third'); })();
