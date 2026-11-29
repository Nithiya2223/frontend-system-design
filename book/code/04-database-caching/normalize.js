// normalize.js: nested API data against normalized state. Run: node normalize.js (Node only)
// An API often returns a TREE: posts, each with its author and comments, each comment with its own author.
const nested = [
  { id: 'p1', title: 'Caching', author: { id: 'u1', name: 'Asha' }, comments: [{ id: 'c1', text: 'Nice', author: { id: 'u2', name: 'Ravi' } }, { id: 'c2', text: 'Thanks', author: { id: 'u1', name: 'Asha' } }] },
  { id: 'p2', title: 'Storage', author: { id: 'u1', name: 'Asha' }, comments: [{ id: 'c3', text: 'Useful', author: { id: 'u2', name: 'Ravi' } }] },
];

// normalize(): a small normalizr-style walk. Each entity type gets { byId, allIds }; nested objects become ids.
function normalize(posts) {
  const s = { posts: { byId: {}, allIds: [] }, comments: { byId: {}, allIds: [] }, users: { byId: {}, allIds: [] } };
  const put = (type, e) => { if (!s[type].byId[e.id]) s[type].allIds.push(e.id); s[type].byId[e.id] = e; };
  for (const p of posts) {
    put('users', p.author);
    for (const c of p.comments) { put('users', c.author); put('comments', { id: c.id, text: c.text, authorId: c.author.id }); }
    put('posts', { id: p.id, title: p.title, authorId: p.author.id, commentIds: p.comments.map((c) => c.id) });
  }
  return s;
}
// denormalize(): selectors rebuild the tree the UI wants, from the single source of each fact.
const selectPost = (s, id) => { const p = s.posts.byId[id];
  return { ...p, author: s.users.byId[p.authorId], comments: p.commentIds.map((cid) => ({ ...s.comments.byId[cid], author: s.users.byId[s.comments.byId[cid].authorId] })) }; };

const state = normalize(nested);
console.log('entities:', Object.entries(state).map(([k, v]) => `${k}=${v.allIds.length}`).join(' '));
console.log('copies of user u1 in the nested response:', JSON.stringify(nested).match(/"id":"u1"/g).length, ' in normalized state: 1');

// A user renames themselves. With the nested tree the UI reads the author in several places.
nested[0].author.name = 'Asha K';                                             // we updated only the first copy we found
console.log('\nnested, one copy updated:', [nested[0].author.name, nested[0].comments[1].author.name, nested[1].author.name].join(' | '), ' <- three names for one person');
state.users.byId.u1 = { ...state.users.byId.u1, name: 'Asha K' };             // normalized: one write
const p1 = selectPost(state, 'p1'), p2 = selectPost(state, 'p2');
console.log('normalized, one write   :', [p1.author.name, p1.comments[1].author.name, p2.author.name].join(' | '));
