// upload-check.js: server-side checks for an uploaded file. The browser's "accept" attribute is only a hint.
// Run: node upload-check.js
const crypto = require('crypto');

const MAX_BYTES = 2 * 1024 * 1024;
const TYPES = {                                                    // allowlist: extension -> expected MIME type and magic bytes
  png: { mime: 'image/png', magic: [0x89, 0x50, 0x4e, 0x47] },
  jpg: { mime: 'image/jpeg', magic: [0xff, 0xd8, 0xff] },
  pdf: { mime: 'application/pdf', magic: [0x25, 0x50, 0x44, 0x46] },
};

function checkUpload({ originalName, declaredMime, bytes }) {
  const problems = [];
  if (bytes.length === 0 || bytes.length > MAX_BYTES) problems.push('size out of range');
  let ext = originalName.includes('.') ? originalName.split('.').pop().toLowerCase() : '';
  if (ext === 'jpeg') ext = 'jpg';
  const type = TYPES[ext];                                         // the name is a hint, not proof
  if (!type) problems.push('extension not allowed');
  else {
    if (declaredMime !== type.mime) problems.push('declared type does not match the extension');
    if (!type.magic.every((b, i) => bytes[i] === b)) problems.push('content does not match the type');  // sniff the real bytes
  }
  // Never store under the user's name: generate one, so "../../x" or "shell.php" cannot matter.
  const storedName = problems.length === 0 ? `${crypto.randomUUID()}.${ext}` : null;
  return { ok: problems.length === 0, problems, storedName };
}
module.exports = { checkUpload };

if (require.main === module) {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  console.log('real png      :', checkUpload({ originalName: 'me.PNG', declaredMime: 'image/png', bytes: png }));
  console.log('html as .png  :', checkUpload({ originalName: 'x.png', declaredMime: 'image/png', bytes: Buffer.from('<script>alert(1)</script>') }));
  console.log('php           :', checkUpload({ originalName: 'shell.php', declaredMime: 'image/png', bytes: png }));
  console.log('too large     :', checkUpload({ originalName: 'big.pdf', declaredMime: 'application/pdf', bytes: Buffer.concat([Buffer.from('%PDF'), Buffer.alloc(MAX_BYTES)]) }).problems);
}
