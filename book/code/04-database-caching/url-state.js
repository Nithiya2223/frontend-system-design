// url-state.js: keep filter state in the URL, so refresh, back and share links work. Run: node url-state.js (Node only)
const defaults = { q: '', sort: 'new', page: 1, tags: [] };
const toUrl = (s) => { const p = new URLSearchParams();
  if (s.q) p.set('q', s.q); if (s.sort !== defaults.sort) p.set('sort', s.sort); if (s.page > 1) p.set('page', s.page);
  s.tags.forEach((t) => p.append('tag', t)); const qs = p.toString(); return qs ? `?${qs}` : '?'; };       // defaults stay out of the URL
const fromUrl = (search) => { const p = new URLSearchParams(search); const page = Number(p.get('page'));
  return { q: p.get('q') ?? defaults.q, sort: ['new', 'top'].includes(p.get('sort')) ? p.get('sort') : defaults.sort,   // validate: URLs are user input
           page: Number.isInteger(page) && page > 0 ? page : defaults.page, tags: p.getAll('tag') }; };

const state = { q: 'shoes & socks', sort: 'top', page: 3, tags: ['trail', 'sale'] };
const url = toUrl(state);
console.log('state ->', url);
console.log('url   ->', JSON.stringify(fromUrl(url)));
console.log('round trip equal:', JSON.stringify(fromUrl(url)) === JSON.stringify(state));
console.log('hostile url  ->', JSON.stringify(fromUrl('?page=-4&sort=<script>&tag=a&tag=b')));
