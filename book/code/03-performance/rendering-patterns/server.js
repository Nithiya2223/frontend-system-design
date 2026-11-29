// rendering-patterns/server.js: the same product page delivered six ways, to compare them honestly.
// Every pattern shows the same page. The "database" takes DB_MS to answer, so the patterns differ only in WHEN and WHERE
// that wait happens. Run: node rendering-patterns/measure.js
'use strict';
const DB_MS = 300;        // time to fetch the product data (simulated)
const SHELL_JS_MS = 200;  // time to download and run the app bundle that CSR needs (simulated)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fetchProduct = async () => { await sleep(DB_MS); return { name: 'Trail Shoe', price: 89, reviews: ['Great grip', 'Light and comfy', 'Runs small'] }; };

const page = (body, extra = '') => `<!doctype html><meta charset="utf-8"><title>Product</title><style>body{font:18px sans-serif;margin:24px}</style>${body}${extra}`;
const productHtml = (p) => `<main id="content"><h1 id="name">${p.name}</h1><p>Price: ${p.price}</p><ul id="reviews">${p.reviews.map((r) => `<li>${r}</li>`).join('')}</ul></main>`;

// ---- ISR cache (stale-while-revalidate for whole pages) ----------------------------------------------------------------
let isrCache = null, isrBuiltAt = 0, isrRegenerating = false;
const ISR_REVALIDATE_MS = 2000;
async function isrPage() {
  const age = Date.now() - isrBuiltAt;
  if (isrCache && age < ISR_REVALIDATE_MS) return isrCache;                                  // fresh: serve it
  if (isrCache) {                                                                            // stale: serve it NOW, rebuild in the background
    if (!isrRegenerating) { isrRegenerating = true; fetchProduct().then((p) => { isrCache = page(productHtml(p)); isrBuiltAt = Date.now(); }).finally(() => { isrRegenerating = false; }); }
    return isrCache;
  }
  isrCache = page(productHtml(await fetchProduct())); isrBuiltAt = Date.now(); return isrCache;   // very first request only
}

// ---- SSG: built once, before any request ("at build time") ---------------------------------------------------------------
let ssgHtml = null;
async function build() { ssgHtml = page(productHtml(await fetchProduct())); }

async function handle(req, res) {
  const path = req.url.split('?')[0];
  const html = (code = 200) => res.writeHead(code, { 'Content-Type': 'text/html; charset=utf-8' });
  switch (path) {
    // CSR: an empty shell, instantly. The browser downloads the bundle, runs it, then calls the API, then renders.
    case '/csr':
      html(); return res.end(page('<div id="root">Loading...</div>', '<script src="/bundle.js"></script>'));
    case '/bundle.js':
      await sleep(SHELL_JS_MS); res.writeHead(200, { 'Content-Type': 'text/javascript' });
      return res.end(`fetch('/api/product').then(r => r.json()).then(p => { document.getElementById('root').innerHTML = '<main id="content"><h1 id="name">' + p.name + '</h1><p>Price: ' + p.price + '</p><ul id="reviews">' + p.reviews.map(r => '<li>' + r + '</li>').join('') + '</ul></main>'; });`);
    case '/api/product':
      res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(await fetchProduct()));
    // SSR: the server waits for the data, then sends complete HTML. The first byte is late, but it is real content.
    case '/ssr':
      html(); return res.end(page(productHtml(await fetchProduct())));
    // SSG: pre-built HTML, served from memory. Fast, but only as fresh as the last build.
    case '/ssg':
      html(); return res.end(ssgHtml);
    // ISR: like SSG, but rebuilt in the background when it gets older than ISR_REVALIDATE_MS.
    case '/isr':
      html(); return res.end(await isrPage());
    // Streaming SSR: send the shell and the fast parts at once, then stream the slow part when the data arrives.
    case '/stream':
      html(); res.write(page('<h1 id="name">Trail Shoe</h1><p>Price: 89</p><div id="reviews-slot"><p>Loading reviews...</p></div>'));
      await sleep(DB_MS);
      res.write('<template id="r"><ul id="reviews"><li>Great grip</li><li>Light and comfy</li><li>Runs small</li></ul></template><script>document.getElementById("reviews-slot").replaceChildren(document.getElementById("r").content);</script>');
      return res.end();
    // Islands: static HTML for everything, and a small script only for the one interactive part.
    case '/islands':
      html(); return res.end(page(productHtml(await fetchProduct()).replace('</main>', '<button id="cart">Add to cart</button></main>'), '<script>document.getElementById("cart").addEventListener("click", () => { document.getElementById("cart").textContent = "Added"; });</script>'));
    default:
      res.writeHead(404); return res.end();
  }
}
module.exports = { handle, build, DB_MS, SHELL_JS_MS };
