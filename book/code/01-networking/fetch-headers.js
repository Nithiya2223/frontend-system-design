// fetch-headers.js: send custom request headers with fetch and see what the server received.
// Run: node fetch-headers.js     (Node 18 or newer)
const http = require('http');
const crypto = require('crypto');

// A tiny server that answers with the request headers it received.
const server = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ method: req.method, headers: req.headers }));
});

server.listen(0, '127.0.0.1', async () => {
  const res = await fetch(`http://127.0.0.1:${server.address().port}/v1/orders`, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer demo-token',        // who I am (REQUEST header)
      'Content-Type': 'application/json',        // what the body I send is (BOTH)
      Accept: 'application/json',                // what I want back (REQUEST)
      'Idempotency-Key': crypto.randomUUID(),    // lets the server recognise a retry of this POST (REQUEST, convention)
    },
    body: JSON.stringify({ item: 'book', qty: 1 }),
  });

  const { headers } = await res.json();
  console.log('headers I set:');
  for (const name of ['authorization', 'content-type', 'accept', 'idempotency-key']) console.log(`  ${name}: ${headers[name]}`);
  console.log('headers the HTTP client added for me:');
  for (const name of ['host', 'content-length', 'accept-encoding', 'connection']) console.log(`  ${name}: ${headers[name]}`);
  // In a browser, setting Host, Cookie, Origin, Content-Length or any Sec-* header is silently ignored or refused.
  server.close();
});
