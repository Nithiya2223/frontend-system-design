// idb-and-dexie.js: the same data layer with the two popular IndexedDB wrappers. Needs: npm install idb dexie (VERIFY versions).
import { openDB } from 'idb';
import Dexie from 'dexie';

// ---- idb: a thin promise wrapper. You still think in stores, indexes and transactions. ---------------------------------
export async function openOrdersDb() {
  return openDB('shop', 2, {
    upgrade(db, oldVersion, newVersion, tx) {
      if (oldVersion < 1) db.createObjectStore('orders', { keyPath: 'id' }).createIndex('byStatus', 'status');
      if (oldVersion < 2) tx.objectStore('orders').createIndex('byTotal', 'total');
    },
  });
}
export async function openOrders(status) {
  const db = await openOrdersDb();
  return db.getAllFromIndex('orders', 'byStatus', status);
}

// ---- Dexie: a higher-level API with a query builder, versioned schema strings and live queries. ------------------------
export const dexie = new Dexie('shop');
dexie.version(1).stores({ orders: 'id, status' });                                  // primary key, then indexed fields
dexie.version(2).stores({ orders: 'id, status, total' }).upgrade((tx) => tx.table('orders').toCollection().modify({ currency: 'INR' }));
export const bigOpenOrders = () => dexie.orders.where('status').equals('open').and((o) => o.total > 100).toArray();
