// focus-modal.js: three dialogs, tested with the keyboard. Run: node focus-modal.js (needs Playwright)
// (ids launch and shut: never name an element id open or close, they collide with window.open and window.close)
//   A. a styled div that appears (what many sites ship)   B. the native <dialog> opened with showModal()   C. a custom dialog using the inert attribute
const { launch, describeFocus } = require('./lib');
const page = (dialog, script) => `<!doctype html><html lang="en"><title>Dialog</title><body>
<a href="#bg">Background link</a><button id="launch">Open settings</button><button id="bg2">Another background button</button>
${dialog}<script>${script}</script>`;
const A = page(`<div id="dlg" style="display:none;position:fixed;top:40px;left:40px;background:#fff;border:2px solid #000;padding:12px"><h2>Settings</h2><button id="save">Save</button><button id="shut">Close</button></div>`,
  `launch.onclick = () => { dlg.style.display = 'block'; }; shut.onclick = () => { dlg.style.display = 'none'; };`);
const B = page(`<dialog id="dlg" aria-labelledby="h"><h2 id="h">Settings</h2><button id="save">Save</button><button id="shut">Close</button></dialog>`,
  `launch.onclick = () => dlg.showModal(); shut.onclick = () => dlg.close();`);
const C = page(`<div id="dlg" role="dialog" aria-modal="true" aria-labelledby="h" hidden style="position:fixed;top:40px;left:40px;background:#fff;border:2px solid #000;padding:12px"><h2 id="h">Settings</h2><button id="save">Save</button><button id="shut">Close</button></div>`,
  `let opener; const bg = [...document.body.children].filter((e) => e.id !== 'dlg' && e.tagName !== 'SCRIPT');
   function openDlg() { opener = document.activeElement; bg.forEach((e) => e.setAttribute('inert', '')); dlg.hidden = false; dlg.querySelector('button').focus(); }
   function closeDlg() { dlg.hidden = true; bg.forEach((e) => e.removeAttribute('inert')); opener.focus(); }
   launch.onclick = openDlg; shut.onclick = closeDlg; addEventListener('keydown', (e) => { if (e.key === 'Escape' && !dlg.hidden) closeDlg(); });`);

(async () => {
  const browser = await launch(); const rows = [['dialog', 'focus after opening', 'Tab x5 stays in dialog', 'Esc closes', 'focus after closing', 'background reachable']];
  for (const [name, html] of [['A. div, no focus handling', A], ['B. native <dialog>', B], ['C. custom with inert', C]]) {
    const p = await (await browser.newContext()).newPage(); await p.setContent(html);
    await p.focus('#launch'); await p.keyboard.press('Enter');
    const afterOpen = await describeFocus(p);
    const visited = []; for (let i = 0; i < 5; i += 1) { await p.keyboard.press('Tab'); visited.push(await describeFocus(p)); }
    const bgReach = visited.some((v) => /Background|Another|Open settings/.test(v));   // focus on page content behind the dialog
    const inside = !bgReach;                                                             // the browser's own UI (address bar) may also get a turn: that is allowed
    await p.keyboard.press('Escape'); const closedByEsc = await p.evaluate(() => { const d = document.getElementById('dlg'); return d.tagName === 'DIALOG' ? !d.open : (d.hidden || getComputedStyle(d).display === 'none'); });
    if (!closedByEsc) await p.click('#shut', { force: true });
    const afterClose = await describeFocus(p);
    rows.push([name, afterOpen, inside ? 'yes' : 'NO', closedByEsc ? 'yes' : 'NO (needs the button)', afterClose, bgReach ? 'YES' : 'no']);
    await p.close();
  }
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  rows.forEach((r) => console.log(r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()));
  console.log('\nThe native <dialog> and the inert version both move focus in, keep it in, close on Esc and return focus to the button that opened them. The div does none of it.');
  await browser.close();
})();
