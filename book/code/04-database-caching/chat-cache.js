// chat-cache.js: the client-side data model of a chat screen. Run: node chat-cache.js (Node only)
// Ideas: messages are stored by id, so the same message from two sources merges. A sent message is optimistic under a
// client id and reconciled when the server confirms. The last seen cursor lets the app catch up after a disconnect.
const store = { byId: {}, order: [], cursor: 0 };
const render = () => store.order.map((id) => { const m = store.byId[id]; return `${m.text}${m.status === 'sending' ? ' (sending)' : ''}`; });

function upsert(m) {                                                           // used by websocket pushes AND by fetch results
  if (!store.byId[m.id]) store.order.push(m.id);
  store.byId[m.id] = { ...store.byId[m.id], ...m };
  if (m.seq) store.cursor = Math.max(store.cursor, m.seq);
  store.order.sort((a, b) => (store.byId[a].seq ?? Infinity) - (store.byId[b].seq ?? Infinity));    // unconfirmed messages stay at the end
}
function send(text) { const id = `client-${Object.keys(store.byId).length + 1}`; upsert({ id, text, status: 'sending' }); return id; }
function confirm(clientId, serverMsg) {                                        // the server assigned a real id and a sequence number
  const pending = store.byId[clientId]; delete store.byId[clientId]; store.order = store.order.filter((x) => x !== clientId);
  upsert({ ...pending, ...serverMsg, status: 'sent' });
}
// the server's log, and what the client missed while offline
const serverLog = [{ id: 'm1', seq: 1, text: 'hi' }, { id: 'm2', seq: 2, text: 'are you there?' }, { id: 'm3', seq: 3, text: 'call me' }, { id: 'm4', seq: 4, text: 'ok?' }];

upsert(serverLog[0]); upsert(serverLog[1]);                                    // loaded by the first fetch
console.log('1 loaded            :', render(), ' cursor =', store.cursor);
// The connection dropped and came back. Ask only for what was missed: everything after the stored cursor.
const missed = serverLog.filter((m) => m.seq > store.cursor);
missed.forEach(upsert); console.log(`2 caught up (seq>2)  :`, render(), ' cursor =', store.cursor);
const c = send('on my way'); console.log('3 send, optimistic  :', render());
upsert(serverLog[3]); console.log('4 duplicate push    :', render(), ' <- same id merges, no duplicate');
confirm(c, { id: 'm5', seq: 5 }); console.log('5 server confirmed  :', render());
