// safe-path-and-exec.js: path traversal and command injection in Node.js, and their fixes. Run: node safe-path-and-exec.js
const path = require('path');
const { exec, execFile } = require('child_process');
const { promisify } = require('util');

// ---- Path traversal: GET /files?name=../../etc/passwd -----------------------------------------------------------
const ROOT = path.resolve('/srv/uploads');
const insecurePath = (name) => path.join(ROOT, name);                         // INSECURE: for demonstration only. ".." walks out of ROOT
function safePath(name) {
  const full = path.resolve(ROOT, String(name));                               // resolve ".." first, then check where we ended up
  if (full !== ROOT && !full.startsWith(ROOT + path.sep)) throw new Error('path escapes the upload folder');
  return full;       // also use fs.realpath and refuse symlinks that point outside, and prefer generated file names
}

// ---- Command injection ---------------------------------------------------------------------------------------------
// INSECURE: for demonstration only. exec() runs a SHELL, so ";" starts a second command.
const lookupInsecure = (host) => promisify(exec)(`echo pinging ${host}`);
// Safe: execFile() starts the program directly, so the input is one argument and never shell syntax.
const lookupSafe = (host) => promisify(execFile)('echo', ['pinging', host]);

module.exports = { safePath };
if (require.main === module) (async () => {
  for (const n of ['report.pdf', '../../etc/passwd', 'a/../../b']) {
    let result; try { result = safePath(n); } catch (e) { result = `REFUSED (${e.message})`; }
    console.log(n.padEnd(18), 'insecure ->', insecurePath(n).padEnd(26), 'safe ->', result);
  }
  const attack = 'example.com; echo INJECTED';                                   // a harmless second command, to show the effect
  console.log('exec     :', JSON.stringify((await lookupInsecure(attack)).stdout.trim()));   // two lines: the injected command ran
  console.log('execFile :', JSON.stringify((await lookupSafe(attack)).stdout.trim()));       // one literal argument
})();
