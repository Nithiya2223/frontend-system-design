// relational-vs-document.js: the same order data as related tables and as one document. Run: node relational-vs-document.js
// RELATIONAL: each fact lives in ONE place. Reading an order needs a join. Renaming a product is one change.
const products = new Map([[1, { id: 1, name: 'Trail Shoe', price: 89 }], [2, { id: 2, name: 'Sock', price: 9 }]]);
const orders = [{ id: 100, userId: 7 }];
const orderItems = [{ orderId: 100, productId: 1, qty: 1 }, { orderId: 100, productId: 2, qty: 3 }];

const readOrderJoin = (id) => ({ ...orders.find((o) => o.id === id),                      // JOIN orders, order_items, products
  items: orderItems.filter((i) => i.orderId === id).map((i) => ({ qty: i.qty, ...products.get(i.productId) })) });

// DOCUMENT: one read returns everything, so reads are simple and fast. Product data is COPIED into each order.
const orderDocs = [{ id: 100, userId: 7, items: [{ name: 'Trail Shoe', price: 89, qty: 1 }, { name: 'Sock', price: 9, qty: 3 }] },
                   { id: 101, userId: 8, items: [{ name: 'Trail Shoe', price: 89, qty: 2 }] }];

console.log('relational read (join):', JSON.stringify(readOrderJoin(100)));
console.log('document read         :', JSON.stringify(orderDocs[0]));

products.get(1).name = 'Trail Shoe 2';                                                       // rename the product
const touched = orderDocs.flatMap((o) => o.items).filter((i) => i.name === 'Trail Shoe');
touched.forEach((i) => { i.name = 'Trail Shoe 2'; });
console.log('\nrename a product');
console.log('  relational: 1 row changed, every order shows the new name through the join');
console.log(`  document  : ${touched.length} embedded copies had to be changed (miss one and the data disagrees)`);
console.log('  Copying is sometimes right: an order should keep the name and price it was bought under.');
