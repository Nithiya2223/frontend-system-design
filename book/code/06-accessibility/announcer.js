// announcer.js (browser): one polite and one assertive live region, created ONCE at start-up, used for every announcement.
// A live region only announces CHANGES to a region that already exists when the page loads. A region added together with its text is often missed.
function createAnnouncer() {
  const make = (politeness) => { const el = document.createElement('div'); el.setAttribute('aria-live', politeness); el.setAttribute('aria-atomic', 'true');
    el.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap'; document.body.append(el); return el; };
  const regions = { polite: make('polite'), assertive: make('assertive') };
  let toggle = false;
  return (message, politeness = 'polite') => {
    const el = regions[politeness]; el.textContent = '';                            // clear first, so repeating the same message is announced again
    toggle = !toggle; setTimeout(() => { el.textContent = message + (toggle ? '' : '\u00a0'); }, 50);   // a short delay lets the clear register
  };
}
